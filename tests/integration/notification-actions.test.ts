import { and, asc, eq, isNull } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { resetDemoData } from "../../db/seed/reset";
import { addDays, todayWIB } from "@/domain/dates";
import { NOTIFICATION_NOT_FOUND_MESSAGE } from "@/domain/notification-messages";
import { getDb } from "@/server/db/client";
import {
  cronRuns,
  devices,
  maintenancePlanItems,
  maintenancePlans,
  notifications,
  user,
  workOrders,
} from "@/server/db/schema";
import { getLastCronRun, listNotifications } from "@/server/queries/notifications";
import { uniqueName } from "./db-helpers";
import { canRunAuthTests, SEED_PASSWORD, sessionHeaders } from "./helpers";

/**
 * Server action notifikasi dan tombol "Jalankan jadwal otomatis" (US-NOTIF-03 AC1-AC3; PRD §5
 * matriks; keputusan PR 11 P2, P5). Berjalan di atas data demo: setelah seed, Andi punya 2
 * notifikasi (WO-0012 belum punya teknisi, WO-0010 terlambat), Joko 2 pengingat, Rina 2
 * pengingat, Sari (Viewer) tidak ada. Database dikembalikan ke data demo di akhir.
 */
let currentHeaders = new Headers();
vi.mock("next/headers", () => ({ headers: async () => currentHeaders }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const { fetchNotificationSummary, markAllNotificationsRead, openNotification } =
  await import("@/server/actions/notifications");
const { runDailyCronNow } = await import("@/server/actions/cron");

type Who = "admin" | "rina" | "joko" | "viewer" | "anon";
const db = getDb();
const as = {} as Record<Who, Headers>;
const people = { andi: "", rina: "", joko: "" };
const today = todayWIB();

async function run<T>(who: Who, fn: () => Promise<T>): Promise<T> {
  currentHeaders = as[who];
  return fn();
}

function unwrap<T>(result: { ok: true; data: T } | { ok: false; message: string }): T {
  if (!result.ok) throw new Error(result.message);
  return result.data;
}

async function notesOf(userId: string) {
  return db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(asc(notifications.createdAt));
}

describe.skipIf(!canRunAuthTests)("notifikasi dan jadwal otomatis manual", () => {
  beforeAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
    as.admin = await sessionHeaders("andi@kampus.ac.id");
    as.rina = await sessionHeaders("rina@kampus.ac.id");
    as.joko = await sessionHeaders("joko@kampus.ac.id");
    as.viewer = await sessionHeaders("sari@kampus.ac.id");
    as.anon = new Headers();
    const rows = await db.select({ id: user.id, email: user.email }).from(user);
    const idOf = (email: string) => rows.find((r) => r.email === email)!.id;
    people.andi = idOf("andi@kampus.ac.id");
    people.rina = idOf("rina@kampus.ac.id");
    people.joko = idOf("joko@kampus.ac.id");
  });

  afterAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
  });

  describe("US-NOTIF-03 AC1, AC3: lonceng dan daftar hanya milik sendiri", () => {
    it("Andi: 2 belum dibaca, WO tanpa teknisi dan WO terlambat (P5)", async () => {
      const summary = unwrap(await run("admin", fetchNotificationSummary));
      expect(summary.unread).toBe(2);
      expect(summary.latest.map((n) => n.type).sort()).toEqual(["overdue", "unassigned"]);
      expect(summary.latest.every((n) => !n.read)).toBe(true);
    });

    it("Rina dan Joko masing-masing hanya melihat 2 pengingat miliknya", async () => {
      const rina = unwrap(await run("rina", fetchNotificationSummary));
      const joko = unwrap(await run("joko", fetchNotificationSummary));
      expect(rina.latest.map((n) => n.type)).toEqual(["due_reminder", "due_reminder"]);
      expect(joko.latest.map((n) => n.type)).toEqual(["due_reminder", "due_reminder"]);
      const rinaWos = rina.latest.map((n) => n.workOrderId);
      expect(joko.latest.some((n) => rinaWos.includes(n.workOrderId))).toBe(false);
    });

    it("PRD §5: Viewer dan tanpa login ditolak", async () => {
      expect(await run("viewer", fetchNotificationSummary)).toMatchObject({
        ok: false,
        code: "forbidden",
      });
      expect(await run("anon", fetchNotificationSummary)).toMatchObject({
        ok: false,
        code: "unauthenticated",
      });
    });

    it("lonceng paling banyak 5 terbaru; HAL-05 25 per halaman, terbaru di atas", async () => {
      const [wo] = await db.select().from(workOrders).limit(1);
      await db.insert(notifications).values(
        Array.from({ length: 30 }, (_, i) => ({
          userId: people.joko,
          type: "assigned" as const,
          workOrderId: wo.id,
          createdAt: new Date(Date.now() - (i + 1) * 60_000),
        })),
      );
      const summary = unwrap(await run("joko", fetchNotificationSummary));
      expect(summary.unread).toBe(32);
      expect(summary.latest).toHaveLength(5);
      const page1 = await listNotifications(db, people.joko, 1);
      const page2 = await listNotifications(db, people.joko, 2);
      const beyond = await listNotifications(db, people.joko, 9);
      expect(page1.rows).toHaveLength(25);
      expect(page2.rows).toHaveLength(7);
      expect(beyond.page).toBe(2);
      expect(page1.total).toBe(32);
      const times = [...page1.rows, ...page2.rows].map((n) => n.createdAt.getTime());
      expect(times).toEqual([...times].sort((a, b) => b - a));
      await db
        .delete(notifications)
        .where(and(eq(notifications.userId, people.joko), eq(notifications.type, "assigned")));
    });
  });

  describe("US-NOTIF-03 AC2: membuka dan menandai sudah dibaca", () => {
    it("membuka notifikasi sendiri menandainya dibaca dan mengarah ke HAL-15", async () => {
      const [note] = await notesOf(people.rina);
      const result = unwrap(await run("rina", () => openNotification({ id: note.id })));
      expect(result.href).toBe(`/work-orders/${note.workOrderId}`);
      const [after] = await db.select().from(notifications).where(eq(notifications.id, note.id));
      expect(after.readAt).not.toBeNull();
      expect(unwrap(await run("rina", fetchNotificationSummary)).unread).toBe(1);

      // Dibuka lagi: tetap boleh, waktu baca pertama tidak ditimpa.
      unwrap(await run("rina", () => openNotification({ id: note.id })));
      const [again] = await db.select().from(notifications).where(eq(notifications.id, note.id));
      expect(again.readAt!.getTime()).toBe(after.readAt!.getTime());
    });

    it("WO tanpa teknisi membuka HAL-15 dengan MOD-08 (?tugaskan=1)", async () => {
      const note = (await notesOf(people.andi)).find((n) => n.type === "unassigned")!;
      const result = unwrap(await run("admin", () => openNotification({ id: note.id })));
      expect(result.href).toBe(`/work-orders/${note.workOrderId}?tugaskan=1`);
    });

    it("AC3: notifikasi milik orang lain tidak dapat dibuka dan tidak berubah", async () => {
      const note = (await notesOf(people.joko))[0];
      expect(await run("rina", () => openNotification({ id: note.id }))).toEqual({
        ok: false,
        code: "not_found",
        message: NOTIFICATION_NOT_FOUND_MESSAGE,
      });
      const [after] = await db.select().from(notifications).where(eq(notifications.id, note.id));
      expect(after.readAt).toBeNull();
    });

    it("id tidak sah ditolak validasi; Viewer ditolak", async () => {
      expect(await run("rina", () => openNotification({ id: "bukan-uuid" }))).toMatchObject({
        ok: false,
        code: "validation",
      });
      const note = (await notesOf(people.joko))[0];
      expect(await run("viewer", () => openNotification({ id: note.id }))).toMatchObject({
        ok: false,
        code: "forbidden",
      });
    });

    it("Tandai semua sudah dibaca hanya mengubah notifikasi milik sendiri", async () => {
      const andiUnreadBefore = (await notesOf(people.andi)).filter((n) => !n.readAt).length;
      const result = unwrap(await run("joko", markAllNotificationsRead));
      expect(result.marked).toBe(2);
      expect(unwrap(await run("joko", fetchNotificationSummary)).unread).toBe(0);
      expect((await notesOf(people.andi)).filter((n) => !n.readAt).length).toBe(andiUnreadBefore);
      expect(unwrap(await run("joko", markAllNotificationsRead)).marked).toBe(0);
      expect(await run("viewer", markAllNotificationsRead)).toMatchObject({
        ok: false,
        code: "forbidden",
      });
    });
  });

  describe("tombol Jalankan jadwal otomatis (P2)", () => {
    it("hanya Admin; Teknisi, Viewer, dan tanpa login ditolak tanpa menjalankan cron", async () => {
      const runsBefore = (await db.select().from(cronRuns)).length;
      expect(await run("rina", runDailyCronNow)).toMatchObject({ ok: false, code: "forbidden" });
      expect(await run("viewer", runDailyCronNow)).toMatchObject({ ok: false, code: "forbidden" });
      expect(await run("anon", runDailyCronNow)).toMatchObject({
        ok: false,
        code: "unauthenticated",
      });
      expect((await db.select().from(cronRuns)).length).toBe(runsBefore);
    });

    it("Admin: WO dibuat Sistem, Andi tercatat di cron_runs, keterangan HAL-13 diperbarui", async () => {
      const [device] = await db
        .select({ id: devices.id })
        .from(devices)
        .where(eq(devices.name, "srv-lms-02"));
      const [plan] = await db
        .insert(maintenancePlans)
        .values({
          title: uniqueName("Plan tombol"),
          deviceId: device.id,
          intervalValue: 1,
          intervalUnit: "month",
          nextDue: addDays(today, 5),
          defaultTechnicianId: people.rina,
          active: true,
        })
        .returning();
      await db.insert(maintenancePlanItems).values({ planId: plan.id, position: 0, text: "Cek" });

      const result = unwrap(await run("admin", runDailyCronNow));
      expect(result.ok).toBe(true);
      expect(result.summary).toMatchObject({ trigger: "manual", actorId: people.andi });
      expect(result.summary.workOrdersCreated).toHaveLength(1);
      const [wo] = await db.select().from(workOrders).where(eq(workOrders.planId, plan.id));
      expect(wo.createdBy).toBeNull();
      expect(wo.number).toBe(result.summary.workOrdersCreated[0]);

      const last = await getLastCronRun(db);
      expect(last).toMatchObject({ ok: true });
      expect(last!.summary?.workOrdersCreated).toEqual([wo.number]);

      // Ditekan lagi: idempoten.
      const again = unwrap(await run("admin", runDailyCronNow));
      expect(again.summary.workOrdersCreated).toEqual([]);
      const unread = await db
        .select()
        .from(notifications)
        .where(and(eq(notifications.workOrderId, wo.id), isNull(notifications.readAt)));
      expect(unread).toEqual([expect.objectContaining({ userId: people.rina, type: "assigned" })]);
    });
  });
});
