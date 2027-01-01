/**
 * Query baca untuk halaman Lokasi (HAL-06) dan Detail rack (HAL-07).
 *
 * Setiap fungsi menerima `db` (koneksi biasa atau transaksi) sebagai parameter, sehingga tes
 * integrasi dapat menjalankannya di dalam transaksi yang dibatalkan (tech.md §7). Perhitungan
 * U terpakai dan estimasi daya memakai fungsi murni di `domain/`; query hanya mengambil data.
 */
import { asc, eq, isNotNull, sql } from "drizzle-orm";

import { effectiveStatus } from "@/domain/device-status";
import type { EffectiveDeviceStatus, RackFace } from "@/domain/enums";
import {
  powerAgainstCapacity,
  rackPowerEstimate,
  type PowerAgainstCapacity,
  type PowerEstimate,
} from "@/domain/power-estimate";
import {
  highestOccupiedU,
  rackUsage,
  type RackOccupant,
  type RackUsage,
} from "@/domain/rack-placement";
import type { Db, Tx } from "@/server/db/client";
import {
  deviceFunctions,
  devices,
  manufacturers,
  models,
  racks,
  rooms,
  sites,
  workOrders,
} from "@/server/db/schema";

export type DbLike = Db | Tx;

/** Device yang ditampilkan di elevation, pohon lokasi, dan peta room. */
export type LocatedDevice = {
  id: string;
  name: string;
  assetTag: string;
  status: EffectiveDeviceStatus;
  roomId: string;
  rackId: string | null;
  face: RackFace | null;
  positionU: number | null;
  modelName: string;
  heightU: number;
  fullDepth: boolean;
  maxPowerW: number | null;
  functionName: string;
};

/** Ringkasan satu rack: U terpakai (per sisi, BR-04) dan estimasi daya (BR-19). */
export type RackSummary = {
  id: string;
  name: string;
  roomId: string;
  heightU: number;
  powerCapacityW: number | null;
  deviceCount: number;
  /** U tertinggi yang terpakai; tinggi rack tidak boleh di bawahnya (US-RAK-01 AC4). */
  highestU: number | null;
  usage: RackUsage;
  power: PowerEstimate;
  /** Persentase terhadap kapasitas daya; `null` bila kapasitas kosong (US-RAK-03 AC3). */
  capacity: PowerAgainstCapacity | null;
};

export type RoomNode = {
  id: string;
  name: string;
  siteId: string;
  racks: RackSummary[];
  /** Device tanpa rack (berdiri di lantai room). */
  floorDevices: LocatedDevice[];
  /** Semua device di room, di dalam rack maupun tanpa rack (keputusan PR 4). */
  deviceCount: number;
};

export type SiteNode = { id: string; name: string; rooms: RoomNode[] };

/**
 * Device yang punya penempatan (room), beserta data model dan status efektif: Maintenance
 * bila Aktif dan punya WO Dikerjakan (T14, subquery EXISTS yang sama di seluruh aplikasi).
 */
async function locatedDevices(db: DbLike, where = isNotNull(devices.roomId)) {
  const rows = await db
    .select({
      id: devices.id,
      name: devices.name,
      assetTag: devices.assetTag,
      storedStatus: devices.status,
      roomId: devices.roomId,
      rackId: devices.rackId,
      face: devices.face,
      positionU: devices.positionU,
      modelName: models.name,
      manufacturerName: manufacturers.name,
      heightU: models.heightU,
      fullDepth: models.fullDepth,
      maxPowerW: models.maxPowerW,
      functionName: deviceFunctions.name,
      hasInProgressWo: sql<boolean>`exists (
        select 1 from ${workOrders}
        where ${workOrders.deviceId} = ${devices.id} and ${workOrders.status} = 'in_progress'
      )`,
    })
    .from(devices)
    .innerJoin(models, eq(models.id, devices.modelId))
    .innerJoin(manufacturers, eq(manufacturers.id, models.manufacturerId))
    .innerJoin(deviceFunctions, eq(deviceFunctions.id, devices.functionId))
    .where(where)
    .orderBy(asc(devices.name));

  return rows.map((row): LocatedDevice => ({
    id: row.id,
    name: row.name,
    assetTag: row.assetTag,
    status: effectiveStatus(row.storedStatus, row.hasInProgressWo),
    roomId: row.roomId as string,
    rackId: row.rackId,
    face: row.face,
    positionU: row.positionU,
    modelName: `${row.manufacturerName} ${row.modelName}`,
    heightU: row.heightU,
    fullDepth: row.fullDepth,
    maxPowerW: row.maxPowerW,
    functionName: row.functionName,
  }));
}

/** Device yang menempati U (bukan 0U, punya posisi) untuk perhitungan U terpakai. */
export function rackOccupants(rackDevices: readonly LocatedDevice[]): RackOccupant[] {
  return rackDevices.flatMap((device) =>
    device.heightU > 0 && device.positionU !== null && device.face !== null
      ? [
          {
            positionU: device.positionU,
            heightU: device.heightU,
            fullDepth: device.fullDepth,
            face: device.face,
          },
        ]
      : [],
  );
}

function summarize(
  rack: typeof racks.$inferSelect,
  rackDevices: readonly LocatedDevice[],
): RackSummary {
  const power = rackPowerEstimate(rackDevices);
  const occupants = rackOccupants(rackDevices);
  return {
    id: rack.id,
    name: rack.name,
    roomId: rack.roomId,
    heightU: rack.heightU,
    powerCapacityW: rack.powerCapacityW,
    deviceCount: rackDevices.length,
    highestU: highestOccupiedU(occupants),
    usage: rackUsage(rack.heightU, occupants),
    power,
    capacity: powerAgainstCapacity(power.totalW, rack.powerCapacityW),
  };
}

const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name, "id", { numeric: true });

/** Pohon lokasi (KOM-35): site → room → rack, dengan ringkasan setiap rack. */
export async function getLocationTree(db: DbLike): Promise<SiteNode[]> {
  return (await getLocationTreeWithDevices(db)).sites;
}

/**
 * Pohon lokasi beserta semua device yang punya penempatan, agar peta room di dashboard (KOM-34)
 * dapat menggambar elevation mini tanpa membaca device dua kali.
 */
export async function getLocationTreeWithDevices(
  db: DbLike,
): Promise<{ sites: SiteNode[]; devices: LocatedDevice[] }> {
  const [siteRows, roomRows, rackRows, deviceRows] = await Promise.all([
    db.select().from(sites),
    db.select().from(rooms),
    db.select().from(racks),
    locatedDevices(db),
  ]);

  const devicesByRack = new Map<string, LocatedDevice[]>();
  const devicesByRoom = new Map<string, LocatedDevice[]>();
  for (const device of deviceRows) {
    const key = device.rackId;
    if (key) devicesByRack.set(key, [...(devicesByRack.get(key) ?? []), device]);
    devicesByRoom.set(device.roomId, [...(devicesByRoom.get(device.roomId) ?? []), device]);
  }

  const roomNodes = roomRows.sort(byName).map((room): RoomNode => ({
    id: room.id,
    name: room.name,
    siteId: room.siteId,
    racks: rackRows
      .filter((rack) => rack.roomId === room.id)
      .sort(byName)
      .map((rack) => summarize(rack, devicesByRack.get(rack.id) ?? [])),
    floorDevices: (devicesByRoom.get(room.id) ?? []).filter((device) => device.rackId === null),
    deviceCount: devicesByRoom.get(room.id)?.length ?? 0,
  }));

  const siteNodes = siteRows.sort(byName).map((site) => ({
    id: site.id,
    name: site.name,
    rooms: roomNodes.filter((room) => room.siteId === site.id),
  }));
  return { sites: siteNodes, devices: deviceRows };
}

export type RackDetail = RackSummary & {
  room: { id: string; name: string };
  site: { id: string; name: string };
  devices: LocatedDevice[];
};

/** Detail rack (HAL-07), atau `null` bila tidak ada. */
export async function getRackDetail(db: DbLike, rackId: string): Promise<RackDetail | null> {
  const [row] = await db
    .select({ rack: racks, room: { id: rooms.id, name: rooms.name }, site: sites })
    .from(racks)
    .innerJoin(rooms, eq(rooms.id, racks.roomId))
    .innerJoin(sites, eq(sites.id, rooms.siteId))
    .where(eq(racks.id, rackId));
  if (!row) return null;

  const rackDevices = await locatedDevices(db, eq(devices.rackId, rackId));
  return {
    ...summarize(row.rack, rackDevices),
    room: row.room,
    site: { id: row.site.id, name: row.site.name },
    devices: rackDevices,
  };
}

export type SiteOption = { id: string; name: string };
export type RoomOption = { id: string; name: string; siteId: string; siteName: string };

/** Pilihan site untuk MOD-02. */
export async function getSiteOptions(db: DbLike): Promise<SiteOption[]> {
  const rows = await db.select({ id: sites.id, name: sites.name }).from(sites);
  return rows.sort(byName);
}

/** Pilihan room untuk MOD-03, dengan nama site sebagai keterangan. */
export async function getRoomOptions(db: DbLike): Promise<RoomOption[]> {
  const rows = await db
    .select({ id: rooms.id, name: rooms.name, siteId: sites.id, siteName: sites.name })
    .from(rooms)
    .innerJoin(sites, eq(sites.id, rooms.siteId));
  return rows.sort((a, b) => a.siteName.localeCompare(b.siteName, "id") || byName(a, b));
}
