import type { IntervalUnit } from "@/domain/enums";
import { INTERVAL_UNIT_LABEL } from "@/lib/labels";

/**
 * Format angka Indonesia (design.md §6.5, tech.md §10): titik untuk ribuan, koma untuk
 * desimal. Semua angka di antarmuka lewat berkas ini (CLAUDE.md).
 */

const numberFormat = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });

/** 5000 → "5.000"; 1.5 → "1,5". */
export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

/** 5250 → "5.250 W". */
export function formatWatt(value: number): string {
  return `${formatNumber(value)} W`;
}

const kilowattFormat = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });

/**
 * 3400 → "3,4 kW": estimasi daya ringkas di peta room (KOM-34), yang kolomnya sempit. Halaman
 * lain memakai `formatWatt`.
 */
export function formatKilowatt(watt: number): string {
  return `${kilowattFormat.format(watt / 1000)} kW`;
}

/** 8.5 → "8,5U" (jumlah U, design.md §6.5). */
export function formatU(value: number): string {
  return `${formatNumber(value)}U`;
}

/** Tinggi dan kedalaman model: "2U, full-depth", "1U, half-depth", "0U" (HAL-23, HAL-24). */
export function formatModelSpec(heightU: number, fullDepth: boolean): string {
  if (heightU === 0) return formatU(0);
  return `${formatU(heightU)}, ${fullDepth ? "full-depth" : "half-depth"}`;
}

/** 21 → "21%". */
export function formatPercent(value: number): string {
  return `${formatNumber(value)}%`;
}

/** Nomor U tanpa nol di depan: "U12", atau rentang "U12-U13" (design.md §6.5). */
export function formatUnitRange(bottom: number, top: number): string {
  return bottom === top ? `U${bottom}` : `U${bottom}-U${top}`;
}

/** Pola ribuan Indonesia: "5.000", "12.500,5". */
const THOUSANDS = /^\d{1,3}(\.\d{3})+(,\d+)?$/;

/**
 * Teks isian angka (KOM-05) → angka. Menerima "5250", "5.250", "1,5", juga "1.5".
 * Kosong → `null`; teks yang bukan angka → `NaN` (ditolak validasi).
 */
export function parseIdNumber(text: string): number | null {
  const trimmed = text.trim().replace(/\s/g, "");
  if (trimmed === "") return null;
  const normalized = THOUSANDS.test(trimmed)
    ? trimmed.replace(/\./g, "").replace(",", ".")
    : trimmed.replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) return Number.NaN;
  return Number(normalized);
}

/**
 * Lokasi singkat device (design.md §6.5): *RK-A01 · U39-U40* (di rack), *RK-A01 · 0U* (0U),
 * *Ruang Server Gedung A · tanpa rack* (tanpa rack), *—* (Stok/Pensiun).
 */
export function formatShortLocation(location: {
  rackName: string | null;
  roomName: string | null;
  positionU: number | null;
  heightU: number;
}): string {
  const { rackName, roomName, positionU, heightU } = location;
  if (rackName) {
    if (positionU === null || heightU <= 0) return `${rackName} · 0U`;
    return `${rackName} · ${formatUnitRange(positionU, positionU + heightU - 1)}`;
  }
  if (roomName) return `${roomName} · tanpa rack`;
  return "—";
}

const DATE_FORMAT = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** Tanggal `YYYY-MM-DD` → "5 Okt 2026" (design.md §6.5); kosong → "—". */
export function formatDate(date: string | null): string {
  if (!date) return "—";
  const [year, month, day] = date.split("-").map(Number);
  return DATE_FORMAT.format(new Date(Date.UTC(year, month - 1, day))).replace(".", "");
}

const DATE_TIME_FORMAT = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Asia/Jakarta",
});

/**
 * Waktu kejadian (`timestamptz`) dalam WIB: "9 Des 2026, 08.12", atau dengan zona
 * "9 Des 2026, 08.12 WIB" (design.md §6.5).
 */
export function formatDateTime(value: Date | string, withZone = false): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const parts = DATE_TIME_FORMAT.formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  const text = `${part("day")} ${part("month").replace(".", "")} ${part("year")}, ${part("hour")}.${part("minute")}`;
  return withZone ? `${text} WIB` : text;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Batas waktu relatif notifikasi; yang lebih lama ditulis tanggal biasa. */
export const RELATIVE_MAX_DAYS = 7;

/**
 * Waktu relatif, hanya untuk notifikasi (design.md §6.5): "baru saja", "5 menit lalu",
 * "3 jam lalu", "2 hari lalu"; 7 hari atau lebih menjadi tanggal WIB "5 Okt 2026". `now`
 * diberikan pemanggil agar tes memakai waktu tetap. Waktu di masa depan (jam server dan
 * database sedikit berbeda) dianggap "baru saja".
 */
export function formatRelative(value: Date | string, now: Date): string {
  const at = typeof value === "string" ? new Date(value) : value;
  const elapsed = now.getTime() - at.getTime();
  if (elapsed < MINUTE) return "baru saja";
  if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)} menit lalu`;
  if (elapsed < DAY) return `${Math.floor(elapsed / HOUR)} jam lalu`;
  if (elapsed < RELATIVE_MAX_DAYS * DAY) return `${Math.floor(elapsed / DAY)} hari lalu`;
  return formatDateTime(at).split(",")[0];
}

/** Interval maintenance plan (design.md HAL-16): 3, "month" → "setiap 3 bulan". */
export function formatInterval(value: number, unit: IntervalUnit): string {
  return `setiap ${formatNumber(value)} ${INTERVAL_UNIT_LABEL[unit]}`;
}
