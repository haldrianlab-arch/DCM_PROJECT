import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";

import { resetDemoData } from "../../db/seed/reset";
import { addDays, todayWIB } from "@/domain/dates";
import { getDb } from "@/server/db/client";
import { deviceFunctions, devices, racks, rooms, workOrders } from "@/server/db/schema";
import {
  findDeviceByAssetTag,
  getDeviceDetail,
  getDeviceFilterOptions,
  getDeviceFormOptions,
  listDevices,
  NO_RACK,
  type DeviceListFilters,
} from "@/server/queries/devices";
import type { DbLike } from "@/server/queries/locations";
import { withRollback } from "./db-helpers";
import { canRunAuthTests, SEED_PASSWORD } from "./helpers";

/**
 * Query halaman device (HAL-08, HAL-09, HAL-10) terhadap data demo (35 device, PR 6 dan PR 9). Data
 * tambahan (WO Dikerjakan, device baru) disisipkan di transaksi yang selalu dibatalkan.
 */
const db = getDb();
const today = todayWIB();
const all: DeviceListFilters = { q: "", page: 1 };

async function names(filters: Partial<DeviceListFilters>, at = today, conn: DbLike = db) {
  const page = await listDevices(conn, { ...all, ...filters }, at);
  return page.rows.map((row) => row.name);
}

describe.skipIf(!canRunAuthTests)("query device", () => {
  beforeAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
  });

  describe("HAL-08 daftar device", () => {
    it("25 baris per halaman, urut nama; halaman 2 berisi sisanya", async () => {
      const first = await listDevices(db, all, today);
      expect(first.total).toBe(35);
      expect(first.rows).toHaveLength(25);
      expect(first.rows[0].name).toBe("core-sw-01");
      const second = await listDevices(db, { ...all, page: 2 }, today);
      expect(second.rows).toHaveLength(10);
      expect(await listDevices(db, { ...all, page: 99 }, today)).toMatchObject({ page: 2 });
    });

    it("baris berisi asset tag, function, model, lokasi singkat, status, dan garansi", async () => {
      const { rows } = await listDevices(db, { ...all, q: "srv-web-01" }, today);
      expect(rows).toEqual([
        {
          id: expect.any(String),
          name: "srv-web-01",
          assetTag: "DCM-0001",
          functionName: "Server",
          modelLabel: "Dell PowerEdge R650",
          location: "RK-A01 · U40",
          status: "active",
          warrantyEnd: addDays(today, 520),
          warranty: "ok",
        },
      ]);
      const floor = await listDevices(db, { ...all, q: "ups-01" }, today);
      expect(floor.rows[0].location).toBe("Ruang Server Gedung A · tanpa rack");
      const stock = await listDevices(db, { ...all, q: "srv-app-03" }, today);
      expect(stock.rows[0]).toMatchObject({ location: "—", status: "stock" });
      const pdu = await listDevices(db, { ...all, q: "pdu-a01-a" }, today);
      expect(pdu.rows[0]).toMatchObject({ location: "RK-A01 · 0U", warranty: null });
      const twoU = await listDevices(db, { ...all, q: "srv-app-01" }, today);
      expect(twoU.rows[0].location).toBe("RK-A02 · U39-U40");
    });

    it("cari pada nama, asset tag, dan serial (tanpa beda huruf besar kecil)", async () => {
      expect(await names({ q: "SRV-DB" })).toEqual(["srv-db-01", "srv-db-02"]);
      expect(await names({ q: "DCM-0034" })).toEqual(["srv-old-01"]);
      const [owner] = await db.select().from(devices).where(eq(devices.name, "fw-01"));
      expect(await names({ q: owner.serial!.toLowerCase() })).toEqual(["fw-01"]);
      expect(await names({ q: "100%" })).toEqual([]);
    });

    it("filter status Stok, Pensiun, dan Maintenance (dari WO Dikerjakan, T14)", async () => {
      expect(await names({ status: "stock" })).toEqual(["srv-app-03", "sw-spare-01"]);
      expect(await names({ status: "retired" })).toEqual(["srv-old-01"]);
      // Data demo PR 10: WO-0010 srv-db-01 Dikerjakan, satu-satunya device Maintenance.
      expect(await names({ status: "maintenance" })).toEqual(["srv-db-01"]);
      await withRollback(async (tx) => {
        const [device] = await tx.select().from(devices).where(eq(devices.name, "srv-web-01"));
        await tx.insert(workOrders).values({
          number: "WO-TES-0001",
          type: "corrective",
          title: "Ganti disk",
          deviceId: device.id,
          due: today,
          status: "in_progress",
        });
        expect(await names({ status: "maintenance" }, today, tx)).toEqual([
          "srv-db-01",
          "srv-web-01",
        ]);
        expect(await names({ status: "active" }, today, tx)).not.toContain("srv-web-01");
        const { rows } = await listDevices(tx, { ...all, q: "srv-web-01" }, today);
        expect(rows[0].status).toBe("maintenance");
      });
    });

    it("filter device function, room, rack, dan Tanpa rack", async () => {
      const [ups] = await db.select().from(deviceFunctions).where(eq(deviceFunctions.name, "UPS"));
      expect(await names({ functionId: ups.id })).toEqual(["ups-01", "ups-02"]);
      const [roomB] = await db.select().from(rooms).where(eq(rooms.name, "Ruang Server Gedung B"));
      expect(await names({ roomId: roomB.id })).toEqual([]);
      const [a03] = await db.select().from(racks).where(eq(racks.name, "RK-A03"));
      expect(await names({ rack: a03.id })).toEqual([
        "pdu-a03-a",
        "pdu-a03-b",
        "srv-file-01",
        "srv-mail-01",
        "srv-web-03",
        "sw-tor-03",
      ]);
      expect(await names({ rack: NO_RACK })).toEqual(["crac-01", "crac-02", "ups-01", "ups-02"]);
    });

    it("filter garansi: habis dan segera habis (≤ 30 hari); batas hari ke-30 ikut", async () => {
      expect(await names({ warranty: "expired" })).toEqual(["srv-db-01"]);
      expect(await names({ warranty: "soon" })).toEqual(["srv-app-02", "srv-mail-01", "sw-tor-03"]);
      // Dua hari kemudian: srv-mail-01 (hari ke-28) tetap segera habis, ups-01 (88) belum.
      expect(await names({ warranty: "soon" }, addDays(today, 2))).toContain("srv-mail-01");
      // 30 hari sebelum sw-tor-03 berakhir masih "segera habis", 31 hari belum.
      expect(await names({ warranty: "soon" }, addDays(today, -11))).toContain("sw-tor-03");
      expect(await names({ warranty: "soon" }, addDays(today, -12))).not.toContain("sw-tor-03");
    });

    it("P1 PR 13: filter habis atau segera habis menggabungkan keduanya (isi Lihat semua Garansi)", async () => {
      expect(await names({ warranty: "attention" })).toEqual([
        "srv-app-02",
        "srv-db-01",
        "srv-mail-01",
        "sw-tor-03",
      ]);
      // ups-01 (hari ke-88) ikut tepat 30 hari sebelum garansinya habis; srv-db-01 tetap ikut.
      const later = await names({ warranty: "attention" }, addDays(today, 58));
      expect(later).toContain("ups-01");
      expect(later).toContain("srv-db-01");
      expect(await names({ warranty: "attention" }, addDays(today, 57))).not.toContain("ups-01");
    });

    it("pilihan filter: device function, room, dan rack berurutan nama", async () => {
      const options = await getDeviceFilterOptions(db);
      expect(options.functions).toHaveLength(8);
      expect(options.rooms.map((r) => r.name)).toEqual([
        "Ruang Server Gedung A",
        "Ruang Server Gedung B",
      ]);
      expect(options.racks.map((r) => r.name)).toEqual(["RK-A01", "RK-A02", "RK-A03", "RK-A04"]);
    });
  });

  describe("HAL-09 pilihan form", () => {
    it("model dengan tinggi, kedalaman, dan daya; rack dengan isinya untuk pratinjau", async () => {
      const options = await getDeviceFormOptions(db);
      expect(options.models).toHaveLength(11);
      expect(options.models.find((m) => m.label === "APC AP8941")).toMatchObject({
        heightU: 0,
        maxPowerW: null,
      });
      expect(options.rooms[0]).toMatchObject({
        name: "Ruang Server Gedung A",
        siteName: "Kampus Utama",
      });
      const a01 = options.racks.find((r) => r.name === "RK-A01");
      expect(a01).toMatchObject({
        heightU: 42,
        powerCapacityW: 5000,
        roomName: "Ruang Server Gedung A",
      });
      expect(a01?.residents).toHaveLength(8);
      expect(a01?.residents.find((d) => d.name === "srv-web-01")).toEqual({
        deviceId: expect.any(String),
        name: "srv-web-01",
        assetTag: "DCM-0001",
        status: "active",
        modelName: "Dell PowerEdge R650",
        functionName: "Server",
        positionU: 40,
        face: "front",
        heightU: 1,
        fullDepth: true,
        maxPowerW: 800,
      });
    });
  });

  describe("HAL-10 detail device", () => {
    it("identitas, lokasi lengkap, port dari model, dan isi rack untuk elevation mini", async () => {
      const [row] = await db.select().from(devices).where(eq(devices.name, "srv-web-01"));
      const detail = await getDeviceDetail(db, row.id);
      expect(detail).toMatchObject({
        name: "srv-web-01",
        assetTag: "DCM-0001",
        status: "active",
        model: { label: "Dell PowerEdge R650", heightU: 1 },
        function: { name: "Server" },
        site: { name: "Kampus Utama" },
        room: { name: "Ruang Server Gedung A" },
        rack: { name: "RK-A01", heightU: 42 },
        face: "front",
        positionU: 40,
        location: "RK-A01 · U40",
        inProgressWos: [],
        impact: { cables: 3, activePlans: 1, plans: 1, scheduledWos: [], workOrders: 0 },
      });
      expect(detail?.ports.map((p) => p.name)).toEqual(["eth0", "eth1", "PSU1", "PSU2"]);
      expect(detail?.rackResidents).toHaveLength(8);
    });

    it("tab Port & cable: setiap port dengan device · port di ujung lain dan label cable (PR 7)", async () => {
      const [row] = await db.select().from(devices).where(eq(devices.name, "srv-web-01"));
      const detail = await getDeviceDetail(db, row.id);
      expect(
        detail?.ports.map((p) => [
          p.name,
          p.connection && [
            p.connection.peer.deviceName,
            p.connection.peer.portName,
            p.connection.cableLabel,
          ],
        ]),
      ).toEqual([
        ["eth0", ["sw-tor-01", "port1", "C-0001"]],
        ["eth1", null],
        ["PSU1", ["pdu-a01-a", "outlet1", "C-0013"]],
        ["PSU2", ["pdu-a01-b", "outlet1", "C-0014"]],
      ]);
    });

    it("device Stok tanpa penempatan: lokasi kosong, tanpa isi rack", async () => {
      const [row] = await db.select().from(devices).where(eq(devices.name, "srv-app-03"));
      expect(await getDeviceDetail(db, row.id)).toMatchObject({
        status: "stock",
        site: null,
        room: null,
        rack: null,
        location: "—",
        rackResidents: [],
      });
    });

    it("id yang tidak ada → null", async () => {
      expect(await getDeviceDetail(db, "6f1c2b8e-4a5d-4c3b-9e7f-1a2b3c4d5e6f")).toBeNull();
    });
  });

  describe("tujuan pindai QR: cari lewat asset tag (US-QR-02)", () => {
    it("asset tag demo → device yang benar (AC1)", async () => {
      const [row] = await db.select().from(devices).where(eq(devices.name, "srv-web-01"));
      expect(await findDeviceByAssetTag(db, "DCM-0001")).toEqual({
        id: row.id,
        assetTag: "DCM-0001",
        name: "srv-web-01",
      });
    });

    it("asset tag tidak terdaftar → null", async () => {
      expect(await findDeviceByAssetTag(db, "DCM-9999")).toBeNull();
    });

    it("nama device diubah: QR lama tetap membuka device yang sama (AC3)", async () => {
      await withRollback(async (tx) => {
        const [row] = await tx.select().from(devices).where(eq(devices.name, "srv-web-01"));
        await tx.update(devices).set({ name: "srv-web-01-baru" }).where(eq(devices.id, row.id));
        expect(await findDeviceByAssetTag(tx, row.assetTag)).toEqual({
          id: row.id,
          assetTag: row.assetTag,
          name: "srv-web-01-baru",
        });
      });
    });

    it("device Pensiun tetap ditemukan (stiker masih menempel di barangnya)", async () => {
      const [row] = await db.select().from(devices).where(eq(devices.name, "srv-old-01"));
      expect(row.status).toBe("retired");
      expect(await findDeviceByAssetTag(db, row.assetTag)).toMatchObject({ id: row.id });
    });
  });
});
