/**
 * Skema Drizzle (tech.md §4), dipecah per kelompok tabel. Impor dari `@/server/db/schema`.
 *
 * Nama tabel dan kolom bahasa Inggris, snake_case; properti TypeScript camelCase.
 * Semua tabel punya `id` (uuid), `created_at`, dan `updated_at`, kecuali disebut lain.
 */
export * from "./enums";
export * from "./auth";
export * from "./locations";
export * from "./catalog";
export * from "./inventory";
export * from "./maintenance";
export * from "./system";
