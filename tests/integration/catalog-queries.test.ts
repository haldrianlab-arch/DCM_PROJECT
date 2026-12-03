import { sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import { DEMO_MODELS, seedCatalog } from "../../db/seed/catalog";
import { PAGE_SIZE } from "@/lib/list-params";
import { manufacturers, models } from "@/server/db/schema";
import {
  getManufacturerOptions,
  getModelDetail,
  listDeviceFunctions,
  listManufacturers,
  listModels,
} from "@/server/queries/catalog";
import { canRunDbTests, createFixture, uniqueName, withRollback } from "./db-helpers";

/**
 * Query halaman katalog (HAL-20 s.d. HAL-24) dijalankan di dalam transaksi yang dibatalkan:
 * katalog demo diisi ulang di transaksi itu, sehingga hasilnya tidak bergantung pada isi
 * database dan tidak ada data yang tertinggal.
 */
describe.skipIf(!canRunDbTests)("query katalog", () => {
  /** Kosongkan katalog di dalam transaksi lalu isi katalog demo. */
  async function withDemoCatalog(fn: Parameters<typeof withRollback>[0]) {
    await withRollback(async (tx) => {
      // CASCADE ikut mengosongkan tabel yang menunjuk katalog (model, device, port, ...).
      await tx.execute(sql`TRUNCATE TABLE manufacturers, device_functions CASCADE`);
      await seedCatalog(tx);
      await fn(tx);
    });
  }

  it("HAL-20: manufacturer urut nama dengan jumlah model", async () => {
    await withDemoCatalog(async (tx) => {
      const page = await listManufacturers(tx, { q: "", page: 1 });
      expect(page.total).toBe(6);
      expect(page.rows.map((r) => [r.name, r.modelCount])).toEqual([
        ["APC", 2],
        ["Cisco", 2],
        ["Dell", 4],
        ["Fortinet", 1],
        ["Panduit", 1],
        ["Vertiv", 1],
      ]);
    });
  });

  it("HAL-20: cari tidak peka huruf besar-kecil; % dan _ dibaca sebagai huruf biasa", async () => {
    await withDemoCatalog(async (tx) => {
      expect((await listManufacturers(tx, { q: "del", page: 1 })).rows.map((r) => r.name)).toEqual([
        "Dell",
      ]);
      expect((await listManufacturers(tx, { q: "%", page: 1 })).total).toBe(0);
      expect((await listManufacturers(tx, { q: "_", page: 1 })).total).toBe(0);
    });
  });

  it("HAL-21: device function dengan kategori dan jumlah device", async () => {
    await withDemoCatalog(async (tx) => {
      const page = await listDeviceFunctions(tx, { q: "", page: 1 });
      expect(page.total).toBe(8);
      expect(page.rows.find((r) => r.name === "CRAC")).toMatchObject({
        category: "facility",
        deviceCount: 0,
      });
    });
  });

  it("HAL-22: model dengan manufacturer, jumlah port, dan jumlah device; filter manufacturer", async () => {
    await withDemoCatalog(async (tx) => {
      const all = await listModels(tx, { q: "", page: 1 });
      expect(all.total).toBe(DEMO_MODELS.length);
      expect(all.rows[0]).toMatchObject({ manufacturerName: "APC", name: "AP8941", portCount: 25 });
      expect(all.rows.find((r) => r.name === "Catalyst C9300-48T")).toMatchObject({
        heightU: 1,
        fullDepth: false,
        maxPowerW: 350,
        portCount: 54,
        deviceCount: 0,
      });

      const [cisco] = (await getManufacturerOptions(tx)).filter((m) => m.name === "Cisco");
      const filtered = await listModels(tx, { q: "", page: 1, manufacturerId: cisco.id });
      expect(filtered.rows.map((r) => r.name)).toEqual(["Catalyst C9300-48T", "Nexus 93180YC-FX"]);
    });
  });

  it("HAL-22: cari pada nama model, manufacturer, atau gabungannya", async () => {
    await withDemoCatalog(async (tx) => {
      const names = async (q: string) =>
        (await listModels(tx, { q, page: 1 })).rows.map((r) => r.name);
      expect(await names("r650")).toEqual(["PowerEdge R650"]);
      expect(await names("dell r650")).toEqual(["PowerEdge R650"]);
      expect(await names("fortinet")).toEqual(["FortiGate 600F"]);
    });
  });

  it("design.md §6.1: 25 baris per halaman; halaman di luar jumlah → halaman terakhir", async () => {
    await withRollback(async (tx) => {
      const [maker] = await tx
        .insert(manufacturers)
        .values({ name: uniqueName("mfr") })
        .returning();
      await tx.insert(models).values(
        Array.from({ length: PAGE_SIZE + 5 }, (_, i) => ({
          manufacturerId: maker.id,
          name: `Model ${String(i + 1).padStart(2, "0")}`,
          heightU: 1,
        })),
      );
      const first = await listModels(tx, { q: "", page: 1, manufacturerId: maker.id });
      expect(first.total).toBe(PAGE_SIZE + 5);
      expect(first.rows).toHaveLength(PAGE_SIZE);

      const beyond = await listModels(tx, { q: "", page: 9, manufacturerId: maker.id });
      expect(beyond.page).toBe(2);
      expect(beyond.rows.map((r) => r.name)).toEqual([
        "Model 26",
        "Model 27",
        "Model 28",
        "Model 29",
        "Model 30",
      ]);
    });
  });

  it("HAL-24: detail model berisi port template dan device yang memakainya", async () => {
    await withRollback(async (tx) => {
      const { model, manufacturer, device } = await createFixture(tx);
      const detail = await getModelDetail(tx, model.id);
      expect(detail).toMatchObject({
        label: `${manufacturer.name} Model Uji`,
        deviceCount: 1,
        devices: [{ id: device.device.id, name: device.device.name }],
      });
      expect(await getModelDetail(tx, "6f1c2b8e-4a5d-4c3b-9e7f-1a2b3c4d5e6f")).toBeNull();
    });
  });
});
