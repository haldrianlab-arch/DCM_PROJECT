import { describe, expect, it } from "vitest";

import {
  checkPlacement,
  highestOccupiedU,
  occupiedFaces,
  occupiedRange,
  rackUsage,
  type PlacedOccupant,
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

const placed = (deviceId: string, overrides: Partial<RackOccupant>): PlacedOccupant => ({
  deviceId,
  ...device(overrides),
});

describe("US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1)", () => {
  const halfRearU10 = placed("half-rear", { positionU: 10, face: "rear" });
  const fullU10 = placed("full", { positionU: 10, fullDepth: true });

  it("AC1: U10 sisi depan kosong → device half-depth 1U di U10 depan berhasil", () => {
    expect(checkPlacement(42, device({ positionU: 10 }), [])).toEqual({ ok: true });
  });

  it("AC2: full-depth di U10 → device apa pun di U10 sisi mana pun ditolak, menyebut device-nya", () => {
    const collision = { ok: false, reason: "collision", withDeviceIds: ["full"] };
    expect(checkPlacement(42, device({ positionU: 10, face: "front" }), [fullU10])).toEqual(
      collision,
    );
    expect(checkPlacement(42, device({ positionU: 10, face: "rear" }), [fullU10])).toEqual(
      collision,
    );
    expect(checkPlacement(42, device({ positionU: 10, fullDepth: true }), [fullU10])).toEqual(
      collision,
    );
  });

  it("AC2: full-depth yang dipasang dari sisi belakang juga menahan sisi depan", () => {
    const fullFromRear = placed("full-rear", { positionU: 10, fullDepth: true, face: "rear" });
    expect(checkPlacement(42, device({ positionU: 10, face: "front" }), [fullFromRear])).toEqual({
      ok: false,
      reason: "collision",
      withDeviceIds: ["full-rear"],
    });
  });

  it("AC3: half-depth di U10 belakang → half-depth di U10 depan berhasil", () => {
    expect(checkPlacement(42, device({ positionU: 10, face: "front" }), [halfRearU10])).toEqual({
      ok: true,
    });
  });

  it("AC3: half-depth di U10 belakang → half-depth lain di U10 belakang ditolak", () => {
    expect(checkPlacement(42, device({ positionU: 10, face: "rear" }), [halfRearU10])).toEqual({
      ok: false,
      reason: "collision",
      withDeviceIds: ["half-rear"],
    });
  });

  it("AC4: half-depth di U10 belakang → full-depth di U10 ditolak (dari sisi depan maupun belakang)", () => {
    for (const face of ["front", "rear"] as const) {
      expect(
        checkPlacement(42, device({ positionU: 10, fullDepth: true, face }), [halfRearU10]),
      ).toEqual({ ok: false, reason: "collision", withDeviceIds: ["half-rear"] });
    }
  });

  it("AC5: rack 42U → device 2U di U42 ditolak karena melebihi tinggi rack", () => {
    expect(checkPlacement(42, device({ positionU: 42, heightU: 2 }), [])).toEqual({
      ok: false,
      reason: "over_height",
      withDeviceIds: [],
    });
  });

  it("AC5: device 2U di U41 (U teratas = U42) masih muat; device 1U di U42 juga muat", () => {
    expect(checkPlacement(42, device({ positionU: 41, heightU: 2 }), [])).toEqual({ ok: true });
    expect(checkPlacement(42, device({ positionU: 42 }), [])).toEqual({ ok: true });
  });

  it("AC5: device lebih tinggi dari rack ditolak di posisi mana pun", () => {
    expect(checkPlacement(4, device({ positionU: 1, heightU: 6 }), [])).toMatchObject({
      ok: false,
      reason: "over_height",
    });
  });

  it("BR-02: posisi di bawah U1 ditolak; U1 sendiri berhasil", () => {
    expect(checkPlacement(42, device({ positionU: 0 }), [])).toMatchObject({
      ok: false,
      reason: "below_1",
    });
    expect(checkPlacement(42, device({ positionU: -3, heightU: 2 }), [])).toMatchObject({
      reason: "below_1",
    });
    expect(checkPlacement(42, device({ positionU: 1, heightU: 2 }), [])).toEqual({ ok: true });
  });

  it("AC7: device 2U di U5 menempati U5 dan U6, jadi bertabrakan dengan device di U6 tetapi tidak di U7 atau U4", () => {
    const candidate = device({ positionU: 5, heightU: 2 });
    expect(checkPlacement(42, candidate, [placed("u6", { positionU: 6 })])).toMatchObject({
      reason: "collision",
      withDeviceIds: ["u6"],
    });
    expect(
      checkPlacement(42, candidate, [
        placed("u7", { positionU: 7 }),
        placed("u4", { positionU: 4 }),
      ]),
    ).toEqual({ ok: true });
  });

  it("irisan sebagian dari bawah dan dari atas sama-sama ditolak", () => {
    const existing = placed("2u-at-20", { positionU: 20, heightU: 2 });
    expect(checkPlacement(42, device({ positionU: 19, heightU: 2 }), [existing])).toMatchObject({
      reason: "collision",
    });
    expect(checkPlacement(42, device({ positionU: 21, heightU: 3 }), [existing])).toMatchObject({
      reason: "collision",
    });
    expect(checkPlacement(42, device({ positionU: 22, heightU: 3 }), [existing])).toEqual({
      ok: true,
    });
    expect(checkPlacement(42, device({ positionU: 18, heightU: 2 }), [existing])).toEqual({
      ok: true,
    });
  });

  it("device 4U yang menutupi dua device 1U menyebut keduanya", () => {
    const result = checkPlacement(42, device({ positionU: 10, heightU: 4, fullDepth: true }), [
      placed("a", { positionU: 11 }),
      placed("b", { positionU: 13, face: "rear" }),
      placed("c", { positionU: 14 }),
    ]);
    expect(result).toEqual({ ok: false, reason: "collision", withDeviceIds: ["a", "b"] });
  });

  it("AC9: device yang dipindah tidak bertabrakan dengan posisi lamanya sendiri (tidak ada di `others`)", () => {
    // Device 2U di U10-U11 digeser satu U ke atas (U11-U12): beririsan dengan posisi lama.
    const others = [placed("neighbour", { positionU: 20 })];
    expect(
      checkPlacement(42, device({ positionU: 11, heightU: 2, fullDepth: true }), others),
    ).toEqual({
      ok: true,
    });
  });

  it("AC9: aturan AC2-AC5 tetap berlaku saat memindah device", () => {
    const others = [fullU10];
    expect(checkPlacement(42, device({ positionU: 9, heightU: 2 }), others)).toMatchObject({
      reason: "collision",
    });
    expect(checkPlacement(42, device({ positionU: 42, heightU: 2 }), others)).toMatchObject({
      reason: "over_height",
    });
  });

  it("AC6, BR-04: device 0U tidak diperiksa posisinya dan tidak menahan device lain", () => {
    expect(checkPlacement(42, device({ positionU: 10, heightU: 0 }), [fullU10])).toEqual({
      ok: true,
    });
    expect(
      checkPlacement(42, device({ positionU: 10 }), [placed("pdu", { positionU: 10, heightU: 0 })]),
    ).toEqual({ ok: true });
  });

  it("batas rack dicek lebih dulu daripada tabrakan", () => {
    expect(
      checkPlacement(42, device({ positionU: 42, heightU: 2 }), [placed("top", { positionU: 42 })]),
    ).toMatchObject({ reason: "over_height" });
  });
});
