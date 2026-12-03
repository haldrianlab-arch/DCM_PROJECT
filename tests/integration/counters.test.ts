import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { nextAssetTag, nextAssetTags, nextWoNumber } from "@/server/counters";
import { getDb } from "@/server/db/client";
import { counters } from "@/server/db/schema";
import { canRunDbTests } from "./db-helpers";

/**
 * Nomor berurutan (T15). Counter dikosongkan sebelum setiap tes, sehingga nomor pertama
 * selalu 0001. Isi counter dikembalikan di akhir: device seed (PR 6) sudah memakai
 * DCM-0001 s.d. DCM-0034, jadi counter kosong akan membuat asset tag berikutnya bentrok.
 */
describe.skipIf(!canRunDbTests)("counter nomor berurutan (BR-07, BR-15)", () => {
  const db = getDb();
  let saved: (typeof counters.$inferSelect)[] = [];

  beforeAll(async () => {
    saved = await db.select().from(counters);
  });

  beforeEach(async () => {
    await db.delete(counters);
  });

  afterAll(async () => {
    await db.delete(counters);
    if (saved.length > 0) await db.insert(counters).values(saved);
    await db.$client.end();
  });

  it("BR-07: asset tag berurutan mulai DCM-0001", async () => {
    const tags = await db.transaction(async (tx) => [
      await nextAssetTag(tx),
      await nextAssetTag(tx),
      await nextAssetTag(tx),
    ]);
    expect(tags).toEqual(["DCM-0001", "DCM-0002", "DCM-0003"]);
  });

  it("BR-07: transaksi yang gagal tidak membuat nomor melompat", async () => {
    await db.transaction(async (tx) => nextAssetTag(tx));
    await expect(
      db.transaction(async (tx) => {
        expect(await nextAssetTag(tx)).toBe("DCM-0002");
        throw new Error("simpan device gagal");
      }),
    ).rejects.toThrow("simpan device gagal");
    // Nomor 0002 dipakai lagi karena transaksi sebelumnya dibatalkan.
    expect(await db.transaction(async (tx) => nextAssetTag(tx))).toBe("DCM-0002");
  });

  it("BR-07: beberapa asset tag sekaligus sama dengan berurutan satu per satu", async () => {
    const tags = await db.transaction(async (tx) => [
      await nextAssetTag(tx),
      ...(await nextAssetTags(tx, 3)),
      await nextAssetTag(tx),
    ]);
    expect(tags).toEqual(["DCM-0001", "DCM-0002", "DCM-0003", "DCM-0004", "DCM-0005"]);
    expect(await db.transaction(async (tx) => nextAssetTags(tx, 0))).toEqual([]);
  });

  it("BR-15: lima transaksi bersamaan mendapat nomor WO berbeda tanpa celah", async () => {
    const numbers = await Promise.all(
      Array.from({ length: 5 }, () => db.transaction(async (tx) => nextWoNumber(tx))),
    );
    expect([...numbers].sort()).toEqual(["WO-0001", "WO-0002", "WO-0003", "WO-0004", "WO-0005"]);
  });

  it("BR-07, BR-15: counter asset tag dan nomor WO tidak saling memengaruhi", async () => {
    const result = await db.transaction(async (tx) => ({
      tag1: await nextAssetTag(tx),
      wo1: await nextWoNumber(tx),
      tag2: await nextAssetTag(tx),
      wo2: await nextWoNumber(tx),
    }));
    expect(result).toEqual({
      tag1: "DCM-0001",
      wo1: "WO-0001",
      tag2: "DCM-0002",
      wo2: "WO-0002",
    });
  });
});
