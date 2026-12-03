import { asc, eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";

import { DEMO_MODELS } from "../../db/seed/catalog";
import { APP_TABLES, resetDemoData } from "../../db/seed/reset";
import { DEMO_USERS } from "../../db/seed/users";
import { nextAssetTag } from "@/server/counters";
import { getDb } from "@/server/db/client";
import {
  auditLogs,
  deviceFunctions,
  manufacturers,
  models,
  portTemplates,
  racks,
  rooms,
  sites,
  user,
} from "@/server/db/schema";
import { canRunAuthTests, SEED_PASSWORD } from "./helpers";

const EXPECTED_SUMMARY = {
  users: 4,
  sites: 1,
  rooms: 2,
  racks: 4,
  manufacturers: 6,
  deviceFunctions: 8,
  models: 11,
};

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
    expect(summary).toMatchObject({ users: 4, sites: 1, rooms: 2, racks: 4 });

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
    expect(again).toEqual(EXPECTED_SUMMARY);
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

  it("NFR-08: katalog sesuai PRD Lampiran A (6 manufacturer, 8 device function, 11 model)", async () => {
    expect(await resetDemoData(db, SEED_PASSWORD)).toEqual(EXPECTED_SUMMARY);

    const makers = await db.select({ name: manufacturers.name }).from(manufacturers);
    expect(makers.map((m) => m.name).sort()).toEqual([
      "APC",
      "Cisco",
      "Dell",
      "Fortinet",
      "Panduit",
      "Vertiv",
    ]);

    const fns = await db
      .select({ name: deviceFunctions.name, category: deviceFunctions.category })
      .from(deviceFunctions);
    expect(
      fns
        .filter((f) => f.category === "facility")
        .map((f) => f.name)
        .sort(),
    ).toEqual(["CRAC", "PDU", "UPS"]);
    expect(fns).toHaveLength(8);

    const rows = await db
      .select({
        maker: manufacturers.name,
        name: models.name,
        id: models.id,
        heightU: models.heightU,
      })
      .from(models)
      .innerJoin(manufacturers, eq(manufacturers.id, models.manufacturerId));
    expect(rows).toHaveLength(DEMO_MODELS.length);

    const templates = await db.select().from(portTemplates);
    const portsOf = (maker: string, name: string) => {
      const id = rows.find((r) => r.maker === maker && r.name === name)?.id;
      return templates.filter((t) => t.modelId === id).sort((a, b) => a.position - b.position);
    };
    // US-CAT-03: pola rentang dijabarkan dengan fungsi yang sama dengan editor port template.
    const tor = portsOf("Cisco", "Catalyst C9300-48T");
    expect(tor).toHaveLength(54);
    expect(tor.map((p) => p.name).slice(0, 2)).toEqual(["port1", "port2"]);
    expect(tor.filter((p) => p.isUplink).map((p) => p.name)).toEqual([
      "uplink1",
      "uplink2",
      "uplink3",
      "uplink4",
    ]);
    expect(portsOf("APC", "AP8941").map((p) => p.kind)).toEqual([
      "power_inlet",
      ...Array<string>(24).fill("power_outlet"),
    ]);
    expect(portsOf("Dell", "PowerEdge R650").map((p) => [p.name, p.isUplink])).toEqual([
      ["eth0", true],
      ["eth1", true],
      ["PSU1", false],
      ["PSU2", false],
    ]);
    expect(rows.find((r) => r.name === "AP8941")?.heightU).toBe(0);
  });

  it("seed menolak password pendek", async () => {
    await expect(resetDemoData(db, "pendek")).rejects.toThrow(/minimal 8/);
  });
});
