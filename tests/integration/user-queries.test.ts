import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";

import { resetDemoData } from "../../db/seed/reset";
import { getDb } from "@/server/db/client";
import { devices, user, workOrders } from "@/server/db/schema";
import { getUserForEdit, getUserOptions, listUsers } from "@/server/queries/users";
import { withRollback } from "./db-helpers";
import { canRunAuthTests, SEED_PASSWORD } from "./helpers";

/** Query HAL-25 dan HAL-26 (US-AUTH-02) terhadap 4 akun demo; data tambahan dibatalkan. */
const db = getDb();
const all = { q: "", page: 1 };

describe.skipIf(!canRunAuthTests)("query user", () => {
  beforeAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
  });

  it("HAL-25: semua user urut nama A-Z dengan peran, keahlian, dan status", async () => {
    const page = await listUsers(db, all);
    expect(page.total).toBe(4);
    expect(page.rows.map((row) => [row.name, row.role, row.skill, row.active])).toEqual([
      ["Andi", "admin", null, true],
      ["Joko", "technician", "facility", true],
      ["Rina", "technician", "it", true],
      ["Sari", "viewer", null, true],
    ]);
  });

  it("cari nama atau email, tidak peka huruf besar", async () => {
    expect((await listUsers(db, { ...all, q: "RIN" })).rows.map((r) => r.name)).toEqual(["Rina"]);
    expect((await listUsers(db, { ...all, q: "sari@kampus" })).rows.map((r) => r.name)).toEqual([
      "Sari",
    ]);
  });

  it("filter peran dan status (nonaktif = banned)", async () => {
    await withRollback(async (tx) => {
      await tx.update(user).set({ banned: true }).where(eq(user.email, "joko@kampus.ac.id"));
      const technicians = await listUsers(tx, { ...all, role: "technician" });
      expect(technicians.rows.map((r) => r.name)).toEqual(["Joko", "Rina"]);
      const inactive = await listUsers(tx, { ...all, status: "inactive" });
      expect(inactive.rows.map((r) => [r.name, r.active])).toEqual([["Joko", false]]);
      const active = await listUsers(tx, { ...all, status: "active" });
      expect(active.total).toBe(3);
    });
  });

  it("jumlah WO terbuka milik user (dampak MOD-06 nonaktifkan); WO selesai tidak dihitung", async () => {
    await withRollback(async (tx) => {
      const [rina] = await tx.select().from(user).where(eq(user.email, "rina@kampus.ac.id"));
      // Data demo PR 10: Rina punya 4 WO terbuka (WO-0010, WO-0013, WO-0014, WO-0015).
      expect((await getUserForEdit(tx, rina.id))?.openWorkOrders).toBe(4);
      const [device] = await tx.select().from(devices).where(eq(devices.name, "srv-db-01"));
      const wo = (number: string, status: "scheduled" | "in_progress" | "done") => ({
        number,
        type: "corrective" as const,
        title: "Tes",
        deviceId: device.id,
        due: "2026-12-16",
        status,
        technicianId: rina.id,
      });
      await tx
        .insert(workOrders)
        .values([
          wo("WO-TES-1", "scheduled"),
          wo("WO-TES-2", "in_progress"),
          wo("WO-TES-3", "done"),
        ]);
      expect((await getUserForEdit(tx, rina.id))?.openWorkOrders).toBe(6);
    });
  });

  it("HAL-26: satu user untuk form ubah; id tidak ada → null", async () => {
    const [sari] = await db.select().from(user).where(eq(user.email, "sari@kampus.ac.id"));
    expect(await getUserForEdit(db, sari.id)).toMatchObject({
      name: "Sari",
      email: "sari@kampus.ac.id",
      role: "viewer",
      active: true,
      openWorkOrders: 0,
    });
    expect(await getUserForEdit(db, "6f1c2b8e-4a5d-4c3b-9e7f-1a2b3c4d5e6f")).toBeNull();
  });

  it("pilihan pelaku HAL-27 memuat user nonaktif", async () => {
    await withRollback(async (tx) => {
      await tx.update(user).set({ banned: true }).where(eq(user.email, "joko@kampus.ac.id"));
      expect((await getUserOptions(tx)).map((u) => u.name)).toEqual([
        "Andi",
        "Joko",
        "Rina",
        "Sari",
      ]);
    });
  });
});
