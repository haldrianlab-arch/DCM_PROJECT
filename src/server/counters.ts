import { sql } from "drizzle-orm";

import type { CounterName } from "@/domain/enums";
import { formatAssetTag, formatWoNumber } from "@/domain/identifiers";
import type { Tx } from "@/server/db/client";
import { counters } from "@/server/db/schema";

/**
 * Nomor berurutan (T15, BR-07, BR-15). Satu-satunya jalan membuat asset tag dan nomor WO.
 *
 * Satu perintah upsert: baris counter dibuat bila belum ada, atau dinaikkan satu. Baris itu
 * terkunci sampai transaksi pemanggil selesai, sehingga dua transaksi bersamaan mendapat
 * nomor berbeda; bila transaksi gagal, kenaikan ikut dibatalkan dan nomor tidak melompat.
 * Karena itu fungsi ini wajib dipanggil dengan `tx` dari transaksi yang menyimpan device/WO.
 */
async function nextValue(tx: Tx, name: CounterName, count = 1): Promise<number> {
  const [row] = await tx
    .insert(counters)
    .values({ name, value: count })
    .onConflictDoUpdate({
      target: counters.name,
      set: { value: sql`${counters.value} + ${count}`, updatedAt: sql`now()` },
    })
    .returning({ value: counters.value });
  return row.value;
}

/** Asset tag berikutnya: `DCM-0001`, `DCM-0002`, ... */
export async function nextAssetTag(tx: Tx): Promise<string> {
  return formatAssetTag(await nextValue(tx, "asset_tag"));
}

/**
 * `count` asset tag berurutan sekaligus dengan satu upsert (seed data demo, tech.md §11):
 * hasilnya sama dengan memanggil `nextAssetTag` `count` kali di transaksi yang sama.
 */
export async function nextAssetTags(tx: Tx, count: number): Promise<string[]> {
  if (count <= 0) return [];
  const last = await nextValue(tx, "asset_tag", count);
  return Array.from({ length: count }, (_, i) => formatAssetTag(last - count + 1 + i));
}

/** Nomor WO berikutnya: `WO-0001`, `WO-0002`, ... */
export async function nextWoNumber(tx: Tx): Promise<string> {
  return formatWoNumber(await nextValue(tx, "wo_number"));
}

/**
 * `count` nomor WO berurutan sekaligus dengan satu upsert (seed data demo, tech.md §11):
 * hasilnya sama dengan memanggil `nextWoNumber` `count` kali di transaksi yang sama.
 */
export async function nextWoNumbers(tx: Tx, count: number): Promise<string[]> {
  if (count <= 0) return [];
  const last = await nextValue(tx, "wo_number", count);
  return Array.from({ length: count }, (_, i) => formatWoNumber(last - count + 1 + i));
}
