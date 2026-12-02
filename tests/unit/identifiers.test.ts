import { describe, expect, it } from "vitest";

import { formatAssetTag, formatWoNumber } from "@/domain/identifiers";

describe("format asset tag (BR-07)", () => {
  it.each([
    [1, "DCM-0001"],
    [34, "DCM-0034"],
    [9999, "DCM-9999"],
    [10000, "DCM-10000"],
  ])("BR-07: %i → %s", (value, expected) => {
    expect(formatAssetTag(value)).toBe(expected);
  });

  it.each([0, -1, 1.5, Number.NaN])("BR-07: nomor tidak sah (%s) ditolak", (value) => {
    expect(() => formatAssetTag(value)).toThrow(RangeError);
  });
});

describe("format nomor WO (BR-15)", () => {
  it.each([
    [1, "WO-0001"],
    [12, "WO-0012"],
    [10000, "WO-10000"],
  ])("BR-15: %i → %s", (value, expected) => {
    expect(formatWoNumber(value)).toBe(expected);
  });

  it("BR-15: nomor 0 ditolak", () => {
    expect(() => formatWoNumber(0)).toThrow(RangeError);
  });
});
