/**
 * Tema tampilan (US-AUTH-05, rencana PR 17). Disimpan di cookie per browser agar server langsung
 * merender tema yang benar tanpa kedipan; bukan data bisnis, jadi tidak diaudit. Warna tiap tema
 * ada di token (tokens.json kolom `value` dan `dark`, globals.css `light-dark()`).
 */
export const THEMES = ["light", "dark", "system"] as const;
export type Theme = (typeof THEMES)[number];

/** Bawaan Terang (keputusan PR 17, P2): tangkapan layar laporan dan demo tetap sama. */
export const DEFAULT_THEME: Theme = "light";

export const THEME_LABEL: Record<Theme, string> = {
  light: "Terang",
  dark: "Gelap",
  system: "Ikuti sistem",
};

/** Label pendek untuk menu HP yang sempit (lebar sidebar 240 px). */
export const THEME_SHORT_LABEL: Record<Theme, string> = { ...THEME_LABEL, system: "Sistem" };

export const THEME_GROUP_LABEL = "Tema";
export const THEME_SECTION_TITLE = "Tampilan";
export const THEME_HINT = "Tema disimpan di browser ini. Hasil cetak selalu terang.";

export const THEME_COOKIE = "sirama-theme";
/** Setahun, dalam detik. */
export const THEME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** Tema dari isi cookie; kosong atau tidak dikenal = bawaan. */
export function themeOf(raw: string | null | undefined): Theme {
  return THEMES.find((t) => t === raw) ?? DEFAULT_THEME;
}

/** Isi `document.cookie` untuk menyimpan tema. */
export function themeCookie(theme: Theme): string {
  return `${THEME_COOKIE}=${theme}; path=/; max-age=${THEME_COOKIE_MAX_AGE}; samesite=lax`;
}
