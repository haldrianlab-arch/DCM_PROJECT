/**
 * Kalimat notifikasi (design.md HAL-05, KOM-30; US-NOTIF-01 s.d. 03; keputusan PR 11 P4) dan
 * kalimat jadwal otomatis (HAL-13, keputusan PR 11 P2). Notifikasi hanya menyimpan jenis dan
 * WO-nya, sehingga kalimat dibentuk saat ditampilkan dari data WO. Satu sumber untuk lonceng,
 * HAL-05, dan tes.
 *
 * Murni: tanpa database, Next.js, atau React.
 */
import { formatDate, formatDateTime } from "@/lib/format";
import { daysBetween, todayWIB, type IsoDate } from "./dates";
import { notificationTotal, type CronSummary } from "./cron-rules";
import type { NotificationType } from "./enums";

/**
 * Kalimat dipisah tiga bagian agar nomor WO dapat dirender dengan Code (Geist Mono, design.md
 * §4.4): `${before}${number}${after}`.
 */
export type NotificationText = { before: string; number: string; after: string };

export type NotificationWo = { number: string; title: string; due: IsoDate };

/**
 * Bagian kalimat pengingat setelah nomor WO. Jumlah hari dihitung dari tanggal notifikasi
 * dibuat (WIB), bukan dari hari ini, agar kalimat lama tidak berubah sendiri (P4).
 */
function reminderTail(due: IsoDate, createdDate: IsoDate): string {
  const days = daysBetween(createdDate, due);
  const date = formatDate(due);
  if (days < 0) return ` sudah lewat (${date})`;
  if (days === 0) return ` hari ini (${date})`;
  return ` tinggal ${days.toLocaleString("id-ID")} hari (${date})`;
}

/**
 * HAL-05 tabel jenis notifikasi:
 * - penugasan: "WO-0012 ditugaskan kepada Anda: Cek baterai ups-01"
 * - pengingat: "Tenggat WO-0012 tinggal 3 hari (11 Okt 2026)", "... hari ini (...)", atau
 *   "... sudah lewat (...)" (P4)
 * - tanpa teknisi: "WO-0013 belum punya teknisi: Bersihkan filter crac-01"
 * - terlambat: "WO-0010 terlambat sejak 6 Okt 2026" (tanggal = tenggat, seperti design.md)
 */
export function notificationText(
  type: NotificationType,
  wo: NotificationWo,
  createdAt: Date | string,
): NotificationText {
  switch (type) {
    case "assigned":
      return { before: "", number: wo.number, after: ` ditugaskan kepada Anda: ${wo.title}` };
    case "due_reminder": {
      const createdDate = todayWIB(typeof createdAt === "string" ? new Date(createdAt) : createdAt);
      return { before: "Tenggat ", number: wo.number, after: reminderTail(wo.due, createdDate) };
    }
    case "unassigned":
      return { before: "", number: wo.number, after: ` belum punya teknisi: ${wo.title}` };
    case "overdue":
      return { before: "", number: wo.number, after: ` terlambat sejak ${formatDate(wo.due)}` };
  }
}

export function notificationPlainText(text: NotificationText): string {
  return `${text.before}${text.number}${text.after}`;
}

/** Parameter HAL-15 yang membuka MOD-08 langsung (HAL-05: notifikasi WO tanpa teknisi). */
export const ASSIGN_PARAM = "tugaskan";

/**
 * Tujuan klik notifikasi (US-NOTIF-03 AC2): HAL-15 WO terkait; untuk jenis tanpa teknisi,
 * HAL-15 langsung membuka MOD-08 (design.md HAL-05).
 */
export function notificationHref(type: NotificationType, workOrderId: string): string {
  const base = `/work-orders/${workOrderId}`;
  return type === "unassigned" ? `${base}?${ASSIGN_PARAM}=1` : base;
}

/** Angka di lonceng dan tombol Notifikasi bar bawah (KOM-30, KOM-28). */
export function unreadBadgeText(count: number): string {
  return count > 99 ? "99+" : count.toLocaleString("id-ID");
}

/** Keterangan lonceng untuk pembaca layar. */
export function bellLabel(count: number): string {
  return count === 0
    ? "Notifikasi, tidak ada yang belum dibaca"
    : `Notifikasi, ${count.toLocaleString("id-ID")} belum dibaca`;
}

export const NOTIFICATIONS_EMPTY_SHORT = "Belum ada notifikasi.";
export const NOTIFICATIONS_EMPTY =
  "Belum ada notifikasi. Penugasan dan pengingat work order akan muncul di sini.";
export const MARK_ALL_READ_LABEL = "Tandai semua sudah dibaca";
export const MARK_ALL_READ_TOAST = "Semua notifikasi ditandai sudah dibaca";
export const NOTIFICATION_NOT_FOUND_MESSAGE = "Notifikasi tidak ditemukan. Muat ulang halaman.";
export const SEE_ALL_LABEL = "Lihat semua";

// ---------------------------------------------------------------------------
// Jadwal otomatis (HAL-13, keputusan PR 11 P2). "Jadwal otomatis", bukan "cron" (design.md §6.6).
// ---------------------------------------------------------------------------

export const RUN_CRON_LABEL = "Jalankan jadwal otomatis";

/** "1 WO dibuat, 4 notifikasi"; `null` bila tidak ada yang baru. */
function cronCounts(summary: Pick<CronSummary, "workOrdersCreated" | "notifications">) {
  const parts: string[] = [];
  const created = summary.workOrdersCreated.length;
  const notified = notificationTotal(summary.notifications);
  if (created > 0) parts.push(`${created.toLocaleString("id-ID")} WO dibuat`);
  if (notified > 0) parts.push(`${notified.toLocaleString("id-ID")} notifikasi`);
  return parts.length > 0 ? parts.join(", ") : null;
}

/** Toast setelah "Jalankan jadwal otomatis". */
export function cronResultToast(summary: Pick<CronSummary, "workOrdersCreated" | "notifications">) {
  const counts = cronCounts(summary);
  return counts
    ? `Jadwal otomatis selesai: ${counts}`
    : "Jadwal otomatis selesai: tidak ada WO atau notifikasi baru";
}

/** Toast bila sebagian langkah gagal (WO yang berhasil tetap tersimpan). */
export const CRON_FAILED_MESSAGE =
  "Jadwal otomatis gagal sebagian. Jalankan lagi; WO dan notifikasi tidak akan ganda.";

export type LastCronRun = {
  startedAt: Date;
  ok: boolean | null;
  summary: Pick<CronSummary, "workOrdersCreated" | "notifications"> | null;
};

/** Keterangan di bawah judul HAL-13 (Admin). */
export function lastCronRunText(run: LastCronRun | null): string {
  if (!run) return "Jadwal otomatis belum pernah berjalan.";
  const at = formatDateTime(run.startedAt, true);
  if (run.ok === false) {
    return `Jadwal otomatis terakhir gagal (${at}). Jalankan lagi; WO dan notifikasi tidak akan ganda.`;
  }
  if (run.ok === null) return `Jadwal otomatis sedang berjalan sejak ${at}.`;
  const counts = run.summary ? cronCounts(run.summary) : null;
  return `Jadwal otomatis terakhir berjalan ${at}: ${counts ?? "tidak ada WO atau notifikasi baru"}.`;
}
