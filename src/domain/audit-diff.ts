/**
 * Perbandingan audit (KOM-45, MOD-09; US-AUD-01 AC1; keputusan PR 8 P4).
 *
 * Kolom `before`/`after` audit menyimpan baris apa adanya (misalnya device dengan `rackId`
 * berupa uuid). Berkas ini menerjemahkannya saat ditampilkan: label field bahasa Indonesia
 * (PRD Lampiran C), nilai diformat (label enum, tanggal, U, W, meter), field teknis
 * disembunyikan, dan field `...Id` diganti nama objeknya dari `refs` yang dicari server sekaligus.
 * Field yang berubah diletakkan paling atas.
 *
 * Murni: tanpa database, Next.js, atau React.
 */
import { formatDate, formatDateTime, formatNumber } from "@/lib/format";
import {
  CABLE_COLOR_LABEL,
  CABLE_TYPE_LABEL,
  DEVICE_STATUS_LABEL,
  FUNCTION_CATEGORY_LABEL,
  INTERVAL_UNIT_LABEL,
  PORT_KIND_LABEL,
  RACK_FACE_LABEL,
  ROLE_LABEL,
  SKILL_LABEL,
  WO_STATUS_LABEL,
  WO_TYPE_LABEL,
} from "@/lib/labels";
import type { AuditEntity } from "./enums";

type Snapshot = Record<string, unknown> | null | undefined;

/** Jenis objek yang dirujuk field `...Id` (menentukan tabel yang dicari server). */
export type AuditRefKind =
  | "site"
  | "room"
  | "rack"
  | "manufacturer"
  | "device_function"
  | "model"
  | "device"
  | "maintenance_plan"
  | "user";

type FieldFormat =
  | { kind: "text" }
  | { kind: "number"; unit?: "U" | "W" | "m" }
  | { kind: "date" }
  | { kind: "datetime" }
  | { kind: "bool" }
  | { kind: "enum"; labels: Record<string, string> }
  | { kind: "ref"; ref: AuditRefKind }
  | { kind: "list" }
  | { kind: "portTemplates" };

type FieldDef = { label: string; format: FieldFormat };

const text: FieldFormat = { kind: "text" };
const ref = (kind: AuditRefKind): FieldFormat => ({ kind: "ref", ref: kind });
const enumOf = (labels: Record<string, string>): FieldFormat => ({ kind: "enum", labels });

/** Status user disimpan sebagai kolom `banned` (tech.md §4.2): `false` = Aktif. */
const USER_STATUS_LABEL: Record<string, string> = { false: "Aktif", true: "Nonaktif" };

/**
 * Field yang dikenal, dalam urutan tampil. Satu nama field punya satu arti di semua entitas,
 * kecuali yang ditimpa `ENTITY_FIELDS`.
 */
const FIELDS: Record<string, FieldDef> = {
  number: { label: "Nomor WO", format: text },
  label: { label: "Label", format: text },
  title: { label: "Judul", format: text },
  name: { label: "Nama", format: text },
  email: { label: "Email", format: text },
  role: { label: "Peran", format: enumOf(ROLE_LABEL) },
  skill: { label: "Keahlian", format: enumOf(SKILL_LABEL) },
  banned: { label: "Status", format: enumOf(USER_STATUS_LABEL) },
  assetTag: { label: "Asset tag", format: text },
  status: { label: "Status", format: enumOf(DEVICE_STATUS_LABEL) },
  category: { label: "Kategori", format: enumOf(FUNCTION_CATEGORY_LABEL) },
  manufacturerName: { label: "Manufacturer", format: text },
  manufacturerId: { label: "Manufacturer", format: ref("manufacturer") },
  modelId: { label: "Model", format: ref("model") },
  functionId: { label: "Device function", format: ref("device_function") },
  siteId: { label: "Site", format: ref("site") },
  roomId: { label: "Room", format: ref("room") },
  rackId: { label: "Rack", format: ref("rack") },
  positionU: { label: "Posisi U", format: { kind: "number" } },
  face: { label: "Sisi", format: enumOf(RACK_FACE_LABEL) },
  heightU: { label: "Tinggi", format: { kind: "number", unit: "U" } },
  fullDepth: { label: "Full-depth", format: { kind: "bool" } },
  maxPowerW: { label: "Daya maksimum", format: { kind: "number", unit: "W" } },
  powerCapacityW: { label: "Kapasitas daya", format: { kind: "number", unit: "W" } },
  serial: { label: "Serial number", format: text },
  purchaseDate: { label: "Tanggal beli", format: { kind: "date" } },
  vendor: { label: "Vendor", format: text },
  warrantyEnd: { label: "Akhir garansi", format: { kind: "date" } },
  type: { label: "Tipe", format: enumOf(CABLE_TYPE_LABEL) },
  color: { label: "Warna", format: enumOf(CABLE_COLOR_LABEL) },
  lengthM: { label: "Panjang", format: { kind: "number", unit: "m" } },
  endA: { label: "Ujung A", format: text },
  endB: { label: "Ujung B", format: text },
  deviceId: { label: "Device", format: ref("device") },
  planId: { label: "Maintenance plan", format: ref("maintenance_plan") },
  intervalValue: { label: "Interval", format: { kind: "number" } },
  intervalUnit: { label: "Satuan interval", format: enumOf(INTERVAL_UNIT_LABEL) },
  nextDue: { label: "Tenggat berikutnya", format: { kind: "date" } },
  active: { label: "Aktif", format: { kind: "bool" } },
  defaultTechnicianId: { label: "Teknisi bawaan", format: ref("user") },
  technicianId: { label: "Teknisi", format: ref("user") },
  problem: { label: "Deskripsi masalah", format: text },
  due: { label: "Tenggat", format: { kind: "date" } },
  resultNote: { label: "Catatan hasil", format: text },
  cancelReason: { label: "Alasan pembatalan", format: text },
  startedAt: { label: "Waktu mulai", format: { kind: "datetime" } },
  completedAt: { label: "Waktu selesai", format: { kind: "datetime" } },
  cancelledAt: { label: "Waktu dibatalkan", format: { kind: "datetime" } },
  createdBy: { label: "Dibuat oleh", format: ref("user") },
  ports: { label: "Port", format: { kind: "list" } },
  items: { label: "Checklist", format: { kind: "list" } },
  photos: { label: "Foto bukti", format: { kind: "list" } },
  portTemplates: { label: "Port template", format: { kind: "portTemplates" } },
};

/** Status maintenance plan disimpan sebagai kolom `active` (keputusan PR 9, P5). */
const PLAN_STATUS_LABEL: Record<string, string> = { true: "Aktif", false: "Nonaktif" };

/** Arti field yang berbeda per entitas (status dan tipe WO, status maintenance plan). */
const ENTITY_FIELDS: Partial<Record<AuditEntity, Record<string, FieldDef>>> = {
  maintenance_plan: {
    active: { label: "Status", format: enumOf(PLAN_STATUS_LABEL) },
  },
  work_order: {
    status: { label: "Status", format: enumOf(WO_STATUS_LABEL) },
    type: { label: "Jenis", format: enumOf(WO_TYPE_LABEL) },
  },
};

/**
 * Field teknis yang tidak ditampilkan: id baris, data internal Better Auth, dan id port cable
 * (ujung cable sudah tersimpan dalam bentuk terbaca, `endA`/`endB`).
 */
const HIDDEN_FIELDS = new Set([
  "id",
  "emailVerified",
  "image",
  "banReason",
  "banExpires",
  "portAId",
  "portBId",
]);

export const DELETED_REF = "(sudah dihapus)";
const EMPTY = "—";

function fieldDef(entity: AuditEntity, key: string): FieldDef {
  return ENTITY_FIELDS[entity]?.[key] ?? FIELDS[key] ?? { label: key, format: text };
}

function isHidden(key: string, before: Snapshot, after: Snapshot): boolean {
  if (HIDDEN_FIELDS.has(key)) return true;
  // Model menyimpan nama manufacturer langsung; id-nya tidak perlu tampil dua kali.
  if (key === "manufacturerId") {
    return (
      (before ?? {})["manufacturerName"] !== undefined ||
      (after ?? {})["manufacturerName"] !== undefined
    );
  }
  return false;
}

function portTemplateText(port: unknown): string {
  if (!port || typeof port !== "object") return String(port);
  const { name, kind, isUplink } = port as { name?: unknown; kind?: unknown; isUplink?: unknown };
  const kindLabel =
    typeof kind === "string" ? (PORT_KIND_LABEL as Record<string, string>)[kind] : undefined;
  const notes = [kindLabel, isUplink === true ? "uplink" : undefined].filter(Boolean);
  return notes.length > 0 ? `${String(name)} (${notes.join(", ")})` : String(name);
}

/** Nilai satu field dalam bentuk terbaca. */
export function formatAuditValue(
  def: FieldDef,
  value: unknown,
  refs: Readonly<Record<string, string>>,
): string {
  if (value === null || value === undefined || value === "") return EMPTY;
  const format = def.format;
  switch (format.kind) {
    case "number": {
      const n = typeof value === "number" ? value : Number(value);
      if (!Number.isFinite(n)) return String(value);
      if (format.unit === "U") return `${formatNumber(n)}U`;
      if (format.unit) return `${formatNumber(n)} ${format.unit}`;
      return formatNumber(n);
    }
    case "date":
      return typeof value === "string" ? formatDate(value) : String(value);
    case "datetime":
      return typeof value === "string" ? formatDateTime(value, true) : String(value);
    case "bool":
      return value === true ? "Ya" : value === false ? "Tidak" : String(value);
    case "enum":
      return format.labels[String(value)] ?? String(value);
    case "ref":
      return typeof value === "string" ? (refs[value] ?? DELETED_REF) : String(value);
    case "list":
      return Array.isArray(value)
        ? value.length > 0
          ? value.map(String).join(", ")
          : EMPTY
        : String(value);
    case "portTemplates":
      return Array.isArray(value)
        ? value.length > 0
          ? value.map(portTemplateText).join(", ")
          : EMPTY
        : String(value);
    case "text":
      return typeof value === "object" ? JSON.stringify(value) : String(value);
  }
}

export type AuditDiffRow = {
  field: string;
  label: string;
  /** `null` bila sisi itu tidak ada (aksi Buat: Sebelum; aksi Hapus: Sesudah). */
  before: string | null;
  after: string | null;
  changed: boolean;
};

function sameValue(a: unknown, b: unknown): boolean {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

/** Urutan field: sesuai daftar `FIELDS`, field yang tidak dikenal di belakang. */
const ORDER = new Map(Object.keys(FIELDS).map((key, index) => [key, index]));

/**
 * KOM-45: daftar field dengan nilai Sebelum dan Sesudah. Field yang berubah di atas (aksi
 * Buat dan Hapus: semua field dianggap berubah karena salah satu sisinya kosong).
 */
export function auditDiff(
  entity: AuditEntity,
  before: Snapshot,
  after: Snapshot,
  refs: Readonly<Record<string, string>> = {},
): AuditDiffRow[] {
  const keys = [...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])]
    .filter((key) => !isHidden(key, before, after))
    .sort((a, b) => (ORDER.get(a) ?? 999) - (ORDER.get(b) ?? 999));

  const rows = keys.map((key): AuditDiffRow => {
    const def = fieldDef(entity, key);
    const b = before ? before[key] : undefined;
    const a = after ? after[key] : undefined;
    return {
      field: key,
      label: def.label,
      before: before ? formatAuditValue(def, b, refs) : null,
      after: after ? formatAuditValue(def, a, refs) : null,
      changed: !before || !after || !sameValue(b, a),
    };
  });
  return [...rows.filter((row) => row.changed), ...rows.filter((row) => !row.changed)];
}

/** Id objek yang perlu dicari namanya untuk `auditDiff`, dikelompokkan per jenis. */
export function auditRefIds(
  entries: ReadonlyArray<{ entityType: AuditEntity; before: Snapshot; after: Snapshot }>,
): Map<AuditRefKind, Set<string>> {
  const result = new Map<AuditRefKind, Set<string>>();
  for (const entry of entries) {
    for (const side of [entry.before, entry.after]) {
      for (const [key, value] of Object.entries(side ?? {})) {
        const def = fieldDef(entry.entityType, key);
        if (def.format.kind !== "ref" || typeof value !== "string") continue;
        const ids = result.get(def.format.ref) ?? new Set<string>();
        ids.add(value);
        result.set(def.format.ref, ids);
      }
    }
  }
  return result;
}

/**
 * Tautan objek di MOD-09 bila halamannya ada (design.md §5.1). Site dan room tampil di halaman
 * Lokasi; manufacturer dan device function di daftarnya; maintenance plan di HAL-18 (PR 9); WO
 * di HAL-15 (PR 10). Server tetap memastikan objeknya masih ada sebelum memakai tautan ini.
 */
export function auditEntityHref(entity: AuditEntity, id: string): string | null {
  switch (entity) {
    case "device":
      return `/devices/${id}`;
    case "rack":
      return `/racks/${id}`;
    case "model":
      return `/models/${id}`;
    case "user":
      return `/users/${id}/edit`;
    case "cable":
      return `/cables/${id}/edit`;
    case "site":
    case "room":
      return "/locations";
    case "manufacturer":
      return "/manufacturers";
    case "device_function":
      return "/device-functions";
    case "maintenance_plan":
      return `/maintenance-plans/${id}`;
    case "work_order":
      return `/work-orders/${id}`;
  }
}
