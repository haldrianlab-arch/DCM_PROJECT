import { describe, expect, it } from "vitest";

import { auditDiff } from "@/domain/audit-diff";
import {
  canChangePhotos,
  PHOTO_BEFORE_START_MESSAGE,
  PHOTO_LIMIT_MESSAGE,
  PHOTO_SIZE_MESSAGE,
  PHOTO_TYPE_MESSAGE,
  photoAlt,
  photoCountText,
  photoFileName,
  photoProblemMessage,
  photoStorageKey,
  photoUploadProblem,
  sniffImageType,
  WO_PHOTO_MAX_BYTES,
} from "@/domain/wo-photos";

/**
 * Aturan foto bukti WO (US-PHOTO-01 AC2, AC3; rencana PR 14 P2-P3 = A). Pemeriksaan yang sama
 * dijalankan server action, jadi di sini diuji tanpa database.
 */
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
const WEBP = new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50]);
const TEXT = new TextEncoder().encode("bukan gambar, hanya teks");
const GIF = new TextEncoder().encode("GIF89a......");

describe("US-PHOTO-01 AC2: jenis dibaca dari isi berkas", () => {
  it.each([
    ["JPEG", JPEG, "image/jpeg"],
    ["PNG", PNG, "image/png"],
    ["WebP", WEBP, "image/webp"],
  ] as const)("%s dikenali", (_, bytes, type) => {
    expect(sniffImageType(bytes)).toBe(type);
  });

  it.each([
    ["teks bernama .jpg", TEXT],
    ["GIF", GIF],
    ["berkas kosong", new Uint8Array()],
    ["RIFF tanpa WEBP (misalnya WAV)", new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57])],
  ] as const)("%s ditolak", (_, bytes) => {
    expect(sniffImageType(bytes)).toBeNull();
  });
});

describe("US-PHOTO-01 AC2, AC3: foto baru boleh atau ditolak", () => {
  it("WO Dikerjakan dengan foto JPEG kecil dan kurang dari 3 foto: boleh", () => {
    expect(photoUploadProblem({ status: "in_progress", existing: 2, bytes: JPEG })).toBeNull();
  });

  it.each(["scheduled", "done", "cancelled"] as const)("WO %s: ditolak karena status", (status) => {
    expect(photoUploadProblem({ status, existing: 0, bytes: JPEG })).toBe("status");
    expect(canChangePhotos(status)).toBe(false);
  });

  it("foto ke-4 ditolak (P3 = A: paling banyak 3)", () => {
    expect(photoUploadProblem({ status: "in_progress", existing: 3, bytes: JPEG })).toBe("limit");
  });

  it("isi bukan gambar ditolak walau status dan jumlah boleh", () => {
    expect(photoUploadProblem({ status: "in_progress", existing: 0, bytes: TEXT })).toBe("type");
  });

  it("lebih dari 2 MB ditolak; tepat 2 MB diterima", () => {
    const exact = new Uint8Array(WO_PHOTO_MAX_BYTES);
    exact.set(JPEG);
    const over = new Uint8Array(WO_PHOTO_MAX_BYTES + 1);
    over.set(JPEG);
    expect(photoUploadProblem({ status: "in_progress", existing: 0, bytes: exact })).toBeNull();
    expect(photoUploadProblem({ status: "in_progress", existing: 0, bytes: over })).toBe("size");
  });

  it("hanya WO Dikerjakan yang fotonya dapat diubah", () => {
    expect(canChangePhotos("in_progress")).toBe(true);
  });
});

describe("pesan penolakan foto", () => {
  const wo = (status: "scheduled" | "done" | "cancelled", statusLabel: string) => ({
    number: "WO-0012",
    status,
    statusLabel,
  });

  it("status: sebelum dimulai, dan setelah Selesai atau Dibatalkan", () => {
    expect(photoProblemMessage("status", wo("scheduled", "Terjadwal"))).toBe(
      PHOTO_BEFORE_START_MESSAGE,
    );
    expect(photoProblemMessage("status", wo("done", "Selesai"))).toBe(
      "WO-0012 sudah berstatus Selesai. Foto tidak dapat diubah lagi.",
    );
  });

  it("jumlah, jenis, dan ukuran", () => {
    const any = wo("done", "Selesai");
    expect(photoProblemMessage("limit", any)).toBe(PHOTO_LIMIT_MESSAGE);
    expect(photoProblemMessage("type", any)).toBe(PHOTO_TYPE_MESSAGE);
    expect(photoProblemMessage("size", any)).toBe(PHOTO_SIZE_MESSAGE);
  });
});

describe("nama, letak, dan teks foto", () => {
  it("nama berkas: tanpa folder dan karakter aneh, ekstensi mengikuti jenis sebenarnya", () => {
    expect(photoFileName("C:\\Users\\rina\\IMG 0012 (1).HEIC", "image/jpeg")).toBe(
      "IMG-0012-1.jpg",
    );
    expect(photoFileName("../../etc/passwd", "image/png")).toBe("passwd.png");
    expect(photoFileName("", "image/webp")).toBe("foto.webp");
  });

  it("letak di penyimpanan dipisah per lingkungan dan per WO", () => {
    expect(
      photoStorageKey({
        environment: "preview",
        workOrderId: "wo-1",
        photoId: "foto-1",
        type: "image/jpeg",
      }),
    ).toBe("preview/work-orders/wo-1/foto-1.jpg");
    expect(
      photoStorageKey({ environment: "../x", workOrderId: "w", photoId: "p", type: "image/png" }),
    ).toBe("x/work-orders/w/p.png");
  });

  it("jumlah dan teks alternatif", () => {
    expect(photoCountText(2)).toBe("2 dari 3");
    expect(photoAlt(0, "WO-0012")).toBe("Foto bukti 1 WO-0012");
  });

  it("audit: field photos tampil sebagai Foto bukti dan foto yang ditambah disorot", () => {
    const rows = auditDiff(
      "work_order",
      { number: "WO-0012", photos: ["a.jpg"] },
      { number: "WO-0012", photos: ["a.jpg", "b.jpg"] },
    );
    const photos = rows.find((row) => row.label === "Foto bukti");
    expect(photos).toBeDefined();
    expect(photos?.changed).toBe(true);
  });
});
