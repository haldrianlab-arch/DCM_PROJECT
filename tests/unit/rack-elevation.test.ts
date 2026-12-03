import { describe, expect, it } from "vitest";

import { elevationLayout, type ElevationDevice } from "@/domain/rack-elevation";

const device = (overrides: Partial<ElevationDevice> & { id: string }): ElevationDevice => ({
  positionU: 1,
  heightU: 1,
  fullDepth: false,
  face: "front",
  ...overrides,
});

describe("US-RAK-02 susunan elevation rack (KOM-32)", () => {
  it("AC1: nomor U dari U tertinggi ke U1", () => {
    const layout = elevationLayout(42, []);
    expect(layout.units).toHaveLength(42);
    expect(layout.units[0]).toBe(42);
    expect(layout.units.at(-1)).toBe(1);
  });

  it("AC1: rack kosong → semua slot kosong di kedua sisi", () => {
    const layout = elevationLayout(4, []);
    expect(layout.front.emptyUnits).toEqual([4, 3, 2, 1]);
    expect(layout.rear.emptyUnits).toEqual([4, 3, 2, 1]);
    expect(layout.front.blocks).toEqual([]);
  });

  it("AC1: device 2U di U39 menjadi satu blok U39-U40", () => {
    const layout = elevationLayout(42, [device({ id: "srv", positionU: 39, heightU: 2 })]);
    expect(layout.front.blocks).toEqual([{ deviceId: "srv", top: 40, bottom: 39, ghost: false }]);
    expect(layout.front.emptyUnits).not.toContain(39);
    expect(layout.front.emptyUnits).not.toContain(40);
  });

  it("AC2: full-depth tampil di kedua kolom; sisi lain berarsir (ghost)", () => {
    const layout = elevationLayout(42, [
      device({ id: "srv", positionU: 10, heightU: 2, fullDepth: true, face: "front" }),
    ]);
    expect(layout.front.blocks).toEqual([{ deviceId: "srv", top: 11, bottom: 10, ghost: false }]);
    expect(layout.rear.blocks).toEqual([{ deviceId: "srv", top: 11, bottom: 10, ghost: true }]);
  });

  it("AC2: half-depth hanya tampil di kolom sisinya", () => {
    const layout = elevationLayout(42, [device({ id: "tor", positionU: 42, face: "rear" })]);
    expect(layout.rear.blocks).toEqual([{ deviceId: "tor", top: 42, bottom: 42, ghost: false }]);
    expect(layout.front.blocks).toEqual([]);
    expect(layout.front.emptyUnits).toContain(42);
  });

  it("AC2: blok diurutkan dari U tertinggi", () => {
    const layout = elevationLayout(42, [
      device({ id: "bawah", positionU: 2 }),
      device({ id: "atas", positionU: 30 }),
    ]);
    expect(layout.front.blocks.map((b) => b.deviceId)).toEqual(["atas", "bawah"]);
  });

  it("AC4: device 0U masuk daftar terpisah, tidak menjadi blok", () => {
    const layout = elevationLayout(42, [
      device({ id: "pdu-a", heightU: 0, positionU: null, face: null }),
      device({ id: "pdu-b", heightU: 0, positionU: null, face: null }),
    ]);
    expect(layout.zeroU).toEqual(["pdu-a", "pdu-b"]);
    expect(layout.front.blocks).toEqual([]);
    expect(layout.rear.blocks).toEqual([]);
  });
});
