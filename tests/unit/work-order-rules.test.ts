import { describe, expect, it } from "vitest";

import { WO_STATUSES, type WoStatus } from "@/domain/enums";
import type { TechnicianCandidate } from "@/domain/plan-rules";
import {
  canAssign,
  canCancel,
  canCreateWo,
  canToggleItem,
  canTransition,
  canWorkOn,
  completeShortfall,
  isOpenWo,
  isOverdue,
  isWoDueAllowed,
  nextDueAfterClose,
  startProblem,
  taskGroup,
} from "@/domain/work-order-rules";

/** Aturan work order (US-WO-02 s.d. US-WO-05; BR-09, BR-10, BR-12, BR-16; PR 10 P5). */

const TODAY = "2026-10-09";
const RINA = "rina-id";
const JOKO = "joko-id";

const tech = (skill: TechnicianCandidate["skill"], active = true): TechnicianCandidate => ({
  role: "technician",
  skill,
  active,
});

describe("transisi status WO (US-WO-04 AC1)", () => {
  it.each([
    ["scheduled", "in_progress"],
    ["scheduled", "cancelled"],
    ["in_progress", "done"],
    ["in_progress", "cancelled"],
  ] as const)("%s → %s diizinkan", (from, to) => {
    expect(canTransition(from, to)).toBe(true);
  });

  it.each([
    ["scheduled", "done"],
    ["in_progress", "scheduled"],
    ["done", "in_progress"],
    ["done", "cancelled"],
    ["cancelled", "scheduled"],
    ["cancelled", "in_progress"],
  ] as const)("%s → %s ditolak", (from, to) => {
    expect(canTransition(from, to)).toBe(false);
  });

  it("Selesai dan Dibatalkan adalah status akhir; Terjadwal dan Dikerjakan masih terbuka", () => {
    const open = WO_STATUSES.filter(isOpenWo);
    expect(open).toEqual(["scheduled", "in_progress"]);
  });

  it("teknisi hanya dapat diganti dan WO dibatalkan selama masih terbuka (US-WO-03 AC3)", () => {
    const allowed = (rule: (status: WoStatus) => boolean) => WO_STATUSES.filter(rule);
    expect(allowed(canAssign)).toEqual(["scheduled", "in_progress"]);
    expect(allowed(canCancel)).toEqual(["scheduled", "in_progress"]);
  });

  it("P5 nomor 5: checklist hanya dapat dicentang selama Dikerjakan", () => {
    expect(WO_STATUSES.filter(canToggleItem)).toEqual(["in_progress"]);
  });
});

describe("BR-10: WO terlambat (US-WO-05 AC1)", () => {
  it.each([
    ["2026-10-08", "scheduled", true],
    ["2026-10-08", "in_progress", true],
    ["2026-10-09", "scheduled", false],
    ["2026-10-10", "scheduled", false],
    ["2026-10-01", "done", false],
    ["2026-10-01", "cancelled", false],
  ] as const)("tenggat %s, status %s → terlambat %s", (due, status, expected) => {
    expect(isOverdue({ due, status }, TODAY)).toBe(expected);
  });

  it("BR-10: hari tenggat ditentukan tanggal WIB yang diberikan, bukan jam UTC", () => {
    // 9 Okt 2026 00.30 WIB masih 8 Okt di UTC: WO bertenggat 8 Okt sudah terlambat di WIB.
    expect(isOverdue({ due: "2026-10-08", status: "scheduled" }, "2026-10-09")).toBe(true);
    expect(isOverdue({ due: "2026-10-08", status: "scheduled" }, "2026-10-08")).toBe(false);
  });
});

describe("hak mengerjakan WO (US-WO-04 AC6, PRD §5)", () => {
  const wo = { technicianId: RINA };

  it("Admin boleh mengerjakan WO mana pun, termasuk yang belum punya teknisi", () => {
    expect(canWorkOn({ id: "andi-id", role: "admin" }, wo)).toBe(true);
    expect(canWorkOn({ id: "andi-id", role: "admin" }, { technicianId: null })).toBe(true);
  });

  it("Teknisi yang ditugaskan boleh; Teknisi lain ditolak", () => {
    expect(canWorkOn({ id: RINA, role: "technician" }, wo)).toBe(true);
    expect(canWorkOn({ id: JOKO, role: "technician" }, wo)).toBe(false);
  });

  it("WO tanpa teknisi tidak dapat dikerjakan Teknisi mana pun", () => {
    expect(canWorkOn({ id: RINA, role: "technician" }, { technicianId: null })).toBe(false);
  });

  it("Viewer tidak pernah boleh mengerjakan, walau id-nya sama", () => {
    expect(canWorkOn({ id: RINA, role: "viewer" }, wo)).toBe(false);
  });
});

describe("BR-16: WO hanya untuk device Aktif atau Maintenance (US-WO-02 AC3)", () => {
  it.each([
    ["active", true],
    ["stock", false],
    ["retired", false],
  ] as const)("device tersimpan %s → %s", (status, expected) => {
    expect(canCreateWo(status)).toBe(expected);
  });
});

describe("mulai pekerjaan (US-WO-04 AC2; P5 nomor 4)", () => {
  const device = { status: "active" as const, category: "it" as const };

  it("WO Terjadwal dengan teknisi yang memenuhi syarat dan device Aktif boleh dimulai", () => {
    expect(startProblem({ status: "scheduled", technician: tech("it"), device })).toBeNull();
  });

  it("WO tanpa teknisi tidak dapat dimulai", () => {
    expect(startProblem({ status: "scheduled", technician: null, device })).toBe("no_technician");
  });

  it("BR-12: teknisi yang sudah nonaktif atau keahliannya tidak cocok lagi ditolak", () => {
    expect(startProblem({ status: "scheduled", technician: tech("it", false), device })).toBe(
      "technician_ineligible",
    );
    expect(startProblem({ status: "scheduled", technician: tech("facility"), device })).toBe(
      "technician_ineligible",
    );
  });

  it("BR-16: device yang sudah bukan Aktif ditolak", () => {
    expect(
      startProblem({
        status: "scheduled",
        technician: tech("it"),
        device: { status: "stock", category: "it" },
      }),
    ).toBe("device_inactive");
  });

  it.each(["in_progress", "done", "cancelled"] as const)(
    "WO berstatus %s tidak dapat dimulai lagi",
    (status) => {
      expect(startProblem({ status, technician: tech("it"), device })).toBe("not_scheduled");
    },
  );
});

describe("selesaikan pekerjaan (US-WO-04 AC3, AC4; KOM-37)", () => {
  const items = (...done: boolean[]) => done.map((value) => ({ done: value }));

  it("semua item tercentang dan catatan terisi → boleh selesai", () => {
    expect(completeShortfall(items(true, true), "Baterai normal.")).toBeNull();
  });

  it("menghitung item yang belum dicentang dan catatan yang kosong", () => {
    expect(completeShortfall(items(true, false, false), "")).toEqual({
      unchecked: 2,
      noteMissing: true,
    });
    expect(completeShortfall(items(true, false), "Catatan")).toEqual({
      unchecked: 1,
      noteMissing: false,
    });
  });

  it("catatan berisi spasi saja dianggap kosong", () => {
    expect(completeShortfall(items(true), "   ")).toEqual({ unchecked: 0, noteMissing: true });
  });

  it("WO korektif tanpa checklist cukup dengan catatan hasil (US-WO-02 AC2)", () => {
    expect(completeShortfall([], "Kelembapan kembali 50%.")).toBeNull();
    expect(completeShortfall([], "")).toEqual({ unchecked: 0, noteMissing: true });
  });
});

describe("BR-09: tenggat berikutnya maintenance plan dari tenggat WO (US-WO-04 AC7)", () => {
  it.each([
    ["2026-10-06", 3, "month", "2027-01-06"],
    ["2026-10-06", 2, "week", "2026-10-20"],
    ["2026-10-06", 14, "day", "2026-10-20"],
    ["2026-01-31", 1, "month", "2026-02-28"],
    ["2027-11-30", 3, "month", "2028-02-29"],
  ] as const)("tenggat WO %s + %i %s → %s", (due, value, unit, expected) => {
    expect(nextDueAfterClose(due, { intervalValue: value, intervalUnit: unit })).toBe(expected);
  });
});

describe("P5 nomor 1: tenggat WO korektif tidak sebelum hari ini", () => {
  it.each([
    ["2026-10-08", false],
    ["2026-10-09", true],
    ["2026-10-10", true],
  ] as const)("tenggat %s → %s", (due, expected) => {
    expect(isWoDueAllowed(due, TODAY)).toBe(expected);
  });
});

describe("kelompok Tugas saya (US-WO-05 AC3, design.md HAL-03)", () => {
  it.each([
    ["2026-10-06", "overdue"],
    ["2026-10-08", "overdue"],
    ["2026-10-09", "today"],
    ["2026-10-10", "week"],
    ["2026-10-16", "week"],
    ["2026-10-17", "later"],
  ] as const)("tenggat %s → %s", (due, expected) => {
    expect(taskGroup(due, TODAY)).toBe(expected);
  });

  it("batas 7 hari melewati akhir bulan dan akhir tahun", () => {
    expect(taskGroup("2027-01-03", "2026-12-27")).toBe("week");
    expect(taskGroup("2027-01-04", "2026-12-27")).toBe("later");
  });
});
