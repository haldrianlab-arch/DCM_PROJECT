import { eq, inArray, like } from "drizzle-orm";

import { formatAssetTag } from "@/domain/identifiers";
import { getDb } from "@/server/db/client";
import {
  deviceFunctions,
  devices,
  manufacturers,
  models,
  portTemplates,
  rooms,
} from "@/server/db/schema";

/**
 * Data uji katalog untuk E2E (US-CAT-01 s.d. US-CAT-03). Disisipkan langsung ke database
 * (form device baru ada di PR 6). Semua nama diawali `catalogPrefix` yang memuat nama proyek
 * dan nomor worker Playwright: beberapa worker dari proyek yang sama berjalan bersamaan, jadi
 * pembersihan hanya boleh menghapus data milik worker itu sendiri.
 */
export const catalogPrefix = (info: { project: { name: string }; workerIndex: number }) =>
  `tes-e2e-kat-${info.project.name}-w${info.workerIndex}-`;

let sequence = 0;

/** Manufacturer uji dengan satu model 2U full-depth berisi dua port template. */
export async function createTestModel(prefix: string, options: { withDevice?: boolean } = {}) {
  const db = getDb();
  const stamp = `${Date.now()}-${++sequence}`;
  const [manufacturer] = await db
    .insert(manufacturers)
    .values({ name: `${prefix}mfr-${stamp}` })
    .returning();
  const [model] = await db
    .insert(models)
    .values({
      manufacturerId: manufacturer.id,
      name: "Model Uji",
      heightU: 2,
      fullDepth: true,
      maxPowerW: 500,
    })
    .returning();
  await db.insert(portTemplates).values([
    {
      modelId: model.id,
      name: "eth0",
      kind: "data",
      connector: "RJ45",
      isUplink: true,
      position: 1,
    },
    { modelId: model.id, name: "PSU1", kind: "power_inlet", connector: "C14", position: 2 },
  ]);

  let deviceName: string | null = null;
  if (options.withDevice) {
    const [fn] = await db
      .insert(deviceFunctions)
      .values({ name: `${prefix}fn-${stamp}`, category: "it" })
      .returning();
    const [room] = await db.select().from(rooms).where(eq(rooms.name, "Ruang Server Gedung A"));
    deviceName = `dev-${prefix}${stamp}`;
    await db.insert(devices).values({
      assetTag: formatAssetTag(600000 + Math.floor(Math.random() * 300000)),
      name: deviceName,
      modelId: model.id,
      functionId: fn.id,
      status: "active",
      roomId: room.id,
    });
  }

  return { manufacturer, model, label: `${manufacturer.name} Model Uji`, deviceName };
}

/** Hapus semua data katalog uji milik `prefix` (device, model, manufacturer, device function). */
export async function removeCatalogTestData(prefix: string) {
  const db = getDb();
  const makers = await db
    .select({ id: manufacturers.id })
    .from(manufacturers)
    .where(like(manufacturers.name, `${prefix}%`));
  const makerIds = makers.map((m) => m.id);
  if (makerIds.length > 0) {
    const modelRows = await db
      .select({ id: models.id })
      .from(models)
      .where(inArray(models.manufacturerId, makerIds));
    const modelIds = modelRows.map((m) => m.id);
    if (modelIds.length > 0) {
      await db.delete(devices).where(inArray(devices.modelId, modelIds));
      await db.delete(models).where(inArray(models.id, modelIds));
    }
    await db.delete(manufacturers).where(inArray(manufacturers.id, makerIds));
  }
  await db.delete(deviceFunctions).where(like(deviceFunctions.name, `${prefix}%`));
}

/** Sisipkan satu model untuk manufacturer bernama `name` (manufacturer yang dibuat lewat UI). */
export async function insertModelFor(manufacturerName: string) {
  const db = getDb();
  const [maker] = await db
    .select()
    .from(manufacturers)
    .where(eq(manufacturers.name, manufacturerName));
  const [model] = await db
    .insert(models)
    .values({ manufacturerId: maker.id, name: "Model Penahan", heightU: 1 })
    .returning();
  return { remove: () => db.delete(models).where(eq(models.id, model.id)) };
}
