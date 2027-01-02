/**
 * Query baca HAL-28 Cetak label (US-QR-03, rencana PR 16): device yang dipilih di HAL-08 atau
 * semua device di satu rack. Menerima `db` agar bisa diuji di dalam transaksi (tech.md §7).
 */
import { asc, desc, eq, inArray, sql } from "drizzle-orm";

import { MAX_LABELS } from "@/domain/label-sheet";
import { devices, racks } from "@/server/db/schema";
import type { DbLike } from "./locations";

export type LabelDevice = { id: string; assetTag: string; name: string };

/** Device terpilih, urut asset tag (urutan stiker mudah dicocokkan dengan daftar). */
export async function getLabelDevicesByIds(db: DbLike, ids: string[]): Promise<LabelDevice[]> {
  if (ids.length === 0) return [];
  return db
    .select({ id: devices.id, assetTag: devices.assetTag, name: devices.name })
    .from(devices)
    .where(inArray(devices.id, ids.slice(0, MAX_LABELS)))
    .orderBy(asc(devices.assetTag))
    .limit(MAX_LABELS);
}

/**
 * Semua device di satu rack, urut posisi dari atas (seperti elevation); device 0U (tanpa
 * posisi) di akhir urut nama. `null` bila rack tidak ada.
 */
export async function getRackLabelDevices(
  db: DbLike,
  rackId: string,
): Promise<{ rackName: string; devices: LabelDevice[] } | null> {
  const [rack] = await db.select({ name: racks.name }).from(racks).where(eq(racks.id, rackId));
  if (!rack) return null;
  const rows = await db
    .select({ id: devices.id, assetTag: devices.assetTag, name: devices.name })
    .from(devices)
    .where(eq(devices.rackId, rackId))
    .orderBy(desc(sql`coalesce(${devices.positionU}, 0)`), asc(devices.name))
    .limit(MAX_LABELS);
  return { rackName: rack.name, devices: rows };
}
