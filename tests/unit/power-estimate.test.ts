import { describe, expect, it } from "vitest";

import { powerAgainstCapacity, rackPowerEstimate } from "@/domain/power-estimate";

describe("US-RAK-02 estimasi daya rack (BR-19)", () => {
  it("AC6: rack kosong → 0 W, tanpa device tanpa data daya", () => {
    expect(rackPowerEstimate([])).toEqual({ totalW: 0, withoutPowerData: 0 });
  });

  it("AC6: jumlah daya maksimum model semua device, termasuk device 0U", () => {
    // Dua server 750 W, switch 150 W, dua PDU 0U masing-masing 0 W.
    const estimate = rackPowerEstimate([
      { maxPowerW: 750 },
      { maxPowerW: 750 },
      { maxPowerW: 150 },
      { maxPowerW: 0 },
      { maxPowerW: 0 },
    ]);
    expect(estimate).toEqual({ totalW: 1650, withoutPowerData: 0 });
  });

  it("AC6: model tanpa data daya dihitung 0 dan jumlahnya dilaporkan", () => {
    expect(
      rackPowerEstimate([{ maxPowerW: 450 }, { maxPowerW: null }, { maxPowerW: null }]),
    ).toEqual({ totalW: 450, withoutPowerData: 2 });
  });
});

describe("US-RAK-03 estimasi daya terhadap kapasitas rack", () => {
  it("AC1: rack punya kapasitas → persentase estimasi terhadap kapasitas", () => {
    expect(powerAgainstCapacity(4300, 5000)).toEqual({ percent: 86, over: false });
  });

  it("AC1: rack kosong dengan kapasitas → 0%", () => {
    expect(powerAgainstCapacity(0, 5000)).toEqual({ percent: 0, over: false });
  });

  it("AC1: tepat sama dengan kapasitas belum melebihi", () => {
    expect(powerAgainstCapacity(5000, 5000)).toEqual({ percent: 100, over: false });
  });

  it("AC1: melebihi kapasitas → ditandai (hanya peringatan, BR-19)", () => {
    expect(powerAgainstCapacity(5250, 5000)).toEqual({ percent: 105, over: true });
  });

  it("AC3: kapasitas kosong → tanpa persentase", () => {
    expect(powerAgainstCapacity(3450, null)).toBeNull();
  });
});
