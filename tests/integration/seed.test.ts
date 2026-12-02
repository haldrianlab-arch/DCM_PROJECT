import { asc, eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";

import { APP_TABLES, resetDemoData } from "../../db/seed/reset";
import { DEMO_USERS } from "../../db/seed/users";
import { nextAssetTag } from "@/server/counters";
import { getDb } from "@/server/db/client";
import { auditLogs, racks, rooms, sites, user } from "@/server/db/schema";
import { canRunAuthTests, SEED_PASSWORD } from "./helpers";

/** NFR-08: `pnpm db:seed` mengembalikan database ke data demo dengan satu perintah. */
describe.skipIf(!canRunAuthTests)("seed data demo (NFR-08)", () => {
  const db = getDb();

  afterAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
    await db.$client.end();
  });

  it("NFR-08: mengosongkan semua tabel aplikasi, termasuk tabel PR 3", () => {
    for (const table of [
      "user",
      "session",
      "sites",
      "devices",
      "work_orders",
      "audit_logs",
      "counters",
    ]) {
      expect(APP_TABLES).toContain(table);
    }
  });

  it("NFR-08: berisi 4 akun demo, 1 site, 2 room, dan 4 rack", async () => {
    const summary = await resetDemoData(db, SEED_PASSWORD);
    expect(summary).toEqual({ users: 4, sites: 1, rooms: 2, racks: 4 });

    const users = await db.select({ email: user.email }).from(user);
    expect(users.map((u) => u.email).sort()).toEqual(DEMO_USERS.map((u) => u.email).sort());
  });

  it("NFR-08: lokasi sesuai PRD Lampiran A (Gedung A berisi RK-A01 s.d. RK-A04, Gedung B kosong)", async () => {
    await resetDemoData(db, SEED_PASSWORD);
    const [site] = await db.select().from(sites);
    expect(site.name).toBe("Kampus Utama");

    const roomRows = await db.select().from(rooms).orderBy(asc(rooms.name));
    expect(roomRows.map((r) => r.name)).toEqual(["Ruang Server Gedung A", "Ruang Server Gedung B"]);
    expect(roomRows.every((r) => r.siteId === site.id)).toBe(true);

    const rackRows = await db
      .select({
        name: racks.name,
        roomId: racks.roomId,
        heightU: racks.heightU,
        cap: racks.powerCapacityW,
      })
      .from(racks)
      .orderBy(asc(racks.name));
    expect(rackRows).toEqual([
      { name: "RK-A01", roomId: roomRows[0].id, heightU: 42, cap: 5000 },
      { name: "RK-A02", roomId: roomRows[0].id, heightU: 42, cap: null },
      { name: "RK-A03", roomId: roomRows[0].id, heightU: 42, cap: null },
      { name: "RK-A04", roomId: roomRows[0].id, heightU: 42, cap: null },
    ]);
  });

  it("NFR-08: dijalankan dua kali hasilnya sama, dan counter mulai lagi dari 0001", async () => {
    await resetDemoData(db, SEED_PASSWORD);
    await db.transaction(async (tx) => nextAssetTag(tx));
    const again = await resetDemoData(db, SEED_PASSWORD);
    expect(again).toEqual({ users: 4, sites: 1, rooms: 2, racks: 4 });
    expect(await db.transaction(async (tx) => nextAssetTag(tx))).toBe("DCM-0001");
  });

  it("NFR-08: tetap berhasil walau audit log mereferensikan akun demo", async () => {
    await resetDemoData(db, SEED_PASSWORD);
    const [andi] = await db.select().from(user).where(eq(user.email, "andi@kampus.ac.id"));
    await db.insert(auditLogs).values({
      actorId: andi.id,
      action: "create",
      entityType: "site",
      entityId: crypto.randomUUID(),
      entityLabel: "Site uji",
    });
    await expect(resetDemoData(db, SEED_PASSWORD)).resolves.toMatchObject({ users: 4 });
    expect(await db.select().from(auditLogs)).toHaveLength(0);
  });

  it("seed menolak password pendek", async () => {
    await expect(resetDemoData(db, "pendek")).rejects.toThrow(/minimal 8/);
  });
});
