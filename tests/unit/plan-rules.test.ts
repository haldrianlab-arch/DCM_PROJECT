import { describe, expect, it } from "vitest";

import { PLAN_DUE_PAST_MESSAGE, planDueLockedMessage } from "@/domain/plan-messages";
import {
  canAssignTechnician,
  canDeletePlan,
  canHavePlan,
  checkPlanDue,
  planActivation,
  technicianChoices,
  type TechnicianCandidate,
} from "@/domain/plan-rules";

/** Aturan maintenance plan (US-MP-01; BR-12, BR-14, BR-16; keputusan PR 9 P2-P4). */

const tech = (skill: TechnicianCandidate["skill"], active = true): TechnicianCandidate => ({
  role: "technician",
  skill,
  active,
});

const TODAY = "2026-12-21";

describe("BR-12: teknisi bawaan sesuai keahlian (US-MP-01 AC5)", () => {
  it.each([
    ["it", "it", true],
    ["facility", "facility", true],
    ["both", "it", true],
    ["both", "facility", true],
    ["it", "facility", false],
    ["facility", "it", false],
  ] as const)("keahlian %s untuk device kategori %s → %s", (skill, category, expected) => {
    expect(canAssignTechnician(tech(skill), category)).toBe(expected);
  });

  it("BR-12: teknisi nonaktif tidak dapat ditugaskan walau keahliannya cocok", () => {
    expect(canAssignTechnician(tech("both", false), "it")).toBe(false);
  });

  it("BR-12: Admin dan Viewer bukan teknisi, jadi tidak dapat ditugaskan", () => {
    expect(canAssignTechnician({ role: "admin", skill: null, active: true }, "it")).toBe(false);
    expect(canAssignTechnician({ role: "viewer", skill: "it", active: true }, "it")).toBe(false);
  });

  it("pilihan teknisi: hanya yang memenuhi BR-12; teknisi aktif yang keahliannya tidak cocok dihitung, yang nonaktif tidak", () => {
    const rina = { ...tech("it"), name: "Rina" };
    const joko = { ...tech("facility"), name: "Joko" };
    const budi = { ...tech("both"), name: "Budi" };
    const dodi = { ...tech("facility", false), name: "Dodi" };
    const result = technicianChoices([rina, joko, budi, dodi], "it");
    expect(result.eligible.map((t) => t.name)).toEqual(["Rina", "Budi"]);
    expect(result.hiddenBySkill).toBe(1);
  });
});

describe("BR-16: maintenance plan hanya untuk device Aktif atau Maintenance (US-MP-01 AC2)", () => {
  it.each([
    ["active", true],
    ["stock", false],
    ["retired", false],
  ] as const)("status tersimpan %s → %s", (status, expected) => {
    expect(canHavePlan(status)).toBe(expected);
  });
});

describe("tenggat di HAL-17 (keputusan PR 9, P2 dan P3)", () => {
  it("P3: tenggat plan baru sebelum hari ini ditolak", () => {
    expect(checkPlanDue({ nextDue: "2026-12-20", stored: null, openWo: null, today: TODAY })).toBe(
      PLAN_DUE_PAST_MESSAGE,
    );
  });

  it("P3: tenggat tepat hari ini dan sesudahnya diterima (BR-10: hari ini belum terlambat)", () => {
    expect(checkPlanDue({ nextDue: TODAY, stored: null, openWo: null, today: TODAY })).toBeNull();
    expect(
      checkPlanDue({ nextDue: "2027-01-05", stored: null, openWo: null, today: TODAY }),
    ).toBeNull();
  });

  it("P3: tenggat lama yang sudah lewat tetap boleh disimpan bila tidak diubah", () => {
    expect(
      checkPlanDue({ nextDue: "2026-12-18", stored: "2026-12-18", openWo: null, today: TODAY }),
    ).toBeNull();
  });

  it("P3: tenggat yang diubah ke tanggal lewat ditolak", () => {
    expect(
      checkPlanDue({ nextDue: "2026-12-19", stored: "2026-12-18", openWo: null, today: TODAY }),
    ).toBe(PLAN_DUE_PAST_MESSAGE);
  });

  it("P2: selama ada WO terbuka tenggat tidak dapat diubah, walau ke tanggal depan", () => {
    expect(
      checkPlanDue({
        nextDue: "2027-02-01",
        stored: "2027-01-10",
        openWo: "WO-0012",
        today: TODAY,
      }),
    ).toBe(planDueLockedMessage("WO-0012"));
  });

  it("P2: tenggat yang tidak diubah tetap lolos walau ada WO terbuka", () => {
    expect(
      checkPlanDue({
        nextDue: "2027-01-10",
        stored: "2027-01-10",
        openWo: "WO-0012",
        today: TODAY,
      }),
    ).toBeNull();
  });
});

describe("BR-14: hapus maintenance plan (US-MP-01 AC4)", () => {
  it("plan tanpa WO boleh dihapus; dengan WO apa pun ditolak", () => {
    expect(canDeletePlan(0)).toBe(true);
    expect(canDeletePlan(1)).toBe(false);
    expect(canDeletePlan(3)).toBe(false);
  });
});

describe("aktifkan kembali maintenance plan (US-MP-01 AC3, BR-16, keputusan PR 9 P4)", () => {
  const plan = { intervalValue: 3, intervalUnit: "month" as const };

  it.each(["stock", "retired"] as const)("BR-16: device %s → ditolak", (deviceStatus) => {
    expect(planActivation({ ...plan, deviceStatus, nextDue: "2027-01-10" }, TODAY)).toEqual({
      ok: false,
      reason: "device_inactive",
    });
  });

  it("P4: tenggat yang belum lewat dipakai apa adanya", () => {
    expect(
      planActivation({ ...plan, deviceStatus: "active", nextDue: "2027-01-10" }, TODAY),
    ).toEqual({ ok: true, nextDue: "2027-01-10", moved: false });
  });

  it("P4: tenggat yang sudah lewat dimajukan per interval sampai tidak sebelum hari ini", () => {
    expect(
      planActivation({ ...plan, deviceStatus: "active", nextDue: "2026-03-01" }, TODAY),
    ).toEqual({ ok: true, nextDue: "2027-03-01", moved: true });
  });
});
