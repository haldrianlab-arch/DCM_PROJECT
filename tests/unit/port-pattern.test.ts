import { describe, expect, it } from "vitest";

import {
  expandPortPattern,
  looksLikePattern,
  MAX_PORTS_PER_PATTERN,
  parsePortPattern,
  patternPreview,
} from "@/domain/port-pattern";

const names = (input: string) => {
  const result = expandPortPattern(input);
  return result.kind === "pattern" || result.kind === "plain" ? result.names : result.kind;
};

describe("US-CAT-03 pola rentang nama port template (KOM-39)", () => {
  it("AC1: port[1-48] menjadi 48 nama port1 sampai port48", () => {
    const result = names("port[1-48]");
    expect(result).toHaveLength(48);
    expect(result[0]).toBe("port1");
    expect(result[47]).toBe("port48");
  });

  it("AC1: rentang dari 0 dan teks di belakang pola ikut disalin", () => {
    expect(names("eth[0-3]")).toEqual(["eth0", "eth1", "eth2", "eth3"]);
    expect(names("Gi1/0/[1-2]")).toEqual(["Gi1/0/1", "Gi1/0/2"]);
    expect(names("[1-2]-psu")).toEqual(["1-psu", "2-psu"]);
  });

  it("AC1: angka awal dengan nol di depan menjaga lebar angka", () => {
    expect(names("port[01-10]")).toEqual([
      "port01",
      "port02",
      "port03",
      "port04",
      "port05",
      "port06",
      "port07",
      "port08",
      "port09",
      "port10",
    ]);
  });

  it("AC1: jumlahnya ditampilkan sebelum disimpan", () => {
    expect(patternPreview("port[1-48]")).toBe("Akan menjadi 48 port: port1 sampai port48");
    expect(patternPreview("PSU[1-1]")).toBe("Akan menjadi 1 port: PSU1");
    expect(patternPreview("eth0")).toBeNull();
    expect(patternPreview("port[5-1]")).toBeNull();
  });

  it("nama biasa dikembalikan apa adanya setelah di-trim", () => {
    expect(expandPortPattern("  eth0 ")).toEqual({ kind: "plain", names: ["eth0"] });
    expect(looksLikePattern("eth0")).toBe(false);
  });

  it("kurung siku yang tidak sesuai pola ditolak", () => {
    for (const bad of [
      "port[1-48",
      "port[a-b]",
      "port[5-1]",
      "p[1-2][3-4]",
      "port[]",
      "port[-3]",
    ]) {
      expect(expandPortPattern(bad).kind, bad).toBe("invalid");
    }
    expect(parsePortPattern("port[5-1]")).toBeNull();
  });

  it(`satu pola paling banyak ${MAX_PORTS_PER_PATTERN} port`, () => {
    expect(names(`p[1-${MAX_PORTS_PER_PATTERN}]`)).toHaveLength(MAX_PORTS_PER_PATTERN);
    expect(expandPortPattern(`p[1-${MAX_PORTS_PER_PATTERN + 1}]`)).toEqual({
      kind: "too_many",
      count: MAX_PORTS_PER_PATTERN + 1,
    });
  });
});
