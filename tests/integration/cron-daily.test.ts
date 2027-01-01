import { and, asc, eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { resetDemoData } from "../../db/seed/reset";
import { addDays, todayWIB } from "@/domain/dates";
import type { NotificationType } from "@/domain/enums";
import { writeAudit } from "@/server/audit";
import { runDailyCron } from "@/server/cron/daily";
import { getDb, type Tx } from "@/server/db/client";
import {
  auditLogs,
  counters,
  cronRuns,
  devices,
  maintenancePlanItems,
  maintenancePlans,
  notifications,
  user,
  workOrderItems,
  workOrders,
} from "@/server/db/schema";
import { notifyOverdue } from "@/server/notifications";
import { uniqueName, withRollback } from "./db-helpers";
import { canRunAuthTests, SEED_PASSWORD } from "./helpers";

/**
 * Jadwal otomatis harian (tech.md §8; US-WO-01, US-NOTIF-01 AC2, US-NOTIF-02; BR-08, BR-12,
 * BR-16, BR-18; NFR-06; keputusan PR 11 P3-P5). Area rawan PRD §11 R2: duplikasi, zona waktu,
 * dan gagal diam-diam. Hampir semua tes berjalan di transaksi yang dibatalkan (`withRollback`)
 * di atas data demo dengan `today` tetap = hari seed. Tes eksekusi bersamaan memakai database
 * sungguhan dan berada paling akhir; database dikembalikan ke data demo sesudahnya.
 */

// Pembungkus agar satu tes bisa membuat satu langkah gagal (cron_runs ok = false).
vi.mock("@/server/audit", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/audit")>();
  return { ...actual, writeAudit: vi.fn(actual.writeAudit) };
});
vi.mock("@/server/notifications", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/notifications")>();
  return { ...actual, notifyOverdue: vi.fn(actual.notifyOverdue) };
});

const db = getDb();
const today = todayWIB();
const people = { andi: "", rina: "", joko: "", sari: "" };
let server = "";

type PlanInput = {
  dueInDays: number;
  technician?: string | null;
  active?: boolean;
  items?: string[];
  device?: string;
};

/** Plan uji pada srv-lms-02 (IT, Aktif, tanpa plan demo). */
async function newPlan(tx: Tx | typeof db, input: PlanInput) {
  const [plan] = await tx
    .insert(maintenancePlans)
    .values({
      title: uniqueName("Plan uji cron"),
      deviceId: input.device ?? server,
      intervalValue: 1,
      intervalUnit: "month",
      nextDue: addDays(today, input.dueInDays),
      defaultTechnicianId: input.technician === undefined ? people.rina : input.technician,
      active: input.active ?? true,
    })
    .returning();
  const items = input.items ?? ["Cek lampu indikator", "Cek log iDRAC"];
  if (items.length > 0) {
    await tx
      .insert(maintenancePlanItems)
      .values(items.map((text, position) => ({ planId: plan.id, position, text })));
  }
  return plan;
}

async function wosOf(tx: Tx | typeof db, planId: string) {
  return tx.select().from(workOrders).where(eq(workOrders.planId, planId));
}

async function notesFor(tx: Tx | typeof db, workOrderId: string) {
  return tx
    .select({ userId: notifications.userId, type: notifications.type })
    .from(notifications)
    .where(eq(notifications.workOrderId, workOrderId))
    .orderBy(asc(notifications.type), asc(notifications.userId));
}

async function countNotifications(tx: Tx | typeof db, type?: NotificationType) {
  const rows = await tx
    .select({ id: notifications.id })
    .from(notifications)
    .where(type ? eq(notifications.type, type) : undefined);
  return rows.length;
}

async function woNumberCounter(tx: Tx | typeof db) {
  const [row] = await tx.select().from(counters).where(eq(counters.name, "wo_number"));
  return row.value;
}

const run = (tx: Tx | typeof db, at = today) => runDailyCron(tx, { today: at, trigger: "test" });

describe.skipIf(!canRunAuthTests)("jadwal otomatis harian", () => {
  beforeAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
    const rows = await db.select({ id: user.id, email: user.email }).from(user);
    const idOf = (email: string) => rows.find((r) => r.email === email)!.id;
    people.andi = idOf("andi@kampus.ac.id");
    people.rina = idOf("rina@kampus.ac.id");
    people.joko = idOf("joko@kampus.ac.id");
    people.sari = idOf("sari@kampus.ac.id");
    const [device] = await db
      .select({ id: devices.id })
      .from(devices)
      .where(eq(devices.name, "srv-lms-02"));
    server = device.id;
  });

  afterAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
  });

  describe("data demo (P5)", () => {
    it("NFR-06: dijalankan lagi pada hari seed tidak membuat WO atau notifikasi baru", async () => {
      await withRollback(async (tx) => {
        const before = await countNotifications(tx);
        const result = await run(tx);
        expect(result.ok).toBe(true);
        expect(result.summary.workOrdersCreated).toEqual([]);
        expect(result.summary.notifications).toEqual({
          assigned: 0,
          unassigned: 0,
          due_reminder: 0,
          overdue: 0,
        });
        expect(await countNotifications(tx)).toBe(before);
      });
    });

    it("US-WO-01 AC4: hari berikutnya WO preventif crac-02 dibuat bila tenggatnya masuk 7 hari", async () => {
      await withRollback(async (tx) => {
        const [plan] = await tx
          .select()
          .from(maintenancePlans)
          .where(eq(maintenancePlans.title, "Bersihkan filter crac-02"));
        const result = await run(tx, addDays(plan.nextDue, -7));
        const [wo] = await wosOf(tx, plan.id).then((rows) =>
          rows.filter((w) => w.status === "scheduled"),
        );
        expect(result.summary.workOrdersCreated).toEqual([wo.number]);
        expect(wo).toMatchObject({ due: plan.nextDue, technicianId: people.joko });
      });
    });
  });

  describe("US-WO-01: pembuatan WO preventif", () => {
    it("AC1: WO Terjadwal dengan judul, checklist, tenggat, dan teknisi bawaan; dibuat Sistem", async () => {
      await withRollback(async (tx) => {
        const plan = await newPlan(tx, {
          dueInDays: 7,
          items: ["Langkah 1", "Langkah 2", "Langkah 3"],
        });
        const counterBefore = await woNumberCounter(tx);
        const result = await run(tx);

        const [wo] = await wosOf(tx, plan.id);
        expect(wo).toMatchObject({
          type: "preventive",
          status: "scheduled",
          title: plan.title,
          deviceId: server,
          due: plan.nextDue,
          technicianId: people.rina,
          createdBy: null,
          problem: null,
        });
        expect(wo.number).toBe(`WO-${String(counterBefore + 1).padStart(4, "0")}`);
        expect(result.summary.workOrdersCreated).toEqual([wo.number]);
        const items = await tx
          .select()
          .from(workOrderItems)
          .where(eq(workOrderItems.workOrderId, wo.id))
          .orderBy(asc(workOrderItems.position));
        expect(items.map((i) => [i.text, i.done])).toEqual([
          ["Langkah 1", false],
          ["Langkah 2", false],
          ["Langkah 3", false],
        ]);

        // US-AUD-01 AC1: tercatat dengan pelaku Sistem, termasuk checklist.
        const audit = await tx.select().from(auditLogs).where(eq(auditLogs.entityId, wo.id));
        expect(audit).toHaveLength(1);
        expect(audit[0]).toMatchObject({
          actorId: null,
          action: "create",
          entityType: "work_order",
          entityLabel: wo.number,
        });
        expect(audit[0].after).toMatchObject({
          items: ["[ ] Langkah 1", "[ ] Langkah 2", "[ ] Langkah 3"],
        });

        // US-NOTIF-01 AC1: teknisi bawaan menerima penugasan; tenggat 7 hari belum diingatkan.
        expect(await notesFor(tx, wo.id)).toEqual([{ userId: people.rina, type: "assigned" }]);
        // BR-09: plan tidak berubah saat WO dibuat.
        const [planAfter] = await tx
          .select()
          .from(maintenancePlans)
          .where(eq(maintenancePlans.id, plan.id));
        expect(planAfter.nextDue).toBe(plan.nextDue);
      });
    });

    it("BR-18: tenggat 8 hari lagi belum dibuatkan WO", async () => {
      await withRollback(async (tx) => {
        const plan = await newPlan(tx, { dueInDays: 8 });
        await run(tx);
        expect(await wosOf(tx, plan.id)).toEqual([]);
      });
    });

    it("plan tanpa checklist tetap dibuatkan WO tanpa item", async () => {
      await withRollback(async (tx) => {
        const plan = await newPlan(tx, { dueInDays: 1, items: [] });
        await run(tx);
        const [wo] = await wosOf(tx, plan.id);
        const items = await tx
          .select()
          .from(workOrderItems)
          .where(eq(workOrderItems.workOrderId, wo.id));
        expect(items).toEqual([]);
      });
    });

    it("AC2, NFR-06: dijalankan dua kali di hari yang sama tidak membuat WO atau notifikasi ganda", async () => {
      await withRollback(async (tx) => {
        const plan = await newPlan(tx, { dueInDays: 2 });
        const first = await run(tx);
        const notesAfterFirst = await countNotifications(tx);
        const second = await run(tx);
        expect(first.summary.workOrdersCreated).toHaveLength(1);
        expect(second.summary.workOrdersCreated).toEqual([]);
        expect(second.summary.notifications).toEqual({
          assigned: 0,
          unassigned: 0,
          due_reminder: 0,
          overdue: 0,
        });
        expect(await wosOf(tx, plan.id)).toHaveLength(1);
        expect(await countNotifications(tx)).toBe(notesAfterFirst);
      });
    });

    it("AC3, BR-08: plan dengan WO Terjadwal atau Dikerjakan dilewati", async () => {
      await withRollback(async (tx) => {
        const scheduled = await newPlan(tx, { dueInDays: 2 });
        const inProgress = await newPlan(tx, { dueInDays: 2 });
        await run(tx);
        const [wo] = await wosOf(tx, inProgress.id);
        await tx
          .update(workOrders)
          .set({ status: "in_progress", startedAt: new Date() })
          .where(eq(workOrders.id, wo.id));
        const result = await run(tx, addDays(today, 1));
        expect(result.summary.workOrdersCreated).toEqual([]);
        expect(await wosOf(tx, scheduled.id)).toHaveLength(1);
        expect(await wosOf(tx, inProgress.id)).toHaveLength(1);
        // Plan demo dengan WO terbuka (WO-0010 s.d. WO-0013) juga tidak dibuatkan WO kedua.
        const open = await tx
          .select({ planId: workOrders.planId })
          .from(workOrders)
          .where(inArray(workOrders.status, ["scheduled", "in_progress"]));
        const perPlan = new Map<string, number>();
        for (const row of open.filter((r) => r.planId)) {
          perPlan.set(row.planId!, (perPlan.get(row.planId!) ?? 0) + 1);
        }
        expect([...perPlan.values()].every((n) => n === 1)).toBe(true);
      });
    });

    it("AC3: plan yang WO terakhirnya Selesai atau Dibatalkan dibuatkan WO baru", async () => {
      await withRollback(async (tx) => {
        const done = await newPlan(tx, { dueInDays: 2 });
        const cancelled = await newPlan(tx, { dueInDays: 2 });
        await run(tx);
        const [doneWo] = await wosOf(tx, done.id);
        const [cancelledWo] = await wosOf(tx, cancelled.id);
        await tx
          .update(workOrders)
          .set({ status: "done", startedAt: new Date(), completedAt: new Date(), resultNote: "OK" })
          .where(eq(workOrders.id, doneWo.id));
        await tx
          .update(workOrders)
          .set({ status: "cancelled", cancelledAt: new Date(), cancelReason: "Uji" })
          .where(eq(workOrders.id, cancelledWo.id));
        const result = await run(tx, addDays(today, 1));
        expect(result.summary.workOrdersCreated).toHaveLength(2);
        expect(await wosOf(tx, done.id)).toHaveLength(2);
        expect(await wosOf(tx, cancelled.id)).toHaveLength(2);
      });
    });

    it("AC4: tenggat yang sudah lewat (cron mati) tetap dibuatkan WO dan langsung dilaporkan terlambat", async () => {
      await withRollback(async (tx) => {
        const plan = await newPlan(tx, { dueInDays: -5 });
        const result = await run(tx);
        const [wo] = await wosOf(tx, plan.id);
        expect(wo.due).toBe(addDays(today, -5));
        expect(result.summary.workOrdersCreated).toEqual([wo.number]);
        expect(await notesFor(tx, wo.id)).toEqual([
          { userId: people.rina, type: "assigned" },
          { userId: people.rina, type: "due_reminder" },
          { userId: people.andi, type: "overdue" },
        ]);
      });
    });

    it("US-MP-01 AC3: plan nonaktif tidak menghasilkan WO", async () => {
      await withRollback(async (tx) => {
        const plan = await newPlan(tx, { dueInDays: 1, active: false });
        await run(tx);
        expect(await wosOf(tx, plan.id)).toEqual([]);
      });
    });

    it("BR-16: plan aktif untuk device Stok (data tidak wajar lewat SQL) dilewati", async () => {
      await withRollback(async (tx) => {
        const [spare] = await tx
          .select({ id: devices.id })
          .from(devices)
          .where(eq(devices.name, "srv-app-03"));
        const plan = await newPlan(tx, { dueInDays: 1, device: spare.id });
        const result = await run(tx);
        expect(await wosOf(tx, plan.id)).toEqual([]);
        expect(result.ok).toBe(true);
        expect(result.summary.plansSkipped).toBe(1);
      });
    });
  });

  describe("US-WO-01 AC5, US-NOTIF-02 AC1 (P3): WO belum punya teknisi", () => {
    it("WO tanpa teknisi; semua Admin aktif menerima notifikasi, Admin nonaktif tidak", async () => {
      await withRollback(async (tx) => {
        const [admin2, bannedAdmin] = await tx
          .insert(user)
          .values([
            { name: "Budi", email: `${uniqueName("budi")}@kampus.ac.id`, role: "admin" },
            {
              name: "Dewi",
              email: `${uniqueName("dewi")}@kampus.ac.id`,
              role: "admin",
              banned: true,
            },
          ])
          .returning();
        const plan = await newPlan(tx, { dueInDays: 5, technician: null });
        await run(tx);
        const [wo] = await wosOf(tx, plan.id);
        expect(wo.technicianId).toBeNull();
        const notes = await notesFor(tx, wo.id);
        expect(notes).toHaveLength(2);
        expect(notes.map((n) => n.userId).sort()).toEqual([people.andi, admin2.id].sort());
        expect(notes.every((n) => n.type === "unassigned")).toBe(true);
        expect(notes.some((n) => n.userId === bannedAdmin.id)).toBe(false);
      });
    });

    it("P3 = A: WO preventif demo tanpa teknisi (WO-0012) sudah dilaporkan sekali saat seed", async () => {
      await withRollback(async (tx) => {
        const [wo] = await tx
          .select()
          .from(workOrders)
          .where(and(eq(workOrders.type, "preventive"), eq(workOrders.status, "scheduled")))
          .then((rows) => rows.filter((w) => w.technicianId === null));
        await run(tx);
        expect(await notesFor(tx, wo.id)).toEqual([{ userId: people.andi, type: "unassigned" }]);
      });
    });

    it("BR-12: teknisi bawaan nonaktif atau berkeahlian lain tidak dipasang", async () => {
      await withRollback(async (tx) => {
        const wrongSkill = await newPlan(tx, { dueInDays: 4, technician: people.joko });
        const [bannedTech] = await tx
          .insert(user)
          .values({
            name: "Tono",
            email: `${uniqueName("tono")}@kampus.ac.id`,
            role: "technician",
            skill: "it",
            banned: true,
          })
          .returning();
        const inactive = await newPlan(tx, { dueInDays: 4, technician: bannedTech.id });
        await run(tx);
        for (const plan of [wrongSkill, inactive]) {
          const [wo] = await wosOf(tx, plan.id);
          expect(wo.technicianId).toBeNull();
          expect(await notesFor(tx, wo.id)).toEqual([{ userId: people.andi, type: "unassigned" }]);
        }
      });
    });

    it("WO korektif tanpa teknisi tidak dilaporkan (dibuat Admin dengan sengaja)", async () => {
      await withRollback(async (tx) => {
        const [wo] = await tx
          .insert(workOrders)
          .values({
            number: "WO-9001",
            type: "corrective",
            title: "Korektif tanpa teknisi",
            deviceId: server,
            due: addDays(today, 5),
            status: "scheduled",
            createdBy: people.andi,
          })
          .returning();
        await run(tx);
        expect(await notesFor(tx, wo.id)).toEqual([]);
      });
    });
  });

  describe("US-NOTIF-01 AC2 (P4): pengingat tenggat", () => {
    it("sekali per WO saat tenggat tinggal 3 hari atau kurang", async () => {
      await withRollback(async (tx) => {
        const plan = await newPlan(tx, { dueInDays: 6 });
        await run(tx);
        const [wo] = await wosOf(tx, plan.id);
        expect(await notesFor(tx, wo.id)).toEqual([{ userId: people.rina, type: "assigned" }]);
        await run(tx, addDays(today, 2)); // tenggat 4 hari lagi: belum
        expect(await notesFor(tx, wo.id)).toHaveLength(1);
        await run(tx, addDays(today, 3)); // tenggat 3 hari lagi
        await run(tx, addDays(today, 4));
        await run(tx, addDays(today, 6));
        expect(await notesFor(tx, wo.id)).toEqual([
          { userId: people.rina, type: "assigned" },
          { userId: people.rina, type: "due_reminder" },
        ]);
      });
    });

    it("teknisi pengganti menerima pengingatnya sendiri", async () => {
      await withRollback(async (tx) => {
        const [tech2] = await tx
          .insert(user)
          .values({
            name: "Tia",
            email: `${uniqueName("tia")}@kampus.ac.id`,
            role: "technician",
            skill: "both",
          })
          .returning();
        const plan = await newPlan(tx, { dueInDays: 2 });
        await run(tx);
        const [wo] = await wosOf(tx, plan.id);
        await tx.update(workOrders).set({ technicianId: tech2.id }).where(eq(workOrders.id, wo.id));
        await run(tx);
        const reminders = (await notesFor(tx, wo.id)).filter((n) => n.type === "due_reminder");
        expect(reminders.map((n) => n.userId).sort()).toEqual([people.rina, tech2.id].sort());
      });
    });

    it("WO tertutup dan teknisi nonaktif tidak diingatkan", async () => {
      await withRollback(async (tx) => {
        const [bannedTech] = await tx
          .insert(user)
          .values({
            name: "Tono",
            email: `${uniqueName("tono")}@kampus.ac.id`,
            role: "technician",
            skill: "it",
          })
          .returning();
        const [closed, withBanned] = await tx
          .insert(workOrders)
          .values([
            {
              number: "WO-9002",
              type: "corrective" as const,
              title: "Sudah selesai",
              deviceId: server,
              due: addDays(today, 1),
              technicianId: people.rina,
              status: "cancelled" as const,
              cancelledAt: new Date(),
              cancelReason: "Uji",
              createdBy: people.andi,
            },
            {
              number: "WO-9003",
              type: "corrective" as const,
              title: "Teknisi nonaktif",
              deviceId: server,
              due: addDays(today, 1),
              technicianId: bannedTech.id,
              status: "scheduled" as const,
              createdBy: people.andi,
            },
          ])
          .returning();
        await tx.update(user).set({ banned: true }).where(eq(user.id, bannedTech.id));
        await run(tx);
        expect(await notesFor(tx, closed.id)).toEqual([]);
        expect(await notesFor(tx, withBanned.id)).toEqual([]);
      });
    });
  });

  describe("US-NOTIF-02 AC2: WO terlambat", () => {
    it("ke semua Admin aktif sekali per WO; hari tenggat itu sendiri belum", async () => {
      await withRollback(async (tx) => {
        const plan = await newPlan(tx, { dueInDays: 1 });
        await run(tx);
        const [wo] = await wosOf(tx, plan.id);
        await run(tx, addDays(today, 1)); // hari tenggat
        expect((await notesFor(tx, wo.id)).some((n) => n.type === "overdue")).toBe(false);
        await run(tx, addDays(today, 2));
        await run(tx, addDays(today, 3));
        const overdue = (await notesFor(tx, wo.id)).filter((n) => n.type === "overdue");
        expect(overdue).toEqual([{ userId: people.andi, type: "overdue" }]);
      });
    });

    it("WO-0010 demo (terlambat) sudah dilaporkan ke Andi saat seed, tidak diulang", async () => {
      await withRollback(async (tx) => {
        const before = await countNotifications(tx, "overdue");
        await run(tx);
        expect(await countNotifications(tx, "overdue")).toBe(before);
        expect(before).toBe(1);
      });
    });
  });

  describe("cron_runs (risiko R2)", () => {
    it("berhasil: tanggal WIB, waktu mulai dan selesai, ringkasan, pemicu", async () => {
      await withRollback(async (tx) => {
        await newPlan(tx, { dueInDays: 3 });
        const result = await runDailyCron(tx, {
          today,
          trigger: "manual",
          actorId: people.andi,
        });
        const [row] = await tx.select().from(cronRuns).where(eq(cronRuns.id, result.runId));
        expect(row).toMatchObject({ runDate: today, ok: true });
        expect(row.finishedAt).not.toBeNull();
        expect(row.finishedAt!.getTime()).toBeGreaterThanOrEqual(row.startedAt.getTime());
        expect(row.summary).toMatchObject({
          trigger: "manual",
          actorId: people.andi,
          workOrdersCreated: result.summary.workOrdersCreated,
          notifications: { assigned: 1, due_reminder: 1 },
          errors: [],
        });
      });
    });

    it("satu plan gagal tidak membatalkan plan lain; kegagalan tercatat dan nomor WO tidak melompat", async () => {
      await withRollback(async (tx) => {
        const first = await newPlan(tx, { dueInDays: 1 });
        const second = await newPlan(tx, { dueInDays: 2 });
        const counterBefore = await woNumberCounter(tx);
        vi.mocked(writeAudit).mockRejectedValueOnce(new Error("audit gagal"));
        const result = await run(tx);
        expect(result.ok).toBe(false);
        expect(result.summary.errors).toEqual([`WO untuk plan "${first.title}": audit gagal`]);
        expect(await wosOf(tx, first.id)).toEqual([]);
        const [wo] = await wosOf(tx, second.id);
        expect(wo.number).toBe(`WO-${String(counterBefore + 1).padStart(4, "0")}`);
        const [row] = await tx.select().from(cronRuns).where(eq(cronRuns.id, result.runId));
        expect(row.ok).toBe(false);
        // US-WO-01 AC4: eksekusi berikutnya mengulang plan yang gagal.
        const retry = await run(tx);
        expect(retry.ok).toBe(true);
        expect(await wosOf(tx, first.id)).toHaveLength(1);
      });
    });

    it("langkah notifikasi yang gagal tidak menghentikan langkah lain", async () => {
      await withRollback(async (tx) => {
        const plan = await newPlan(tx, { dueInDays: -2 });
        vi.mocked(notifyOverdue).mockRejectedValueOnce(new Error("koneksi putus"));
        const result = await run(tx);
        expect(result.ok).toBe(false);
        expect(result.summary.errors).toEqual(["Notifikasi overdue: koneksi putus"]);
        const [wo] = await wosOf(tx, plan.id);
        const types = (await notesFor(tx, wo.id)).map((n) => n.type);
        expect(types).toEqual(["assigned", "due_reminder"]);
        await run(tx);
        expect((await notesFor(tx, wo.id)).map((n) => n.type)).toContain("overdue");
      });
    });
  });

  describe("eksekusi bersamaan (Vercel dan tombol Admin)", () => {
    it("AC2, BR-08: dua eksekusi bersamaan membuat tepat satu WO per plan dan notifikasi tanpa ganda", async () => {
      const plans = [
        await newPlan(db, { dueInDays: 1 }),
        await newPlan(db, { dueInDays: -1, technician: null }),
        await newPlan(db, { dueInDays: 6 }),
      ];
      const counterBefore = await woNumberCounter(db);
      const [a, b] = await Promise.all([run(db), run(db)]);

      expect(a.ok && b.ok).toBe(true);
      const created = [...a.summary.workOrdersCreated, ...b.summary.workOrdersCreated].sort();
      expect(created).toHaveLength(3);
      for (const plan of plans) expect(await wosOf(db, plan.id)).toHaveLength(1);
      // Nomor berurutan tanpa lompatan.
      expect(created).toEqual(
        [1, 2, 3].map((n) => `WO-${String(counterBefore + n).padStart(4, "0")}`),
      );
      expect(await woNumberCounter(db)).toBe(counterBefore + 3);
      // Notifikasi cron (selain penugasan) tidak ganda: indeks unik + ON CONFLICT DO NOTHING.
      const rows = await db
        .select({
          userId: notifications.userId,
          wo: notifications.workOrderId,
          type: notifications.type,
        })
        .from(notifications);
      const keys = rows
        .filter((r) => r.type !== "assigned")
        .map((r) => `${r.userId}|${r.wo}|${r.type}`);
      expect(new Set(keys).size).toBe(keys.length);
      // Penugasan sekali per WO walau dua eksekusi berjalan (hanya transaksi pembuat WO).
      for (const plan of plans.filter((p) => p.defaultTechnicianId)) {
        const [wo] = await wosOf(db, plan.id);
        const assigned = (await notesFor(db, wo.id)).filter((n) => n.type === "assigned");
        expect(assigned).toEqual([{ userId: people.rina, type: "assigned" }]);
      }
      const runs = await db.select().from(cronRuns).where(eq(cronRuns.runDate, today));
      expect(runs.filter((r) => r.ok === true).length).toBeGreaterThanOrEqual(2);
    });
  });
});
