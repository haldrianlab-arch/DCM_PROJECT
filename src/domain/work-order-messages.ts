/**
 * Kalimat work order (design.md HAL-03, HAL-13 s.d. HAL-15, KOM-37, KOM-44, MOD-07, MOD-08;
 * keputusan PR 10 P6). Satu sumber untuk halaman, server action, dan tes.
 *
 * Murni: tanpa database, Next.js, atau React.
 */
import { formatDate, formatDateTime } from "@/lib/format";
import { DEVICE_STATUS_LABEL, FUNCTION_CATEGORY_LABEL, WO_STATUS_LABEL } from "@/lib/labels";
import { joinList } from "./device-messages";
import type { DeviceStatus, FunctionCategory, WoStatus } from "./enums";
import type { CompleteShortfall, StartProblem, TaskGroup } from "./work-order-rules";

export const WO_NOT_FOUND_MESSAGE = "Work order tidak ditemukan. Muat ulang halaman.";
export const WO_DEVICE_NOT_FOUND_MESSAGE = "Device tidak ditemukan. Muat ulang halaman.";
export const WO_ITEM_NOT_FOUND_MESSAGE = "Item checklist tidak ditemukan. Muat ulang halaman.";

/** BR-16 (US-WO-02 AC3), ditolak server. */
export const WO_DEVICE_INACTIVE_MESSAGE =
  "Device berstatus Stok atau Pensiun tidak dapat diberi work order.";

/** Keputusan PR 10, P5 nomor 1 (sama dengan maintenance plan, keputusan PR 9 P3). */
export const WO_DUE_PAST_MESSAGE = "Tenggat tidak boleh sebelum hari ini.";

/** US-WO-04 AC6: Teknisi membuka WO milik teknisi lain (lewat permintaan langsung ke server). */
export const WO_NOT_YOURS_MESSAGE = "Work order ini ditugaskan ke teknisi lain.";

/** Keterangan di bawah judul HAL-14 (tautan ke HAL-16 dipasang halaman). */
export const WO_PREVENTIVE_HINT = "WO preventif dibuat otomatis dari maintenance plan.";

/** Teknisi kosong di tabel dan info WO (design.md HAL-13, ditulis miring). */
export const NO_TECHNICIAN_TEXT = "Belum ada teknisi";

/** Pemberitahuan HAL-15 bila teknisi kosong. */
export const NO_TECHNICIAN_NOTICE = "WO ini belum punya teknisi dan belum dapat dimulai.";

export const OVERDUE_LABEL = "Terlambat";

/** Toast (design.md §6.4): kata kerja sama dengan tombolnya. */
export function woSavedToast(number: string): string {
  return `${number} tersimpan`;
}

export const WO_TOAST = {
  started: "Pekerjaan dimulai",
  completed: "Pekerjaan selesai",
  cancelled: "WO dibatalkan",
  assigned: "Teknisi ditugaskan",
  reassigned: "Teknisi diganti",
} as const;

// ---------------------------------------------------------------------------
// KOM-37 Checklist pengerjaan
// ---------------------------------------------------------------------------

export const CHECKLIST_LOCKED_HINT = "Checklist dapat dicentang setelah pekerjaan dimulai.";

/** Alasan tombol Mulai nonaktif atau ditolak server (US-WO-04 AC2; P5 nomor 4). */
export function startProblemMessage(
  problem: StartProblem,
  wo: {
    number: string;
    status: WoStatus;
    technicianName: string | null;
    device: { name: string; status: DeviceStatus };
  },
): string {
  switch (problem) {
    case "not_scheduled":
      return woStatusChangedMessage(wo.number, wo.status);
    case "no_technician":
      return "Tugaskan teknisi terlebih dahulu.";
    case "technician_ineligible":
      return `${wo.technicianName ?? "Teknisi ini"} tidak lagi memenuhi syarat untuk WO ini. Ganti teknisi terlebih dahulu.`;
    case "device_inactive":
      return `Device ${wo.device.name} berstatus ${DEVICE_STATUS_LABEL[wo.device.status]}. WO ini tidak dapat dimulai.`;
  }
}

/** WO sudah diubah orang lain (misalnya dua orang menekan Mulai bersamaan). */
export function woStatusChangedMessage(number: string, status: WoStatus): string {
  if (status === "in_progress") return `${number} sudah dimulai. Muat ulang halaman.`;
  return `${number} sudah berstatus ${WO_STATUS_LABEL[status]}. Muat ulang halaman.`;
}

/** Kekurangan di bawah tombol Selesaikan (wireframe 03): "2 item belum dicentang; catatan hasil kosong." */
export function completeShortfallMessage(shortfall: CompleteShortfall): string {
  const parts: string[] = [];
  if (shortfall.unchecked > 0) {
    parts.push(`${shortfall.unchecked.toLocaleString("id-ID")} item belum dicentang`);
  }
  if (shortfall.noteMissing) parts.push("catatan hasil kosong");
  const text = parts.join("; ");
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
}

export function checklistProgressText(done: number, total: number): string {
  return `${done.toLocaleString("id-ID")} dari ${total.toLocaleString("id-ID")} selesai`;
}

export function completedAtText(at: Date | string): string {
  return `Selesai ${formatDateTime(at, true)}`;
}

export function cancelledAtText(at: Date | string): string {
  return `Dibatalkan ${formatDateTime(at, true)}`;
}

// ---------------------------------------------------------------------------
// KOM-44 Info asal WO
// ---------------------------------------------------------------------------

export const SYSTEM_CREATOR = "Sistem (jadwal otomatis)";

/** US-WO-06 AC2, AC3: "Dibuat oleh: Sistem (jadwal otomatis), 8 Okt 2026, 07.00 WIB". */
export function createdByText(creatorName: string | null, at: Date | string): string {
  return `Dibuat oleh: ${creatorName ?? SYSTEM_CREATOR}, ${formatDateTime(at, true)}`;
}

// ---------------------------------------------------------------------------
// MOD-07 Batalkan work order
// ---------------------------------------------------------------------------

export function cancelWoTitle(number: string): string {
  return `Batalkan ${number}?`;
}

/**
 * Dampak pembatalan (design.md MOD-07, wireframe 03): untuk WO preventif tenggat berikutnya
 * dihitung ulang (BR-09); untuk WO Dikerjakan status device kembali Aktif bila tidak ada WO
 * Dikerjakan lain (BR-11). Bila keduanya tidak berlaku, kalimat umum.
 */
export function cancelWoDescription(impact: {
  plan: { title: string; nextDue: string } | null;
  deviceBackToActive: string | null;
}): string {
  const parts: string[] = [];
  if (impact.plan) {
    parts.push(
      `Tenggat berikutnya maintenance plan "${impact.plan.title}" dihitung ulang menjadi ${formatDate(impact.plan.nextDue)}.`,
    );
  }
  if (impact.deviceBackToActive) parts.push(`Status ${impact.deviceBackToActive} kembali Aktif.`);
  if (parts.length === 0) parts.push("WO ini tidak dapat dikerjakan lagi setelah dibatalkan.");
  return parts.join(" ");
}

// ---------------------------------------------------------------------------
// MOD-08 Tugaskan atau ganti teknisi
// ---------------------------------------------------------------------------

export function assignTechnicianTitle(number: string, hasTechnician: boolean): string {
  return hasTechnician ? `Ganti teknisi ${number}` : `Tugaskan teknisi untuk ${number}`;
}

export function noEligibleTechniciansMessage(category: FunctionCategory): string {
  return `Belum ada teknisi aktif dengan keahlian ${FUNCTION_CATEGORY_LABEL[category]} atau Keduanya. Tambahkan di halaman User.`;
}

/** Teknisi yang sama dipilih lagi (tombol Simpan nonaktif; pengaman server). */
export function alreadyAssignedMessage(name: string): string {
  return `${name} sudah ditugaskan ke WO ini.`;
}

// ---------------------------------------------------------------------------
// HAL-03 Tugas saya, HAL-10, HAL-13
// ---------------------------------------------------------------------------

export const TASK_GROUP_LABEL: Record<TaskGroup, string> = {
  overdue: "Terlambat",
  today: "Hari ini",
  week: "7 hari ke depan",
  later: "Nanti",
};

export const MY_TASKS_EMPTY = "Tidak ada tugas. Tugas baru akan muncul di sini dan di notifikasi.";
export const NO_OPEN_WO = "Tidak ada WO terbuka.";
export const NO_ACTIVE_TASK = "Tidak ada tugas aktif";
export const NO_WO_HISTORY = "Belum ada riwayat work order.";
export const WO_LIST_EMPTY = "Belum ada work order.";
export const WO_LIST_NO_MATCH = "Tidak ada work order yang cocok.";

/** "WO-0010 dan WO-0012". */
export function woNumberList(numbers: readonly string[]): string {
  return joinList(numbers);
}
