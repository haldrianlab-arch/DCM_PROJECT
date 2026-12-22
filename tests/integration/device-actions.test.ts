import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { resetDemoData } from "../../db/seed/reset";
import { getDb } from "@/server/db/client";
import {
  auditLogs,
  cables,
  deviceFunctions,
  devices,
  maintenancePlanItems,
  maintenancePlans,
  manufacturers,
  models,
  ports,
  portTemplates,
  racks,
  rooms,
  workOrders,
} from "@/server/db/schema";
import { getDeviceDetail } from "@/server/queries/devices";
import { getRackDetail } from "@/server/queries/locations";
import { uniqueName } from "./db-helpers";
import { canRunAuthTests, SEED_PASSWORD, sessionHeaders } from "./helpers";

/**
 * Server action device (US-DEV-01 s.d. US-DEV-05, US-RAK-03 AC2) dijalankan sungguhan
 * terhadap database: hak akses, validasi posisi (PRD §11 R1), perubahan status beserta
 * dampaknya (R3), hapus, dan audit (tech.md §7). Cable, maintenance plan, dan WO disisipkan
 * langsung karena halamannya baru ada di PR 7-10. Database dikembalikan ke data demo di akhir.
 */
let currentHeaders = new Headers();
vi.mock("next/headers", () => ({ headers: async () => currentHeaders }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const { changeDeviceStatus, createDevice, deleteDevice, getDeviceActionData, updateDevice } =
  await import("@/server/actions/devices");

const db = getDb();
const as = {} as Record<"admin" | "technician" | "viewer", Headers>;
const ids = {
  room: "",
  otherRoom: "",
  rackA01: "",
  server: "",
  switch: "",
  pdu: "",
  r650: "",
  r750: "",
  c9300: "",
  ap8941: "",
};

async function asAdmin<T>(fn: () => Promise<T>): Promise<T> {
  currentHeaders = as.admin;
  return fn();
}

function unwrap<T>(result: { ok: true; data: T } | { ok: false; message: string }): T {
  if (!result.ok) throw new Error(result.message);
  return result.data;
}

async function modelId(manufacturer: string, name: string) {
  const [row] = await db
    .select({ id: models.id })
    .from(models)
    .innerJoin(manufacturers, eq(manufacturers.id, models.manufacturerId))
    .where(and(eq(manufacturers.name, manufacturer), eq(models.name, name)));
  return row.id;
}

/** Rack uji kosong di Gedung A (data seed tidak diganggu). */
async function newRack(overrides: Partial<typeof racks.$inferInsert> = {}) {
  const [rack] = await db
    .insert(racks)
    .values({ roomId: ids.room, name: uniqueName("rk"), heightU: 42, ...overrides })
    .returning();
  return rack;
}

function deviceInput(overrides: Record<string, unknown> = {}) {
  return {
    name: uniqueName("srv"),
    modelId: ids.r650,
    functionId: ids.server,
    serial: "",
    status: "active",
    roomId: ids.room,
    rackId: null,
    face: null,
    positionU: null,
    purchaseDate: "",
    vendor: "",
    warrantyEnd: "",
    ...overrides,
  };
}

async function newDevice(overrides: Record<string, unknown> = {}) {
  return unwrap(await asAdmin(() => createDevice(deviceInput(overrides)))).id;
}

async function deviceRow(id: string) {
  const [row] = await db.select().from(devices).where(eq(devices.id, id));
  return row;
}

async function auditFor(entityId: string) {
  return db
    .select()
    .from(auditLogs)
    .where(eq(auditLogs.entityId, entityId))
    .orderBy(asc(auditLogs.at));
}

async function portsOf(deviceId: string) {
  return db
    .select({ id: ports.id, name: ports.name, kind: ports.kind })
    .from(ports)
    .where(eq(ports.deviceId, deviceId))
    .orderBy(asc(ports.position));
}

/** Cable data antara port pertama dua device. */
async function connect(a: string, b: string) {
  const [portA] = await portsOf(a);
  const [portB] = await portsOf(b);
  const [cable] = await db
    .insert(cables)
    .values({ label: uniqueName("C"), type: "cat6", portAId: portA.id, portBId: portB.id })
    .returning();
  return cable;
}

async function newPlan(
  deviceId: string,
  overrides: Partial<typeof maintenancePlans.$inferInsert> = {},
) {
  const [plan] = await db
    .insert(maintenancePlans)
    .values({
      title: uniqueName("plan"),
      deviceId,
      intervalValue: 3,
      intervalUnit: "month",
      nextDue: "2026-10-06",
      ...overrides,
    })
    .returning();
  await db.insert(maintenancePlanItems).values({ planId: plan.id, position: 1, text: "Cek fisik" });
  return plan;
}

async function newWo(deviceId: string, overrides: Partial<typeof workOrders.$inferInsert> = {}) {
  const [wo] = await db
    .insert(workOrders)
    .values({
      number: uniqueName("WO"),
      type: "corrective",
      title: "WO uji",
      deviceId,
      due: "2026-10-06",
      status: "scheduled",
      ...overrides,
    })
    .returning();
  return wo;
}

describe.skipIf(!canRunAuthTests)("server action device", () => {
  beforeAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
    as.admin = await sessionHeaders("andi@kampus.ac.id");
    as.technician = await sessionHeaders("rina@kampus.ac.id");
    as.viewer = await sessionHeaders("sari@kampus.ac.id");
    const roomRows = await db.select().from(rooms);
    ids.room = roomRows.find((r) => r.name === "Ruang Server Gedung A")!.id;
    ids.otherRoom = roomRows.find((r) => r.name === "Ruang Server Gedung B")!.id;
    ids.rackA01 = (await db.select().from(racks).where(eq(racks.name, "RK-A01")))[0].id;
    const fns = await db.select().from(deviceFunctions);
    ids.server = fns.find((f) => f.name === "Server")!.id;
    ids.switch = fns.find((f) => f.name === "Switch")!.id;
    ids.pdu = fns.find((f) => f.name === "PDU")!.id;
    ids.r650 = await modelId("Dell", "PowerEdge R650");
    ids.r750 = await modelId("Dell", "PowerEdge R750");
    ids.c9300 = await modelId("Cisco", "Catalyst C9300-48T");
    ids.ap8941 = await modelId("APC", "AP8941");
  });

  afterAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
  });

  describe("US-AUTH-03 hak akses action device", () => {
    const anyId = "6f1c2b8e-4a5d-4c3b-9e7f-1a2b3c4d5e6f";
    const calls = {
      createDevice: () =>
        createDevice(deviceInput({ modelId: anyId, functionId: anyId, roomId: anyId })),
      updateDevice: () =>
        updateDevice({ ...deviceInput({ functionId: anyId, roomId: anyId }), id: anyId }),
      changeDeviceStatus: () => changeDeviceStatus({ id: anyId, status: "retired" }),
      deleteDevice: () => deleteDevice({ id: anyId }),
      getDeviceActionData: () => getDeviceActionData({ id: anyId }),
    };

    for (const role of ["technician", "viewer"] as const) {
      it(`AC1: semua action device ditolak untuk ${role}, walau dikirim langsung ke server`, async () => {
        currentHeaders = as[role];
        for (const [name, call] of Object.entries(calls)) {
          expect(await call(), name).toMatchObject({ ok: false, code: "forbidden" });
        }
      });
    }

    it("AC1: tanpa sesi → ditolak (unauthenticated)", async () => {
      currentHeaders = new Headers();
      expect(await deleteDevice({ id: anyId })).toMatchObject({
        ok: false,
        code: "unauthenticated",
      });
    });
  });

  describe("US-DEV-01 mendaftarkan device dari model", () => {
    it("AC1: device tersimpan dan port terbentuk dari port template model (BR-20); satu baris audit", async () => {
      const rack = await newRack();
      const id = await newDevice({ rackId: rack.id, face: "front", positionU: 10 });
      const templates = await db
        .select()
        .from(portTemplates)
        .where(eq(portTemplates.modelId, ids.r650))
        .orderBy(asc(portTemplates.position));
      const created = await db
        .select()
        .from(ports)
        .where(eq(ports.deviceId, id))
        .orderBy(asc(ports.position));
      expect(
        created.map((p) => [p.name, p.kind, p.connector, p.isUplink, p.isManual, p.position]),
      ).toEqual(templates.map((t) => [t.name, t.kind, t.connector, t.isUplink, false, t.position]));
      expect(created.map((p) => p.name)).toEqual(["eth0", "eth1", "PSU1", "PSU2"]);
      const audit = await auditFor(id);
      expect(audit).toHaveLength(1);
      expect(audit[0]).toMatchObject({ action: "create", entityType: "device" });
      expect(audit[0].after).toMatchObject({ ports: ["eth0", "eth1", "PSU1", "PSU2"] });
    });

    it("AC2: asset tag berurutan (DCM-0001, DCM-0002, ...), tanpa lompatan saat gagal", async () => {
      const number = (tag: string) => Number(tag.replace("DCM-", ""));
      const first = await deviceRow(await newDevice());
      expect(first.assetTag).toMatch(/^DCM-\d{4,}$/);
      // Gagal (nama ganda) setelah nomor diambil: transaksi batal, nomor kembali.
      expect(await asAdmin(() => createDevice(deviceInput({ name: first.name })))).toMatchObject({
        ok: false,
      });
      const second = await deviceRow(await newDevice());
      expect(number(second.assetTag)).toBe(number(first.assetTag) + 1);
    });

    it("AC3: nama yang sudah dipakai ditolak di kolom nama", async () => {
      expect(await asAdmin(() => createDevice(deviceInput({ name: "srv-web-01" })))).toEqual({
        ok: false,
        code: "conflict",
        message: "Nama device sudah dipakai. Pakai nama lain.",
        fieldErrors: { name: "Nama device sudah dipakai. Pakai nama lain." },
      });
    });

    it("AC3: serial yang sudah dipakai ditolak dengan nama pemiliknya; serial kosong boleh berulang", async () => {
      const [owner] = await db.select().from(devices).where(eq(devices.name, "srv-web-01"));
      const result = await asAdmin(() => createDevice(deviceInput({ serial: owner.serial })));
      expect(result).toMatchObject({
        ok: false,
        code: "conflict",
        fieldErrors: { serial: "Serial number sudah dipakai srv-web-01." },
      });
      await newDevice({ serial: "" });
      await newDevice({ serial: "  " });
    });

    it("AC4: asset tag tidak dapat diubah lewat ubah device", async () => {
      const id = await newDevice();
      const before = await deviceRow(id);
      unwrap(
        await asAdmin(() =>
          updateDevice({ ...deviceInput({ name: before.name }), id, assetTag: "DCM-9999" }),
        ),
      );
      expect((await deviceRow(id)).assetTag).toBe(before.assetTag);
    });

    it("AC5: data pembelian dan garansi boleh kosong; bila diisi tersimpan", async () => {
      const empty = await deviceRow(await newDevice());
      expect([empty.purchaseDate, empty.vendor, empty.warrantyEnd, empty.serial]).toEqual([
        null,
        null,
        null,
        null,
      ]);
      const filled = await deviceRow(
        await newDevice({
          purchaseDate: "2026-09-01",
          vendor: "PT Mitra Solusi",
          warrantyEnd: "2029-09-01",
          serial: uniqueName("SN"),
        }),
      );
      expect(filled).toMatchObject({
        purchaseDate: "2026-09-01",
        vendor: "PT Mitra Solusi",
        warrantyEnd: "2029-09-01",
      });
    });

    it("model tidak dapat diubah: ubah device tetap memakai model lama", async () => {
      const id = await newDevice();
      const before = await deviceRow(id);
      unwrap(
        await asAdmin(() =>
          updateDevice({ ...deviceInput({ name: before.name, modelId: ids.r750 }), id }),
        ),
      );
      expect((await deviceRow(id)).modelId).toBe(ids.r650);
    });
  });

  describe("US-DEV-02 validasi posisi di server (PRD §11 R1)", () => {
    it("AC1, AC3: half-depth di U10 depan berhasil, lalu half-depth di U10 belakang juga berhasil", async () => {
      const rack = await newRack();
      await newDevice({
        modelId: ids.c9300,
        functionId: ids.switch,
        rackId: rack.id,
        face: "front",
        positionU: 10,
      });
      const rear = await newDevice({
        modelId: ids.c9300,
        functionId: ids.switch,
        rackId: rack.id,
        face: "rear",
        positionU: 10,
      });
      expect(await deviceRow(rear)).toMatchObject({ rackId: rack.id, face: "rear", positionU: 10 });
    });

    it("AC2: full-depth di U10 → pemasangan di U10 sisi mana pun ditolak dengan nama device-nya", async () => {
      const rack = await newRack();
      const name = uniqueName("full");
      await newDevice({ name, rackId: rack.id, face: "front", positionU: 10 });
      for (const face of ["front", "rear"] as const) {
        const result = await asAdmin(() =>
          createDevice(
            deviceInput({
              modelId: ids.c9300,
              functionId: ids.switch,
              rackId: rack.id,
              face,
              positionU: 10,
            }),
          ),
        );
        const message = `Posisi U10 bertabrakan dengan ${name}. Pilih posisi lain.`;
        expect(result).toEqual({
          ok: false,
          code: "validation",
          message,
          fieldErrors: { positionU: message },
        });
      }
    });

    it("AC4: half-depth di U10 belakang → full-depth di U10 ditolak", async () => {
      const rack = await newRack();
      await newDevice({
        modelId: ids.c9300,
        functionId: ids.switch,
        rackId: rack.id,
        face: "rear",
        positionU: 10,
      });
      const result = await asAdmin(() =>
        createDevice(deviceInput({ rackId: rack.id, face: "front", positionU: 10 })),
      );
      expect(result).toMatchObject({
        ok: false,
        fieldErrors: { positionU: expect.stringContaining("bertabrakan") },
      });
    });

    it("AC5: rack 42U → device 2U di U42 ditolak karena melebihi tinggi rack", async () => {
      const rack = await newRack();
      const result = await asAdmin(() =>
        createDevice(
          deviceInput({ modelId: ids.r750, rackId: rack.id, face: "front", positionU: 42 }),
        ),
      );
      expect(result).toMatchObject({
        ok: false,
        fieldErrors: {
          positionU:
            "Device 2U di U42 melebihi tinggi rack 42U. Pilih posisi U41 atau lebih rendah.",
        },
      });
    });

    it("AC6: model 0U di rack tersimpan tanpa sisi dan posisi U, dan tampil di daftar 0U", async () => {
      const rack = await newRack();
      const id = await newDevice({
        modelId: ids.ap8941,
        functionId: ids.pdu,
        rackId: rack.id,
        face: "front",
        positionU: 5,
      });
      expect(await deviceRow(id)).toMatchObject({ rackId: rack.id, face: null, positionU: null });
      const detail = await getRackDetail(db, rack.id);
      expect(detail?.usage.usedU).toBe(0);
      expect(detail?.devices.map((d) => d.id)).toEqual([id]);
    });

    it("AC7: device 2U di U5 menempati U5 dan U6 (posisi = U terbawah)", async () => {
      const rack = await newRack();
      const id = await newDevice({
        modelId: ids.r750,
        rackId: rack.id,
        face: "front",
        positionU: 5,
      });
      expect((await deviceRow(id)).positionU).toBe(5);
      expect(
        await asAdmin(() =>
          createDevice(deviceInput({ rackId: rack.id, face: "rear", positionU: 6 })),
        ),
      ).toMatchObject({ ok: false, fieldErrors: { positionU: expect.stringContaining("U6") } });
      expect((await getRackDetail(db, rack.id))?.usage.usedU).toBe(2);
    });

    it("AC8: device Aktif tanpa rack tersimpan sebagai device di lantai room", async () => {
      const id = await newDevice({ rackId: null, face: "front", positionU: 3 });
      expect(await deviceRow(id)).toMatchObject({
        roomId: ids.room,
        rackId: null,
        face: null,
        positionU: null,
      });
      expect((await getDeviceDetail(db, id))?.location).toBe("Ruang Server Gedung A · tanpa rack");
    });

    it("AC9: pindah ke posisi yang beririsan dengan posisi lamanya sendiri berhasil; ke device lain ditolak", async () => {
      const rack = await newRack();
      const neighbour = uniqueName("tetangga");
      await newDevice({ name: neighbour, rackId: rack.id, face: "front", positionU: 20 });
      const name = uniqueName("pindah");
      const id = await newDevice({
        name,
        modelId: ids.r750,
        rackId: rack.id,
        face: "front",
        positionU: 10,
      });
      const move = (positionU: number) =>
        asAdmin(() =>
          updateDevice({ ...deviceInput({ name, rackId: rack.id, face: "front", positionU }), id }),
        );
      expect(await move(11)).toMatchObject({ ok: true });
      expect((await deviceRow(id)).positionU).toBe(11);
      expect(await move(19)).toMatchObject({
        ok: false,
        fieldErrors: {
          positionU: `Posisi U19-U20 bertabrakan dengan ${neighbour}. Pilih posisi lain.`,
        },
      });
      expect(await move(41)).toMatchObject({ ok: true });
      expect(await move(42)).toMatchObject({
        ok: false,
        fieldErrors: { positionU: expect.stringContaining("melebihi") },
      });
    });

    it("pindah ke rack lain: rack baru diperiksa, posisi lama dikosongkan", async () => {
      const [from, to] = [await newRack(), await newRack()];
      const name = uniqueName("antar");
      const id = await newDevice({ name, rackId: from.id, face: "front", positionU: 10 });
      unwrap(
        await asAdmin(() =>
          updateDevice({ ...deviceInput({ name, rackId: to.id, face: "rear", positionU: 3 }), id }),
        ),
      );
      expect((await getRackDetail(db, from.id))?.devices).toEqual([]);
      expect((await getRackDetail(db, to.id))?.devices.map((d) => d.id)).toEqual([id]);
    });

    it("rack harus di room yang dipilih", async () => {
      const rack = await newRack();
      const result = await asAdmin(() =>
        createDevice(
          deviceInput({ roomId: ids.otherRoom, rackId: rack.id, face: "front", positionU: 1 }),
        ),
      );
      expect(result).toMatchObject({
        ok: false,
        fieldErrors: { rackId: "Rack tidak berada di room terpilih." },
      });
    });

    it("sisi dan posisi U wajib bila di rack dan model bukan 0U", async () => {
      const rack = await newRack();
      expect(await asAdmin(() => createDevice(deviceInput({ rackId: rack.id })))).toMatchObject({
        ok: false,
        code: "validation",
        fieldErrors: { face: "Pilih sisi.", positionU: "Pilih posisi U." },
      });
    });

    it("US-RAK-03 AC2: melebihi kapasitas daya rack hanya peringatan, penyimpanan tetap berhasil", async () => {
      // RK-A01: 4.300 / 5.000 W; R750 1.100 W → 5.400 W.
      const id = await newDevice({
        modelId: ids.r750,
        rackId: ids.rackA01,
        face: "front",
        positionU: 1,
      });
      const rack = await getRackDetail(db, ids.rackA01);
      expect(rack?.power.totalW).toBe(5400);
      expect(rack?.capacity).toEqual({ percent: 108, over: true });
      unwrap(await asAdmin(() => deleteDevice({ id })));
    });
  });

  describe("US-DEV-03 status device (PRD §11 R3)", () => {
    it("AC1, AC2: Stok tanpa penempatan tersimpan; Stok dengan penempatan ditolak", async () => {
      const stock = await newDevice({ status: "stock", roomId: null });
      expect(await deviceRow(stock)).toMatchObject({ status: "stock", roomId: null, rackId: null });
      for (const status of ["stock", "retired"]) {
        expect(await asAdmin(() => createDevice(deviceInput({ status })))).toMatchObject({
          ok: false,
          code: "validation",
          fieldErrors: { roomId: "Device berstatus Stok atau Pensiun tidak punya penempatan." },
        });
      }
    });

    it("AC4: Maintenance tidak dapat dipilih manual", async () => {
      expect(
        await asAdmin(() => createDevice(deviceInput({ status: "maintenance" }))),
      ).toMatchObject({
        ok: false,
        fieldErrors: { status: "Pilih status." },
      });
    });

    it("pindah ke stok: di audit log device tampil di atas cable yang dilepas (urutan tetap)", async () => {
      const rack = await newRack();
      const id = await newDevice({ rackId: rack.id, face: "front", positionU: 20 });
      const peerA = await newDevice({ rackId: rack.id, face: "front", positionU: 22 });
      const peerB = await newDevice({ rackId: rack.id, face: "front", positionU: 24 });
      const [eth0, eth1] = await portsOf(id);
      const [peerPortA] = await portsOf(peerA);
      const [peerPortB] = await portsOf(peerB);
      const released = await db
        .insert(cables)
        .values([
          { label: uniqueName("C"), type: "cat6", portAId: eth0.id, portBId: peerPortA.id },
          { label: uniqueName("C"), type: "cat6", portAId: eth1.id, portBId: peerPortB.id },
        ])
        .returning();

      unwrap(await asAdmin(() => changeDeviceStatus({ id, status: "stock" })));

      // Urutan sama dengan HAL-27 (listAuditLogs): waktu terbaru dulu.
      const rows = await db
        .select()
        .from(auditLogs)
        .where(inArray(auditLogs.entityId, [id, ...released.map((c) => c.id)]))
        .orderBy(desc(auditLogs.at), desc(auditLogs.id));
      expect(rows.map((row) => `${row.entityType} ${row.action}`)).toEqual([
        "device update",
        "cable delete",
        "cable delete",
        "device create",
      ]);
    });

    it("AC3: Pensiunkan → penempatan dikosongkan, cable dilepas, plan nonaktif, WO Terjadwal dibatalkan; audit tiap perubahan", async () => {
      const rack = await newRack();
      const id = await newDevice({ rackId: rack.id, face: "front", positionU: 10 });
      const peer = await newDevice({ rackId: rack.id, face: "front", positionU: 12 });
      const cable = await connect(id, peer);
      const plan = await newPlan(id, { intervalValue: 3, intervalUnit: "month" });
      const preventive = await newWo(id, {
        type: "preventive",
        planId: plan.id,
        due: "2026-10-06",
      });
      const corrective = await newWo(id, { due: "2026-10-20" });
      const done = await newWo(id, { status: "done", due: "2026-07-06" });

      unwrap(await asAdmin(() => changeDeviceStatus({ id, status: "retired" })));

      expect(await deviceRow(id)).toMatchObject({
        status: "retired",
        roomId: null,
        rackId: null,
        face: null,
        positionU: null,
      });
      expect(await db.select().from(cables).where(eq(cables.id, cable.id))).toEqual([]);
      const [planAfter] = await db
        .select()
        .from(maintenancePlans)
        .where(eq(maintenancePlans.id, plan.id));
      // BR-09: tenggat WO preventif yang dibatalkan + 3 bulan.
      expect(planAfter).toMatchObject({ active: false, nextDue: "2027-01-06" });
      const wos = await db
        .select()
        .from(workOrders)
        .where(inArray(workOrders.id, [preventive.id, corrective.id, done.id]));
      const byId = new Map(wos.map((wo) => [wo.id, wo]));
      for (const wo of [preventive, corrective]) {
        expect(byId.get(wo.id)).toMatchObject({
          status: "cancelled",
          cancelReason: "Device dipindah ke status Pensiun",
        });
        expect(byId.get(wo.id)?.cancelledAt).toBeInstanceOf(Date);
      }
      expect(byId.get(done.id)).toMatchObject({ status: "done", cancelReason: null });

      expect((await auditFor(id)).map((a) => a.action)).toEqual(["create", "update"]);
      expect((await auditFor(cable.id)).map((a) => a.action)).toEqual(["delete"]);
      expect((await auditFor(plan.id)).map((a) => a.action)).toEqual(["update"]);
      expect((await auditFor(preventive.id)).map((a) => a.action)).toEqual(["wo_cancel"]);
      expect((await auditFor(corrective.id)).map((a) => a.action)).toEqual(["wo_cancel"]);
      expect(await auditFor(done.id)).toEqual([]);
    });

    it("AC3: pindah ke Stok lewat form ubah juga menjalankan dampak yang sama", async () => {
      const name = uniqueName("stok");
      const id = await newDevice({ name, rackId: null });
      const peer = await newDevice();
      const cable = await connect(id, peer);
      const wo = await newWo(id);
      unwrap(
        await asAdmin(() =>
          updateDevice({ ...deviceInput({ name, status: "stock", roomId: null }), id }),
        ),
      );
      expect(await deviceRow(id)).toMatchObject({ status: "stock", roomId: null });
      expect(await db.select().from(cables).where(eq(cables.id, cable.id))).toEqual([]);
      const [after] = await db.select().from(workOrders).where(eq(workOrders.id, wo.id));
      expect(after).toMatchObject({
        status: "cancelled",
        cancelReason: "Device dipindah ke status Stok",
      });
    });

    it("AC5: ada WO Dikerjakan → perubahan status ditolak dengan nomor WO-nya", async () => {
      const name = uniqueName("mnt");
      const id = await newDevice({ name });
      const wo = await newWo(id, { status: "in_progress" });
      const message = `Status tidak dapat diubah karena ${wo.number} sedang dikerjakan. Selesaikan atau batalkan WO tersebut terlebih dahulu.`;
      expect(await asAdmin(() => changeDeviceStatus({ id, status: "stock" }))).toEqual({
        ok: false,
        code: "conflict",
        message,
        fieldErrors: { status: message },
      });
      expect(
        await asAdmin(() =>
          updateDevice({ ...deviceInput({ name, status: "retired", roomId: null }), id }),
        ),
      ).toMatchObject({ ok: false, code: "conflict", message });
      expect((await deviceRow(id)).status).toBe("active");
    });

    it("BR-11: device dengan WO Dikerjakan tampil Maintenance; penempatan tetap bisa diubah", async () => {
      const name = uniqueName("mnt");
      const id = await newDevice({ name });
      const wo = await newWo(id, { status: "in_progress" });
      const detail = await getDeviceDetail(db, id);
      expect(detail).toMatchObject({ status: "maintenance", inProgressWos: [wo.number] });
      const rack = await newRack();
      unwrap(
        await asAdmin(() =>
          updateDevice({
            ...deviceInput({ name, rackId: rack.id, face: "front", positionU: 4 }),
            id,
          }),
        ),
      );
      expect((await deviceRow(id)).rackId).toBe(rack.id);
    });

    it("Pensiun → Aktif boleh (device dipasang ulang)", async () => {
      const name = uniqueName("ulang");
      const id = await newDevice({ name, status: "retired", roomId: null });
      unwrap(await asAdmin(() => updateDevice({ ...deviceInput({ name }), id })));
      expect(await deviceRow(id)).toMatchObject({ status: "active", roomId: ids.room });
    });
  });

  describe("US-DEV-05 hapus device (BR-14)", () => {
    it("AC1: tanpa riwayat WO → device, port, cable, dan maintenance plan terhapus; audit per baris", async () => {
      const id = await newDevice();
      const peer = await newDevice();
      const cable = await connect(id, peer);
      const plan = await newPlan(id);
      const portIds = (await portsOf(id)).map((p) => p.id);

      expect(await asAdmin(() => deleteDevice({ id }))).toEqual({ ok: true, data: undefined });
      expect(await db.select().from(devices).where(eq(devices.id, id))).toEqual([]);
      expect(await db.select().from(ports).where(inArray(ports.id, portIds))).toEqual([]);
      expect(await db.select().from(cables).where(eq(cables.id, cable.id))).toEqual([]);
      expect(
        await db.select().from(maintenancePlans).where(eq(maintenancePlans.id, plan.id)),
      ).toEqual([]);
      expect(await portsOf(peer)).toHaveLength(4);
      const audit = await auditFor(id);
      expect(audit.map((a) => a.action)).toEqual(["create", "delete"]);
      expect(audit[1].before).toMatchObject({ ports: ["eth0", "eth1", "PSU1", "PSU2"] });
      expect((await auditFor(cable.id)).map((a) => a.action)).toEqual(["delete"]);
      expect((await auditFor(plan.id)).map((a) => a.action)).toEqual(["delete"]);
    });

    it("menu baris HAL-08: data MOD-06 sama dengan header HAL-10 (port, cable, plan, WO)", async () => {
      const id = await newDevice();
      const peer = await newDevice();
      await connect(id, peer);
      await newPlan(id);
      const wo = await newWo(id);
      const data = await asAdmin(() => getDeviceActionData({ id }));
      expect(data).toMatchObject({
        ok: true,
        data: {
          id,
          storedStatus: "active",
          maintenance: false,
          leaveImpact: { cables: 1, activePlans: 1, scheduledWos: [wo.number] },
          deleteImpact: { ports: 4, cables: 1, plans: 1, workOrders: 1 },
        },
      });
      expect(
        await asAdmin(() => getDeviceActionData({ id: "6f1c2b8e-4a5d-4c3b-9e7f-1a2b3c4d5e6f" })),
      ).toMatchObject({ ok: false, code: "not_found" });
    });

    it("AC2: punya riwayat WO (Selesai atau Dibatalkan) → ditolak dengan saran Pensiun", async () => {
      for (const status of ["done", "cancelled"] as const) {
        const id = await newDevice();
        await newWo(id, { status });
        expect(await asAdmin(() => deleteDevice({ id }))).toEqual({
          ok: false,
          code: "in_use",
          message: "Device ini punya riwayat work order. Ubah statusnya menjadi Pensiun.",
        });
        expect(await deviceRow(id)).toBeDefined();
      }
    });
  });
});
