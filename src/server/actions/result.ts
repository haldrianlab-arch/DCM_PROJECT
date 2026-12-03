import type { ZodError } from "zod";

/**
 * Hasil setiap server action mutasi (tech.md §7): kesalahan user dikembalikan sebagai data,
 * bukan dilempar sebagai error, agar form bisa menampilkan pesannya di kolom yang tepat.
 */
export type ActionErrorCode =
  "unauthenticated" | "forbidden" | "validation" | "conflict" | "in_use" | "not_found";

export type ActionFailure = {
  ok: false;
  code: ActionErrorCode;
  /** Pesan bahasa Indonesia untuk user (design.md §6.2: penyebab dan solusi). */
  message: string;
  /** Pesan per kolom form, kunci = nama field. */
  fieldErrors?: Record<string, string>;
};

export type ActionResult<T = undefined> = { ok: true; data: T } | ActionFailure;

export function ok<T>(data: T): { ok: true; data: T } {
  return { ok: true, data };
}

export function fail(
  code: ActionErrorCode,
  message: string,
  fieldErrors?: Record<string, string>,
): ActionFailure {
  return fieldErrors ? { ok: false, code, message, fieldErrors } : { ok: false, code, message };
}

/**
 * Isian ditolak skema Zod: pesan pertama tiap kolom. Kunci = path lengkap yang digabung titik
 * (`name`, `portTemplates.3.name`), sama dengan nama field react-hook-form, sehingga error
 * baris dalam daftar tampil di barisnya.
 */
export function validationFailure(error: ZodError): ActionFailure {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = issue.path.length > 0 ? issue.path.map(String).join(".") : "form";
    fieldErrors[field] ??= issue.message;
  }
  return fail("validation", "Periksa kembali isian yang ditandai.", fieldErrors);
}
