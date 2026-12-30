import { describe, expect, it } from "vitest";

import {
  createPlanSchema,
  INTERVAL_MESSAGE,
  ITEMS_MIN_MESSAGE,
  PLAN_ITEMS_MAX,
  updatePlanSchema,
} from "@/domain/schemas/plans";

/** Skema maintenance plan (PRD Lampiran C; US-MP-01 AC1). */

const DEVICE = "11111111-1111-4111-8111-111111111111";
const TECH = "22222222-2222-4222-8222-222222222222";
const PLAN = "33333333-3333-4333-8333-333333333333";

const valid = {
  deviceId: DEVICE,
  title: "  Cek baterai ups-01 ",
  intervalValue: 3,
  intervalUnit: "month",
  nextDue: "2027-01-10",
  defaultTechnicianId: TECH,
  items: [{ text: " Periksa panel indikator " }, { text: "Jalankan self-test UPS" }],
};

function errorsOf(input: unknown, schema = createPlanSchema) {
  const result = schema.safeParse(input);
  const errors: Record<string, string> = {};
  if (result.success) return errors;
  // Pesan pertama tiap kolom, sama dengan `validationFailure` dan form.
  for (const issue of result.error.issues) errors[issue.path.join(".")] ??= issue.message;
  return errors;
}

describe("skema maintenance plan (US-MP-01 AC1)", () => {
  it("isian lengkap diterima; judul dan item dipangkas", () => {
    const result = createPlanSchema.parse(valid);
    expect(result.title).toBe("Cek baterai ups-01");
    expect(result.items).toEqual([
      { text: "Periksa panel indikator" },
      { text: "Jalankan self-test UPS" },
    ]);
  });

  it("teknisi bawaan opsional: kosong disimpan sebagai null", () => {
    expect(createPlanSchema.parse({ ...valid, defaultTechnicianId: "" }).defaultTechnicianId).toBe(
      null,
    );
    expect(
      createPlanSchema.parse({ ...valid, defaultTechnicianId: null }).defaultTechnicianId,
    ).toBe(null);
  });

  it("kolom wajib kosong menampilkan pesan per kolom", () => {
    expect(
      errorsOf({
        ...valid,
        deviceId: "",
        title: " ",
        intervalValue: null,
        intervalUnit: undefined,
        nextDue: "",
      }),
    ).toMatchObject({
      deviceId: "Pilih device.",
      title: "Isi judul.",
      intervalValue: "Isi interval.",
      intervalUnit: "Pilih satuan interval.",
      nextDue: "Isi tenggat.",
    });
  });

  it.each([0, -1, 1.5, 366])("interval %s ditolak (bilangan bulat 1-365)", (value) => {
    expect(errorsOf({ ...valid, intervalValue: value }).intervalValue).toBe(INTERVAL_MESSAGE);
  });

  it("interval 1 dan 365 diterima", () => {
    expect(createPlanSchema.safeParse({ ...valid, intervalValue: 1 }).success).toBe(true);
    expect(createPlanSchema.safeParse({ ...valid, intervalValue: 365 }).success).toBe(true);
  });

  it("tanggal yang tidak ada ditolak", () => {
    expect(errorsOf({ ...valid, nextDue: "2027-02-30" }).nextDue).toBe("Tanggal tidak valid.");
  });

  it("checklist minimal satu item (PRD Lampiran C)", () => {
    expect(errorsOf({ ...valid, items: [] }).items).toBe(ITEMS_MIN_MESSAGE);
  });

  it("item kosong ditolak di barisnya; batas 30 item dan 200 karakter", () => {
    expect(errorsOf({ ...valid, items: [{ text: "a" }, { text: "  " }] })["items.1.text"]).toBe(
      "Isi teks item.",
    );
    expect(errorsOf({ ...valid, items: [{ text: "x".repeat(201) }] })["items.0.text"]).toBe(
      "Teks item paling panjang 200 karakter.",
    );
    const many = Array.from({ length: PLAN_ITEMS_MAX + 1 }, (_, i) => ({ text: `item ${i}` }));
    expect(errorsOf({ ...valid, items: many }).items).toBe("Checklist paling banyak 30 item.");
  });

  it("P2: skema ubah tidak memuat device; device yang ikut terkirim dibuang", () => {
    const result = updatePlanSchema.parse({ ...valid, id: PLAN, deviceId: TECH });
    expect(result).not.toHaveProperty("deviceId");
    expect(result.id).toBe(PLAN);
  });
});
