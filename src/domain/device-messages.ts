/**
 * Kalimat untuk device (US-DEV-01 s.d. US-DEV-05, US-RAK-03 AC2; design.md §6.2, HAL-09,
 * HAL-10, KOM-33, MOD-06): validasi posisi, nama dan serial ganda, perubahan status beserta
 * dampaknya, dan hapus. Bagian yang bernilai nol tidak ditulis.
 *
 * Murni: tanpa database, Next.js, atau React.
 */
import type { PlacementProblem } from "./rack-placement";

const count = (n: number) => n.toLocaleString("id-ID");

/** "a", "a dan b", "a, b, dan c". */
export function joinList(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  if (items.length === 2) return `${items[0]} dan ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, dan ${items[items.length - 1]}`;
}

/** "U10" atau "U10-U11" (design.md §6.5). */
function unitRange(positionU: number, heightU: number): string {
  const top = positionU + Math.max(heightU, 1) - 1;
  return top === positionU ? `U${positionU}` : `U${positionU}-U${top}`;
}

export const DEVICE_NAME_DUPLICATE_MESSAGE = "Nama device sudah dipakai. Pakai nama lain.";

/** US-DEV-01 AC3: serial number unik bila diisi. */
export function serialDuplicateMessage(ownerName?: string): string {
  return ownerName
    ? `Serial number sudah dipakai ${ownerName}.`
    : "Serial number sudah dipakai device lain.";
}

/** Rack yang dipilih harus berada di room yang dipilih (tech.md §4.2). */
export const RACK_OTHER_ROOM_MESSAGE = "Rack tidak berada di room terpilih.";

/** US-DEV-03 AC2: Stok dan Pensiun tidak punya penempatan (permintaan tanpa lewat form). */
export const INACTIVE_PLACEMENT_MESSAGE =
  "Device berstatus Stok atau Pensiun tidak punya penempatan.";

/**
 * Pesan di kolom posisi (design.md §6.2, KOM-33): penyebab dan solusi.
 * - tabrakan: *"Posisi U10-U11 bertabrakan dengan sw-tor-01. Pilih posisi lain."*;
 * - melebihi tinggi rack (US-DEV-02 AC5): menyebut posisi tertinggi yang masih muat.
 */
export function placementProblemMessage(
  problem: PlacementProblem,
  context: {
    positionU: number;
    heightU: number;
    rackHeightU: number;
    collidingNames?: readonly string[];
  },
): string {
  const { positionU, heightU, rackHeightU } = context;
  if (problem === "collision") {
    return `Posisi ${unitRange(positionU, heightU)} bertabrakan dengan ${joinList(context.collidingNames ?? [])}. Pilih posisi lain.`;
  }
  if (problem === "below_1") return "Posisi U paling rendah adalah U1.";
  if (heightU > rackHeightU) {
    return `Device ${count(heightU)}U lebih tinggi dari rack ${count(rackHeightU)}U. Pilih rack lain atau tanpa rack.`;
  }
  return `Device ${count(heightU)}U di U${positionU} melebihi tinggi rack ${count(rackHeightU)}U. Pilih posisi U${rackHeightU - heightU + 1} atau lebih rendah.`;
}

/** US-DEV-03 AC5: perubahan status ditolak selama ada WO Dikerjakan. */
export function statusLockedMessage(woNumbers: readonly string[]): string {
  return `Status tidak dapat diubah karena ${joinList(woNumbers)} sedang dikerjakan. Selesaikan atau batalkan WO tersebut terlebih dahulu.`;
}

/** Status yang ditampilkan di form ubah bila device Maintenance (design.md HAL-09). */
export const MAINTENANCE_STATUS_TEXT = "Maintenance (diatur oleh work order)";

export type LeaveTarget = "stock" | "retired";

/** Judul MOD-06 varian pindah status. */
export function leaveServiceTitle(deviceName: string, to: LeaveTarget): string {
  return to === "retired" ? `Pensiunkan ${deviceName}?` : `Pindahkan ${deviceName} ke stok?`;
}

/** Tombol konfirmasi MOD-06 (kata kerja yang sama dengan judulnya). */
export function leaveServiceConfirmLabel(to: LeaveTarget): string {
  return to === "retired" ? "Pensiunkan" : "Pindahkan ke stok";
}

/** Toast setelah pindah status (design.md §6.4). */
export function leaveServiceToast(to: LeaveTarget): string {
  return to === "retired" ? "Device dipensiunkan" : "Device dipindahkan ke stok";
}

/** Alasan pembatalan otomatis WO Terjadwal (US-DEV-03 AC3). */
export function leaveServiceCancelReason(to: LeaveTarget): string {
  return `Device dipindah ke status ${to === "retired" ? "Pensiun" : "Stok"}`;
}

export type LeaveServiceImpact = {
  /** Lokasi singkat yang dikosongkan, atau `null` bila device tidak punya penempatan. */
  location: string | null;
  cables: number;
  activePlans: number;
  /** Nomor WO Terjadwal yang dibatalkan. */
  scheduledWos: readonly string[];
};

/**
 * Isi MOD-06 pindah status dengan angka nyata (design.md §6.3): *"Penempatan RK-A01 · U40
 * dikosongkan, 3 cable dilepas, 1 maintenance plan dinonaktifkan, dan 1 WO Terjadwal
 * dibatalkan (WO-0013)."*
 */
export function leaveServiceDescription(impact: LeaveServiceImpact): string {
  const parts: string[] = [];
  if (impact.location) parts.push(`penempatan ${impact.location} dikosongkan`);
  if (impact.cables > 0) parts.push(`${count(impact.cables)} cable dilepas`);
  if (impact.activePlans > 0) {
    parts.push(`${count(impact.activePlans)} maintenance plan dinonaktifkan`);
  }
  if (impact.scheduledWos.length > 0) {
    parts.push(
      `${count(impact.scheduledWos.length)} WO Terjadwal dibatalkan (${joinList(impact.scheduledWos)})`,
    );
  }
  if (parts.length === 0)
    return "Tidak ada penempatan, cable, maintenance plan, atau WO yang terdampak.";
  const sentence = joinList(parts);
  return `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}.`;
}

/** Isi MOD-06 hapus device (US-DEV-05 AC1; maintenance plan ikut terhapus, keputusan PR 6). */
export function deleteDeviceDescription(impact: {
  ports: number;
  cables: number;
  plans: number;
}): string {
  const parts = ["Device"];
  if (impact.ports > 0) parts.push(`${count(impact.ports)} port`);
  if (impact.cables > 0) parts.push(`${count(impact.cables)} cable`);
  if (impact.plans > 0) parts.push(`${count(impact.plans)} maintenance plan`);
  return `${joinList(parts)} dihapus permanen.`;
}

/** US-DEV-05 AC2: hapus ditolak, dengan saran (MOD-06 varian informasi). */
export const DEVICE_HAS_WORK_ORDERS_MESSAGE =
  "Device ini punya riwayat work order. Ubah statusnya menjadi Pensiun.";

/** Estimasi daya rack sebelum dan sesudah device dipasang (KOM-33, wireframe 02). */
export function powerChangeText(beforeW: string, afterW: string, hasCapacity: boolean): string {
  return `Estimasi daya rack: ${beforeW} → ${afterW}${hasCapacity ? "" : " (tanpa kapasitas daya)"}`;
}

/** US-RAK-03 AC2: peringatan amber, penyimpanan tetap diizinkan (design.md KOM-33). */
export function powerOverCapacityText(afterW: string, capacityW: string): string {
  return `Estimasi daya menjadi ${afterW}, melebihi kapasitas ${capacityW}. Device tetap dapat disimpan.`;
}

/**
 * Label dan keterangan kolom sisi di HAL-09 (keputusan PR 6, P5; BR-03). Untuk device
 * full-depth sisi menyatakan arah panel depan device: device tetap memakai kedua sisi, sisi
 * terpilih tampil sebagai blok biasa dan sisi lain berarsir (KOM-32). Tanpa model: tanpa
 * keterangan.
 */
export function faceFieldText(fullDepth: boolean | null): { label: string; hint?: string } {
  if (fullDepth === null) return { label: "Sisi" };
  return fullDepth
    ? {
        label: "Sisi panel depan",
        hint: "Device full-depth memakai kedua sisi rack; pilih arah panel depannya.",
      }
    : { label: "Sisi", hint: "Device half-depth hanya memakai sisi ini." };
}

/** Keterangan 0U di bagian Penempatan (design.md HAL-09). */
export const ZERO_U_NOTE = "Device 0U dipasang tanpa posisi U.";

/** Keterangan model terkunci pada mode ubah (design.md HAL-09). */
export const MODEL_LOCKED_NOTE = "Model tidak dapat diubah karena port sudah terbentuk";

/** Judul MOD-06 varian informasi bila data menu baris HAL-08 gagal dibaca (device terhapus). */
export const ACTION_LOAD_FAILED_TITLE = "Data tidak dapat dimuat";
