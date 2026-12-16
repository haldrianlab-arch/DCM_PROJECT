/**
 * Pencarian device (US-SRCH-01; KOM-31 dan HAL-04; keputusan PR 8 P3). Setiap kata harus
 * cocok sebagian di nama, asset tag, atau serial (tidak peka huruf besar), sama dengan HAL-08.
 * Urutan: yang diawali kata kunci lebih dulu, lalu nama A-Z.
 */
import { and, asc, count, desc, eq, ilike, or, sql } from "drizzle-orm";

import { effectiveStatus } from "@/domain/device-status";
import type { EffectiveDeviceStatus } from "@/domain/enums";
import { normalizeQuery, searchWords } from "@/domain/search";
import { formatShortLocation } from "@/lib/format";
import { likePattern } from "@/lib/list-params";
import { devices, models, racks, rooms } from "@/server/db/schema";
import type { DbLike } from "./locations";

export type SearchResult = {
  id: string;
  name: string;
  assetTag: string;
  location: string;
  status: EffectiveDeviceStatus;
};

export type SearchPage = { rows: SearchResult[]; total: number };

const inProgressExists = sql<boolean>`exists (
  select 1 from "work_orders"
  where "work_orders"."device_id" = "devices"."id" and "work_orders"."status" = 'in_progress'
)`;

/** Kata awalan untuk ILIKE: `%` dan `_` dari user dibaca sebagai huruf biasa. */
const prefixPattern = (q: string) => `${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

/** Device yang cocok dengan kata kunci; kata kunci kosong → tanpa hasil. */
export async function searchDevices(
  db: DbLike,
  rawQuery: string,
  limit: number,
): Promise<SearchPage> {
  const query = normalizeQuery(rawQuery);
  const words = searchWords(query);
  if (words.length === 0) return { rows: [], total: 0 };

  const where = and(
    ...words.map((word) =>
      or(
        ilike(devices.name, likePattern(word)),
        ilike(devices.assetTag, likePattern(word)),
        ilike(devices.serial, likePattern(word)),
      ),
    ),
  );
  const startsWith = or(
    ilike(devices.name, prefixPattern(query)),
    ilike(devices.assetTag, prefixPattern(query)),
    ilike(devices.serial, prefixPattern(query)),
  );

  const [{ n: total }] = await db.select({ n: count() }).from(devices).where(where);
  if (total === 0) return { rows: [], total: 0 };

  const rows = await db
    .select({
      id: devices.id,
      name: devices.name,
      assetTag: devices.assetTag,
      storedStatus: devices.status,
      positionU: devices.positionU,
      heightU: models.heightU,
      rackName: racks.name,
      roomName: rooms.name,
      hasInProgressWo: inProgressExists,
    })
    .from(devices)
    .innerJoin(models, eq(models.id, devices.modelId))
    .leftJoin(rooms, eq(rooms.id, devices.roomId))
    .leftJoin(racks, eq(racks.id, devices.rackId))
    .where(where)
    .orderBy(
      desc(sql`coalesce(${startsWith}, false)`),
      asc(sql`lower(${devices.name})`),
      asc(devices.id),
    )
    .limit(limit);

  return {
    total,
    rows: rows.map((row) => ({
      id: row.id,
      name: row.name,
      assetTag: row.assetTag,
      location: formatShortLocation(row),
      status: effectiveStatus(row.storedStatus, row.hasInProgressWo),
    })),
  };
}
