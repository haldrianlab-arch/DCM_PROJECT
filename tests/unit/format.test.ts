import { describe, expect, it } from "vitest";

import {
  formatModelSpec,
  formatNumber,
  formatKilowatt,
  formatPercent,
  formatU,
  formatUnitRange,
  formatShortLocation,
  formatDate,
  formatDateTime,
  formatInterval,
  formatRelative,
  formatWatt,
  parseIdNumber,
} from "@/lib/format";
import { FUNCTION_COLOR_CLASS, functionColorKey } from "@/lib/function-colors";

describe("format angka Indonesia (design.md §6.5)", () => {
  it("titik untuk ribuan, koma untuk desimal", () => {
    expect(formatNumber(5000)).toBe("5.000");
    expect(formatNumber(1.5)).toBe("1,5");
    expect(formatNumber(0)).toBe("0");
  });

  it("satuan watt, U, dan persen", () => {
    expect(formatWatt(5250)).toBe("5.250 W");
    expect(formatU(8.5)).toBe("8,5U");
    expect(formatU(42)).toBe("42U");
    expect(formatPercent(21)).toBe("21%");
  });

  it("kilowatt ringkas satu desimal untuk peta room (KOM-34)", () => {
    expect(formatKilowatt(3400)).toBe("3,4 kW");
    expect(formatKilowatt(3450)).toBe("3,5 kW");
    expect(formatKilowatt(12500)).toBe("12,5 kW");
    expect(formatKilowatt(2000)).toBe("2 kW");
    expect(formatKilowatt(0)).toBe("0 kW");
  });

  it("nomor U tanpa nol di depan, rentang U12-U13", () => {
    expect(formatUnitRange(12, 12)).toBe("U12");
    expect(formatUnitRange(12, 13)).toBe("U12-U13");
  });

  it("tinggi dan kedalaman model (HAL-23, HAL-24)", () => {
    expect(formatModelSpec(2, true)).toBe("2U, full-depth");
    expect(formatModelSpec(1, false)).toBe("1U, half-depth");
    expect(formatModelSpec(0, false)).toBe("0U");
  });

  it.each([
    ["5250", 5250],
    ["5.250", 5250],
    ["12.500", 12500],
    ["1,5", 1.5],
    ["1.5", 1.5],
    [" 42 ", 42],
    ["", null],
    ["   ", null],
  ])("isian angka %j → %s", (text, expected) => {
    expect(parseIdNumber(text)).toBe(expected);
  });

  it.each(["abc", "4x", "1,2,3"])("isian bukan angka %j → NaN (ditolak validasi)", (text) => {
    expect(parseIdNumber(text)).toBeNaN();
  });
});

describe("warna device function (design.md §4.3)", () => {
  it.each([
    ["Server", "server"],
    ["Switch", "network"],
    ["Firewall", "network"],
    ["Storage", "storage"],
    ["Patch panel", "patch"],
    ["PDU", "power"],
    ["UPS", "power"],
    ["CRAC", "other"],
    ["Fungsi baru", "other"],
  ] as const)("%s → %s", (name, key) => {
    expect(functionColorKey(name)).toBe(key);
  });

  it("setiap warna memakai token isian dan garis kiri", () => {
    for (const classes of Object.values(FUNCTION_COLOR_CLASS)) {
      expect(classes).toMatch(/^bg-fn-\w+-fill border-l-fn-\w+-edge$/);
    }
  });
});

describe("lokasi singkat dan tanggal device (design.md §6.5)", () => {
  it("lokasi singkat: di rack, 0U, tanpa rack, dan tanpa penempatan", () => {
    const base = { rackName: "RK-A01", roomName: "Ruang Server Gedung A" };
    expect(formatShortLocation({ ...base, positionU: 39, heightU: 2 })).toBe("RK-A01 · U39-U40");
    expect(formatShortLocation({ ...base, positionU: 42, heightU: 1 })).toBe("RK-A01 · U42");
    expect(formatShortLocation({ ...base, positionU: null, heightU: 0 })).toBe("RK-A01 · 0U");
    expect(formatShortLocation({ ...base, rackName: null, positionU: null, heightU: 6 })).toBe(
      "Ruang Server Gedung A · tanpa rack",
    );
    expect(
      formatShortLocation({ rackName: null, roomName: null, positionU: null, heightU: 1 }),
    ).toBe("—");
  });

  it("tanggal: 5 Okt 2026; kosong → —", () => {
    expect(formatDate("2026-10-05")).toBe("5 Okt 2026");
    expect(formatDate("2028-03-12")).toBe("12 Mar 2028");
    expect(formatDate(null)).toBe("—");
  });
});

describe("waktu kejadian dalam WIB (design.md §6.5, audit log)", () => {
  it("timestamptz UTC ditampilkan dalam WIB: 01.12 UTC = 08.12 WIB", () => {
    expect(formatDateTime("2026-12-09T01:12:00Z")).toBe("9 Des 2026, 08.12");
    expect(formatDateTime(new Date("2026-12-09T01:12:00Z"), true)).toBe("9 Des 2026, 08.12 WIB");
  });

  it("17.30 UTC sudah berganti tanggal di WIB; jam memakai 00, bukan 24", () => {
    expect(formatDateTime("2026-12-31T17:00:00Z")).toBe("1 Jan 2027, 00.00");
    expect(formatDateTime("2026-05-04T16:59:00Z")).toBe("4 Mei 2026, 23.59");
  });
});

describe("interval maintenance plan (design.md HAL-16)", () => {
  it("setiap 3 bulan, setiap 2 minggu, setiap 14 hari", () => {
    expect(formatInterval(3, "month")).toBe("setiap 3 bulan");
    expect(formatInterval(2, "week")).toBe("setiap 2 minggu");
    expect(formatInterval(14, "day")).toBe("setiap 14 hari");
  });
});

describe("waktu relatif notifikasi (design.md §6.5)", () => {
  const now = new Date("2026-10-09T05:00:00Z");
  const ago = (ms: number) => new Date(now.getTime() - ms);
  const MIN = 60_000;

  it.each([
    [0, "baru saja"],
    [59 * 1000, "baru saja"],
    [MIN, "1 menit lalu"],
    [59 * MIN, "59 menit lalu"],
    [60 * MIN, "1 jam lalu"],
    [3 * 60 * MIN + 5 * MIN, "3 jam lalu"],
    [24 * 60 * MIN, "1 hari lalu"],
    [6 * 24 * 60 * MIN, "6 hari lalu"],
  ])("selisih %i ms: %s", (ms, expected) => {
    expect(formatRelative(ago(ms), now)).toBe(expected);
  });

  it("7 hari atau lebih menjadi tanggal WIB", () => {
    expect(formatRelative(ago(7 * 24 * 60 * MIN), now)).toBe("2 Okt 2026");
    expect(formatRelative("2026-09-30T17:30:00Z", now)).toBe("1 Okt 2026");
  });

  it("waktu sedikit di depan (jam server berbeda) dianggap baru saja", () => {
    expect(formatRelative(new Date(now.getTime() + 5000), now)).toBe("baru saja");
  });
});
