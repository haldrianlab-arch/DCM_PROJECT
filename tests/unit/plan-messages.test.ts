import { describe, expect, it } from "vitest";

import {
  activateBlockedMessage,
  activatePlanDescription,
  deactivatePlanDescription,
  deletePlanDescription,
  hiddenDevicesHint,
  hiddenTechniciansHint,
  planHasWorkOrdersMessage,
  technicianCategoryHint,
  technicianNotEligibleMessage,
} from "@/domain/plan-messages";

/** Teks maintenance plan (design.md HAL-17, MOD-06; keputusan PR 9 P5). */

describe("MOD-06 maintenance plan", () => {
  it("nonaktifkan: WO terbuka disebut bila ada, tidak disebut bila tidak ada (US-MP-01 AC3)", () => {
    expect(deactivatePlanDescription([])).toBe("Tidak ada WO baru yang dibuat.");
    expect(deactivatePlanDescription(["WO-0011"])).toBe(
      "Tidak ada WO baru yang dibuat. 1 WO terbuka (WO-0011) tetap ada.",
    );
  });

  it("aktifkan: menyebut tenggat berikutnya, atau tenggat lama dan baru bila dimajukan (P4)", () => {
    expect(activatePlanDescription("2026-10-11", "2026-10-11")).toBe(
      "WO preventif dibuat otomatis 7 hari sebelum tenggat berikutnya (11 Okt 2026).",
    );
    expect(activatePlanDescription("2026-03-01", "2027-01-01")).toBe(
      "Tenggat berikutnya dimajukan dari 1 Mar 2026 menjadi 1 Jan 2027. WO preventif dibuat otomatis 7 hari sebelumnya.",
    );
  });

  it("aktifkan ditolak untuk device Pensiun (BR-16): menyebut device dan statusnya", () => {
    expect(activateBlockedMessage("srv-old-01", "retired")).toBe(
      "Device srv-old-01 berstatus Pensiun. Ubah status device menjadi Aktif terlebih dahulu.",
    );
  });

  it("hapus: jumlah item checklist; varian informasi BR-14 dengan saran menonaktifkan", () => {
    expect(deletePlanDescription(5)).toBe(
      "Maintenance plan dan 5 item checklist-nya dihapus permanen.",
    );
    expect(planHasWorkOrdersMessage(3)).toBe(
      "Maintenance plan ini punya 3 work order. Nonaktifkan maintenance plan ini agar tidak membuat WO baru.",
    );
  });
});

describe("keterangan pilihan HAL-17 (design.md §6.2)", () => {
  it("device dan teknisi yang disembunyikan, dan kategori device", () => {
    expect(hiddenDevicesHint(3)).toBe("3 device disembunyikan: berstatus Stok atau Pensiun.");
    expect(hiddenTechniciansHint(1)).toBe("1 teknisi disembunyikan: keahlian tidak cocok.");
    expect(technicianCategoryHint("facility")).toBe(
      "Device kategori Fasilitas: menampilkan teknisi Fasilitas dan Keduanya.",
    );
  });

  it("BR-12 ditolak server: menyebut nama teknisi dan solusinya", () => {
    expect(technicianNotEligibleMessage("Joko")).toBe(
      "Joko tidak dapat ditugaskan ke device ini (keahlian tidak cocok atau nonaktif). Pilih teknisi lain atau kosongkan.",
    );
  });
});
