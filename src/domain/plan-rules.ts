/**
 * Aturan maintenance plan (US-MP-01; BR-12, BR-14, BR-16; keputusan PR 9 P2-P4). Dipakai form
 * HAL-17, server action, dan seed, sehingga ketiganya menolak hal yang sama.
 *
 * Murni: tanpa database, Next.js, atau React. Tanggal selalu `YYYY-MM-DD` WIB dengan `today`
 * sebagai parameter (BR-13, T9).
 */
import { resumeDue, type IsoDate } from "./dates";
import type { DeviceStatus, FunctionCategory, IntervalUnit } from "./enums";
import { PLAN_DUE_PAST_MESSAGE, planDueLockedMessage } from "./plan-messages";
import type { Role, Skill } from "./roles";

export type TechnicianCandidate = {
  role: Role;
  skill: Skill | null;
  /** `false` bila user dinonaktifkan (kolom `banned`). */
  active: boolean;
};

/**
 * BR-12 (US-MP-01 AC5): teknisi yang dapat ditugaskan adalah user berperan Teknisi, aktif, dan
 * keahliannya sama dengan kategori device function device itu, atau Keduanya. Dipakai juga
 * PR 10-11 untuk penugasan WO.
 */
export function canAssignTechnician(
  technician: TechnicianCandidate,
  category: FunctionCategory,
): boolean {
  if (technician.role !== "technician" || !technician.active) return false;
  return technician.skill === "both" || technician.skill === category;
}

/**
 * Pilihan teknisi bawaan di HAL-17 untuk kategori device: teknisi yang memenuhi BR-12, dan
 * jumlah teknisi aktif yang disembunyikan karena keahliannya tidak cocok (§6.2). Teknisi
 * nonaktif tidak dihitung, karena memang tidak dapat ditugaskan ke device mana pun.
 */
export function technicianChoices<T extends TechnicianCandidate>(
  technicians: readonly T[],
  category: FunctionCategory,
): { eligible: T[]; hiddenBySkill: number } {
  const eligible = technicians.filter((tech) => canAssignTechnician(tech, category));
  const hiddenBySkill = technicians.filter(
    (tech) => tech.role === "technician" && tech.active && !canAssignTechnician(tech, category),
  ).length;
  return { eligible, hiddenBySkill };
}

/**
 * BR-16 (US-MP-01 AC2): maintenance plan hanya untuk device Aktif atau Maintenance. Status
 * Maintenance tidak disimpan (tech.md §5.3): device Maintenance tersimpan sebagai `active`.
 */
export function canHavePlan(status: DeviceStatus): boolean {
  return status === "active";
}

/**
 * Pemeriksaan kolom tenggat HAL-17. `stored` = tenggat yang tersimpan (mode ubah) atau `null`
 * (mode tambah); `openWo` = nomor WO terbuka plan ini, bila ada.
 * - Tenggat yang tidak diubah selalu lolos, walau sudah lewat (keputusan PR 9, P3).
 * - Selama ada WO terbuka, tenggat tidak dapat diubah karena BR-09 menghitungnya ulang saat WO
 *   itu ditutup (P2).
 * - Tenggat baru tidak boleh sebelum hari ini; hari ini sendiri boleh (P3, BR-10).
 * Hasil: pesan penolakan, atau `null` bila boleh.
 */
export function checkPlanDue(input: {
  nextDue: IsoDate;
  stored: IsoDate | null;
  openWo: string | null;
  today: IsoDate;
}): string | null {
  const { nextDue, stored, openWo, today } = input;
  if (stored !== null && nextDue === stored) return null;
  if (stored !== null && openWo) return planDueLockedMessage(openWo);
  if (nextDue < today) return PLAN_DUE_PAST_MESSAGE;
  return null;
}

/** BR-14 (US-MP-01 AC4): plan yang sudah punya WO (apa pun statusnya) tidak dihapus. */
export function canDeletePlan(workOrderCount: number): boolean {
  return workOrderCount === 0;
}

export type PlanActivation =
  { ok: true; nextDue: IsoDate; moved: boolean } | { ok: false; reason: "device_inactive" };

/**
 * Aktifkan kembali maintenance plan (US-MP-01 AC3):
 * - ditolak bila device Stok atau Pensiun, karena plan aktif menghasilkan WO dan WO hanya untuk
 *   device Aktif/Maintenance (BR-16);
 * - tenggat yang sudah lewat dimajukan per interval sampai tidak lagi sebelum hari ini, agar
 *   cron tidak langsung membuat WO yang sudah terlambat (keputusan PR 9, P4).
 */
export function planActivation(
  plan: {
    deviceStatus: DeviceStatus;
    nextDue: IsoDate;
    intervalValue: number;
    intervalUnit: IntervalUnit;
  },
  today: IsoDate,
): PlanActivation {
  if (!canHavePlan(plan.deviceStatus)) return { ok: false, reason: "device_inactive" };
  const nextDue = resumeDue(plan.nextDue, plan.intervalValue, plan.intervalUnit, today);
  return { ok: true, nextDue, moved: nextDue !== plan.nextDue };
}
