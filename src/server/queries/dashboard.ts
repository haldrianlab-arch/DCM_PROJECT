/**
 * Query HAL-02 Dashboard (US-DASH-01): jumlah device per status, peta room (KOM-34), WO perlu
 * perhatian, dan garansi. Semua bagian dibaca bersamaan dalam satu panggilan agar halaman hanya
 * menunggu satu putaran ke database; peta memuat semua room sekaligus sehingga ganti room di
 * browser tidak perlu bertanya ke server (data ruang server kampus hanya puluhan rack).
 *
 * Menerima `db` (koneksi biasa atau transaksi) seperti query lain (tech.md §7).
 */
import { and, asc, count, eq, inArray, isNotNull, lte, sql } from "drizzle-orm";
import { alias, type PgTable } from "drizzle-orm/pg-core";

import {
  attentionGroups,
  ATTENTION_DAYS,
  isEmptyDatabase,
  miniRackBlocks,
  warrantyAttention,
  type AttentionGroups,
  type MiniBlock,
  type SetupCounts,
} from "@/domain/dashboard";
import { addDays, WARRANTY_SOON_DAYS, type IsoDate } from "@/domain/dates";
import { effectiveStatus } from "@/domain/device-status";
import {
  EFFECTIVE_DEVICE_STATUSES,
  OPEN_WO_STATUSES,
  type EffectiveDeviceStatus,
  type WoStatus,
} from "@/domain/enums";
import { functionColorKey, type FunctionColorKey } from "@/lib/function-colors";
import {
  deviceFunctions,
  devices,
  manufacturers,
  models,
  racks,
  rooms,
  sites,
  user,
  workOrders,
} from "@/server/db/schema";
import { getLocationTreeWithDevices, type DbLike } from "./locations";

const technician = alias(user, "technician");

/** WO Dikerjakan untuk device di baris luar (T14, sama dengan daftar device). */
const inProgressExists = sql<boolean>`exists (
  select 1 from "work_orders"
  where "work_orders"."device_id" = "devices"."id" and "work_orders"."status" = 'in_progress'
)`;

export type MapBlock = MiniBlock & { deviceName: string; color: FunctionColorKey };

export type MapRack = {
  id: string;
  name: string;
  heightU: number;
  /** Utilisasi U per sisi (BR-04), dibulatkan. */
  usagePercent: number;
  /** Estimasi daya (BR-19) dalam watt. */
  powerW: number;
  blocks: MapBlock[];
};

export type MapFloorDevice = { id: string; name: string; status: EffectiveDeviceStatus };

export type MapRoom = {
  id: string;
  name: string;
  rackCount: number;
  racks: MapRack[];
  floorDevices: MapFloorDevice[];
};

export type MapSite = { id: string; name: string; rooms: MapRoom[] };

export type AttentionWo = {
  id: string;
  number: string;
  title: string;
  status: WoStatus;
  due: IsoDate;
  deviceName: string;
  technicianName: string | null;
};

export type WarrantyDevice = { id: string; name: string; warrantyEnd: IsoDate };

export type Dashboard = {
  /** Jumlah device per status efektif; Maintenance dihitung dari WO Dikerjakan (T14). */
  statusCounts: Record<EffectiveDeviceStatus, number>;
  sites: MapSite[];
  attention: AttentionGroups<AttentionWo>;
  warranty: { items: WarrantyDevice[]; total: number };
  /** Hanya diisi bila database belum punya device (langkah awal, design.md §6.4). */
  setup: SetupCounts | null;
};

async function statusCounts(db: DbLike): Promise<Record<EffectiveDeviceStatus, number>> {
  const rows = await db
    .select({ status: devices.status, hasInProgressWo: inProgressExists })
    .from(devices);
  const counts = Object.fromEntries(EFFECTIVE_DEVICE_STATUSES.map((s) => [s, 0])) as Record<
    EffectiveDeviceStatus,
    number
  >;
  for (const row of rows) counts[effectiveStatus(row.status, row.hasInProgressWo)] += 1;
  return counts;
}

async function roomMap(db: DbLike): Promise<MapSite[]> {
  const tree = await getLocationTreeWithDevices(db);
  const byRack = new Map<string, typeof tree.devices>();
  for (const device of tree.devices) {
    if (device.rackId) byRack.set(device.rackId, [...(byRack.get(device.rackId) ?? []), device]);
  }
  return tree.sites.map((site) => ({
    id: site.id,
    name: site.name,
    rooms: site.rooms.map((room) => ({
      id: room.id,
      name: room.name,
      rackCount: room.racks.length,
      racks: room.racks.map((rack) => {
        const rackDevices = byRack.get(rack.id) ?? [];
        const byId = new Map(rackDevices.map((device) => [device.id, device]));
        return {
          id: rack.id,
          name: rack.name,
          heightU: rack.heightU,
          usagePercent: rack.usage.percent,
          powerW: rack.power.totalW,
          blocks: miniRackBlocks(rack.heightU, rackDevices).map((block) => {
            const device = byId.get(block.deviceId);
            return {
              ...block,
              deviceName: device?.name ?? "",
              color: functionColorKey(device?.functionName ?? ""),
            };
          }),
        };
      }),
      floorDevices: room.floorDevices.map((device) => ({
        id: device.id,
        name: device.name,
        status: device.status,
      })),
    })),
  }));
}

/** WO terbuka bertenggat paling lambat 7 hari lagi, termasuk yang terlambat (US-DASH-01 AC1). */
async function attentionWorkOrders(db: DbLike, today: IsoDate): Promise<AttentionWo[]> {
  return db
    .select({
      id: workOrders.id,
      number: workOrders.number,
      title: workOrders.title,
      status: workOrders.status,
      due: workOrders.due,
      deviceName: devices.name,
      technicianName: technician.name,
    })
    .from(workOrders)
    .innerJoin(devices, eq(devices.id, workOrders.deviceId))
    .leftJoin(technician, eq(technician.id, workOrders.technicianId))
    .where(
      and(
        inArray(workOrders.status, [...OPEN_WO_STATUSES]),
        lte(workOrders.due, addDays(today, ATTENTION_DAYS)),
      ),
    )
    .orderBy(asc(workOrders.due), asc(workOrders.number));
}

/** Device dengan garansi habis atau habis dalam 30 hari (semua status device). */
async function warrantyDevices(db: DbLike, today: IsoDate): Promise<WarrantyDevice[]> {
  const rows = await db
    .select({ id: devices.id, name: devices.name, warrantyEnd: devices.warrantyEnd })
    .from(devices)
    .where(
      and(
        isNotNull(devices.warrantyEnd),
        lte(devices.warrantyEnd, addDays(today, WARRANTY_SOON_DAYS)),
      ),
    );
  return rows.map((row) => ({ ...row, warrantyEnd: row.warrantyEnd as string }));
}

async function setupCounts(db: DbLike, deviceCount: number): Promise<SetupCounts> {
  const total = async (table: PgTable) => (await db.select({ n: count() }).from(table))[0].n;
  const [siteCount, roomCount, rackCount, manufacturerCount, functionCount, modelCount] =
    await Promise.all([
      total(sites),
      total(rooms),
      total(racks),
      total(manufacturers),
      total(deviceFunctions),
      total(models),
    ]);
  return {
    sites: siteCount,
    rooms: roomCount,
    racks: rackCount,
    manufacturers: manufacturerCount,
    deviceFunctions: functionCount,
    models: modelCount,
    devices: deviceCount,
  };
}

/** Semua isi HAL-02 untuk hari `today` WIB. */
export async function getDashboard(db: DbLike, today: IsoDate): Promise<Dashboard> {
  const [counts, siteMap, attentionRows, warrantyRows] = await Promise.all([
    statusCounts(db),
    roomMap(db),
    attentionWorkOrders(db, today),
    warrantyDevices(db, today),
  ]);
  const deviceCount = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const setup = isEmptyDatabase({ devices: deviceCount })
    ? await setupCounts(db, deviceCount)
    : null;
  return {
    statusCounts: counts,
    sites: siteMap,
    attention: attentionGroups(attentionRows, today),
    warranty: warrantyAttention(warrantyRows, today),
    setup,
  };
}
