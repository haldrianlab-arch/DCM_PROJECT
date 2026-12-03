import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { resetDemoData } from "../../db/seed/reset";
import { formatAssetTag } from "@/domain/identifiers";
import { getDb } from "@/server/db/client";
import {
  auditLogs,
  deviceFunctions,
  devices,
  manufacturers,
  models,
  racks,
  rooms,
  sites,
} from "@/server/db/schema";
import { getLocationTree, getRackDetail, getRoomOptions } from "@/server/queries/locations";
import { uniqueName } from "./db-helpers";
import { canRunAuthTests, SEED_PASSWORD, sessionHeaders } from "./helpers";

/**
 * Server action lokasi (US-LOC-01, US-RAK-01, US-RAK-03) dijalankan sungguhan terhadap
 * database: hak akses, aturan bisnis, dan satu baris audit per perubahan (tech.md §7).
 * `next/headers` diganti header sesi hasil login, `next/cache` tidak dipakai di luar Next.js.
 * Data uji dibuat lewat action (tersimpan); device uji disisipkan langsung karena form device
 * baru ada di PR 6. Database dikembalikan ke data demo di akhir.
 */
let currentHeaders = new Headers();
vi.mock("next/headers", () => ({ headers: async () => currentHeaders }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const actions = await import("@/server/actions/locations");
const {
  createRack,
  createRoom,
  createSite,
  deleteRack,
  deleteRoom,
  deleteSite,
  updateRack,
  updateRoom,
  updateSite,
} = actions;

const db = getDb();
const as = {} as Record<"admin" | "technician" | "viewer", Headers>;
let sequence = 0;

async function asAdmin<T>(fn: () => Promise<T>): Promise<T> {
  currentHeaders = as.admin;
  return fn();
}

async function newSite(name = uniqueName("site")) {
  const result = await asAdmin(() => createSite({ name }));
  if (!result.ok) throw new Error(result.message);
  return result.data.id;
}

async function newRoom(siteId: string, name = uniqueName("room")) {
  const result = await asAdmin(() => createRoom({ name, siteId }));
  if (!result.ok) throw new Error(result.message);
  return result.data.id;
}

async function newRack(roomId: string, overrides: { heightU?: number; name?: string } = {}) {
  const result = await asAdmin(() =>
    createRack({
      name: overrides.name ?? uniqueName("rk"),
      roomId,
      heightU: overrides.heightU ?? 42,
      powerCapacityW: null,
    }),
  );
  if (!result.ok) throw new Error(result.message);
  return result.data.id;
}

/** Device uji langsung ke database (form device di PR 6). */
async function insertDevice(values: {
  roomId: string;
  rackId?: string;
  positionU?: number;
  heightU?: number;
  face?: "front" | "rear";
}) {
  const [manufacturer] = await db
    .insert(manufacturers)
    .values({ name: uniqueName("mfr") })
    .returning();
  const [fn] = await db
    .insert(deviceFunctions)
    .values({ name: uniqueName("fn"), category: "it" })
    .returning();
  const [model] = await db
    .insert(models)
    .values({
      manufacturerId: manufacturer.id,
      name: "Model Uji",
      heightU: values.heightU ?? 1,
      fullDepth: true,
      maxPowerW: 300,
    })
    .returning();
  const placed = values.rackId !== undefined && values.positionU !== undefined;
  const [device] = await db
    .insert(devices)
    .values({
      assetTag: formatAssetTag(800000 + ++sequence),
      name: uniqueName("dev"),
      modelId: model.id,
      functionId: fn.id,
      status: "active",
      roomId: values.roomId,
      rackId: values.rackId ?? null,
      face: placed ? (values.face ?? "front") : null,
      positionU: placed ? values.positionU : null,
    })
    .returning();
  return device;
}

async function auditFor(entityId: string) {
  return db.select().from(auditLogs).where(eq(auditLogs.entityId, entityId));
}

describe.skipIf(!canRunAuthTests)("server action lokasi", () => {
  beforeAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
    as.admin = await sessionHeaders("andi@kampus.ac.id");
    as.technician = await sessionHeaders("rina@kampus.ac.id");
    as.viewer = await sessionHeaders("sari@kampus.ac.id");
  });

  afterAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
  });

  describe("US-RAK-02 data demo lokasi", () => {
    it("AC1: Gedung A berisi RK-A01 s.d. RK-A04 (42U), Gedung B kosong; RK-A01 4.300 / 5.000 W (device seed PR 6)", async () => {
      const tree = await getLocationTree(db);
      const kampus = tree.find((s) => s.name === "Kampus Utama");
      expect(kampus?.rooms.map((r) => r.name)).toEqual([
        "Ruang Server Gedung A",
        "Ruang Server Gedung B",
      ]);
      expect(kampus?.rooms[0].racks.map((r) => [r.name, r.heightU])).toEqual([
        ["RK-A01", 42],
        ["RK-A02", 42],
        ["RK-A03", 42],
        ["RK-A04", 42],
      ]);
      expect(kampus?.rooms[0].racks[0]).toMatchObject({
        powerCapacityW: 5000,
        usage: { usedU: 5.5, freeU: 36.5, percent: 13 },
        capacity: { percent: 86, over: false },
      });
      expect(kampus?.rooms[0].racks[1].capacity).toBeNull();
      expect(kampus?.rooms[1].racks).toEqual([]);

      expect(await getRoomOptions(db)).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ name: "Ruang Server Gedung B", siteName: "Kampus Utama" }),
        ]),
      );
    });
  });

  describe("US-AUTH-03 hak akses action lokasi", () => {
    const anyId = "6f1c2b8e-4a5d-4c3b-9e7f-1a2b3c4d5e6f";
    const calls = {
      createSite: () => createSite({ name: "Tes" }),
      updateSite: () => updateSite({ id: anyId, name: "Tes" }),
      deleteSite: () => deleteSite({ id: anyId }),
      createRoom: () => createRoom({ name: "Tes", siteId: anyId }),
      updateRoom: () => updateRoom({ id: anyId, name: "Tes", siteId: anyId }),
      deleteRoom: () => deleteRoom({ id: anyId }),
      createRack: () =>
        createRack({ name: "Tes", roomId: anyId, heightU: 42, powerCapacityW: null }),
      updateRack: () =>
        updateRack({ id: anyId, name: "Tes", roomId: anyId, heightU: 42, powerCapacityW: null }),
      deleteRack: () => deleteRack({ id: anyId }),
    };

    for (const role of ["technician", "viewer"] as const) {
      it(`AC1: semua action lokasi ditolak untuk ${role}, walau dikirim langsung ke server`, async () => {
        currentHeaders = as[role];
        for (const [name, call] of Object.entries(calls)) {
          expect(await call(), name).toMatchObject({ ok: false, code: "forbidden" });
        }
      });
    }

    it("AC1: tanpa sesi → ditolak (unauthenticated)", async () => {
      currentHeaders = new Headers();
      expect(await createSite({ name: "Tes" })).toMatchObject({
        ok: false,
        code: "unauthenticated",
      });
    });
  });

  describe("US-LOC-01 site dan room", () => {
    it("AC1: Admin membuat site lalu room di dalamnya; relasi benar dan audit tercatat", async () => {
      const siteName = uniqueName("Kampus");
      const siteId = await newSite(`  ${siteName}  `);
      const roomId = await newRoom(siteId, "Ruang Server Gedung A");

      const [site] = await db.select().from(sites).where(eq(sites.id, siteId));
      const [room] = await db.select().from(rooms).where(eq(rooms.id, roomId));
      expect(site.name).toBe(siteName);
      expect(room).toMatchObject({ siteId, name: "Ruang Server Gedung A" });

      const [siteAudit] = await auditFor(siteId);
      expect(siteAudit).toMatchObject({
        action: "create",
        entityType: "site",
        entityLabel: siteName,
        before: null,
        after: { name: siteName },
      });
      expect(await auditFor(roomId)).toHaveLength(1);
    });

    it("AC1: nama kosong ditolak dengan pesan di kolomnya", async () => {
      const result = await asAdmin(() => createSite({ name: "  " }));
      expect(result).toMatchObject({
        ok: false,
        code: "validation",
        fieldErrors: { name: "Isi nama site." },
      });
    });

    it("AC4: nama site yang sudah dipakai ditolak", async () => {
      const name = uniqueName("site");
      await newSite(name);
      const result = await asAdmin(() => createSite({ name }));
      expect(result).toMatchObject({
        ok: false,
        code: "conflict",
        fieldErrors: { name: "Nama site sudah dipakai. Pakai nama lain." },
      });
    });

    it("AC4: nama room ganda di site yang sama ditolak; di site lain boleh", async () => {
      const siteName = uniqueName("site");
      const siteA = await newSite(siteName);
      const siteB = await newSite();
      await newRoom(siteA, "Ruang Server");

      const same = await asAdmin(() => createRoom({ name: "Ruang Server", siteId: siteA }));
      expect(same).toMatchObject({
        ok: false,
        code: "conflict",
        message: `Nama room sudah dipakai di site ${siteName}. Pakai nama lain.`,
      });
      const other = await asAdmin(() => createRoom({ name: "Ruang Server", siteId: siteB }));
      expect(other.ok).toBe(true);
    });

    it("AC4: mengganti nama site menjadi nama site lain ditolak", async () => {
      const taken = uniqueName("site");
      await newSite(taken);
      const siteId = await newSite();
      const result = await asAdmin(() => updateSite({ id: siteId, name: taken }));
      expect(result).toMatchObject({ ok: false, code: "conflict" });
    });

    it("AC5: nama site dan room yang diubah tampil di pohon lokasi dan detail rack", async () => {
      const siteId = await newSite();
      const roomId = await newRoom(siteId);
      const rackId = await newRack(roomId);
      const newSiteName = uniqueName("Kampus Baru");
      expect((await asAdmin(() => updateSite({ id: siteId, name: newSiteName }))).ok).toBe(true);
      expect((await asAdmin(() => updateRoom({ id: roomId, name: "Ruang Baru", siteId }))).ok).toBe(
        true,
      );

      const tree = await getLocationTree(db);
      const site = tree.find((s) => s.id === siteId);
      expect(site?.name).toBe(newSiteName);
      expect(site?.rooms[0].name).toBe("Ruang Baru");
      const detail = await getRackDetail(db, rackId);
      expect(detail).toMatchObject({ site: { name: newSiteName }, room: { name: "Ruang Baru" } });

      const [siteAudit] = (await auditFor(siteId)).filter((row) => row.action === "update");
      expect(siteAudit).toMatchObject({ after: { name: newSiteName } });
    });

    it("AC6: room dipindah ke site lain, rack dan device ikut tanpa perubahan posisi", async () => {
      const siteA = await newSite();
      const siteB = await newSite();
      const roomId = await newRoom(siteA, "Ruang Pindah");
      const rackId = await newRack(roomId);
      const inRack = await insertDevice({ roomId, rackId, positionU: 10, face: "rear" });
      const onFloor = await insertDevice({ roomId });

      const result = await asAdmin(() =>
        updateRoom({ id: roomId, name: "Ruang Pindah", siteId: siteB }),
      );
      expect(result.ok).toBe(true);

      const tree = await getLocationTree(db);
      const moved = tree.find((s) => s.id === siteB)?.rooms.find((r) => r.id === roomId);
      expect(moved?.racks.map((r) => r.id)).toEqual([rackId]);
      expect(moved?.deviceCount).toBe(2);
      expect(tree.find((s) => s.id === siteA)?.rooms).toEqual([]);

      const [device] = await db.select().from(devices).where(eq(devices.id, inRack.id));
      expect(device).toMatchObject({ roomId, rackId, positionU: 10, face: "rear" });
      const [floor] = await db.select().from(devices).where(eq(devices.id, onFloor.id));
      expect(floor).toMatchObject({ roomId, rackId: null });
    });

    it("AC6: nama room harus unik di site tujuan", async () => {
      const siteA = await newSite();
      const siteB = await newSite();
      await newRoom(siteB, "Ruang Sama");
      const roomId = await newRoom(siteA, "Ruang Sama");
      const result = await asAdmin(() =>
        updateRoom({ id: roomId, name: "Ruang Sama", siteId: siteB }),
      );
      expect(result).toMatchObject({ ok: false, code: "conflict" });
    });

    it("AC2: hapus room berisi rack dan device ditolak dengan jumlah keduanya", async () => {
      const siteId = await newSite();
      const roomId = await newRoom(siteId);
      const rackId = await newRack(roomId);
      await insertDevice({ roomId, rackId, positionU: 1 });
      await insertDevice({ roomId });

      const result = await asAdmin(() => deleteRoom({ id: roomId }));
      expect(result).toEqual({
        ok: false,
        code: "in_use",
        message:
          "Room ini masih berisi 1 rack dan 2 device. Hapus atau pindahkan isinya terlebih dahulu.",
      });
      expect(await db.select().from(rooms).where(eq(rooms.id, roomId))).toHaveLength(1);
    });

    it("AC2: hapus room yang hanya berisi device tanpa rack juga ditolak", async () => {
      const siteId = await newSite();
      const roomId = await newRoom(siteId);
      await insertDevice({ roomId });
      const result = await asAdmin(() => deleteRoom({ id: roomId }));
      expect(result).toMatchObject({
        ok: false,
        code: "in_use",
        message: "Room ini masih berisi 1 device. Hapus atau pindahkan isinya terlebih dahulu.",
      });
    });

    it("AC2: room kosong terhapus dan penghapusannya tercatat di audit", async () => {
      const siteId = await newSite();
      const roomId = await newRoom(siteId, "Ruang Kosong");
      expect(await asAdmin(() => deleteRoom({ id: roomId }))).toEqual({
        ok: true,
        data: undefined,
      });
      expect(await db.select().from(rooms).where(eq(rooms.id, roomId))).toHaveLength(0);
      const [audit] = (await auditFor(roomId)).filter((row) => row.action === "delete");
      expect(audit).toMatchObject({
        entityType: "room",
        entityLabel: "Ruang Kosong",
        before: { name: "Ruang Kosong" },
        after: null,
      });
    });

    it("AC3: hapus site berisi room ditolak dengan jumlah room; site kosong terhapus", async () => {
      const siteId = await newSite();
      await newRoom(siteId);
      await newRoom(siteId);
      expect(await asAdmin(() => deleteSite({ id: siteId }))).toMatchObject({
        ok: false,
        code: "in_use",
        message: "Site ini masih berisi 2 room. Hapus atau pindahkan room-nya terlebih dahulu.",
      });

      const emptySite = await newSite();
      expect((await asAdmin(() => deleteSite({ id: emptySite }))).ok).toBe(true);
      expect(await db.select().from(sites).where(eq(sites.id, emptySite))).toHaveLength(0);
    });
  });

  describe("US-RAK-01 rack", () => {
    it("AC1: rack tersimpan dengan nama, room, dan tinggi 42U; audit tercatat", async () => {
      const roomId = await newRoom(await newSite());
      const rackId = await newRack(roomId, { name: "RK-B01" });
      const [rack] = await db.select().from(racks).where(eq(racks.id, rackId));
      expect(rack).toMatchObject({ roomId, name: "RK-B01", heightU: 42, powerCapacityW: null });
      expect(await auditFor(rackId)).toMatchObject([{ action: "create", entityType: "rack" }]);
    });

    it("AC1: tinggi di luar 1-60U ditolak", async () => {
      const roomId = await newRoom(await newSite());
      const result = await asAdmin(() =>
        createRack({ name: "RK-X", roomId, heightU: 61, powerCapacityW: null }),
      );
      expect(result).toMatchObject({
        ok: false,
        code: "validation",
        fieldErrors: { heightU: "Tinggi harus 1 sampai 60U." },
      });
    });

    it("AC2: nama rack ganda di room yang sama ditolak; di room lain boleh", async () => {
      const siteId = await newSite();
      const roomA = await newRoom(siteId, "Ruang A");
      const roomB = await newRoom(siteId, "Ruang B");
      await newRack(roomA, { name: "RK-A01" });
      const same = await asAdmin(() =>
        createRack({ name: "RK-A01", roomId: roomA, heightU: 42, powerCapacityW: null }),
      );
      expect(same).toMatchObject({
        ok: false,
        code: "conflict",
        fieldErrors: { name: "Nama rack sudah dipakai di room Ruang A. Pakai nama lain." },
      });
      const other = await asAdmin(() =>
        createRack({ name: "RK-A01", roomId: roomB, heightU: 42, powerCapacityW: null }),
      );
      expect(other.ok).toBe(true);
    });

    it("AC3: hapus rack berisi device ditolak; rack kosong terhapus", async () => {
      const roomId = await newRoom(await newSite());
      const rackId = await newRack(roomId);
      await insertDevice({ roomId, rackId, positionU: 5 });
      expect(await asAdmin(() => deleteRack({ id: rackId }))).toMatchObject({
        ok: false,
        code: "in_use",
        message: "Rack ini masih berisi 1 device. Pindahkan atau hapus device-nya terlebih dahulu.",
      });

      const emptyRack = await newRack(roomId);
      expect((await asAdmin(() => deleteRack({ id: emptyRack }))).ok).toBe(true);
      expect(await auditFor(emptyRack)).toMatchObject([{ action: "create" }, { action: "delete" }]);
    });

    it("AC4: tinggi kurang dari U tertinggi terpakai ditolak; tepat sama diterima", async () => {
      const roomId = await newRoom(await newSite());
      const rackId = await newRack(roomId, { name: "RK-T01" });
      await insertDevice({ roomId, rackId, positionU: 39, heightU: 2 });

      const tooShort = await asAdmin(() =>
        updateRack({ id: rackId, name: "RK-T01", roomId, heightU: 39, powerCapacityW: null }),
      );
      expect(tooShort).toMatchObject({
        ok: false,
        code: "validation",
        fieldErrors: { heightU: "Rack ini berisi device sampai U40. Tinggi minimal 40U." },
      });
      const exact = await asAdmin(() =>
        updateRack({ id: rackId, name: "RK-T01", roomId, heightU: 40, powerCapacityW: null }),
      );
      expect(exact.ok).toBe(true);
    });

    it("AC5: rack dipindah ke room lain, device ikut dengan U dan sisi yang sama, audit per device", async () => {
      const siteId = await newSite();
      const roomA = await newRoom(siteId, "Ruang Asal");
      const roomB = await newRoom(siteId, "Ruang Tujuan");
      const rackId = await newRack(roomA, { name: "RK-P01" });
      const first = await insertDevice({ roomId: roomA, rackId, positionU: 10, face: "front" });
      const second = await insertDevice({ roomId: roomA, rackId, positionU: 20, face: "rear" });

      const result = await asAdmin(() =>
        updateRack({
          id: rackId,
          name: "RK-P01",
          roomId: roomB,
          heightU: 42,
          powerCapacityW: null,
        }),
      );
      expect(result.ok).toBe(true);

      const moved = await db.select().from(devices).where(eq(devices.rackId, rackId));
      expect(moved.map((d) => [d.roomId, d.positionU, d.face]).sort()).toEqual(
        [
          [roomB, 10, "front"],
          [roomB, 20, "rear"],
        ].sort(),
      );
      for (const device of [first, second]) {
        const [audit] = await auditFor(device.id);
        expect(audit).toMatchObject({
          action: "update",
          entityType: "device",
          entityLabel: device.name,
          before: { roomId: roomA, positionU: device.positionU },
          after: { roomId: roomB, positionU: device.positionU },
        });
      }
      const rackAudits = await db
        .select()
        .from(auditLogs)
        .where(and(eq(auditLogs.entityId, rackId), eq(auditLogs.action, "update")));
      expect(rackAudits).toMatchObject([{ before: { roomId: roomA }, after: { roomId: roomB } }]);
    });

    it("AC5: nama rack harus unik di room tujuan", async () => {
      const siteId = await newSite();
      const roomA = await newRoom(siteId);
      const roomB = await newRoom(siteId);
      await newRack(roomB, { name: "RK-SAMA" });
      const rackId = await newRack(roomA, { name: "RK-SAMA" });
      const result = await asAdmin(() =>
        updateRack({
          id: rackId,
          name: "RK-SAMA",
          roomId: roomB,
          heightU: 42,
          powerCapacityW: null,
        }),
      );
      expect(result).toMatchObject({ ok: false, code: "conflict" });
    });

    it("AC1: rack yang sudah dihapus → tidak ditemukan", async () => {
      const roomId = await newRoom(await newSite());
      const rackId = await newRack(roomId);
      await asAdmin(() => deleteRack({ id: rackId }));
      expect(
        await asAdmin(() =>
          updateRack({ id: rackId, name: "RK", roomId, heightU: 42, powerCapacityW: null }),
        ),
      ).toMatchObject({ ok: false, code: "not_found" });
    });
  });

  describe("US-RAK-03 kapasitas daya rack", () => {
    it("AC1: kapasitas daya tersimpan dan tampil sebagai persentase; AC3: dapat dikosongkan", async () => {
      const roomId = await newRoom(await newSite());
      const created = await asAdmin(() =>
        createRack({ name: "RK-D01", roomId, heightU: 42, powerCapacityW: 5000 }),
      );
      if (!created.ok) throw new Error(created.message);
      const rackId = created.data.id;
      await insertDevice({ roomId, rackId, positionU: 1 });

      expect(await getRackDetail(db, rackId)).toMatchObject({
        powerCapacityW: 5000,
        power: { totalW: 300, withoutPowerData: 0 },
        capacity: { percent: 6, over: false },
      });

      await asAdmin(() =>
        updateRack({ id: rackId, name: "RK-D01", roomId, heightU: 42, powerCapacityW: null }),
      );
      expect(await getRackDetail(db, rackId)).toMatchObject({
        powerCapacityW: null,
        capacity: null,
      });
    });
  });
});
