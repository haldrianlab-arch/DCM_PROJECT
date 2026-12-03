/**
 * Pola rentang nama port template (US-CAT-03 AC1, design.md KOM-39): `port[1-48]` menjadi
 * 48 nama `port1` sampai `port48`. Satu pola berisi tepat satu rentang `[awal-akhir]`, boleh
 * diapit teks di depan dan di belakangnya (`Gi1/0/[1-24]`, `[1-2]-psu`). Angka awal yang
 * ditulis dengan nol di depan (`port[01-48]`) menghasilkan nama dengan lebar yang sama
 * (`port01` sampai `port48`).
 *
 * Murni: tanpa database, Next.js, atau React.
 */

/** Batas satu pola, agar salah ketik (`port[1-4800]`) tidak membuat ribuan baris. */
export const MAX_PORTS_PER_PATTERN = 256;

export type PortPattern = {
  prefix: string;
  start: number;
  end: number;
  suffix: string;
  width: number;
};

export type PatternResult =
  | { kind: "plain"; names: [string] }
  | { kind: "pattern"; names: string[]; pattern: PortPattern }
  | { kind: "invalid" }
  | { kind: "too_many"; count: number };

const PATTERN = /^([^[\]]*)\[(\d+)-(\d+)\]([^[\]]*)$/;

/** Nama memakai tanda kurung siku, yaitu dimaksudkan sebagai pola. */
export function looksLikePattern(name: string): boolean {
  return name.includes("[") || name.includes("]");
}

/** Bagian pola, atau `null` bila bukan pola yang sah (termasuk awal > akhir). */
export function parsePortPattern(name: string): PortPattern | null {
  const match = PATTERN.exec(name.trim());
  if (!match) return null;
  const [, prefix, startText, endText, suffix] = match;
  const start = Number(startText);
  const end = Number(endText);
  if (start > end) return null;
  const width = startText.length > 1 && startText.startsWith("0") ? startText.length : 0;
  return { prefix, start, end, suffix, width };
}

function nameAt(pattern: PortPattern, n: number): string {
  const number = pattern.width > 0 ? String(n).padStart(pattern.width, "0") : String(n);
  return `${pattern.prefix}${number}${pattern.suffix}`;
}

/**
 * Jabarkan satu isian kolom nama. Nama biasa dikembalikan apa adanya (di-trim); nama dengan
 * kurung siku yang tidak sesuai pola menghasilkan `invalid`.
 */
export function expandPortPattern(name: string): PatternResult {
  const trimmed = name.trim();
  if (!looksLikePattern(trimmed)) return { kind: "plain", names: [trimmed] };
  const pattern = parsePortPattern(trimmed);
  if (!pattern) return { kind: "invalid" };
  const count = pattern.end - pattern.start + 1;
  if (count > MAX_PORTS_PER_PATTERN) return { kind: "too_many", count };
  const names = Array.from({ length: count }, (_, i) => nameAt(pattern, pattern.start + i));
  return { kind: "pattern", names, pattern };
}

/**
 * Keterangan di bawah baris saat pola diketik (KOM-39):
 * "Akan menjadi 48 port: port1 sampai port48". `null` bila bukan pola yang sah.
 */
export function patternPreview(name: string): string | null {
  const result = expandPortPattern(name);
  if (result.kind !== "pattern") return null;
  const { names } = result;
  const count = names.length.toLocaleString("id-ID");
  return names.length === 1
    ? `Akan menjadi 1 port: ${names[0]}`
    : `Akan menjadi ${count} port: ${names[0]} sampai ${names[names.length - 1]}`;
}

export const PATTERN_INVALID_MESSAGE = "Pola tidak valid. Contoh: port[1-48].";
export const PATTERN_TOO_MANY_MESSAGE = `Satu pola paling banyak ${MAX_PORTS_PER_PATTERN} port.`;
