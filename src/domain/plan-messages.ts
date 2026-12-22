/**
 * Kalimat pesan maintenance plan (design.md HAL-16 s.d. HAL-18, HAL-10 tab Maintenance,
 * MOD-06; keputusan PR 9 P5). Satu sumber untuk form, server action, dan tes.
 *
 * Murni: tanpa database, Next.js, atau React.
 */
import { formatDate } from "@/lib/format";
import { DEVICE_STATUS_LABEL, FUNCTION_CATEGORY_LABEL } from "@/lib/labels";
import type { DeviceStatus, FunctionCategory } from "./enums";

export const PLAN_NOT_FOUND_MESSAGE = "Maintenance plan tidak ditemukan. Muat ulang halaman.";
export const PLAN_DEVICE_NOT_FOUND_MESSAGE = "Device tidak ditemukan. Muat ulang halaman.";

/** BR-16 (US-MP-01 AC2), ditolak server. */
export const PLAN_DEVICE_INACTIVE_MESSAGE =
  "Device berstatus Stok atau Pensiun tidak dapat diberi maintenance plan.";

/** Keputusan PR 9, P3. */
export const PLAN_DUE_PAST_MESSAGE = "Tenggat tidak boleh sebelum hari ini.";

/** Keputusan PR 9, P2: tenggat terkunci selama ada WO terbuka (BR-09). */
export function planDueLockedMessage(woNumber: string): string {
  return `Tenggat berikutnya dihitung ulang saat ${woNumber} selesai atau dibatalkan.`;
}

/** Keterangan kolom device pada mode ubah (keputusan PR 9, P2). */
export const PLAN_DEVICE_FIXED_HINT =
  "Device tidak dapat diganti. Buat maintenance plan baru untuk device lain.";

/** Teks bantuan di bawah tenggat (design.md HAL-17, BR-18). */
export const PLAN_DUE_HINT =
  "WO preventif dibuat otomatis 7 hari sebelum tenggat. Teknisi diingatkan 3 hari sebelum tenggat.";

/** BR-12 (US-MP-01 AC5), ditolak server. */
export function technicianNotEligibleMessage(name: string): string {
  return `${name} tidak dapat ditugaskan ke device ini (keahlian tidak cocok atau nonaktif). Pilih teknisi lain atau kosongkan.`;
}

/** Penanda teknisi bawaan tersimpan yang tidak lagi memenuhi BR-12 (mode ubah). */
export const NOT_ELIGIBLE_SUFFIX = "(tidak memenuhi syarat)";

/** Keterangan pilihan tersembunyi (design.md §6.2). */
export function hiddenDevicesHint(count: number): string {
  return `${count} device disembunyikan: berstatus Stok atau Pensiun.`;
}

export function technicianCategoryHint(category: FunctionCategory): string {
  const label = FUNCTION_CATEGORY_LABEL[category];
  return `Device kategori ${label}: menampilkan teknisi ${label} dan Keduanya.`;
}

export function hiddenTechniciansHint(count: number): string {
  return `${count} teknisi disembunyikan: keahlian tidak cocok.`;
}

export const SELECT_DEVICE_FIRST_HINT = "Pilih device terlebih dahulu.";

// ---------------------------------------------------------------------------
// MOD-06 (design.md §10)
// ---------------------------------------------------------------------------

export function deactivatePlanTitle(title: string): string {
  return `Nonaktifkan ${title}?`;
}

/** WO terbuka tetap ada (US-MP-01 AC3); bagian WO tidak disebut bila tidak ada. */
export function deactivatePlanDescription(openWos: readonly string[]): string {
  const base = "Tidak ada WO baru yang dibuat.";
  if (openWos.length === 0) return base;
  return `${base} ${openWos.length} WO terbuka (${openWos.join(", ")}) tetap ada.`;
}

export function activatePlanTitle(title: string): string {
  return `Aktifkan ${title}?`;
}

/**
 * Tenggat berikutnya setelah diaktifkan. Bila tenggat lama sudah lewat, kalimatnya menyebut
 * tanggal lama dan baru (keputusan PR 9, P4).
 */
export function activatePlanDescription(current: string, next: string): string {
  if (current === next) {
    return `WO preventif dibuat otomatis 7 hari sebelum tenggat berikutnya (${formatDate(next)}).`;
  }
  return `Tenggat berikutnya dimajukan dari ${formatDate(current)} menjadi ${formatDate(next)}. WO preventif dibuat otomatis 7 hari sebelumnya.`;
}

export function activateBlockedTitle(title: string): string {
  return `${title} tidak dapat diaktifkan`;
}

/** BR-16: plan untuk device Stok/Pensiun tidak dapat diaktifkan. */
export function activateBlockedMessage(deviceName: string, status: DeviceStatus): string {
  return `Device ${deviceName} berstatus ${DEVICE_STATUS_LABEL[status]}. Ubah status device menjadi Aktif terlebih dahulu.`;
}

export function deletePlanTitle(title: string): string {
  return `Hapus ${title}?`;
}

export function deletePlanDescription(itemCount: number): string {
  return `Maintenance plan dan ${itemCount} item checklist-nya dihapus permanen.`;
}

/** BR-14 (US-MP-01 AC4): varian informasi, dengan saran menonaktifkan. */
export function planHasWorkOrdersMessage(count: number): string {
  return `Maintenance plan ini punya ${count} work order. Nonaktifkan maintenance plan ini agar tidak membuat WO baru.`;
}

export const PLAN_TOAST = {
  saved: "Maintenance plan tersimpan",
  deactivated: "Maintenance plan dinonaktifkan",
  activated: "Maintenance plan diaktifkan",
  deleted: "Maintenance plan dihapus",
} as const;

/** Judul MOD-06 varian informasi bila data menu baris HAL-16 gagal dibaca (plan terhapus). */
export const PLAN_LOAD_FAILED_TITLE = "Data tidak dapat dimuat";
