/**
 * Parameter URL halaman daftar (TPL-01, design.md §6.1): `?q=` (cari), `?page=` (halaman,
 * mulai 1), dan filter lain per halaman. Tabel daftar membaca parameter ini di Server
 * Component, sehingga hasil cari dan halaman bisa dibagikan lewat URL.
 */

/** Pagination 25 baris per halaman (design.md §6.1). */
export const PAGE_SIZE = 25;

export type SearchParams = Record<string, string | string[] | undefined>;

/** Nilai tunggal sebuah parameter (`?q=a&q=b` → "a"). */
export function paramOf(params: SearchParams, key: string): string | undefined {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

export type ListParams = { q: string; page: number };

/** Cari (di-trim, paling panjang 100 karakter) dan nomor halaman (bilangan bulat ≥ 1). */
export function listParams(params: SearchParams): ListParams {
  const q = (paramOf(params, "q") ?? "").trim().slice(0, 100);
  const page = Number(paramOf(params, "page"));
  return { q, page: Number.isInteger(page) && page >= 1 ? page : 1 };
}

/** Halaman yang benar-benar ditampilkan: halaman di luar jumlah halaman → halaman terakhir. */
export function clampPage(page: number, total: number, pageSize = PAGE_SIZE): number {
  const last = Math.max(1, Math.ceil(total / pageSize));
  return Math.min(Math.max(1, page), last);
}

/** "Menampilkan 1-25 dari 87 model" (design.md §6.1). */
export function pageSummary(page: number, total: number, noun: string, pageSize = PAGE_SIZE) {
  const fmt = (n: number) => n.toLocaleString("id-ID");
  if (total === 0) return `0 ${noun}`;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return `Menampilkan ${fmt(from)}-${fmt(to)} dari ${fmt(total)} ${noun}`;
}

/** Pola ILIKE untuk teks cari: `%` dan `_` dari user dibaca sebagai huruf biasa. */
export function likePattern(q: string): string {
  return `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

/** URL daftar dengan parameter yang terisi saja (`listHref("/models", { q: "dell", page: 2 })`). */
export function listHref(path: string, params: Record<string, string | number | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "" || (key === "page" && value === 1)) continue;
    query.set(key, String(value));
  }
  const text = query.toString();
  return text ? `${path}?${text}` : path;
}
