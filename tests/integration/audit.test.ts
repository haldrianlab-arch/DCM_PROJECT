import { asc, eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import * as audit from "@/server/audit";
import { getDb } from "@/server/db/client";
import { auditLogs, racks, user } from "@/server/db/schema";
import { canRunDbTests, uniqueName } from "./db-helpers";

const { writeAudit } = audit;

/** US-AUD-01: audit log ditulis di dalam transaksi yang sama dengan perubahan datanya (T7). */
describe.skipIf(!canRunDbTests)("writeAudit (US-AUD-01)", () => {
  const db = getDb();
  let actorId: string;

  beforeAll(async () => {
    const [actor] = await db
      .insert(user)
      .values({ name: "Admin Uji", email: `${uniqueName("audit")}@kampus.ac.id`, role: "admin" })
      .returning();
    actorId = actor.id;
  });

  afterAll(async () => {
    await db.delete(auditLogs).where(eq(auditLogs.actorId, actorId));
    await db.delete(user).where(eq(user.id, actorId));
    await db.$client.end();
  });

  it("US-AUD-01 AC1: mencatat waktu, pelaku, aksi, objek, dan data sebelum-sesudah", async () => {
    const entityId = crypto.randomUUID();
    const before = { name: "RK-A01", heightU: 42, updatedAt: new Date() };
    const after = { name: "RK-A01", heightU: 45, updatedAt: new Date() };
    await db.transaction((tx) =>
      writeAudit(tx, {
        actorId,
        action: "update",
        entityType: "rack",
        entityId,
        entityLabel: "RK-A01",
        before,
        after,
      }),
    );
    const [row] = await db.select().from(auditLogs).where(eq(auditLogs.entityId, entityId));
    expect(row).toMatchObject({
      actorId,
      action: "update",
      entityType: "rack",
      entityLabel: "RK-A01",
      before: { name: "RK-A01", heightU: 42 },
      after: { name: "RK-A01", heightU: 45 },
    });
    expect(row.at).toBeInstanceOf(Date);
  });

  it("US-AUD-01 AC1: pelaku kosong berarti Sistem (cron); aksi Buat tanpa data sebelum", async () => {
    const entityId = crypto.randomUUID();
    await db.transaction((tx) =>
      writeAudit(tx, {
        actorId: null,
        action: "create",
        entityType: "work_order",
        entityId,
        entityLabel: "WO-0001",
        after: { number: "WO-0001" },
      }),
    );
    const [row] = await db.select().from(auditLogs).where(eq(auditLogs.entityId, entityId));
    expect(row).toMatchObject({ actorId: null, before: null, after: { number: "WO-0001" } });
    await db.delete(auditLogs).where(eq(auditLogs.entityId, entityId));
  });

  it("US-AUD-01 AC1: perubahan yang gagal tidak meninggalkan catatan audit", async () => {
    const entityId = crypto.randomUUID();
    await expect(
      db.transaction(async (tx) => {
        await writeAudit(tx, {
          actorId,
          action: "create",
          entityType: "rack",
          entityId,
          entityLabel: "RK-GAGAL",
          after: { name: "RK-GAGAL" },
        });
        // Perubahan data gagal (room tidak ada) → seluruh transaksi batal, termasuk audit.
        await tx
          .insert(racks)
          .values({ id: entityId, roomId: crypto.randomUUID(), name: "RK-GAGAL" });
      }),
    ).rejects.toThrow();
    const rows = await db.select().from(auditLogs).where(eq(auditLogs.entityId, entityId));
    expect(rows).toHaveLength(0);
  });

  it("Ubah tanpa perubahan (selain waktu sistem) tidak dicatat; urutan kunci tidak berpengaruh", async () => {
    const entityId = crypto.randomUUID();
    await db.transaction((tx) =>
      writeAudit(tx, {
        actorId,
        action: "update",
        entityType: "rack",
        entityId,
        entityLabel: "RK-A01",
        before: { name: "RK-A01", heightU: 42, updatedAt: new Date(0) },
        after: { heightU: 42, name: "RK-A01", updatedAt: new Date() },
      }),
    );
    expect(await db.select().from(auditLogs).where(eq(auditLogs.entityId, entityId))).toEqual([]);
  });

  it("beberapa catatan dalam satu transaksi berurutan sesuai urutan penulisan", async () => {
    const ids = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()];
    await db.transaction(async (tx) => {
      for (const [index, entityId] of ids.entries()) {
        await writeAudit(tx, {
          actorId,
          action: "delete",
          entityType: "cable",
          entityId,
          entityLabel: `C-URUT-${index}`,
          before: { label: `C-URUT-${index}` },
        });
      }
    });
    const rows = await db
      .select()
      .from(auditLogs)
      .where(inArray(auditLogs.entityId, ids))
      .orderBy(asc(auditLogs.at));
    expect(rows.map((row) => row.entityLabel)).toEqual(["C-URUT-0", "C-URUT-1", "C-URUT-2"]);
    expect(new Set(rows.map((row) => row.at.getTime())).size).toBe(3);
  });

  it("US-AUD-01 AC3: modul audit hanya menyediakan fungsi tulis, tanpa ubah atau hapus", () => {
    const functions = Object.entries(audit)
      .filter(([, value]) => typeof value === "function")
      .map(([name]) => name)
      .sort();
    expect(functions).toEqual(["auditSnapshot", "writeAudit"]);
  });
});
