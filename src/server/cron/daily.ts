/**
 * Jadwal otomatis harian (cron, tech.md §8; US-WO-01, US-NOTIF-01 AC2, US-NOTIF-02; NFR-06;
 * risiko R2). Satu fungsi untuk semua pemicu: route `/api/cron/daily` (Vercel Cron Jobs setiap
 * pagi), tombol "Jalankan jadwal otomatis" Admin di HAL-13, seed data demo, dan tes. `today`
 * (WIB) diberikan pemanggil, sehingga tes memakai tanggal tetap.
 *
 * Langkah:
 *   1. WO preventif untuk setiap plan aktif dengan tenggat 7 hari lagi atau kurang dan tanpa
 *      WO terbuka (BR-18, BR-08), satu transaksi per plan, beserta notifikasi penugasan.
 *   2. Notifikasi WO preventif tanpa teknisi ke semua Admin aktif (P3).
 *   3. Pengingat tenggat 3 hari atau kurang ke teknisi (P4).
 *   4. Notifikasi WO terlambat ke semua Admin aktif.
 *   5. Ringkasan di `cron_runs`.
 *
 * Aman dijalankan berulang dan bersamaan: plan dikunci `FOR UPDATE` lalu diperiksa ulang, indeks
 * unik BR-08 dan indeks unik notifikasi menjadi pengaman terakhir. Satu plan yang gagal tidak
 * membatalkan plan lain; kegagalannya dicatat (`ok = false`), dan eksekusi berikutnya
 * mengulanginya karena aturannya "7 hari atau kurang" (US-WO-01 AC4).
 *
 * Bukan "use server" dan tanpa Next.js: dipanggil juga oleh seed dan tes.
 */
import { and, asc, eq, inArray, lte, notExists, sql } from "drizzle-orm";

import {
  emptySummary,
  needsPreventiveWo,
  preventiveCutoff,
  type CronSummary,
  type CronTrigger,
} from "@/domain/cron-rules";
import type { IsoDate } from "@/domain/dates";
import { OPEN_WO_STATUSES } from "@/domain/enums";
import { canAssignTechnician } from "@/domain/plan-rules";
import { canCreateWo } from "@/domain/work-order-rules";
import { writeAudit } from "@/server/audit";
import { nextWoNumber } from "@/server/counters";
import type { Tx } from "@/server/db/client";
import { PG_UNIQUE_VIOLATION, pgError } from "@/server/db/errors";
import {
  cronRuns,
  deviceFunctions,
  devices,
  maintenancePlanItems,
  maintenancePlans,
  user,
  workOrderItems,
  workOrders,
} from "@/server/db/schema";
import {
  notifyAssigned,
  notifyDueReminders,
  notifyOverdue,
  notifyUnassigned,
} from "@/server/notifications";
import type { DbLike } from "@/server/queries/locations";
import { woSnapshot } from "@/server/work-orders";

export type CronOptions = {
  today: IsoDate;
  trigger: CronTrigger;
  /** Admin yang menekan tombol; hanya dicatat di ringkasan (WO tetap dibuat oleh Sistem). */
  actorId?: string | null;
};

export type CronResult = { ok: boolean; runId: string; summary: CronSummary };

const ONE_OPEN_PER_PLAN = "work_orders_one_open_per_plan";

type PlanOutcome = { status: "created"; number: string; assigned: boolean } | { status: "skipped" };

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Plan yang mungkin perlu dibuatkan WO hari ini (diperiksa ulang di dalam kunci). */
async function candidatePlans(db: DbLike, today: IsoDate) {
  return db
    .select({ id: maintenancePlans.id, title: maintenancePlans.title })
    .from(maintenancePlans)
    .where(
      and(
        eq(maintenancePlans.active, true),
        lte(maintenancePlans.nextDue, preventiveCutoff(today)),
        notExists(
          db
            .select({ one: sql`1` })
            .from(workOrders)
            .where(
              and(
                eq(workOrders.planId, maintenancePlans.id),
                inArray(workOrders.status, [...OPEN_WO_STATUSES]),
              ),
            ),
        ),
      ),
    )
    .orderBy(asc(maintenancePlans.nextDue), asc(maintenancePlans.title), asc(maintenancePlans.id));
}

/**
 * US-WO-01 AC1: satu WO preventif dari plan, di dalam transaksi `tx`. Urutan kunci sama dengan
 * `leaveService` dan action WO (device → WO → plan): device `FOR SHARE` (bergiliran dengan
 * perubahan status device ke Stok/Pensiun), lalu plan `FOR UPDATE` (dua eksekusi cron bersamaan
 * bergiliran di sini; yang kedua melihat WO terbuka dan melewati plan).
 */
async function createPreventiveWo(tx: Tx, planId: string, today: IsoDate): Promise<PlanOutcome> {
  const [planRef] = await tx
    .select({ deviceId: maintenancePlans.deviceId })
    .from(maintenancePlans)
    .where(eq(maintenancePlans.id, planId));
  if (!planRef) return { status: "skipped" };

  const [device] = await tx
    .select({ id: devices.id, status: devices.status, category: deviceFunctions.category })
    .from(devices)
    .innerJoin(deviceFunctions, eq(deviceFunctions.id, devices.functionId))
    .where(eq(devices.id, planRef.deviceId))
    .for("share", { of: devices });
  const [plan] = await tx
    .select()
    .from(maintenancePlans)
    .where(eq(maintenancePlans.id, planId))
    .for("update");
  if (!plan || !device) return { status: "skipped" };

  const open = await tx
    .select({ id: workOrders.id })
    .from(workOrders)
    .where(and(eq(workOrders.planId, plan.id), inArray(workOrders.status, [...OPEN_WO_STATUSES])));
  if (!needsPreventiveWo(plan, open.length > 0, today)) return { status: "skipped" };
  // BR-16: pengaman; plan device Stok/Pensiun sudah dinonaktifkan saat status device berubah.
  if (!canCreateWo(device.status)) return { status: "skipped" };

  // BR-12: teknisi bawaan yang sudah nonaktif atau keahliannya tidak cocok lagi tidak dipasang;
  // WO dibuat tanpa teknisi sehingga Admin menerima notifikasi "belum punya teknisi".
  let technicianId: string | null = null;
  if (plan.defaultTechnicianId) {
    const [tech] = await tx
      .select({ id: user.id, role: user.role, skill: user.skill, banned: user.banned })
      .from(user)
      .where(eq(user.id, plan.defaultTechnicianId));
    if (tech && canAssignTechnician({ ...tech, active: !tech.banned }, device.category)) {
      technicianId = tech.id;
    }
  }

  const planItems = await tx
    .select({ text: maintenancePlanItems.text })
    .from(maintenancePlanItems)
    .where(eq(maintenancePlanItems.planId, plan.id))
    .orderBy(asc(maintenancePlanItems.position), asc(maintenancePlanItems.id));

  const [wo] = await tx
    .insert(workOrders)
    .values({
      number: await nextWoNumber(tx),
      type: "preventive",
      title: plan.title,
      deviceId: device.id,
      planId: plan.id,
      due: plan.nextDue,
      technicianId,
      status: "scheduled",
      createdBy: null,
    })
    .returning();
  const items =
    planItems.length > 0
      ? await tx
          .insert(workOrderItems)
          .values(
            planItems.map((item, position) => ({ workOrderId: wo.id, position, text: item.text })),
          )
          .returning()
      : [];
  await writeAudit(tx, {
    actorId: null,
    action: "create",
    entityType: "work_order",
    entityId: wo.id,
    entityLabel: wo.number,
    after: woSnapshot(wo, items),
  });
  if (technicianId) await notifyAssigned(tx, wo.id, technicianId);
  return { status: "created", number: wo.number, assigned: technicianId !== null };
}

/** Langkah 1: WO preventif per plan, masing-masing di transaksinya sendiri. */
async function createPreventiveWos(db: DbLike, today: IsoDate, summary: CronSummary) {
  for (const plan of await candidatePlans(db, today)) {
    try {
      const outcome = await db.transaction((tx) => createPreventiveWo(tx, plan.id, today));
      if (outcome.status === "created") {
        summary.workOrdersCreated.push(outcome.number);
        if (outcome.assigned) summary.notifications.assigned++;
      } else {
        summary.plansSkipped++;
      }
    } catch (error) {
      // Eksekusi lain membuat WO untuk plan ini lebih dulu: bukan kegagalan (BR-08).
      const pg = pgError(error);
      if (pg?.code === PG_UNIQUE_VIOLATION && pg.constraint === ONE_OPEN_PER_PLAN) {
        summary.plansSkipped++;
      } else {
        summary.errors.push(`WO untuk plan "${plan.title}": ${messageOf(error)}`);
      }
    }
  }
}

/** Langkah 2-4. Setiap langkah berdiri sendiri agar satu kegagalan tidak menghentikan yang lain. */
async function sendNotifications(db: DbLike, today: IsoDate, summary: CronSummary) {
  const steps = [
    ["unassigned", () => notifyUnassigned(db)],
    ["due_reminder", () => notifyDueReminders(db, today)],
    ["overdue", () => notifyOverdue(db, today)],
  ] as const;
  for (const [type, step] of steps) {
    try {
      summary.notifications[type] += await step();
    } catch (error) {
      summary.errors.push(`Notifikasi ${type}: ${messageOf(error)}`);
    }
  }
}

/**
 * Jalankan semua langkah untuk `today` lalu catat hasilnya di `cron_runs` (tech.md §8). Tidak
 * melempar error untuk kegagalan langkah: hasil `ok = false` dengan pesan di `summary.errors`.
 */
export async function runDailyCron(db: DbLike, options: CronOptions): Promise<CronResult> {
  const summary = emptySummary(options.trigger, options.actorId ?? null);
  const [run] = await db
    .insert(cronRuns)
    .values({ runDate: options.today })
    .returning({ id: cronRuns.id });
  try {
    await createPreventiveWos(db, options.today, summary);
    await sendNotifications(db, options.today, summary);
  } catch (error) {
    summary.errors.push(messageOf(error));
  }
  const ok = summary.errors.length === 0;
  await db
    .update(cronRuns)
    .set({ finishedAt: sql`clock_timestamp()`, ok, summary })
    .where(eq(cronRuns.id, run.id));
  return { ok, runId: run.id, summary };
}
