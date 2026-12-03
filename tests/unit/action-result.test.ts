import { describe, expect, it } from "vitest";
import { z } from "zod";

import { fail, ok, validationFailure } from "@/server/actions/result";

describe("hasil server action (tech.md §7)", () => {
  it("ok dan fail berbentuk { ok } tanpa melempar error", () => {
    expect(ok({ id: "a" })).toEqual({ ok: true, data: { id: "a" } });
    expect(fail("conflict", "Nama sudah dipakai.")).toEqual({
      ok: false,
      code: "conflict",
      message: "Nama sudah dipakai.",
    });
  });

  it("kolom datar memakai nama kolomnya; pesan pertama per kolom yang dipakai", () => {
    const schema = z.object({ name: z.string().min(1, { error: "Isi nama." }).min(3) });
    const result = schema.safeParse({ name: "" });
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(validationFailure(result.error)).toEqual({
      ok: false,
      code: "validation",
      message: "Periksa kembali isian yang ditandai.",
      fieldErrors: { name: "Isi nama." },
    });
  });

  it("baris dalam daftar memakai path lengkap, sama dengan nama field form (portTemplates.1.name)", () => {
    const schema = z.object({
      portTemplates: z.array(z.object({ name: z.string().min(1, { error: "Isi nama port." }) })),
    });
    const result = schema.safeParse({ portTemplates: [{ name: "eth0" }, { name: "" }] });
    if (result.success) throw new Error("seharusnya gagal");
    expect(validationFailure(result.error).fieldErrors).toEqual({
      "portTemplates.1.name": "Isi nama port.",
    });
  });
});
