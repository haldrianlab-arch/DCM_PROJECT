import { expect } from "vitest";

import { formatAssetTag } from "@/domain/identifiers";
import { getDb, type Tx } from "@/server/db/client";
import {
  deviceFunctions,
  devices,
  manufacturers,
  models,
  ports,
  racks,
  rooms,
  sites,
  user,
} from "@/server/db/schema";

/** Tes integrasi database butuh DATABASE_URL (Neon branch dev lokal, branch sementara di CI). */
export const canRunDbTests = !!process.env.DATABASE_URL;

class Rollback extends Error {}

/**
 * Jalankan `fn` di dalam transaksi yang selalu dibatalkan di akhir, sehingga data uji tidak
 * pernah tersimpan dan tes tidak saling mengganggu.
 */
export async function withRollback(fn: (tx: Tx) => Promise<void>): Promise<void> {
  try {
    await getDb().transaction(async (tx) => {
      await fn(tx);
      throw new Rollback();
    });
  } catch (error) {
    if (!(error instanceof Rollback)) throw error;
  }
}

/** Nama constraint PostgreSQL dari error Drizzle (error asli ada di `cause`). */
function constraintOf(error: unknown): string | undefined {
  let current: unknown = error;
  while (current && typeof current === "object") {
    const constraint = (current as { constraint?: unknown }).constraint;
    if (typeof constraint === "string") return constraint;
    current = (current as { cause?: unknown }).cause;
  }
  return undefined;
}

/**
 * Pastikan perintah ditolak oleh constraint bernama `constraint`. Dijalankan di savepoint
 * (transaksi bersarang) agar transaksi luar tetap bisa dipakai setelah penolakan.
 */
export async function expectViolation(
  tx: Tx,
  constraint: string,
  fn: (sp: Tx) => Promise<unknown>,
): Promise<void> {
  let caught: unknown;
  try {
    await tx.transaction(async (sp) => {
      await fn(sp);
    });
  } catch (error) {
    caught = error;
  }
  expect(caught, `seharusnya ditolak oleh ${constraint}`).toBeDefined();
  expect(constraintOf(caught)).toBe(constraint);
}

/** Pastikan perintah diterima (di savepoint, agar sejajar dengan `expectViolation`). */
export async function expectAccepted(tx: Tx, fn: (sp: Tx) => Promise<unknown>): Promise<void> {
  await tx.transaction(async (sp) => {
    await fn(sp);
  });
}

let sequence = 0;
/** Nama unik per pemanggilan agar data uji tidak bentrok dengan data seed. */
export const uniqueName = (prefix: string) => `tes-${prefix}-${Date.now()}-${++sequence}`;

/**
 * Data uji minimal di dalam `tx`: site → room → rack, katalog, satu device Aktif di rack
 * dengan port data, power inlet, dan power outlet, serta satu user Teknisi.
 */
export async function createFixture(tx: Tx) {
  const [site] = await tx
    .insert(sites)
    .values({ name: uniqueName("site") })
    .returning();
  const [room] = await tx.insert(rooms).values({ siteId: site.id, name: "Ruang Uji" }).returning();
  const [rack] = await tx.insert(racks).values({ roomId: room.id, name: "RK-UJI" }).returning();
  const [manufacturer] = await tx
    .insert(manufacturers)
    .values({ name: uniqueName("mfr") })
    .returning();
  const [fn] = await tx
    .insert(deviceFunctions)
    .values({ name: uniqueName("fn"), category: "it" })
    .returning();
  const [model] = await tx
    .insert(models)
    .values({ manufacturerId: manufacturer.id, name: "Model Uji", heightU: 1, fullDepth: true })
    .returning();

  async function createDevice(overrides: Partial<typeof devices.$inferInsert> = {}) {
    const [device] = await tx
      .insert(devices)
      .values({
        assetTag: formatAssetTag(900000 + ++sequence),
        name: uniqueName("dev"),
        modelId: model.id,
        functionId: fn.id,
        status: "active",
        roomId: room.id,
        rackId: rack.id,
        face: "front",
        positionU: 1,
        ...overrides,
      })
      .returning();
    const devicePorts = await tx
      .insert(ports)
      .values([
        { deviceId: device.id, name: "eth0", kind: "data" as const, isUplink: true, position: 1 },
        { deviceId: device.id, name: "psu1", kind: "power_inlet" as const, position: 2 },
        { deviceId: device.id, name: "out1", kind: "power_outlet" as const, position: 3 },
      ])
      .returning();
    return { device, ports: devicePorts };
  }

  const device = await createDevice();
  const [technician] = await tx
    .insert(user)
    .values({
      name: "Teknisi Uji",
      email: `${uniqueName("user")}@kampus.ac.id`,
      role: "technician",
      skill: "it",
    })
    .returning();

  return { site, room, rack, manufacturer, fn, model, device, technician, createDevice };
}
