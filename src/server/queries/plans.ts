/**
 * Query baca maintenance plan: HAL-16 Daftar, HAL-17 Form, HAL-18 Detail, dan tab Maintenance
 * HAL-10 (US-MP-01).
 *
 * Setiap fungsi menerima `db` (koneksi biasa atau transaksi), sehingga tes integrasi dapat
 * menjalankannya di dalam transaksi yang dibatalkan (tech.md §7).
 */
import { and, asc, count, desc, eq, ilike, inArray, ne, or, sql, type SQL } from "drizzle-orm";

import {
  OPEN_WO_STATUSES,
  type DeviceStatus,
  type FunctionCategory,
  type IntervalUnit,
  type WoStatus,
} from "@/domain/enums";
import type { Skill } from "@/domain/roles";
import { formatShortLocation } from "@/lib/format";
import { clampPage, likePattern, PAGE_SIZE, type ListParams } from "@/lib/list-params";
import {
  deviceFunctions,
  devices,
  maintenancePlanItems,
  maintenancePlans,
  models,
  racks,
  rooms,
  user,
  workOrders,
} from "@/server/db/schema";
import type { ListPage } from "./catalog";
import type { DbLike } from "./locations";

const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name, "id", { numeric: true });

export type PlanStatusFilter = "active" | "inactive";

// ---------------------------------------------------------------------------
// HAL-16 Daftar maintenance plan
// ---------------------------------------------------------------------------

export type PlanListFilters = ListParams & { status?: PlanStatusFilter; deviceId?: string };

export type PlanListRow = {
  id: string;
  title: string;
  deviceId: string;
  deviceName: string;
  intervalValue: number;
  intervalUnit: IntervalUnit;
  nextDue: string;
  technicianName: string | null;
  active: boolean;
};

function listWhere(filters: PlanListFilters): SQL | undefined {
  const words = filters.q.split(/\s+/).filter(Boolean);
  return and(
    ...words.map((word) =>
      or(ilike(maintenancePlans.title, likePattern(word)), ilike(devices.name, likePattern(word))),
    ),
    filters.status ? eq(maintenancePlans.active, filters.status === "active") : undefined,
    filters.deviceId ? eq(maintenancePlans.deviceId, filters.deviceId) : undefined,
  );
}

/**
 * HAL-16: cari judul atau nama device; filter status dan device; aktif dulu, lalu tenggat
 * terdekat, lalu judul (keputusan PR 9); 25 baris per halaman.
 */
export async function listPlans(
  db: DbLike,
  filters: PlanListFilters,
): Promise<ListPage<PlanListRow>> {
  const where = listWhere(filters);
  const [{ n: total }] = await db
    .select({ n: count() })
    .from(maintenancePlans)
    .innerJoin(devices, eq(devices.id, maintenancePlans.deviceId))
    .where(where);
  const page = clampPage(filters.page, total);
  const rows = await db
    .select({
      id: maintenancePlans.id,
      title: maintenancePlans.title,
      deviceId: devices.id,
      deviceName: devices.name,
      intervalValue: maintenancePlans.intervalValue,
      intervalUnit: maintenancePlans.intervalUnit,
      nextDue: maintenancePlans.nextDue,
      technicianName: user.name,
      active: maintenancePlans.active,
    })
    .from(maintenancePlans)
    .innerJoin(devices, eq(devices.id, maintenancePlans.deviceId))
    .leftJoin(user, eq(user.id, maintenancePlans.defaultTechnicianId))
    .where(where)
    .orderBy(
      desc(maintenancePlans.active),
      asc(maintenancePlans.nextDue),
      asc(sql`lower(${maintenancePlans.title})`),
      asc(maintenancePlans.id),
    )
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  return { total, page, rows };
}

/** Pilihan filter device HAL-16: device yang punya maintenance plan. */
export async function getPlanFilterDevices(db: DbLike) {
  const rows = await db
    .selectDistinct({ id: devices.id, name: devices.name })
    .from(devices)
    .innerJoin(maintenancePlans, eq(maintenancePlans.deviceId, devices.id));
  return rows.sort(byName);
}

// ---------------------------------------------------------------------------
// HAL-18 Detail maintenance plan
// ---------------------------------------------------------------------------

export type PlanWorkOrderRow = {
  id: string;
  number: string;
  due: string;
  technicianName: string | null;
  status: WoStatus;
};

export type PlanDetail = {
  id: string;
  title: string;
  active: boolean;
  device: { id: string; name: string; status: DeviceStatus; category: FunctionCategory };
  intervalValue: number;
  intervalUnit: IntervalUnit;
  nextDue: string;
  technician: { id: string; name: string } | null;
  items: string[];
  /** Semua WO yang dihasilkan plan ini, terbaru dulu (design.md HAL-18). */
  workOrders: PlanWorkOrderRow[];
  /** Nomor WO terbuka (BR-08: paling banyak satu). */
  openWos: string[];
};

/** Item checklist plan berurutan. */
export async function getPlanItems(db: DbLike, planId: string): Promise<string[]> {
  const rows = await db
    .select({ text: maintenancePlanItems.text })
    .from(maintenancePlanItems)
    .where(eq(maintenancePlanItems.planId, planId))
    .orderBy(asc(maintenancePlanItems.position), asc(maintenancePlanItems.id));
  return rows.map((row) => row.text);
}

/** Detail plan (HAL-18, juga mode ubah HAL-17), atau `null` bila tidak ada. */
export async function getPlanDetail(db: DbLike, id: string): Promise<PlanDetail | null> {
  const [row] = await db
    .select({
      plan: maintenancePlans,
      device: {
        id: devices.id,
        name: devices.name,
        status: devices.status,
        category: deviceFunctions.category,
      },
      technicianName: user.name,
    })
    .from(maintenancePlans)
    .innerJoin(devices, eq(devices.id, maintenancePlans.deviceId))
    .innerJoin(deviceFunctions, eq(deviceFunctions.id, devices.functionId))
    .leftJoin(user, eq(user.id, maintenancePlans.defaultTechnicianId))
    .where(eq(maintenancePlans.id, id));
  if (!row) return null;
  const { plan } = row;
  const [items, wos] = await Promise.all([
    getPlanItems(db, id),
    db
      .select({
        id: workOrders.id,
        number: workOrders.number,
        due: workOrders.due,
        technicianName: user.name,
        status: workOrders.status,
      })
      .from(workOrders)
      .leftJoin(user, eq(user.id, workOrders.technicianId))
      .where(eq(workOrders.planId, id))
      .orderBy(desc(workOrders.due), desc(workOrders.number)),
  ]);
  const open = new Set<WoStatus>(OPEN_WO_STATUSES);
  return {
    id: plan.id,
    title: plan.title,
    active: plan.active,
    device: row.device,
    intervalValue: plan.intervalValue,
    intervalUnit: plan.intervalUnit,
    nextDue: plan.nextDue,
    technician:
      plan.defaultTechnicianId && row.technicianName
        ? { id: plan.defaultTechnicianId, name: row.technicianName }
        : null,
    items,
    workOrders: wos,
    openWos: wos.filter((wo) => open.has(wo.status)).map((wo) => wo.number),
  };
}

// ---------------------------------------------------------------------------
// HAL-17 Form maintenance plan
// ---------------------------------------------------------------------------

export type PlanDeviceOption = {
  id: string;
  name: string;
  /** Lokasi singkat di daftar pilihan (wireframe 03). */
  location: string;
  category: FunctionCategory;
};

export type PlanTechnicianOption = {
  id: string;
  name: string;
  role: "technician";
  skill: Skill | null;
  active: boolean;
};

export type PlanFormOptions = {
  /** Hanya device Aktif atau Maintenance (BR-16, US-MP-01 AC2). */
  devices: PlanDeviceOption[];
  /** Jumlah device Stok/Pensiun yang disembunyikan (design.md §6.2). */
  hiddenDevices: number;
  /** Semua Teknisi, termasuk yang nonaktif; form menyaring dengan `technicianChoices` (BR-12). */
  technicians: PlanTechnicianOption[];
};

/**
 * Pilihan HAL-17. `includeDeviceId` (mode ubah) ikut dimuat walau device-nya sudah tidak
 * Aktif, agar nama device tetap tampil.
 */
export async function getPlanFormOptions(
  db: DbLike,
  includeDeviceId?: string,
): Promise<PlanFormOptions> {
  const [deviceRows, [{ n: hidden }], techRows] = await Promise.all([
    db
      .select({
        id: devices.id,
        name: devices.name,
        positionU: devices.positionU,
        heightU: models.heightU,
        rackName: racks.name,
        roomName: rooms.name,
        category: deviceFunctions.category,
      })
      .from(devices)
      .innerJoin(models, eq(models.id, devices.modelId))
      .innerJoin(deviceFunctions, eq(deviceFunctions.id, devices.functionId))
      .leftJoin(rooms, eq(rooms.id, devices.roomId))
      .leftJoin(racks, eq(racks.id, devices.rackId))
      .where(
        or(
          eq(devices.status, "active"),
          includeDeviceId ? eq(devices.id, includeDeviceId) : undefined,
        ),
      ),
    db.select({ n: count() }).from(devices).where(ne(devices.status, "active")),
    db
      .select({ id: user.id, name: user.name, skill: user.skill, banned: user.banned })
      .from(user)
      .where(eq(user.role, "technician")),
  ]);
  return {
    devices: deviceRows
      .map((device) => ({
        id: device.id,
        name: device.name,
        location: formatShortLocation(device),
        category: device.category,
      }))
      .sort(byName),
    hiddenDevices: hidden,
    technicians: techRows
      .map((tech) => ({
        id: tech.id,
        name: tech.name,
        role: "technician" as const,
        skill: tech.skill,
        active: !tech.banned,
      }))
      .sort(byName),
  };
}

// ---------------------------------------------------------------------------
// HAL-10 tab Maintenance
// ---------------------------------------------------------------------------

export type DevicePlanRow = {
  id: string;
  title: string;
  intervalValue: number;
  intervalUnit: IntervalUnit;
  nextDue: string;
  technicianName: string | null;
};

/** Maintenance plan aktif sebuah device, tenggat terdekat dulu (design.md HAL-10). */
export async function getDevicePlans(db: DbLike, deviceId: string): Promise<DevicePlanRow[]> {
  return db
    .select({
      id: maintenancePlans.id,
      title: maintenancePlans.title,
      intervalValue: maintenancePlans.intervalValue,
      intervalUnit: maintenancePlans.intervalUnit,
      nextDue: maintenancePlans.nextDue,
      technicianName: user.name,
    })
    .from(maintenancePlans)
    .leftJoin(user, eq(user.id, maintenancePlans.defaultTechnicianId))
    .where(and(eq(maintenancePlans.deviceId, deviceId), eq(maintenancePlans.active, true)))
    .orderBy(asc(maintenancePlans.nextDue), asc(sql`lower(${maintenancePlans.title})`));
}

/** Jumlah WO per plan (BR-14: hapus ditolak bila ada). */
export async function planWorkOrderCount(db: DbLike, planId: string): Promise<number> {
  const [{ n }] = await db
    .select({ n: count() })
    .from(workOrders)
    .where(eq(workOrders.planId, planId));
  return n;
}

/** Nomor WO terbuka plan (BR-08: paling banyak satu). */
export async function planOpenWoNumbers(db: DbLike, planId: string): Promise<string[]> {
  const rows = await db
    .select({ number: workOrders.number })
    .from(workOrders)
    .where(and(eq(workOrders.planId, planId), inArray(workOrders.status, [...OPEN_WO_STATUSES])))
    .orderBy(asc(workOrders.number));
  return rows.map((row) => row.number);
}

/** Data menu aksi plan (MOD-06 nonaktifkan, aktifkan, hapus) di header HAL-18 dan baris HAL-16. */
export type PlanActionData = {
  id: string;
  title: string;
  active: boolean;
  nextDue: string;
  intervalValue: number;
  intervalUnit: IntervalUnit;
  device: { name: string; status: DeviceStatus };
  itemCount: number;
  workOrderCount: number;
  openWos: string[];
};

export function planActionData(plan: PlanDetail): PlanActionData {
  return {
    id: plan.id,
    title: plan.title,
    active: plan.active,
    nextDue: plan.nextDue,
    intervalValue: plan.intervalValue,
    intervalUnit: plan.intervalUnit,
    device: { name: plan.device.name, status: plan.device.status },
    itemCount: plan.items.length,
    workOrderCount: plan.workOrders.length,
    openWos: plan.openWos,
  };
}
