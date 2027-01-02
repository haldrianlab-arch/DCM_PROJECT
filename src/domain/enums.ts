/**
 * Nilai tetap yang disimpan di database sebagai enum PostgreSQL (tech.md §4.1).
 * Satu sumber: skema Drizzle, validasi Zod, dan label tampilan (`lib/labels.ts`) memakai
 * daftar yang sama. Peran dan keahlian ada di `roles.ts`.
 *
 * Murni: tanpa database, Next.js, atau React.
 */

/** Kategori device function; menentukan teknisi yang dapat ditugaskan (BR-12). */
export const FUNCTION_CATEGORIES = ["it", "facility"] as const;
export type FunctionCategory = (typeof FUNCTION_CATEGORIES)[number];

/** Status device yang disimpan. Maintenance tidak disimpan, melainkan diturunkan (T14). */
export const DEVICE_STATUSES = ["stock", "active", "retired"] as const;
export type DeviceStatus = (typeof DEVICE_STATUSES)[number];

/** Status yang ditampilkan: status tersimpan ditambah Maintenance (tech.md §5.3). */
export const EFFECTIVE_DEVICE_STATUSES = ["stock", "active", "maintenance", "retired"] as const;
export type EffectiveDeviceStatus = (typeof EFFECTIVE_DEVICE_STATUSES)[number];

export const RACK_FACES = ["front", "rear"] as const;
export type RackFace = (typeof RACK_FACES)[number];

/** Jenis port (BR-06): data, power inlet (colokan masuk), power outlet (stopkontak). */
export const PORT_KINDS = ["data", "power_inlet", "power_outlet"] as const;
export type PortKind = (typeof PORT_KINDS)[number];

export const CABLE_TYPES = ["cat6", "fiber", "dac", "power"] as const;
export type CableType = (typeof CABLE_TYPES)[number];

/**
 * Warna cable (keputusan PR 7, P3): daftar tetap agar data seragam dan setiap warna punya
 * token `cable-*` untuk lingkaran warnanya. Disimpan sebagai kode di kolom teks `color`.
 */
export const CABLE_COLORS = [
  "blue",
  "yellow",
  "green",
  "red",
  "orange",
  "black",
  "gray",
  "white",
] as const;
export type CableColor = (typeof CABLE_COLORS)[number];

export const INTERVAL_UNITS = ["day", "week", "month"] as const;
export type IntervalUnit = (typeof INTERVAL_UNITS)[number];

/** Jenis WO (BR-17, EN 13306). */
export const WO_TYPES = ["preventive", "corrective"] as const;
export type WoType = (typeof WO_TYPES)[number];

/** Status WO. "Terlambat" tidak disimpan, dihitung (BR-10). */
export const WO_STATUSES = ["scheduled", "in_progress", "done", "cancelled"] as const;
export type WoStatus = (typeof WO_STATUSES)[number];

/** Status WO yang masih terbuka (BR-08). */
export const OPEN_WO_STATUSES = ["scheduled", "in_progress"] as const satisfies readonly WoStatus[];

export const NOTIFICATION_TYPES = ["assigned", "due_reminder", "unassigned", "overdue"] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

/**
 * Aksi audit (tech.md §4.1, keputusan PR 3): buat, ubah, hapus, ditambah aksi bermakna
 * agar audit log mudah dibaca ("Rina memulai WO-0012"). Aksi baru ditambah lewat migrasi.
 */
export const AUDIT_ACTIONS = [
  "create",
  "update",
  "delete",
  "wo_start",
  "wo_complete",
  "wo_cancel",
  "user_deactivate",
  "user_activate",
  "password_reset",
  // PR 16 (US-AUTH-04): user mengganti password sendiri di HAL-31.
  "password_change",
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

/** Jenis objek yang dicatat di audit log (US-AUD-01 AC1). */
export const AUDIT_ENTITIES = [
  "site",
  "room",
  "rack",
  "manufacturer",
  "device_function",
  "model",
  "device",
  "cable",
  "maintenance_plan",
  "work_order",
  "user",
] as const;
export type AuditEntity = (typeof AUDIT_ENTITIES)[number];

/** Nama counter nomor berurutan (T15). */
export const COUNTER_NAMES = ["asset_tag", "wo_number"] as const;
export type CounterName = (typeof COUNTER_NAMES)[number];
