import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import readExcelFile from "read-excel-file/node";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { resetDemoData } from "../../db/seed/reset";
import { addDays, todayWIB } from "@/domain/dates";
import { EXPORT_COLUMNS, EXPORT_INVALID_PERIOD_MESSAGE } from "@/domain/wo-export";
import { getDb } from "@/server/db/client";
import { devices, user, workOrders } from "@/server/db/schema";
import { listWorkOrders, woListFiltersOf } from "@/server/queries/work-orders";
import { canRunAuthTests, SEED_PASSWORD, sessionHeaders } from "./helpers";

/**
 * Ekspor Excel rekap WO (US-WO-08 AC1-AC5, rencana PR 15) lewat route sungguhan terhadap data
 * demo: berkas dibaca ulang dengan `read-excel-file` dan dibandingkan dengan daftar HAL-13
 * untuk filter yang sama, karena tanggal WO demo relatif terhadap hari seed.
 */
const { GET } = await import("@/app/api/work-orders/export/route");

type Who = "admin" | "viewer" | "anonymous";
const db = getDb();
const as = { anonymous: new Headers() } as Record<Who, Headers>;
const today = todayWIB();

async function exportAs(who: Who, query = "") {
  return GET(
    new NextRequest(`http://localhost/api/work-orders/export${query}`, { headers: as[who] }),
  );
}

async function sheetsOf(response: Response) {
  const sheets = await readExcelFile(Buffer.from(await response.arrayBuffer()));
  return Object.fromEntries(sheets.map((s) => [s.sheet, s.data]));
}

/** Nomor WO di daftar HAL-13 untuk parameter URL yang sama (semua halaman). */
async function listedNumbers(params: Record<string, string>) {
  const filters = woListFiltersOf(params, []);
  const numbers: string[] = [];
  for (let page = 1; ; page += 1) {
    const result = await listWorkOrders(db, { ...filters, page, today });
    numbers.push(...result.rows.map((row) => row.number));
    if (numbers.length >= result.total) return { numbers, total: result.total };
  }
}

describe.skipIf(!canRunAuthTests)("ekspor Excel rekap work order (US-WO-08)", () => {
  beforeAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
    as.admin = await sessionHeaders("andi@kampus.ac.id");
    as.viewer = await sessionHeaders("sari@kampus.ac.id");
  });

  afterAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
  });

  it("AC4: tanpa login ditolak 401", async () => {
    const response = await exportAs("anonymous");
    expect(response.status).toBe(401);
    expect(await response.text()).toBe("Masuk dulu untuk mengekspor work order.");
  });

  it("AC1, AC2, AC4: Viewer mengunduh semua WO demo dalam dua sheet, urutan sama dengan daftar", async () => {
    const response = await exportAs("viewer");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe(
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    expect(response.headers.get("content-disposition")).toBe(
      `attachment; filename="rekap-wo-semua-${today}.xlsx"`,
    );

    const sheets = await sheetsOf(response);
    expect(Object.keys(sheets)).toEqual(["Ringkasan", "Work order"]);
    const [header, ...rows] = sheets["Work order"];
    expect(header).toEqual(EXPORT_COLUMNS.map((c) => c.header));
    const { numbers, total } = await listedNumbers({});
    expect(rows.map((row) => row[0])).toEqual(numbers);

    const summary = new Map(sheets.Ringkasan.map((row) => [row[0], row[1]]));
    expect(summary.get("Jumlah work order")).toBe(total);
    expect(summary.get("Periode tenggat")).toBe("Semua tenggat");
    expect(String(summary.get("Diunduh"))).toContain("oleh Sari (Viewer)");
  });

  it("AC2: tenggat terbaca sebagai tanggal Excel dan kolom lain sesuai data", async () => {
    const [wo] = await db
      .select({ number: workOrders.number, due: workOrders.due })
      .from(workOrders)
      .where(eq(workOrders.number, "WO-0010"));
    const rows = (await sheetsOf(await exportAs("admin")))["Work order"];
    const row = rows.find((r) => r[0] === "WO-0010")!;
    const col = (header: string) => row[EXPORT_COLUMNS.findIndex((c) => c.header === header)];
    expect(col("Tenggat")).toEqual(new Date(`${wo.due}T00:00:00Z`));
    expect(col("Status")).toBe("Dikerjakan");
    expect(col("Terlambat")).toBe("Ya");
    expect(col("Device")).toBe("srv-db-01");
    expect(String(col("Lokasi"))).toMatch(/^Ruang Server Gedung A · RK-A0\d · U\d+(-U\d+)?$/);
  });

  it("AC1: periode dan filter lain sama dengan daftar; Ringkasan menulis filternya", async () => {
    const from = addDays(today, -60);
    const to = addDays(today, 3);
    const { numbers } = await listedNumbers({ from, to, type: "preventive" });
    expect(numbers.length).toBeGreaterThan(0);

    const response = await exportAs("viewer", `?from=${from}&to=${to}&type=preventive`);
    expect(response.headers.get("content-disposition")).toBe(
      `attachment; filename="rekap-wo-${from}-sd-${to}.xlsx"`,
    );
    const sheets = await sheetsOf(response);
    expect(sheets["Work order"].slice(1).map((row) => row[0])).toEqual(numbers);
    const summary = new Map(sheets.Ringkasan.map((row) => [row[0], row[1]]));
    expect(summary.get("Filter lain")).toBe("Jenis: Preventif");
    // Tabel Jenis tidak ditampilkan saat filter Jenis aktif (isinya sama dengan jumlah total).
    expect(summary.has("Jenis")).toBe(false);
    expect(summary.has("Korektif")).toBe(false);
    expect(summary.get("Jumlah work order")).toBe(numbers.length);
  });

  it("AC1: lebih dari 25 WO (satu halaman daftar) semuanya ikut terekspor", async () => {
    const [device] = await db
      .select({ id: devices.id })
      .from(devices)
      .where(eq(devices.name, "srv-lms-02"));
    const [andi] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, "andi@kampus.ac.id"));
    await db.insert(workOrders).values(
      Array.from({ length: 15 }, (_, i) => ({
        number: `WO-9${String(i).padStart(3, "0")}`,
        type: "corrective" as const,
        title: `WO uji ekspor ${i + 1}`,
        deviceId: device.id,
        problem: "Uji ekspor.",
        due: addDays(today, 10),
        createdBy: andi.id,
      })),
    );
    const { total } = await listedNumbers({});
    expect(total).toBeGreaterThan(25);
    const rows = (await sheetsOf(await exportAs("viewer")))["Work order"];
    expect(rows).toHaveLength(total + 1);
  });

  it("AC3: periode terbalik ditolak 400", async () => {
    const response = await exportAs("viewer", `?from=${today}&to=${addDays(today, -1)}`);
    expect(response.status).toBe(400);
    expect(await response.text()).toBe(EXPORT_INVALID_PERIOD_MESSAGE);
  });

  it("AC5: tidak ada WO yang cocok: Ringkasan bernilai 0 dan sheet Work order hanya judul kolom", async () => {
    const response = await exportAs("viewer", "?q=tidak-ada-wo-seperti-ini");
    expect(response.status).toBe(200);
    const sheets = await sheetsOf(response);
    expect(sheets["Work order"]).toHaveLength(1);
    const summary = new Map(sheets.Ringkasan.map((row) => [row[0], row[1]]));
    expect(summary.get("Jumlah work order")).toBe(0);
    expect(summary.get("Selesai tepat waktu")).toBe("-");
  });
});
