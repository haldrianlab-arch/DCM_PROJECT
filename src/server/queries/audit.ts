/**
 * Query baca audit log (US-AUD-01): HAL-27 Audit log dengan filter (AC2), tab Riwayat di HAL-10
 * (AC4), dan isi MOD-09 (KOM-45). Hanya membaca; aplikasi tidak punya fungsi ubah atau hapus
 * audit (AC3).
 *
 * Perbandingan Sebelum/Sesudah dihitung di server dengan `auditDiff` (keputusan PR 8 P4):
 * semua id objek terkait dari satu halaman dicari namanya sekaligus, satu query per jenis.
 */
import { and, count, desc, eq, gte, inArray, isNull, lt, type SQL } from "drizzle-orm";

import {
  auditDiff,
  auditEntityHref,
  auditRefIds,
  type AuditDiffRow,
  type AuditRefKind,
} from "@/domain/audit-diff";
import { wibDayRange, type IsoDate } from "@/domain/dates";
import type { AuditAction, AuditEntity } from "@/domain/enums";
import { SYSTEM_ACTOR_LABEL } from "@/lib/labels";
import { clampPage, PAGE_SIZE } from "@/lib/list-params";
import {
  auditLogs,
  cables,
  deviceFunctions,
  devices,
  maintenancePlans,
  manufacturers,
  models,
  racks,
  rooms,
  sites,
  user,
  workOrders,
} from "@/server/db/schema";
import type { ListPage } from "./catalog";
import type { DbLike } from "./locations";

/** Nilai filter pelaku untuk catatan tanpa user (cron). */
export const SYSTEM_ACTOR = "system";

export type AuditFilters = {
  page: number;
  /** Id user, atau `system` untuk Sistem. */
  actor?: string;
  entityType?: AuditEntity;
  from?: IsoDate;
  to?: IsoDate;
};

export type AuditEntryView = {
  id: string;
  /** Waktu kejadian, teks ISO (diformat WIB di tampilan). */
  at: string;
  actorName: string;
  action: AuditAction;
  entityType: AuditEntity;
  entityLabel: string;
  /** Tautan objek di MOD-09 bila halamannya ada dan objeknya masih ada. */
  href: string | null;
  diff: AuditDiffRow[];
};

type AuditRow = {
  id: string;
  at: Date;
  actorName: string | null;
  action: AuditAction;
  entityType: AuditEntity;
  entityId: string;
  entityLabel: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
};

const selection = {
  id: auditLogs.id,
  at: auditLogs.at,
  actorName: user.name,
  action: auditLogs.action,
  entityType: auditLogs.entityType,
  entityId: auditLogs.entityId,
  entityLabel: auditLogs.entityLabel,
  before: auditLogs.before,
  after: auditLogs.after,
};

/** Nama objek per jenis: `[tabel id, kolom nama]`. Model memakai "Manufacturer Model". */
async function namesOf(db: DbLike, kind: AuditRefKind | "cable" | "work_order", ids: string[]) {
  if (ids.length === 0) return [];
  switch (kind) {
    case "site":
      return db
        .select({ id: sites.id, name: sites.name })
        .from(sites)
        .where(inArray(sites.id, ids));
    case "room":
      return db
        .select({ id: rooms.id, name: rooms.name })
        .from(rooms)
        .where(inArray(rooms.id, ids));
    case "rack":
      return db
        .select({ id: racks.id, name: racks.name })
        .from(racks)
        .where(inArray(racks.id, ids));
    case "manufacturer":
      return db
        .select({ id: manufacturers.id, name: manufacturers.name })
        .from(manufacturers)
        .where(inArray(manufacturers.id, ids));
    case "device_function":
      return db
        .select({ id: deviceFunctions.id, name: deviceFunctions.name })
        .from(deviceFunctions)
        .where(inArray(deviceFunctions.id, ids));
    case "model": {
      const rows = await db
        .select({ id: models.id, model: models.name, maker: manufacturers.name })
        .from(models)
        .innerJoin(manufacturers, eq(manufacturers.id, models.manufacturerId))
        .where(inArray(models.id, ids));
      return rows.map((row) => ({ id: row.id, name: `${row.maker} ${row.model}` }));
    }
    case "device":
      return db
        .select({ id: devices.id, name: devices.name })
        .from(devices)
        .where(inArray(devices.id, ids));
    case "maintenance_plan":
      return db
        .select({ id: maintenancePlans.id, name: maintenancePlans.title })
        .from(maintenancePlans)
        .where(inArray(maintenancePlans.id, ids));
    case "user":
      return db.select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, ids));
    case "cable":
      return db
        .select({ id: cables.id, name: cables.label })
        .from(cables)
        .where(inArray(cables.id, ids));
    case "work_order":
      return db
        .select({ id: workOrders.id, name: workOrders.number })
        .from(workOrders)
        .where(inArray(workOrders.id, ids));
  }
}

/** Jenis objek audit yang punya halaman, dan tabel untuk memeriksa objeknya masih ada. */
const ENTITY_KIND: Partial<Record<AuditEntity, AuditRefKind | "cable" | "work_order">> = {
  site: "site",
  room: "room",
  rack: "rack",
  manufacturer: "manufacturer",
  device_function: "device_function",
  model: "model",
  device: "device",
  maintenance_plan: "maintenance_plan",
  user: "user",
  cable: "cable",
  work_order: "work_order",
};

/** Ubah baris audit menjadi tampilan: nama pelaku, tautan objek, dan perbandingan. */
async function toViews(db: DbLike, rows: AuditRow[]): Promise<AuditEntryView[]> {
  const wanted = auditRefIds(rows);
  for (const row of rows) {
    const kind = ENTITY_KIND[row.entityType];
    if (!kind) continue;
    const ids = wanted.get(kind as AuditRefKind) ?? new Set<string>();
    ids.add(row.entityId);
    wanted.set(kind as AuditRefKind, ids);
  }
  const found = await Promise.all(
    [...wanted.entries()].map(([kind, ids]) => namesOf(db, kind, [...ids])),
  );
  const refs: Record<string, string> = {};
  for (const list of found) for (const item of list) refs[item.id] = item.name;

  return rows.map((row) => ({
    id: row.id,
    at: row.at.toISOString(),
    actorName: row.actorName ?? SYSTEM_ACTOR_LABEL,
    action: row.action,
    entityType: row.entityType,
    entityLabel: row.entityLabel,
    href: refs[row.entityId] !== undefined ? auditEntityHref(row.entityType, row.entityId) : null,
    diff: auditDiff(row.entityType, row.before, row.after, refs),
  }));
}

function auditWhere(filters: AuditFilters): SQL | undefined {
  const { start, end } = wibDayRange(filters.from ?? null, filters.to ?? null);
  return and(
    filters.actor === SYSTEM_ACTOR
      ? isNull(auditLogs.actorId)
      : filters.actor
        ? eq(auditLogs.actorId, filters.actor)
        : undefined,
    filters.entityType ? eq(auditLogs.entityType, filters.entityType) : undefined,
    start ? gte(auditLogs.at, start) : undefined,
    end ? lt(auditLogs.at, end) : undefined,
  );
}

/** HAL-27: terbaru dulu, 25 baris per halaman (AC2: filter pelaku, jenis objek, tanggal WIB). */
export async function listAuditLogs(
  db: DbLike,
  filters: AuditFilters,
): Promise<ListPage<AuditEntryView>> {
  const where = auditWhere(filters);
  const [{ n: total }] = await db.select({ n: count() }).from(auditLogs).where(where);
  const page = clampPage(filters.page, total);
  const rows = await db
    .select(selection)
    .from(auditLogs)
    .leftJoin(user, eq(user.id, auditLogs.actorId))
    .where(where)
    .orderBy(desc(auditLogs.at), desc(auditLogs.id))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  return { total, page, rows: await toViews(db, rows) };
}

/** HAL-10 tab Riwayat (AC4): audit device itu saja, terbaru dulu. */
export async function getDeviceHistory(db: DbLike, deviceId: string): Promise<AuditEntryView[]> {
  const rows = await db
    .select(selection)
    .from(auditLogs)
    .leftJoin(user, eq(user.id, auditLogs.actorId))
    .where(and(eq(auditLogs.entityType, "device"), eq(auditLogs.entityId, deviceId)))
    .orderBy(desc(auditLogs.at), desc(auditLogs.id));
  return toViews(db, rows);
}
