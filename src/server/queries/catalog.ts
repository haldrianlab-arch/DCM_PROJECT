/**
 * Query baca halaman katalog: HAL-20 Manufacturer, HAL-21 Device function, HAL-22 Daftar
 * model, HAL-23 Form model, HAL-24 Detail model (US-CAT-01, US-CAT-02, US-CAT-03).
 *
 * Setiap fungsi menerima `db` (koneksi biasa atau transaksi), sehingga tes integrasi dapat
 * menjalankannya di dalam transaksi yang dibatalkan (tech.md §7). Daftar dicari dan dipotong
 * 25 baris di database (design.md §6.1).
 */
import { and, asc, count, eq, ilike, or, sql, type AnyColumn, type SQL } from "drizzle-orm";

import type { FunctionCategory, PortKind } from "@/domain/enums";
import { clampPage, likePattern, PAGE_SIZE, type ListParams } from "@/lib/list-params";
import type { DbLike } from "@/server/queries/locations";
import { deviceFunctions, devices, manufacturers, models, portTemplates } from "@/server/db/schema";

export type ListPage<T> = { rows: T[]; total: number; page: number };

async function paged<T>(
  page: number,
  total: () => Promise<number>,
  rows: (offset: number) => Promise<T[]>,
): Promise<ListPage<T>> {
  const totalRows = await total();
  const current = clampPage(page, totalRows);
  return { rows: await rows((current - 1) * PAGE_SIZE), total: totalRows, page: current };
}

const nameMatches = (column: AnyColumn, q: string): SQL | undefined =>
  q ? ilike(column, likePattern(q)) : undefined;

// ---------------------------------------------------------------------------
// HAL-20 Manufacturer
// ---------------------------------------------------------------------------

export type ManufacturerRow = { id: string; name: string; modelCount: number };

/**
 * Jumlah pemakai lewat subquery berkorelasi. Nama tabel ditulis lengkap: pada query satu
 * tabel Drizzle menulis kolom tanpa nama tabel, sehingga `${manufacturers.id}` di dalam
 * subquery akan terbaca sebagai `models.id`.
 */
const modelCountOf = sql<number>`(
  select count(*) from "models" where "models"."manufacturer_id" = "manufacturers"."id"
)::int`;

export async function listManufacturers(
  db: DbLike,
  { q, page }: ListParams,
): Promise<ListPage<ManufacturerRow>> {
  const where = nameMatches(manufacturers.name, q);
  return paged(
    page,
    async () => (await db.select({ n: count() }).from(manufacturers).where(where))[0].n,
    (offset) =>
      db
        .select({ id: manufacturers.id, name: manufacturers.name, modelCount: modelCountOf })
        .from(manufacturers)
        .where(where)
        .orderBy(asc(sql`lower(${manufacturers.name})`), asc(manufacturers.id))
        .limit(PAGE_SIZE)
        .offset(offset),
  );
}

/** Pilihan manufacturer untuk HAL-23 dan filter HAL-22. */
export async function getManufacturerOptions(db: DbLike) {
  return db
    .select({ id: manufacturers.id, name: manufacturers.name })
    .from(manufacturers)
    .orderBy(asc(sql`lower(${manufacturers.name})`));
}

// ---------------------------------------------------------------------------
// HAL-21 Device function
// ---------------------------------------------------------------------------

export type DeviceFunctionRow = {
  id: string;
  name: string;
  category: FunctionCategory;
  deviceCount: number;
};

const functionDeviceCount = sql<number>`(
  select count(*) from "devices" where "devices"."function_id" = "device_functions"."id"
)::int`;

export async function listDeviceFunctions(
  db: DbLike,
  { q, page }: ListParams,
): Promise<ListPage<DeviceFunctionRow>> {
  const where = nameMatches(deviceFunctions.name, q);
  return paged(
    page,
    async () => (await db.select({ n: count() }).from(deviceFunctions).where(where))[0].n,
    (offset) =>
      db
        .select({
          id: deviceFunctions.id,
          name: deviceFunctions.name,
          category: deviceFunctions.category,
          deviceCount: functionDeviceCount,
        })
        .from(deviceFunctions)
        .where(where)
        .orderBy(asc(sql`lower(${deviceFunctions.name})`), asc(deviceFunctions.id))
        .limit(PAGE_SIZE)
        .offset(offset),
  );
}

// ---------------------------------------------------------------------------
// HAL-22 Daftar model
// ---------------------------------------------------------------------------

export type ModelRow = {
  id: string;
  name: string;
  manufacturerId: string;
  manufacturerName: string;
  heightU: number;
  fullDepth: boolean;
  maxPowerW: number | null;
  portCount: number;
  deviceCount: number;
};

const portCountOf = sql<number>`(
  select count(*) from "port_templates" where "port_templates"."model_id" = "models"."id"
)::int`;

const modelDeviceCount = sql<number>`(
  select count(*) from "devices" where "devices"."model_id" = "models"."id"
)::int`;

/**
 * Cari per kata pada nama model atau manufacturer: "dell r650" cocok dengan
 * Dell PowerEdge R650 karena setiap kata ditemukan di salah satunya.
 */
function modelWhere(q: string, manufacturerId?: string): SQL | undefined {
  const words = q.split(/\s+/).filter(Boolean);
  const search = words.map((word) =>
    or(ilike(models.name, likePattern(word)), ilike(manufacturers.name, likePattern(word))),
  );
  return and(...search, manufacturerId ? eq(models.manufacturerId, manufacturerId) : undefined);
}

export async function listModels(
  db: DbLike,
  { q, page, manufacturerId }: ListParams & { manufacturerId?: string },
): Promise<ListPage<ModelRow>> {
  const where = modelWhere(q, manufacturerId);
  return paged(
    page,
    async () =>
      (
        await db
          .select({ n: count() })
          .from(models)
          .innerJoin(manufacturers, eq(manufacturers.id, models.manufacturerId))
          .where(where)
      )[0].n,
    (offset) =>
      db
        .select({
          id: models.id,
          name: models.name,
          manufacturerId: models.manufacturerId,
          manufacturerName: manufacturers.name,
          heightU: models.heightU,
          fullDepth: models.fullDepth,
          maxPowerW: models.maxPowerW,
          portCount: portCountOf,
          deviceCount: modelDeviceCount,
        })
        .from(models)
        .innerJoin(manufacturers, eq(manufacturers.id, models.manufacturerId))
        .where(where)
        .orderBy(
          asc(sql`lower(${manufacturers.name})`),
          asc(sql`lower(${models.name})`),
          asc(models.id),
        )
        .limit(PAGE_SIZE)
        .offset(offset),
  );
}

// ---------------------------------------------------------------------------
// HAL-23 dan HAL-24
// ---------------------------------------------------------------------------

export type PortTemplateView = {
  name: string;
  kind: PortKind;
  connector: string | null;
  isUplink: boolean;
};

export type ModelDetail = Omit<ModelRow, "portCount"> & {
  /** "Dell PowerEdge R650": nama yang dikenali user (judul, breadcrumb, audit). */
  label: string;
  portTemplates: PortTemplateView[];
  devices: { id: string; name: string; assetTag: string }[];
};

/** Port template sebuah model sesuai urutan input Admin. */
export async function getPortTemplates(db: DbLike, modelId: string): Promise<PortTemplateView[]> {
  return db
    .select({
      name: portTemplates.name,
      kind: portTemplates.kind,
      connector: portTemplates.connector,
      isUplink: portTemplates.isUplink,
    })
    .from(portTemplates)
    .where(eq(portTemplates.modelId, modelId))
    .orderBy(asc(portTemplates.position));
}

/** Detail model (HAL-24) dan isi form ubah/duplikat (HAL-23), atau `null` bila tidak ada. */
export async function getModelDetail(db: DbLike, modelId: string): Promise<ModelDetail | null> {
  const [row] = await db
    .select({
      id: models.id,
      name: models.name,
      manufacturerId: models.manufacturerId,
      manufacturerName: manufacturers.name,
      heightU: models.heightU,
      fullDepth: models.fullDepth,
      maxPowerW: models.maxPowerW,
    })
    .from(models)
    .innerJoin(manufacturers, eq(manufacturers.id, models.manufacturerId))
    .where(eq(models.id, modelId));
  if (!row) return null;

  const [templates, modelDevices] = await Promise.all([
    getPortTemplates(db, modelId),
    db
      .select({ id: devices.id, name: devices.name, assetTag: devices.assetTag })
      .from(devices)
      .where(eq(devices.modelId, modelId))
      .orderBy(asc(devices.name)),
  ]);
  return {
    ...row,
    label: `${row.manufacturerName} ${row.name}`,
    portTemplates: templates,
    devices: modelDevices,
    deviceCount: modelDevices.length,
  };
}
