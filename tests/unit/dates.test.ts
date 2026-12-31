import { describe, expect, it } from "vitest";

import {
  addDays,
  addInterval,
  daysBetween,
  isIsoDate,
  resumeDue,
  todayWIB,
  warrantyState,
  wibDayRange,
} from "@/domain/dates";

describe("tanggal WIB (T9, BR-13)", () => {
  it("BR-13: hari ini dihitung di WIB, bukan UTC (23.30 UTC tanggal 3 = tanggal 4 WIB)", () => {
    expect(todayWIB(new Date("2026-10-03T23:30:00Z"))).toBe("2026-10-04");
    expect(todayWIB(new Date("2026-10-03T16:59:59Z"))).toBe("2026-10-03");
    expect(todayWIB(new Date("2026-10-03T17:00:00Z"))).toBe("2026-10-04");
  });

  it("BR-13: pergantian tahun di WIB", () => {
    expect(todayWIB(new Date("2026-12-31T17:00:00Z"))).toBe("2027-01-01");
  });

  it("isIsoDate menerima YYYY-MM-DD yang ada dan menolak tanggal yang tidak ada", () => {
    expect(isIsoDate("2026-10-05")).toBe(true);
    expect(isIsoDate("2028-02-29")).toBe(true);
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("2027-02-29")).toBe(false);
    expect(isIsoDate("5 Okt 2026")).toBe(false);
    expect(isIsoDate("2026-1-5")).toBe(false);
  });

  it("addDays melewati akhir bulan dan tahun; boleh negatif", () => {
    expect(addDays("2026-10-30", 3)).toBe("2026-11-02");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-10-09", -7)).toBe("2026-10-02");
  });

  it("BR-09: interval hari, minggu, dan bulan", () => {
    expect(addInterval("2026-10-06", 10, "day")).toBe("2026-10-16");
    expect(addInterval("2026-10-06", 2, "week")).toBe("2026-10-20");
    expect(addInterval("2026-10-06", 3, "month")).toBe("2027-01-06");
  });

  it("BR-09: 31 Jan + 1 bulan = 28 Feb, atau 29 Feb pada tahun kabisat", () => {
    expect(addInterval("2027-01-31", 1, "month")).toBe("2027-02-28");
    expect(addInterval("2028-01-31", 1, "month")).toBe("2028-02-29");
  });
});

describe("US-DEV-04 penanda garansi (warrantyState)", () => {
  const today = "2026-10-09";

  it("AC2: akhir garansi kosong → tanpa penanda", () => {
    expect(warrantyState(null, today)).toBeNull();
  });

  it("AC2: sudah lewat (sebelum hari ini) → Garansi habis", () => {
    expect(warrantyState("2026-10-02", today)).toBe("expired");
    expect(warrantyState("2026-10-08", today)).toBe("expired");
  });

  it("AC2: hari ini sampai 30 hari lagi → Garansi segera habis", () => {
    expect(warrantyState("2026-10-09", today)).toBe("soon");
    expect(warrantyState("2026-11-08", today)).toBe("soon");
  });

  it("AC2: 31 hari lagi atau lebih → tanpa penanda (ok)", () => {
    expect(warrantyState("2026-11-09", today)).toBe("ok");
    expect(warrantyState("2028-03-12", today)).toBe("ok");
  });
});

describe("rentang tanggal WIB untuk filter audit log (US-AUD-01 AC2, T9)", () => {
  it("Dari = 00.00 WIB tanggal itu; Sampai = 00.00 WIB hari berikutnya (eksklusif)", () => {
    const { start, end } = wibDayRange("2026-12-01", "2026-12-09");
    expect(start?.toISOString()).toBe("2026-11-30T17:00:00.000Z");
    expect(end?.toISOString()).toBe("2026-12-09T17:00:00.000Z");
  });

  it("catatan 23.59 WIB tanggal akhir ikut, 00.00 WIB hari berikutnya tidak", () => {
    const { start, end } = wibDayRange("2026-12-09", "2026-12-09");
    const inside = new Date("2026-12-09T23:59:00+07:00");
    const next = new Date("2026-12-10T00:00:00+07:00");
    expect(inside >= start! && inside < end!).toBe(true);
    expect(next < end!).toBe(false);
  });

  it("Sampai di akhir tahun melewati pergantian tahun; kosong = tanpa batas", () => {
    expect(wibDayRange(null, "2026-12-31").end?.toISOString()).toBe("2026-12-31T17:00:00.000Z");
    expect(wibDayRange(null, null)).toEqual({ start: null, end: null });
  });
});

describe("tenggat saat maintenance plan diaktifkan kembali (keputusan PR 9, P4)", () => {
  it("tenggat yang belum lewat atau tepat hari ini tidak dimajukan", () => {
    expect(resumeDue("2026-12-21", 3, "month", "2026-12-21")).toBe("2026-12-21");
    expect(resumeDue("2027-01-10", 3, "month", "2026-12-21")).toBe("2027-01-10");
  });

  it("lewat satu hari dimajukan satu interval (hari, minggu, bulan)", () => {
    expect(resumeDue("2026-12-20", 10, "day", "2026-12-21")).toBe("2026-12-30");
    expect(resumeDue("2026-12-20", 2, "week", "2026-12-21")).toBe("2027-01-03");
    expect(resumeDue("2026-12-20", 1, "month", "2026-12-21")).toBe("2027-01-20");
  });

  it("dimajukan berkali-kali sampai tidak sebelum hari ini; boleh jatuh tepat hari ini", () => {
    expect(resumeDue("2026-03-01", 3, "month", "2026-12-16")).toBe("2027-03-01");
    expect(resumeDue("2026-03-01", 3, "month", "2026-12-01")).toBe("2026-12-01");
  });

  it("kelipatan dari tenggat lama: tanggal 31 tidak bergeser, termasuk tahun kabisat", () => {
    expect(resumeDue("2027-01-31", 1, "month", "2027-03-15")).toBe("2027-03-31");
    expect(resumeDue("2028-01-31", 1, "month", "2028-02-10")).toBe("2028-02-29");
  });

  it("lewat bertahun-tahun dengan interval harian tetap selesai", () => {
    expect(resumeDue("2020-01-01", 1, "day", "2026-12-21")).toBe("2026-12-21");
  });
});

describe("daysBetween (pengingat notifikasi, PR 11)", () => {
  it("selisih hari kalender, melewati akhir bulan dan tahun, boleh negatif", () => {
    expect(daysBetween("2026-10-08", "2026-10-11")).toBe(3);
    expect(daysBetween("2026-10-11", "2026-10-11")).toBe(0);
    expect(daysBetween("2026-10-11", "2026-10-06")).toBe(-5);
    expect(daysBetween("2026-12-30", "2027-01-02")).toBe(3);
    expect(daysBetween("2028-02-28", "2028-03-01")).toBe(2);
  });
});
