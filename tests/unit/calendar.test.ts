import { describe, expect, it } from "vitest";

import {
  dayTitle,
  groupByDate,
  monthGrid,
  monthOf,
  monthTitle,
  planDueDates,
  planHorizon,
  shiftMonth,
  visibleItems,
  type CalendarItem,
  type CalendarPlan,
} from "@/domain/calendar";

/** HAL-19 Kalender, KOM-46 (US-CAL-01, rencana PR 16). */
const TODAY = "2027-01-02";

const plan = (over: Partial<CalendarPlan> = {}): CalendarPlan => ({
  active: true,
  nextDue: "2027-01-10",
  intervalValue: 1,
  intervalUnit: "month",
  hasOpenWo: false,
  ...over,
});

const wo = (number: string, due: string): CalendarItem => ({
  kind: "wo",
  id: number,
  number,
  title: `Judul ${number}`,
  status: "scheduled",
  due,
});

describe("bulan yang ditampilkan", () => {
  it("parameter month yang sah dipakai; kosong atau salah = bulan hari ini", () => {
    expect(monthOf("2027-03", TODAY)).toBe("2027-03");
    expect(monthOf(undefined, TODAY)).toBe("2027-01");
    expect(monthOf("2027-13", TODAY)).toBe("2027-01");
    expect(monthOf("abc", TODAY)).toBe("2027-01");
  });

  it("pindah bulan melewati pergantian tahun dan judul bahasa Indonesia", () => {
    expect(shiftMonth("2027-01", -1)).toBe("2026-12");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(monthTitle("2027-01")).toBe("Januari 2027");
    expect(dayTitle("2027-01-04")).toBe("Senin, 4 Januari 2027");
  });

  it("grid dimulai Senin dan mencakup seluruh bulan", () => {
    // 1 Januari 2027 hari Jumat, 31 Januari hari Minggu.
    const weeks = monthGrid("2027-01");
    expect(weeks[0][0]).toBe("2026-12-28");
    expect(weeks[0][4]).toBe("2027-01-01");
    expect(weeks.at(-1)?.[6]).toBe("2027-01-31");
    expect(weeks).toHaveLength(5);
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    // Februari 2027 dimulai Senin dan berakhir Minggu: tepat 4 baris.
    expect(monthGrid("2027-02")).toHaveLength(4);
  });
});

describe("US-CAL-01 AC2: tenggat maintenance plan yang belum menjadi WO", () => {
  const january = { from: "2026-12-28", to: "2027-01-31" };
  const horizon = planHorizon(TODAY);

  it("tanpa WO terbuka: tenggat berikutnya (nextDue) tampil", () => {
    expect(planDueDates(plan(), january, horizon)).toEqual(["2027-01-10"]);
  });

  it("dengan WO terbuka: nextDue sudah menjadi WO, jadi mulai dari interval berikutnya", () => {
    expect(planDueDates(plan({ hasOpenWo: true }), january, horizon)).toEqual([]);
    expect(
      planDueDates(plan({ hasOpenWo: true }), { from: "2027-02-01", to: "2027-03-07" }, horizon),
    ).toEqual(["2027-02-10"]);
  });

  it("interval mingguan berulang di rentang, tidak melewati 6 bulan ke depan", () => {
    const weekly = plan({ nextDue: "2027-01-04", intervalUnit: "week" });
    expect(planDueDates(weekly, january, horizon)).toEqual([
      "2027-01-04",
      "2027-01-11",
      "2027-01-18",
      "2027-01-25",
    ]);
    expect(horizon).toBe("2027-07-02");
    expect(planDueDates(weekly, { from: "2027-06-28", to: "2027-08-01" }, horizon)).toEqual([
      "2027-06-28",
    ]);
  });

  it("tanggal 31 tidak bergeser dan plan nonaktif tidak tampil", () => {
    const endOfMonth = plan({ nextDue: "2027-01-31", intervalValue: 2 });
    expect(planDueDates(endOfMonth, { from: "2027-01-01", to: "2027-06-30" }, horizon)).toEqual([
      "2027-01-31",
      "2027-03-31",
      "2027-05-31",
    ]);
    expect(planDueDates(plan({ active: false }), january, horizon)).toEqual([]);
  });

  it("tenggat yang sudah lewat tanpa WO (cron belum berjalan) tetap tampil di tanggalnya", () => {
    expect(planDueDates(plan({ nextDue: "2026-12-30" }), january, horizon)).toEqual([
      "2026-12-30",
      "2027-01-30",
    ]);
  });
});

describe("KOM-46: label per tanggal", () => {
  it("WO dulu urut nomor, lalu plan urut judul; lebih dari 3 menjadi +n lainnya", () => {
    const items: CalendarItem[] = [
      { kind: "plan", planId: "p1", title: "Cek UPS", deviceName: "ups-01", due: "2027-01-05" },
      wo("WO-0012", "2027-01-05"),
      wo("WO-0003", "2027-01-05"),
      {
        kind: "plan",
        planId: "p2",
        title: "Bersihkan filter",
        deviceName: "crac-01",
        due: "2027-01-05",
      },
      wo("WO-0020", "2027-01-06"),
    ];
    const byDate = groupByDate(items);
    const day = byDate.get("2027-01-05") ?? [];
    expect(day.map((i) => (i.kind === "wo" ? i.number : i.title))).toEqual([
      "WO-0003",
      "WO-0012",
      "Bersihkan filter",
      "Cek UPS",
    ]);
    expect(visibleItems(day).shown).toHaveLength(3);
    expect(visibleItems(day).more).toBe(1);
    expect(visibleItems(byDate.get("2027-01-06") ?? []).more).toBe(0);
  });
});
