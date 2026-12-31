import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";

import { DEMO_PLANS } from "../../db/seed/plans";
import { resetDemoData } from "../../db/seed/reset";
import { addDays, todayWIB } from "@/domain/dates";
import { getDb } from "@/server/db/client";
import { devices, maintenancePlans, workOrders } from "@/server/db/schema";
import {
  getDevicePlans,
  getPlanDetail,
  getPlanFilterDevices,
  getPlanFormOptions,
  listPlans,
  type PlanListFilters,
} from "@/server/queries/plans";
import { uniqueName, withRollback } from "./db-helpers";
import { canRunAuthTests, SEED_PASSWORD } from "./helpers";

/**
 * Query maintenance plan (HAL-16, HAL-17, HAL-18, tab Maintenance HAL-10) terhadap 19 plan
 * demo (PR 9, keputusan P1). WO disisipkan di transaksi yang selalu dibatalkan.
 */
const db = getDb();
const all: PlanListFilters = { q: "", page: 1 };
const today = todayWIB();

async function titles(filters: Partial<PlanListFilters>) {
  const page = await listPlans(db, { ...all, ...filters });
  return page.rows.map((row) => row.title);
}

async function planId(title: string) {
  const [row] = await db
    .select({ id: maintenancePlans.id })
    .from(maintenancePlans)
    .where(eq(maintenancePlans.title, title));
  return row.id;
}

async function deviceId(name: string) {
  const [row] = await db.select({ id: devices.id }).from(devices).where(eq(devices.name, name));
  return row.id;
}

describe.skipIf(!canRunAuthTests)("query maintenance plan", () => {
  beforeAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
  });

  describe("HAL-16 daftar", () => {
    it("aktif dulu, lalu tenggat terdekat; plan nonaktif di akhir", async () => {
      const page = await listPlans(db, all);
      expect(page.total).toBe(20);
      // Tenggat plan yang punya riwayat WO demo (PR 10) bisa bergeser paling banyak 3 hari di
      // akhir bulan (db/seed/work-orders.ts), jadi urutan ups-01, crac-01, dan sw-tor-01 dapat
      // bertukar; yang diperiksa: srv-db-01 (terlambat) paling atas dan urutan tenggat naik.
      const top = page.rows.slice(0, 4);
      expect(top[0].title).toBe("Cek fisik server srv-db-01");
      expect(top.map((r) => r.title).sort()).toEqual([
        "Bersihkan filter crac-01",
        "Cek baterai ups-01",
        "Cek fisik server srv-db-01",
        "Update firmware sw-tor-01",
      ]);
      const active = page.rows.filter((r) => r.active).map((r) => r.nextDue);
      expect(active).toEqual([...active].sort());
      expect(page.rows[19]).toMatchObject({ title: "Cek fisik server srv-old-01", active: false });
      const ups = page.rows.find((r) => r.title === "Cek baterai ups-01");
      expect(ups).toMatchObject({
        deviceName: "ups-01",
        intervalValue: 3,
        intervalUnit: "month",
        technicianName: "Joko",
      });
      expect(ups!.nextDue >= addDays(today, 2) && ups!.nextDue <= addDays(today, 5)).toBe(true);
    });

    it("cari judul atau nama device, beberapa kata sekaligus", async () => {
      expect(await titles({ q: "baterai" })).toEqual(["Cek baterai ups-01", "Cek baterai ups-02"]);
      expect(await titles({ q: "baterai ups-02" })).toEqual(["Cek baterai ups-02"]);
      expect(await titles({ q: "CRAC-02" })).toEqual(["Bersihkan filter crac-02"]);
      expect(await titles({ q: "firmware tor-03" })).toEqual(["Update firmware sw-tor-03"]);
      expect(await titles({ q: "tidak-ada" })).toEqual([]);
    });

    it("filter status dan device", async () => {
      expect(await titles({ status: "inactive" })).toEqual(["Cek fisik server srv-old-01"]);
      expect((await listPlans(db, { ...all, status: "active" })).total).toBe(19);
      expect(await titles({ deviceId: await deviceId("sw-tor-02") })).toEqual([
        "Update firmware sw-tor-02",
      ]);
    });

    it("pilihan filter device: hanya device yang punya plan (srv-lms-02 tidak)", async () => {
      const names = (await getPlanFilterDevices(db)).map((d) => d.name);
      expect(names).toHaveLength(20);
      expect(names).toContain("srv-old-01");
      expect(names).not.toContain("srv-lms-02");
    });
  });

  describe("HAL-18 detail", () => {
    it("checklist berurutan, teknisi bawaan, kategori device; belum ada WO", async () => {
      // Plan ups-02 (PR 10) satu-satunya plan UPS tanpa riwayat WO demo.
      const detail = await getPlanDetail(db, await planId("Cek baterai ups-02"));
      expect(detail).toMatchObject({
        title: "Cek baterai ups-02",
        active: true,
        device: { name: "ups-02", status: "active", category: "facility" },
        technician: { name: "Joko" },
        workOrders: [],
        openWos: [],
      });
      expect(detail?.items).toEqual(
        DEMO_PLANS.find((plan) => plan.title === "Cek baterai ups-02")?.items,
      );
    });

    it("tabel WO terbaru dulu; WO terbuka dikenali (BR-08)", async () => {
      await withRollback(async (tx) => {
        const id = await planId("Cek baterai ups-02");
        const [plan] = await tx.select().from(maintenancePlans).where(eq(maintenancePlans.id, id));
        const wo = (due: string, status: "done" | "scheduled") => ({
          number: uniqueName("WO"),
          type: "preventive" as const,
          title: plan.title,
          deviceId: plan.deviceId,
          planId: id,
          due,
          status,
        });
        await tx
          .insert(workOrders)
          .values([wo(addDays(today, -90), "done"), wo(addDays(today, 2), "scheduled")]);
        const detail = await getPlanDetail(tx, id);
        expect(detail?.workOrders.map((w) => [w.due, w.status, w.technicianName])).toEqual([
          [addDays(today, 2), "scheduled", null],
          [addDays(today, -90), "done", null],
        ]);
        expect(detail?.openWos).toHaveLength(1);
      });
    });

    it("plan yang tidak ada → null", async () => {
      expect(await getPlanDetail(db, "6f1c2b8e-4a5d-4c3b-9e7f-1a2b3c4d5e6f")).toBeNull();
    });
  });

  describe("HAL-17 pilihan form", () => {
    it("BR-16: hanya device Aktif/Maintenance; 3 device Stok/Pensiun disembunyikan", async () => {
      const options = await getPlanFormOptions(db);
      const names = options.devices.map((d) => d.name);
      expect(names).toHaveLength(32);
      expect(names).not.toContain("srv-app-03");
      expect(names).not.toContain("srv-old-01");
      expect(options.hiddenDevices).toBe(3);
      expect(options.devices.find((d) => d.name === "ups-01")).toMatchObject({
        category: "facility",
        location: "Ruang Server Gedung A · tanpa rack",
      });
    });

    it("mode ubah: device plan tetap dimuat walau Pensiun", async () => {
      const options = await getPlanFormOptions(db, await deviceId("srv-old-01"));
      expect(options.devices.map((d) => d.name)).toContain("srv-old-01");
    });

    it("BR-12: semua Teknisi beserta keahlian dan statusnya (Admin dan Viewer tidak)", async () => {
      const { technicians } = await getPlanFormOptions(db);
      expect(technicians.map((t) => [t.name, t.skill, t.active])).toEqual([
        ["Joko", "facility", true],
        ["Rina", "it", true],
      ]);
    });
  });

  it("tab Maintenance HAL-10: plan aktif device saja, tenggat terdekat dulu", async () => {
    expect(await getDevicePlans(db, await deviceId("srv-old-01"))).toEqual([]);
    expect(await getDevicePlans(db, await deviceId("srv-lms-02"))).toEqual([]);
    const plans = await getDevicePlans(db, await deviceId("ups-01"));
    expect(plans).toEqual([
      expect.objectContaining({
        title: "Cek baterai ups-01",
        intervalValue: 3,
        intervalUnit: "month",
        technicianName: "Joko",
      }),
    ]);
  });
});
