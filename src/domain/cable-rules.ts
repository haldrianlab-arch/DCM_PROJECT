/**
 * Aturan cable (PRD US-CAB-01, US-CAB-02, BR-06; tech.md T8, §4.2). Dipakai form HAL-12
 * (KOM-40 menyembunyikan port yang tidak sah) dan server action (penentu akhir), sehingga
 * keduanya menolak hal yang sama.
 *
 * Murni: tanpa database, Next.js, atau React.
 */
import type { CableType, DeviceStatus, PortKind } from "./enums";

/** Satu ujung cable beserta keadaan yang dibutuhkan pemeriksaan. */
export type CableEnd = {
  portId: string;
  portName: string;
  kind: PortKind;
  deviceId: string;
  deviceName: string;
  /** Status tersimpan; Maintenance tersimpan sebagai `active` (T14). */
  deviceStatus: DeviceStatus;
  /** Label cable lain yang sudah memakai port ini (kolom A atau B), atau `null`. */
  usedByCable: string | null;
};

export type CableEndSide = "A" | "B";

export type CableProblem =
  | { code: "port_in_use"; side: CableEndSide; portName: string; deviceName: string; label: string }
  | { code: "device_inactive"; side: CableEndSide; deviceName: string; status: DeviceStatus }
  | { code: "same_device"; deviceName: string }
  | { code: "kind_mismatch" }
  | { code: "power_direction" }
  | { code: "type_mismatch"; expected: "power" | "data" };

const isPower = (kind: PortKind) => kind === "power_inlet" || kind === "power_outlet";

/**
 * BR-06: data ↔ data, atau power inlet ↔ power outlet (US-CAB-01 AC3, AC4). Dipakai KOM-40
 * untuk menyaring port Ujung B.
 */
export function portKindsMatch(a: PortKind, b: PortKind): boolean {
  if (a === "data" || b === "data") return a === b;
  return a !== b;
}

/** US-CAB-01 AC7 (keputusan PR 7, P4): hanya device Aktif atau Maintenance yang dapat disambung. */
export function canConnectDevice(status: DeviceStatus): boolean {
  return status === "active";
}

/**
 * US-CAB-01 AC8 (keputusan PR 7, P4): cable daya selalu bertipe Power, dan tipe Power hanya
 * untuk port daya.
 */
export function cableTypeAllowed(type: CableType, kind: PortKind): boolean {
  return isPower(kind) ? type === "power" : type !== "power";
}

/** Tipe yang dipaksa form untuk jenis port ini (Power untuk port daya), atau `null` bila bebas. */
export function forcedCableType(kind: PortKind): CableType | null {
  return isPower(kind) ? "power" : null;
}

/**
 * Semua masalah sambungan untuk Ujung A dan B (US-CAB-01 AC2-AC5, AC7, AC8), urut per sisi.
 * `usedByCable` sudah tidak memuat cable yang sedang diubah, sehingga cable boleh tetap
 * memakai port miliknya sendiri (US-CAB-02 AC1).
 */
export function checkCableEnds(a: CableEnd, b: CableEnd, type: CableType): CableProblem[] {
  const problems: CableProblem[] = [];
  for (const [side, end] of [
    ["A", a],
    ["B", b],
  ] as const) {
    if (!canConnectDevice(end.deviceStatus)) {
      problems.push({
        code: "device_inactive",
        side,
        deviceName: end.deviceName,
        status: end.deviceStatus,
      });
    }
    if (end.usedByCable) {
      problems.push({
        code: "port_in_use",
        side,
        portName: end.portName,
        deviceName: end.deviceName,
        label: end.usedByCable,
      });
    }
  }
  if (a.deviceId === b.deviceId) {
    problems.push({ code: "same_device", deviceName: a.deviceName });
  } else if (!portKindsMatch(a.kind, b.kind)) {
    problems.push(
      a.kind === "data" || b.kind === "data"
        ? { code: "kind_mismatch" }
        : { code: "power_direction" },
    );
  }
  if (!cableTypeAllowed(type, a.kind)) {
    problems.push({ code: "type_mismatch", expected: isPower(a.kind) ? "power" : "data" });
  }
  return problems;
}

/**
 * T8: untuk cable daya, port A selalu power outlet dan port B selalu power inlet. Bila user
 * memilih inlet sebagai Ujung A (misalnya "Sambungkan" dari PSU server), kedua ujung ditukar
 * sebelum disimpan. Cable data disimpan sesuai pilihan; arahnya dari port uplink (BR-22).
 */
export function orientCable<T extends { kind: PortKind }>(a: T, b: T): [T, T] {
  return a.kind === "power_inlet" && b.kind === "power_outlet" ? [b, a] : [a, b];
}

/** Label cable berpola `C-0001` (seed dan saran form). */
export const CABLE_LABEL_PATTERN = /^C-(\d+)$/;

/**
 * Saran label untuk form tambah (keputusan PR 7, P2): angka terbesar dari label berpola
 * `C-dddd` ditambah satu, minimal empat digit. Label lain diabaikan. Admin tetap boleh
 * menggantinya; keunikan dicek server.
 */
export function nextCableLabel(labels: readonly string[]): string {
  let max = 0;
  for (const label of labels) {
    const match = CABLE_LABEL_PATTERN.exec(label.trim());
    if (match) max = Math.max(max, Number(match[1]));
  }
  return `C-${String(max + 1).padStart(4, "0")}`;
}

/**
 * Ringkas daftar nama port: nama berawalan sama dengan nomor berurutan digabung menjadi
 * rentang ("port1-port3, port6, PSU1, PSU2"). Urutan masukan dipertahankan per awalan.
 */
export function compactPortNames(names: readonly string[]): string {
  const parts: string[] = [];
  let run: { prefix: string; first: number; last: number } | null = null;
  const flush = () => {
    if (!run) return;
    parts.push(
      run.first === run.last
        ? `${run.prefix}${run.first}`
        : run.last === run.first + 1
          ? `${run.prefix}${run.first}, ${run.prefix}${run.last}`
          : `${run.prefix}${run.first}-${run.prefix}${run.last}`,
    );
    run = null;
  };
  for (const name of names) {
    const match = /^(.*?)(\d+)$/.exec(name);
    if (!match || (match[2].length > 1 && match[2].startsWith("0"))) {
      flush();
      parts.push(name);
      continue;
    }
    const prefix = match[1];
    const number = Number(match[2]);
    if (run && run.prefix === prefix && number === run.last + 1) {
      run.last = number;
      continue;
    }
    flush();
    run = { prefix, first: number, last: number };
  }
  flush();
  return parts.join(", ");
}
