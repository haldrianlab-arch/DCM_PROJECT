import { describe, expect, it } from "vitest";

import {
  createUserSchema,
  PASSWORD_LENGTH_MESSAGE,
  resetPasswordSchema,
  SKILL_REQUIRED_MESSAGE,
  updateUserSchema,
} from "@/domain/schemas/users";

/** Skema form dan action user (PRD Lampiran C User; US-AUTH-02 AC1, AC5). */

const ID = "11111111-1111-4111-8111-111111111111";
const valid = {
  name: "  Dimas ",
  email: "  Dimas@Kampus.AC.id ",
  password: "rahasia-123",
  role: "technician",
  skill: "both",
};

const errorOf = (
  result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } },
  field: string,
) => result.error?.issues.find((issue) => issue.path.join(".") === field)?.message;

describe("createUserSchema (US-AUTH-02 AC1)", () => {
  it("isian lengkap sah; nama dipangkas, email dipangkas dan huruf kecil", () => {
    const parsed = createUserSchema.parse(valid);
    expect(parsed.name).toBe("Dimas");
    expect(parsed.email).toBe("dimas@kampus.ac.id");
    expect(parsed.skill).toBe("both");
  });

  it("nama dan email kosong ditolak dengan pesan kolomnya", () => {
    const result = createUserSchema.safeParse({ ...valid, name: " ", email: "" });
    expect(errorOf(result, "name")).toBe("Isi nama.");
    expect(errorOf(result, "email")).toBe("Isi email.");
  });

  it("format email salah ditolak", () => {
    const result = createUserSchema.safeParse({ ...valid, email: "dimas@" });
    expect(errorOf(result, "email")).toBe("Format email tidak valid.");
  });

  it("password awal minimal 8 karakter", () => {
    const result = createUserSchema.safeParse({ ...valid, password: "1234567" });
    expect(errorOf(result, "password")).toBe(PASSWORD_LENGTH_MESSAGE);
    expect(createUserSchema.safeParse({ ...valid, password: "12345678" }).success).toBe(true);
  });

  it("peran wajib dipilih", () => {
    const result = createUserSchema.safeParse({ ...valid, role: "" });
    expect(errorOf(result, "role")).toBe("Pilih peran.");
  });

  it("Teknisi wajib punya keahlian (Lampiran C)", () => {
    const result = createUserSchema.safeParse({ ...valid, skill: null });
    expect(errorOf(result, "skill")).toBe(SKILL_REQUIRED_MESSAGE);
  });

  it.each(["admin", "viewer"])("peran %s: keahlian dikosongkan walau terisi", (role) => {
    const parsed = createUserSchema.parse({ ...valid, role, skill: "it" });
    expect(parsed.skill).toBeNull();
  });
});

describe("updateUserSchema dan resetPasswordSchema", () => {
  it("mode ubah tanpa password; id wajib uuid", () => {
    const fields = { name: valid.name, email: valid.email, role: valid.role, skill: valid.skill };
    expect(updateUserSchema.safeParse({ ...fields, id: ID }).success).toBe(true);
    expect(updateUserSchema.safeParse({ ...fields, id: "bukan-uuid" }).success).toBe(false);
  });

  it("US-AUTH-02 AC5: password baru minimal 8 karakter", () => {
    expect(resetPasswordSchema.safeParse({ id: ID, password: "pendek" }).success).toBe(false);
    expect(resetPasswordSchema.safeParse({ id: ID, password: "password-baru" }).success).toBe(true);
  });
});
