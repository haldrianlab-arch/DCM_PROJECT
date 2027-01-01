/**
 * Foto bukti work order (US-PHOTO-01; rencana PR 14, P1-P4 = A). Aturan murni, tanpa database
 * atau penyimpanan: dipakai server action (pemeriksaan sebenarnya) dan komponen HAL-15
 * (tombol nonaktif dan keterangan). Foto dikecilkan di browser sebelum dikirim; server
 * memeriksa ulang jenis dari isi berkas (bukan dari nama atau jenis yang dikirim browser),
 * ukuran, jumlah, dan status WO.
 */
import type { WoStatus } from "./enums";

/** P3 = A: paling banyak 3 foto per WO. */
export const WO_PHOTO_MAX_COUNT = 3;
/** Sisi terpanjang setelah dikecilkan di browser (px). */
export const WO_PHOTO_MAX_SIDE = 1600;
/** Kualitas JPEG hasil pengecilan di browser. */
export const WO_PHOTO_JPEG_QUALITY = 0.8;
/** Batas ukuran yang diterima server (setelah dikecilkan biasanya 200-500 KB). */
export const WO_PHOTO_MAX_BYTES = 2 * 1024 * 1024;

export const WO_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type WoPhotoType = (typeof WO_PHOTO_TYPES)[number];

/** Atribut `accept` input berkas. */
export const WO_PHOTO_ACCEPT = WO_PHOTO_TYPES.join(",");

const EXTENSION: Record<WoPhotoType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function photoExtension(type: WoPhotoType): string {
  return EXTENSION[type];
}

/**
 * Jenis gambar dari beberapa byte pertama (magic number), atau `null` bila bukan JPEG, PNG,
 * atau WebP. Berkas teks yang diberi nama `.jpg` tetap ditolak.
 */
export function sniffImageType(bytes: Uint8Array): WoPhotoType | null {
  const starts = (signature: readonly number[], offset = 0) =>
    bytes.length >= offset + signature.length &&
    signature.every((value, i) => bytes[offset + i] === value);
  if (starts([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  // RIFF....WEBP
  if (starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  return null;
}

/** AC3: foto hanya dapat ditambah atau dihapus selama WO Dikerjakan. */
export function canChangePhotos(status: WoStatus): boolean {
  return status === "in_progress";
}

export type PhotoProblem = "status" | "limit" | "type" | "size";

/**
 * Alasan foto baru ditolak (AC2, AC3), atau `null` bila boleh. Urutan pemeriksaan: status WO,
 * jumlah foto yang sudah ada, jenis dari isi berkas, lalu ukuran.
 */
export function photoUploadProblem(input: {
  status: WoStatus;
  existing: number;
  bytes: Uint8Array;
}): PhotoProblem | null {
  if (!canChangePhotos(input.status)) return "status";
  if (input.existing >= WO_PHOTO_MAX_COUNT) return "limit";
  if (!sniffImageType(input.bytes)) return "type";
  if (input.bytes.length > WO_PHOTO_MAX_BYTES) return "size";
  return null;
}

// ---------------------------------------------------------------------------
// Teks (design.md HAL-15, keputusan PR 14)
// ---------------------------------------------------------------------------

export const PHOTO_SECTION_TITLE = "Foto bukti";
export const PHOTO_ADD_LABEL = "Tambah foto";
export const PHOTO_OPTIONAL_HINT =
  "Opsional. Paling banyak 3 foto; foto dikecilkan sebelum dikirim.";
export const PHOTO_EMPTY_TEXT = "Belum ada foto.";
export const PHOTO_LIMIT_HINT = "Sudah 3 foto. Hapus salah satu untuk mengganti.";
export const PHOTO_TYPE_MESSAGE = "Foto harus berformat JPEG, PNG, atau WebP.";
export const PHOTO_SIZE_MESSAGE = "Ukuran foto paling besar 2 MB.";
export const PHOTO_LIMIT_MESSAGE =
  "Satu work order paling banyak 3 foto. Hapus salah satu foto terlebih dahulu.";
export const PHOTO_READ_FAILED_MESSAGE =
  "Foto tidak dapat dibaca. Pilih foto JPEG, PNG, atau WebP.";
export const PHOTO_NOT_FOUND_MESSAGE = "Foto tidak ditemukan. Muat ulang halaman.";
export const PHOTO_UPLOAD_FAILED_MESSAGE = "Foto tidak terkirim. Periksa koneksi lalu coba lagi.";
export const PHOTO_TOAST = { added: "Foto ditambahkan", deleted: "Foto dihapus" } as const;

export const PHOTO_BEFORE_START_MESSAGE = "Foto dapat ditambahkan setelah pekerjaan dimulai.";

/** Pesan penolakan foto dari server (AC2, AC3). */
export function photoProblemMessage(
  problem: PhotoProblem,
  wo: { number: string; status: WoStatus; statusLabel: string },
): string {
  switch (problem) {
    case "status":
      return wo.status === "scheduled"
        ? PHOTO_BEFORE_START_MESSAGE
        : `${wo.number} sudah berstatus ${wo.statusLabel}. Foto tidak dapat diubah lagi.`;
    case "limit":
      return PHOTO_LIMIT_MESSAGE;
    case "type":
      return PHOTO_TYPE_MESSAGE;
    case "size":
      return PHOTO_SIZE_MESSAGE;
  }
}

export function photoCountText(count: number): string {
  return `${count.toLocaleString("id-ID")} dari ${WO_PHOTO_MAX_COUNT.toLocaleString("id-ID")}`;
}

/** Teks alternatif gambar: "Foto bukti 2 WO-0012". */
export function photoAlt(index: number, woNumber: string): string {
  return `${PHOTO_SECTION_TITLE} ${index + 1} ${woNumber}`;
}

export const PHOTO_DELETE_TITLE = "Hapus foto ini?";
export const PHOTO_DELETE_DESCRIPTION = "Foto dihapus permanen dari work order ini.";

/**
 * Nama berkas yang disimpan untuk ditampilkan di audit: nama asli tanpa folder dan karakter
 * aneh, paling panjang 80 karakter, dengan ekstensi sesuai jenis sebenarnya.
 */
export function photoFileName(original: string, type: WoPhotoType): string {
  const base = (original.split(/[\\/]/).pop() ?? "")
    .replace(/\.[^.]*$/, "")
    .normalize("NFKD")
    .replace(/[^\w.-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "")
    .slice(0, 80);
  return `${base || "foto"}.${photoExtension(type)}`;
}

/**
 * Letak foto di penyimpanan: dipisah per lingkungan (`production`, `preview`, `local`) agar
 * foto preview tidak bercampur dengan produksi walau memakai store yang sama.
 */
export function photoStorageKey(input: {
  environment: string;
  workOrderId: string;
  photoId: string;
  type: WoPhotoType;
}): string {
  const env = input.environment.replace(/[^a-z0-9-]/gi, "") || "local";
  return `${env}/work-orders/${input.workOrderId}/${input.photoId}.${photoExtension(input.type)}`;
}
