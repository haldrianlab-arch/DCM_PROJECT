import { describe, expect, it } from "vitest";

import {
  normalizeQuery,
  QUICK_SEARCH_LIMIT,
  SEARCH_MAX_LENGTH,
  SEARCH_PAGE_LIMIT,
  searchSummary,
  searchWords,
} from "@/domain/search";

/** Pencarian device (US-SRCH-01; keputusan PR 8 P3). */
describe("kata kunci pencarian", () => {
  it("dipangkas dan spasi ganda menjadi satu", () => {
    expect(normalizeQuery("  srv   db  ")).toBe("srv db");
  });

  it("bukan teks atau kosong → kosong, tanpa kata", () => {
    expect(normalizeQuery(undefined)).toBe("");
    expect(normalizeQuery(42)).toBe("");
    expect(searchWords("   ")).toEqual([]);
  });

  it("paling panjang 100 karakter", () => {
    expect(normalizeQuery("a".repeat(150))).toHaveLength(SEARCH_MAX_LENGTH);
  });

  it("setiap kata dicari terpisah", () => {
    expect(searchWords("srv  01")).toEqual(["srv", "01"]);
  });

  it("batas hasil: 8 di header (KOM-31), 50 di HAL-04", () => {
    expect(QUICK_SEARCH_LIMIT).toBe(8);
    expect(SEARCH_PAGE_LIMIT).toBe(50);
  });

  it("ringkasan HAL-04: jumlah saja, atau ajakan memperjelas kata kunci bila terpotong", () => {
    expect(searchSummary(2, 2)).toBe("2 device");
    expect(searchSummary(50, 63)).toBe("Menampilkan 50 dari 63 device. Perjelas kata kunci.");
    expect(searchSummary(50, 1200)).toBe("Menampilkan 50 dari 1.200 device. Perjelas kata kunci.");
  });
});
