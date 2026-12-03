"use server";

/**
 * Server action katalog: manufacturer, device function, dan model + port template
 * (US-CAT-01, US-CAT-02, US-CAT-03). Urutan tech.md §7 lewat `adminMutation` (mutation.ts):
 * hak akses → Zod → transaksi → aturan bisnis → writeAudit → revalidatePath.
 *
 * Aturan yang dijaga di sini:
 * - nama unik (manufacturer, device function; model per manufacturer);
 * - hapus ditolak bila masih dipakai, dengan jumlah pemakainya (BR-14);
 * - tinggi dan full-depth model yang dipakai device terkunci (US-CAT-02 AC6);
 * - port template diganti semuanya saat model disimpan; port device tidak ikut berubah
 *   karena port device adalah salinan tanpa hubungan ke port template (BR-20, AC4).
 */
import { and, count, eq, ne } from "drizzle-orm";

import {
  catalogDeleteBlockedMessage,
  catalogDuplicateMessage,
  specLockedMessage,
  type CatalogKind,
} from "@/domain/catalog-messages";
import { specChangeBlocked } from "@/domain/catalog-rules";
import {
  deleteCatalogSchema,
  deviceFunctionSchema,
  manufacturerSchema,
  modelSchema,
  updateDeviceFunctionSchema,
  updateManufacturerSchema,
  updateModelSchema,
  type ModelInput,
} from "@/domain/schemas/catalog";
import { writeAudit } from "@/server/audit";
import { getDb, type Tx } from "@/server/db/client";
import { PG_FOREIGN_KEY_VIOLATION, pgError } from "@/server/db/errors";
import { deviceFunctions, devices, manufacturers, models, portTemplates } from "@/server/db/schema";
import { getPortTemplates } from "@/server/queries/catalog";
import { adminMutation, duplicate, onDuplicate, type RevalidateTarget } from "./mutation";
import { fail, ok, type ActionResult } from "./result";

type Created = ActionResult<{ id: string }>;
type Done = ActionResult<undefined>;
type Reader = Pick<Tx, "select">;

/** Katalog tampil juga di halaman lokasi (nama model dan warna device function). */
const CATALOG_PAGES: readonly RevalidateTarget[] = [
  "/manufacturers",
  "/device-functions",
  "/models",
  ["/models/[id]", "page"],
  "/locations",
  ["/racks/[id]", "page"],
];

const NOT_FOUND: Record<CatalogKind, string> = {
  manufacturer: "Manufacturer tidak ditemukan. Muat ulang halaman.",
  device_function: "Device function tidak ditemukan. Muat ulang halaman.",
  model: "Model tidak ditemukan. Muat ulang halaman.",
};

const total = async (query: Promise<{ n: number }[]>) => (await query)[0]?.n ?? 0;

/** Pemakai yang menahan penghapusan (BR-14): manufacturer → model; lainnya → device. */
async function usageCount(db: Reader, kind: CatalogKind, id: string): Promise<number> {
  if (kind === "manufacturer") {
    return total(db.select({ n: count() }).from(models).where(eq(models.manufacturerId, id)));
  }
  const column = kind === "device_function" ? devices.functionId : devices.modelId;
  return total(db.select({ n: count() }).from(devices).where(eq(column, id)));
}

/** Pemakai yang ditambahkan bersamaan saat menghapus (FK RESTRICT): pesan dengan jumlah terbaru. */
function onStillUsed(kind: CatalogKind) {
  return async (error: unknown, data: { id: string }) => {
    if (pgError(error)?.code !== PG_FOREIGN_KEY_VIOLATION) return null;
    const used = await usageCount(getDb(), kind, data.id);
    return fail("in_use", catalogDeleteBlockedMessage(kind, used) ?? NOT_FOUND[kind]);
  };
}

// ---------------------------------------------------------------------------
// Manufacturer (MOD-04)
// ---------------------------------------------------------------------------

async function manufacturerNameTaken(tx: Reader, name: string, exceptId?: string) {
  const [row] = await tx
    .select({ id: manufacturers.id })
    .from(manufacturers)
    .where(
      and(eq(manufacturers.name, name), exceptId ? ne(manufacturers.id, exceptId) : undefined),
    );
  return !!row;
}

export async function createManufacturer(input: unknown): Promise<Created> {
  return adminMutation({
    schema: manufacturerSchema,
    input,
    revalidate: CATALOG_PAGES,
    run: async (tx, data, user) => {
      if (await manufacturerNameTaken(tx, data.name)) {
        return duplicate(catalogDuplicateMessage("manufacturer"));
      }
      const [row] = await tx.insert(manufacturers).values({ name: data.name }).returning();
      await writeAudit(tx, {
        actorId: user.id,
        action: "create",
        entityType: "manufacturer",
        entityId: row.id,
        entityLabel: row.name,
        after: row,
      });
      return ok({ id: row.id });
    },
    onConstraint: onDuplicate(() => catalogDuplicateMessage("manufacturer")),
  });
}

export async function updateManufacturer(input: unknown): Promise<Done> {
  return adminMutation({
    schema: updateManufacturerSchema,
    input,
    revalidate: CATALOG_PAGES,
    run: async (tx, data, user) => {
      const [before] = await tx
        .select()
        .from(manufacturers)
        .where(eq(manufacturers.id, data.id))
        .for("update");
      if (!before) return fail("not_found", NOT_FOUND.manufacturer);
      if (await manufacturerNameTaken(tx, data.name, data.id)) {
        return duplicate(catalogDuplicateMessage("manufacturer"));
      }
      const [after] = await tx
        .update(manufacturers)
        .set({ name: data.name })
        .where(eq(manufacturers.id, data.id))
        .returning();
      await writeAudit(tx, {
        actorId: user.id,
        action: "update",
        entityType: "manufacturer",
        entityId: after.id,
        entityLabel: after.name,
        before,
        after,
      });
      return ok(undefined);
    },
    onConstraint: onDuplicate(() => catalogDuplicateMessage("manufacturer")),
  });
}

export async function deleteManufacturer(input: unknown): Promise<Done> {
  return adminMutation({
    schema: deleteCatalogSchema,
    input,
    revalidate: CATALOG_PAGES,
    run: async (tx, data, user) => {
      const [before] = await tx
        .select()
        .from(manufacturers)
        .where(eq(manufacturers.id, data.id))
        .for("update");
      if (!before) return fail("not_found", NOT_FOUND.manufacturer);
      const blocked = catalogDeleteBlockedMessage(
        "manufacturer",
        await usageCount(tx, "manufacturer", data.id),
      );
      if (blocked) return fail("in_use", blocked);
      await tx.delete(manufacturers).where(eq(manufacturers.id, data.id));
      await writeAudit(tx, {
        actorId: user.id,
        action: "delete",
        entityType: "manufacturer",
        entityId: before.id,
        entityLabel: before.name,
        before,
      });
      return ok(undefined);
    },
    onConstraint: onStillUsed("manufacturer"),
  });
}

// ---------------------------------------------------------------------------
// Device function (MOD-05)
// ---------------------------------------------------------------------------

async function functionNameTaken(tx: Reader, name: string, exceptId?: string) {
  const [row] = await tx
    .select({ id: deviceFunctions.id })
    .from(deviceFunctions)
    .where(
      and(eq(deviceFunctions.name, name), exceptId ? ne(deviceFunctions.id, exceptId) : undefined),
    );
  return !!row;
}

export async function createDeviceFunction(input: unknown): Promise<Created> {
  return adminMutation({
    schema: deviceFunctionSchema,
    input,
    revalidate: CATALOG_PAGES,
    run: async (tx, data, user) => {
      if (await functionNameTaken(tx, data.name)) {
        return duplicate(catalogDuplicateMessage("device_function"));
      }
      const [row] = await tx
        .insert(deviceFunctions)
        .values({ name: data.name, category: data.category })
        .returning();
      await writeAudit(tx, {
        actorId: user.id,
        action: "create",
        entityType: "device_function",
        entityId: row.id,
        entityLabel: row.name,
        after: row,
      });
      return ok({ id: row.id });
    },
    onConstraint: onDuplicate(() => catalogDuplicateMessage("device_function")),
  });
}

/**
 * Ubah device function. Nama baru langsung tampil di semua device karena device menunjuk ke
 * device function (US-CAT-01 AC3). Kategori boleh diganti walau dipakai device: berlaku untuk
 * penugasan teknisi berikutnya (BR-12, keputusan PR 5).
 */
export async function updateDeviceFunction(input: unknown): Promise<Done> {
  return adminMutation({
    schema: updateDeviceFunctionSchema,
    input,
    revalidate: CATALOG_PAGES,
    run: async (tx, data, user) => {
      const [before] = await tx
        .select()
        .from(deviceFunctions)
        .where(eq(deviceFunctions.id, data.id))
        .for("update");
      if (!before) return fail("not_found", NOT_FOUND.device_function);
      if (await functionNameTaken(tx, data.name, data.id)) {
        return duplicate(catalogDuplicateMessage("device_function"));
      }
      const [after] = await tx
        .update(deviceFunctions)
        .set({ name: data.name, category: data.category })
        .where(eq(deviceFunctions.id, data.id))
        .returning();
      await writeAudit(tx, {
        actorId: user.id,
        action: "update",
        entityType: "device_function",
        entityId: after.id,
        entityLabel: after.name,
        before,
        after,
      });
      return ok(undefined);
    },
    onConstraint: onDuplicate(() => catalogDuplicateMessage("device_function")),
  });
}

export async function deleteDeviceFunction(input: unknown): Promise<Done> {
  return adminMutation({
    schema: deleteCatalogSchema,
    input,
    revalidate: CATALOG_PAGES,
    run: async (tx, data, user) => {
      const [before] = await tx
        .select()
        .from(deviceFunctions)
        .where(eq(deviceFunctions.id, data.id))
        .for("update");
      if (!before) return fail("not_found", NOT_FOUND.device_function);
      const blocked = catalogDeleteBlockedMessage(
        "device_function",
        await usageCount(tx, "device_function", data.id),
      );
      if (blocked) return fail("in_use", blocked);
      await tx.delete(deviceFunctions).where(eq(deviceFunctions.id, data.id));
      await writeAudit(tx, {
        actorId: user.id,
        action: "delete",
        entityType: "device_function",
        entityId: before.id,
        entityLabel: before.name,
        before,
      });
      return ok(undefined);
    },
    onConstraint: onStillUsed("device_function"),
  });
}

// ---------------------------------------------------------------------------
// Model + port template (HAL-23)
// ---------------------------------------------------------------------------

async function manufacturerName(db: Reader, id: string) {
  const [row] = await db
    .select({ name: manufacturers.name })
    .from(manufacturers)
    .where(eq(manufacturers.id, id));
  return row?.name;
}

async function modelNameTaken(tx: Reader, manufacturerId: string, name: string, exceptId?: string) {
  const [row] = await tx
    .select({ id: models.id })
    .from(models)
    .where(
      and(
        eq(models.manufacturerId, manufacturerId),
        eq(models.name, name),
        exceptId ? ne(models.id, exceptId) : undefined,
      ),
    );
  return !!row;
}

/** Nama model ganda: pesan menyebut manufacturer (MOD dan HAL-23). */
const modelDuplicate = async (data: { manufacturerId: string }) =>
  catalogDuplicateMessage("model", await manufacturerName(getDb(), data.manufacturerId));

/** Spesifikasi model untuk kolom `models` (tanpa port template). */
const specOf = (data: ModelInput) => ({
  manufacturerId: data.manufacturerId,
  name: data.name,
  heightU: data.heightU,
  fullDepth: data.fullDepth,
  maxPowerW: data.maxPowerW,
});

/** Tulis ulang port template model sesuai urutan isian Admin. */
async function replacePortTemplates(tx: Tx, modelId: string, ports: ModelInput["portTemplates"]) {
  await tx.delete(portTemplates).where(eq(portTemplates.modelId, modelId));
  if (ports.length === 0) return;
  await tx
    .insert(portTemplates)
    .values(ports.map((port, index) => ({ ...port, modelId, position: index + 1 })));
}

export async function createModel(input: unknown): Promise<Created> {
  return adminMutation({
    schema: modelSchema,
    input,
    revalidate: CATALOG_PAGES,
    run: async (tx, data, user) => {
      const maker = await manufacturerName(tx, data.manufacturerId);
      if (!maker) {
        return fail("not_found", NOT_FOUND.manufacturer, {
          manufacturerId: NOT_FOUND.manufacturer,
        });
      }
      if (await modelNameTaken(tx, data.manufacturerId, data.name)) {
        return duplicate(catalogDuplicateMessage("model", maker));
      }
      const [row] = await tx.insert(models).values(specOf(data)).returning();
      await replacePortTemplates(tx, row.id, data.portTemplates);
      await writeAudit(tx, {
        actorId: user.id,
        action: "create",
        entityType: "model",
        entityId: row.id,
        entityLabel: `${maker} ${row.name}`,
        after: { ...row, manufacturerName: maker, portTemplates: data.portTemplates },
      });
      return ok({ id: row.id });
    },
    onConstraint: onDuplicate(modelDuplicate),
  });
}

/**
 * Ubah model. Baris model dikunci (`FOR UPDATE`) sebelum menghitung device, agar pembuatan
 * device di PR 6 (yang membaca model dengan `FOR SHARE`) tidak lolos bersamaan dengan
 * perubahan tinggi.
 */
export async function updateModel(input: unknown): Promise<ActionResult<{ id: string }>> {
  return adminMutation({
    schema: updateModelSchema,
    input,
    revalidate: CATALOG_PAGES,
    run: async (tx, data, user) => {
      const [before] = await tx.select().from(models).where(eq(models.id, data.id)).for("update");
      if (!before) return fail("not_found", NOT_FOUND.model);
      const maker = await manufacturerName(tx, data.manufacturerId);
      if (!maker) {
        return fail("not_found", NOT_FOUND.manufacturer, {
          manufacturerId: NOT_FOUND.manufacturer,
        });
      }
      if (await modelNameTaken(tx, data.manufacturerId, data.name, data.id)) {
        return duplicate(catalogDuplicateMessage("model", maker));
      }
      const used = await usageCount(tx, "model", data.id);
      if (specChangeBlocked(before, data, used)) {
        const message = specLockedMessage(used);
        return fail("validation", message, { heightU: message });
      }
      const beforePorts = await getPortTemplates(tx, data.id);
      const beforeMaker = await manufacturerName(tx, before.manufacturerId);
      const [after] = await tx
        .update(models)
        .set(specOf(data))
        .where(eq(models.id, data.id))
        .returning();
      await replacePortTemplates(tx, data.id, data.portTemplates);
      await writeAudit(tx, {
        actorId: user.id,
        action: "update",
        entityType: "model",
        entityId: after.id,
        entityLabel: `${maker} ${after.name}`,
        before: { ...before, manufacturerName: beforeMaker, portTemplates: beforePorts },
        after: { ...after, manufacturerName: maker, portTemplates: data.portTemplates },
      });
      return ok({ id: after.id });
    },
    onConstraint: onDuplicate(modelDuplicate),
  });
}

/** Hapus model beserta port template-nya (CASCADE); ditolak bila masih dipakai device (AC5). */
export async function deleteModel(input: unknown): Promise<Done> {
  return adminMutation({
    schema: deleteCatalogSchema,
    input,
    revalidate: CATALOG_PAGES,
    run: async (tx, data, user) => {
      const [before] = await tx.select().from(models).where(eq(models.id, data.id)).for("update");
      if (!before) return fail("not_found", NOT_FOUND.model);
      const blocked = catalogDeleteBlockedMessage("model", await usageCount(tx, "model", data.id));
      if (blocked) return fail("in_use", blocked);
      const ports = await getPortTemplates(tx, data.id);
      const maker = await manufacturerName(tx, before.manufacturerId);
      await tx.delete(models).where(eq(models.id, data.id));
      await writeAudit(tx, {
        actorId: user.id,
        action: "delete",
        entityType: "model",
        entityId: before.id,
        entityLabel: `${maker} ${before.name}`,
        before: { ...before, manufacturerName: maker, portTemplates: ports },
      });
      return ok(undefined);
    },
    onConstraint: onStillUsed("model"),
  });
}
