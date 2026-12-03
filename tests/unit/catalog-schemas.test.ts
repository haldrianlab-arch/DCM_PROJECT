import { describe, expect, it } from "vitest";

import {
  deviceFunctionSchema,
  manufacturerSchema,
  modelSchema,
  updateModelSchema,
} from "@/domain/schemas/catalog";

const MANUFACTURER_ID = "6f1c2b8e-4a5d-4c3b-9e7f-1a2b3c4d5e6f";

type Issue = { message: string; path: PropertyKey[] };
function issues(result: { success: boolean; error?: { issues: Issue[] } }) {
  return result.success ? [] : (result.error?.issues ?? []);
}
const firstError = (result: Parameters<typeof issues>[0]) => issues(result)[0]?.message;

const port = (name: string, kind: "data" | "power_inlet" | "power_outlet" = "data") => ({
  name,
  kind,
  connector: null,
  isUplink: false,
});

const model = (overrides: Record<string, unknown> = {}) => ({
  manufacturerId: MANUFACTURER_ID,
  name: "PowerEdge R650",
  heightU: 1,
  fullDepth: true,
  maxPowerW: 800,
  portTemplates: [port("eth0"), port("PSU1", "power_inlet")],
  ...overrides,
});

describe("US-CAT-01 validasi manufacturer dan device function", () => {
  it("nama di-trim; nama kosong ditolak dengan pesan", () => {
    expect(manufacturerSchema.parse({ name: "  Dell " })).toEqual({ name: "Dell" });
    expect(firstError(manufacturerSchema.safeParse({ name: " " }))).toBe("Isi nama manufacturer.");
    expect(firstError(deviceFunctionSchema.safeParse({ name: "", category: "it" }))).toBe(
      "Isi nama device function.",
    );
  });

  it("AC1: device function wajib memilih kategori IT atau Fasilitas", () => {
    expect(firstError(deviceFunctionSchema.safeParse({ name: "Genset" }))).toBe("Pilih kategori.");
    expect(firstError(deviceFunctionSchema.safeParse({ name: "Genset", category: "" }))).toBe(
      "Pilih kategori.",
    );
    expect(deviceFunctionSchema.parse({ name: "Genset", category: "facility" })).toEqual({
      name: "Genset",
      category: "facility",
    });
  });
});

describe("US-CAT-02 validasi model", () => {
  it("AC1: model dengan manufacturer, nama, tinggi, full-depth, dan daya tersimpan", () => {
    expect(modelSchema.parse(model())).toMatchObject({
      manufacturerId: MANUFACTURER_ID,
      name: "PowerEdge R650",
      heightU: 1,
      fullDepth: true,
      maxPowerW: 800,
    });
  });

  it("AC1: tinggi 0 sampai 60U, bilangan bulat; 0U disimpan bukan full-depth", () => {
    expect(firstError(modelSchema.safeParse(model({ heightU: 61 })))).toBe(
      "Tinggi harus 0 sampai 60U.",
    );
    expect(firstError(modelSchema.safeParse(model({ heightU: -1 })))).toBe(
      "Tinggi harus 0 sampai 60U.",
    );
    expect(firstError(modelSchema.safeParse(model({ heightU: 1.5 })))).toBe(
      "Tinggi harus 0 sampai 60U.",
    );
    expect(modelSchema.parse(model({ heightU: 0, fullDepth: true })).fullDepth).toBe(false);
  });

  it("AC1: daya maksimum opsional dan tidak negatif", () => {
    expect(modelSchema.parse(model({ maxPowerW: null })).maxPowerW).toBeNull();
    expect(firstError(modelSchema.safeParse(model({ maxPowerW: -5 })))).toBe(
      "Daya maksimum tidak boleh negatif. Kosongkan bila tidak diketahui.",
    );
  });

  it("AC1: manufacturer dan nama wajib", () => {
    expect(firstError(modelSchema.safeParse(model({ manufacturerId: "" })))).toBe(
      "Pilih manufacturer.",
    );
    expect(firstError(modelSchema.safeParse(model({ name: "  " })))).toBe("Isi nama model.");
  });

  it("AC2: port template berisi nama, jenis, dan konektor opsional", () => {
    const parsed = modelSchema.parse(
      model({
        portTemplates: [{ name: "PSU1", kind: "power_inlet", connector: "C14", isUplink: false }],
      }),
    );
    expect(parsed.portTemplates).toEqual([
      { name: "PSU1", kind: "power_inlet", connector: "C14", isUplink: false },
    ]);
    expect(firstError(modelSchema.safeParse(model({ portTemplates: [port(" ")] })))).toBe(
      "Isi nama port.",
    );
  });

  it("AC2: uplink pada port daya diabaikan (BR-22)", () => {
    const parsed = modelSchema.parse(
      model({
        portTemplates: [{ name: "PSU1", kind: "power_inlet", connector: null, isUplink: true }],
      }),
    );
    expect(parsed.portTemplates[0].isUplink).toBe(false);
  });

  it("AC2: model tanpa port template boleh", () => {
    expect(modelSchema.parse(model({ portTemplates: [] })).portTemplates).toEqual([]);
  });

  it("AC3: nama port ganda ditolak di baris yang ganda", () => {
    const result = modelSchema.safeParse(
      model({ portTemplates: [port("eth0"), port("eth1"), port("eth0")] }),
    );
    expect(issues(result)).toEqual([
      expect.objectContaining({
        path: ["portTemplates", 2, "name"],
        message: "Nama sudah dipakai di model ini.",
      }),
    ]);
  });

  it("skema ubah juga memeriksa nama port ganda dan membutuhkan id", () => {
    expect(firstError(updateModelSchema.safeParse({ ...model(), id: "bukan" }))).toBe(
      "Data tidak ditemukan.",
    );
    const result = updateModelSchema.safeParse({
      ...model({ portTemplates: [port("a"), port("a")] }),
      id: MANUFACTURER_ID,
    });
    expect(issues(result)[0]?.path).toEqual(["portTemplates", 1, "name"]);
  });
});

describe("US-CAT-03 pola rentang di skema model", () => {
  it("AC1: port[1-48] menjadi 48 port template dengan jenis dan konektor yang sama", () => {
    const parsed = modelSchema.parse(
      model({
        portTemplates: [{ name: "port[1-48]", kind: "data", connector: "RJ45", isUplink: false }],
      }),
    );
    expect(parsed.portTemplates).toHaveLength(48);
    expect(parsed.portTemplates[47]).toEqual({
      name: "port48",
      kind: "data",
      connector: "RJ45",
      isUplink: false,
    });
  });

  it("AC1: nama hasil pola yang bentrok dengan baris lain ditolak", () => {
    const result = modelSchema.safeParse(
      model({ portTemplates: [port("port2"), port("port[1-3]")] }),
    );
    expect(issues(result)[0]).toMatchObject({
      path: ["portTemplates", 2, "name"],
      message: "Nama sudah dipakai di model ini.",
    });
  });

  it("AC1: pola tidak valid dan pola terlalu besar ditolak di barisnya", () => {
    expect(
      issues(modelSchema.safeParse(model({ portTemplates: [port("port[9-1]")] })))[0],
    ).toMatchObject({
      path: ["portTemplates", 0, "name"],
      message: "Pola tidak valid. Contoh: port[1-48].",
    });
    expect(firstError(modelSchema.safeParse(model({ portTemplates: [port("p[1-300]")] })))).toBe(
      "Satu pola paling banyak 256 port.",
    );
  });
});
