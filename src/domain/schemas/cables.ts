/**
 * Skema validasi cable (PRD Lampiran C; US-CAB-01, US-CAB-02). Dipakai form HAL-12
 * (react-hook-form) dan server action, yang selalu memvalidasi ulang (tech.md §7).
 *
 * Yang dicek di sini hanya isian: port kedua ujung dipilih dan berbeda, label, tipe, warna dari
 * daftar (keputusan PR 7, P3), dan panjang. Aturan yang butuh data port (jenis cocok, port
 * terpakai, device sama, status device) dicek `checkCableEnds` setelah port dibaca.
 *
 * Murni: tanpa database, Next.js, atau React.
 */
import { z } from "zod";

import { CABLE_COLORS, CABLE_TYPES } from "../enums";

const id = z.uuid({ error: "Data tidak ditemukan." });

export const CABLE_LABEL_MAX = 40;
/** Batas kolom `numeric(6, 2)`. */
export const CABLE_LENGTH_MAX = 9999.99;

export const cableSchema = z
  .object({
    portAId: z.uuid({ error: "Pilih port." }),
    portBId: z.uuid({ error: "Pilih port." }),
    label: z
      .string({ error: "Isi label cable." })
      .trim()
      .min(1, { error: "Isi label cable." })
      .max(CABLE_LABEL_MAX, { error: `Label paling panjang ${CABLE_LABEL_MAX} karakter.` }),
    type: z.enum(CABLE_TYPES, { error: "Pilih tipe cable." }),
    color: z.enum(CABLE_COLORS, { error: "Pilih warna dari daftar." }).nullable(),
    lengthM: z
      .number({ error: "Isi panjang dalam meter." })
      .positive({ error: "Panjang harus lebih dari 0 m. Kosongkan bila tidak diketahui." })
      .max(CABLE_LENGTH_MAX, { error: "Panjang paling banyak 9.999,99 m." })
      .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6, {
        error: "Panjang paling banyak dua angka di belakang koma.",
      })
      .nullable(),
  })
  .superRefine((cable, ctx) => {
    if (cable.portAId === cable.portBId) {
      ctx.addIssue({
        code: "custom",
        path: ["portBId"],
        message: "Pilih port lain untuk Ujung B.",
      });
    }
  });

export const updateCableSchema = z.object({ id }).and(cableSchema);

/** Lepas cable (US-CAB-02 AC2). */
export const deleteCableSchema = z.object({ id });

export type CableFormValues = z.input<typeof cableSchema>;
export type CableInput = z.output<typeof cableSchema>;
export type UpdateCableInput = z.output<typeof updateCableSchema>;
