import type {
  AuditAction,
  AuditEntity,
  CableColor,
  CableType,
  EffectiveDeviceStatus,
  FunctionCategory,
  IntervalUnit,
  NotificationType,
  PortKind,
  RackFace,
  WoStatus,
  WoType,
} from "@/domain/enums";
import type { Role, Skill } from "@/domain/roles";

/**
 * Label tampilan bahasa Indonesia untuk nilai enum (tech.md §4.1: label tidak disimpan di
 * database). Nama peran mengikuti PRD §5: Admin, Teknisi, Viewer.
 */
export const ROLE_LABEL: Record<Role, string> = {
  admin: "Admin",
  technician: "Teknisi",
  viewer: "Viewer",
};

export const SKILL_LABEL: Record<Skill, string> = {
  it: "IT",
  facility: "Fasilitas",
  both: "Keduanya",
};

export const FUNCTION_CATEGORY_LABEL: Record<FunctionCategory, string> = {
  it: "IT",
  facility: "Fasilitas",
};

/** Status device yang ditampilkan, termasuk Maintenance yang diturunkan (tech.md §5.3). */
export const DEVICE_STATUS_LABEL: Record<EffectiveDeviceStatus, string> = {
  stock: "Stok",
  active: "Aktif",
  maintenance: "Maintenance",
  retired: "Pensiun",
};

export const RACK_FACE_LABEL: Record<RackFace, string> = {
  front: "Depan",
  rear: "Belakang",
};

export const PORT_KIND_LABEL: Record<PortKind, string> = {
  data: "Data",
  power_inlet: "Power inlet",
  power_outlet: "Power outlet",
};

export const CABLE_TYPE_LABEL: Record<CableType, string> = {
  cat6: "Cat6",
  fiber: "Fiber",
  dac: "DAC",
  power: "Power",
};

export const CABLE_COLOR_LABEL: Record<CableColor, string> = {
  blue: "Biru",
  yellow: "Kuning",
  green: "Hijau",
  red: "Merah",
  orange: "Oranye",
  black: "Hitam",
  gray: "Abu-abu",
  white: "Putih",
};

/** Satuan interval, dipakai di dalam kalimat ("setiap 3 bulan"). */
export const INTERVAL_UNIT_LABEL: Record<IntervalUnit, string> = {
  day: "hari",
  week: "minggu",
  month: "bulan",
};

export const WO_TYPE_LABEL: Record<WoType, string> = {
  preventive: "Preventif",
  corrective: "Korektif",
};

export const WO_STATUS_LABEL: Record<WoStatus, string> = {
  scheduled: "Terjadwal",
  in_progress: "Dikerjakan",
  done: "Selesai",
  cancelled: "Dibatalkan",
};

/** Jenis notifikasi (design.md HAL-04). */
export const NOTIFICATION_TYPE_LABEL: Record<NotificationType, string> = {
  assigned: "Penugasan",
  due_reminder: "Pengingat tenggat",
  unassigned: "WO tanpa teknisi",
  overdue: "WO terlambat",
};

/** Kolom aksi di audit log (design.md HAL-27). */
export const AUDIT_ACTION_LABEL: Record<AuditAction, string> = {
  create: "Buat",
  update: "Ubah",
  delete: "Hapus",
  wo_start: "Mulai WO",
  wo_complete: "Selesaikan WO",
  wo_cancel: "Batalkan WO",
  user_deactivate: "Nonaktifkan user",
  user_activate: "Aktifkan user",
  password_reset: "Atur ulang password",
  password_change: "Ganti password",
};

/** Jenis objek di audit log; nama entitas tetap bahasa Inggris (PRD §2.1). */
export const AUDIT_ENTITY_LABEL: Record<AuditEntity, string> = {
  site: "Site",
  room: "Room",
  rack: "Rack",
  manufacturer: "Manufacturer",
  device_function: "Device function",
  model: "Model",
  device: "Device",
  cable: "Cable",
  maintenance_plan: "Maintenance plan",
  work_order: "Work order",
  user: "User",
};

/** "Teknisi · IT" untuk Teknisi, selain itu nama peran saja (wireframe MOD-10). */
export function roleWithSkill(role: Role, skill: Skill | null | undefined): string {
  return role === "technician" && skill
    ? `${ROLE_LABEL[role]} · ${SKILL_LABEL[skill]}`
    : ROLE_LABEL[role];
}

/** Status user (HAL-25); disimpan sebagai kolom `banned` (tech.md §4.2). */
export type UserStatus = "active" | "inactive";

export const USER_STATUS_LABEL: Record<UserStatus, string> = {
  active: "Aktif",
  inactive: "Nonaktif",
};

/** Pelaku audit tanpa user (cron, US-AUD-01 AC1). */
export const SYSTEM_ACTOR_LABEL = "Sistem";
