import { timestamp, uuid } from "drizzle-orm/pg-core";

/**
 * Kolom bersama (tech.md §4): setiap tabel punya `created_at` dan `updated_at`
 * (`timestamptz`), kecuali disebut lain. `updated_at` diperbarui otomatis oleh Drizzle
 * setiap kali baris diubah lewat aplikasi.
 */
export const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/** `id uuid default gen_random_uuid()`. */
export const id = () => uuid("id").primaryKey().defaultRandom();
