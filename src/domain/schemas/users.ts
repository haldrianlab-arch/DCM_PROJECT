/**
 * Skema validasi user (PRD Lampiran C User; US-AUTH-02). Satu skema dipakai oleh form HAL-26
 * dan MOD-12 di browser, dan oleh server action yang selalu memvalidasi ulang (tech.md §7).
 *
 * Murni: tanpa database, Next.js, atau React.
 */
import { z } from "zod";

import { ROLES, SKILLS } from "../roles";

/** Batas panjang password, sama dengan Better Auth (`minPasswordLength` 8, maksimum 128). */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

export const PASSWORD_LENGTH_MESSAGE = `Password minimal ${PASSWORD_MIN} karakter.`;
export const SKILL_REQUIRED_MESSAGE = "Pilih keahlian untuk Teknisi.";

const id = z.uuid({ error: "Data tidak ditemukan." });

const name = z.string({ error: "Isi nama." }).trim().min(1, { error: "Isi nama." }).max(100);

/** Email dipangkas dan disimpan huruf kecil; Better Auth juga menurunkan huruf saat login. */
const email = z
  .string({ error: "Isi email." })
  .trim()
  .toLowerCase()
  .min(1, { error: "Isi email." })
  .max(254, { error: "Format email tidak valid." })
  .pipe(z.email({ error: "Format email tidak valid." }));

export const passwordSchema = z
  .string({ error: PASSWORD_LENGTH_MESSAGE })
  .min(PASSWORD_MIN, { error: PASSWORD_LENGTH_MESSAGE })
  .max(PASSWORD_MAX, { error: `Password paling banyak ${PASSWORD_MAX} karakter.` });

const role = z.enum(ROLES, { error: "Pilih peran." });
const skill = z.enum(SKILLS, { error: SKILL_REQUIRED_MESSAGE }).nullable();

/** Keahlian wajib untuk Teknisi (Lampiran C) dan dikosongkan untuk peran lain. */
function withSkillRule<T extends z.ZodType<{ role: string; skill: string | null }>>(schema: T) {
  return schema
    .refine((data) => data.role !== "technician" || data.skill !== null, {
      error: SKILL_REQUIRED_MESSAGE,
      path: ["skill"],
    })
    .transform((data) => (data.role === "technician" ? data : { ...data, skill: null }));
}

const userFields = z.object({ name, email, role, skill });

/** HAL-26 mode tambah (US-AUTH-02 AC1): password awal ikut diisi. */
export const createUserSchema = withSkillRule(userFields.extend({ password: passwordSchema }));

/** HAL-26 mode ubah: tanpa password (diatur ulang lewat MOD-12). */
export const updateUserSchema = withSkillRule(userFields.extend({ id }));

/** MOD-12 Atur ulang password (US-AUTH-02 AC5). */
export const resetPasswordSchema = z.object({ id, password: passwordSchema });

/** MOD-06 Nonaktifkan / aktifkan user (US-AUTH-02 AC3). */
export const userIdSchema = z.object({ id });

export type CreateUserInput = z.input<typeof createUserSchema>;
export type UpdateUserInput = z.input<typeof updateUserSchema>;
