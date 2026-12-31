import { describe, expect, it } from "vitest";

import {
  assignTechnicianTitle,
  cancelledAtText,
  cancelWoDescription,
  cancelWoTitle,
  checklistProgressText,
  completedAtText,
  completeShortfallMessage,
  createdByText,
  noEligibleTechniciansMessage,
  startProblemMessage,
  TASK_GROUP_LABEL,
  woNumberList,
  woSavedToast,
  woStatusChangedMessage,
} from "@/domain/work-order-messages";

/** Teks work order (design.md HAL-03, HAL-14, HAL-15, KOM-37, KOM-44, MOD-07, MOD-08; PR 10 P6). */

describe("MOD-07 Batalkan work order (US-WO-04 AC7, AC8)", () => {
  it("judul menyebut nomor WO", () => {
    expect(cancelWoTitle("WO-0012")).toBe("Batalkan WO-0012?");
  });

  it("BR-09: WO preventif menyebut tenggat berikutnya maintenance plan", () => {
    expect(
      cancelWoDescription({
        plan: { title: "Update firmware sw-tor-01", nextDue: "2027-04-14" },
        deviceBackToActive: null,
      }),
    ).toBe(
      'Tenggat berikutnya maintenance plan "Update firmware sw-tor-01" dihitung ulang menjadi 14 Apr 2027.',
    );
  });

  it("BR-11: WO Dikerjakan menyebut device kembali Aktif; preventif menyebut keduanya", () => {
    expect(cancelWoDescription({ plan: null, deviceBackToActive: "srv-db-01" })).toBe(
      "Status srv-db-01 kembali Aktif.",
    );
    expect(
      cancelWoDescription({
        plan: { title: "Cek fisik server srv-db-01", nextDue: "2027-01-06" },
        deviceBackToActive: "srv-db-01",
      }),
    ).toBe(
      'Tenggat berikutnya maintenance plan "Cek fisik server srv-db-01" dihitung ulang menjadi 6 Jan 2027. Status srv-db-01 kembali Aktif.',
    );
  });

  it("WO korektif Terjadwal memakai kalimat umum", () => {
    expect(cancelWoDescription({ plan: null, deviceBackToActive: null })).toBe(
      "WO ini tidak dapat dikerjakan lagi setelah dibatalkan.",
    );
  });
});

describe("MOD-08 Tugaskan atau ganti teknisi (US-WO-03)", () => {
  it("judul berbeda untuk WO tanpa teknisi dan yang sudah punya teknisi", () => {
    expect(assignTechnicianTitle("WO-0012", false)).toBe("Tugaskan teknisi untuk WO-0012");
    expect(assignTechnicianTitle("WO-0010", true)).toBe("Ganti teknisi WO-0010");
  });

  it("menyebut keahlian yang dibutuhkan bila tidak ada teknisi yang cocok", () => {
    expect(noEligibleTechniciansMessage("facility")).toBe(
      "Belum ada teknisi aktif dengan keahlian Fasilitas atau Keduanya. Tambahkan di halaman User.",
    );
  });
});

describe("KOM-37 Checklist pengerjaan (US-WO-04)", () => {
  it("kemajuan checklist", () => {
    expect(checklistProgressText(3, 5)).toBe("3 dari 5 selesai");
  });

  it("kekurangan sebelum Selesaikan (wireframe 03)", () => {
    expect(completeShortfallMessage({ unchecked: 2, noteMissing: true })).toBe(
      "2 item belum dicentang; catatan hasil kosong.",
    );
    expect(completeShortfallMessage({ unchecked: 1, noteMissing: false })).toBe(
      "1 item belum dicentang.",
    );
    expect(completeShortfallMessage({ unchecked: 0, noteMissing: true })).toBe(
      "Catatan hasil kosong.",
    );
  });

  it("waktu selesai dan batal ditulis dalam WIB", () => {
    expect(completedAtText(new Date("2026-05-19T08:20:00Z"))).toBe(
      "Selesai 19 Mei 2026, 15.20 WIB",
    );
    expect(cancelledAtText(new Date("2026-09-12T02:00:00Z"))).toBe(
      "Dibatalkan 12 Sep 2026, 09.00 WIB",
    );
  });

  it("alasan tombol Mulai belum dapat ditekan (P5 nomor 4)", () => {
    const wo = {
      number: "WO-0013",
      status: "scheduled" as const,
      technicianName: "Rina",
      device: { name: "sw-tor-01", status: "active" as const },
    };
    expect(startProblemMessage("no_technician", { ...wo, technicianName: null })).toBe(
      "Tugaskan teknisi terlebih dahulu.",
    );
    expect(startProblemMessage("technician_ineligible", wo)).toBe(
      "Rina tidak lagi memenuhi syarat untuk WO ini. Ganti teknisi terlebih dahulu.",
    );
    expect(
      startProblemMessage("device_inactive", {
        ...wo,
        device: { name: "sw-tor-01", status: "stock" },
      }),
    ).toBe("Device sw-tor-01 berstatus Stok. WO ini tidak dapat dimulai.");
  });

  it("WO yang sudah diubah orang lain meminta muat ulang", () => {
    expect(woStatusChangedMessage("WO-0012", "in_progress")).toBe(
      "WO-0012 sudah dimulai. Muat ulang halaman.",
    );
    expect(woStatusChangedMessage("WO-0012", "cancelled")).toBe(
      "WO-0012 sudah berstatus Dibatalkan. Muat ulang halaman.",
    );
  });
});

describe("KOM-44 Info asal WO (US-WO-06 AC2, AC3)", () => {
  it("WO preventif dibuat Sistem; WO korektif oleh Admin", () => {
    const at = new Date("2026-10-01T00:00:00Z");
    expect(createdByText(null, at)).toBe(
      "Dibuat oleh: Sistem (jadwal otomatis), 1 Okt 2026, 07.00 WIB",
    );
    expect(createdByText("Andi", at)).toBe("Dibuat oleh: Andi, 1 Okt 2026, 07.00 WIB");
  });
});

describe("teks lain HAL-03, HAL-14", () => {
  it("toast setelah WO korektif disimpan menyebut nomornya", () => {
    expect(woSavedToast("WO-0017")).toBe("WO-0017 tersimpan");
  });

  it("kelompok Tugas saya berurutan sesuai design.md", () => {
    expect(Object.values(TASK_GROUP_LABEL)).toEqual([
      "Terlambat",
      "Hari ini",
      "7 hari ke depan",
      "Nanti",
    ]);
  });

  it("daftar nomor WO", () => {
    expect(woNumberList(["WO-0010", "WO-0012"])).toBe("WO-0010 dan WO-0012");
  });
});
