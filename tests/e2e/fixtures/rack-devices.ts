import { eq, inArray } from "drizzle-orm";

import { formatAssetTag } from "@/domain/identifiers";
import { getDb } from "@/server/db/client";
import {
  deviceFunctions,
  devices,
  manufacturers,
  models,
  racks,
  rooms,
  sites,
} from "@/server/db/schema";

/**
 * Rack uji berisi device untuk E2E elevation (US-RAK-02). Form device baru ada di PR 6, jadi
 * data disisipkan langsung ke database di site uji sendiri (bukan data seed) dan dihapus
 * kembali oleh `remove()`. Nama site memuat nama proyek Playwright agar desktop dan HP tidak
 * saling mengganggu.
 *
 * Isi rack RK-E2E (42U, tanpa kapasitas daya):
 * - srv-e2e-[proyek]: Server 2U full-depth di U10 sisi depan, 500 W
 * - sw-e2e-[proyek]: Switch 1U half-depth di U20 sisi belakang, model tanpa data daya
 * - pdu-e2e-[proyek]: PDU 0U, 20 W
 * Ringkasan: 2U + 0,5U = 2,5U terpakai, 39,5U kosong, 6%; estimasi 520 W, 1 tanpa data daya.
 */
export async function createRackWithDevices(project: string) {
  const db = getDb();
  const stamp = `${project}-${Date.now()}`;
  const [site] = await db
    .insert(sites)
    .values({ name: `tes-e2e-rack-${stamp}` })
    .returning();
  const [room] = await db.insert(rooms).values({ siteId: site.id, name: "Ruang E2E" }).returning();
  const [rack] = await db.insert(racks).values({ roomId: room.id, name: "RK-E2E" }).returning();
  const [manufacturer] = await db
    .insert(manufacturers)
    .values({ name: `tes-e2e-mfr-${stamp}` })
    .returning();
  const [fn] = await db
    .insert(deviceFunctions)
    .values({ name: `tes-e2e-fn-${stamp}`, category: "it" })
    .returning();
  const [server, sw, pdu] = await db
    .insert(models)
    .values([
      {
        manufacturerId: manufacturer.id,
        name: "Server 2U",
        heightU: 2,
        fullDepth: true,
        maxPowerW: 500,
      },
      { manufacturerId: manufacturer.id, name: "Switch 1U", heightU: 1, fullDepth: false },
      {
        manufacturerId: manufacturer.id,
        name: "PDU 0U",
        heightU: 0,
        fullDepth: false,
        maxPowerW: 20,
      },
    ])
    .returning();

  // Asset tag uji jauh di atas nomor dari counter (DCM-000001 dst.).
  const base = 700000 + Math.floor(Math.random() * 90000) * 3;
  const common = { functionId: fn.id, status: "active" as const, roomId: room.id, rackId: rack.id };
  const created = await db
    .insert(devices)
    .values([
      {
        ...common,
        assetTag: formatAssetTag(base + 1),
        name: `srv-e2e-${project}`,
        modelId: server.id,
        face: "front",
        positionU: 10,
      },
      {
        ...common,
        assetTag: formatAssetTag(base + 2),
        name: `sw-e2e-${project}`,
        modelId: sw.id,
        face: "rear",
        positionU: 20,
      },
      {
        ...common,
        assetTag: formatAssetTag(base + 3),
        name: `pdu-e2e-${project}`,
        modelId: pdu.id,
        face: null,
        positionU: null,
      },
    ])
    .returning();
  const [srv, sw2, pdu2] = created;

  return {
    site,
    room,
    rack,
    devices: { srv, sw: sw2, pdu: pdu2 },
    async remove() {
      await db.delete(devices).where(
        inArray(
          devices.id,
          created.map((d) => d.id),
        ),
      );
      await db.delete(models).where(eq(models.manufacturerId, manufacturer.id));
      await db.delete(manufacturers).where(eq(manufacturers.id, manufacturer.id));
      await db.delete(deviceFunctions).where(eq(deviceFunctions.id, fn.id));
      await db.delete(racks).where(eq(racks.id, rack.id));
      await db.delete(rooms).where(eq(rooms.id, room.id));
      await db.delete(sites).where(eq(sites.id, site.id));
    },
  };
}

/** Hapus sisa site uji E2E lokasi (bila tes berhenti di tengah jalan). */
export async function removeTestSites(prefix: string) {
  const db = getDb();
  const leftover = await db.select().from(sites);
  for (const site of leftover.filter((s) => s.name.startsWith(prefix))) {
    const siteRooms = await db.select().from(rooms).where(eq(rooms.siteId, site.id));
    for (const room of siteRooms) await db.delete(racks).where(eq(racks.roomId, room.id));
    await db.delete(rooms).where(eq(rooms.siteId, site.id));
    await db.delete(sites).where(eq(sites.id, site.id));
  }
}
