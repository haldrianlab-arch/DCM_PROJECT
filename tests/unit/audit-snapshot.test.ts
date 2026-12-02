import { describe, expect, it } from "vitest";

import { auditSnapshot } from "@/server/audit";

describe("auditSnapshot (US-AUD-01 AC1)", () => {
  it("menyimpan field bisnis dan membuang waktu sistem", () => {
    const row = {
      id: "r1",
      name: "RK-A01",
      heightU: 42,
      powerCapacityW: null,
      createdAt: new Date("2026-10-01T00:00:00Z"),
      updatedAt: new Date("2026-10-02T00:00:00Z"),
    };
    expect(auditSnapshot(row)).toEqual({
      id: "r1",
      name: "RK-A01",
      heightU: 42,
      powerCapacityW: null,
    });
  });

  it("tidak pernah mencatat password atau token", () => {
    const snapshot = auditSnapshot({
      name: "Rina",
      password: "hash-rahasia",
      token: "t",
      accessToken: "a",
      refreshToken: "r",
      idToken: "i",
    });
    expect(snapshot).toEqual({ name: "Rina" });
  });

  it("tanggal menjadi teks ISO, termasuk di dalam objek bersarang", () => {
    const at = new Date("2026-10-09T01:02:03Z");
    expect(auditSnapshot({ startedAt: at, items: [{ doneAt: at, updatedAt: at }] })).toEqual({
      startedAt: "2026-10-09T01:02:03.000Z",
      items: [{ doneAt: "2026-10-09T01:02:03.000Z" }],
    });
  });

  it("field undefined dibuang; tanggal bisnis bertipe teks tetap apa adanya", () => {
    expect(auditSnapshot({ vendor: undefined, warrantyEnd: "2027-01-05" })).toEqual({
      warrantyEnd: "2027-01-05",
    });
  });

  it("sisi kosong (sebelum untuk Buat, sesudah untuk Hapus) menjadi null", () => {
    expect(auditSnapshot(null)).toBeNull();
    expect(auditSnapshot(undefined)).toBeNull();
  });
});
