/**
 * Penyimpanan isi foto bukti WO (US-PHOTO-01, rencana PR 14 P1 = A).
 *
 * - **Vercel Blob private** bila store terhubung ke project (`BLOB_STORE_ID`, dipasang Vercel
 *   untuk Production dan Preview; kredensial OIDC diambil otomatis oleh `@vercel/blob`), atau
 *   bila `BLOB_READ_WRITE_TOKEN` diisi. Foto tidak punya URL publik: dibuka lewat
 *   `/api/wo-photos/[id]` yang mengecek login.
 * - **Folder lokal** `.data/photos/` (diabaikan git) di laptop, tes integrasi, CI, dan workflow
 *   Bukti testing, sehingga semuanya berjalan tanpa akses Blob.
 *
 * Berkas ini hanya menyimpan isi; hak akses dan aturan foto diperiksa pemanggilnya.
 */
import { createReadStream } from "node:fs";
import { mkdir, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import { Readable } from "node:stream";

import { del, get, put } from "@vercel/blob";

export type StoredPhoto = { stream: ReadableStream<Uint8Array>; size: number };

export type PhotoStorage = {
  /** `blob` atau `local`, untuk dicatat di penjelasan dan tes. */
  kind: "blob" | "local";
  save(pathname: string, bytes: Uint8Array, contentType: string): Promise<void>;
  /** Isi foto, atau `null` bila tidak ada. */
  read(pathname: string): Promise<StoredPhoto | null>;
  /** Hapus; foto yang sudah tidak ada tidak dianggap gagal. */
  remove(pathname: string): Promise<void>;
};

const blobStorage: PhotoStorage = {
  kind: "blob",
  async save(pathname, bytes, contentType) {
    await put(pathname, Buffer.from(bytes), {
      access: "private",
      contentType,
      addRandomSuffix: false,
    });
  },
  async read(pathname) {
    const result = await get(pathname, { access: "private" });
    if (!result || result.statusCode !== 200) return null;
    return { stream: result.stream, size: result.blob.size };
  },
  async remove(pathname) {
    await del(pathname);
  },
};

const LOCAL_ROOT = resolve(process.cwd(), ".data", "photos");

/** Letak berkas lokal; pathname yang mencoba keluar dari folder ditolak. */
function localPath(pathname: string): string {
  const full = resolve(LOCAL_ROOT, pathname);
  if (!full.startsWith(LOCAL_ROOT + sep)) throw new Error("Pathname foto tidak valid.");
  return full;
}

const folderStorage: PhotoStorage = {
  kind: "local",
  async save(pathname, bytes) {
    const file = localPath(pathname);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, bytes);
  },
  async read(pathname) {
    const file = localPath(pathname);
    try {
      const info = await stat(file);
      const stream = Readable.toWeb(createReadStream(file)) as ReadableStream<Uint8Array>;
      return { stream, size: info.size };
    } catch {
      return null;
    }
  },
  async remove(pathname) {
    await rm(localPath(pathname), { force: true });
  },
};

/** Penyimpanan yang dipakai di lingkungan ini (lihat kepala berkas). */
export function photoStorage(): PhotoStorage {
  return process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN
    ? blobStorage
    : folderStorage;
}

/** Nama lingkungan untuk awalan pathname: `production`, `preview`, atau `local`. */
export function photoEnvironment(): string {
  return process.env.VERCEL_ENV ?? "local";
}

/** Folder lokal (untuk tes). */
export const LOCAL_PHOTO_ROOT = LOCAL_ROOT;
export const localPhotoPath = (pathname: string) => join(LOCAL_ROOT, pathname);
