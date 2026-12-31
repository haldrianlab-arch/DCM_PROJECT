import { describe, expect, it } from "vitest";

import {
  cableEndText,
  cableLabelDuplicateMessage,
  cableProblemFieldErrors,
  cableProblemMessage,
  detachCableDescription,
  detachCableTitle,
  hiddenPortsText,
  IMPACT_OUTCOME_LABEL,
  impactCaption,
  impactPanelTitle,
  impactViaText,
  inactiveDeviceMessage,
  portInUseMessage,
} from "@/domain/cable-messages";

/** Kalimat cable dan panel dampak (design.md HAL-11, HAL-12, KOM-36, KOM-40, MOD-06). */
describe("pesan cable", () => {
  it("port terpakai, label ganda, dan status device", () => {
    expect(portInUseMessage("eth0", "srv-db-01", "C-0012")).toBe(
      "Port eth0 di srv-db-01 sudah tersambung cable C-0012. Pilih port lain.",
    );
    expect(cableLabelDuplicateMessage("C-0012")).toBe(
      "Label C-0012 sudah dipakai. Pakai label lain.",
    );
    expect(inactiveDeviceMessage("srv-old-01", "retired")).toBe(
      "srv-old-01 berstatus Pensiun. Hanya device Aktif atau Maintenance yang dapat disambung cable.",
    );
  });

  it("setiap masalah ditampilkan di kolom yang tepat", () => {
    expect(
      cableProblemMessage({
        code: "port_in_use",
        side: "A",
        portName: "eth0",
        deviceName: "srv",
        label: "C-1",
      }).field,
    ).toBe("portAId");
    expect(cableProblemMessage({ code: "same_device", deviceName: "srv-db-01" })).toEqual({
      field: "portBId",
      message: "Kedua ujung berada di srv-db-01. Pilih device lain untuk Ujung B.",
    });
    expect(cableProblemMessage({ code: "kind_mismatch" }).message).toBe(
      "Port data hanya dapat disambung ke port data.",
    );
    expect(cableProblemMessage({ code: "power_direction" }).message).toBe(
      "Cable daya harus menyambung power inlet ke power outlet.",
    );
    expect(cableProblemMessage({ code: "type_mismatch", expected: "power" })).toEqual({
      field: "type",
      message: "Cable daya harus bertipe Power.",
    });
    expect(cableProblemMessage({ code: "type_mismatch", expected: "data" }).message).toBe(
      "Tipe Power hanya untuk port daya. Pilih Cat6, Fiber, atau DAC.",
    );
  });

  it("pesan per kolom memakai masalah pertama untuk setiap kolom", () => {
    expect(
      cableProblemFieldErrors([
        { code: "device_inactive", side: "B", deviceName: "x", status: "stock" },
        { code: "kind_mismatch" },
        { code: "type_mismatch", expected: "data" },
      ]),
    ).toEqual({
      portBId: "x berstatus Stok. Hanya device Aktif atau Maintenance yang dapat disambung cable.",
      type: "Tipe Power hanya untuk port daya. Pilih Cat6, Fiber, atau DAC.",
    });
  });

  it("keterangan port tersembunyi di KOM-40", () => {
    expect(hiddenPortsText([])).toBeNull();
    expect(
      hiddenPortsText([
        { name: "port1", reason: "used" },
        { name: "port2", reason: "used" },
        { name: "port3", reason: "used" },
        { name: "PSU1", reason: "kind" },
        { name: "PSU2", reason: "kind" },
      ]),
    ).toBe("5 port disembunyikan: port1-port3 sudah tersambung; PSU1, PSU2 jenis tidak cocok.");
  });

  it("MOD-06 Lepas cable", () => {
    expect(detachCableTitle("C-0012")).toBe("Lepas cable C-0012?");
    expect(
      detachCableDescription(cableEndText("srv-db-01", "eth0"), cableEndText("sw-tor-01", "port3")),
    ).toBe("Sambungan srv-db-01 · eth0 dan sw-tor-01 · port3 diputus; kedua port menjadi kosong.");
  });
});

describe("teks panel dampak (KOM-36)", () => {
  it("judul, keterangan, via, dan label hasil", () => {
    expect(impactPanelTitle(3, "srv-db-01")).toBe("3 device terhubung ke srv-db-01");
    expect(impactPanelTitle(3, "srv-db-01", 3)).toBe("3 device terhubung ke srv-db-01");
    expect(impactCaption("pdu-a01-a", "power", { down: 0, backup: 6 })).toBe(
      "Bila pdu-a01-a dimatikan: 6 tetap menyala lewat jalur cadangan.",
    );
    expect(impactViaText("pdu-a01-a")).toBe("lewat pdu-a01-a");
    expect(IMPACT_OUTCOME_LABEL).toEqual({
      power: {
        down: "Ikut mati, tanpa jalur cadangan",
        backup: "Tetap menyala lewat jalur cadangan",
        backup_maintenance: "Jalur cadangan sedang Maintenance",
      },
      data: {
        down: "Ikut terputus, tanpa jalur cadangan",
        backup: "Tetap terhubung lewat jalur cadangan",
        backup_maintenance: "Jalur cadangan sedang Maintenance",
      },
    });
  });

  it("judul menyebut jumlah langsung bila ada device lewat device lain (tinjauan preview PR 9)", () => {
    expect(impactPanelTitle(23, "ups-01", 4)).toBe(
      "23 device terhubung ke ups-01: 4 langsung, 19 lewat device lain",
    );
    expect(impactPanelTitle(1250, "ups-01", 4)).toBe(
      "1.250 device terhubung ke ups-01: 4 langsung, 1.246 lewat device lain",
    );
  });

  it.each([
    [
      "power",
      { down: 5, backup: 18 },
      "Bila ups-01 dimatikan: 5 ikut mati dan 18 tetap menyala lewat jalur cadangan.",
    ],
    ["power", { down: 2, backup: 0 }, "Bila ups-01 dimatikan: 2 ikut mati."],
    ["data", { down: 16, backup: 0 }, "Bila ups-01 dimatikan: 16 ikut terputus."],
    [
      "data",
      { down: 1, backup: 2 },
      "Bila ups-01 dimatikan: 1 ikut terputus dan 2 tetap terhubung lewat jalur cadangan.",
    ],
  ] as const)("ringkasan kelompok %s %o", (group, outcomes, text) => {
    expect(impactCaption("ups-01", group, outcomes)).toBe(text);
  });

  it("ringkasan menyebut device Maintenance penyebab jalur cadangan tidak andal (P1 PR 10)", () => {
    expect(
      impactCaption("ups-01", "power", { down: 5, backup: 0, backup_maintenance: 18 }, [
        { name: "ups-02", woNumbers: ["WO-0017"] },
      ]),
    ).toBe(
      "Bila ups-01 dimatikan: 5 ikut mati dan 18 jalur cadangannya sedang Maintenance (ups-02, WO-0017).",
    );
    expect(
      impactCaption("core-sw-01", "data", { down: 0, backup: 1, backup_maintenance: 2 }, [
        { name: "sw-tor-01", woNumbers: ["WO-0020"] },
        { name: "sw-tor-02", woNumbers: ["WO-0021", "WO-0022"] },
      ]),
    ).toBe(
      "Bila core-sw-01 dimatikan: 1 tetap terhubung lewat jalur cadangan dan 2 jalur cadangannya sedang Maintenance (sw-tor-01, WO-0020; sw-tor-02, WO-0021, WO-0022).",
    );
  });
});
