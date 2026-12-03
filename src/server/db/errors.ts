/**
 * Membaca error PostgreSQL dari error Drizzle (error asli ada di rantai `cause`).
 *
 * Server action memeriksa aturan lebih dulu agar pesannya jelas (nama ganda, master data
 * yang masih dipakai). Constraint database tetap menjadi pengaman terakhir bila dua Admin
 * menyimpan bersamaan; error itu dikenali di sini dan diubah menjadi pesan yang sama.
 */

export type PgErrorInfo = {
  /** Kode SQLSTATE, misalnya 23505 (unik) atau 23503 (foreign key). */
  code: string;
  constraint?: string;
};

export const PG_UNIQUE_VIOLATION = "23505";
export const PG_FOREIGN_KEY_VIOLATION = "23503";

export function pgError(error: unknown): PgErrorInfo | null {
  let current: unknown = error;
  while (current && typeof current === "object") {
    const { code, constraint, cause } = current as {
      code?: unknown;
      constraint?: unknown;
      cause?: unknown;
    };
    // SQLSTATE: lima karakter berawalan angka (bukan kode Node seperti "EPIPE").
    if (typeof code === "string" && /^[0-9][0-9A-Z]{4}$/.test(code)) {
      return { code, constraint: typeof constraint === "string" ? constraint : undefined };
    }
    current = cause;
  }
  return null;
}

/** Nama constraint yang dilanggar, atau `undefined`. */
export function constraintOf(error: unknown): string | undefined {
  return pgError(error)?.constraint;
}
