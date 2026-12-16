/**
 * Pencarian device (US-SRCH-01; design.md KOM-31, HAL-04; keputusan PR 8 P3).
 * Murni: tanpa database, Next.js, atau React.
 */

/** KOM-31: paling banyak 8 hasil di bawah kolom cari header. */
export const QUICK_SEARCH_LIMIT = 8;
/** HAL-04: paling banyak 50 hasil. */
export const SEARCH_PAGE_LIMIT = 50;
/** Panjang kata kunci yang dibaca; sisanya diabaikan (sama dengan halaman daftar). */
export const SEARCH_MAX_LENGTH = 100;

export const SEARCH_EMPTY_HINT = "Ketik nama, asset tag, atau serial number device.";
export const SEARCH_NO_RESULT = "Tidak ada device yang cocok.";
export const SEARCH_ENTER_HINT = "Tekan Enter untuk melihat semua hasil";

/** Kata kunci yang sudah dirapikan: dipangkas, spasi ganda menjadi satu, paling panjang 100. */
export function normalizeQuery(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/\s+/g, " ").trim().slice(0, SEARCH_MAX_LENGTH).trim();
}

/**
 * Kata-kata kunci: setiap kata harus cocok di nama, asset tag, atau serial (sama dengan HAL-08).
 * Kata kunci kosong → tidak ada kata (pencarian tidak dijalankan).
 */
export function searchWords(query: string): string[] {
  return normalizeQuery(query).split(" ").filter(Boolean);
}

/** HAL-04: "2 device", atau "Menampilkan 50 dari 63 device. Perjelas kata kunci." */
export function searchSummary(shown: number, total: number): string {
  const fmt = (n: number) => n.toLocaleString("id-ID");
  if (total > shown) {
    return `Menampilkan ${fmt(shown)} dari ${fmt(total)} device. Perjelas kata kunci.`;
  }
  return `${fmt(total)} device`;
}
