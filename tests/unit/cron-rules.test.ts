import { describe, expect, it } from "vitest";

import {
  emptySummary,
  needsOverdueNotice,
  needsPreventiveWo,
  needsReminder,
  needsUnassignedNotice,
  notificationTotal,
  preventiveCutoff,
  PREVENTIVE_LEAD_DAYS,
  REMINDER_DAYS,
  reminderCutoff,
} from "@/domain/cron-rules";
import { addDays, todayWIB } from "@/domain/dates";
import type { WoStatus, WoType } from "@/domain/enums";

/**
 * Aturan jadwal otomatis harian (US-WO-01, US-NOTIF-01 AC2, US-NOTIF-02; BR-08, BR-10, BR-18;
 * keputusan PR 11 P3, P4). Area rawan PRD §11 R2: batas hari dan zona waktu WIB.
 */

const TODAY = "2026-10-09";
const plan = (dueInDays: number, active = true) => ({
  active,
  nextDue: addDays(TODAY, dueInDays),
});
const wo = (
  dueInDays: number,
  overrides: Partial<{ type: WoType; status: WoStatus; technicianId: string | null }> = {},
) => ({
  type: "preventive" as WoType,
  status: "scheduled" as WoStatus,
  technicianId: "rina",
  due: addDays(TODAY, dueInDays),
  ...overrides,
});

describe("BR-18: konstanta jadwal", () => {
  it("WO preventif 7 hari sebelum tenggat, pengingat 3 hari", () => {
    expect(PREVENTIVE_LEAD_DAYS).toBe(7);
    expect(REMINDER_DAYS).toBe(3);
    expect(preventiveCutoff(TODAY)).toBe("2026-10-16");
    expect(reminderCutoff(TODAY)).toBe("2026-10-12");
  });

  it("batas melewati akhir bulan dan akhir tahun", () => {
    expect(preventiveCutoff("2026-12-28")).toBe("2027-01-04");
    expect(reminderCutoff("2027-02-27")).toBe("2027-03-02");
  });
});

describe("US-WO-01: plan yang dibuatkan WO preventif", () => {
  it.each([
    [8, false, "tenggat 8 hari lagi: belum"],
    [7, true, "tepat 7 hari lagi (AC1)"],
    [3, true, "3 hari lagi"],
    [0, true, "hari ini"],
    [-1, true, "kemarin: cron sempat gagal (AC4)"],
    [-30, true, "sudah lewat lama (AC4)"],
  ])("tenggat %i hari: %s", (days, expected) => {
    expect(needsPreventiveWo(plan(days), false, TODAY)).toBe(expected);
  });

  it("AC3, BR-08: plan yang sudah punya WO terbuka dilewati", () => {
    expect(needsPreventiveWo(plan(2), true, TODAY)).toBe(false);
  });

  it("US-MP-01 AC3: plan nonaktif tidak menghasilkan WO", () => {
    expect(needsPreventiveWo(plan(2, false), false, TODAY)).toBe(false);
  });
});

describe("US-NOTIF-01 AC2: pengingat tenggat ke teknisi", () => {
  it.each([
    [4, false, "4 hari lagi: belum"],
    [3, true, "tepat 3 hari lagi"],
    [1, true, "besok"],
    [0, true, "hari ini"],
    [-2, true, "sudah lewat (P4 = A)"],
  ])("tenggat %i hari: %s", (days, expected) => {
    expect(needsReminder(wo(days), TODAY)).toBe(expected);
  });

  it("WO Dikerjakan juga diingatkan; WO Selesai dan Dibatalkan tidak", () => {
    expect(needsReminder(wo(1, { status: "in_progress" }), TODAY)).toBe(true);
    expect(needsReminder(wo(1, { status: "done" }), TODAY)).toBe(false);
    expect(needsReminder(wo(1, { status: "cancelled" }), TODAY)).toBe(false);
  });

  it("WO tanpa teknisi tidak punya penerima pengingat", () => {
    expect(needsReminder(wo(1, { technicianId: null }), TODAY)).toBe(false);
  });

  it("WO korektif juga diingatkan", () => {
    expect(needsReminder(wo(2, { type: "corrective" }), TODAY)).toBe(true);
  });
});

describe("US-NOTIF-02 AC2 (BR-10): WO terlambat", () => {
  it("hari tenggat itu sendiri belum terlambat; kemarin sudah", () => {
    expect(needsOverdueNotice(wo(0), TODAY)).toBe(false);
    expect(needsOverdueNotice(wo(-1), TODAY)).toBe(true);
  });

  it("WO tertutup tidak terlambat", () => {
    expect(needsOverdueNotice(wo(-5, { status: "done" }), TODAY)).toBe(false);
    expect(needsOverdueNotice(wo(-5, { status: "cancelled" }), TODAY)).toBe(false);
    expect(needsOverdueNotice(wo(-5, { status: "in_progress" }), TODAY)).toBe(true);
  });
});

describe("US-NOTIF-02 AC1 (P3 = A): WO belum punya teknisi", () => {
  it("WO preventif Terjadwal tanpa teknisi", () => {
    expect(needsUnassignedNotice(wo(3, { technicianId: null }))).toBe(true);
  });

  it("bukan untuk WO yang sudah punya teknisi, WO korektif, atau WO tertutup", () => {
    expect(needsUnassignedNotice(wo(3))).toBe(false);
    expect(needsUnassignedNotice(wo(3, { technicianId: null, type: "corrective" }))).toBe(false);
    expect(needsUnassignedNotice(wo(3, { technicianId: null, status: "cancelled" }))).toBe(false);
  });
});

describe("BR-13: hari ini cron dihitung di WIB", () => {
  it("Vercel memicu 00.00-00.59 UTC = 07.00-07.59 WIB tanggal yang sama", () => {
    expect(todayWIB(new Date("2026-10-09T00:00:00Z"))).toBe("2026-10-09");
    expect(todayWIB(new Date("2026-10-09T00:59:59Z"))).toBe("2026-10-09");
  });

  it("tombol ditekan 00.30 WIB (17.30 UTC kemarin) memakai tanggal WIB", () => {
    const today = todayWIB(new Date("2026-10-01T17:30:00Z"));
    expect(today).toBe("2026-10-02");
    // Plan bertenggat 9 Okt sudah masuk 7 hari di WIB, walau tanggal UTC masih 1 Okt.
    expect(needsPreventiveWo({ active: true, nextDue: "2026-10-09" }, false, today)).toBe(true);
  });

  it("pukul 23.59 WIB masih tanggal yang sama", () => {
    const today = todayWIB(new Date("2026-10-01T16:59:59Z"));
    expect(today).toBe("2026-10-01");
    expect(needsPreventiveWo({ active: true, nextDue: "2026-10-09" }, false, today)).toBe(false);
  });

  it("malam tahun baru: 31 Des 17.00 UTC = 1 Jan WIB", () => {
    const today = todayWIB(new Date("2026-12-31T17:00:00Z"));
    expect(today).toBe("2027-01-01");
    const due31 = { ...wo(0), due: "2026-12-31" };
    expect(needsOverdueNotice(due31, today)).toBe(true);
    expect(needsOverdueNotice(due31, "2026-12-31")).toBe(false);
  });
});

describe("ringkasan eksekusi (cron_runs)", () => {
  it("ringkasan kosong menyimpan pemicu dan pelaku", () => {
    expect(emptySummary("manual", "andi")).toEqual({
      trigger: "manual",
      actorId: "andi",
      workOrdersCreated: [],
      plansSkipped: 0,
      notifications: { assigned: 0, unassigned: 0, due_reminder: 0, overdue: 0 },
      errors: [],
    });
    expect(emptySummary("schedule").actorId).toBeNull();
  });

  it("jumlah semua notifikasi", () => {
    expect(notificationTotal({ assigned: 1, unassigned: 2, due_reminder: 3, overdue: 4 })).toBe(10);
  });
});
