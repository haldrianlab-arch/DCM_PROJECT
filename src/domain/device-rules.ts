/**
 * Aturan device (US-DEV-01 s.d. US-DEV-05; BR-05, BR-14, BR-16, BR-19; tech.md §5.3):
 * penempatan per status, perubahan status beserta dampaknya, hapus vs arsip, dan estimasi
 * daya rack setelah device dipasang (US-RAK-03 AC2).
 *
 * Murni: tanpa database, Next.js, atau React.
 */
import type { DeviceStatus, RackFace } from "./enums";
import {
  powerAgainstCapacity,
  rackPowerEstimate,
  type PowerAgainstCapacity,
  type PowerDevice,
} from "./power-estimate";

export type Placement = {
  roomId: string | null;
  rackId: string | null;
  face: RackFace | null;
  positionU: number | null;
};

/** Hanya device Aktif (termasuk yang tampil Maintenance) yang punya penempatan (BR-05). */
export function hasPlacement(status: DeviceStatus): boolean {
  return status === "active";
}

/**
 * Penempatan yang disimpan (BR-05, US-DEV-02 AC6, AC8):
 * - Stok atau Pensiun: semua kosong;
 * - tanpa rack (berdiri di lantai room): hanya room;
 * - model 0U di rack: room dan rack, tanpa sisi dan posisi U;
 * - selebihnya: room, rack, sisi, dan posisi U (U terbawah, BR-01).
 */
export function normalizePlacement(
  status: DeviceStatus,
  placement: Placement,
  modelHeightU: number,
): Placement {
  if (!hasPlacement(status)) return { roomId: null, rackId: null, face: null, positionU: null };
  if (!placement.rackId) {
    return { roomId: placement.roomId, rackId: null, face: null, positionU: null };
  }
  if (modelHeightU <= 0) {
    return { roomId: placement.roomId, rackId: placement.rackId, face: null, positionU: null };
  }
  return placement;
}

/**
 * Kolom penempatan yang belum diisi padahal wajib (PRD Lampiran C): sisi dan posisi U wajib
 * bila device dipasang di rack dan modelnya bukan 0U. Kunci = nama kolom form.
 */
export function missingPlacementFields(
  status: DeviceStatus,
  placement: Placement,
  modelHeightU: number,
): Record<string, string> {
  const missing: Record<string, string> = {};
  if (!hasPlacement(status) || !placement.rackId || modelHeightU <= 0) return missing;
  if (!placement.face) missing.face = "Pilih sisi.";
  if (placement.positionU === null) missing.positionU = "Pilih posisi U.";
  return missing;
}

/**
 * Perubahan status yang mengeluarkan device dari layanan (US-DEV-03 AC3): ke Stok atau
 * Pensiun dari status lain. Penempatan dikosongkan, cable dilepas, maintenance plan aktif
 * dinonaktifkan, dan WO Terjadwal dibatalkan.
 */
export function leavesService(from: DeviceStatus, to: DeviceStatus): boolean {
  return from !== to && !hasPlacement(to);
}

/** MOD-06 varian pindah status muncul sebelum disimpan bila dari Aktif (design.md HAL-09). */
export function needsLeaveConfirmation(from: DeviceStatus, to: DeviceStatus): boolean {
  return from === "active" && leavesService(from, to);
}

/**
 * BR-16, US-DEV-03 AC5: status tidak dapat diubah selama ada WO Dikerjakan. Hasil = nomor WO
 * yang menahan, atau daftar kosong bila boleh.
 */
export function statusChangeBlockers(
  from: DeviceStatus,
  to: DeviceStatus,
  inProgressWoNumbers: readonly string[],
): string[] {
  return from === to ? [] : [...inProgressWoNumbers];
}

/** BR-14, US-DEV-05 AC2: device yang punya riwayat WO tidak dihapus, melainkan dipensiunkan. */
export function deviceDeleteBlocked(workOrderCount: number): boolean {
  return workOrderCount > 0;
}

export type PowerAfterPlacement = {
  beforeW: number;
  afterW: number;
  /** Jumlah device tanpa data daya setelah device dipasang. */
  withoutPowerData: number;
  /** Terhadap kapasitas daya rack setelah dipasang; `null` bila kapasitas kosong. */
  capacity: PowerAgainstCapacity | null;
};

/**
 * Estimasi daya rack sebelum dan sesudah device dipasang (BR-19, US-RAK-03 AC2). `rackDevices`
 * = device lain di rack itu (tanpa device yang sedang diubah). Melebihi kapasitas hanya
 * peringatan; penyimpanan tetap diizinkan.
 */
export function powerAfterPlacement(
  rackDevices: readonly PowerDevice[],
  candidate: PowerDevice,
  capacityW: number | null,
): PowerAfterPlacement {
  const before = rackPowerEstimate(rackDevices);
  const after = rackPowerEstimate([...rackDevices, candidate]);
  return {
    beforeW: before.totalW,
    afterW: after.totalW,
    withoutPowerData: after.withoutPowerData,
    capacity: powerAgainstCapacity(after.totalW, capacityW),
  };
}
