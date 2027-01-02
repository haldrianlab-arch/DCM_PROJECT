import { and, eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";

import { resetDemoData } from "../../db/seed/reset";
import { planHistoryDues } from "../../db/seed/work-orders";
import { addDays, todayWIB } from "@/domain/dates";
import { taskGroup } from "@/domain/work-order-rules";
import { getDb } from "@/server/db/client";
import { devices, user, workOrders } from "@/server/db/schema";
import {
  getDeviceWorkOrders,
  getMyTasks,
  getTechnicianOptions,
  getWoFilterTechnicians,
  getWorkOrderDetail,
  listWorkOrders,
  NO_TECHNICIAN_FILTER,
  type WoListFilters,
} from "@/server/queries/work-orders";
import { withRollback } from "./db-helpers";
import { canRunAuthTests, SEED_PASSWORD } from "./helpers";

/**
 * Query work order (HAL-13, HAL-15, HAL-03, tab Maintenance HAL-10) terhadap 16 WO demo
 * (PRD Lampiran A, keputusan PR 10 P2). WO dikenali dari judul dan statusnya, bukan nomornya,
 * karena nomor mengikuti waktu dibuat yang relatif terhadap hari ini.
 */
const db = getDb();
const today = todayWIB();
/**
 * Tenggat WO-0010 (srv-db-01, Terlambat): sasarannya hari ini - 3, tetapi bila tanggal itu tidak
 * bisa dicapai dari kelipatan 3 bulan (misalnya 31 Des dari 30 Sep), seed memajukannya ke tanggal
 * terdekat sebelumnya (`planHistoryDues`, shift `early`). Tes memakai fungsi yang sama agar tidak
 * gagal di tanggal seperti itu (bukti testing PR 16, 3 Jan 2027).
 */
const WO10_DUE = planHistoryDues(addDays(today, -3), 1, 3, "month", "early").next;
const all: WoListFilters = { q: "", page: 1, today };

async function list(filters: Partial<WoListFilters>) {
  return listWorkOrders(db, { ...all, ...filters });
}

async function titles(filters: Partial<WoListFilters>) {
  return (await list(filters)).rows.map((row) => row.title);
}

async function deviceId(name: string) {
  const [row] = await db.select({ id: devices.id }).from(devices).where(eq(devices.name, name));
  return row.id;
}

async function userId(email: string) {
  const [row] = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
  return row.id;
}

/** WO demo dari judul (dan status, untuk judul preventif yang berulang). */
async function demoWo(title: string, status?: (typeof workOrders.$inferSelect)["status"]) {
  const rows = await db
    .select()
    .from(workOrders)
    .where(and(eq(workOrders.title, title), status ? eq(workOrders.status, status) : undefined));
  return rows[0];
}

describe.skipIf(!canRunAuthTests)("query work order", () => {
  beforeAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
  });

  describe("HAL-13 daftar (US-WO-05 AC1, AC2; US-WO-06 AC4)", () => {
    it("P6: WO terbuka dulu dengan tenggat terdekat (yang terlambat paling atas), lalu WO tertutup terbaru dulu", async () => {
      const page = await list({});
      expect(page.total).toBe(16);
      const open = page.rows.slice(0, 7);
      expect(open.every((row) => row.status === "scheduled" || row.status === "in_progress")).toBe(
        true,
      );
      expect(open.map((row) => row.due)).toEqual([...open.map((row) => row.due)].sort());
      expect(open[0]).toMatchObject({
        title: "Cek fisik server srv-db-01",
        status: "in_progress",
        deviceName: "srv-db-01",
        technicianName: "Rina",
      });
      const closed = page.rows.slice(7);
      expect(closed).toHaveLength(9);
      expect(closed.map((row) => row.due)).toEqual(
        [...closed.map((row) => row.due)].sort().reverse(),
      );
      expect(closed[0].title).toBe("Kipas fw-01 berbunyi keras");
    });

    it("US-WO-06 AC4: cari nomor WO, judul, atau nama device; setiap kata harus cocok", async () => {
      const wo = await demoWo("Disk 7 stor-01 predictive failure");
      expect(await titles({ q: wo.number.toLowerCase() })).toEqual([wo.title]);
      expect(await titles({ q: "kipas" })).toEqual(["Kipas fw-01 berbunyi keras"]);
      expect((await list({ q: "crac-02" })).total).toBe(3);
      expect((await list({ q: "filter crac-01" })).total).toBe(3);
      expect((await list({ q: "tidak-ada-wo" })).total).toBe(0);
    });

    it("filter status, jenis, dan teknisi", async () => {
      expect(await titles({ status: "in_progress" })).toEqual(["Cek fisik server srv-db-01"]);
      expect((await list({ status: "cancelled" })).rows.map((r) => r.title)).toEqual([
        "Bersihkan filter crac-02",
      ]);
      expect((await list({ type: "corrective" })).total).toBe(6);
      expect((await list({ type: "preventive" })).total).toBe(10);
      expect((await list({ technician: await userId("rina@kampus.ac.id") })).total).toBe(7);
      expect((await list({ technician: await userId("joko@kampus.ac.id") })).total).toBe(8);
    });

    it("filter Belum ada teknisi: WO preventif crac-01 dari plan tanpa teknisi bawaan", async () => {
      const page = await list({ technician: NO_TECHNICIAN_FILTER });
      expect(page.rows.map((r) => [r.title, r.status, r.technicianName])).toEqual([
        ["Bersihkan filter crac-01", "scheduled", null],
      ]);
    });

    it("BR-10: filter terlambat memakai tenggat sebelum hari ini WIB dan hanya WO terbuka", async () => {
      expect(await titles({ due: "overdue" })).toEqual(["Cek fisik server srv-db-01"]);
      // Besok WO stor-01 (tenggat hari ini) ikut terlambat; WO tertutup tidak pernah.
      const tomorrow = await list({ due: "overdue", today: addDays(today, 1) });
      expect(tomorrow.rows.map((r) => r.title)).toEqual([
        "Cek fisik server srv-db-01",
        "Disk 7 stor-01 predictive failure",
      ]);
    });

    it("P1 PR 13: filter 7 hari ke depan berisi WO terbuka bertenggat paling lambat 7 hari lagi, termasuk yang terlambat", async () => {
      const week = await list({ due: "week" });
      expect(week.total).toBe(7);
      expect(week.rows[0].title).toBe("Cek fisik server srv-db-01");
      expect(
        week.rows.every(
          (row) =>
            (row.status === "scheduled" || row.status === "in_progress") &&
            row.due <= addDays(today, 7),
        ),
      ).toBe(true);
      // Sepekan sebelumnya hanya WO yang tenggatnya paling lambat hari ini yang ikut.
      const earlier = await list({ due: "week", today: addDays(today, -7) });
      expect(earlier.rows.every((row) => row.due <= today)).toBe(true);
      expect(earlier.rows.map((row) => row.title)).toContain("Disk 7 stor-01 predictive failure");
      expect(earlier.rows.map((row) => row.title)).not.toContain("Alarm kelembapan tinggi crac-02");
    });

    it("pilihan filter teknisi: teknisi yang pernah ditugaskan, urut nama", async () => {
      expect((await getWoFilterTechnicians(db)).map((t) => t.name)).toEqual(["Joko", "Rina"]);
    });
  });

  describe("HAL-15 detail (US-WO-06 AC1-AC3)", () => {
    it("WO preventif Dikerjakan: plan asal, dibuat Sistem, checklist dengan pelaku centang", async () => {
      const row = await demoWo("Cek fisik server srv-db-01", "in_progress");
      const detail = await getWorkOrderDetail(db, row.id);
      expect(detail).toMatchObject({
        number: row.number,
        type: "preventive",
        status: "in_progress",
        due: WO10_DUE,
        creatorName: null,
        problem: null,
        device: {
          name: "srv-db-01",
          status: "active",
          category: "it",
          location: expect.stringMatching(/^RK-A01 · U38/),
        },
        technician: { name: "Rina", role: "technician", skill: "it", active: true },
        plan: { title: "Cek fisik server srv-db-01", intervalValue: 3, intervalUnit: "month" },
        otherInProgress: [],
      });
      expect(detail?.items.map((i) => [i.done, i.doneByName])).toEqual([
        [true, "Rina"],
        [true, "Rina"],
        [false, null],
        [false, null],
      ]);
      expect(detail?.startedAt).toBeInstanceOf(Date);
    });

    it("US-WO-06 AC3: WO korektif dibuat Admin, dengan deskripsi masalah dan tanpa plan", async () => {
      const row = await demoWo("Disk 7 stor-01 predictive failure");
      expect(await getWorkOrderDetail(db, row.id)).toMatchObject({
        type: "corrective",
        creatorName: "Andi",
        problem: "Controller stor-01 melaporkan predictive failure pada disk 7.",
        plan: null,
        due: today,
      });
    });

    it("WO Dibatalkan menyimpan alasannya; WO Selesai menyimpan catatan dan waktu selesai", async () => {
      const cancelled = await getWorkOrderDetail(db, (await demoWo("Bersihkan filter crac-02")).id);
      const condensate = await demoWo("Air kondensasi menetes dari crac-02");
      expect(cancelled).toMatchObject({
        status: "cancelled",
        cancelReason: `Filter sudah dibersihkan saat perbaikan ${condensate.number}.`,
      });
      expect(cancelled?.cancelledAt).toBeInstanceOf(Date);
      const done = await getWorkOrderDetail(db, condensate.id);
      expect(done?.status).toBe("done");
      expect(done?.resultNote).toMatch(/Saluran kondensasi tersumbat/);
      expect(done?.completedAt).toBeInstanceOf(Date);
    });

    it("WO tanpa teknisi: teknisi kosong", async () => {
      const row = await demoWo("Bersihkan filter crac-01", "scheduled");
      expect((await getWorkOrderDetail(db, row.id))?.technician).toBeNull();
    });

    it("US-WO-04 AC5: WO Dikerjakan lain untuk device yang sama disebut (MOD-07 tidak menulis device kembali Aktif)", async () => {
      await withRollback(async (tx) => {
        const row = await demoWo("Cek fisik server srv-db-01", "in_progress");
        await tx.insert(workOrders).values({
          number: "WO-UJI-LAIN",
          type: "corrective",
          title: "Ganti kipas srv-db-01",
          deviceId: row.deviceId,
          problem: "Kipas 3 berbunyi.",
          due: today,
          status: "in_progress",
        });
        expect((await getWorkOrderDetail(tx, row.id))?.otherInProgress).toEqual(["WO-UJI-LAIN"]);
      });
    });

    it("id yang tidak ada → null", async () => {
      expect(await getWorkOrderDetail(db, "6f1c2b8e-4a5d-4c3b-9e7f-1a2b3c4d5e6f")).toBeNull();
    });

    it("MOD-08: semua Teknisi beserta keahlian dan status aktifnya", async () => {
      expect(await getTechnicianOptions(db)).toEqual([
        expect.objectContaining({ name: "Joko", skill: "facility", active: true }),
        expect.objectContaining({ name: "Rina", skill: "it", active: true }),
      ]);
    });
  });

  describe("HAL-03 Tugas saya (US-WO-05 AC3)", () => {
    it("Rina: hanya WO terbuka miliknya, tenggat terdekat dulu, mengisi keempat kelompok di data demo", async () => {
      const tasks = await getMyTasks(db, await userId("rina@kampus.ac.id"));
      expect(tasks.map((t) => [t.title, t.due])).toEqual([
        ["Cek fisik server srv-db-01", WO10_DUE],
        ["Disk 7 stor-01 predictive failure", today],
        ["PSU2 srv-backup-01 belum tersambung", addDays(today, 4)],
        ["Update firmware sw-tor-01", addDays(today, 5)],
      ]);
      expect(tasks.map((t) => taskGroup(t.due, today))).toEqual([
        "overdue",
        "today",
        "week",
        "week",
      ]);
      expect(tasks[0]).toMatchObject({
        deviceName: "srv-db-01",
        location: expect.stringMatching(/^RK-A01 · U38/),
      });
    });

    it("Joko: dua WO terbuka; WO tertutup dan WO milik teknisi lain tidak ikut", async () => {
      const tasks = await getMyTasks(db, await userId("joko@kampus.ac.id"));
      expect(tasks.map((t) => t.title)).toEqual([
        "Alarm kelembapan tinggi crac-02",
        "Cek baterai ups-01",
      ]);
    });

    it("Viewer tidak punya tugas", async () => {
      expect(await getMyTasks(db, await userId("sari@kampus.ac.id"))).toEqual([]);
    });
  });

  describe("HAL-10 tab Maintenance (design.md HAL-10, bagian PR 10)", () => {
    it("srv-db-01: WO Dikerjakan sebagai WO terbuka; riwayat WO tertutup tenggat terbaru dulu", async () => {
      const { open, history } = await getDeviceWorkOrders(db, await deviceId("srv-db-01"));
      expect(open.map((wo) => [wo.title, wo.status])).toEqual([
        ["Cek fisik server srv-db-01", "in_progress"],
      ]);
      expect(history.map((wo) => [wo.title, wo.type, wo.status, wo.technicianName])).toEqual([
        ["Cek fisik server srv-db-01", "preventive", "done", "Rina"],
        ["RAM error, ganti DIMM B2", "corrective", "done", "Rina"],
      ]);
    });

    it("crac-02: WO Dibatalkan ikut riwayat", async () => {
      const { open, history } = await getDeviceWorkOrders(db, await deviceId("crac-02"));
      expect(open.map((wo) => wo.title)).toEqual(["Alarm kelembapan tinggi crac-02"]);
      expect(history.map((wo) => [wo.title, wo.status])).toEqual([
        ["Bersihkan filter crac-02", "cancelled"],
        ["Air kondensasi menetes dari crac-02", "done"],
      ]);
    });

    it("device tanpa WO: kedua daftar kosong", async () => {
      expect(await getDeviceWorkOrders(db, await deviceId("srv-lms-02"))).toEqual({
        open: [],
        history: [],
      });
    });
  });
});
