import { describe, expect, it } from "vitest";

import {
  clampPage,
  likePattern,
  listHref,
  listParams,
  pageSummary,
  PAGE_SIZE,
} from "@/lib/list-params";

describe("parameter halaman daftar (TPL-01, design.md §6.1)", () => {
  it("cari di-trim; halaman bukan bilangan bulat positif → 1", () => {
    expect(listParams({ q: "  dell ", page: "2" })).toEqual({ q: "dell", page: 2 });
    expect(listParams({ page: "0" }).page).toBe(1);
    expect(listParams({ page: "abc" }).page).toBe(1);
    expect(listParams({ page: "1.5" }).page).toBe(1);
    expect(listParams({ q: ["a", "b"] }).q).toBe("a");
  });

  it(`${PAGE_SIZE} baris per halaman; halaman di luar jumlah → halaman terakhir`, () => {
    expect(PAGE_SIZE).toBe(25);
    expect(clampPage(9, 30)).toBe(2);
    expect(clampPage(1, 0)).toBe(1);
  });

  it('keterangan "Menampilkan 1-25 dari 87 model"', () => {
    expect(pageSummary(1, 87, "model")).toBe("Menampilkan 1-25 dari 87 model");
    expect(pageSummary(4, 87, "model")).toBe("Menampilkan 76-87 dari 87 model");
    expect(pageSummary(1, 1200, "device")).toBe("Menampilkan 1-25 dari 1.200 device");
    expect(pageSummary(1, 0, "model")).toBe("0 model");
  });

  it("URL daftar hanya memuat parameter yang terisi; halaman 1 tidak ditulis", () => {
    expect(listHref("/models", { q: "dell", page: 2, manufacturer: undefined })).toBe(
      "/models?q=dell&page=2",
    );
    expect(listHref("/models", { q: "", page: 1 })).toBe("/models");
  });

  it("% dan _ dari user dibaca sebagai huruf biasa saat mencari", () => {
    expect(likePattern("a%b_c")).toBe(String.raw`%a\%b\_c%`);
  });
});
