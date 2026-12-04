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
    expect(impactCaption("pdu-a01-a")).toBe("Bila pdu-a01-a dimatikan:");
    expect(impactViaText("pdu-a01-a")).toBe("lewat pdu-a01-a");
    expect(IMPACT_OUTCOME_LABEL).toEqual({
      power: {
        down: "Ikut mati, tanpa jalur cadangan",
        backup: "Tetap menyala lewat jalur cadangan",
      },
      data: {
        down: "Ikut terputus, tanpa jalur cadangan",
        backup: "Tetap terhubung lewat jalur cadangan",
      },
    });
  });
});
