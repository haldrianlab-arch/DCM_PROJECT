/**
 * Skema validasi device (PRD Lampiran C; US-DEV-01 s.d. US-DEV-03, US-DEV-05). Dipakai form
 * HAL-09 (react-hook-form) dan server action, yang selalu memvalidasi ulang (tech.md §7).
 *
 * Yang dicek di sini: kolom wajib, Aktif wajib punya room, dan Stok/Pensiun tanpa penempatan
 * (BR-05, US-DEV-03 AC2). Sisi dan posisi U wajib hanya bila model bukan 0U, sehingga dicek
 * setelah model diketahui (`missingPlacementFields`). Asset tag tidak ada di skema mana pun:
 * diisi sistem dan tidak dapat diubah (BR-07, US-DEV-01 AC4).
 *
 * Murni: tanpa database, Next.js, atau React.
 */
import { z } from "zod";

import { isIsoDate } from "../dates";
import { INACTIVE_PLACEMENT_MESSAGE } from "../device-messages";
import { hasPlacement } from "../device-rules";
import { DEVICE_STATUSES, RACK_FACES } from "../enums";

const id = z.uuid({ error: "Data tidak ditemukan." });

/** Teks opsional: kosong atau spasi saja disimpan `null`. */
const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, { error: `${label} paling panjang ${max} karakter.` })
    .nullable()
    .transform((value) => (value ? value : null));

/** Tanggal opsional `YYYY-MM-DD` (KOM-07). */
const optionalDate = z
  .string()
  .trim()
  .nullable()
  .transform((value) => (value ? value : null))
  .refine((value) => value === null || isIsoDate(value), { error: "Tanggal tidak valid." });

const deviceFields = {
  name: z
    .string({ error: "Isi nama device." })
    .trim()
    .min(1, { error: "Isi nama device." })
    .max(100, { error: "Nama device paling panjang 100 karakter." }),
  functionId: z.uuid({ error: "Pilih device function." }),
  serial: optionalText(100, "Serial number"),
  status: z.enum(DEVICE_STATUSES, { error: "Pilih status." }),
  roomId: z.uuid({ error: "Pilih room." }).nullable(),
  rackId: z.uuid({ error: "Pilih rack." }).nullable(),
  face: z.enum(RACK_FACES, { error: "Pilih sisi." }).nullable(),
  positionU: z
    .number({ error: "Pilih posisi U." })
    .int({ error: "Pilih posisi U." })
    .min(1, { error: "Posisi U paling rendah adalah U1." })
    .nullable(),
  purchaseDate: optionalDate,
  vendor: optionalText(200, "Vendor"),
  warrantyEnd: optionalDate,
};

type PlacementShape = {
  status: (typeof DEVICE_STATUSES)[number];
  roomId: string | null;
  rackId: string | null;
  face: string | null;
  positionU: number | null;
};

/** BR-05: Aktif wajib punya room; Stok dan Pensiun tidak punya penempatan. */
function checkPlacementByStatus(device: PlacementShape, ctx: z.RefinementCtx) {
  if (hasPlacement(device.status)) {
    if (!device.roomId) ctx.addIssue({ code: "custom", path: ["roomId"], message: "Pilih room." });
    return;
  }
  if (device.roomId || device.rackId || device.face || device.positionU !== null) {
    ctx.addIssue({ code: "custom", path: ["roomId"], message: INACTIVE_PLACEMENT_MESSAGE });
  }
}

export const deviceSchema = z
  .object({ ...deviceFields, modelId: z.uuid({ error: "Pilih model." }) })
  .superRefine(checkPlacementByStatus);

/** Ubah device: model tidak dapat diubah (Lampiran C), jadi tidak ada di skema ini. */
export const updateDeviceSchema = z
  .object({ ...deviceFields, id })
  .superRefine(checkPlacementByStatus);

/** Pindah ke stok atau pensiunkan dari HAL-10 (US-DEV-03 AC3). */
export const changeDeviceStatusSchema = z.object({
  id,
  status: z.enum(["stock", "retired"], { error: "Pilih status." }),
});

export const deleteDeviceSchema = z.object({ id });

export type DeviceFormValues = z.input<typeof deviceSchema>;
export type DeviceInput = z.output<typeof deviceSchema>;
export type UpdateDeviceInput = z.output<typeof updateDeviceSchema>;
