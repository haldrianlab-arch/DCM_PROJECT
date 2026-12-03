import { describe, expect, it } from "vitest";

import {
  highestOccupiedU,
  occupiedFaces,
  occupiedRange,
  rackUsage,
  type RackOccupant,
} from "@/domain/rack-placement";

const device = (overrides: Partial<RackOccupant>): RackOccupant => ({
  positionU: 1,
  heightU: 1,
  fullDepth: false,
  face: "front",
  ...overrides,
});

describe("rentang U dan sisi (BR-01, BR-03)", () => {
  it("BR-01: device 2U di U5 menempati U5 dan U6", () => {
    expect(occupiedRange(5, 2)).toEqual({ bottom: 5, top: 6 });
  });

  it("BR-01: device 1U di U42 menempati U42 saja", () => {
    expect(occupiedRange(42, 1)).toEqual({ bottom: 42, top: 42 });
  });

  it("BR-03: full-depth menempati depan dan belakang, apa pun sisi pemasangannya", () => {
    expect(occupiedFaces(true, "front")).toEqual(["front", "rear"]);
    expect(occupiedFaces(true, "rear")).toEqual(["front", "rear"]);
  });

  it("BR-03: half-depth hanya menempati sisi yang dipilih", () => {
    expect(occupiedFaces(false, "front")).toEqual(["front"]);
    expect(occupiedFaces(false, "rear")).toEqual(["rear"]);
  });
});

describe("US-RAK-02 utilisasi rack dihitung per sisi (BR-04)", () => {
  it("AC3: rack kosong → 0U terpakai, 42U kosong, 0%", () => {
    expect(rackUsage(42, [])).toEqual({ usedU: 0, freeU: 42, percent: 0 });
  });

  it("AC3: device half-depth 1U dihitung 0,5U", () => {
    expect(rackUsage(42, [device({ positionU: 10 })])).toEqual({
      usedU: 0.5,
      freeU: 41.5,
      percent: 1,
    });
  });

  it("AC3: half-depth depan dan half-depth belakang di U yang sama = 1U", () => {
    const usage = rackUsage(42, [
      device({ positionU: 10, face: "front" }),
      device({ positionU: 10, face: "rear" }),
    ]);
    expect(usage.usedU).toBe(1);
  });

  it("AC3: device full-depth 2U dihitung 2U", () => {
    expect(rackUsage(42, [device({ positionU: 5, heightU: 2, fullDepth: true })]).usedU).toBe(2);
  });

  it("AC3: contoh campuran → 8,5U terpakai, 33,5U kosong, 20%", () => {
    const usage = rackUsage(42, [
      device({ positionU: 42, face: "rear" }), // switch ToR half-depth 1U → 0,5
      device({ positionU: 39, heightU: 2, fullDepth: true }), // server 2U → 2
      device({ positionU: 37, heightU: 2, fullDepth: true }), // server 2U → 2
      device({ positionU: 30, heightU: 2, fullDepth: true }), // server 2U → 2
      device({ positionU: 35, face: "front" }), // core switch half-depth → 0,5
      device({ positionU: 34, fullDepth: true }), // firewall full-depth 1U → 1
      device({ positionU: 33, face: "front" }), // half-depth depan U33 → 0,5
    ]);
    expect(usage).toEqual({ usedU: 8.5, freeU: 33.5, percent: 20 });
  });

  it("AC3: rack penuh full-depth → 100%", () => {
    expect(rackUsage(4, [device({ positionU: 1, heightU: 4, fullDepth: true })])).toEqual({
      usedU: 4,
      freeU: 0,
      percent: 100,
    });
  });

  it("BR-04: device 0U tidak dihitung dalam utilisasi", () => {
    expect(rackUsage(42, [device({ heightU: 0 })]).usedU).toBe(0);
  });

  it("BR-03: device 4U menutupi dua device 1U di sisi yang sama tidak dihitung ganda", () => {
    const usage = rackUsage(42, [
      device({ positionU: 10, heightU: 4, fullDepth: true }),
      device({ positionU: 11, face: "front" }),
      device({ positionU: 12, face: "rear" }),
    ]);
    expect(usage.usedU).toBe(4);
  });
});

describe("US-RAK-01 tinggi rack tidak boleh di bawah U tertinggi terpakai", () => {
  it("AC4: rack kosong → tidak ada batas (null)", () => {
    expect(highestOccupiedU([])).toBeNull();
  });

  it("AC4: device 2U di U39 → U tertinggi 40", () => {
    expect(
      highestOccupiedU([device({ positionU: 39, heightU: 2 }), device({ positionU: 3 })]),
    ).toBe(40);
  });

  it("AC4: device 0U tidak menentukan tinggi minimal", () => {
    expect(highestOccupiedU([device({ positionU: 1, heightU: 0 })])).toBeNull();
  });
});
