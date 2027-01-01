import { WO_PHOTO_JPEG_QUALITY, WO_PHOTO_MAX_SIDE } from "@/domain/wo-photos";

/**
 * Kecilkan foto di browser sebelum dikirim (US-PHOTO-01 AC2, rencana PR 14 P3 = A): sisi
 * terpanjang paling besar 1.600 px, disimpan ulang sebagai JPEG kualitas 0,8 (biasanya
 * 200-500 KB dari foto HP 3-8 MB). Tanpa paket: `createImageBitmap` dan canvas bawaan browser.
 * Orientasi kamera HP (EXIF) diikuti agar foto tidak miring. Melempar error bila browser tidak
 * dapat membaca gambarnya (misalnya format HEIC di browser yang tidak mendukungnya).
 */
export async function resizeImage(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const scale = Math.min(1, WO_PHOTO_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas tidak tersedia.");
    // JPEG tidak punya transparansi: latar putih agar PNG transparan tidak menjadi hitam.
    context.fillStyle = "white";
    context.fillRect(0, 0, width, height);
    context.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((done) =>
      canvas.toBlob(done, "image/jpeg", WO_PHOTO_JPEG_QUALITY),
    );
    if (!blob) throw new Error("Foto tidak dapat dikecilkan.");
    const base = file.name.replace(/\.[^.]*$/, "") || "foto";
    return new File([blob], `${base}.jpg`, { type: "image/jpeg" });
  } finally {
    bitmap.close();
  }
}
