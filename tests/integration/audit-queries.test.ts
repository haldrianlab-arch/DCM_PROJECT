import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";

import { resetDemoData } from "../../db/seed/reset";
import { DELETED_REF } from "@/domain/audit-diff";
import { getDb, type Tx } from "@/server/db/client";
import { auditLogs, devices, racks, user } from "@/server/db/schema";
import { getDeviceHistory, listAuditLogs, SYSTEM_ACTOR } from "@/server/queries/audit";
import { withRollback } from "./db-helpers";
import { canRunAuthTests, SEED_PASSWORD } from "./helpers";

/**
 * Query audit log (US-AUD-01 AC1, AC2, AC4): filter pelaku termasuk Sistem, jenis objek, rentang
 * tanggal WIB di sekitar tengah malam, urutan terbaru, riwayat satu device, dan nama objek terkait
 * (termasuk yang sudah dihapus). Seed tidak menulis audit, jadi catatan uji disisipkan langsung
 * di transaksi yang selalu dibatalkan.
 */
const db = getDb();
const NOW = "2026-12-09T08:00:00+07:00";

async function setup(tx: Tx) {
  const [andi] = await tx.select().from(user).where(eq(user.email, "andi@kampus.ac.id"));
  const [rina] = await tx.select().from(user).where(eq(user.email, "rina@kampus.ac.id"));
  const [device] = await tx.select().from(devices).where(eq(devices.name, "srv-db-01"));
  const [rackA1] = await tx.select().from(racks).where(eq(racks.name, "RK-A01"));
  const [rackA2] = await tx.select().from(racks).where(eq(racks.name, "RK-A02"));
  const entry = (
    at: string,
    actorId: string | null,
    entityType: "device" | "site" | "user",
    entityId: string,
    entityLabel: string,
    before: Record<string, unknown> | null = null,
    after: Record<string, unknown> | null = null,
  ) => ({
    at: new Date(at),
    actorId,
    action: (before && after ? "update" : before ? "delete" : "create") as
      "create" | "update" | "delete",
    entityType,
    entityId,
    entityLabel,
    before,
    after,
  });
  await tx.insert(auditLogs).values([
    entry("2026-12-01T00:00:00+07:00", andi.id, "site", device.id, "Kampus Lama", null, {
      name: "Kampus Lama",
    }),
    entry(
      "2026-12-08T23:59:00+07:00",
      andi.id,
      "device",
      device.id,
      "srv-db-01",
      { name: "srv-db-01", rackId: rackA2.id },
      { name: "srv-db-01", rackId: rackA1.id },
    ),
    entry("2026-12-09T00:00:00+07:00", null, "device", device.id, "srv-db-01", null, {
      name: "srv-db-01",
    }),
    entry(NOW, rina.id, "user", rina.id, "Rina", null, { name: "Rina", banned: false }),
  ]);
  return { andi, rina, device };
}

describe.skipIf(!canRunAuthTests)("query audit log", () => {
  beforeAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
  });

  it("US-AUD-01 AC1: terbaru dulu; pelaku nama user atau Sistem; jenis dan nama objek", async () => {
    await withRollback(async (tx) => {
      await setup(tx);
      const page = await listAuditLogs(tx, { page: 1 });
      expect(page.total).toBe(4);
      expect(
        page.rows.map((row) => [row.actorName, row.action, row.entityType, row.entityLabel]),
      ).toEqual([
        ["Rina", "create", "user", "Rina"],
        ["Sistem", "create", "device", "srv-db-01"],
        ["Andi", "update", "device", "srv-db-01"],
        ["Andi", "create", "site", "Kampus Lama"],
      ]);
    });
  });

  it("US-AUD-01 AC2: filter pelaku, termasuk Sistem", async () => {
    await withRollback(async (tx) => {
      const { andi } = await setup(tx);
      expect((await listAuditLogs(tx, { page: 1, actor: andi.id })).total).toBe(2);
      const system = await listAuditLogs(tx, { page: 1, actor: SYSTEM_ACTOR });
      expect(system.rows.map((row) => row.actorName)).toEqual(["Sistem"]);
    });
  });

  it("US-AUD-01 AC2: filter jenis objek", async () => {
    await withRollback(async (tx) => {
      await setup(tx);
      const page = await listAuditLogs(tx, { page: 1, entityType: "device" });
      expect(page.rows.map((row) => row.entityType)).toEqual(["device", "device"]);
    });
  });

  it("US-AUD-01 AC2: rentang tanggal WIB; 23.59 ikut hari itu, 00.00 milik hari berikutnya", async () => {
    await withRollback(async (tx) => {
      await setup(tx);
      const dec8 = await listAuditLogs(tx, { page: 1, from: "2026-12-08", to: "2026-12-08" });
      expect(dec8.rows.map((row) => row.actorName)).toEqual(["Andi"]);
      const dec9 = await listAuditLogs(tx, { page: 1, from: "2026-12-09" });
      expect(dec9.total).toBe(2);
      const untilDec1 = await listAuditLogs(tx, { page: 1, to: "2026-12-01" });
      expect(untilDec1.rows.map((row) => row.entityLabel)).toEqual(["Kampus Lama"]);
    });
  });

  it("filter digabung dan halaman 25 baris", async () => {
    await withRollback(async (tx) => {
      const { andi, device } = await setup(tx);
      await tx.insert(auditLogs).values(
        Array.from({ length: 30 }, (_, i) => ({
          at: new Date(Date.parse("2026-11-01T00:00:00Z") + i * 60_000),
          actorId: andi.id,
          action: "update" as const,
          entityType: "device" as const,
          entityId: device.id,
          entityLabel: "srv-db-01",
          before: { name: "a" },
          after: { name: "b" },
        })),
      );
      const filters = { actor: andi.id, entityType: "device" as const, to: "2026-11-30" };
      const first = await listAuditLogs(tx, { page: 1, ...filters });
      expect(first.total).toBe(30);
      expect(first.rows).toHaveLength(25);
      expect((await listAuditLogs(tx, { page: 2, ...filters })).rows).toHaveLength(5);
    });
  });

  it("KOM-45: id rack diganti nama; objek yang masih ada punya tautan", async () => {
    await withRollback(async (tx) => {
      const { device } = await setup(tx);
      const page = await listAuditLogs(tx, { page: 1, entityType: "device", actor: undefined });
      const update = page.rows.find((row) => row.action === "update")!;
      expect(update.diff[0]).toMatchObject({ label: "Rack", before: "RK-A02", after: "RK-A01" });
      expect(update.href).toBe(`/devices/${device.id}`);
    });
  });

  it("objek dan rack yang sudah dihapus: tanpa tautan, nama tetap dari saat dicatat", async () => {
    await withRollback(async (tx) => {
      const gone = "6f1c2b8e-4a5d-4c3b-9e7f-1a2b3c4d5e6f";
      await tx.insert(auditLogs).values({
        actorId: null,
        action: "delete",
        entityType: "device",
        entityId: gone,
        entityLabel: "srv-lama-99",
        before: { name: "srv-lama-99", rackId: gone },
      });
      const [row] = (await listAuditLogs(tx, { page: 1 })).rows;
      expect(row).toMatchObject({ entityLabel: "srv-lama-99", href: null });
      expect(row.diff.find((d) => d.label === "Rack")?.before).toBe(DELETED_REF);
    });
  });

  it("US-AUD-01 AC4: riwayat device hanya catatan device itu, terbaru dulu", async () => {
    await withRollback(async (tx) => {
      const { device } = await setup(tx);
      const history = await getDeviceHistory(tx, device.id);
      expect(history.map((row) => [row.actorName, row.action])).toEqual([
        ["Sistem", "create"],
        ["Andi", "update"],
      ]);
      expect(await getDeviceHistory(tx, "6f1c2b8e-4a5d-4c3b-9e7f-1a2b3c4d5e6f")).toEqual([]);
    });
  });
});
