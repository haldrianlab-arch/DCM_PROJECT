import { describe, expect, it } from "vitest";
import type { z } from "zod";

import {
  assignTechnicianSchema,
  cancelWoSchema,
  completeWoSchema,
  createWoSchema,
  toggleWoItemSchema,
  WO_ITEMS_MAX,
  WO_TEXT_MAX,
  WO_TITLE_MAX,
} from "@/domain/schemas/work-orders";

/** Skema work order (PRD Lampiran C Work order; US-WO-02 s.d. US-WO-04; PR 10 P5 nomor 6). */

const DEVICE = "11111111-1111-4111-8111-111111111111";
const TECH = "22222222-2222-4222-8222-222222222222";
const WO = "33333333-3333-4333-8333-333333333333";

const valid = {
  title: "  Disk 7 stor-01 predictive failure ",
  deviceId: DEVICE,
  problem: " Controller melaporkan predictive failure. ",
  due: "2026-10-10",
  technicianId: TECH,
  items: [{ text: " Ganti disk 7 " }],
};

function errorsOf(input: unknown, schema: z.ZodType = createWoSchema) {
  const result = schema.safeParse(input);
  const errors: Record<string, string> = {};
  if (result.success) return errors;
  for (const issue of result.error.issues) errors[issue.path.join(".")] ??= issue.message;
  return errors;
}

describe("skema WO korektif (US-WO-02 AC1, AC2)", () => {
  it("isian lengkap diterima; teks dipangkas", () => {
    const result = createWoSchema.parse(valid);
    expect(result.title).toBe("Disk 7 stor-01 predictive failure");
    expect(result.problem).toBe("Controller melaporkan predictive failure.");
    expect(result.items).toEqual([{ text: "Ganti disk 7" }]);
    expect(result.technicianId).toBe(TECH);
  });

  it("teknisi kosong dari form disimpan sebagai null (US-WO-03: teknisi opsional)", () => {
    expect(createWoSchema.parse({ ...valid, technicianId: "" }).technicianId).toBeNull();
    expect(createWoSchema.parse({ ...valid, technicianId: null }).technicianId).toBeNull();
  });

  it("US-WO-02 AC2: checklist boleh kosong", () => {
    expect(createWoSchema.parse({ ...valid, items: [] }).items).toEqual([]);
  });

  it("kolom wajib kosong memberi pesan per kolom", () => {
    expect(
      errorsOf({ title: " ", deviceId: "", problem: "", due: "", technicianId: "", items: [] }),
    ).toEqual({
      title: "Isi judul.",
      deviceId: "Pilih device.",
      problem: "Isi deskripsi masalah.",
      due: "Isi tenggat.",
    });
  });

  it("tenggat harus tanggal yang ada", () => {
    expect(errorsOf({ ...valid, due: "2026-02-30" }).due).toBe("Tanggal tidak valid.");
  });

  it("batas panjang judul dan deskripsi masalah", () => {
    expect(errorsOf({ ...valid, title: "x".repeat(WO_TITLE_MAX) })).toEqual({});
    expect(errorsOf({ ...valid, title: "x".repeat(WO_TITLE_MAX + 1) }).title).toBe(
      "Judul paling panjang 120 karakter.",
    );
    expect(errorsOf({ ...valid, problem: "x".repeat(WO_TEXT_MAX + 1) }).problem).toBe(
      "Deskripsi masalah paling panjang 2.000 karakter.",
    );
  });

  it("checklist paling banyak 30 item dan setiap item berisi", () => {
    const items = (n: number) => Array.from({ length: n }, (_, i) => ({ text: `Langkah ${i}` }));
    expect(errorsOf({ ...valid, items: items(WO_ITEMS_MAX) })).toEqual({});
    expect(errorsOf({ ...valid, items: items(WO_ITEMS_MAX + 1) }).items).toBe(
      "Checklist paling banyak 30 item.",
    );
    expect(errorsOf({ ...valid, items: [{ text: "  " }] })["items.0.text"]).toBe("Isi teks item.");
  });

  it("teknisi yang bukan id dari daftar ditolak", () => {
    expect(errorsOf({ ...valid, technicianId: "rina" }).technicianId).toBe(
      "Pilih teknisi dari daftar.",
    );
  });
});

describe("skema aksi WO (US-WO-03, US-WO-04)", () => {
  it("P5 nomor 3: MOD-08 tidak dapat mengosongkan teknisi", () => {
    expect(errorsOf({ id: WO, technicianId: "" }, assignTechnicianSchema).technicianId).toBe(
      "Pilih teknisi.",
    );
    expect(errorsOf({ id: WO, technicianId: TECH }, assignTechnicianSchema)).toEqual({});
  });

  it("US-WO-04 AC4: catatan hasil wajib dan paling panjang 2.000 karakter", () => {
    expect(errorsOf({ id: WO, resultNote: "  " }, completeWoSchema).resultNote).toBe(
      "Isi catatan hasil.",
    );
    expect(
      errorsOf({ id: WO, resultNote: "x".repeat(WO_TEXT_MAX + 1) }, completeWoSchema).resultNote,
    ).toBe("Catatan hasil paling panjang 2.000 karakter.");
  });

  it("US-WO-04 AC1: alasan pembatalan wajib", () => {
    expect(errorsOf({ id: WO, reason: "" }, cancelWoSchema).reason).toBe("Isi alasan pembatalan.");
    expect(cancelWoSchema.parse({ id: WO, reason: " Duplikat " }).reason).toBe("Duplikat");
  });

  it("centang item butuh id WO, id item, dan nilai ya/tidak", () => {
    expect(toggleWoItemSchema.safeParse({ id: WO, itemId: DEVICE, done: true }).success).toBe(true);
    expect(errorsOf({ id: WO, itemId: "x", done: "ya" }, toggleWoItemSchema)).toEqual({
      itemId: "Item checklist tidak ditemukan.",
      done: expect.any(String),
    });
  });
});
