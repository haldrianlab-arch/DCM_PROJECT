/**
 * Query baca cable: HAL-11 Daftar cable, HAL-12 Form cable (KOM-40), kolom sambungan di tab
 * Port & cable HAL-10, dan panel dampak KOM-36 (US-CAB-01, US-CAB-02, US-IMP-01 s.d.
 * US-IMP-05).
 *
 * Setiap fungsi menerima `db` (koneksi biasa atau transaksi), sehingga tes integrasi dapat
 * menjalankannya di dalam transaksi yang dibatalkan (tech.md §7). Kedua ujung cable selalu
 * dibaca lewat `port_a_id` dan `port_b_id` (risiko R4).
 */
import { and, asc, count, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { impactPanel, type ImpactCable, type ImpactPanelData } from "@/domain/chain-impact";
import type { CableColor, CableType, PortKind } from "@/domain/enums";
import { CABLE_COLORS } from "@/domain/enums";
import { formatShortLocation } from "@/lib/format";
import { clampPage, likePattern, PAGE_SIZE, type ListParams } from "@/lib/list-params";
import { cables, devices, models, ports, racks, rooms, workOrders } from "@/server/db/schema";
import type { ListPage } from "./catalog";
import type { DbLike } from "./locations";

const portA = alias(ports, "port_a");
const portB = alias(ports, "port_b");
const deviceA = alias(devices, "device_a");
const deviceB = alias(devices, "device_b");

const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name, "id", { numeric: true });

/** Kolom `color` berisi kode dari daftar tetap; nilai lain (data lama) dianggap kosong. */
function colorOf(value: string | null): CableColor | null {
  return CABLE_COLORS.find((color) => color === value) ?? null;
}

/** Cable beserta kedua ujungnya (device dan port). */
function cablesWithEnds(db: DbLike) {
  return db
    .select({
      id: cables.id,
      label: cables.label,
      type: cables.type,
      color: cables.color,
      lengthM: cables.lengthM,
      a: {
        portId: portA.id,
        portName: portA.name,
        kind: portA.kind,
        isUplink: portA.isUplink,
        deviceId: deviceA.id,
        deviceName: deviceA.name,
      },
      b: {
        portId: portB.id,
        portName: portB.name,
        kind: portB.kind,
        isUplink: portB.isUplink,
        deviceId: deviceB.id,
        deviceName: deviceB.name,
      },
    })
    .from(cables)
    .innerJoin(portA, eq(portA.id, cables.portAId))
    .innerJoin(portB, eq(portB.id, cables.portBId))
    .innerJoin(deviceA, eq(deviceA.id, portA.deviceId))
    .innerJoin(deviceB, eq(deviceB.id, portB.deviceId));
}

// ---------------------------------------------------------------------------
// HAL-11 Daftar cable
// ---------------------------------------------------------------------------

export type CableEndView = { deviceId: string; deviceName: string; portName: string };

export type CableListRow = {
  id: string;
  label: string;
  type: CableType;
  color: CableColor | null;
  lengthM: number | null;
  a: CableEndView;
  b: CableEndView;
};

export type CableListFilters = ListParams & { type?: CableType; deviceId?: string };

function listWhere(filters: CableListFilters): SQL | undefined {
  const words = filters.q.split(/\s+/).filter(Boolean);
  return and(
    ...words.map((word) =>
      or(
        ilike(cables.label, likePattern(word)),
        ilike(deviceA.name, likePattern(word)),
        ilike(deviceB.name, likePattern(word)),
      ),
    ),
    filters.type ? eq(cables.type, filters.type) : undefined,
    filters.deviceId
      ? or(eq(deviceA.id, filters.deviceId), eq(deviceB.id, filters.deviceId))
      : undefined,
  );
}

/** HAL-11: cari label atau nama device; filter tipe dan device; 25 baris per halaman. */
export async function listCables(
  db: DbLike,
  filters: CableListFilters,
): Promise<ListPage<CableListRow>> {
  const where = listWhere(filters);
  const [{ n: total }] = await db
    .select({ n: count() })
    .from(cables)
    .innerJoin(portA, eq(portA.id, cables.portAId))
    .innerJoin(portB, eq(portB.id, cables.portBId))
    .innerJoin(deviceA, eq(deviceA.id, portA.deviceId))
    .innerJoin(deviceB, eq(deviceB.id, portB.deviceId))
    .where(where);
  const page = clampPage(filters.page, total);
  const rows = await cablesWithEnds(db)
    .where(where)
    .orderBy(asc(sql`lower(${cables.label})`), asc(cables.id))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  return {
    total,
    page,
    rows: rows.map((row) => ({
      id: row.id,
      label: row.label,
      type: row.type,
      color: colorOf(row.color),
      lengthM: row.lengthM,
      a: { deviceId: row.a.deviceId, deviceName: row.a.deviceName, portName: row.a.portName },
      b: { deviceId: row.b.deviceId, deviceName: row.b.deviceName, portName: row.b.portName },
    })),
  };
}

/** Pilihan filter device HAL-11: device yang punya cable. */
export async function getCableFilterDevices(db: DbLike) {
  const rows = await db
    .selectDistinct({ id: devices.id, name: devices.name })
    .from(devices)
    .innerJoin(ports, eq(ports.deviceId, devices.id))
    .innerJoin(cables, or(eq(cables.portAId, ports.id), eq(cables.portBId, ports.id)));
  return rows.sort(byName);
}

// ---------------------------------------------------------------------------
// HAL-12 Form cable
// ---------------------------------------------------------------------------

export type CablePortOption = {
  id: string;
  name: string;
  kind: PortKind;
  connector: string | null;
  isUplink: boolean;
  /** Label cable lain yang memakai port ini, atau `null` bila kosong. */
  usedBy: string | null;
};

export type CableDeviceOption = {
  id: string;
  name: string;
  /** Lokasi singkat di daftar pilihan device (KOM-40). */
  location: string;
  ports: CablePortOption[];
};

export type CableFormOptions = {
  /** Hanya device berstatus Aktif atau Maintenance (US-CAB-01 AC7, keputusan PR 7 P4). */
  devices: CableDeviceOption[];
  /** Saran label untuk mode tambah (keputusan PR 7 P2). */
  labels: string[];
};

/**
 * Pilihan KOM-40: device Aktif/Maintenance beserta semua port-nya dan cable yang memakainya.
 * Pada mode ubah (`exceptCableId`), port milik cable itu sendiri dianggap kosong (design.md
 * HAL-12). Datanya kecil (PRD Asumsi 2), sehingga penyaringan port dilakukan di browser.
 */
export async function getCableFormOptions(
  db: DbLike,
  exceptCableId?: string,
): Promise<CableFormOptions> {
  const [deviceRows, portRows, cableRows] = await Promise.all([
    db
      .select({
        id: devices.id,
        name: devices.name,
        positionU: devices.positionU,
        heightU: models.heightU,
        rackName: racks.name,
        roomName: rooms.name,
      })
      .from(devices)
      .innerJoin(models, eq(models.id, devices.modelId))
      .leftJoin(rooms, eq(rooms.id, devices.roomId))
      .leftJoin(racks, eq(racks.id, devices.rackId))
      .where(eq(devices.status, "active")),
    db
      .select({
        id: ports.id,
        deviceId: ports.deviceId,
        name: ports.name,
        kind: ports.kind,
        connector: ports.connector,
        isUplink: ports.isUplink,
        position: ports.position,
      })
      .from(ports)
      .innerJoin(devices, eq(devices.id, ports.deviceId))
      .where(eq(devices.status, "active"))
      .orderBy(asc(ports.position), asc(ports.name)),
    db
      .select({ id: cables.id, label: cables.label, a: cables.portAId, b: cables.portBId })
      .from(cables),
  ]);

  const usedBy = new Map<string, string>();
  for (const cable of cableRows) {
    if (cable.id === exceptCableId) continue;
    usedBy.set(cable.a, cable.label);
    usedBy.set(cable.b, cable.label);
  }
  const portsByDevice = new Map<string, CablePortOption[]>();
  for (const port of portRows) {
    const list = portsByDevice.get(port.deviceId) ?? [];
    list.push({
      id: port.id,
      name: port.name,
      kind: port.kind,
      connector: port.connector,
      isUplink: port.isUplink,
      usedBy: usedBy.get(port.id) ?? null,
    });
    portsByDevice.set(port.deviceId, list);
  }

  return {
    devices: deviceRows
      .map((device) => ({
        id: device.id,
        name: device.name,
        location: formatShortLocation(device),
        ports: portsByDevice.get(device.id) ?? [],
      }))
      .sort(byName),
    labels: cableRows.map((cable) => cable.label),
  };
}

export type CableForEdit = {
  id: string;
  label: string;
  type: CableType;
  color: CableColor | null;
  lengthM: number | null;
  portAId: string;
  portBId: string;
  deviceAId: string;
  deviceBId: string;
  a: CableEndView;
  b: CableEndView;
};

/** Cable untuk mode ubah HAL-12, atau `null` bila tidak ada. */
export async function getCableForEdit(db: DbLike, id: string): Promise<CableForEdit | null> {
  const [row] = await cablesWithEnds(db).where(eq(cables.id, id));
  if (!row) return null;
  return {
    id: row.id,
    label: row.label,
    type: row.type,
    color: colorOf(row.color),
    lengthM: row.lengthM,
    portAId: row.a.portId,
    portBId: row.b.portId,
    deviceAId: row.a.deviceId,
    deviceBId: row.b.deviceId,
    a: { deviceId: row.a.deviceId, deviceName: row.a.deviceName, portName: row.a.portName },
    b: { deviceId: row.b.deviceId, deviceName: row.b.deviceName, portName: row.b.portName },
  };
}

/** Device pemilik port (pintu masuk "Sambungkan" dari HAL-10), atau `null`. */
export async function getPortDevice(db: DbLike, portId: string) {
  const [row] = await db
    .select({ portId: ports.id, deviceId: ports.deviceId })
    .from(ports)
    .where(eq(ports.id, portId));
  return row ?? null;
}

// ---------------------------------------------------------------------------
// HAL-10 tab Port & cable dan KOM-36
// ---------------------------------------------------------------------------

export type PortConnection = {
  cableId: string;
  cableLabel: string;
  peer: CableEndView;
};

/** Sambungan setiap port device (dari ujung A maupun B), kunci = id port. */
export async function getPortConnections(
  db: DbLike,
  deviceId: string,
): Promise<Map<string, PortConnection>> {
  const rows = await cablesWithEnds(db).where(
    or(eq(deviceA.id, deviceId), eq(deviceB.id, deviceId)),
  );
  const result = new Map<string, PortConnection>();
  for (const row of rows) {
    for (const [own, peer] of [
      [row.a, row.b],
      [row.b, row.a],
    ] as const) {
      if (own.deviceId !== deviceId) continue;
      result.set(own.portId, {
        cableId: row.id,
        cableLabel: row.label,
        peer: { deviceId: peer.deviceId, deviceName: peer.deviceName, portName: peer.portName },
      });
    }
  }
  return result;
}

/**
 * Device yang sedang Maintenance (WO Dikerjakan, T14) beserta nomor WO-nya, untuk label jalur
 * cadangan di KOM-36 (keputusan PR 10, P1).
 */
async function maintenanceDevices(db: DbLike): Promise<Map<string, string[]>> {
  const rows = await db
    .select({ deviceId: workOrders.deviceId, number: workOrders.number })
    .from(workOrders)
    .where(eq(workOrders.status, "in_progress"))
    .orderBy(asc(workOrders.number));
  const result = new Map<string, string[]>();
  for (const row of rows)
    result.set(row.deviceId, [...(result.get(row.deviceId) ?? []), row.number]);
  return result;
}

/**
 * KOM-36 untuk device `deviceId`: semua cable dibaca sekali (data kecil, PRD Asumsi 2), lalu
 * `impactPanel` di `domain/` menelusuri rantai daya dan data (T6). Dihitung setiap halaman
 * dibuka, tidak disimpan (US-IMP-02 AC4). Jalur cadangan yang device-nya sedang Maintenance
 * diberi label tersendiri (keputusan PR 10, P1). Dipakai HAL-10, HAL-14, HAL-15, HAL-17.
 */
export async function getImpactPanel(db: DbLike, deviceId: string): Promise<ImpactPanelData> {
  const [rows, maintenance] = await Promise.all([cablesWithEnds(db), maintenanceDevices(db)]);
  const names = new Map<string, string>();
  const impactCables: ImpactCable[] = rows.map((row) => {
    names.set(row.a.deviceId, row.a.deviceName);
    names.set(row.b.deviceId, row.b.deviceName);
    const end = (e: typeof row.a) => ({
      id: e.portId,
      deviceId: e.deviceId,
      name: e.portName,
      kind: e.kind,
      isUplink: e.isUplink,
    });
    return { id: row.id, label: row.label, a: end(row.a), b: end(row.b) };
  });
  return impactPanel(deviceId, impactCables, names, maintenance);
}
