import { eq, sql } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";

import { resetDemoData } from "../../db/seed/reset";
import { addDays, todayWIB } from "@/domain/dates";
import { EFFECTIVE_DEVICE_STATUSES } from "@/domain/enums";
import { getDb } from "@/server/db/client";
import { devices, workOrders } from "@/server/db/schema";
import { getDashboard } from "@/server/queries/dashboard";
import { listDevices } from "@/server/queries/devices";
import { getLocationTree } from "@/server/queries/locations";
import { listWorkOrders } from "@/server/queries/work-orders";
import { withRollback } from "./db-helpers";
import { canRunAuthTests, SEED_PASSWORD } from "./helpers";

/**
 * Query HAL-02 Dashboard (US-DASH-01) terhadap data demo (PRD Lampiran A): angka dashboard
 * harus sama dengan daftar yang dibuka dari angka itu (AC2), dan data demo hanya dibaca.
 */
const db = getDb();
const today = todayWIB();

describe.skipIf(!canRunAuthTests)("query dashboard", () => {
  beforeAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
  });

  it("AC1, T14: jumlah device per status sama dengan HAL-08 per status; srv-db-01 terhitung Maintenance", async () => {
    const dashboard = await getDashboard(db, today);
    expect(dashboard.statusCounts).toEqual({ active: 31, maintenance: 1, stock: 2, retired: 1 });
    for (const status of EFFECTIVE_DEVICE_STATUSES) {
      const page = await listDevices(db, { q: "", page: 1, status }, today);
      expect(page.total).toBe(dashboard.statusCounts[status]);
    }
    const maintenance = await listDevices(db, { q: "", page: 1, status: "maintenance" }, today);
    expect(maintenance.rows.map((row) => row.name)).toEqual(["srv-db-01"]);
    expect(dashboard.setup).toBeNull();
  });

  it("AC1, AC3: peta room berisi site, room beserta jumlah rack, dan device tanpa rack per room", async () => {
    const { sites } = await getDashboard(db, today);
    expect(sites.map((site) => site.name)).toEqual(["Kampus Utama"]);
    const [gedungA, gedungB] = sites[0].rooms;
    expect([gedungA.name, gedungA.rackCount, gedungB.name, gedungB.rackCount]).toEqual([
      "Ruang Server Gedung A",
      4,
      "Ruang Server Gedung B",
      0,
    ]);
    expect(gedungA.racks.map((rack) => rack.name)).toEqual([
      "RK-A01",
      "RK-A02",
      "RK-A03",
      "RK-A04",
    ]);
    expect(gedungA.floorDevices.map((device) => [device.name, device.status])).toEqual([
      ["crac-01", "active"],
      ["crac-02", "active"],
      ["ups-01", "active"],
      ["ups-02", "active"],
    ]);
    expect(gedungB.racks).toEqual([]);
    expect(gedungB.floorDevices).toEqual([]);
  });

  it("BR-04, BR-19: utilisasi dan estimasi daya setiap rack sama dengan pohon lokasi (HAL-06)", async () => {
    const [{ sites }, tree] = await Promise.all([getDashboard(db, today), getLocationTree(db)]);
    const expected = tree[0].rooms[0].racks.map((rack) => ({
      name: rack.name,
      usagePercent: rack.usage.percent,
      powerW: rack.power.totalW,
    }));
    expect(
      sites[0].rooms[0].racks.map(({ name, usagePercent, powerW }) => ({
        name,
        usagePercent,
        powerW,
      })),
    ).toEqual(expected);
    expect(expected.every((rack) => rack.usagePercent > 0 && rack.powerW > 0)).toBe(true);
  });

  it("KOM-34: elevation mini menggambar device ber-U (bukan PDU 0U) dengan warna device function", async () => {
    const { sites } = await getDashboard(db, today);
    const rackA01 = sites[0].rooms[0].racks[0];
    const names = rackA01.blocks.map((block) => block.deviceName);
    expect(names).toContain("srv-web-01");
    expect(names).toContain("core-sw-01");
    expect(names).not.toContain("pdu-a01-a");
    const server = rackA01.blocks.find((block) => block.deviceName === "srv-web-01");
    expect(server).toMatchObject({ side: "both", color: "server" });
    expect(rackA01.blocks.find((block) => block.deviceName === "core-sw-01")?.color).toBe(
      "network",
    );
  });

  it("AC1, BR-10: Perlu perhatian berisi WO terlambat lalu WO bertenggat 7 hari ke depan, sama dengan filter HAL-13 7 hari ke depan", async () => {
    const { attention } = await getDashboard(db, today);
    expect(attention.overdue.map((wo) => wo.title)).toEqual(["Cek fisik server srv-db-01"]);
    expect(attention.upcoming.map((wo) => wo.title)).toEqual([
      "Disk 7 stor-01 predictive failure",
      "Alarm kelembapan tinggi crac-02",
      "Cek baterai ups-01",
      "Bersihkan filter crac-01",
      "PSU2 srv-backup-01 belum tersambung",
      "Update firmware sw-tor-01",
    ]);
    expect(attention.total).toBe(7);
    expect(attention.overdue[0]).toMatchObject({ status: "in_progress", technicianName: "Rina" });
    expect(attention.upcoming.find((wo) => wo.title === "Bersihkan filter crac-01")).toMatchObject({
      technicianName: null,
    });

    const seeAll = await listWorkOrders(db, { q: "", page: 1, due: "week", today });
    const shown = [...attention.overdue, ...attention.upcoming].map((wo) => wo.id).sort();
    expect(seeAll.rows.map((row) => row.id).sort()).toEqual(shown);
  });

  it("AC1: WO bertenggat 8 hari lagi dan WO tertutup tidak masuk Perlu perhatian", async () => {
    await withRollback(async (tx) => {
      const [wo] = await tx
        .select({ id: workOrders.id })
        .from(workOrders)
        .where(eq(workOrders.title, "Update firmware sw-tor-01"));
      await tx
        .update(workOrders)
        .set({ due: addDays(today, 8) })
        .where(eq(workOrders.id, wo.id));
      const later = await getDashboard(tx, today);
      expect(later.attention.total).toBe(6);
      expect(
        [...later.attention.overdue, ...later.attention.upcoming].some((w) => w.id === wo.id),
      ).toBe(false);
      // Sehari kemudian tenggatnya tinggal 7 hari: masuk lagi.
      const nextDay = await getDashboard(tx, addDays(today, 1));
      expect(nextDay.attention.upcoming.some((w) => w.id === wo.id)).toBe(true);
    });
  });

  it("AC1: Garansi berisi device habis lalu yang paling dekat habis, sama dengan filter HAL-08 Habis atau segera habis", async () => {
    const { warranty } = await getDashboard(db, today);
    expect(warranty.items.map((device) => device.name)).toEqual([
      "srv-db-01",
      "sw-tor-03",
      "srv-app-02",
      "srv-mail-01",
    ]);
    expect(warranty.total).toBe(4);
    const seeAll = await listDevices(db, { q: "", page: 1, warranty: "attention" }, today);
    expect(seeAll.rows.map((row) => row.id).sort()).toEqual(
      warranty.items.map((device) => device.id).sort(),
    );
  });

  it("§6.4: tanpa device sama sekali, dashboard berisi hitungan langkah awal", async () => {
    await withRollback(async (tx) => {
      // TRUNCATE ikut dibatalkan di akhir transaksi; CASCADE mengosongkan port, cable, WO, dst.
      await tx.execute(sql`truncate table ${devices} cascade`);
      const dashboard = await getDashboard(tx, today);
      expect(dashboard.setup).toEqual({
        sites: 1,
        rooms: 2,
        racks: 4,
        manufacturers: expect.any(Number),
        deviceFunctions: 8,
        models: expect.any(Number),
        devices: 0,
      });
      expect(dashboard.setup?.manufacturers).toBeGreaterThan(0);
      expect(dashboard.setup?.models).toBeGreaterThan(0);
    });
  });
});
