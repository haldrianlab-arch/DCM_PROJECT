import { describe, expect, it } from "vitest";

import { formatWoNumber } from "@/domain/identifiers";
import { models, workOrders } from "@/server/db/schema";
import { getLocationTree, getRackDetail } from "@/server/queries/locations";
import { canRunDbTests, createFixture, withRollback } from "./db-helpers";

/**
 * Query halaman Lokasi dan Detail rack dengan device uji (US-RAK-02). Device baru bisa dibuat
 * lewat aplikasi di PR 6, jadi data uji disisipkan di transaksi yang selalu dibatalkan
 * (`withRollback`): database tidak pernah berubah.
 */
describe.skipIf(!canRunDbTests)("US-RAK-02 query elevation dan pohon lokasi", () => {
  it("AC3: U terpakai per sisi dan AC6: estimasi daya dihitung dari device di rack", async () => {
    await withRollback(async (tx) => {
      const f = await createFixture(tx);
      // Fixture: device full-depth 1U di U1, model tanpa data daya.
      const [server] = await tx
        .insert(models)
        .values({
          manufacturerId: f.manufacturer.id,
          name: "Server 2U",
          heightU: 2,
          fullDepth: true,
          maxPowerW: 750,
        })
        .returning();
      const [half] = await tx
        .insert(models)
        .values({ manufacturerId: f.manufacturer.id, name: "Switch", heightU: 1, maxPowerW: 150 })
        .returning();
      const [pdu] = await tx
        .insert(models)
        .values({ manufacturerId: f.manufacturer.id, name: "PDU 0U", heightU: 0, maxPowerW: 20 })
        .returning();
      await f.createDevice({ modelId: server.id, positionU: 10 });
      await f.createDevice({ modelId: half.id, positionU: 42, face: "rear" });
      await f.createDevice({ modelId: pdu.id, positionU: null, face: null });

      const detail = await getRackDetail(tx, f.rack.id);
      expect(detail).toMatchObject({
        name: "RK-UJI",
        heightU: 42,
        deviceCount: 4,
        // 1U full (1) + 2U full (2) + 1U half (0,5); 0U tidak dihitung.
        usage: { usedU: 3.5, freeU: 38.5, percent: 8 },
        // 750 + 150 + 20 (0U ikut); model fixture tanpa data daya dilaporkan.
        power: { totalW: 920, withoutPowerData: 1 },
        capacity: null,
        room: { id: f.room.id, name: "Ruang Uji" },
        site: { id: f.site.id },
      });
      expect(detail?.devices.map((d) => d.heightU).sort()).toEqual([0, 1, 1, 2]);
    });
  });

  it("AC2: device membawa model, full-depth, sisi, dan posisi untuk elevation", async () => {
    await withRollback(async (tx) => {
      const f = await createFixture(tx);
      const detail = await getRackDetail(tx, f.rack.id);
      expect(detail?.devices).toEqual([
        expect.objectContaining({
          id: f.device.device.id,
          assetTag: f.device.device.assetTag,
          modelName: `${f.manufacturer.name} Model Uji`,
          functionName: f.fn.name,
          fullDepth: true,
          face: "front",
          positionU: 1,
          status: "active",
        }),
      ]);
    });
  });

  it("AC1: device Aktif dengan WO Dikerjakan tampil berstatus Maintenance (BR-11)", async () => {
    await withRollback(async (tx) => {
      const f = await createFixture(tx);
      await tx.insert(workOrders).values({
        number: formatWoNumber(900001),
        type: "corrective",
        title: "Ganti kipas",
        deviceId: f.device.device.id,
        due: "2026-12-03",
        technicianId: f.technician.id,
        status: "in_progress",
      });
      const detail = await getRackDetail(tx, f.rack.id);
      expect(detail?.devices[0].status).toBe("maintenance");
    });
  });

  it("AC1: rack yang tidak ada → null (HAL-30)", async () => {
    await withRollback(async (tx) => {
      expect(await getRackDetail(tx, crypto.randomUUID())).toBeNull();
    });
  });

  it("AC3: pohon lokasi berisi ringkasan rack, device tanpa rack, dan jumlah device room", async () => {
    await withRollback(async (tx) => {
      const f = await createFixture(tx);
      const floor = await f.createDevice({ rackId: null, positionU: null, face: null });

      const tree = await getLocationTree(tx);
      const site = tree.find((s) => s.id === f.site.id);
      expect(site?.rooms).toHaveLength(1);
      const room = site!.rooms[0];
      expect(room.deviceCount).toBe(2);
      expect(room.floorDevices.map((d) => d.id)).toEqual([floor.device.id]);
      expect(room.racks).toEqual([
        expect.objectContaining({
          id: f.rack.id,
          deviceCount: 1,
          usage: { usedU: 1, freeU: 41, percent: 2 },
          power: { totalW: 0, withoutPowerData: 1 },
        }),
      ]);
    });
  });
});
