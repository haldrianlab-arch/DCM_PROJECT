import { describe, expect, it } from "vitest";

import {
  attentionGroups,
  defaultRoomOf,
  initialRoom,
  isEmptyDatabase,
  miniRackBlocks,
  needsAttention,
  setupSteps,
  warrantyAttention,
  type SetupCounts,
} from "@/domain/dashboard";
import { addDays } from "@/domain/dates";
import type { WoStatus } from "@/domain/enums";

const today = "2027-01-10";

const wo = (number: string, dueInDays: number, status: WoStatus = "scheduled") => ({
  number,
  status,
  due: addDays(today, dueInDays),
});

describe("Perlu perhatian (US-DASH-01 AC1, BR-10)", () => {
  it("batas: kemarin (terlambat), hari ini, dan +7 ikut; +8 tidak", () => {
    expect(needsAttention(wo("WO-1", -1), today)).toBe(true);
    expect(needsAttention(wo("WO-2", 0), today)).toBe(true);
    expect(needsAttention(wo("WO-3", 7), today)).toBe(true);
    expect(needsAttention(wo("WO-4", 8), today)).toBe(false);
  });

  it("hanya WO terbuka: Selesai dan Dibatalkan tidak ikut walau tenggatnya lewat", () => {
    expect(needsAttention(wo("WO-1", -3, "in_progress"), today)).toBe(true);
    expect(needsAttention(wo("WO-2", -3, "done"), today)).toBe(false);
    expect(needsAttention(wo("WO-3", 2, "cancelled"), today)).toBe(false);
  });

  it("tenggat hari ini belum terlambat: masuk Tenggat 7 hari ke depan", () => {
    const groups = attentionGroups([wo("WO-1", 0), wo("WO-2", -1)], today);
    expect(groups.overdue.map((w) => w.number)).toEqual(["WO-2"]);
    expect(groups.upcoming.map((w) => w.number)).toEqual(["WO-1"]);
  });

  it("urut tenggat terdekat, lalu nomor WO; WO di luar syarat dibuang", () => {
    const groups = attentionGroups(
      [wo("WO-5", 3), wo("WO-9", -5), wo("WO-2", 3), wo("WO-7", 10), wo("WO-8", -1, "done")],
      today,
    );
    expect(groups.overdue.map((w) => w.number)).toEqual(["WO-9"]);
    expect(groups.upcoming.map((w) => w.number)).toEqual(["WO-2", "WO-5"]);
    expect(groups.total).toBe(3);
  });

  it("paling banyak 8 item secara keseluruhan; Terlambat terisi lebih dulu; total untuk Lihat semua", () => {
    const rows = [
      ...Array.from({ length: 5 }, (_, i) => wo(`WO-1${i}`, -1 - i)),
      ...Array.from({ length: 6 }, (_, i) => wo(`WO-2${i}`, i)),
    ];
    const groups = attentionGroups(rows, today);
    expect(groups.overdue).toHaveLength(5);
    expect(groups.upcoming.map((w) => w.number)).toEqual(["WO-20", "WO-21", "WO-22"]);
    expect(groups.total).toBe(11);
  });
});

describe("Garansi (US-DASH-01 AC1)", () => {
  const device = (name: string, endInDays: number | null) => ({
    name,
    warrantyEnd: endInDays === null ? null : addDays(today, endInDays),
  });

  it("habis dan habis dalam 30 hari ikut; hari ke-31 dan tanpa garansi tidak", () => {
    const result = warrantyAttention(
      [device("a", -7), device("b", 30), device("c", 31), device("d", null), device("e", 0)],
      today,
    );
    expect(result.items.map((d) => d.name)).toEqual(["a", "e", "b"]);
    expect(result.total).toBe(3);
  });

  it("yang paling lama habis di atas, lalu yang paling dekat habis; tanggal sama urut nama", () => {
    const result = warrantyAttention(
      [device("srv-2", 20), device("srv-10", 20), device("old", -100), device("new", -1)],
      today,
    );
    expect(result.items.map((d) => d.name)).toEqual(["old", "new", "srv-2", "srv-10"]);
  });

  it("paling banyak 8 item, total tetap semua", () => {
    const rows = Array.from({ length: 10 }, (_, i) => device(`d${i}`, i));
    const result = warrantyAttention(rows, today);
    expect(result.items).toHaveLength(8);
    expect(result.total).toBe(10);
  });
});

describe("room bawaan peta room (KOM-34, US-DASH-01 AC3)", () => {
  const sites = [
    {
      id: "s1",
      rooms: [
        { id: "a", rackCount: 4 },
        { id: "b", rackCount: 0 },
      ],
    },
    {
      id: "s2",
      rooms: [
        { id: "c", rackCount: 6 },
        { id: "d", rackCount: 6 },
      ],
    },
  ];

  it("pilihan terakhir yang masih ada dipakai, beserta site-nya", () => {
    expect(initialRoom(sites, "b")).toEqual({ siteId: "s1", roomId: "b" });
  });

  it("tanpa pilihan, atau room pilihan sudah dihapus: room dengan rack terbanyak; seri: yang lebih dulu", () => {
    expect(initialRoom(sites, undefined)).toEqual({ siteId: "s2", roomId: "c" });
    expect(initialRoom(sites, "terhapus")).toEqual({ siteId: "s2", roomId: "c" });
  });

  it("site tanpa room: site pertama tanpa room; tanpa site: null", () => {
    expect(initialRoom([{ id: "s1", rooms: [] }], null)).toEqual({ siteId: "s1", roomId: null });
    expect(initialRoom([], "a")).toBeNull();
  });

  it("ganti site memilih room dengan rack terbanyak di site itu", () => {
    expect(defaultRoomOf(sites[0].rooms)).toBe("a");
    expect(defaultRoomOf(sites[1].rooms)).toBe("c");
    expect(defaultRoomOf([])).toBeNull();
  });
});

describe("elevation mini (KOM-34, BR-03)", () => {
  const base = { heightU: 1, fullDepth: false, face: "front" as const };

  it("half-depth mengisi satu paruh: depan kiri, belakang kanan; full-depth keduanya", () => {
    const blocks = miniRackBlocks(42, [
      { ...base, id: "front", positionU: 40 },
      { ...base, id: "rear", positionU: 40, face: "rear" },
      { id: "full", positionU: 10, heightU: 2, fullDepth: true, face: "rear" },
    ]);
    expect(blocks).toEqual([
      { deviceId: "front", side: "front", top: 40, bottom: 40 },
      { deviceId: "rear", side: "rear", top: 40, bottom: 40 },
      { deviceId: "full", side: "both", top: 11, bottom: 10 },
    ]);
  });

  it("device 0U dan device tanpa posisi tidak digambar; rack kosong tanpa blok", () => {
    expect(
      miniRackBlocks(42, [
        { ...base, id: "pdu", positionU: null, heightU: 0, face: null },
        { ...base, id: "tanpa-posisi", positionU: null },
      ]),
    ).toEqual([]);
    expect(miniRackBlocks(42, [])).toEqual([]);
  });

  it("blok dibatasi tinggi rack dan diurutkan dari U tertinggi", () => {
    const blocks = miniRackBlocks(12, [
      { ...base, id: "bawah", positionU: 1 },
      { ...base, id: "atas", positionU: 11, heightU: 4 },
    ]);
    expect(blocks.map((b) => [b.deviceId, b.top, b.bottom])).toEqual([
      ["atas", 12, 11],
      ["bawah", 1, 1],
    ]);
  });
});

describe("langkah awal saat database kosong (design.md §6.4)", () => {
  const empty: SetupCounts = {
    sites: 0,
    rooms: 0,
    racks: 0,
    manufacturers: 0,
    deviceFunctions: 0,
    models: 0,
    devices: 0,
  };

  it("dashboard diganti langkah awal selama belum ada device", () => {
    expect(isEmptyDatabase(empty)).toBe(true);
    expect(isEmptyDatabase({ ...empty, devices: 1 })).toBe(false);
  });

  it("database kosong: tidak ada yang selesai, langkah aktif Tambah site", () => {
    expect(setupSteps(empty)).toEqual([
      { step: "site", done: false, active: true },
      { step: "room", done: false, active: false },
      { step: "rack", done: false, active: false },
      { step: "catalog", done: false, active: false },
      { step: "device", done: false, active: false },
    ]);
  });

  it("katalog selesai hanya bila manufacturer, device function, dan model masing-masing ada", () => {
    const partial = {
      ...empty,
      sites: 1,
      rooms: 2,
      racks: 4,
      manufacturers: 3,
      deviceFunctions: 1,
    };
    const steps = setupSteps(partial);
    expect(steps.filter((s) => s.done).map((s) => s.step)).toEqual(["site", "room", "rack"]);
    expect(steps.find((s) => s.active)?.step).toBe("catalog");
    expect(setupSteps({ ...partial, models: 1 }).find((s) => s.active)?.step).toBe("device");
  });
});
