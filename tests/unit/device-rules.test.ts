import { describe, expect, it } from "vitest";

import {
  deviceDeleteBlocked,
  leavesService,
  missingPlacementFields,
  needsLeaveConfirmation,
  normalizePlacement,
  powerAfterPlacement,
  statusChangeBlockers,
  type Placement,
} from "@/domain/device-rules";

const ROOM = "room-1";
const RACK = "rack-1";
const inRack: Placement = { roomId: ROOM, rackId: RACK, face: "front", positionU: 10 };

describe("US-DEV-03 penempatan per status (BR-05)", () => {
  it("AC2: Stok dan Pensiun tidak punya penempatan", () => {
    const empty = { roomId: null, rackId: null, face: null, positionU: null };
    expect(normalizePlacement("stock", inRack, 1)).toEqual(empty);
    expect(normalizePlacement("retired", inRack, 1)).toEqual(empty);
  });

  it("Aktif di rack menyimpan room, rack, sisi, dan posisi U", () => {
    expect(normalizePlacement("active", inRack, 2)).toEqual(inRack);
  });

  it("US-DEV-02 AC6: model 0U di rack disimpan tanpa sisi dan posisi U", () => {
    expect(normalizePlacement("active", inRack, 0)).toEqual({
      roomId: ROOM,
      rackId: RACK,
      face: null,
      positionU: null,
    });
  });

  it("US-DEV-02 AC8: tanpa rack disimpan hanya dengan room (berdiri di lantai room)", () => {
    expect(normalizePlacement("active", { ...inRack, rackId: null }, 1)).toEqual({
      roomId: ROOM,
      rackId: null,
      face: null,
      positionU: null,
    });
  });

  it("sisi dan posisi U wajib bila di rack dan bukan 0U", () => {
    const blank = { ...inRack, face: null, positionU: null };
    expect(missingPlacementFields("active", blank, 1)).toEqual({
      face: "Pilih sisi.",
      positionU: "Pilih posisi U.",
    });
    expect(missingPlacementFields("active", blank, 0)).toEqual({});
    expect(missingPlacementFields("active", { ...blank, rackId: null }, 1)).toEqual({});
    expect(missingPlacementFields("stock", blank, 1)).toEqual({});
    expect(missingPlacementFields("active", inRack, 1)).toEqual({});
  });
});

describe("US-DEV-03 perubahan status (BR-16, PRD §11 R3)", () => {
  it("AC3: ke Stok atau Pensiun dari status lain mengeluarkan device dari layanan", () => {
    expect(leavesService("active", "stock")).toBe(true);
    expect(leavesService("active", "retired")).toBe(true);
    expect(leavesService("stock", "retired")).toBe(true);
    expect(leavesService("retired", "stock")).toBe(true);
  });

  it("AC3: status yang tidak berubah, atau ke Aktif, tidak memicu dampak", () => {
    expect(leavesService("active", "active")).toBe(false);
    expect(leavesService("stock", "stock")).toBe(false);
    expect(leavesService("stock", "active")).toBe(false);
    expect(leavesService("retired", "active")).toBe(false);
  });

  it("AC3: konfirmasi MOD-06 hanya bila dari Aktif ke Stok atau Pensiun", () => {
    expect(needsLeaveConfirmation("active", "retired")).toBe(true);
    expect(needsLeaveConfirmation("active", "stock")).toBe(true);
    expect(needsLeaveConfirmation("stock", "retired")).toBe(false);
    expect(needsLeaveConfirmation("active", "active")).toBe(false);
  });

  it("AC5: ada WO Dikerjakan → perubahan status ditahan dengan nomor WO-nya", () => {
    expect(statusChangeBlockers("active", "retired", ["WO-0012"])).toEqual(["WO-0012"]);
    expect(statusChangeBlockers("active", "stock", ["WO-0012", "WO-0013"])).toEqual([
      "WO-0012",
      "WO-0013",
    ]);
  });

  it("AC5: tanpa WO Dikerjakan, atau status tidak berubah, tidak ditahan", () => {
    expect(statusChangeBlockers("active", "retired", [])).toEqual([]);
    expect(statusChangeBlockers("active", "active", ["WO-0012"])).toEqual([]);
  });
});

describe("US-DEV-05 hapus device (BR-14)", () => {
  it("AC1: belum pernah punya WO → boleh dihapus", () => {
    expect(deviceDeleteBlocked(0)).toBe(false);
  });

  it("AC2: punya riwayat WO → ditolak (diarsipkan lewat Pensiun)", () => {
    expect(deviceDeleteBlocked(1)).toBe(true);
    expect(deviceDeleteBlocked(5)).toBe(true);
  });
});

describe("US-RAK-03 estimasi daya setelah device dipasang (BR-19)", () => {
  const rackDevices = [{ maxPowerW: 800 }, { maxPowerW: 1100 }, { maxPowerW: null }];

  it("AC2: estimasi sebelum dan sesudah; melebihi kapasitas hanya ditandai", () => {
    expect(powerAfterPlacement(rackDevices, { maxPowerW: 3400 }, 5000)).toEqual({
      beforeW: 1900,
      afterW: 5300,
      withoutPowerData: 1,
      capacity: { percent: 106, over: true },
    });
  });

  it("AC2: tepat sama dengan kapasitas tidak dianggap melebihi", () => {
    expect(powerAfterPlacement([], { maxPowerW: 5000 }, 5000).capacity).toEqual({
      percent: 100,
      over: false,
    });
  });

  it("AC3: tanpa kapasitas daya → tanpa persentase dan peringatan", () => {
    expect(powerAfterPlacement(rackDevices, { maxPowerW: 800 }, null).capacity).toBeNull();
  });

  it("BR-19: model tanpa data daya dihitung 0 dan dilaporkan jumlahnya", () => {
    const result = powerAfterPlacement(rackDevices, { maxPowerW: null }, null);
    expect(result.afterW).toBe(1900);
    expect(result.withoutPowerData).toBe(2);
  });
});
