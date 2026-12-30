import { getTableName, is, sql } from "drizzle-orm";
import { PgTable } from "drizzle-orm/pg-core";

import type { Db } from "../../src/server/db/client";
import * as schema from "../../src/server/db/schema";
import { seedCables } from "./cables";
import { seedCatalog } from "./catalog";
import { seedDevices } from "./devices";
import { seedLocations } from "./locations";
import { seedPlans } from "./plans";
import { seedUsers } from "./users";
import { seedWorkOrders } from "./work-orders";

/**
 * Semua tabel aplikasi, dibaca langsung dari skema. Tabel baru di PR berikutnya otomatis
 * ikut dikosongkan tanpa perlu mengubah daftar ini.
 */
export const APP_TABLES: readonly string[] = (Object.values(schema) as unknown[]).flatMap(
  (value) => (is(value, PgTable) ? [getTableName(value)] : []),
);

export type SeedSummary = {
  users: number;
  sites: number;
  rooms: number;
  racks: number;
  manufacturers: number;
  deviceFunctions: number;
  models: number;
  devices: number;
  ports: number;
  cables: number;
  plans: number;
  workOrders: number;
};

/**
 * Kembalikan database ke data demo (tech.md §11, NFR-08) dalam satu transaksi: kosongkan
 * semua tabel dengan satu `TRUNCATE`, lalu isi akun demo, lokasi, katalog, device, cable,
 * maintenance plan, dan work order. Gagal di tengah jalan berarti tidak ada yang berubah. Satu `TRUNCATE` untuk
 * semua tabel tidak terhalang foreign key (urutan hapus tidak perlu diatur) dan ikut
 * mengosongkan counter, sehingga asset tag dan nomor WO mulai lagi dari 0001.
 */
export async function resetDemoData(db: Db, password: string): Promise<SeedSummary> {
  if (password.length < 8) throw new Error("SEED_PASSWORD minimal 8 karakter.");

  return db.transaction(async (tx) => {
    const tables = APP_TABLES.map((name) => `"${name}"`).join(", ");
    await tx.execute(sql.raw(`TRUNCATE TABLE ${tables}`));

    const users = await seedUsers(tx, password);
    const racks = await seedLocations(tx);
    const catalog = await seedCatalog(tx);
    const inventory = await seedDevices(tx, catalog, racks);
    const cableCount = await seedCables(tx);
    const planCount = await seedPlans(tx, users);
    const woCount = await seedWorkOrders(tx, users);

    const [counts] = (
      await tx.execute<{ sites: number; rooms: number; manufacturers: number }>(
        sql`select (select count(*) from ${schema.sites})::int as sites,
                   (select count(*) from ${schema.rooms})::int as rooms,
                   (select count(*) from ${schema.manufacturers})::int as manufacturers`,
      )
    ).rows;
    return {
      users: users.size,
      sites: counts.sites,
      rooms: counts.rooms,
      racks: racks.size,
      manufacturers: counts.manufacturers,
      deviceFunctions: catalog.functions.size,
      models: catalog.models.size,
      devices: inventory.devices,
      ports: inventory.ports,
      cables: cableCount,
      plans: planCount,
      workOrders: woCount,
    };
  });
}
