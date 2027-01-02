import { describe, expect, it } from "vitest";

import { changePasswordSchema } from "@/domain/schemas/account";

/** HAL-31 Ganti password (US-AUTH-04, rencana PR 16). */
const errorsOf = (input: Record<string, string>) => {
  const result = changePasswordSchema.safeParse(input);
  if (result.success) return {};
  return Object.fromEntries(result.error.issues.map((i) => [i.path.join("."), i.message]));
};

describe("US-AUTH-04: skema ganti password", () => {
  it("AC1: password lama terisi dan password baru sama dua kali: lolos", () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "lama-123",
        newPassword: "baru-12345",
        confirmPassword: "baru-12345",
      }).success,
    ).toBe(true);
  });

  it("AC2: dua isian password baru berbeda ditolak di kolom ulangi", () => {
    expect(
      errorsOf({
        currentPassword: "lama",
        newPassword: "baru-12345",
        confirmPassword: "baru-54321",
      }),
    ).toEqual({ confirmPassword: "Password baru tidak sama." });
  });

  it("kolom kosong dan password baru kurang dari 8 karakter ditolak dengan pesan per kolom", () => {
    expect(errorsOf({ currentPassword: "", newPassword: "pendek", confirmPassword: "" })).toEqual({
      currentPassword: "Isi password lama.",
      newPassword: "Password minimal 8 karakter.",
      confirmPassword: "Ulangi password baru.",
    });
  });
});
