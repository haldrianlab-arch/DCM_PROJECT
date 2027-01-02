/**
 * Kalender bulanan HAL-19 / KOM-46 (US-CAL-01, rencana PR 16): bulan yang ditampilkan, grid
 * minggu Senin-Minggu, tenggat maintenance plan yang belum menjadi WO (AC2), dan pengelompokan
 * label per tanggal. Query di `server/queries/calendar.ts` hanya membaca data; semua aturan
 * tanggal ada di sini agar bisa diuji tanpa database.
 *
 * Murni: tanpa database, Next.js, atau React. `today` selalu parameter (BR-13).
 */
import { addDays, addInterval, type IsoDate } from "./dates";
import type { IntervalUnit, WoStatus } from "./enums";

/** Bulan `YYYY-MM`, misalnya `2027-01`. */
export type MonthKey = string;

const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;

export const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

/** Kepala kolom grid, minggu dimulai Senin (kebiasaan kalender Indonesia). */
export const WEEKDAY_LABELS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;

const WEEKDAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"] as const;

/** US-CAL-01 AC2: tenggat plan ditampilkan sampai 6 bulan ke depan. */
export const PLAN_HORIZON_MONTHS = 6;

/** KOM-46: paling banyak 3 label per tanggal; sisanya "+n lainnya". */
export const DAY_VISIBLE_ITEMS = 3;

export const CALENDAR_LEGEND_WO = "Work order, warna sesuai status";
export const CALENDAR_LEGEND_PLAN = "Tenggat maintenance plan, terjadwal otomatis";
export const PLAN_ITEM_NOTE = "terjadwal otomatis";
export const CALENDAR_EMPTY_MONTH = "Tidak ada work order atau jadwal maintenance di bulan ini.";

/** Bulan dari parameter `?month=`; kosong atau salah format = bulan hari ini. */
export function monthOf(raw: string | undefined, today: IsoDate): MonthKey {
  const match = raw ? MONTH_PATTERN.exec(raw) : null;
  if (match && Number(match[1]) >= 2000 && Number(match[1]) <= 2100) return raw as MonthKey;
  return today.slice(0, 7);
}

export function firstDayOf(month: MonthKey): IsoDate {
  return `${month}-01`;
}

export function lastDayOf(month: MonthKey): IsoDate {
  return addDays(addInterval(firstDayOf(month), 1, "month"), -1);
}

/** Bulan sebelumnya (`-1`) atau berikutnya (`+1`). */
export function shiftMonth(month: MonthKey, delta: number): MonthKey {
  return addInterval(firstDayOf(month), delta, "month").slice(0, 7);
}

/** "Januari 2027". */
export function monthTitle(month: MonthKey): string {
  const [year, m] = month.split("-").map(Number);
  return `${MONTH_NAMES[m - 1]} ${year}`;
}

/** 0 = Minggu ... 6 = Sabtu. */
function weekday(date: IsoDate): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** "Senin, 4 Januari 2027" untuk judul dialog dan agenda HP. */
export function dayTitle(date: IsoDate): string {
  const [y, m, d] = date.split("-").map(Number);
  return `${WEEKDAY_NAMES[weekday(date)]}, ${d} ${MONTH_NAMES[m - 1]} ${y}`;
}

/**
 * Grid bulan: minggu-minggu (Senin-Minggu) yang mencakup seluruh bulan, termasuk hari dari
 * bulan sebelum dan sesudahnya di baris pertama dan terakhir. Selalu 4-6 baris × 7 hari.
 */
export function monthGrid(month: MonthKey): IsoDate[][] {
  const first = firstDayOf(month);
  const last = lastDayOf(month);
  const start = addDays(first, -((weekday(first) + 6) % 7));
  const end = addDays(last, (7 - weekday(last)) % 7);
  const weeks: IsoDate[][] = [];
  for (let day = start; day <= end; day = addDays(day, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(day, i)));
  }
  return weeks;
}

/** Batas akhir tenggat plan yang ditampilkan (US-CAL-01 AC2). */
export function planHorizon(today: IsoDate): IsoDate {
  return addInterval(today, PLAN_HORIZON_MONTHS, "month");
}

export type CalendarPlan = {
  active: boolean;
  nextDue: IsoDate;
  intervalValue: number;
  intervalUnit: IntervalUnit;
  /** Plan sedang punya WO preventif terbuka (Terjadwal atau Dikerjakan). */
  hasOpenWo: boolean;
};

/**
 * US-CAL-01 AC2: tenggat plan aktif yang belum menjadi WO, di dalam rentang `from`-`to` dan
 * tidak melewati `horizon`. Selama plan punya WO terbuka, WO itu bertenggat `nextDue` (BR-09:
 * `nextDue` baru maju saat WO ditutup), jadi tenggat pertama yang belum menjadi WO adalah
 * `nextDue` + 1 interval; tanpa WO terbuka, `nextDue` itu sendiri (termasuk yang sudah lewat
 * karena cron belum berjalan). Tenggat berikutnya dihitung kelipatan interval dari tenggat
 * pertama, seperti `resumeDue`, agar tanggal 31 tidak bergeser (31 Jan, 31 Mar, 31 Mei).
 */
export function planDueDates(
  plan: CalendarPlan,
  range: { from: IsoDate; to: IsoDate },
  horizon: IsoDate,
): IsoDate[] {
  if (!plan.active || plan.intervalValue <= 0) return [];
  const first = plan.hasOpenWo
    ? addInterval(plan.nextDue, plan.intervalValue, plan.intervalUnit)
    : plan.nextDue;
  const until = range.to < horizon ? range.to : horizon;
  const dates: IsoDate[] = [];
  for (let step = 0; step < 1000; step++) {
    const due =
      step === 0 ? first : addInterval(first, plan.intervalValue * step, plan.intervalUnit);
    if (due > until) break;
    if (due >= range.from) dates.push(due);
  }
  return dates;
}

export type CalendarItem =
  | { kind: "wo"; id: string; number: string; title: string; status: WoStatus; due: IsoDate }
  | { kind: "plan"; planId: string; title: string; deviceName: string; due: IsoDate };

/** Kunci unik label (untuk daftar React). */
export function itemKey(item: CalendarItem): string {
  return item.kind === "wo" ? `wo-${item.id}` : `plan-${item.planId}-${item.due}`;
}

/** Label per tanggal: WO dulu (urut nomor), lalu tenggat plan (urut judul). */
export function groupByDate(items: CalendarItem[]): Map<IsoDate, CalendarItem[]> {
  const sorted = [...items].sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "wo" ? -1 : 1;
    const left = a.kind === "wo" ? a.number : a.title;
    const right = b.kind === "wo" ? b.number : b.title;
    return left.localeCompare(right, "id");
  });
  const byDate = new Map<IsoDate, CalendarItem[]>();
  for (const item of sorted) {
    const list = byDate.get(item.due) ?? [];
    list.push(item);
    byDate.set(item.due, list);
  }
  return byDate;
}

/** KOM-46: 3 label pertama dan jumlah sisanya untuk "+n lainnya" (0 bila semua muat). */
export function visibleItems(items: CalendarItem[]): { shown: CalendarItem[]; more: number } {
  if (items.length <= DAY_VISIBLE_ITEMS) return { shown: items, more: 0 };
  return { shown: items.slice(0, DAY_VISIBLE_ITEMS), more: items.length - DAY_VISIBLE_ITEMS };
}

export function moreLabel(count: number): string {
  return `+${count} lainnya`;
}
