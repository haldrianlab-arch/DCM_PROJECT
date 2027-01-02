import { describe, expect, it } from "vitest";

import {
  LABELS_PER_SHEET,
  labelButtonText,
  labelSelectionOf,
  labelSheets,
  labelSummary,
  MAX_LABELS,
  SHEET_MM,
} from "@/domain/label-sheet";

/** HAL-28 Cetak label (US-QR-03 AC1, rencana PR 16). */
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

describe("US-QR-03 AC1: lembar A4 berisi grid label", () => {
  it("24 label per lembar; lebih dari 24 menambah lembar", () => {
    expect(LABELS_PER_SHEET).toBe(24);
    expect(labelSheets(Array.from({ length: 24 }, (_, i) => i))).toHaveLength(1);
    const sheets = labelSheets(Array.from({ length: 30 }, (_, i) => i));
    expect(sheets.map((s) => s.length)).toEqual([24, 6]);
    expect(labelSummary(30)).toBe("30 label, 2 lembar A4");
    expect(labelSummary(12)).toBe("12 label, 1 lembar A4");
  });

  it("ukuran grid pas di kertas A4 (210 × 297 mm)", () => {
    const width = 2 * SHEET_MM.marginLeft + 3 * SHEET_MM.labelWidth + 2 * SHEET_MM.columnGap;
    const height = 2 * SHEET_MM.marginTop + 8 * SHEET_MM.labelHeight;
    expect(width).toBeLessThanOrEqual(SHEET_MM.width);
    expect(SHEET_MM.width - width).toBeLessThan(0.5);
    expect(height).toBeCloseTo(SHEET_MM.height, 5);
  });

  it("teks tombol menyebut jumlah yang dipilih", () => {
    expect(labelButtonText(0)).toBe("Cetak label");
    expect(labelButtonText(3)).toBe("Cetak label (3)");
  });
});

describe("pilihan device dari URL", () => {
  it("device berulang tanpa duplikat; nilai bukan UUID diabaikan", () => {
    expect(labelSelectionOf({ device: [id(1), id(2), id(1), "x' or 1=1"] })).toEqual({
      deviceIds: [id(1), id(2)],
    });
    expect(labelSelectionOf({ device: id(3) })).toEqual({ deviceIds: [id(3)] });
  });

  it("rack didahulukan; tanpa pilihan sah = null; paling banyak 240 label", () => {
    expect(labelSelectionOf({ rack: id(9), device: id(1) })).toEqual({ rackId: id(9) });
    expect(labelSelectionOf({})).toBeNull();
    expect(labelSelectionOf({ device: "bukan-id", rack: "juga-bukan" })).toBeNull();
    const many = Array.from({ length: MAX_LABELS + 10 }, (_, i) => id(i + 1));
    const selection = labelSelectionOf({ device: many });
    expect(selection && "deviceIds" in selection ? selection.deviceIds : []).toHaveLength(240);
  });
});
