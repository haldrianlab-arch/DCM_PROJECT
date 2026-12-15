import { describe, expect, it } from "vitest";

import { cableSchema, deleteCableSchema, updateCableSchema } from "@/domain/schemas/cables";

/** Skema form dan action cable (PRD Lampiran C Cable; US-CAB-01 AC1). */

const PORT_A = "11111111-1111-4111-8111-111111111111";
const PORT_B = "22222222-2222-4222-8222-222222222222";
const valid = {
  portAId: PORT_A,
  portBId: PORT_B,
  label: "  C-0047 ",
  type: "cat6",
  color: "blue",
  lengthM: 1.5,
};

describe("cableSchema", () => {
  it("isian lengkap sah; label dipangkas", () => {
    const parsed = cableSchema.parse(valid);
    expect(parsed.label).toBe("C-0047");
    expect(parsed.lengthM).toBe(1.5);
  });

  it("warna dan panjang opsional (null)", () => {
    expect(cableSchema.safeParse({ ...valid, color: null, lengthM: null }).success).toBe(true);
  });

  it("port wajib dipilih dan kedua ujung harus berbeda", () => {
    const missing = cableSchema.safeParse({ ...valid, portBId: "" });
    expect(missing.error?.issues[0]).toMatchObject({ path: ["portBId"], message: "Pilih port." });
    const same = cableSchema.safeParse({ ...valid, portBId: PORT_A });
    expect(same.error?.issues[0]).toMatchObject({
      path: ["portBId"],
      message: "Pilih port lain untuk Ujung B.",
    });
  });

  it("label wajib", () => {
    const result = cableSchema.safeParse({ ...valid, label: "   " });
    expect(result.error?.issues[0].message).toBe("Isi label cable.");
  });

  it("tipe dan warna harus dari daftar", () => {
    expect(cableSchema.safeParse({ ...valid, type: "hdmi" }).error?.issues[0].message).toBe(
      "Pilih tipe cable.",
    );
    expect(cableSchema.safeParse({ ...valid, color: "ungu" }).error?.issues[0].message).toBe(
      "Pilih warna dari daftar.",
    );
  });

  it.each([
    [0, "Panjang harus lebih dari 0 m. Kosongkan bila tidak diketahui."],
    [-1, "Panjang harus lebih dari 0 m. Kosongkan bila tidak diketahui."],
    [10000, "Panjang paling banyak 9.999,99 m."],
    [1.255, "Panjang paling banyak dua angka di belakang koma."],
  ])("panjang %s ditolak", (lengthM, message) => {
    expect(cableSchema.safeParse({ ...valid, lengthM }).error?.issues[0].message).toBe(message);
  });

  it("panjang dua desimal diterima", () => {
    expect(cableSchema.safeParse({ ...valid, lengthM: 0.15 }).success).toBe(true);
    expect(cableSchema.safeParse({ ...valid, lengthM: 9999.99 }).success).toBe(true);
  });
});

describe("skema ubah dan lepas", () => {
  const ID = "33333333-3333-4333-8333-333333333333";

  it("ubah memerlukan id dan aturan yang sama", () => {
    expect(updateCableSchema.safeParse({ ...valid, id: ID }).success).toBe(true);
    expect(updateCableSchema.safeParse(valid).success).toBe(false);
    expect(updateCableSchema.safeParse({ ...valid, id: ID, portBId: PORT_A }).success).toBe(false);
  });

  it("lepas hanya memerlukan id", () => {
    expect(deleteCableSchema.safeParse({ id: ID }).success).toBe(true);
    expect(deleteCableSchema.safeParse({ id: "x" }).success).toBe(false);
  });
});
