import { describe, expect, it } from "vitest";

import {
  duplicateModelDraft,
  duplicateNameIndexes,
  isSpecLocked,
  normalizeModelSpec,
  normalizePortTemplate,
  specChangeBlocked,
  type ModelDraft,
} from "@/domain/catalog-rules";

describe("US-CAT-02 aturan model dan port template", () => {
  it("AC3: nama port ganda di model yang sama ditandai di baris berikutnya", () => {
    expect(duplicateNameIndexes(["eth0", "eth1", "PSU1", "PSU1"])).toEqual([3]);
    expect(duplicateNameIndexes(["a", "b", "a", "a"])).toEqual([2, 3]);
    expect(duplicateNameIndexes(["eth0", "eth1"])).toEqual([]);
  });

  it("AC3: pembandingan setelah di-trim dan peka huruf besar-kecil, sama dengan database", () => {
    expect(duplicateNameIndexes(["eth0", " eth0 "])).toEqual([1]);
    expect(duplicateNameIndexes(["eth0", "ETH0"])).toEqual([]);
    expect(duplicateNameIndexes(["", ""])).toEqual([]);
  });

  it("AC1: model 0U selalu disimpan bukan full-depth (Lampiran C)", () => {
    expect(normalizeModelSpec({ heightU: 0, fullDepth: true })).toEqual({
      heightU: 0,
      fullDepth: false,
    });
    expect(normalizeModelSpec({ heightU: 2, fullDepth: true })).toEqual({
      heightU: 2,
      fullDepth: true,
    });
  });

  it("AC2: uplink hanya untuk port data (BR-22); konektor kosong menjadi null", () => {
    expect(
      normalizePortTemplate({ name: "PSU1", kind: "power_inlet", connector: " ", isUplink: true }),
    ).toEqual({ name: "PSU1", kind: "power_inlet", connector: null, isUplink: false });
    expect(
      normalizePortTemplate({ name: "eth0", kind: "data", connector: " RJ45 ", isUplink: true }),
    ).toEqual({ name: "eth0", kind: "data", connector: "RJ45", isUplink: true });
  });

  it("AC6: tinggi dan full-depth model yang dipakai device terkunci", () => {
    const before = { heightU: 2, fullDepth: true };
    expect(isSpecLocked(0)).toBe(false);
    expect(isSpecLocked(8)).toBe(true);
    expect(specChangeBlocked(before, { heightU: 1, fullDepth: true }, 8)).toBe(true);
    expect(specChangeBlocked(before, { heightU: 2, fullDepth: false }, 8)).toBe(true);
    expect(specChangeBlocked(before, { heightU: 2, fullDepth: true }, 8)).toBe(false);
  });

  it("AC6: model tanpa device bebas diubah", () => {
    expect(
      specChangeBlocked({ heightU: 2, fullDepth: true }, { heightU: 1, fullDepth: false }, 0),
    ).toBe(false);
  });

  it("AC6: model 0U yang dipakai tidak dianggap berubah hanya karena isian full-depth", () => {
    expect(
      specChangeBlocked({ heightU: 0, fullDepth: false }, { heightU: 0, fullDepth: true }, 3),
    ).toBe(false);
  });
});

describe("US-CAT-03 duplikat model", () => {
  const model: ModelDraft = {
    manufacturerId: "m1",
    name: "PowerEdge R650",
    heightU: 1,
    fullDepth: true,
    maxPowerW: 800,
    portTemplates: [
      { name: "eth0", kind: "data", connector: "RJ45", isUplink: true },
      { name: "PSU1", kind: "power_inlet", connector: "C14", isUplink: false },
    ],
  };

  it("AC2: salinan spesifikasi dan port template, nama diberi akhiran (salinan)", () => {
    const draft = duplicateModelDraft(model);
    expect(draft).toEqual({ ...model, name: "PowerEdge R650 (salinan)" });
  });

  it("AC2: salinan tidak berbagi objek dengan model asal", () => {
    const draft = duplicateModelDraft(model);
    draft.portTemplates[0].name = "ubah";
    expect(model.portTemplates[0].name).toBe("eth0");
  });
});
