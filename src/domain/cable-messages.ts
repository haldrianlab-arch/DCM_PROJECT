/**
 * Kalimat untuk cable dan panel dampak (US-CAB-01, US-CAB-02, US-IMP-01 s.d. US-IMP-05;
 * design.md §6.2, HAL-11, HAL-12, KOM-36, KOM-40, MOD-06).
 *
 * Murni: tanpa database, Next.js, atau React.
 */
import type { CableProblem, CableEndSide } from "./cable-rules";
import { compactPortNames } from "./cable-rules";
import type { ImpactGroup, ImpactOutcome } from "./chain-impact";
import { joinList } from "./device-messages";
import type { DeviceStatus } from "./enums";

const STATUS_WORD: Record<DeviceStatus, string> = {
  stock: "Stok",
  active: "Aktif",
  retired: "Pensiun",
};

export const CABLE_NOT_FOUND_MESSAGE = "Cable tidak ditemukan. Muat ulang halaman.";
export const PORT_NOT_FOUND_MESSAGE = "Port tidak ditemukan. Muat ulang halaman.";

/** US-CAB-01 AC6. */
export function cableLabelDuplicateMessage(label: string): string {
  return `Label ${label} sudah dipakai. Pakai label lain.`;
}

/** US-CAB-01 AC2: port sudah tersambung cable lain. */
export function portInUseMessage(portName: string, deviceName: string, label: string): string {
  return `Port ${portName} di ${deviceName} sudah tersambung cable ${label}. Pilih port lain.`;
}

/** US-CAB-01 AC3. */
export const KIND_MISMATCH_MESSAGE = "Port data hanya dapat disambung ke port data.";
/** US-CAB-01 AC4. */
export const POWER_DIRECTION_MESSAGE = "Cable daya harus menyambung power inlet ke power outlet.";
/** US-CAB-01 AC8 (keputusan PR 7, P4). */
export const POWER_TYPE_MESSAGE = "Cable daya harus bertipe Power.";
export const DATA_TYPE_MESSAGE = "Tipe Power hanya untuk port daya. Pilih Cat6, Fiber, atau DAC.";

/** US-CAB-01 AC5. */
export function sameDeviceMessage(deviceName: string): string {
  return `Kedua ujung berada di ${deviceName}. Pilih device lain untuk Ujung B.`;
}

/** US-CAB-01 AC7 (keputusan PR 7, P4). */
export function inactiveDeviceMessage(deviceName: string, status: DeviceStatus): string {
  return `${deviceName} berstatus ${STATUS_WORD[status]}. Hanya device Aktif atau Maintenance yang dapat disambung cable.`;
}

const PORT_FIELD: Record<CableEndSide, "portAId" | "portBId"> = { A: "portAId", B: "portBId" };

/** Pesan satu masalah beserta kolom form tempatnya ditampilkan. */
export function cableProblemMessage(problem: CableProblem): { field: string; message: string } {
  switch (problem.code) {
    case "port_in_use":
      return {
        field: PORT_FIELD[problem.side],
        message: portInUseMessage(problem.portName, problem.deviceName, problem.label),
      };
    case "device_inactive":
      return {
        field: PORT_FIELD[problem.side],
        message: inactiveDeviceMessage(problem.deviceName, problem.status),
      };
    case "same_device":
      return { field: "portBId", message: sameDeviceMessage(problem.deviceName) };
    case "kind_mismatch":
      return { field: "portBId", message: KIND_MISMATCH_MESSAGE };
    case "power_direction":
      return { field: "portBId", message: POWER_DIRECTION_MESSAGE };
    case "type_mismatch":
      return {
        field: "type",
        message: problem.expected === "power" ? POWER_TYPE_MESSAGE : DATA_TYPE_MESSAGE,
      };
  }
}

/** Pesan per kolom (yang pertama untuk setiap kolom). */
export function cableProblemFieldErrors(problems: readonly CableProblem[]): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const problem of problems) {
    const { field, message } = cableProblemMessage(problem);
    errors[field] ??= message;
  }
  return errors;
}

/** KOM-40: Ujung B dikosongkan setelah Ujung A diganti. */
export const END_B_CLEARED_KIND_MESSAGE =
  "Ujung B dikosongkan karena jenis port-nya tidak cocok dengan Ujung A.";
export const END_B_CLEARED_DEVICE_MESSAGE =
  "Ujung B dikosongkan karena device-nya sama dengan Ujung A.";

export type HiddenPortReason = "used" | "kind";

/**
 * KOM-40: keterangan port yang disembunyikan, misalnya *"21 port disembunyikan: port1-port3,
 * port6-port20 sudah tersambung; PSU1, PSU2 jenis tidak cocok."*
 */
export function hiddenPortsText(hidden: readonly { name: string; reason: HiddenPortReason }[]) {
  if (hidden.length === 0) return null;
  const part = (reason: HiddenPortReason, text: string) => {
    const names = hidden.filter((port) => port.reason === reason).map((port) => port.name);
    return names.length > 0 ? `${compactPortNames(names)} ${text}` : null;
  };
  const parts = [part("used", "sudah tersambung"), part("kind", "jenis tidak cocok")].filter(
    (p): p is string => p !== null,
  );
  return `${hidden.length.toLocaleString("id-ID")} port disembunyikan: ${parts.join("; ")}.`;
}

/** MOD-06 Lepas cable (US-CAB-02 AC2). */
export function detachCableTitle(label: string): string {
  return `Lepas cable ${label}?`;
}

export function detachCableDescription(endA: string, endB: string): string {
  return `Sambungan ${endA} dan ${endB} diputus; kedua port menjadi kosong.`;
}

/** "srv-db-01 · eth0" (design.md HAL-11). */
export function cableEndText(deviceName: string, portName: string): string {
  return `${deviceName} · ${portName}`;
}

// ---------------------------------------------------------------------------
// KOM-36 Panel dampak
// ---------------------------------------------------------------------------

export const NO_CONNECTIONS_MESSAGE = "Tidak ada device terhubung.";

const formatCount = (n: number) => n.toLocaleString("id-ID");

/**
 * Judul KOM-36. Bila ada device tidak langsung, judul menyebut berapa yang tersambung langsung
 * (tinjauan preview PR 9: "18 device terhubung ke ups-01" terbaca seolah 18 cable ke ups-01).
 */
export function impactPanelTitle(total: number, deviceName: string, direct = total): string {
  const head = `${formatCount(total)} device terhubung ke ${deviceName}`;
  if (direct >= total) return head;
  return `${head}: ${formatCount(direct)} langsung, ${formatCount(total - direct)} lewat device lain`;
}

export const IMPACT_GROUP_LABEL: Record<ImpactGroup, string> = { data: "Data", power: "Daya" };

/** Bentuk pendek label hasil untuk ringkasan kelompok. */
const IMPACT_OUTCOME_SHORT: Record<ImpactGroup, Record<ImpactOutcome, string>> = {
  power: {
    down: "ikut mati",
    backup: "tetap menyala lewat jalur cadangan",
    backup_maintenance: "jalur cadangannya sedang Maintenance",
  },
  data: {
    down: "ikut terputus",
    backup: "tetap terhubung lewat jalur cadangan",
    backup_maintenance: "jalur cadangannya sedang Maintenance",
  },
};

/** Penyebab label jalur cadangan Maintenance: "ups-02, WO-0017" (keputusan PR 10, P1). */
export function maintenanceCauseText(
  causes: readonly { name: string; woNumbers: readonly string[] }[],
): string {
  return causes.map((cause) => [cause.name, ...cause.woNumbers].join(", ")).join("; ");
}

/**
 * Keterangan di bawah judul kelompok (US-IMP-03): label menggambarkan akibat, bukan kondisi,
 * diikuti ringkasan jumlah per label (tinjauan preview PR 9) agar pembaca tidak menghitung baris.
 * Device yang jalur cadangannya sedang Maintenance menyebut penyebabnya (keputusan PR 10, P1):
 * "Bila ups-01 dimatikan: 5 ikut mati dan 18 jalur cadangannya sedang Maintenance (ups-02,
 * WO-0017)."
 */
export function impactCaption(
  deviceName: string,
  group: ImpactGroup,
  outcomes: { down: number; backup: number; backup_maintenance?: number },
  causes: readonly { name: string; woNumbers: readonly string[] }[] = [],
): string {
  const parts = (["down", "backup", "backup_maintenance"] as const)
    .filter((outcome) => (outcomes[outcome] ?? 0) > 0)
    .map((outcome) => {
      const text = `${formatCount(outcomes[outcome] ?? 0)} ${IMPACT_OUTCOME_SHORT[group][outcome]}`;
      return outcome === "backup_maintenance" && causes.length > 0
        ? `${text} (${maintenanceCauseText(causes)})`
        : text;
    });
  return `Bila ${deviceName} dimatikan: ${joinList(parts)}.`;
}

/** Label di ujung baris device hilir (US-IMP-03, US-IMP-05 AC2; keputusan PR 10, P1). */
export const IMPACT_OUTCOME_LABEL: Record<ImpactGroup, Record<ImpactOutcome, string>> = {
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
};

/** Keterangan device tidak langsung (US-IMP-04 AC1, US-IMP-05 AC1). */
export function impactViaText(viaName: string): string {
  return `lewat ${viaName}`;
}

/** Daftar port bila satu device tersambung lewat beberapa cable: "PSU1 dan PSU2". */
export function portListText(names: readonly string[]): string {
  return joinList(names);
}
