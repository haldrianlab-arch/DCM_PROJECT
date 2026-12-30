/**
 * Aturan work order (tech.md §5.3; US-WO-02 s.d. US-WO-05; BR-09, BR-10, BR-11, BR-12, BR-16,
 * BR-17; keputusan PR 10 P5). Dipakai halaman, server action, dan seed, sehingga ketiganya
 * menolak hal yang sama.
 *
 * Murni: tanpa database, Next.js, atau React. Tanggal selalu `YYYY-MM-DD` WIB dengan `today`
 * sebagai parameter (BR-13, T9).
 */
import { addDays, addInterval, type IsoDate } from "./dates";
import {
  OPEN_WO_STATUSES,
  type DeviceStatus,
  type FunctionCategory,
  type IntervalUnit,
  type WoStatus,
} from "./enums";
import { canAssignTechnician, type TechnicianCandidate } from "./plan-rules";
import type { Role } from "./roles";

/**
 * Tabel transisi status (US-WO-04 AC1): Terjadwal → Dikerjakan → Selesai; Terjadwal atau
 * Dikerjakan → Dibatalkan. Selesai dan Dibatalkan adalah akhir; selain ini ditolak.
 */
export const WO_TRANSITIONS: Record<WoStatus, readonly WoStatus[]> = {
  scheduled: ["in_progress", "cancelled"],
  in_progress: ["done", "cancelled"],
  done: [],
  cancelled: [],
};

export function canTransition(from: WoStatus, to: WoStatus): boolean {
  return WO_TRANSITIONS[from].includes(to);
}

/** WO terbuka = Terjadwal atau Dikerjakan (BR-08, BR-10). */
export function isOpenWo(status: WoStatus): boolean {
  return (OPEN_WO_STATUSES as readonly WoStatus[]).includes(status);
}

/**
 * BR-10 (US-WO-05 AC1): terlambat bila tenggat sebelum hari ini dan WO masih terbuka. Hari
 * tenggat itu sendiri belum terlambat. Dihitung saat ditampilkan, tidak disimpan.
 */
export function isOverdue(wo: { due: IsoDate; status: WoStatus }, today: IsoDate): boolean {
  return isOpenWo(wo.status) && wo.due < today;
}

/**
 * Hak mengerjakan WO (tech.md §5.3, PRD §5, US-WO-04 AC6): Admin mengerjakan WO mana pun
 * (misalnya saat teknisi berhalangan); Teknisi hanya WO yang ditugaskan kepadanya; Viewer tidak.
 */
export function canWorkOn(
  user: { id: string; role: Role },
  wo: { technicianId: string | null },
): boolean {
  if (user.role === "admin") return true;
  return user.role === "technician" && wo.technicianId !== null && wo.technicianId === user.id;
}

/** BR-16 (US-WO-02 AC3): WO hanya untuk device Aktif atau Maintenance (tersimpan `active`). */
export function canCreateWo(status: DeviceStatus): boolean {
  return status === "active";
}

/** Tugaskan/ganti teknisi dan batalkan hanya untuk WO terbuka (US-WO-03 AC3, US-WO-04 AC1). */
export function canAssign(status: WoStatus): boolean {
  return isOpenWo(status);
}

export function canCancel(status: WoStatus): boolean {
  return canTransition(status, "cancelled");
}

/** Centang checklist hanya selama Dikerjakan (KOM-37; keputusan PR 10, P5 nomor 5). */
export function canToggleItem(status: WoStatus): boolean {
  return status === "in_progress";
}

export type StartProblem =
  "not_scheduled" | "no_technician" | "technician_ineligible" | "device_inactive";

/**
 * Mulai pekerjaan (US-WO-04 AC2): hanya WO Terjadwal yang sudah punya teknisi. Teknisi yang
 * sudah nonaktif atau keahliannya tidak cocok lagi harus diganti dulu (BR-12; P5 nomor 4), dan
 * device harus masih Aktif (BR-16; pengaman, karena WO Terjadwal device Stok/Pensiun sudah
 * dibatalkan saat status device berubah). Hasil: masalah pertama, atau `null` bila boleh.
 */
export function startProblem(input: {
  status: WoStatus;
  technician: TechnicianCandidate | null;
  device: { status: DeviceStatus; category: FunctionCategory };
}): StartProblem | null {
  if (input.status !== "scheduled") return "not_scheduled";
  if (!input.technician) return "no_technician";
  if (!canAssignTechnician(input.technician, input.device.category)) {
    return "technician_ineligible";
  }
  if (!canCreateWo(input.device.status)) return "device_inactive";
  return null;
}

export type CompleteShortfall = { unchecked: number; noteMissing: boolean };

/**
 * Kekurangan sebelum Selesaikan (US-WO-04 AC3, AC4; KOM-37): jumlah item yang belum dicentang
 * dan catatan hasil kosong. WO tanpa checklist cukup dengan catatan. `null` bila boleh selesai.
 */
export function completeShortfall(
  items: readonly { done: boolean }[],
  resultNote: string,
): CompleteShortfall | null {
  const unchecked = items.filter((item) => !item.done).length;
  const noteMissing = resultNote.trim().length === 0;
  return unchecked > 0 || noteMissing ? { unchecked, noteMissing } : null;
}

/**
 * BR-09 (US-WO-04 AC7): tenggat berikutnya maintenance plan setelah WO preventif ditutup
 * (Selesai atau Dibatalkan) = tenggat WO + interval, bukan tanggal penyelesaian.
 */
export function nextDueAfterClose(
  woDue: IsoDate,
  plan: { intervalValue: number; intervalUnit: IntervalUnit },
): IsoDate {
  return addInterval(woDue, plan.intervalValue, plan.intervalUnit);
}

/** Tenggat WO korektif tidak boleh sebelum hari ini; hari ini boleh (P5 nomor 1, BR-10). */
export function isWoDueAllowed(due: IsoDate, today: IsoDate): boolean {
  return due >= today;
}

export type TaskGroup = "overdue" | "today" | "week" | "later";

export const TASK_GROUPS: readonly TaskGroup[] = ["overdue", "today", "week", "later"];

/**
 * Kelompok HAL-03 Tugas saya (design.md §9; US-WO-05 AC3): Terlambat (BR-10), Hari ini,
 * 7 hari ke depan (besok sampai hari ke-7), Nanti.
 */
export function taskGroup(due: IsoDate, today: IsoDate): TaskGroup {
  if (due < today) return "overdue";
  if (due === today) return "today";
  if (due <= addDays(today, 7)) return "week";
  return "later";
}
