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
