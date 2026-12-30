import { and, eq, inArray, like, or } from "drizzle-orm";

import { getDb } from "@/server/db/client";
import {
  cables,
  deviceFunctions,
  devices,
  maintenancePlans,
  manufacturers,
  models,
  notifications,
  ports,
  racks,
  rooms,
  sites,
  workOrders,
} from "@/server/db/schema";
import { insertDeviceWithPorts } from "@/server/devices";

/**
 * Data uji E2E device (US-DEV-01 s.d. US-DEV-05). Setiap tes memakai site, room, dan rack
 * uji sendiri, sehingga posisi tidak bentrok antara proyek desktop dan HP atau antarworker. Semua nama diawali `devicePrefix` (nama proyek dan nomor worker); pembersihan
 * hanya menghapus data milik worker itu sendiri. Device penghuni dibuat lewat
 * `insertDeviceWithPorts` yang sama dengan aplikasi (asset tag dari counter, port dari model).
 */
export const devicePrefix = (info: { project: { name: string }; workerIndex: number }) =>
  `tes-e2e-dev-${info.project.name}-w${info.workerIndex}-`;

let sequence = 0;
export const uniqueName = (prefix: string, label: string) =>
  `${prefix}${label}-${Date.now().toString(36)}${++sequence}`;

/**
 * Site, room, dan rack 42U uji milik satu tes. Bukan di Ruang Server Gedung A agar tes
 * lokasi yang menghitung isi room demo tidak terganggu saat berjalan bersamaan.
 */
export async function createTestRack(prefix: string, powerCapacityW: number | null = null) {
  const db = getDb();
  const [site] = await db
    .insert(sites)
    .values({ name: uniqueName(prefix, "site") })
    .returning();
  const [room] = await db
    .insert(rooms)
    .values({ siteId: site.id, name: uniqueName(prefix, "room") })
    .returning();
  const [rack] = await db
    .insert(racks)
    .values({ roomId: room.id, name: uniqueName(prefix, "rk"), heightU: 42, powerCapacityW })
    .returning();
  return { ...rack, roomName: room.name };
}

async function catalogIds(model: string, fn: string) {
  const db = getDb();
  const [maker, ...rest] = model.split(" ");
  const [row] = await db
    .select({ id: models.id })
    .from(models)
    .innerJoin(manufacturers, eq(manufacturers.id, models.manufacturerId))
    .where(and(eq(manufacturers.name, maker), eq(models.name, rest.join(" "))));
  const [fnRow] = await db
    .select({ id: deviceFunctions.id })
    .from(deviceFunctions)
    .where(eq(deviceFunctions.name, fn));
  return { modelId: row.id, functionId: fnRow.id };
}

/** Device Aktif uji (default Dell PowerEdge R650 1U full-depth) beserta port-nya. */
export async function createTestDevice(
  prefix: string,
  placement: { roomId: string; rackId?: string; face?: "front" | "rear"; positionU?: number },
  options: { model?: string; fn?: string; label?: string; withWorkOrder?: boolean } = {},
) {
  const db = getDb();
  const ids = await catalogIds(options.model ?? "Dell PowerEdge R650", options.fn ?? "Server");
  const name = uniqueName(prefix, options.label ?? "srv");
  const { device } = await db.transaction((tx) =>
    insertDeviceWithPorts(tx, {
      ...ids,
      name,
      status: "active",
      roomId: placement.roomId,
      rackId: placement.rackId ?? null,
      face: placement.face ?? null,
      positionU: placement.positionU ?? null,
    }),
  );
  if (options.withWorkOrder) {
    await db.insert(workOrders).values({
      number: uniqueName(prefix, "WO"),
      type: "corrective",
      title: "WO uji riwayat",
      deviceId: device.id,
      due: "2026-10-06",
      status: "done",
    });
  }
  return { ...device, name };
}

/**
 * Hapus cable, device, WO beserta notifikasinya, maintenance plan, serta site, room, dan rack
 * uji milik `prefix`.
 */
export async function removeDeviceTestData(prefix: string) {
  const db = getDb();
  const rows = await db
    .select({ id: devices.id })
    .from(devices)
    .where(like(devices.name, `${prefix}%`));
  const deviceIds = rows.map((row) => row.id);
  if (deviceIds.length > 0) {
    // Cable menahan port (foreign key restrict), jadi dihapus sebelum device.
    const portIds = db
      .select({ id: ports.id })
      .from(ports)
      .where(inArray(ports.deviceId, deviceIds));
    await db
      .delete(cables)
      .where(or(inArray(cables.portAId, portIds), inArray(cables.portBId, portIds)));
    // Notifikasi penugasan (PR 10) menahan WO (restrict); checklist WO ikut terhapus (cascade).
    const woIds = db
      .select({ id: workOrders.id })
      .from(workOrders)
      .where(inArray(workOrders.deviceId, deviceIds));
    await db.delete(notifications).where(inArray(notifications.workOrderId, woIds));
    await db.delete(workOrders).where(inArray(workOrders.deviceId, deviceIds));
    // Plan menahan device (restrict); checklist-nya ikut terhapus (cascade).
    await db.delete(maintenancePlans).where(inArray(maintenancePlans.deviceId, deviceIds));
    await db.delete(devices).where(inArray(devices.id, deviceIds));
  }
  const siteRows = await db
    .select({ id: sites.id })
    .from(sites)
    .where(like(sites.name, `${prefix}%`));
  const siteIds = siteRows.map((row) => row.id);
  if (siteIds.length === 0) return;
  const roomIds = (
    await db.select({ id: rooms.id }).from(rooms).where(inArray(rooms.siteId, siteIds))
  ).map((row) => row.id);
  if (roomIds.length > 0) {
    await db.delete(racks).where(inArray(racks.roomId, roomIds));
    await db.delete(rooms).where(inArray(rooms.id, roomIds));
  }
  await db.delete(sites).where(inArray(sites.id, siteIds));
}
