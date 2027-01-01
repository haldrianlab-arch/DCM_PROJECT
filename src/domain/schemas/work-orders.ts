/**
 * Skema validasi work order (PRD Lampiran C Work order; US-WO-02 s.d. US-WO-04). Dipakai form
 * HAL-14, dialog MOD-07/MOD-08, checklist KOM-37, dan server action, yang selalu memvalidasi
 * ulang (tech.md §7).
 *
 * Yang dicek di sini hanya isian. Aturan yang butuh data lain (status device BR-16, keahlian
 * teknisi BR-12, tenggat sebelum hari ini, transisi status, hak mengerjakan) dicek
 * `work-order-rules.ts` setelah data dibaca.
 *
 * Murni: tanpa database, Next.js, atau React.
 */
import { z } from "zod";

import { isIsoDate } from "../dates";
import { PHOTO_TYPE_MESSAGE } from "../wo-photos";
import { PLAN_ITEM_MAX, PLAN_ITEMS_MAX } from "./plans";

const id = z.uuid({ error: "Data tidak ditemukan." });

export const WO_TITLE_MAX = 120;
/** Deskripsi masalah, catatan hasil, dan alasan pembatalan (keputusan PR 10, P5 nomor 6). */
export const WO_TEXT_MAX = 2000;
/** Checklist WO korektif: 0-30 item, teks 1-200 (sama dengan KOM-38 PR 9). */
export const WO_ITEMS_MAX = PLAN_ITEMS_MAX;
export const WO_ITEM_MAX = PLAN_ITEM_MAX;

const longText = (empty: string, label: string) =>
  z
    .string({ error: empty })
    .trim()
    .min(1, { error: empty })
    .max(WO_TEXT_MAX, {
      error: `${label} paling panjang ${WO_TEXT_MAX.toLocaleString("id-ID")} karakter.`,
    });

const item = z.object({
  text: z
    .string({ error: "Isi teks item." })
    .trim()
    .min(1, { error: "Isi teks item." })
    .max(WO_ITEM_MAX, { error: `Teks item paling panjang ${WO_ITEM_MAX} karakter.` }),
});

/** HAL-14 Form WO korektif (US-WO-02 AC1, AC2). Checklist opsional. */
export const createWoSchema = z.object({
  title: z
    .string({ error: "Isi judul." })
    .trim()
    .min(1, { error: "Isi judul." })
    .max(WO_TITLE_MAX, { error: `Judul paling panjang ${WO_TITLE_MAX} karakter.` }),
  deviceId: z.uuid({ error: "Pilih device." }),
  problem: longText("Isi deskripsi masalah.", "Deskripsi masalah"),
  due: z
    .string({ error: "Isi tenggat." })
    .min(1, { error: "Isi tenggat.", abort: true })
    .refine(isIsoDate, { error: "Tanggal tidak valid." }),
  /** Teknisi opsional: kosong (`""` dari form) disimpan sebagai `null`. */
  technicianId: z
    .union([z.literal(""), z.uuid({ error: "Pilih teknisi dari daftar." })])
    .nullable()
    .transform((value) => value || null),
  items: z
    .array(item)
    .max(WO_ITEMS_MAX, { error: `Checklist paling banyak ${WO_ITEMS_MAX} item.` }),
});

/** Mulai pekerjaan (US-WO-04 AC2). */
export const woIdSchema = z.object({ id });

/** MOD-08 Tugaskan atau ganti teknisi (US-WO-03). Teknisi tidak dapat dikosongkan (P5 nomor 3). */
export const assignTechnicianSchema = z.object({
  id,
  technicianId: z.uuid({ error: "Pilih teknisi." }),
});

/** KOM-37: satu centang, tersimpan langsung. */
export const toggleWoItemSchema = z.object({
  id,
  itemId: z.uuid({ error: "Item checklist tidak ditemukan." }),
  done: z.boolean(),
});

/** KOM-37 Selesaikan pekerjaan (US-WO-04 AC3, AC4). */
export const completeWoSchema = z.object({
  id,
  resultNote: longText("Isi catatan hasil.", "Catatan hasil"),
});

/** MOD-07 Batalkan work order (US-WO-04 AC1). */
export const cancelWoSchema = z.object({
  id,
  reason: longText("Isi alasan pembatalan.", "Alasan pembatalan"),
});

/** Panel dampak HAL-14 setelah device dipilih (US-IMP-02 AC1). */
export const woDeviceSchema = z.object({ deviceId: z.uuid({ error: "Pilih device." }) });

export type WoFormValues = {
  title: string;
  deviceId: string;
  problem: string;
  due: string;
  technicianId: string;
  items: { text: string }[];
};
export type CreateWoInput = z.output<typeof createWoSchema>;

/**
 * Foto bukti (US-PHOTO-01, PR 14): satu berkas per kiriman. Jenis (dari isi berkas) dan ukuran
 * dicek `photoUploadProblem` (`domain/wo-photos.ts`) setelah WO dibaca, agar pesannya spesifik;
 * kiriman di atas 3 MB sudah ditolak batas body server action (`next.config.ts`).
 */
export const uploadWoPhotoSchema = z.object({
  id,
  photo: z.file({ error: PHOTO_TYPE_MESSAGE }),
});

export const deleteWoPhotoSchema = z.object({ id, photoId: id });
