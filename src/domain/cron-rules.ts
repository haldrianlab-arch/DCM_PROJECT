/**
 * Aturan jadwal otomatis harian (cron, tech.md §8; US-WO-01, US-NOTIF-01 AC2, US-NOTIF-02;
 * BR-08, BR-10, BR-18; keputusan PR 11 P3, P4). Query cron di `server/cron/daily.ts` memakai
 * batas tanggal dari fungsi di sini, sehingga tes unit dan tes integrasi menguji batas yang sama.
 *
 * Murni: tanpa database, Next.js, atau React. Tanggal selalu `YYYY-MM-DD` WIB dengan `today`
 * sebagai parameter (BR-13, T9).
 */
import { addDays, type IsoDate } from "./dates";
import type { WoStatus, WoType } from "./enums";
import { isOpenWo, isOverdue } from "./work-order-rules";

/** BR-18: WO preventif dibuat saat tenggat maintenance plan tinggal 7 hari atau kurang. */
export const PREVENTIVE_LEAD_DAYS = 7;

/** BR-18: pengingat ke teknisi saat tenggat WO tinggal 3 hari atau kurang. */
export const REMINDER_DAYS = 3;

/** Tenggat plan paling akhir yang sudah dibuatkan WO pada hari `today`. */
export function preventiveCutoff(today: IsoDate): IsoDate {
  return addDays(today, PREVENTIVE_LEAD_DAYS);
}

/** Tenggat WO paling akhir yang diberi pengingat pada hari `today`. */
export function reminderCutoff(today: IsoDate): IsoDate {
  return addDays(today, REMINDER_DAYS);
}

/**
 * US-WO-01 AC1, AC3, AC4; BR-08, BR-18: plan aktif yang tenggatnya 7 hari lagi atau kurang dan
 * belum punya WO terbuka. "Atau kurang", bukan "tepat 7 hari", sehingga tenggat yang terlewat
 * karena cron gagal kemarin (atau sudah lewat) tetap dibuatkan WO (AC4).
 */
export function needsPreventiveWo(
  plan: { active: boolean; nextDue: IsoDate },
  hasOpenWo: boolean,
  today: IsoDate,
): boolean {
  return plan.active && !hasOpenWo && plan.nextDue <= preventiveCutoff(today);
}

type WoForNotice = {
  type: WoType;
  status: WoStatus;
  due: IsoDate;
  technicianId: string | null;
};

/**
 * US-NOTIF-01 AC2 (keputusan PR 11, P4 = A): WO terbuka yang punya teknisi dengan tenggat
 * 3 hari lagi atau kurang, termasuk yang sudah lewat (teknisi baru ditugaskan setelah tenggat,
 * atau cron sempat mati). Sekali per WO per teknisi dijaga indeks unik notifikasi.
 */
export function needsReminder(wo: WoForNotice, today: IsoDate): boolean {
  return isOpenWo(wo.status) && wo.technicianId !== null && wo.due <= reminderCutoff(today);
}

/** US-NOTIF-02 AC2 (BR-10): WO terlambat, untuk semua Admin aktif. */
export function needsOverdueNotice(wo: WoForNotice, today: IsoDate): boolean {
  return isOverdue(wo, today);
}

/**
 * US-NOTIF-02 AC1 (keputusan PR 11, P3 = A): setiap WO preventif Terjadwal yang belum punya
 * teknisi, termasuk WO buatan cron yang teknisi bawaannya tidak lagi memenuhi BR-12. WO
 * korektif tidak, karena dibuat Admin sendiri dengan sengaja tanpa teknisi.
 */
export function needsUnassignedNotice(wo: WoForNotice): boolean {
  return wo.type === "preventive" && wo.status === "scheduled" && wo.technicianId === null;
}

/** Pemicu satu eksekusi, dicatat di `cron_runs.summary.trigger`. */
export type CronTrigger = "schedule" | "manual" | "seed" | "test";

export type NotificationCounts = {
  assigned: number;
  unassigned: number;
  due_reminder: number;
  overdue: number;
};

/** Ringkasan satu eksekusi (`cron_runs.summary`, tech.md §8 langkah 5). */
export type CronSummary = {
  trigger: CronTrigger;
  /** Admin yang menekan "Jalankan jadwal otomatis"; `null` untuk pemicu lain. */
  actorId: string | null;
  workOrdersCreated: string[];
  plansSkipped: number;
  notifications: NotificationCounts;
  errors: string[];
};

export function emptySummary(trigger: CronTrigger, actorId: string | null = null): CronSummary {
  return {
    trigger,
    actorId,
    workOrdersCreated: [],
    plansSkipped: 0,
    notifications: { assigned: 0, unassigned: 0, due_reminder: 0, overdue: 0 },
    errors: [],
  };
}

/** Jumlah semua notifikasi baru dalam satu eksekusi. */
export function notificationTotal(counts: NotificationCounts): number {
  return counts.assigned + counts.unassigned + counts.due_reminder + counts.overdue;
}
