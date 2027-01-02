import { describe, expect, it } from "vitest";

import tokens from "../../specs/design-system/tokens.json";

/**
 * Kontras WCAG 2.1 pasangan teks dan latar di kedua tema (US-AUTH-05, rencana PR 17; NFR
 * aksesibilitas). Teks 4,5:1 (AA), ikon, titik status, dan garis device function 3:1. Nilai
 * diambil langsung dari tokens.json sehingga perubahan warna di tema mana pun ikut diperiksa.
 */
type ColorToken = { name: string; value: string; dark?: string };
const colors = tokens.color.tokens as ColorToken[];

function hexOf(name: string, theme: "light" | "dark"): string {
  const token = colors.find((t) => t.name === name);
  if (!token) throw new Error(`token ${name} tidak ada`);
  const value = theme === "dark" ? (token.dark ?? token.value) : token.value;
  if (!/^#[0-9a-f]{6}$/i.test(value)) throw new Error(`${name} bukan warna hex: ${value}`);
  return value;
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const TEXT = 4.5;
const GRAPHIC = 3;

const pairs: Array<[string, string, number]> = [
  ["ink", "surface", TEXT],
  ["ink", "canvas", TEXT],
  ["ink", "muted", TEXT],
  ["ink-muted", "surface", TEXT],
  ["ink-muted", "canvas", TEXT],
  ["ink-muted", "muted", TEXT],
  ["air", "surface", TEXT],
  ["air", "canvas", TEXT],
  ["air", "air-soft", TEXT],
  ["ink", "air-soft", TEXT],
  ["ink-muted", "air-soft", TEXT],
  ["on-fill", "air", TEXT],
  ["on-fill", "ink", TEXT],
  ["on-fill", "status-red", TEXT],
  ...["green", "amber", "indigo", "gray", "gray-dark", "red"].flatMap(
    (s): Array<[string, string, number]> => [
      [`status-${s}-text`, `status-${s}-soft`, TEXT],
      [`status-${s}-text`, "surface", TEXT],
      [`status-${s}`, "surface", GRAPHIC],
    ],
  ),
  ...["server", "network", "storage", "patch", "power", "other"].flatMap(
    (f): Array<[string, string, number]> => [
      ["ink", `fn-${f}-fill`, TEXT],
      [`fn-${f}-edge`, `fn-${f}-fill`, GRAPHIC],
    ],
  ),
];

describe.each(["light", "dark"] as const)("kontras tema %s", (theme) => {
  it.each(pairs)("%s di atas %s minimal %s:1", (fg, bg, min) => {
    expect(contrast(hexOf(fg, theme), hexOf(bg, theme))).toBeGreaterThanOrEqual(min);
  });
});

describe("token tema gelap", () => {
  it("tokens.json punya tema Terang dan Gelap", () => {
    expect(tokens.color.themes.map((t) => t.id)).toEqual(["light", "dark"]);
  });

  it("warna cable dan kertas sama di kedua tema karena mewakili benda fisik", () => {
    for (const t of colors.filter((c) => c.name.startsWith("cable-") || c.name === "paper")) {
      expect(t.dark, t.name).toBeUndefined();
    }
  });
});
