import { describe, expect, it } from "vitest";

import { effectiveStatus } from "@/domain/device-status";

describe("status device yang ditampilkan (BR-11, T14)", () => {
  it("BR-11: Aktif dengan WO Dikerjakan → Maintenance", () => {
    expect(effectiveStatus("active", true)).toBe("maintenance");
  });

  it("BR-11: Aktif tanpa WO Dikerjakan → Aktif", () => {
    expect(effectiveStatus("active", false)).toBe("active");
  });

  it.each(["stock", "retired"] as const)("BR-11: %s tetap, walau ada WO Dikerjakan", (status) => {
    expect(effectiveStatus(status, true)).toBe(status);
  });
});
