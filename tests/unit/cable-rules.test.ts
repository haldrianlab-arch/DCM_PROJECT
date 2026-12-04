import { describe, expect, it } from "vitest";

import {
  cableTypeAllowed,
  canConnectDevice,
  checkCableEnds,
  compactPortNames,
  forcedCableType,
  nextCableLabel,
  orientCable,
  portKindsMatch,
  type CableEnd,
} from "@/domain/cable-rules";
import type { PortKind } from "@/domain/enums";

/** Aturan cable: PRD US-CAB-01 AC2-AC8, US-CAB-02 AC1, BR-06, tech.md T8. */

const end = (overrides: Partial<CableEnd> & { kind: PortKind }): CableEnd => ({
  portId: `${overrides.deviceId ?? "srv"}:${overrides.portName ?? "eth0"}`,
  portName: "eth0",
  deviceId: "srv",
  deviceName: "srv-db-01",
  deviceStatus: "active",
  usedByCable: null,
  ...overrides,
});

const eth0 = end({ kind: "data" });
const torPort = end({ kind: "data", deviceId: "tor", deviceName: "sw-tor-01", portName: "port3" });
const psu = end({ kind: "power_inlet", portName: "PSU1" });
const outlet = end({
  kind: "power_outlet",
  deviceId: "pdu",
  deviceName: "pdu-a01-a",
  portName: "outlet4",
});

describe("portKindsMatch (BR-06)", () => {
  it.each([
    ["data", "data", true],
    ["power_inlet", "power_outlet", true],
    ["power_outlet", "power_inlet", true],
    ["data", "power_inlet", false],
    ["power_outlet", "data", false],
    ["power_inlet", "power_inlet", false],
    ["power_outlet", "power_outlet", false],
  ] as const)("%s ↔ %s = %s", (a, b, expected) => {
    expect(portKindsMatch(a, b)).toBe(expected);
  });
});

describe("checkCableEnds", () => {
  it("data ↔ data di dua device Aktif: sah (US-CAB-01 AC1)", () => {
    expect(checkCableEnds(eth0, torPort, "cat6")).toEqual([]);
  });

  it("power outlet ↔ power inlet bertipe Power: sah, dari urutan mana pun", () => {
    expect(checkCableEnds(outlet, psu, "power")).toEqual([]);
    expect(checkCableEnds(psu, outlet, "power")).toEqual([]);
  });

  it("port yang sudah tersambung ditolak dengan label cable-nya (AC2)", () => {
    const used = { ...torPort, usedByCable: "C-0012" };
    expect(checkCableEnds(eth0, used, "cat6")).toEqual([
      {
        code: "port_in_use",
        side: "B",
        portName: "port3",
        deviceName: "sw-tor-01",
        label: "C-0012",
      },
    ]);
    expect(checkCableEnds(used, eth0, "cat6")[0]).toMatchObject({ code: "port_in_use", side: "A" });
  });

  it("port data ke port daya ditolak (AC3)", () => {
    expect(checkCableEnds(eth0, outlet, "cat6")).toContainEqual({ code: "kind_mismatch" });
    expect(checkCableEnds(psu, torPort, "power")).toContainEqual({ code: "kind_mismatch" });
  });

  it("inlet ke inlet dan outlet ke outlet ditolak (AC4)", () => {
    const otherInlet = { ...psu, deviceId: "srv-2", deviceName: "srv-web-01" };
    const otherOutlet = { ...outlet, deviceId: "pdu-b", deviceName: "pdu-a01-b" };
    expect(checkCableEnds(psu, otherInlet, "power")).toEqual([{ code: "power_direction" }]);
    expect(checkCableEnds(outlet, otherOutlet, "power")).toEqual([{ code: "power_direction" }]);
  });

  it("dua port di device yang sama ditolak (AC5)", () => {
    const eth1 = { ...eth0, portName: "eth1", portId: "srv:eth1" };
    expect(checkCableEnds(eth0, eth1, "cat6")).toEqual([
      { code: "same_device", deviceName: "srv-db-01" },
    ]);
  });

  it("device Stok atau Pensiun ditolak; Maintenance (tersimpan Aktif) boleh (AC7)", () => {
    const retired = { ...torPort, deviceStatus: "retired" as const };
    const stock = { ...eth0, deviceStatus: "stock" as const };
    expect(checkCableEnds(eth0, retired, "cat6")).toEqual([
      { code: "device_inactive", side: "B", deviceName: "sw-tor-01", status: "retired" },
    ]);
    expect(checkCableEnds(stock, torPort, "cat6")[0]).toMatchObject({
      code: "device_inactive",
      side: "A",
      status: "stock",
    });
  });

  it("tipe cable harus cocok dengan jenis port (AC8)", () => {
    expect(checkCableEnds(outlet, psu, "cat6")).toEqual([
      { code: "type_mismatch", expected: "power" },
    ]);
    expect(checkCableEnds(eth0, torPort, "power")).toEqual([
      { code: "type_mismatch", expected: "data" },
    ]);
  });

  it("beberapa masalah dilaporkan sekaligus, urut Ujung A lalu Ujung B", () => {
    const problems = checkCableEnds(
      { ...eth0, usedByCable: "C-0001" },
      { ...outlet, deviceStatus: "stock", usedByCable: "C-0002" },
      "cat6",
    );
    expect(problems.map((p) => p.code)).toEqual([
      "port_in_use",
      "device_inactive",
      "port_in_use",
      "kind_mismatch",
    ]);
  });
});

describe("status dan tipe", () => {
  it("canConnectDevice: hanya status tersimpan Aktif", () => {
    expect(canConnectDevice("active")).toBe(true);
    expect(canConnectDevice("stock")).toBe(false);
    expect(canConnectDevice("retired")).toBe(false);
  });

  it("cableTypeAllowed dan forcedCableType", () => {
    expect(cableTypeAllowed("power", "power_outlet")).toBe(true);
    expect(cableTypeAllowed("fiber", "power_inlet")).toBe(false);
    for (const type of ["cat6", "fiber", "dac"] as const) {
      expect(cableTypeAllowed(type, "data")).toBe(true);
    }
    expect(forcedCableType("power_inlet")).toBe("power");
    expect(forcedCableType("data")).toBeNull();
  });
});

describe("orientCable (T8)", () => {
  it.each([
    ["power_outlet", "power_inlet", ["power_outlet", "power_inlet"]],
    ["power_inlet", "power_outlet", ["power_outlet", "power_inlet"]],
    ["data", "data", ["data", "data"]],
    ["power_inlet", "power_inlet", ["power_inlet", "power_inlet"]],
  ] as const)("%s, %s → A = %j", (a, b, expected) => {
    const [first, second] = orientCable({ kind: a, id: "A" }, { kind: b, id: "B" });
    expect([first.kind, second.kind]).toEqual(expected);
  });

  it("cable data tidak ditukar walau port A uplink", () => {
    const [a] = orientCable(
      { kind: "data" as const, id: "srv" },
      { kind: "data" as const, id: "tor" },
    );
    expect(a.id).toBe("srv");
  });
});

describe("nextCableLabel (saran label, keputusan PR 7 P2)", () => {
  it("dimulai dari C-0001 bila belum ada cable", () => {
    expect(nextCableLabel([])).toBe("C-0001");
  });

  it("angka terbesar + 1, celah tidak diisi", () => {
    expect(nextCableLabel(["C-0001", "C-0046", "C-0010"])).toBe("C-0047");
  });

  it("label di luar pola diabaikan; angka lebih dari empat digit tetap utuh", () => {
    expect(nextCableLabel(["PATCH-01", "C-12", "c-9999"])).toBe("C-0013");
    expect(nextCableLabel(["C-12345"])).toBe("C-12346");
  });
});

describe("compactPortNames (KOM-40)", () => {
  it("nomor berurutan digabung menjadi rentang", () => {
    expect(compactPortNames(["port1", "port2", "port3", "port6", "port7", "port8"])).toBe(
      "port1-port3, port6-port8",
    );
  });

  it("dua nomor berurutan ditulis keduanya; nama tanpa nomor apa adanya", () => {
    expect(compactPortNames(["PSU1", "PSU2", "inlet", "eth0"])).toBe("PSU1, PSU2, inlet, eth0");
  });

  it("awalan berbeda tidak digabung; nol di depan tidak dianggap berurutan", () => {
    expect(compactPortNames(["eth1", "port2", "port01", "port02"])).toBe(
      "eth1, port2, port01, port02",
    );
  });
});
