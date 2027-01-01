/**
 * Tanggal bisnis (T9, tech.md §5.4; BR-13): tenggat, jadwal, dan garansi bertipe `date`
 * tanpa jam, ditulis `YYYY-MM-DD`, dan "hari ini" selalu dihitung di zona WIB (Asia/Jakarta).
 * Setiap fungsi menerima `today` sebagai parameter, sehingga tes dapat memakai tanggal tetap;
 * logika bisnis tidak boleh memanggil `new Date()` langsung (CLAUDE.md).
 *
 * Murni: tanpa database, Next.js, atau React.
 */
import { TZDate } from "@date-fns/tz";
import {
  addDays as addCalendarDays,
  addMonths,
  addWeeks,
  differenceInCalendarDays,
  format,
  isValid,
  parse,
} from "date-fns";

import type { IntervalUnit } from "./enums";

export const WIB = "Asia/Jakarta";

/** Tanggal tanpa jam, `YYYY-MM-DD`. */
export type IsoDate = string;

const ISO_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const ISO_FORMAT = "yyyy-MM-dd";

/** Baca `YYYY-MM-DD` sebagai tanggal kalender (jam 00.00 waktu lokal, hanya untuk dihitung). */
function toCalendar(date: IsoDate): Date {
  return parse(date, ISO_FORMAT, new Date(2000, 0, 1));
}

/** `true` bila teks berbentuk `YYYY-MM-DD` dan tanggalnya ada (2026-02-30 ditolak). */
export function isIsoDate(text: string): boolean {
  if (!ISO_PATTERN.test(text)) return false;
  const date = toCalendar(text);
  return isValid(date) && format(date, ISO_FORMAT) === text;
}

/** Hari ini di WIB. Pukul 23.30 UTC tanggal 3 = tanggal 4 WIB. */
export function todayWIB(now: Date = new Date()): IsoDate {
  return format(new TZDate(now.getTime(), WIB), ISO_FORMAT);
}

/** Tambah (atau kurangi, bila negatif) sejumlah hari kalender. */
export function addDays(date: IsoDate, days: number): IsoDate {
  return format(addCalendarDays(toCalendar(date), days), ISO_FORMAT);
}

/** Selisih hari kalender `to - from`: 8 Okt → 11 Okt = 3; 11 Okt → 6 Okt = -5. */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return differenceInCalendarDays(toCalendar(to), toCalendar(from));
}

/**
 * Tambah interval maintenance plan (BR-09): hari, minggu, atau bulan. Bulan mengikuti
 * `addMonths`: 31 Jan + 1 bulan = 28 Feb (atau 29 Feb pada tahun kabisat).
 */
export function addInterval(date: IsoDate, value: number, unit: IntervalUnit): IsoDate {
  const start = toCalendar(date);
  const next =
    unit === "day"
      ? addCalendarDays(start, value)
      : unit === "week"
        ? addWeeks(start, value)
        : addMonths(start, value);
  return format(next, ISO_FORMAT);
}

/**
 * Tenggat saat maintenance plan diaktifkan kembali (keputusan PR 9, P4). Tenggat yang belum
 * lewat (termasuk hari ini, BR-10) dipakai apa adanya. Tenggat yang sudah lewat dimajukan
 * kelipatan interval dari tenggat lama sampai tidak lagi sebelum hari ini, sehingga irama
 * jadwalnya tetap: 1 Mar + 3 bulan berulang → 1 Jan tahun berikutnya bila hari ini 16 Des.
 * Kelipatan dihitung dari tenggat lama (bukan ditambah satu per satu), sehingga tanggal 31
 * tidak bergeser: 31 Jan + 2 bulan = 31 Mar, bukan 28 Mar.
 */
export function resumeDue(
  nextDue: IsoDate,
  value: number,
  unit: IntervalUnit,
  today: IsoDate,
): IsoDate {
  if (nextDue >= today || value <= 0) return nextDue;
  let step = 1;
  let candidate = addInterval(nextDue, value, unit);
  while (candidate < today) {
    step++;
    candidate = addInterval(nextDue, value * step, unit);
  }
  return candidate;
}

/** Batas "Garansi segera habis" (US-DEV-04 AC2): 30 hari atau kurang. */
export const WARRANTY_SOON_DAYS = 30;

export type WarrantyState = "expired" | "soon" | "ok";

/**
 * Penanda garansi (US-DEV-04 AC2): `expired` bila akhir garansi sebelum hari ini; `soon` bila
 * tinggal 30 hari atau kurang (termasuk hari ini); `ok` selebihnya; `null` bila akhir garansi
 * kosong (tidak ada penanda).
 */
export function warrantyState(end: IsoDate | null, today: IsoDate): WarrantyState | null {
  if (!end) return null;
  if (end < today) return "expired";
  if (end <= addDays(today, WARRANTY_SOON_DAYS)) return "soon";
  return "ok";
}

/**
 * Batas waktu filter tanggal (HAL-27 audit log, US-AUD-01 AC2): `from` dan `to` inklusif dalam
 * WIB. Hasil: awal hari `from` pukul 00.00 WIB dan awal hari setelah `to` (batas eksklusif),
 * sehingga catatan pukul 23.59 WIB tanggal `to` ikut, dan 00.00 WIB hari berikutnya tidak.
 * WIB tidak punya waktu musim panas, jadi selisihnya selalu +07.00.
 */
export function wibDayRange(
  from: IsoDate | null,
  to: IsoDate | null,
): { start: Date | null; end: Date | null } {
  const startOf = (date: IsoDate) => new Date(`${date}T00:00:00+07:00`);
  return {
    start: from ? startOf(from) : null,
    end: to ? startOf(addDays(to, 1)) : null,
  };
}
