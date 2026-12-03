import { asc, eq } from "drizzle-orm";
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
  ports,
  portTemplates,
  racks,
  rooms,
} from "@/server/db/schema";
import { getModelDetail } from "@/server/queries/catalog";
import { getRackDetail } from "@/server/queries/locations";
import { uniqueName } from "./db-helpers";
import { canRunAuthTests, SEED_PASSWORD, sessionHeaders } from "./helpers";

/**
 * Server action katalog (US-CAT-01, US-CAT-02, US-CAT-03) dijalankan sungguhan terhadap
 * database: hak akses, aturan bisnis, dan satu baris audit per perubahan (tech.md §7).
 * `next/headers` diganti header sesi hasil login, `next/cache` tidak dipakai di luar Next.js.
 * Device uji disisipkan langsung karena form device baru ada di PR 6. Database dikembalikan
 * ke data demo di akhir.
 */
let currentHeaders = new Headers();
vi.mock("next/headers", () => ({ headers: async () => currentHeaders }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const {
  createDeviceFunction,
  createManufacturer,
  createModel,
  deleteDeviceFunction,
  deleteManufacturer,
  deleteModel,
  updateDeviceFunction,
  updateManufacturer,
  updateModel,
} = await import("@/server/actions/catalog");

const db = getDb();
const as = {} as Record<"admin" | "technician" | "viewer", Headers>;
let sequence = 0;

async function asAdmin<T>(fn: () => Promise<T>): Promise<T> {
  currentHeaders = as.admin;
  return fn();
}

function unwrap<T>(result: { ok: true; data: T } | { ok: false; message: string }): T {
  if (!result.ok) throw new Error(result.message);
  return result.data;
}

const port = (
  name: string,
  kind: "data" | "power_inlet" | "power_outlet" = "data",
  extra: { connector?: string | null; isUplink?: boolean } = {},
) => ({ name, kind, connector: extra.connector ?? null, isUplink: extra.isUplink ?? false });

async function newManufacturer() {
  return unwrap(await asAdmin(() => createManufacturer({ name: uniqueName("mfr") }))).id;
}

async function newFunction() {
  return unwrap(
    await asAdmin(() => createDeviceFunction({ name: uniqueName("fn"), category: "it" })),
  ).id;
}

function modelInput(manufacturerId: string, overrides: Record<string, unknown> = {}) {
  return {
    manufacturerId,
    name: uniqueName("model"),
    heightU: 2,
    fullDepth: true,
    maxPowerW: 800,
    portTemplates: [
      port("eth[0-1]", "data", { connector: "RJ45", isUplink: true }),
      port("PSU[1-2]", "power_inlet", { connector: "C14" }),
    ],
    ...overrides,
  };
}

async function newModel(manufacturerId: string, overrides: Record<string, unknown> = {}) {
  return unwrap(await asAdmin(() => createModel(modelInput(manufacturerId, overrides)))).id;
}

/** Device uji di room demo, dengan port salinan port template (yang dilakukan PR 6). */
async function insertDevice(modelId: string, functionId: string) {
  const [room] = await db.select().from(rooms).where(eq(rooms.name, "Ruang Server Gedung A"));
  const [device] = await db
    .insert(devices)
    .values({
      assetTag: formatAssetTag(700000 + ++sequence),
      name: uniqueName("dev"),
      modelId,
      functionId,
      status: "active",
      roomId: room.id,
    })
    .returning();
  const templates = await db
    .select()
    .from(portTemplates)
    .where(eq(portTemplates.modelId, modelId))
    .orderBy(asc(portTemplates.position));
  if (templates.length > 0) {
    await db.insert(ports).values(
      templates.map((t) => ({
        deviceId: device.id,
        name: t.name,
        kind: t.kind,
        connector: t.connector,
        isUplink: t.isUplink,
        position: t.position,
      })),
    );
  }
  return device;
}

async function auditFor(entityId: string) {
  return db.select().from(auditLogs).where(eq(auditLogs.entityId, entityId));
}

async function templatesOf(modelId: string) {
  return db
    .select({
      name: portTemplates.name,
      kind: portTemplates.kind,
      isUplink: portTemplates.isUplink,
    })
    .from(portTemplates)
    .where(eq(portTemplates.modelId, modelId))
    .orderBy(asc(portTemplates.position));
}

describe.skipIf(!canRunAuthTests)("server action katalog", () => {
  beforeAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
    as.admin = await sessionHeaders("andi@kampus.ac.id");
    as.technician = await sessionHeaders("rina@kampus.ac.id");
    as.viewer = await sessionHeaders("sari@kampus.ac.id");
  });

  afterAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
  });

  describe("US-AUTH-03 hak akses action katalog", () => {
    const anyId = "6f1c2b8e-4a5d-4c3b-9e7f-1a2b3c4d5e6f";
    const model = modelInput(anyId, { name: "Tes" });
    const calls = {
      createManufacturer: () => createManufacturer({ name: "Tes" }),
      updateManufacturer: () => updateManufacturer({ id: anyId, name: "Tes" }),
      deleteManufacturer: () => deleteManufacturer({ id: anyId }),
      createDeviceFunction: () => createDeviceFunction({ name: "Tes", category: "it" }),
      updateDeviceFunction: () =>
        updateDeviceFunction({ id: anyId, name: "Tes", category: "facility" }),
      deleteDeviceFunction: () => deleteDeviceFunction({ id: anyId }),
      createModel: () => createModel(model),
      updateModel: () => updateModel({ ...model, id: anyId }),
      deleteModel: () => deleteModel({ id: anyId }),
    };

    for (const role of ["technician", "viewer"] as const) {
      it(`AC1: semua action katalog ditolak untuk ${role}, walau dikirim langsung ke server`, async () => {
        currentHeaders = as[role];
        for (const [name, call] of Object.entries(calls)) {
          expect(await call(), name).toMatchObject({ ok: false, code: "forbidden" });
        }
      });
    }

    it("AC1: tanpa sesi → ditolak (unauthenticated)", async () => {
      currentHeaders = new Headers();
      expect(await createModel(model)).toMatchObject({ ok: false, code: "unauthenticated" });
    });
  });

  describe("US-CAT-01 manufacturer dan device function", () => {
    it("manufacturer: tambah, ubah, hapus; setiap perubahan satu baris audit (US-AUD-01 AC1)", async () => {
      const name = uniqueName("mfr");
      const id = unwrap(await asAdmin(() => createManufacturer({ name: `  ${name}  ` }))).id;
      const [saved] = await db.select().from(manufacturers).where(eq(manufacturers.id, id));
      expect(saved.name).toBe(name);

      expect(await asAdmin(() => updateManufacturer({ id, name: `${name}-baru` }))).toEqual({
        ok: true,
        data: undefined,
      });
      expect(await asAdmin(() => deleteManufacturer({ id }))).toMatchObject({ ok: true });
      expect(await db.select().from(manufacturers).where(eq(manufacturers.id, id))).toEqual([]);

      const audit = await auditFor(id);
      expect(audit.map((a) => [a.action, a.entityType]).sort()).toEqual([
        ["create", "manufacturer"],
        ["delete", "manufacturer"],
        ["update", "manufacturer"],
      ]);
      const update = audit.find((a) => a.action === "update");
      expect(update?.before).toMatchObject({ name });
      expect(update?.after).toMatchObject({ name: `${name}-baru` });
    });

    it("nama manufacturer ganda ditolak di kolom nama", async () => {
      expect(await asAdmin(() => createManufacturer({ name: "Dell" }))).toEqual({
        ok: false,
        code: "conflict",
        message: "Nama manufacturer sudah dipakai. Pakai nama lain.",
        fieldErrors: { name: "Nama manufacturer sudah dipakai. Pakai nama lain." },
      });
    });

    it("AC1: device function tanpa kategori ditolak; dengan kategori tersimpan", async () => {
      expect(await asAdmin(() => createDeviceFunction({ name: "Genset" }))).toMatchObject({
        ok: false,
        code: "validation",
        fieldErrors: { category: "Pilih kategori." },
      });
      const name = uniqueName("fn");
      const id = unwrap(
        await asAdmin(() => createDeviceFunction({ name, category: "facility" })),
      ).id;
      const [saved] = await db.select().from(deviceFunctions).where(eq(deviceFunctions.id, id));
      expect(saved).toMatchObject({ name, category: "facility" });
      expect(await auditFor(id)).toHaveLength(1);
    });

    it("nama device function ganda ditolak", async () => {
      expect(
        await asAdmin(() => createDeviceFunction({ name: "Server", category: "it" })),
      ).toMatchObject({
        ok: false,
        code: "conflict",
        fieldErrors: { name: "Nama device function sudah dipakai. Pakai nama lain." },
      });
    });

    it("AC2: manufacturer yang masih dipakai model ditolak dengan jumlah model", async () => {
      const [dell] = await db.select().from(manufacturers).where(eq(manufacturers.name, "Dell"));
      expect(await asAdmin(() => deleteManufacturer({ id: dell.id }))).toEqual({
        ok: false,
        code: "in_use",
        message: "Manufacturer ini masih dipakai 4 model. Hapus model-nya terlebih dahulu.",
      });
      expect(await auditFor(dell.id)).toEqual([]);
    });

    it("AC2: device function yang masih dipakai device ditolak dengan jumlah device", async () => {
      const fn = await newFunction();
      const model = await newModel(await newManufacturer());
      await insertDevice(model, fn);
      await insertDevice(model, fn);
      expect(await asAdmin(() => deleteDeviceFunction({ id: fn }))).toEqual({
        ok: false,
        code: "in_use",
        message:
          "Device function ini masih dipakai 2 device. Ganti device function device tersebut terlebih dahulu.",
      });
    });

    it("AC3: nama device function yang diubah tampil di semua device-nya", async () => {
      const fn = await newFunction();
      const model = await newModel(await newManufacturer(), { heightU: 1 });
      const device = await insertDevice(model, fn);
      const newName = uniqueName("fn-baru");
      unwrap(await asAdmin(() => updateDeviceFunction({ id: fn, name: newName, category: "it" })));

      const [row] = await db
        .select({ name: deviceFunctions.name })
        .from(devices)
        .innerJoin(deviceFunctions, eq(deviceFunctions.id, devices.functionId))
        .where(eq(devices.id, device.id));
      expect(row.name).toBe(newName);
    });

    it("kategori device function yang dipakai device boleh diubah (keputusan PR 5)", async () => {
      const fn = await newFunction();
      await insertDevice(await newModel(await newManufacturer()), fn);
      const name = uniqueName("fn");
      expect(
        await asAdmin(() => updateDeviceFunction({ id: fn, name, category: "facility" })),
      ).toMatchObject({ ok: true });
      const [saved] = await db.select().from(deviceFunctions).where(eq(deviceFunctions.id, fn));
      expect(saved.category).toBe("facility");
    });
  });

  describe("US-CAT-02 model dan port template", () => {
    it("AC1, AC2: model tersimpan beserta port template sesuai urutan; audit mencatat port template", async () => {
      const maker = await newManufacturer();
      const id = await newModel(maker);
      const detail = await getModelDetail(db, id);
      expect(detail).toMatchObject({ heightU: 2, fullDepth: true, maxPowerW: 800, deviceCount: 0 });
      expect(detail?.portTemplates).toEqual([
        { name: "eth0", kind: "data", connector: "RJ45", isUplink: true },
        { name: "eth1", kind: "data", connector: "RJ45", isUplink: true },
        { name: "PSU1", kind: "power_inlet", connector: "C14", isUplink: false },
        { name: "PSU2", kind: "power_inlet", connector: "C14", isUplink: false },
      ]);

      const [audit] = await auditFor(id);
      expect(audit).toMatchObject({ action: "create", entityType: "model" });
      expect(audit.entityLabel).toBe(detail?.label);
      expect((audit.after as { portTemplates: unknown[] }).portTemplates).toHaveLength(4);
    });

    it("AC1: model 0U disimpan bukan full-depth", async () => {
      const id = await newModel(await newManufacturer(), { heightU: 0, fullDepth: true });
      const [saved] = await db.select().from(models).where(eq(models.id, id));
      expect(saved).toMatchObject({ heightU: 0, fullDepth: false });
    });

    it("nama model unik per manufacturer; manufacturer lain boleh memakai nama yang sama", async () => {
      const [dell] = await db.select().from(manufacturers).where(eq(manufacturers.name, "Dell"));
      expect(
        await asAdmin(() => createModel(modelInput(dell.id, { name: "PowerEdge R650" }))),
      ).toMatchObject({
        ok: false,
        code: "conflict",
        fieldErrors: { name: "Nama model sudah dipakai untuk manufacturer Dell. Pakai nama lain." },
      });
      const other = await newManufacturer();
      expect(
        await asAdmin(() => createModel(modelInput(other, { name: "PowerEdge R650" }))),
      ).toMatchObject({ ok: true });
    });

    it("AC3: nama port template ganda di model yang sama ditolak di barisnya", async () => {
      const result = await asAdmin(() =>
        createModel(
          modelInput(SAMPLE_UUID, { portTemplates: [port("eth0"), port("eth1"), port("eth0")] }),
        ),
      );
      expect(result).toMatchObject({
        ok: false,
        code: "validation",
        fieldErrors: { "portTemplates.2.name": "Nama sudah dipakai di model ini." },
      });
    });

    it("AC4: port template diubah → device yang sudah ada tidak berubah", async () => {
      const maker = await newManufacturer();
      const model = await newModel(maker);
      const device = await insertDevice(model, await newFunction());

      const input = modelInput(maker, {
        id: model,
        name: (await getModelDetail(db, model))?.name,
        portTemplates: [
          port("nic[1-4]", "data", { connector: "SFP+" }),
          port("PSU1", "power_inlet"),
        ],
      });
      unwrap(await asAdmin(() => updateModel(input)));

      expect((await templatesOf(model)).map((t) => t.name)).toEqual([
        "nic1",
        "nic2",
        "nic3",
        "nic4",
        "PSU1",
      ]);
      const devicePorts = await db
        .select({ name: ports.name })
        .from(ports)
        .where(eq(ports.deviceId, device.id))
        .orderBy(asc(ports.position));
      expect(devicePorts.map((p) => p.name)).toEqual(["eth0", "eth1", "PSU1", "PSU2"]);

      const update = (await auditFor(model)).find((a) => a.action === "update");
      expect((update?.before as { portTemplates: unknown[] }).portTemplates).toHaveLength(4);
      expect((update?.after as { portTemplates: unknown[] }).portTemplates).toHaveLength(5);
    });

    it("AC5: model yang masih dipakai device ditolak dengan jumlah device", async () => {
      const model = await newModel(await newManufacturer());
      const fn = await newFunction();
      for (let i = 0; i < 3; i++) await insertDevice(model, fn);
      expect(await asAdmin(() => deleteModel({ id: model }))).toEqual({
        ok: false,
        code: "in_use",
        message: "Model ini masih dipakai 3 device. Hapus device-nya terlebih dahulu.",
      });
    });

    it("AC5: model tanpa device dihapus beserta port template-nya; audit menyimpan port template", async () => {
      const model = await newModel(await newManufacturer());
      expect(await asAdmin(() => deleteModel({ id: model }))).toMatchObject({ ok: true });
      expect(await templatesOf(model)).toEqual([]);
      const removed = (await auditFor(model)).find((a) => a.action === "delete");
      expect((removed?.before as { portTemplates: unknown[] }).portTemplates).toHaveLength(4);
    });

    it("AC6: tinggi dan full-depth model yang dipakai device tidak dapat diubah", async () => {
      const maker = await newManufacturer();
      const model = await newModel(maker);
      await insertDevice(model, await newFunction());
      const name = (await getModelDetail(db, model))?.name;
      const message = "Tinggi dan full-depth tidak dapat diubah karena model ini dipakai 1 device.";

      for (const change of [{ heightU: 1 }, { fullDepth: false }]) {
        expect(
          await asAdmin(() => updateModel(modelInput(maker, { id: model, name, ...change }))),
        ).toEqual({ ok: false, code: "validation", message, fieldErrors: { heightU: message } });
      }
      const [saved] = await db.select().from(models).where(eq(models.id, model));
      expect(saved).toMatchObject({ heightU: 2, fullDepth: true });
    });

    it("AC6: nama, daya maksimum, dan manufacturer model yang dipakai tetap bisa diubah", async () => {
      const maker = await newManufacturer();
      const model = await newModel(maker);
      await insertDevice(model, await newFunction());
      const otherMaker = await newManufacturer();
      const name = uniqueName("model-baru");
      unwrap(
        await asAdmin(() =>
          updateModel(modelInput(otherMaker, { id: model, name, maxPowerW: 950 })),
        ),
      );
      const [saved] = await db.select().from(models).where(eq(models.id, model));
      expect(saved).toMatchObject({ name, maxPowerW: 950, manufacturerId: otherMaker, heightU: 2 });
    });

    it("model tanpa device bebas diubah tinggi dan full-depth-nya", async () => {
      const maker = await newManufacturer();
      const model = await newModel(maker);
      const name = (await getModelDetail(db, model))?.name;
      unwrap(
        await asAdmin(() =>
          updateModel(modelInput(maker, { id: model, name, heightU: 1, fullDepth: false })),
        ),
      );
      const [saved] = await db.select().from(models).where(eq(models.id, model));
      expect(saved).toMatchObject({ heightU: 1, fullDepth: false });
    });

    it("nama model yang diubah langsung tampil di detail rack (nama model device)", async () => {
      const [rack] = await db.select().from(racks).where(eq(racks.name, "RK-A02"));
      const maker = await newManufacturer();
      const model = await newModel(maker, { heightU: 1 });
      const [room] = await db.select().from(rooms).where(eq(rooms.id, rack.roomId));
      await db.insert(devices).values({
        assetTag: formatAssetTag(700000 + ++sequence),
        name: uniqueName("dev"),
        modelId: model,
        functionId: await newFunction(),
        status: "active",
        roomId: room.id,
        rackId: rack.id,
        face: "front",
        positionU: 10,
      });
      const name = uniqueName("model-baru");
      unwrap(await asAdmin(() => updateModel(modelInput(maker, { id: model, name, heightU: 1 }))));
      const detail = await getRackDetail(db, rack.id);
      expect(detail?.devices.some((d) => d.modelName.endsWith(name))).toBe(true);
    });
  });

  describe("US-CAT-03 pola rentang lewat server action", () => {
    it("AC1: port[1-48] tersimpan sebagai 48 port template port1 sampai port48", async () => {
      const model = await newModel(await newManufacturer(), {
        portTemplates: [port("port[1-48]", "data", { connector: "RJ45" })],
      });
      const templates = await templatesOf(model);
      expect(templates).toHaveLength(48);
      expect(templates[0].name).toBe("port1");
      expect(templates[47].name).toBe("port48");
    });

    it("AC1: pola tidak valid ditolak di barisnya tanpa menyimpan apa pun", async () => {
      const maker = await newManufacturer();
      const name = uniqueName("model");
      const result = await asAdmin(() =>
        createModel(modelInput(maker, { name, portTemplates: [port("port[9-1]")] })),
      );
      expect(result).toMatchObject({
        ok: false,
        code: "validation",
        fieldErrors: { "portTemplates.0.name": "Pola tidak valid. Contoh: port[1-48]." },
      });
      expect(await db.select().from(models).where(eq(models.name, name))).toEqual([]);
    });
  });
});

const SAMPLE_UUID = "6f1c2b8e-4a5d-4c3b-9e7f-1a2b3c4d5e6f";
