import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { resetDemoData } from "../../db/seed/reset";
import { getDb } from "@/server/db/client";
import { devices, workOrders } from "@/server/db/schema";
import { searchDevices } from "@/server/queries/search";
import { withRollback } from "./db-helpers";
import { canRunAuthTests, SEED_PASSWORD, sessionHeaders } from "./helpers";

/**
 * Pencarian device (US-SRCH-01 AC1; keputusan PR 8 P3) terhadap data demo (35 device): cocok
 * sebagian pada nama, asset tag, dan serial; lokasi singkat dan status efektif; urutan dan batas
 * hasil; action KOM-31 wajib login.
 */
let currentHeaders = new Headers();
vi.mock("next/headers", () => ({ headers: async () => currentHeaders }));

const { searchDevicesQuick } = await import("@/server/actions/search");

const db = getDb();
const names = async (q: string, limit = 50) =>
  (await searchDevices(db, q, limit)).rows.map((row) => row.name);

describe.skipIf(!canRunAuthTests)("pencarian device", () => {
  beforeAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
  });

  it("US-SRCH-01 AC1: sebagian nama, tidak peka huruf besar, beserta lokasinya", async () => {
    const { rows, total } = await searchDevices(db, "SRV-DB", 50);
    expect(total).toBe(2);
    expect(rows.map((row) => row.name)).toEqual(["srv-db-01", "srv-db-02"]);
    // Data demo PR 10: srv-db-01 punya WO Dikerjakan (WO-0010), jadi tampil Maintenance (T14).
    expect(rows[0]).toMatchObject({ location: "RK-A01 · U38", status: "maintenance" });
    expect(rows[1]).toMatchObject({ status: "active" });
    expect(rows[0].assetTag).toMatch(/^DCM-\d{4}$/);
  });

  it("US-SRCH-01 AC1: sebagian asset tag", async () => {
    const [device] = await db.select().from(devices).where(eq(devices.name, "srv-db-01"));
    const { rows } = await searchDevices(db, device.assetTag.toLowerCase(), 50);
    expect(rows.map((row) => row.name)).toEqual(["srv-db-01"]);
  });

  it("US-SRCH-01 AC1: sebagian serial number", async () => {
    const [device] = await db.select().from(devices).where(eq(devices.name, "srv-db-01"));
    const part = device.serial!.slice(-5);
    expect(await names(part)).toContain("srv-db-01");
  });

  it("beberapa kata: setiap kata harus cocok, urutan kata bebas", async () => {
    expect(await names("db srv")).toEqual(["srv-db-01", "srv-db-02"]);
    expect(await names("db lms")).toEqual([]);
  });

  it("device tanpa penempatan (Stok/Pensiun) tetap ditemukan dengan lokasi —", async () => {
    const [stock] = await db.select().from(devices).where(eq(devices.status, "stock")).limit(1);
    const { rows } = await searchDevices(db, stock.name, 50);
    expect(rows[0]).toMatchObject({ name: stock.name, location: "—", status: "stock" });
  });

  it("status Maintenance diturunkan dari WO Dikerjakan (T14)", async () => {
    await withRollback(async (tx) => {
      const [device] = await tx.select().from(devices).where(eq(devices.name, "srv-db-01"));
      await tx.insert(workOrders).values({
        number: "WO-TES-0001",
        type: "corrective",
        title: "Ganti disk",
        deviceId: device.id,
        due: "2026-12-16",
        status: "in_progress",
      });
      const { rows } = await searchDevices(tx, "srv-db-01", 50);
      expect(rows[0].status).toBe("maintenance");
    });
  });

  it("yang diawali kata kunci tampil lebih dulu, lalu nama A-Z", async () => {
    const order = await names("sw");
    expect(order).toEqual([
      "sw-spare-01",
      "sw-tor-01",
      "sw-tor-02",
      "sw-tor-03",
      "sw-tor-04",
      "core-sw-01",
    ]);
  });

  it("batas hasil memotong daftar, total tetap jumlah semua yang cocok", async () => {
    const page = await searchDevices(db, "srv", 8);
    expect(page.rows).toHaveLength(8);
    expect(page.total).toBeGreaterThan(8);
  });

  it("kata kunci kosong atau spasi saja → tanpa hasil; % dan _ dibaca huruf biasa", async () => {
    expect(await searchDevices(db, "   ", 50)).toEqual({ rows: [], total: 0 });
    expect(await names("%")).toEqual([]);
    expect(await names("_")).toEqual([]);
  });

  it("action KOM-31: semua peran boleh mencari, tanpa login ditolak", async () => {
    currentHeaders = new Headers();
    expect(await searchDevicesQuick("srv")).toMatchObject({ ok: false, code: "unauthenticated" });
    currentHeaders = await sessionHeaders("sari@kampus.ac.id");
    const result = await searchDevicesQuick("srv-db");
    expect(result.ok && result.data.rows.map((row) => row.name)).toEqual([
      "srv-db-01",
      "srv-db-02",
    ]);
  });
});
