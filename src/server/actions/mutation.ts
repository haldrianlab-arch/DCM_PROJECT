/**
 * Kerangka bersama server action mutasi Admin (tech.md §7), dipakai `locations.ts` dan
 * `catalog.ts`:
 *   1. authorize("admin")   hak akses dicek di server (US-AUTH-03 AC1)
 *   2. validasi Zod         skema yang sama dengan form
 *   3. db.transaction       semua perubahan berhasil atau batal bersama
 *   4-5. `run`              aturan bisnis lalu writeAudit di transaksi yang sama
 *   6. revalidatePath       halaman yang menampilkan data itu dimuat ulang
 *
 * Berkas ini bukan "use server": hanya fungsi bantu yang dipanggil action.
 */
import { revalidatePath } from "next/cache";
import type { z } from "zod";

import { authorize, type AppUser } from "@/server/authz";
import { getDb, type Tx } from "@/server/db/client";
import { PG_UNIQUE_VIOLATION, pgError } from "@/server/db/errors";
import { fail, validationFailure, type ActionFailure, type ActionResult } from "./result";

/** Halaman yang disegarkan: path biasa, atau path dinamis dengan jenis "page". */
export type RevalidateTarget = string | [path: string, type: "page" | "layout"];

/**
 * `onConstraint` mengubah pelanggaran constraint database (terjadi bila dua Admin menyimpan
 * bersamaan) menjadi pesan yang sama dengan pemeriksaan di `run`; `null` = lempar ulang.
 */
export async function adminMutation<S extends z.ZodType, T>(options: {
  schema: S;
  input: unknown;
  revalidate: readonly RevalidateTarget[];
  run: (tx: Tx, data: z.output<S>, user: AppUser) => Promise<ActionResult<T>>;
  onConstraint?: (error: unknown, data: z.output<S>) => Promise<ActionFailure | null>;
}): Promise<ActionResult<T>> {
  const auth = await authorize("admin");
  if (!auth.ok) return fail(auth.code, auth.message);

  const parsed = options.schema.safeParse(options.input);
  if (!parsed.success) return validationFailure(parsed.error);

  try {
    const result = await getDb().transaction((tx) => options.run(tx, parsed.data, auth.user));
    if (result.ok) {
      for (const target of options.revalidate) {
        if (typeof target === "string") revalidatePath(target);
        else revalidatePath(target[0], target[1]);
      }
    }
    return result;
  } catch (error) {
    const mapped = options.onConstraint ? await options.onConstraint(error, parsed.data) : null;
    if (mapped) return mapped;
    throw error;
  }
}

/** Nama ganda: pesan di kolom nama. */
export function duplicate(message: string, field = "name"): ActionFailure {
  return fail("conflict", message, { [field]: message });
}

/** Nama ganda yang lolos pemeriksaan karena balapan: pesan yang sama dengan pemeriksaan. */
export function onDuplicate<D>(message: (data: D) => Promise<string> | string) {
  return async (error: unknown, data: D) =>
    pgError(error)?.code === PG_UNIQUE_VIOLATION ? duplicate(await message(data)) : null;
}
