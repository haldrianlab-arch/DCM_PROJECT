/**
 * Query baca work order: HAL-13 Daftar, HAL-15 Detail, HAL-03 Tugas saya, dan tab Maintenance
 * HAL-10 (US-WO-02 s.d. US-WO-06).
 *
 * Setiap fungsi menerima `db` (koneksi biasa atau transaksi), sehingga tes integrasi dapat
 * menjalankannya di dalam transaksi yang dibatalkan (tech.md §7). Terlambat (BR-10) dihitung
 * dari `today` WIB yang diberikan pemanggil, tidak disimpan.
 */
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  inArray,
  isNull,
  lt,
  lte,
  ne,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import {
  OPEN_WO_STATUSES,
  WO_STATUSES,
  WO_TYPES,
  type DeviceStatus,
  type FunctionCategory,
  type IntervalUnit,
  type WoStatus,
  type WoType,
} from "@/domain/enums";
import { ATTENTION_DAYS } from "@/domain/dashboard";
import { addDays } from "@/domain/dates";
import type { Role, Skill } from "@/domain/roles";
import { formatShortLocation } from "@/lib/format";
import { clampPage, likePattern, PAGE_SIZE, type ListParams } from "@/lib/list-params";
import {
  deviceFunctions,
  devices,
  maintenancePlans,
  models,
  racks,
  rooms,
  user,
  workOrderItems,
  workOrderPhotos,
  workOrders,
} from "@/server/db/schema";
import type { ListPage } from "./catalog";
import type { DbLike } from "./locations";

const technician = alias(user, "technician");
const creator = alias(user, "creator");
const doneBy = alias(user, "done_by");
const uploader = alias(user, "uploader");

const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name, "id", { numeric: true });

const isOpen = inArray(workOrders.status, [...OPEN_WO_STATUSES]);

/**
 * Urutan bawaan (keputusan PR 10, P6): WO terbuka dulu dengan tenggat terdekat (yang terlambat
 * paling atas), lalu WO tertutup dengan tenggat terbaru dulu.
 */
const defaultOrder = [
  sql`case when ${isOpen} then 0 else 1 end`,
  sql`case when ${isOpen} then ${workOrders.due} end asc nulls last`,
  sql`case when ${isOpen} then null else ${workOrders.due} end desc nulls last`,
  desc(workOrders.number),
];

/** Lokasi singkat device (design.md §6.5): kolom yang dibutuhkan `formatShortLocation`. */
const locationColumns = {
  positionU: devices.positionU,
  heightU: models.heightU,
  rackName: racks.name,
  roomName: rooms.name,
};

// ---------------------------------------------------------------------------
// HAL-13 Daftar work order
// ---------------------------------------------------------------------------

/** Filter teknisi: id teknisi, atau `none` = Belum ada teknisi (design.md HAL-13). */
export const NO_TECHNICIAN_FILTER = "none";

/**
 * Filter Tenggat (design.md HAL-13): `overdue` = hanya yang terlambat (BR-10); `week` = WO
 * terbuka bertenggat paling lambat 7 hari lagi, termasuk yang terlambat (isi "Lihat semua" kotak
 * Perlu perhatian di dashboard, keputusan PR 13 P1).
 */
export const WO_DUE_FILTERS = ["overdue", "week"] as const;
export type WoDueFilter = (typeof WO_DUE_FILTERS)[number];

export function woDueFilterOf(value: string | undefined): WoDueFilter | undefined {
  return WO_DUE_FILTERS.find((filter) => filter === value);
}

export type WoListFilters = ListParams & {
  status?: WoStatus;
  type?: WoType;
  technician?: string;
  due?: WoDueFilter;
  /** Hari ini WIB untuk filter tenggat (BR-10). */
  today: string;
};

export type WoListRow = {
  id: string;
  number: string;
  title: string;
  type: WoType;
  status: WoStatus;
  due: string;
  deviceId: string;
  deviceName: string;
  technicianName: string | null;
};

function listWhere(filters: WoListFilters): SQL | undefined {
  const words = filters.q.split(/\s+/).filter(Boolean);
  return and(
    ...words.map((word) =>
      or(
        ilike(workOrders.number, likePattern(word)),
        ilike(workOrders.title, likePattern(word)),
        ilike(devices.name, likePattern(word)),
      ),
    ),
    filters.status ? eq(workOrders.status, filters.status) : undefined,
    filters.type ? eq(workOrders.type, filters.type) : undefined,
    filters.technician === NO_TECHNICIAN_FILTER
      ? isNull(workOrders.technicianId)
      : filters.technician
        ? eq(workOrders.technicianId, filters.technician)
        : undefined,
    filters.due === "overdue" ? and(isOpen, lt(workOrders.due, filters.today)) : undefined,
    filters.due === "week"
      ? and(isOpen, lte(workOrders.due, addDays(filters.today, ATTENTION_DAYS)))
      : undefined,
  );
}

/**
 * HAL-13 (US-WO-05 AC2, US-WO-06 AC4): cari nomor WO, judul, atau nama device (setiap kata
 * harus cocok); filter status, jenis, teknisi (termasuk "Belum ada teknisi"), dan terlambat;
 * 25 baris per halaman.
 */
export async function listWorkOrders(
  db: DbLike,
  filters: WoListFilters,
): Promise<ListPage<WoListRow>> {
  const where = listWhere(filters);
  const [{ n: total }] = await db
    .select({ n: count() })
    .from(workOrders)
    .innerJoin(devices, eq(devices.id, workOrders.deviceId))
    .where(where);
  const page = clampPage(filters.page, total);
  const rows = await db
    .select({
      id: workOrders.id,
      number: workOrders.number,
      title: workOrders.title,
      type: workOrders.type,
      status: workOrders.status,
      due: workOrders.due,
      deviceId: devices.id,
      deviceName: devices.name,
      technicianName: technician.name,
    })
    .from(workOrders)
    .innerJoin(devices, eq(devices.id, workOrders.deviceId))
    .leftJoin(technician, eq(technician.id, workOrders.technicianId))
    .where(where)
    .orderBy(...defaultOrder)
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  return { total, page, rows };
}

/** Nilai filter dari URL yang dikenali (selain itu diabaikan). */
export function woStatusOf(value: string | undefined): WoStatus | undefined {
  return WO_STATUSES.find((status) => status === value);
}

export function woTypeOf(value: string | undefined): WoType | undefined {
  return WO_TYPES.find((type) => type === value);
}

/** Pilihan filter teknisi HAL-13: teknisi yang pernah ditugaskan ke WO. */
export async function getWoFilterTechnicians(db: DbLike) {
  const rows = await db
    .selectDistinct({ id: user.id, name: user.name })
    .from(user)
    .innerJoin(workOrders, eq(workOrders.technicianId, user.id));
  return rows.sort(byName);
}

// ---------------------------------------------------------------------------
// HAL-15 Detail work order
// ---------------------------------------------------------------------------

export type WoItemView = {
  id: string;
  text: string;
  done: boolean;
  doneAt: Date | null;
  doneByName: string | null;
};

/** Foto bukti WO (US-PHOTO-01, PR 14), urut waktu unggah. */
export type WoPhotoView = {
  id: string;
  fileName: string;
  sizeBytes: number;
  uploaderName: string;
  createdAt: Date;
};

export async function getWoPhotos(db: DbLike, workOrderId: string): Promise<WoPhotoView[]> {
  return db
    .select({
      id: workOrderPhotos.id,
      fileName: workOrderPhotos.fileName,
      sizeBytes: workOrderPhotos.sizeBytes,
      uploaderName: uploader.name,
      createdAt: workOrderPhotos.createdAt,
    })
    .from(workOrderPhotos)
    .innerJoin(uploader, eq(uploader.id, workOrderPhotos.uploadedBy))
    .where(eq(workOrderPhotos.workOrderId, workOrderId))
    .orderBy(asc(workOrderPhotos.createdAt), asc(workOrderPhotos.id));
}

/** Satu foto untuk `/api/wo-photos/[id]`: letak dan jenis isinya, atau `null`. */
export async function findWoPhoto(db: DbLike, id: string) {
  const [row] = await db
    .select({
      id: workOrderPhotos.id,
      pathname: workOrderPhotos.pathname,
      contentType: workOrderPhotos.contentType,
      fileName: workOrderPhotos.fileName,
    })
    .from(workOrderPhotos)
    .where(eq(workOrderPhotos.id, id));
  return row ?? null;
}

export type WoDetail = {
  id: string;
  number: string;
  type: WoType;
  title: string;
  status: WoStatus;
  problem: string | null;
  due: string;
  resultNote: string | null;
  cancelReason: string | null;
  startedAt: Date | null;
  completedAt: Date | null;
  cancelledAt: Date | null;
  createdAt: Date;
  /** Nama Admin pembuat; `null` = Sistem (jadwal otomatis), US-WO-06 AC2-AC3. */
  creatorName: string | null;
  device: {
    id: string;
    name: string;
    status: DeviceStatus;
    category: FunctionCategory;
    location: string;
  };
  technician: {
    id: string;
    name: string;
    role: Role;
    skill: Skill | null;
    active: boolean;
  } | null;
  plan: {
    id: string;
    title: string;
    intervalValue: number;
    intervalUnit: IntervalUnit;
  } | null;
  items: WoItemView[];
  photos: WoPhotoView[];
  /** WO Dikerjakan lain untuk device yang sama (MOD-07: device tetap Maintenance, AC5). */
  otherInProgress: string[];
};

/** Item checklist WO berurutan. */
export async function getWoItems(db: DbLike, workOrderId: string): Promise<WoItemView[]> {
  return db
    .select({
      id: workOrderItems.id,
      text: workOrderItems.text,
      done: workOrderItems.done,
      doneAt: workOrderItems.doneAt,
      doneByName: doneBy.name,
    })
    .from(workOrderItems)
    .leftJoin(doneBy, eq(doneBy.id, workOrderItems.doneBy))
    .where(eq(workOrderItems.workOrderId, workOrderId))
    .orderBy(asc(workOrderItems.position), asc(workOrderItems.id));
}

/** Detail WO (HAL-15), atau `null` bila tidak ada. */
export async function getWorkOrderDetail(db: DbLike, id: string): Promise<WoDetail | null> {
  const [row] = await db
    .select({
      wo: workOrders,
      device: {
        id: devices.id,
        name: devices.name,
        status: devices.status,
        category: deviceFunctions.category,
      },
      location: locationColumns,
      technician: {
        id: technician.id,
        name: technician.name,
        role: technician.role,
        skill: technician.skill,
        banned: technician.banned,
      },
      creatorName: creator.name,
      plan: {
        id: maintenancePlans.id,
        title: maintenancePlans.title,
        intervalValue: maintenancePlans.intervalValue,
        intervalUnit: maintenancePlans.intervalUnit,
      },
    })
    .from(workOrders)
    .innerJoin(devices, eq(devices.id, workOrders.deviceId))
    .innerJoin(deviceFunctions, eq(deviceFunctions.id, devices.functionId))
    .innerJoin(models, eq(models.id, devices.modelId))
    .leftJoin(rooms, eq(rooms.id, devices.roomId))
    .leftJoin(racks, eq(racks.id, devices.rackId))
    .leftJoin(technician, eq(technician.id, workOrders.technicianId))
    .leftJoin(creator, eq(creator.id, workOrders.createdBy))
    .leftJoin(maintenancePlans, eq(maintenancePlans.id, workOrders.planId))
    .where(eq(workOrders.id, id));
  if (!row) return null;
  const { wo } = row;
  const [items, photos, others] = await Promise.all([
    getWoItems(db, id),
    getWoPhotos(db, id),
    db
      .select({ number: workOrders.number })
      .from(workOrders)
      .where(
        and(
          eq(workOrders.deviceId, wo.deviceId),
          eq(workOrders.status, "in_progress"),
          ne(workOrders.id, id),
        ),
      )
      .orderBy(asc(workOrders.number)),
  ]);
  return {
    id: wo.id,
    number: wo.number,
    type: wo.type,
    title: wo.title,
    status: wo.status,
    problem: wo.problem,
    due: wo.due,
    resultNote: wo.resultNote,
    cancelReason: wo.cancelReason,
    startedAt: wo.startedAt,
    completedAt: wo.completedAt,
    cancelledAt: wo.cancelledAt,
    createdAt: wo.createdAt,
    creatorName: wo.createdBy ? row.creatorName : null,
    device: { ...row.device, location: formatShortLocation(row.location) },
    technician:
      wo.technicianId && row.technician?.id
        ? {
            id: row.technician.id,
            name: row.technician.name,
            role: row.technician.role,
            skill: row.technician.skill,
            active: !row.technician.banned,
          }
        : null,
    plan: wo.planId && row.plan?.id ? row.plan : null,
    items,
    photos,
    otherInProgress: others.map((other) => other.number),
  };
}

export type TechnicianOption = {
  id: string;
  name: string;
  role: "technician";
  skill: Skill | null;
  active: boolean;
};

/** Semua Teknisi (termasuk nonaktif); MOD-08 menyaring dengan `technicianChoices` (BR-12). */
export async function getTechnicianOptions(db: DbLike): Promise<TechnicianOption[]> {
  const rows = await db
    .select({ id: user.id, name: user.name, skill: user.skill, banned: user.banned })
    .from(user)
    .where(eq(user.role, "technician"));
  return rows
    .map((row) => ({
      id: row.id,
      name: row.name,
      role: "technician" as const,
      skill: row.skill,
      active: !row.banned,
    }))
    .sort(byName);
}

// ---------------------------------------------------------------------------
// HAL-03 Tugas saya, HAL-10 tab Maintenance
// ---------------------------------------------------------------------------

/** Isi KOM-42 Kartu WO. */
export type WoCardRow = {
  id: string;
  number: string;
  title: string;
  type: WoType;
  status: WoStatus;
  due: string;
  deviceName: string;
  location: string;
};

function cardQuery(db: DbLike, where: SQL | undefined) {
  return db
    .select({
      id: workOrders.id,
      number: workOrders.number,
      title: workOrders.title,
      type: workOrders.type,
      status: workOrders.status,
      due: workOrders.due,
      deviceName: devices.name,
      location: locationColumns,
    })
    .from(workOrders)
    .innerJoin(devices, eq(devices.id, workOrders.deviceId))
    .innerJoin(models, eq(models.id, devices.modelId))
    .leftJoin(rooms, eq(rooms.id, devices.roomId))
    .leftJoin(racks, eq(racks.id, devices.rackId))
    .where(where)
    .orderBy(asc(workOrders.due), asc(workOrders.number));
}

const toCard = ({
  location,
  ...row
}: Awaited<ReturnType<typeof cardQuery>>[number]): WoCardRow => ({
  ...row,
  location: formatShortLocation(location),
});

/**
 * HAL-03 (US-WO-05 AC3): WO terbuka milik teknisi, tenggat terdekat dulu. Pengelompokan
 * (`taskGroup`) dilakukan halaman dengan `today` WIB.
 */
export async function getMyTasks(db: DbLike, technicianId: string): Promise<WoCardRow[]> {
  const rows = await cardQuery(db, and(eq(workOrders.technicianId, technicianId), isOpen));
  return rows.map(toCard);
}

export type WoHistoryRow = {
  id: string;
  number: string;
  title: string;
  type: WoType;
  status: WoStatus;
  due: string;
  technicianName: string | null;
};

/**
 * HAL-10 tab Maintenance dan tugas aktif HP (design.md HAL-10): WO terbuka sebagai kartu
 * (tenggat terdekat dulu) dan riwayat WO tertutup (tenggat terbaru dulu).
 */
export async function getDeviceWorkOrders(
  db: DbLike,
  deviceId: string,
): Promise<{ open: WoCardRow[]; history: WoHistoryRow[] }> {
  const [open, history] = await Promise.all([
    cardQuery(db, and(eq(workOrders.deviceId, deviceId), isOpen)),
    db
      .select({
        id: workOrders.id,
        number: workOrders.number,
        title: workOrders.title,
        type: workOrders.type,
        status: workOrders.status,
        due: workOrders.due,
        technicianName: technician.name,
      })
      .from(workOrders)
      .leftJoin(technician, eq(technician.id, workOrders.technicianId))
      .where(
        and(eq(workOrders.deviceId, deviceId), inArray(workOrders.status, ["done", "cancelled"])),
      )
      .orderBy(desc(workOrders.due), desc(workOrders.number)),
  ]);
  return { open: open.map(toCard), history };
}
