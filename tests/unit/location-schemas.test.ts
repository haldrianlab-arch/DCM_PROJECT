import { describe, expect, it } from "vitest";

import {
  rackSchema,
  RACK_HEIGHT_DEFAULT,
  roomSchema,
  siteSchema,
  updateRackSchema,
} from "@/domain/schemas/locations";

const ROOM_ID = "6f1c2b8e-4a5d-4c3b-9e7f-1a2b3c4d5e6f";

function firstError(result: { success: boolean; error?: { issues: { message: string }[] } }) {
  return result.success ? undefined : result.error?.issues[0]?.message;
}

describe("US-LOC-01 validasi site dan room", () => {
  it("AC1: nama di-trim", () => {
    expect(siteSchema.parse({ name: "  Kampus Utama  " })).toEqual({ name: "Kampus Utama" });
  });

  it("AC1: nama kosong ditolak dengan pesan", () => {
    expect(firstError(siteSchema.safeParse({ name: "   " }))).toBe("Isi nama site.");
  });

  it("AC1: room wajib punya site", () => {
    expect(firstError(roomSchema.safeParse({ name: "Ruang Server", siteId: "" }))).toBe(
      "Pilih site.",
    );
  });
});

describe("US-RAK-01 validasi rack", () => {
  const valid = { name: "RK-A01", roomId: ROOM_ID, heightU: 42, powerCapacityW: null };

  it("AC1: tinggi bawaan 42U", () => {
    expect(RACK_HEIGHT_DEFAULT).toBe(42);
    expect(rackSchema.parse(valid)).toEqual(valid);
  });

  it.each([0, 61, 41.5])("AC1: tinggi %s ditolak (1 sampai 60U, bilangan bulat)", (heightU) => {
    expect(firstError(rackSchema.safeParse({ ...valid, heightU }))).toBe(
      "Tinggi harus 1 sampai 60U.",
    );
  });

  it.each([1, 60])("AC1: tinggi %s diterima", (heightU) => {
    expect(rackSchema.safeParse({ ...valid, heightU }).success).toBe(true);
  });

  it("AC1: tinggi kosong ditolak", () => {
    expect(firstError(rackSchema.safeParse({ ...valid, heightU: null }))).toBe("Isi tinggi rack.");
  });

  it("AC1: room wajib", () => {
    expect(firstError(rackSchema.safeParse({ ...valid, roomId: "" }))).toBe("Pilih room.");
  });

  it("mode ubah wajib membawa id yang sah", () => {
    expect(updateRackSchema.safeParse({ ...valid, id: "bukan-uuid" }).success).toBe(false);
    expect(updateRackSchema.safeParse({ ...valid, id: ROOM_ID }).success).toBe(true);
  });
});

describe("US-RAK-03 kapasitas daya rack (opsional)", () => {
  const valid = { name: "RK-A01", roomId: ROOM_ID, heightU: 42 };

  it("AC3: boleh kosong", () => {
    expect(rackSchema.safeParse({ ...valid, powerCapacityW: null }).success).toBe(true);
  });

  it("AC1: 5.000 W diterima", () => {
    expect(rackSchema.safeParse({ ...valid, powerCapacityW: 5000 }).success).toBe(true);
  });

  it.each([0, -100, 12.5, Number.NaN])("AC1: kapasitas %s ditolak", (powerCapacityW) => {
    expect(firstError(rackSchema.safeParse({ ...valid, powerCapacityW }))).toBe(
      "Kapasitas daya harus lebih dari 0 W. Kosongkan bila tidak diketahui.",
    );
  });
});
