/**
 * Skema ganti password sendiri (HAL-31 Akun saya, US-AUTH-04). Satu skema dipakai form di
 * browser dan server action `changeOwnPassword` yang selalu memvalidasi ulang (tech.md §7).
 *
 * Murni: tanpa database, Next.js, atau React.
 */
import { z } from "zod";

import {
  CONFIRM_PASSWORD_REQUIRED_MESSAGE,
  CURRENT_PASSWORD_REQUIRED_MESSAGE,
  PASSWORD_MISMATCH_MESSAGE,
} from "../user-messages";
import { passwordSchema } from "./users";

/**
 * Password lama cukup tidak kosong (kebenarannya dicek server terhadap hash); password baru
 * 8-128 karakter seperti MOD-12; ulangi password baru harus sama (US-AUTH-04 AC2).
 */
export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string({ error: CURRENT_PASSWORD_REQUIRED_MESSAGE })
      .min(1, { error: CURRENT_PASSWORD_REQUIRED_MESSAGE }),
    newPassword: passwordSchema,
    confirmPassword: z
      .string({ error: CONFIRM_PASSWORD_REQUIRED_MESSAGE })
      .min(1, { error: CONFIRM_PASSWORD_REQUIRED_MESSAGE }),
  })
  // Kolom ulangi yang kosong cukup diberi pesan "Ulangi password baru." (bukan dua pesan).
  .refine((data) => data.confirmPassword === "" || data.newPassword === data.confirmPassword, {
    error: PASSWORD_MISMATCH_MESSAGE,
    path: ["confirmPassword"],
  });

export type ChangePasswordInput = z.input<typeof changePasswordSchema>;
