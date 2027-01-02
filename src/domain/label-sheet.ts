/**
 * Lembar cetak label HAL-28 (US-QR-03, rencana PR 16): ukuran kertas label A4 isi 24
 * (3 kolom × 8 baris, tiap label 63,5 × 33,9 mm sama dengan KOM-41), pembagian lembar, dan
 * parameter URL `/labels/print?device=<id>&device=<id>` atau `?rack=<id>`.
 *
 * Murni: tanpa database, Next.js, atau React.
 */
import { LABEL_HEIGHT_MM, LABEL_WIDTH_MM } from "./qr-label";

export const LABEL_COLUMNS = 3;
export const LABEL_ROWS = 8;
export const LABELS_PER_SHEET = LABEL_COLUMNS * LABEL_ROWS;
/** Paling banyak 10 lembar per cetak, agar halaman tetap ringan. */
export const MAX_LABELS = 10 * LABELS_PER_SHEET;

/**
 * Tata letak kertas label A4 isi 24 yang umum dijual (mm): 7,2 + 3 × 63,5 + 2 × 2,5 + 7,2 ≈ 210
 * (lebar A4) dan 12,9 + 8 × 33,9 + 12,9 = 297 (tinggi A4).
 */
export const SHEET_MM = {
  width: 210,
  height: 297,
  marginTop: 12.9,
  marginLeft: 7.2,
  columnGap: 2.5,
  labelWidth: LABEL_WIDTH_MM,
  labelHeight: LABEL_HEIGHT_MM,
} as const;

export const LABEL_PRINT_TITLE = "Cetak label";
export const LABEL_PRINT_BUTTON = "Cetak label";
export const RACK_LABEL_BUTTON = "Cetak label semua device";
export const LABEL_PRINT_EMPTY = "Pilih device yang akan dicetak labelnya.";
export const RACK_NO_DEVICES = "Rack ini belum berisi device.";

/** Bagi daftar menjadi lembar berisi paling banyak 24 label. */
export function labelSheets<T>(items: T[]): T[][] {
  const sheets: T[][] = [];
  for (let i = 0; i < items.length; i += LABELS_PER_SHEET) {
    sheets.push(items.slice(i, i + LABELS_PER_SHEET));
  }
  return sheets;
}

/** "12 label, 1 lembar A4". */
export function labelSummary(count: number): string {
  const sheets = Math.max(1, Math.ceil(count / LABELS_PER_SHEET));
  return `${count} label, ${sheets} lembar A4`;
}

/** Teks tombol di HAL-08: "Cetak label (3)". */
export function labelButtonText(count: number): string {
  return count > 0 ? `${LABEL_PRINT_BUTTON} (${count})` : LABEL_PRINT_BUTTON;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type LabelSelection = { rackId: string } | { deviceIds: string[] } | null;

/**
 * Pilihan dari URL: `rack` (satu rack) didahulukan; selain itu `device` (boleh berulang),
 * tanpa duplikat, paling banyak `MAX_LABELS`. Nilai yang bukan UUID diabaikan; tidak ada
 * pilihan yang sah = `null`.
 */
export function labelSelectionOf(raw: {
  device?: string | string[];
  rack?: string | string[];
}): LabelSelection {
  const rack = Array.isArray(raw.rack) ? raw.rack[0] : raw.rack;
  if (rack && UUID.test(rack)) return { rackId: rack.toLowerCase() };
  const list =
    raw.device === undefined ? [] : Array.isArray(raw.device) ? raw.device : [raw.device];
  const ids = [...new Set(list.filter((id) => UUID.test(id)).map((id) => id.toLowerCase()))];
  return ids.length > 0 ? { deviceIds: ids.slice(0, MAX_LABELS) } : null;
}

export function rackLabelHref(rackId: string): string {
  return `/labels/print?rack=${encodeURIComponent(rackId)}`;
}
