import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";

import { getDb, type Tx } from "@/server/db/client";
import {
  cables,
  devices,
  maintenancePlans,
  models,
  notifications,
  ports,
  portTemplates,
  racks,
  rooms,
  sites,
  workOrders,
} from "@/server/db/schema";
import {
  canRunDbTests,
  createFixture,
  expectAccepted,
  expectViolation,
  uniqueName,
  withRollback,
} from "./db-helpers";

/**
 * Constraint database (tech.md §4.2-4.3 + CHECK tambahan PR 3). Ini lapis pengaman terakhir;
 * pesan untuk user diuji di PR fiturnya. Semua data uji dibatalkan (rollback) di akhir tes.
 */
describe.skipIf(!canRunDbTests)("skema database: constraint", () => {
  afterAll(async () => {
    await getDb().$client.end();
  });

  describe("lokasi", () => {
    it("US-LOC-01 AC4: nama site unik", async () => {
      await withRollback(async (tx) => {
        const name = uniqueName("site");
        await tx.insert(sites).values({ name });
        await expectViolation(tx, "sites_name_unique", (sp) => sp.insert(sites).values({ name }));
      });
    });

    it("US-LOC-01 AC4: nama room unik di site yang sama, boleh sama di site lain", async () => {
      await withRollback(async (tx) => {
        const { site, room } = await createFixture(tx);
        await expectViolation(tx, "rooms_site_name_unique", (sp) =>
          sp.insert(rooms).values({ siteId: site.id, name: room.name }),
        );
        const [otherSite] = await tx
          .insert(sites)
          .values({ name: uniqueName("site") })
          .returning();
        await expectAccepted(tx, (sp) =>
          sp.insert(rooms).values({ siteId: otherSite.id, name: room.name }),
        );
      });
    });

    it("US-RAK-01 AC1: tinggi rack bawaan 42U dan harus 1-60", async () => {
      await withRollback(async (tx) => {
        const { room } = await createFixture(tx);
        const [rack] = await tx
          .insert(racks)
          .values({ roomId: room.id, name: "RK-42" })
          .returning();
        expect(rack.heightU).toBe(42);
        for (const heightU of [0, 61]) {
          await expectViolation(tx, "racks_height_u_range", (sp) =>
            sp.insert(racks).values({ roomId: room.id, name: `RK-${heightU}`, heightU }),
          );
        }
      });
    });

    it("US-RAK-01 AC2: nama rack unik di room yang sama", async () => {
      await withRollback(async (tx) => {
        const { room, rack } = await createFixture(tx);
        await expectViolation(tx, "racks_room_name_unique", (sp) =>
          sp.insert(racks).values({ roomId: room.id, name: rack.name }),
        );
      });
    });

    it("kapasitas daya rack, bila diisi, harus lebih dari 0", async () => {
      await withRollback(async (tx) => {
        const { room } = await createFixture(tx);
        await expectViolation(tx, "racks_power_capacity_positive", (sp) =>
          sp.insert(racks).values({ roomId: room.id, name: "RK-0W", powerCapacityW: 0 }),
        );
      });
    });

    it("BR-14: room yang masih berisi rack tidak bisa dihapus (RESTRICT)", async () => {
      await withRollback(async (tx) => {
        const { room } = await createFixture(tx);
        await expectViolation(tx, "racks_room_id_rooms_id_fk", (sp) =>
          sp.delete(rooms).where(eq(rooms.id, room.id)),
        );
      });
    });
  });

  describe("katalog", () => {
    it("tinggi model 0-60 (0 = device 0U) dan daya maksimum tidak negatif", async () => {
      await withRollback(async (tx) => {
        const { manufacturer } = await createFixture(tx);
        await expectAccepted(tx, (sp) =>
          sp.insert(models).values({ manufacturerId: manufacturer.id, name: "PDU 0U", heightU: 0 }),
        );
        await expectViolation(tx, "models_height_u_range", (sp) =>
          sp.insert(models).values({ manufacturerId: manufacturer.id, name: "X", heightU: -1 }),
        );
        await expectViolation(tx, "models_max_power_non_negative", (sp) =>
          sp
            .insert(models)
            .values({ manufacturerId: manufacturer.id, name: "Y", heightU: 1, maxPowerW: -5 }),
        );
      });
    });

    it("BR-22: uplink hanya untuk port template jenis data", async () => {
      await withRollback(async (tx) => {
        const { model } = await createFixture(tx);
        await expectViolation(tx, "port_templates_uplink_data_only", (sp) =>
          sp.insert(portTemplates).values({
            modelId: model.id,
            name: "psu1",
            kind: "power_inlet",
            isUplink: true,
            position: 1,
          }),
        );
      });
    });

    it("hapus model ikut menghapus port template-nya", async () => {
      await withRollback(async (tx) => {
        const { manufacturer } = await createFixture(tx);
        const [model] = await tx
          .insert(models)
          .values({ manufacturerId: manufacturer.id, name: "Tanpa device", heightU: 1 })
          .returning();
        await tx
          .insert(portTemplates)
          .values({ modelId: model.id, name: "eth0", kind: "data", position: 1 });
        await tx.delete(models).where(eq(models.id, model.id));
        const left = await tx
          .select()
          .from(portTemplates)
          .where(eq(portTemplates.modelId, model.id));
        expect(left).toHaveLength(0);
      });
    });
  });

  describe("device (BR-05)", () => {
    it("BR-05: device Stok atau Pensiun tidak boleh punya penempatan", async () => {
      await withRollback(async (tx) => {
        const { createDevice } = await createFixture(tx);
        for (const status of ["stock", "retired"] as const) {
          // Masih punya room (tanpa rack) → ditolak.
          await expectViolation(tx, "devices_unplaced_when_inactive", () =>
            createDevice({ status, rackId: null, face: null, positionU: null }),
          );
        }
        await expectAccepted(tx, () =>
          createDevice({
            status: "stock",
            roomId: null,
            rackId: null,
            face: null,
            positionU: null,
          }),
        );
      });
    });

    it("BR-05: device Aktif wajib punya room; tanpa rack boleh (berdiri di lantai room)", async () => {
      await withRollback(async (tx) => {
        const { createDevice } = await createFixture(tx);
        await expectViolation(tx, "devices_active_has_room", () =>
          createDevice({ roomId: null, rackId: null, face: null, positionU: null }),
        );
        await expectAccepted(tx, () => createDevice({ rackId: null, face: null, positionU: null }));
      });
    });

    it("sisi dan posisi U berpasangan, hanya di dalam rack, dan posisi minimal U1", async () => {
      await withRollback(async (tx) => {
        const { createDevice } = await createFixture(tx);
        await expectViolation(tx, "devices_face_position_pair", () =>
          createDevice({ face: null, positionU: 5 }),
        );
        await expectViolation(tx, "devices_position_needs_rack", () =>
          createDevice({ rackId: null }),
        );
        await expectViolation(tx, "devices_position_u_min", () => createDevice({ positionU: 0 }));
        // Device 0U di rack: tanpa sisi dan posisi.
        await expectAccepted(tx, () => createDevice({ face: null, positionU: null }));
      });
    });

    it("asset tag dan nama unik; serial unik bila diisi, boleh kosong di banyak device", async () => {
      await withRollback(async (tx) => {
        const { device, createDevice } = await createFixture(tx);
        await expectViolation(tx, "devices_asset_tag_unique", () =>
          createDevice({ assetTag: device.device.assetTag }),
        );
        await expectViolation(tx, "devices_name_unique", () =>
          createDevice({ name: device.device.name }),
        );
        await createDevice({ serial: "SN-UJI-1" });
        await expectViolation(tx, "devices_serial_unique", () =>
          createDevice({ serial: "SN-UJI-1" }),
        );
        await expectAccepted(tx, () => createDevice({ serial: null }));
      });
    });

    it("BR-14: hapus device ikut menghapus port-nya; rack berisi device tidak bisa dihapus", async () => {
      await withRollback(async (tx) => {
        const { rack, device } = await createFixture(tx);
        await expectViolation(tx, "devices_rack_id_racks_id_fk", (sp) =>
          sp.delete(racks).where(eq(racks.id, rack.id)),
        );
        await tx.delete(devices).where(eq(devices.id, device.device.id));
        const left = await tx.select().from(ports).where(eq(ports.deviceId, device.device.id));
        expect(left).toHaveLength(0);
      });
    });
  });

  describe("port dan cable", () => {
    it("BR-22: uplink hanya untuk port jenis data; nama port unik per device", async () => {
      await withRollback(async (tx) => {
        const { device } = await createFixture(tx);
        await expectViolation(tx, "ports_uplink_data_only", (sp) =>
          sp.insert(ports).values({
            deviceId: device.device.id,
            name: "psu9",
            kind: "power_inlet",
            isUplink: true,
            position: 9,
          }),
        );
        await expectViolation(tx, "ports_device_name_unique", (sp) =>
          sp
            .insert(ports)
            .values({ deviceId: device.device.id, name: "eth0", kind: "data", position: 9 }),
        );
      });
    });

    it("BR-06: satu port hanya satu cable (di kolom A maupun B) dan ujungnya harus berbeda", async () => {
      await withRollback(async (tx) => {
        const { device, createDevice } = await createFixture(tx);
        const other = await createDevice();
        const third = await createDevice();
        const [a] = device.ports;
        const [b] = other.ports;
        const [c] = third.ports;
        await tx
          .insert(cables)
          .values({ label: uniqueName("cbl"), type: "cat6", portAId: a.id, portBId: b.id });
        await expectViolation(tx, "cables_port_a_unique", (sp) =>
          sp
            .insert(cables)
            .values({ label: uniqueName("cbl"), type: "cat6", portAId: a.id, portBId: c.id }),
        );
        await expectViolation(tx, "cables_port_b_unique", (sp) =>
          sp
            .insert(cables)
            .values({ label: uniqueName("cbl"), type: "cat6", portAId: c.id, portBId: b.id }),
        );
        await expectViolation(tx, "cables_distinct_ports", (sp) =>
          sp
            .insert(cables)
            .values({ label: uniqueName("cbl"), type: "cat6", portAId: c.id, portBId: c.id }),
        );
      });
    });

    it("label cable unik dan panjang, bila diisi, lebih dari 0", async () => {
      await withRollback(async (tx) => {
        const { device, createDevice } = await createFixture(tx);
        const other = await createDevice();
        const label = uniqueName("cbl");
        await tx.insert(cables).values({
          label,
          type: "power",
          lengthM: 1.5,
          portAId: device.ports[2].id,
          portBId: other.ports[1].id,
        });
        const [saved] = await tx.select().from(cables).where(eq(cables.label, label));
        expect(saved.lengthM).toBe(1.5);
        await expectViolation(tx, "cables_label_unique", (sp) =>
          sp.insert(cables).values({
            label,
            type: "cat6",
            portAId: device.ports[0].id,
            portBId: other.ports[0].id,
          }),
        );
        await expectViolation(tx, "cables_length_positive", (sp) =>
          sp.insert(cables).values({
            label: uniqueName("cbl"),
            type: "cat6",
            lengthM: 0,
            portAId: device.ports[0].id,
            portBId: other.ports[0].id,
          }),
        );
      });
    });

    it("port yang masih tersambung cable tidak bisa dihapus (RESTRICT)", async () => {
      await withRollback(async (tx) => {
        const { device, createDevice } = await createFixture(tx);
        const other = await createDevice();
        await tx.insert(cables).values({
          label: uniqueName("cbl"),
          type: "cat6",
          portAId: device.ports[0].id,
          portBId: other.ports[0].id,
        });
        await expectViolation(tx, "cables_port_a_id_ports_id_fk", (sp) =>
          sp.delete(devices).where(eq(devices.id, device.device.id)),
        );
      });
    });
  });

  describe("maintenance", () => {
    async function createPlan(tx: Tx) {
      const fixture = await createFixture(tx);
      const [plan] = await tx
        .insert(maintenancePlans)
        .values({
          title: "Cek fisik server",
          deviceId: fixture.device.device.id,
          intervalValue: 3,
          intervalUnit: "month",
          nextDue: "2026-10-15",
        })
        .returning();
      let n = 0;
      const wo = (overrides: Partial<typeof workOrders.$inferInsert> = {}) => ({
        number: uniqueName(`wo-${++n}`),
        type: "preventive" as const,
        title: plan.title,
        deviceId: fixture.device.device.id,
        planId: plan.id,
        due: "2026-10-15",
        ...overrides,
      });
      return { ...fixture, plan, wo };
    }

    it("interval maintenance plan harus lebih dari 0", async () => {
      await withRollback(async (tx) => {
        const { device } = await createFixture(tx);
        await expectViolation(tx, "maintenance_plans_interval_positive", (sp) =>
          sp.insert(maintenancePlans).values({
            title: "X",
            deviceId: device.device.id,
            intervalValue: 0,
            intervalUnit: "day",
            nextDue: "2026-10-15",
          }),
        );
      });
    });

    it("BR-17: WO preventif wajib punya maintenance plan asal, WO korektif tidak boleh", async () => {
      await withRollback(async (tx) => {
        const { wo } = await createPlan(tx);
        await expectViolation(tx, "work_orders_type_matches_plan", (sp) =>
          sp.insert(workOrders).values(wo({ planId: null })),
        );
        await expectViolation(tx, "work_orders_type_matches_plan", (sp) =>
          sp.insert(workOrders).values(wo({ type: "corrective" })),
        );
        await expectAccepted(tx, (sp) =>
          sp.insert(workOrders).values(wo({ type: "corrective", planId: null, problem: "Mati" })),
        );
      });
    });

    it("BR-08: satu maintenance plan hanya boleh punya satu WO terbuka", async () => {
      await withRollback(async (tx) => {
        const { wo } = await createPlan(tx);
        const [first] = await tx.insert(workOrders).values(wo()).returning();
        await expectViolation(tx, "work_orders_one_open_per_plan", (sp) =>
          sp.insert(workOrders).values(wo()),
        );
        // Dikerjakan juga terhitung terbuka.
        await tx
          .update(workOrders)
          .set({ status: "in_progress" })
          .where(eq(workOrders.id, first.id));
        await expectViolation(tx, "work_orders_one_open_per_plan", (sp) =>
          sp.insert(workOrders).values(wo()),
        );
        // Setelah Selesai, WO berikutnya boleh dibuat.
        await tx.update(workOrders).set({ status: "done" }).where(eq(workOrders.id, first.id));
        await expectAccepted(tx, (sp) => sp.insert(workOrders).values(wo()));
      });
    });

    it("BR-15: nomor WO unik", async () => {
      await withRollback(async (tx) => {
        const { wo } = await createPlan(tx);
        const [first] = await tx.insert(workOrders).values(wo()).returning();
        await tx.update(workOrders).set({ status: "cancelled" }).where(eq(workOrders.id, first.id));
        await expectViolation(tx, "work_orders_number_unique", (sp) =>
          sp.insert(workOrders).values(wo({ number: first.number })),
        );
      });
    });

    it("NFR-06: notifikasi pengingat tidak bisa ganda; penugasan boleh berulang", async () => {
      await withRollback(async (tx) => {
        const { wo, technician } = await createPlan(tx);
        const [order] = await tx.insert(workOrders).values(wo()).returning();
        const note = (type: "assigned" | "due_reminder") => ({
          userId: technician.id,
          workOrderId: order.id,
          type,
        });
        await tx.insert(notifications).values(note("due_reminder"));
        await expectViolation(tx, "notifications_once_per_wo", (sp) =>
          sp.insert(notifications).values(note("due_reminder")),
        );
        // ON CONFLICT DO NOTHING (dipakai cron) tidak menambah baris.
        await tx.insert(notifications).values(note("due_reminder")).onConflictDoNothing();
        await tx.insert(notifications).values(note("assigned"));
        await tx.insert(notifications).values(note("assigned"));
        const rows = await tx
          .select()
          .from(notifications)
          .where(eq(notifications.workOrderId, order.id));
        expect(rows.filter((r) => r.type === "due_reminder")).toHaveLength(1);
        expect(rows.filter((r) => r.type === "assigned")).toHaveLength(2);
      });
    });
  });
});
