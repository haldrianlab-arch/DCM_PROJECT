/**
 * Query baca halaman device: HAL-08 Daftar device, HAL-09 Form device, HAL-10 Detail device
 * (US-DEV-01 s.d. US-DEV-05, US-RAK-03 AC2).
 *
 * Setiap fungsi menerima `db` (koneksi biasa atau transaksi), sehingga tes integrasi dapat
 * menjalankannya di dalam transaksi yang dibatalkan (tech.md §7). Status Maintenance
 * diturunkan dari WO Dikerjakan dengan subquery `EXISTS` yang sama di seluruh aplikasi (T14).
 */
import { and, asc, count, eq, gte, ilike, isNull, lt, lte, or, sql, type SQL } from "drizzle-orm";

import { addDays, warrantyState, WARRANTY_SOON_DAYS, type WarrantyState } from "@/domain/dates";
import type { LeaveServiceImpact } from "@/domain/device-messages";
import { effectiveStatus } from "@/domain/device-status";
import type { DeviceStatus, EffectiveDeviceStatus, PortKind, RackFace } from "@/domain/enums";
import { formatShortLocation } from "@/lib/format";
import { clampPage, likePattern, PAGE_SIZE, type ListParams } from "@/lib/list-params";
import {
  cables,
  deviceFunctions,
  devices,
  maintenancePlans,
  manufacturers,
  models,
  ports,
  racks,
  rooms,
  sites,
  workOrders,
} from "@/server/db/schema";
import { deviceCablesWhere, inProgressWoNumbers } from "@/server/devices";
import { getPortConnections, type PortConnection } from "./cables";
import type { ListPage } from "./catalog";
import type { DbLike } from "./locations";

/** WO Dikerjakan untuk device di baris luar (T14). */
const inProgressExists = sql<boolean>`exists (
  select 1 from "work_orders"
  where "work_orders"."device_id" = "devices"."id" and "work_orders"."status" = 'in_progress'
)`;

const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name, "id", { numeric: true });

// ---------------------------------------------------------------------------
// HAL-08 Daftar device
// ---------------------------------------------------------------------------

/** Filter "Rack": id rack, atau `none` = device tanpa rack (berdiri di lantai room). */
export const NO_RACK = "none";

export type DeviceListFilters = ListParams & {
  status?: EffectiveDeviceStatus;
  functionId?: string;
  roomId?: string;
  rack?: string;
  warranty?: DeviceWarrantyFilter;
};

/**
 * Filter Garansi (design.md HAL-08): `soon` = habis dalam 30 hari, `expired` = sudah habis,
 * `attention` = keduanya (isi "Lihat semua" kotak Garansi di dashboard, keputusan PR 13 P1).
 */
export const DEVICE_WARRANTY_FILTERS = ["soon", "expired", "attention"] as const;
export type DeviceWarrantyFilter = (typeof DEVICE_WARRANTY_FILTERS)[number];

export type DeviceListRow = {
  id: string;
  name: string;
  assetTag: string;
  functionName: string;
  modelLabel: string;
  location: string;
  status: EffectiveDeviceStatus;
  warrantyEnd: string | null;
  warranty: WarrantyState | null;
};

function listWhere(filters: DeviceListFilters, today: string): SQL | undefined {
  const words = filters.q.split(/\s+/).filter(Boolean);
  const search = words.map((word) =>
    or(
      ilike(devices.name, likePattern(word)),
      ilike(devices.assetTag, likePattern(word)),
      ilike(devices.serial, likePattern(word)),
    ),
  );
  const status: Record<EffectiveDeviceStatus, SQL | undefined> = {
    active: and(eq(devices.status, "active"), sql`not ${inProgressExists}`),
    maintenance: and(eq(devices.status, "active"), inProgressExists),
    stock: eq(devices.status, "stock"),
    retired: eq(devices.status, "retired"),
  };
  const rack =
    filters.rack === NO_RACK
      ? and(isNull(devices.rackId), sql`${devices.roomId} is not null`)
      : filters.rack
        ? eq(devices.rackId, filters.rack)
        : undefined;
  const warranty =
    filters.warranty === "expired"
      ? lt(devices.warrantyEnd, today)
      : filters.warranty === "soon"
        ? and(
            gte(devices.warrantyEnd, today),
            lte(devices.warrantyEnd, addDays(today, WARRANTY_SOON_DAYS)),
          )
        : filters.warranty === "attention"
          ? lte(devices.warrantyEnd, addDays(today, WARRANTY_SOON_DAYS))
          : undefined;
  return and(
    ...search,
    filters.status ? status[filters.status] : undefined,
    filters.functionId ? eq(devices.functionId, filters.functionId) : undefined,
    filters.roomId ? eq(devices.roomId, filters.roomId) : undefined,
    rack,
    warranty,
  );
}

/** HAL-08: cari pada nama, asset tag, dan serial; filter; 25 baris per halaman di database. */
export async function listDevices(
  db: DbLike,
  filters: DeviceListFilters,
  today: string,
): Promise<ListPage<DeviceListRow>> {
  const where = listWhere(filters, today);
  const [{ n: total }] = await db.select({ n: count() }).from(devices).where(where);
  const page = clampPage(filters.page, total);
  const rows = await db
    .select({
      id: devices.id,
      name: devices.name,
      assetTag: devices.assetTag,
      storedStatus: devices.status,
      positionU: devices.positionU,
      warrantyEnd: devices.warrantyEnd,
      functionName: deviceFunctions.name,
      modelName: models.name,
      heightU: models.heightU,
      manufacturerName: manufacturers.name,
      rackName: racks.name,
      roomName: rooms.name,
      hasInProgressWo: inProgressExists,
    })
    .from(devices)
    .innerJoin(models, eq(models.id, devices.modelId))
    .innerJoin(manufacturers, eq(manufacturers.id, models.manufacturerId))
    .innerJoin(deviceFunctions, eq(deviceFunctions.id, devices.functionId))
    .leftJoin(rooms, eq(rooms.id, devices.roomId))
    .leftJoin(racks, eq(racks.id, devices.rackId))
    .where(where)
    .orderBy(asc(sql`lower(${devices.name})`), asc(devices.id))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);

  return {
    total,
    page,
    rows: rows.map((row) => ({
      id: row.id,
      name: row.name,
      assetTag: row.assetTag,
      functionName: row.functionName,
      modelLabel: `${row.manufacturerName} ${row.modelName}`,
      location: formatShortLocation(row),
      status: effectiveStatus(row.storedStatus, row.hasInProgressWo),
      warrantyEnd: row.warrantyEnd,
      warranty: warrantyState(row.warrantyEnd, today),
    })),
  };
}

export type Option = { id: string; name: string };
export type RackOption = Option & { roomId: string; roomName: string };

/** Pilihan filter HAL-08: device function, room, dan rack. */
export async function getDeviceFilterOptions(db: DbLike) {
  const [functionRows, roomRows, rackRows] = await Promise.all([
    db.select({ id: deviceFunctions.id, name: deviceFunctions.name }).from(deviceFunctions),
    db.select({ id: rooms.id, name: rooms.name }).from(rooms),
    db
      .select({ id: racks.id, name: racks.name, roomId: racks.roomId, roomName: rooms.name })
      .from(racks)
      .innerJoin(rooms, eq(rooms.id, racks.roomId)),
  ]);
  return {
    functions: functionRows.sort(byName),
    rooms: roomRows.sort(byName),
    racks: (rackRows as RackOption[]).sort(byName),
  };
}

// ---------------------------------------------------------------------------
// HAL-09 Form device
// ---------------------------------------------------------------------------

export type ModelOption = {
  id: string;
  label: string;
  heightU: number;
  fullDepth: boolean;
  maxPowerW: number | null;
};

/** Device di dalam rack untuk pratinjau posisi dan estimasi daya (KOM-33). */
export type RackResident = {
  deviceId: string;
  name: string;
  assetTag: string;
  /** Status tampil (Maintenance dari WO Dikerjakan, T14) untuk keterangan di elevation. */
  status: EffectiveDeviceStatus;
  /** Manufacturer dan nama model, untuk keterangan di elevation. */
  modelName: string;
  functionName: string;
  positionU: number | null;
  face: RackFace | null;
  heightU: number;
  fullDepth: boolean;
  maxPowerW: number | null;
};

export type RackForForm = RackOption & {
  heightU: number;
  powerCapacityW: number | null;
  residents: RackResident[];
};

export type DeviceFormOptions = {
  models: ModelOption[];
  functions: Option[];
  rooms: (Option & { siteName: string })[];
  racks: RackForForm[];
};

/** Device di dalam rack beserta model dan device function (KOM-32/KOM-33 di form dan detail). */
async function rackResidents(db: DbLike, rackId?: string) {
  const rows = await db
    .select({
      rackId: devices.rackId,
      deviceId: devices.id,
      name: devices.name,
      assetTag: devices.assetTag,
      storedStatus: devices.status,
      hasInProgressWo: inProgressExists,
      manufacturerName: manufacturers.name,
      modelName: models.name,
      functionName: deviceFunctions.name,
      positionU: devices.positionU,
      face: devices.face,
      heightU: models.heightU,
      fullDepth: models.fullDepth,
      maxPowerW: models.maxPowerW,
    })
    .from(devices)
    .innerJoin(models, eq(models.id, devices.modelId))
    .innerJoin(manufacturers, eq(manufacturers.id, models.manufacturerId))
    .innerJoin(deviceFunctions, eq(deviceFunctions.id, devices.functionId))
    .where(rackId ? eq(devices.rackId, rackId) : sql`${devices.rackId} is not null`);
  return rows.map((row) => ({
    rackId: row.rackId,
    deviceId: row.deviceId,
    name: row.name,
    assetTag: row.assetTag,
    status: effectiveStatus(row.storedStatus, row.hasInProgressWo),
    modelName: `${row.manufacturerName} ${row.modelName}`,
    functionName: row.functionName,
    positionU: row.positionU,
    face: row.face,
    heightU: row.heightU,
    fullDepth: row.fullDepth,
    maxPowerW: row.maxPowerW,
  }));
}

/** Buang kolom `rackId` (hanya dipakai untuk mengelompokkan). */
function withoutRackId(row: RackResident & { rackId: string | null }): RackResident {
  return {
    deviceId: row.deviceId,
    name: row.name,
    assetTag: row.assetTag,
    status: row.status,
    modelName: row.modelName,
    functionName: row.functionName,
    positionU: row.positionU,
    face: row.face,
    heightU: row.heightU,
    fullDepth: row.fullDepth,
    maxPowerW: row.maxPowerW,
  };
}

/**
 * Pilihan form device: model (dengan tinggi, kedalaman, daya), device function, room, dan
 * semua rack beserta isinya. Datanya kecil (PRD Asumsi 2: 20 rack, 500 device), sehingga
 * pratinjau posisi dihitung di browser dengan `checkPlacement` yang sama dengan server.
 */
export async function getDeviceFormOptions(db: DbLike): Promise<DeviceFormOptions> {
  const [modelRows, functionRows, roomRows, rackRows, residentRows] = await Promise.all([
    db
      .select({
        id: models.id,
        name: models.name,
        manufacturerName: manufacturers.name,
        heightU: models.heightU,
        fullDepth: models.fullDepth,
        maxPowerW: models.maxPowerW,
      })
      .from(models)
      .innerJoin(manufacturers, eq(manufacturers.id, models.manufacturerId)),
    db.select({ id: deviceFunctions.id, name: deviceFunctions.name }).from(deviceFunctions),
    db
      .select({ id: rooms.id, name: rooms.name, siteName: sites.name })
      .from(rooms)
      .innerJoin(sites, eq(sites.id, rooms.siteId)),
    db
      .select({
        id: racks.id,
        name: racks.name,
        roomId: racks.roomId,
        roomName: rooms.name,
        heightU: racks.heightU,
        powerCapacityW: racks.powerCapacityW,
      })
      .from(racks)
      .innerJoin(rooms, eq(rooms.id, racks.roomId)),
    rackResidents(db),
  ]);

  return {
    models: modelRows
      .map((model) => ({
        id: model.id,
        label: `${model.manufacturerName} ${model.name}`,
        heightU: model.heightU,
        fullDepth: model.fullDepth,
        maxPowerW: model.maxPowerW,
      }))
      .sort((a, b) => a.label.localeCompare(b.label, "id", { numeric: true })),
    functions: functionRows.sort(byName),
    rooms: roomRows.sort((a, b) => a.siteName.localeCompare(b.siteName, "id") || byName(a, b)),
    racks: rackRows.sort(byName).map((rack) => ({
      ...rack,
      residents: residentRows.filter((row) => row.rackId === rack.id).map(withoutRackId),
    })),
  };
}

// ---------------------------------------------------------------------------
// HAL-10 Detail device (dan nilai awal mode ubah HAL-09)
// ---------------------------------------------------------------------------

export type DevicePortView = {
  id: string;
  name: string;
  kind: PortKind;
  connector: string | null;
  isUplink: boolean;
  isManual: boolean;
  /** Cable dan ujung lainnya (US-IMP-01 AC1), atau `null` bila port kosong. */
  connection: PortConnection | null;
};

export type DeviceDetail = {
  id: string;
  name: string;
  assetTag: string;
  serial: string | null;
  storedStatus: "stock" | "active" | "retired";
  status: EffectiveDeviceStatus;
  model: ModelOption;
  function: Option;
  site: Option | null;
  room: Option | null;
  rack: (Option & { heightU: number }) | null;
  face: RackFace | null;
  positionU: number | null;
  location: string;
  purchaseDate: string | null;
  vendor: string | null;
  warrantyEnd: string | null;
  ports: DevicePortView[];
  /** Device lain di rack yang sama, untuk elevation mini (KOM-33). */
  rackResidents: RackResident[];
  /** Nomor WO Dikerjakan (US-DEV-03 AC5: status terkunci). */
  inProgressWos: string[];
  /** Angka untuk MOD-06 pindah status (US-DEV-03 AC3) dan hapus (US-DEV-05). */
  impact: {
    cables: number;
    activePlans: number;
    plans: number;
    scheduledWos: string[];
    workOrders: number;
  };
};

export type DeviceByAssetTag = { id: string; assetTag: string; name: string };

/**
 * Device untuk tujuan pindai QR dan label (US-QR-01, US-QR-02), dicari lewat asset tag yang
 * permanen, bukan nama (AC3). `assetTag` harus sudah dirapikan `parseAssetTag`. Semua status
 * ikut (label Stok dan Pensiun tetap menempel di barangnya).
 */
export async function findDeviceByAssetTag(
  db: DbLike,
  assetTag: string,
): Promise<DeviceByAssetTag | null> {
  const [row] = await db
    .select({ id: devices.id, assetTag: devices.assetTag, name: devices.name })
    .from(devices)
    .where(eq(devices.assetTag, assetTag))
    .limit(1);
  return row ?? null;
}

/** Detail device, atau `null` bila tidak ada. */
export async function getDeviceDetail(db: DbLike, id: string): Promise<DeviceDetail | null> {
  const [row] = await db
    .select({
      device: devices,
      modelName: models.name,
      manufacturerName: manufacturers.name,
      heightU: models.heightU,
      fullDepth: models.fullDepth,
      maxPowerW: models.maxPowerW,
      functionName: deviceFunctions.name,
      room: { id: rooms.id, name: rooms.name },
      site: { id: sites.id, name: sites.name },
      rack: { id: racks.id, name: racks.name, heightU: racks.heightU },
    })
    .from(devices)
    .innerJoin(models, eq(models.id, devices.modelId))
    .innerJoin(manufacturers, eq(manufacturers.id, models.manufacturerId))
    .innerJoin(deviceFunctions, eq(deviceFunctions.id, devices.functionId))
    .leftJoin(rooms, eq(rooms.id, devices.roomId))
    .leftJoin(sites, eq(sites.id, rooms.siteId))
    .leftJoin(racks, eq(racks.id, devices.rackId))
    .where(eq(devices.id, id));
  if (!row) return null;
  const { device } = row;

  const [portRows, residents, inProgress, cableCount, planRows, scheduled, woCount, connections] =
    await Promise.all([
      db
        .select({
          id: ports.id,
          name: ports.name,
          kind: ports.kind,
          connector: ports.connector,
          isUplink: ports.isUplink,
          isManual: ports.isManual,
        })
        .from(ports)
        .where(eq(ports.deviceId, id))
        .orderBy(asc(ports.position), asc(ports.name)),
      device.rackId ? rackResidents(db, device.rackId) : Promise.resolve([]),
      inProgressWoNumbers(db, id),
      db.select({ n: count() }).from(cables).where(deviceCablesWhere(id)),
      db
        .select({ active: maintenancePlans.active })
        .from(maintenancePlans)
        .where(eq(maintenancePlans.deviceId, id)),
      db
        .select({ number: workOrders.number })
        .from(workOrders)
        .where(and(eq(workOrders.deviceId, id), eq(workOrders.status, "scheduled")))
        .orderBy(asc(workOrders.number)),
      db.select({ n: count() }).from(workOrders).where(eq(workOrders.deviceId, id)),
      getPortConnections(db, id),
    ]);

  return {
    id: device.id,
    name: device.name,
    assetTag: device.assetTag,
    serial: device.serial,
    storedStatus: device.status,
    status: effectiveStatus(device.status, inProgress.length > 0),
    model: {
      id: device.modelId,
      label: `${row.manufacturerName} ${row.modelName}`,
      heightU: row.heightU,
      fullDepth: row.fullDepth,
      maxPowerW: row.maxPowerW,
    },
    function: { id: device.functionId, name: row.functionName },
    site: row.site?.id ? row.site : null,
    room: row.room?.id ? row.room : null,
    rack: row.rack?.id ? row.rack : null,
    face: device.face,
    positionU: device.positionU,
    location: formatShortLocation({
      rackName: row.rack?.name ?? null,
      roomName: row.room?.name ?? null,
      positionU: device.positionU,
      heightU: row.heightU,
    }),
    purchaseDate: device.purchaseDate,
    vendor: device.vendor,
    warrantyEnd: device.warrantyEnd,
    ports: portRows.map((port) => ({ ...port, connection: connections.get(port.id) ?? null })),
    rackResidents: residents.map(withoutRackId),
    inProgressWos: inProgress,
    impact: {
      cables: cableCount[0]?.n ?? 0,
      activePlans: planRows.filter((plan) => plan.active).length,
      plans: planRows.length,
      scheduledWos: scheduled.map((wo) => wo.number),
      workOrders: woCount[0]?.n ?? 0,
    },
  };
}

/** Data menu aksi device (MOD-06 pindah status dan hapus) di header HAL-10 dan baris HAL-08. */
export type DeviceActionData = {
  id: string;
  name: string;
  storedStatus: DeviceStatus;
  /** Device Maintenance: aksi pindah status nonaktif (US-DEV-03 AC5). */
  maintenance: boolean;
  leaveImpact: LeaveServiceImpact;
  deleteImpact: { ports: number; cables: number; plans: number; workOrders: number };
};

/** Angka MOD-06 dari detail device (US-DEV-03 AC3, US-DEV-05). */
export function deviceActionData(device: DeviceDetail): DeviceActionData {
  return {
    id: device.id,
    name: device.name,
    storedStatus: device.storedStatus,
    maintenance: device.status === "maintenance",
    leaveImpact: {
      location: device.room ? device.location : null,
      cables: device.impact.cables,
      activePlans: device.impact.activePlans,
      scheduledWos: device.impact.scheduledWos,
    },
    deleteImpact: {
      ports: device.ports.length,
      cables: device.impact.cables,
      plans: device.impact.plans,
      workOrders: device.impact.workOrders,
    },
  };
}
