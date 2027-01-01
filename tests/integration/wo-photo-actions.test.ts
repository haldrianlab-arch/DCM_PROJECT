import { existsSync, readFileSync } from "node:fs";

import { asc, eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { resetDemoData } from "../../db/seed/reset";
import { addDays, todayWIB } from "@/domain/dates";
import { WO_NOT_YOURS_MESSAGE } from "@/domain/work-order-messages";
import {
  PHOTO_BEFORE_START_MESSAGE,
  PHOTO_LIMIT_MESSAGE,
  PHOTO_NOT_FOUND_MESSAGE,
  PHOTO_SIZE_MESSAGE,
  PHOTO_TYPE_MESSAGE,
  WO_PHOTO_MAX_BYTES,
} from "@/domain/wo-photos";
import { getDb } from "@/server/db/client";
import { auditLogs, devices, user, workOrderPhotos } from "@/server/db/schema";
import { localPhotoPath, photoStorage } from "@/server/photo-storage";
import { getWorkOrderDetail } from "@/server/queries/work-orders";
import { uniqueName } from "./db-helpers";
import { canRunAuthTests, SEED_PASSWORD, sessionHeaders } from "./helpers";

/**
 * Foto bukti WO (US-PHOTO-01 AC1-AC5, rencana PR 14) dijalankan sungguhan terhadap database:
 * hak akses Teknisi/Admin/Viewer, status WO, jumlah, jenis dari isi berkas, ukuran, audit, dan
 * route `/api/wo-photos/[id]`. Tanpa `BLOB_STORE_ID` foto disimpan di folder lokal, jadi tes
 * tidak butuh akses Vercel Blob. WO uji dibuat sendiri; database dikembalikan ke data demo.
 */
let currentHeaders = new Headers();
vi.mock("next/headers", () => ({ headers: async () => currentHeaders }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const { completeWo, createCorrectiveWo, deleteWoPhoto, startWo, uploadWoPhoto } =
  await import("@/server/actions/work-orders");
const { GET } = await import("@/app/api/wo-photos/[id]/route");

type Who = "admin" | "rina" | "joko" | "viewer" | "anonymous";
const db = getDb();
const as = { anonymous: new Headers() } as Record<Who, Headers>;
const people = { rina: "", andi: "" };
let server = "";

async function run<T>(who: Who, fn: () => Promise<T>): Promise<T> {
  currentHeaders = as[who];
  return fn();
}

function unwrap<T>(result: { ok: true; data: T } | { ok: false; message: string }): T {
  if (!result.ok) throw new Error(result.message);
  return result.data;
}

/** Isi JPEG palsu secukupnya: server hanya membaca magic number, tidak mendekode gambar. */
function jpeg(size = 64): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(size);
  bytes.set([0xff, 0xd8, 0xff, 0xe0]);
  bytes.fill(7, 4);
  return bytes;
}

function form(
  woId: string,
  bytes: Uint8Array<ArrayBuffer>,
  name = "bukti-psu.jpg",
  type = "image/jpeg",
) {
  const data = new FormData();
  data.set("id", woId);
  data.set("photo", new File([bytes], name, { type }));
  return data;
}

/** WO korektif uji tanpa checklist milik Rina; `start` = langsung Dikerjakan. */
async function newWo(start = true) {
  const wo = unwrap(
    await run("admin", () =>
      createCorrectiveWo({
        title: uniqueName("WO foto"),
        deviceId: server,
        problem: "Lampu PSU berkedip oranye.",
        due: addDays(todayWIB(), 3),
        technicianId: people.rina,
        items: [],
      }),
    ),
  );
  if (start) unwrap(await run("rina", () => startWo({ id: wo.id })));
  return wo;
}

async function photosOf(woId: string) {
  return db
    .select()
    .from(workOrderPhotos)
    .where(eq(workOrderPhotos.workOrderId, woId))
    .orderBy(asc(workOrderPhotos.createdAt));
}

async function lastAudit(woId: string) {
  const rows = await db
    .select()
    .from(auditLogs)
    .where(eq(auditLogs.entityId, woId))
    .orderBy(asc(auditLogs.at));
  return rows.at(-1);
}

async function fetchPhoto(who: Who, id: string) {
  const request = new Request(`http://localhost/api/wo-photos/${id}`, { headers: as[who] });
  return GET(request as unknown as NextRequest, { params: Promise.resolve({ id }) });
}

describe.skipIf(!canRunAuthTests)("foto bukti work order (US-PHOTO-01)", () => {
  beforeAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
    as.admin = await sessionHeaders("andi@kampus.ac.id");
    as.rina = await sessionHeaders("rina@kampus.ac.id");
    as.joko = await sessionHeaders("joko@kampus.ac.id");
    as.viewer = await sessionHeaders("sari@kampus.ac.id");
    const rows = await db.select({ id: user.id, email: user.email }).from(user);
    people.rina = rows.find((r) => r.email === "rina@kampus.ac.id")!.id;
    people.andi = rows.find((r) => r.email === "andi@kampus.ac.id")!.id;
    const [device] = await db
      .select({ id: devices.id })
      .from(devices)
      .where(eq(devices.name, "srv-lms-02"));
    server = device.id;
  });

  afterAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
  });

  it("penyimpanan memakai folder lokal di tes (tanpa BLOB_STORE_ID)", () => {
    expect(photoStorage().kind).toBe("local");
  });

  it("AC1: teknisi yang ditugaskan menambah foto; tersimpan, tampil di detail, dan tercatat di audit", async () => {
    const wo = await newWo();
    const { id } = unwrap(await run("rina", () => uploadWoPhoto(form(wo.id, jpeg()))));

    const [row] = await photosOf(wo.id);
    expect(row).toMatchObject({
      id,
      fileName: "bukti-psu.jpg",
      contentType: "image/jpeg",
      sizeBytes: 64,
      uploadedBy: people.rina,
    });
    expect(row.pathname).toBe(`local/work-orders/${wo.id}/${id}.jpg`);
    expect(existsSync(localPhotoPath(row.pathname))).toBe(true);

    const detail = await getWorkOrderDetail(db, wo.id);
    expect(detail?.photos).toEqual([
      expect.objectContaining({ id, fileName: "bukti-psu.jpg", uploaderName: "Rina" }),
    ]);

    const audit = await lastAudit(wo.id);
    expect(audit).toMatchObject({
      action: "update",
      entityType: "work_order",
      actorId: people.rina,
    });
    expect(audit?.before).toMatchObject({ photos: [] });
    expect(audit?.after).toMatchObject({ photos: ["bukti-psu.jpg"] });
  });

  it("AC1: Admin juga boleh menambah foto di WO teknisi lain", async () => {
    const wo = await newWo();
    unwrap(await run("admin", () => uploadWoPhoto(form(wo.id, jpeg(), "dari-admin.png"))));
    expect((await photosOf(wo.id)).map((p) => [p.fileName, p.uploadedBy])).toEqual([
      ["dari-admin.jpg", people.andi],
    ]);
  });

  it("AC4: teknisi lain dan Viewer ditolak walau memanggil server langsung; tidak ada yang tersimpan", async () => {
    const wo = await newWo();
    const joko = await run("joko", () => uploadWoPhoto(form(wo.id, jpeg())));
    expect(joko).toMatchObject({ ok: false, code: "forbidden", message: WO_NOT_YOURS_MESSAGE });
    const viewer = await run("viewer", () => uploadWoPhoto(form(wo.id, jpeg())));
    expect(viewer).toMatchObject({ ok: false, code: "forbidden" });
    const anonymous = await run("anonymous", () => uploadWoPhoto(form(wo.id, jpeg())));
    expect(anonymous).toMatchObject({ ok: false, code: "unauthenticated" });
    expect(await photosOf(wo.id)).toEqual([]);
  });

  it("AC2: isi bukan gambar ditolak walau bernama .jpg; tidak ada berkas tertinggal", async () => {
    const wo = await newWo();
    const text = new TextEncoder().encode("ini teks, bukan foto");
    const result = await run("rina", () => uploadWoPhoto(form(wo.id, text, "palsu.jpg")));
    expect(result).toMatchObject({ ok: false, code: "validation", message: PHOTO_TYPE_MESSAGE });
    expect(await photosOf(wo.id)).toEqual([]);
    expect(existsSync(localPhotoPath(`local/work-orders/${wo.id}`))).toBe(false);
  });

  it("AC2: lebih dari 2 MB ditolak", async () => {
    const wo = await newWo();
    const result = await run("rina", () =>
      uploadWoPhoto(form(wo.id, jpeg(WO_PHOTO_MAX_BYTES + 1))),
    );
    expect(result).toMatchObject({ ok: false, message: PHOTO_SIZE_MESSAGE });
    expect(await photosOf(wo.id)).toEqual([]);
  });

  it("AC2: foto ke-4 ditolak (paling banyak 3)", async () => {
    const wo = await newWo();
    for (const name of ["a.jpg", "b.jpg", "c.jpg"]) {
      unwrap(await run("rina", () => uploadWoPhoto(form(wo.id, jpeg(), name))));
    }
    const fourth = await run("rina", () => uploadWoPhoto(form(wo.id, jpeg(), "d.jpg")));
    expect(fourth).toMatchObject({ ok: false, message: PHOTO_LIMIT_MESSAGE });
    expect((await photosOf(wo.id)).map((p) => p.fileName)).toEqual(["a.jpg", "b.jpg", "c.jpg"]);
  });

  it("AC3: WO Terjadwal belum dapat diberi foto", async () => {
    const wo = await newWo(false);
    const result = await run("rina", () => uploadWoPhoto(form(wo.id, jpeg())));
    expect(result).toMatchObject({
      ok: false,
      code: "conflict",
      message: PHOTO_BEFORE_START_MESSAGE,
    });
  });

  it("AC3: foto dihapus selama Dikerjakan; berkas ikut terhapus dan audit mencatat daftar baru", async () => {
    const wo = await newWo();
    const first = unwrap(await run("rina", () => uploadWoPhoto(form(wo.id, jpeg(), "a.jpg"))));
    unwrap(await run("rina", () => uploadWoPhoto(form(wo.id, jpeg(), "b.jpg"))));
    const [row] = await photosOf(wo.id);

    unwrap(await run("rina", () => deleteWoPhoto({ id: wo.id, photoId: first.id })));
    expect((await photosOf(wo.id)).map((p) => p.fileName)).toEqual(["b.jpg"]);
    expect(existsSync(localPhotoPath(row.pathname))).toBe(false);
    const audit = await lastAudit(wo.id);
    expect(audit?.before).toMatchObject({ photos: ["a.jpg", "b.jpg"] });
    expect(audit?.after).toMatchObject({ photos: ["b.jpg"] });

    // Foto milik WO lain (atau yang sudah dihapus) tidak ditemukan di WO ini.
    const again = await run("rina", () => deleteWoPhoto({ id: wo.id, photoId: first.id }));
    expect(again).toMatchObject({ ok: false, code: "not_found", message: PHOTO_NOT_FOUND_MESSAGE });
    const [remaining] = await photosOf(wo.id);
    const joko = await run("joko", () => deleteWoPhoto({ id: wo.id, photoId: remaining.id }));
    expect(joko).toMatchObject({ ok: false, code: "forbidden" });
  });

  it("AC3, AC5: WO Selesai tanpa foto; setelah Selesai foto tidak dapat ditambah atau dihapus", async () => {
    const withoutPhoto = await newWo();
    unwrap(
      await run("rina", () => completeWo({ id: withoutPhoto.id, resultNote: "PSU diganti." })),
    );
    expect((await getWorkOrderDetail(db, withoutPhoto.id))?.status).toBe("done");

    const wo = await newWo();
    unwrap(await run("rina", () => uploadWoPhoto(form(wo.id, jpeg()))));
    unwrap(await run("rina", () => completeWo({ id: wo.id, resultNote: "PSU diganti." })));
    const [photo] = await photosOf(wo.id);
    const message = `${wo.number} sudah berstatus Selesai. Foto tidak dapat diubah lagi.`;
    expect(await run("rina", () => uploadWoPhoto(form(wo.id, jpeg())))).toMatchObject({
      ok: false,
      message,
    });
    expect(await run("admin", () => deleteWoPhoto({ id: wo.id, photoId: photo.id }))).toMatchObject(
      { ok: false, message },
    );
    expect(await photosOf(wo.id)).toHaveLength(1);
  });

  it("AC4: route foto menolak tanpa login, melayani semua peran, dan 404 untuk id tidak dikenal", async () => {
    const wo = await newWo();
    const bytes = jpeg(128);
    const { id } = unwrap(await run("rina", () => uploadWoPhoto(form(wo.id, bytes))));

    expect((await fetchPhoto("anonymous", id)).status).toBe(401);

    const response = await fetchPhoto("viewer", id);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/jpeg");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("cache-control")).toContain("private");
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes);

    expect((await fetchPhoto("viewer", "6f1c2b8e-4a5d-4c3b-9e7f-1a2b3c4d5e6f")).status).toBe(404);
    expect((await fetchPhoto("viewer", "bukan-uuid")).status).toBe(404);
    // Berkas di folder lokal sama dengan yang dikirim.
    const [row] = await photosOf(wo.id);
    expect(new Uint8Array(readFileSync(localPhotoPath(row.pathname)))).toEqual(bytes);
  });
});
