import { describe, expect, it } from "vitest";

import {
  deleteDeviceDescription,
  faceFieldText,
  joinList,
  leaveServiceCancelReason,
  leaveServiceConfirmLabel,
  leaveServiceDescription,
  leaveServiceTitle,
  leaveServiceToast,
  placementProblemMessage,
  powerChangeText,
  powerOverCapacityText,
  serialDuplicateMessage,
  statusLockedMessage,
} from "@/domain/device-messages";

describe("pesan posisi di form device (design.md §6.2, KOM-33)", () => {
  it("US-DEV-02 AC2: tabrakan menyebut rentang U dan device yang bertabrakan", () => {
    expect(
      placementProblemMessage("collision", {
        positionU: 10,
        heightU: 2,
        rackHeightU: 42,
        collidingNames: ["sw-tor-01"],
      }),
    ).toBe("Posisi U10-U11 bertabrakan dengan sw-tor-01. Pilih posisi lain.");
  });

  it("US-DEV-02 AC2: beberapa device disebut semua; 1U ditulis satu nomor", () => {
    expect(
      placementProblemMessage("collision", {
        positionU: 10,
        heightU: 1,
        rackHeightU: 42,
        collidingNames: ["srv-a", "srv-b"],
      }),
    ).toBe("Posisi U10 bertabrakan dengan srv-a dan srv-b. Pilih posisi lain.");
  });

  it("US-DEV-02 AC5: melebihi tinggi rack menyebut posisi tertinggi yang masih muat", () => {
    expect(
      placementProblemMessage("over_height", { positionU: 42, heightU: 2, rackHeightU: 42 }),
    ).toBe("Device 2U di U42 melebihi tinggi rack 42U. Pilih posisi U41 atau lebih rendah.");
  });

  it("US-DEV-02 AC5: device lebih tinggi dari rack disarankan rack lain", () => {
    expect(
      placementProblemMessage("over_height", { positionU: 1, heightU: 42, rackHeightU: 24 }),
    ).toBe("Device 42U lebih tinggi dari rack 24U. Pilih rack lain atau tanpa rack.");
  });

  it("BR-02: di bawah U1", () => {
    expect(placementProblemMessage("below_1", { positionU: 0, heightU: 1, rackHeightU: 42 })).toBe(
      "Posisi U paling rendah adalah U1.",
    );
  });
});

describe("pesan status, hapus, dan daya device", () => {
  it("joinList memakai koma dan 'dan'", () => {
    expect(joinList([])).toBe("");
    expect(joinList(["a"])).toBe("a");
    expect(joinList(["a", "b"])).toBe("a dan b");
    expect(joinList(["a", "b", "c"])).toBe("a, b, dan c");
  });

  it("US-DEV-01 AC3: serial ganda menyebut device pemiliknya", () => {
    expect(serialDuplicateMessage("srv-web-01")).toBe("Serial number sudah dipakai srv-web-01.");
    expect(serialDuplicateMessage()).toBe("Serial number sudah dipakai device lain.");
  });

  it("US-DEV-03 AC5: penolakan menyebut nomor WO Dikerjakan", () => {
    expect(statusLockedMessage(["WO-0012"])).toBe(
      "Status tidak dapat diubah karena WO-0012 sedang dikerjakan. Selesaikan atau batalkan WO tersebut terlebih dahulu.",
    );
    expect(statusLockedMessage(["WO-0012", "WO-0013"])).toContain("WO-0012 dan WO-0013");
  });

  it("US-DEV-03 AC3: judul, tombol, toast, dan alasan pembatalan per status tujuan", () => {
    expect(leaveServiceTitle("srv-web-01", "retired")).toBe("Pensiunkan srv-web-01?");
    expect(leaveServiceTitle("srv-web-01", "stock")).toBe("Pindahkan srv-web-01 ke stok?");
    expect(leaveServiceConfirmLabel("retired")).toBe("Pensiunkan");
    expect(leaveServiceConfirmLabel("stock")).toBe("Pindahkan ke stok");
    expect(leaveServiceToast("retired")).toBe("Device dipensiunkan");
    expect(leaveServiceToast("stock")).toBe("Device dipindahkan ke stok");
    expect(leaveServiceCancelReason("retired")).toBe("Device dipindah ke status Pensiun");
    expect(leaveServiceCancelReason("stock")).toBe("Device dipindah ke status Stok");
  });

  it("US-DEV-03 AC3: dampak pindah status dengan angka nyata (design.md MOD-06)", () => {
    expect(
      leaveServiceDescription({
        location: "RK-A01 · U40",
        cables: 3,
        activePlans: 1,
        scheduledWos: ["WO-0013"],
      }),
    ).toBe(
      "Penempatan RK-A01 · U40 dikosongkan, 3 cable dilepas, 1 maintenance plan dinonaktifkan, dan 1 WO Terjadwal dibatalkan (WO-0013).",
    );
  });

  it("US-DEV-03 AC3: bagian bernilai nol tidak ditulis", () => {
    expect(
      leaveServiceDescription({
        location: "RK-A01 · 0U",
        cables: 0,
        activePlans: 0,
        scheduledWos: [],
      }),
    ).toBe("Penempatan RK-A01 · 0U dikosongkan.");
    expect(
      leaveServiceDescription({ location: null, cables: 0, activePlans: 0, scheduledWos: [] }),
    ).toBe("Tidak ada penempatan, cable, maintenance plan, atau WO yang terdampak.");
  });

  it("US-DEV-05 AC1: dampak hapus menyebut port, cable, dan maintenance plan", () => {
    expect(deleteDeviceDescription({ ports: 4, cables: 3, plans: 0 })).toBe(
      "Device, 4 port, dan 3 cable dihapus permanen.",
    );
    expect(deleteDeviceDescription({ ports: 4, cables: 3, plans: 1 })).toBe(
      "Device, 4 port, 3 cable, dan 1 maintenance plan dihapus permanen.",
    );
    expect(deleteDeviceDescription({ ports: 4, cables: 0, plans: 0 })).toBe(
      "Device dan 4 port dihapus permanen.",
    );
    expect(deleteDeviceDescription({ ports: 0, cables: 0, plans: 0 })).toBe(
      "Device dihapus permanen.",
    );
  });

  it("US-RAK-03 AC2: estimasi daya sebelum → sesudah, dan peringatan kapasitas", () => {
    expect(powerChangeText("2.100 W", "2.900 W", false)).toBe(
      "Estimasi daya rack: 2.100 W → 2.900 W (tanpa kapasitas daya)",
    );
    expect(powerChangeText("4.300 W", "5.100 W", true)).toBe(
      "Estimasi daya rack: 4.300 W → 5.100 W",
    );
    expect(powerOverCapacityText("5.250 W", "5.000 W")).toBe(
      "Estimasi daya menjadi 5.250 W, melebihi kapasitas 5.000 W. Device tetap dapat disimpan.",
    );
  });
});

describe("kolom sisi di form device (BR-03, keputusan PR 6 P5)", () => {
  it("full-depth: sisi berarti arah panel depan, device tetap memakai kedua sisi", () => {
    expect(faceFieldText(true)).toEqual({
      label: "Sisi panel depan",
      hint: "Device full-depth memakai kedua sisi rack; pilih arah panel depannya.",
    });
  });

  it("half-depth: hanya sisi terpilih yang dipakai; tanpa model tanpa keterangan", () => {
    expect(faceFieldText(false)).toEqual({
      label: "Sisi",
      hint: "Device half-depth hanya memakai sisi ini.",
    });
    expect(faceFieldText(null)).toEqual({ label: "Sisi" });
  });
});
