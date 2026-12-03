/**
 * Skema validasi manufacturer, device function, dan model + port template (PRD Lampiran C;
 * US-CAT-01, US-CAT-02, US-CAT-03). Dipakai form (react-hook-form) dan server action, yang
 * selalu memvalidasi ulang (tech.md §7 langkah 2).
 *
 * Port template: pola rentang (`port[1-48]`) dijabarkan di sini, sehingga browser dan server
 * menghasilkan daftar yang sama; nama ganda dicek setelah penjabaran.
 *
 * Murni: tanpa database, Next.js, atau React.
 */
import { z } from "zod";

import { PORT_NAME_DUPLICATE_MESSAGE } from "../catalog-messages";
import { duplicateNameIndexes, normalizeModelSpec, normalizePortTemplate } from "../catalog-rules";
import { FUNCTION_CATEGORIES, PORT_KINDS } from "../enums";
import {
  expandPortPattern,
  PATTERN_INVALID_MESSAGE,
  PATTERN_TOO_MANY_MESSAGE,
} from "../port-pattern";

export const MODEL_HEIGHT_MIN = 0;
export const MODEL_HEIGHT_MAX = 60;

const HEIGHT_MESSAGE = `Tinggi harus ${MODEL_HEIGHT_MIN} sampai ${MODEL_HEIGHT_MAX}U.`;
const POWER_MESSAGE = "Daya maksimum tidak boleh negatif. Kosongkan bila tidak diketahui.";

const name = (entity: string) =>
  z
    .string({ error: `Isi nama ${entity}.` })
    .trim()
    .min(1, { error: `Isi nama ${entity}.` });

const id = z.uuid({ error: "Data tidak ditemukan." });

export const manufacturerSchema = z.object({ name: name("manufacturer") });

export const deviceFunctionSchema = z.object({
  name: name("device function"),
  /** US-CAT-01 AC1: wajib memilih IT atau Fasilitas. */
  category: z.enum(FUNCTION_CATEGORIES, { error: "Pilih kategori." }),
});

/** Satu baris editor port template (KOM-39). Kolom nama boleh berisi pola rentang. */
export const portTemplateRowSchema = z.object({
  name: z
    .string({ error: "Isi nama port." })
    .trim()
    .min(1, { error: "Isi nama port." })
    .superRefine((value, ctx) => {
      const result = expandPortPattern(value);
      if (result.kind === "invalid")
        ctx.addIssue({ code: "custom", message: PATTERN_INVALID_MESSAGE });
      if (result.kind === "too_many") {
        ctx.addIssue({ code: "custom", message: PATTERN_TOO_MANY_MESSAGE });
      }
    }),
  kind: z.enum(PORT_KINDS, { error: "Pilih jenis port." }),
  connector: z.string().nullable(),
  isUplink: z.boolean(),
});

export type PortTemplateRow = z.input<typeof portTemplateRowSchema>;

/** Jabarkan setiap baris pola menjadi baris-baris terpisah dengan jenis dan konektor sama. */
export function expandPortRows<T extends { name: string }>(rows: readonly T[]): T[] {
  return rows.flatMap((row) => {
    const result = expandPortPattern(row.name);
    return result.kind === "pattern" || result.kind === "plain"
      ? result.names.map((portName) => ({ ...row, name: portName }))
      : [row];
  });
}

const modelFields = {
  manufacturerId: z.uuid({ error: "Pilih manufacturer." }),
  name: name("model"),
  heightU: z
    .number({ error: "Isi tinggi model." })
    .int({ error: HEIGHT_MESSAGE })
    .min(MODEL_HEIGHT_MIN, { error: HEIGHT_MESSAGE })
    .max(MODEL_HEIGHT_MAX, { error: HEIGHT_MESSAGE }),
  fullDepth: z.boolean(),
  maxPowerW: z
    .number({ error: POWER_MESSAGE })
    .int({ error: POWER_MESSAGE })
    .min(0, { error: POWER_MESSAGE })
    .nullable(),
  portTemplates: z
    .array(portTemplateRowSchema)
    .transform((rows) => expandPortRows(rows).map(normalizePortTemplate)),
};

const modelObject = z.object(modelFields);

/** Nama port ganda setelah penjabaran (US-CAT-02 AC3), ditandai di baris yang ganda. */
function checkPortNames(model: { portTemplates: { name: string }[] }, ctx: z.RefinementCtx) {
  for (const index of duplicateNameIndexes(model.portTemplates.map((port) => port.name))) {
    ctx.addIssue({
      code: "custom",
      path: ["portTemplates", index, "name"],
      message: PORT_NAME_DUPLICATE_MESSAGE,
    });
  }
}

/** Model: nama port unik, lalu 0U disimpan bukan full-depth. */
export const modelSchema = modelObject
  .superRefine(checkPortNames)
  .transform((model) => normalizeModelSpec(model));
export const updateModelSchema = modelObject
  .extend({ id })
  .superRefine(checkPortNames)
  .transform((model) => normalizeModelSpec(model));

export const updateManufacturerSchema = manufacturerSchema.extend({ id });
export const updateDeviceFunctionSchema = deviceFunctionSchema.extend({ id });
export const deleteCatalogSchema = z.object({ id });

export type ManufacturerInput = z.infer<typeof manufacturerSchema>;
export type DeviceFunctionInput = z.infer<typeof deviceFunctionSchema>;
export type ModelFormValues = z.input<typeof modelSchema>;
export type ModelInput = z.output<typeof modelSchema>;
