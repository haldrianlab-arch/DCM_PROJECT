import { describe, expect, it } from "vitest";

import { INACTIVE_PLACEMENT_MESSAGE } from "@/domain/device-messages";
import {
  changeDeviceStatusSchema,
  deviceSchema,
  updateDeviceSchema,
  type DeviceFormValues,
} from "@/domain/schemas/devices";

const MODEL = "11111111-1111-4111-8111-111111111111";
const FUNCTION = "22222222-2222-4222-8222-222222222222";
const ROOM = "33333333-3333-4333-8333-333333333333";
const RACK = "44444444-4444-4444-8444-444444444444";
const DEVICE = "55555555-5555-4555-8555-555555555555";

const base: DeviceFormValues = {
  name: " srv-app-04 ",
  modelId: MODEL,
  functionId: FUNCTION,
  serial: "",
  status: "active",
  roomId: ROOM,
  rackId: RACK,
  face: "front",
  positionU: 10,
  purchaseDate: "",
  vendor: "  ",
  warrantyEnd: null,
};

const issues = (result: {
  success: boolean;
  error?: { issues: { path: PropertyKey[]; message: string }[] };
}) => Object.fromEntries((result.error?.issues ?? []).map((i) => [i.path.join("."), i.message]));

describe("US-DEV-01 validasi device (PRD Lampiran C)", () => {
  it("AC1: field wajib terisi → lolos; nama di-trim", () => {
    const result = deviceSchema.parse(base);
    expect(result.name).toBe("srv-app-04");
  });

  it("AC1: nama, model, dan device function wajib", () => {
    const result = deviceSchema.safeParse({ ...base, name: " ", modelId: "", functionId: "" });
    expect(issues(result)).toMatchObject({
      name: "Isi nama device.",
      modelId: "Pilih model.",
      functionId: "Pilih device function.",
    });
  });

  it("AC3, AC5: serial, vendor, dan tanggal opsional; kosong disimpan null", () => {
    const result = deviceSchema.parse(base);
    expect(result.serial).toBeNull();
    expect(result.vendor).toBeNull();
    expect(result.purchaseDate).toBeNull();
    expect(result.warrantyEnd).toBeNull();
  });

  it("AC5: tanggal harus YYYY-MM-DD yang ada", () => {
    expect(deviceSchema.parse({ ...base, warrantyEnd: "2029-09-01" }).warrantyEnd).toBe(
      "2029-09-01",
    );
    expect(issues(deviceSchema.safeParse({ ...base, purchaseDate: "2026-02-30" }))).toMatchObject({
      purchaseDate: "Tanggal tidak valid.",
    });
  });

  it("AC4: asset tag tidak diterima skema mana pun (diisi sistem)", () => {
    const created = deviceSchema.parse({ ...base, assetTag: "DCM-9999" });
    expect(created).not.toHaveProperty("assetTag");
    const updated = updateDeviceSchema.parse({ ...base, id: DEVICE, assetTag: "DCM-9999" });
    expect(updated).not.toHaveProperty("assetTag");
  });

  it("model tidak dapat diubah: skema ubah tidak membawa model", () => {
    const updated = updateDeviceSchema.parse({ ...base, id: DEVICE });
    expect(updated).not.toHaveProperty("modelId");
  });
});

describe("US-DEV-03 penempatan menurut status (BR-05)", () => {
  it("AC1: status hanya Stok, Aktif, atau Pensiun; Maintenance tidak dapat dipilih (AC4)", () => {
    expect(issues(deviceSchema.safeParse({ ...base, status: "maintenance" }))).toMatchObject({
      status: "Pilih status.",
    });
  });

  it("BR-05: Aktif wajib punya room", () => {
    expect(
      issues(
        deviceSchema.safeParse({
          ...base,
          roomId: null,
          rackId: null,
          face: null,
          positionU: null,
        }),
      ),
    ).toMatchObject({ roomId: "Pilih room." });
  });

  it("US-DEV-02 AC8: Aktif tanpa rack boleh", () => {
    expect(
      deviceSchema.safeParse({ ...base, rackId: null, face: null, positionU: null }).success,
    ).toBe(true);
  });

  it("AC2: Stok atau Pensiun dengan penempatan ditolak", () => {
    for (const status of ["stock", "retired"] as const) {
      expect(issues(deviceSchema.safeParse({ ...base, status }))).toMatchObject({
        roomId: INACTIVE_PLACEMENT_MESSAGE,
      });
    }
  });

  it("AC2: Stok tanpa penempatan lolos", () => {
    const stock = {
      ...base,
      status: "stock" as const,
      roomId: null,
      rackId: null,
      face: null,
      positionU: null,
    };
    expect(deviceSchema.safeParse(stock).success).toBe(true);
  });

  it("posisi U bilangan bulat minimal U1", () => {
    expect(issues(deviceSchema.safeParse({ ...base, positionU: 0 }))).toMatchObject({
      positionU: "Posisi U paling rendah adalah U1.",
    });
  });

  it("AC3: pindah status dari detail hanya ke Stok atau Pensiun", () => {
    expect(changeDeviceStatusSchema.safeParse({ id: DEVICE, status: "retired" }).success).toBe(
      true,
    );
    expect(changeDeviceStatusSchema.safeParse({ id: DEVICE, status: "active" }).success).toBe(
      false,
    );
  });
});
