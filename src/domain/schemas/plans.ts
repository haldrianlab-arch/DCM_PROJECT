/**
 * Skema validasi maintenance plan (PRD Lampiran C Maintenance plan; US-MP-01). Dipakai form
 * HAL-17 (react-hook-form) dan server action, yang selalu memvalidasi ulang (tech.md §7).
 *
 * Yang dicek di sini hanya isian. Aturan yang butuh data lain (status device BR-16, keahlian
 * teknisi BR-12, tenggat sebelum hari ini dan tenggat terkunci, keputusan PR 9 P2-P3) dicek
 * `plan-rules.ts` setelah data dibaca.
 *
 * Murni: tanpa database, Next.js, atau React.
 */
import { z } from "zod";

import { isIsoDate } from "../dates";
import { INTERVAL_UNITS } from "../enums";

const id = z.uuid({ error: "Data tidak ditemukan." });

export const PLAN_TITLE_MAX = 120;
export const PLAN_INTERVAL_MAX = 365;
export const PLAN_ITEM_MAX = 200;
export const PLAN_ITEMS_MAX = 30;

export const INTERVAL_MESSAGE = `Interval berupa bilangan bulat 1 sampai ${PLAN_INTERVAL_MAX}.`;
export const ITEMS_MIN_MESSAGE = "Tambahkan minimal satu item checklist.";

const title = z
  .string({ error: "Isi judul." })
  .trim()
  .min(1, { error: "Isi judul." })
  .max(PLAN_TITLE_MAX, { error: `Judul paling panjang ${PLAN_TITLE_MAX} karakter.` });

const intervalValue = z
  .number({ error: "Isi interval." })
  .int({ error: INTERVAL_MESSAGE })
  .min(1, { error: INTERVAL_MESSAGE })
  .max(PLAN_INTERVAL_MAX, { error: INTERVAL_MESSAGE });

const nextDue = z
  .string({ error: "Isi tenggat." })
  .min(1, { error: "Isi tenggat.", abort: true })
  .refine(isIsoDate, { error: "Tanggal tidak valid." });

/** Teknisi bawaan opsional: kosong (`""` dari form) disimpan sebagai `null`. */
const defaultTechnicianId = z
  .union([z.literal(""), z.uuid({ error: "Pilih teknisi dari daftar." })])
  .nullable()
  .transform((value) => value || null);

/** KOM-38: setiap item satu baris teks; urutan daftar = urutan checklist. */
const item = z.object({
  text: z
    .string({ error: "Isi teks item." })
    .trim()
    .min(1, { error: "Isi teks item." })
    .max(PLAN_ITEM_MAX, { error: `Teks item paling panjang ${PLAN_ITEM_MAX} karakter.` }),
});

const items = z
  .array(item, { error: ITEMS_MIN_MESSAGE })
  .min(1, { error: ITEMS_MIN_MESSAGE })
  .max(PLAN_ITEMS_MAX, { error: `Checklist paling banyak ${PLAN_ITEMS_MAX} item.` });

const editableFields = {
  title,
  intervalValue,
  intervalUnit: z.enum(INTERVAL_UNITS, { error: "Pilih satuan interval." }),
  nextDue,
  defaultTechnicianId,
  items,
};

/** HAL-17 mode tambah (US-MP-01 AC1). */
export const createPlanSchema = z.object({
  deviceId: z.uuid({ error: "Pilih device." }),
  ...editableFields,
});

/**
 * HAL-17 mode ubah. Device tidak dapat diganti setelah plan dibuat (keputusan PR 9, P2), jadi
 * tidak ada di skema: `deviceId` yang ikut terkirim dibuang Zod.
 */
export const updatePlanSchema = z.object({ id, ...editableFields });

/** Nonaktifkan, aktifkan, dan hapus (US-MP-01 AC3, AC4). */
export const planIdSchema = z.object({ id });

/** Panel dampak di HAL-17 setelah device dipilih (US-IMP-02 AC3). */
export const planDeviceSchema = z.object({ deviceId: z.uuid({ error: "Pilih device." }) });

export type PlanFormValues = {
  deviceId: string;
  title: string;
  intervalValue: number | null;
  intervalUnit: (typeof INTERVAL_UNITS)[number];
  nextDue: string;
  defaultTechnicianId: string;
  items: { text: string }[];
};
export type CreatePlanInput = z.output<typeof createPlanSchema>;
export type UpdatePlanInput = z.output<typeof updatePlanSchema>;
