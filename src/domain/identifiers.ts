/**
 * Format nomor permanen (BR-07 asset tag, BR-15 nomor WO). Nomornya sendiri diambil dari
 * tabel `counters` lewat `server/counters.ts`; berkas ini hanya mengubah angka menjadi kode.
 * Murni: diuji unit (tests/unit/identifiers.test.ts).
 */

function formatSequence(prefix: string, value: number): string {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new RangeError(`Nomor urut harus bilangan bulat >= 1, bukan ${value}.`);
  }
  // Minimal empat digit (DCM-0001); di atas 9999 tetap lanjut tanpa memotong (DCM-10000).
  return `${prefix}-${String(value).padStart(4, "0")}`;
}

/** 1 → "DCM-0001" (PRD Lampiran C Device). */
export function formatAssetTag(value: number): string {
  return formatSequence("DCM", value);
}

/** 1 → "WO-0001" (PRD Lampiran C Work order). */
export function formatWoNumber(value: number): string {
  return formatSequence("WO", value);
}
