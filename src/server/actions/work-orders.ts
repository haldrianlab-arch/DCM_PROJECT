"use server";

/**
 * Server action work order (US-WO-02 s.d. US-WO-04, US-WO-06). Urutan tech.md §7: hak akses →
 * Zod → transaksi → aturan bisnis → writeAudit → revalidatePath.
 *
 * - Buat WO korektif, tugaskan/ganti teknisi, dan batalkan: Admin (`adminMutation`).
 * - Mulai, centang checklist, dan selesaikan: Admin atau Teknisi yang ditugaskan
 *   (`workMutation` lalu `canWorkOn` pada baris WO yang dikunci), sehingga Teknisi lain ditolak
 *   di server walau memanggil action langsung (US-WO-04 AC6).
 *
 * Kunci baris mengikuti urutan `leaveService` (device → WO → plan) agar tidak deadlock:
 * - device dikunci `FOR SHARE` saat membuat dan memulai WO, sehingga keduanya bergiliran dengan
 *   perubahan status device ke Stok/Pensiun (yang mengunci device `FOR UPDATE`; BR-16,
 *   US-DEV-03 AC5);
 * - WO dikunci `FOR UPDATE` sebelum statusnya diperiksa, sehingga dua orang yang menekan Mulai
 *   bersamaan bergiliran dan yang kedua ditolak;
 * - plan dikunci `FOR UPDATE` setelah WO saat BR-09 menghitung tenggat berikutnya.
 * Status Maintenance device tidak disimpan (T14): mulai/selesai/batal cukup mengubah WO.
 *
 * Foto bukti (US-PHOTO-01, PR 14) memakai kerangka pengerjaan yang sama: Admin atau Teknisi yang
 * ditugaskan, hanya selama Dikerjakan. Isi foto disimpan di `server/photo-storage.ts`; bila
 * transaksi batal setelah foto tersimpan, foto itu dihapus lagi.
 */
import { asc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { z } from "zod";

import type { ImpactPanelData } from "@/domain/chain-impact";
import { todayWIB } from "@/domain/dates";
import type { FunctionCategory } from "@/domain/enums";
import { canAssignTechnician } from "@/domain/plan-rules";
import { technicianNotEligibleMessage } from "@/domain/plan-messages";
import {
  assignTechnicianSchema,
  cancelWoSchema,
  completeWoSchema,
  createWoSchema,
  deleteWoPhotoSchema,
  toggleWoItemSchema,
  uploadWoPhotoSchema,
  woDeviceSchema,
  woIdSchema,
} from "@/domain/schemas/work-orders";
import {
  canChangePhotos,
  PHOTO_NOT_FOUND_MESSAGE,
  photoFileName,
  photoProblemMessage,
  photoStorageKey,
  photoUploadProblem,
  sniffImageType,
  type PhotoProblem,
} from "@/domain/wo-photos";
import {
  alreadyAssignedMessage,
  completeShortfallMessage,
  startProblemMessage,
  WO_DEVICE_INACTIVE_MESSAGE,
  WO_DEVICE_NOT_FOUND_MESSAGE,
  WO_DUE_PAST_MESSAGE,
  WO_ITEM_NOT_FOUND_MESSAGE,
  WO_NOT_FOUND_MESSAGE,
  WO_NOT_YOURS_MESSAGE,
  woStatusChangedMessage,
} from "@/domain/work-order-messages";
import {
  canAssign,
  canCancel,
  canCreateWo,
  canToggleItem,
  canTransition,
  canWorkOn,
  completeShortfall,
  isWoDueAllowed,
  nextDueAfterClose,
  startProblem,
} from "@/domain/work-order-rules";
import { WO_STATUS_LABEL } from "@/lib/labels";
import { writeAudit } from "@/server/audit";
import { authorize, type AppUser } from "@/server/authz";
import { nextWoNumber } from "@/server/counters";
import { getDb, type Tx } from "@/server/db/client";
import {
  deviceFunctions,
  devices,
  maintenancePlans,
  user,
  workOrderItems,
  workOrderPhotos,
  workOrders,
} from "@/server/db/schema";
import { notifyAssigned } from "@/server/notifications";
import { photoEnvironment, photoStorage } from "@/server/photo-storage";
import { woSnapshot } from "@/server/work-orders";
import { getImpactPanel } from "@/server/queries/cables";
import { adminMutation, type RevalidateTarget } from "./mutation";
import { fail, ok, validationFailure, type ActionResult } from "./result";

/**
 * Halaman yang menampilkan WO atau status Maintenance device (naskah demo adegan 7: status
 * device di elevation rack berubah saat WO dimulai).
 */
const WO_PAGES: readonly RevalidateTarget[] = [
  "/work-orders",
  ["/work-orders/[id]", "page"],
  "/my-tasks",
  "/devices",
  ["/devices/[id]", "page"],
  ["/racks/[id]", "page"],
  "/locations",
  "/maintenance-plans",
  ["/maintenance-plans/[id]", "page"],
];

/** Centang checklist hanya mengubah HAL-15. */
const ITEM_PAGES: readonly RevalidateTarget[] = [["/work-orders/[id]", "page"]];

type WoRow = typeof workOrders.$inferSelect;
type ItemRow = typeof workOrderItems.$inferSelect;
type PhotoRow = typeof workOrderPhotos.$inferSelect;

async function readItems(tx: Tx, workOrderId: string): Promise<ItemRow[]> {
  return tx
    .select()
    .from(workOrderItems)
    .where(eq(workOrderItems.workOrderId, workOrderId))
    .orderBy(asc(workOrderItems.position), asc(workOrderItems.id));
}

/** Device beserta kategori device function-nya, dikunci `FOR SHARE` (lihat kepala berkas). */
async function lockDevice(tx: Tx, deviceId: string) {
  const [row] = await tx
    .select({
      id: devices.id,
      name: devices.name,
      status: devices.status,
      category: deviceFunctions.category,
    })
    .from(devices)
    .innerJoin(deviceFunctions, eq(deviceFunctions.id, devices.functionId))
    .where(eq(devices.id, deviceId))
    .for("share", { of: devices });
  return row ?? null;
}

async function readPhotos(tx: Tx, workOrderId: string): Promise<PhotoRow[]> {
  return tx
    .select()
    .from(workOrderPhotos)
    .where(eq(workOrderPhotos.workOrderId, workOrderId))
    .orderBy(asc(workOrderPhotos.createdAt), asc(workOrderPhotos.id));
}

async function readWo(tx: Tx, id: string) {
  const [row] = await tx.select().from(workOrders).where(eq(workOrders.id, id));
  return row ?? null;
}

async function lockWo(tx: Tx, id: string) {
  const [row] = await tx.select().from(workOrders).where(eq(workOrders.id, id)).for("update");
  return row ?? null;
}

async function readTechnician(tx: Tx, id: string | null) {
  if (!id) return null;
  const [row] = await tx
    .select({
      id: user.id,
      name: user.name,
      role: user.role,
      skill: user.skill,
      banned: user.banned,
    })
    .from(user)
    .where(eq(user.id, id));
  return row ? { ...row, active: !row.banned } : null;
}

/** BR-12 (US-WO-03 AC1, AC2): pesan di kolom teknisi bila tidak dapat ditugaskan; `null` = boleh. */
async function technicianProblem(
  tx: Tx,
  technicianId: string | null,
  category: FunctionCategory,
): Promise<string | null> {
  if (!technicianId) return null;
  const tech = await readTechnician(tx, technicianId);
  if (tech && canAssignTechnician(tech, category)) return null;
  return technicianNotEligibleMessage(tech?.name ?? "Teknisi ini");
}

/**
 * BR-09 (US-WO-04 AC7): WO preventif yang ditutup memajukan tenggat berikutnya plan-nya =
 * tenggat WO + interval, walau plan sudah nonaktif (keputusan PR 10, P5 nomor 7). Satu audit
 * `update` maintenance plan di transaksi yang sama.
 */
async function advancePlan(tx: Tx, wo: WoRow, actorId: string) {
  if (!wo.planId) return;
  const [plan] = await tx
    .select()
    .from(maintenancePlans)
    .where(eq(maintenancePlans.id, wo.planId))
    .for("update");
  if (!plan) return;
  const [after] = await tx
    .update(maintenancePlans)
    .set({ nextDue: nextDueAfterClose(wo.due, plan) })
    .where(eq(maintenancePlans.id, plan.id))
    .returning();
  await writeAudit(tx, {
    actorId,
    action: "update",
    entityType: "maintenance_plan",
    entityId: plan.id,
    entityLabel: plan.title,
    before: plan,
    after,
  });
}

const fieldFailure = (field: string, message: string) =>
  fail("validation", message, { [field]: message });

function revalidate(targets: readonly RevalidateTarget[]) {
  for (const target of targets) {
    if (typeof target === "string") revalidatePath(target);
    else revalidatePath(target[0], target[1]);
  }
}

/**
 * Kerangka action pengerjaan WO (mulai, centang, selesaikan): sama dengan `adminMutation`,
 * tetapi Admin dan Teknisi boleh masuk; `run` wajib memeriksa `canWorkOn` pada baris WO.
 * Viewer dan tanpa login ditolak di sini.
 */
async function workMutation<S extends z.ZodType, T>(options: {
  schema: S;
  input: unknown;
  revalidate: readonly RevalidateTarget[];
  run: (tx: Tx, data: z.output<S>, user: AppUser) => Promise<ActionResult<T>>;
}): Promise<ActionResult<T>> {
  const auth = await authorize("admin", "technician");
  if (!auth.ok) return fail(auth.code, auth.message);
  const parsed = options.schema.safeParse(options.input);
  if (!parsed.success) return validationFailure(parsed.error);
  const result = await getDb().transaction((tx) => options.run(tx, parsed.data, auth.user));
  if (result.ok) revalidate(options.revalidate);
  return result;
}

/** Baris WO terkunci yang boleh dikerjakan `actor`, atau kegagalan (US-WO-04 AC6). */
async function lockWorkable(tx: Tx, id: string, actor: AppUser) {
  const wo = await lockWo(tx, id);
  if (!wo) return { wo: null, failure: fail("not_found", WO_NOT_FOUND_MESSAGE) } as const;
  if (!canWorkOn(actor, wo)) {
    return { wo: null, failure: fail("forbidden", WO_NOT_YOURS_MESSAGE) } as const;
  }
  return { wo, failure: null } as const;
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

/**
 * US-WO-02 AC1-AC3: WO korektif dengan nomor berikutnya (BR-15), jenis Korektif, status
 * Terjadwal. Checklist opsional. Device Stok/Pensiun ditolak (BR-16), teknisi harus memenuhi
 * BR-12, tenggat tidak sebelum hari ini (P5 nomor 1). Teknisi menerima notifikasi (P3).
 */
export async function createCorrectiveWo(
  input: unknown,
): Promise<ActionResult<{ id: string; number: string }>> {
  return adminMutation({
    schema: createWoSchema,
    input,
    revalidate: WO_PAGES,
    run: async (tx, data, actor) => {
      const device = await lockDevice(tx, data.deviceId);
      if (!device) return fieldFailure("deviceId", WO_DEVICE_NOT_FOUND_MESSAGE);
      if (!canCreateWo(device.status)) return fieldFailure("deviceId", WO_DEVICE_INACTIVE_MESSAGE);
      if (!isWoDueAllowed(data.due, todayWIB())) return fieldFailure("due", WO_DUE_PAST_MESSAGE);
      const techProblem = await technicianProblem(tx, data.technicianId, device.category);
      if (techProblem) return fieldFailure("technicianId", techProblem);

      const [wo] = await tx
        .insert(workOrders)
        .values({
          number: await nextWoNumber(tx),
          type: "corrective",
          title: data.title,
          deviceId: device.id,
          problem: data.problem,
          due: data.due,
          technicianId: data.technicianId,
          status: "scheduled",
          createdBy: actor.id,
        })
        .returning();
      const items =
        data.items.length > 0
          ? await tx
              .insert(workOrderItems)
              .values(
                data.items.map((item, position) => ({
                  workOrderId: wo.id,
                  position,
                  text: item.text,
                })),
              )
              .returning()
          : [];
      await writeAudit(tx, {
        actorId: actor.id,
        action: "create",
        entityType: "work_order",
        entityId: wo.id,
        entityLabel: wo.number,
        after: woSnapshot(wo, items),
      });
      if (wo.technicianId) await notifyAssigned(tx, wo.id, wo.technicianId);
      return ok({ id: wo.id, number: wo.number });
    },
  });
}

/**
 * MOD-08 (US-WO-03 AC1-AC3): tugaskan atau ganti teknisi WO Terjadwal atau Dikerjakan. Teknisi
 * baru harus memenuhi BR-12 dan menerima notifikasi (P3). Teknisi tidak dapat dikosongkan, dan
 * teknisi yang sama ditolak (P5 nomor 3). Hasil: `reassigned` = sebelumnya sudah ada teknisi.
 */
export async function assignTechnician(
  input: unknown,
): Promise<ActionResult<{ reassigned: boolean }>> {
  return adminMutation({
    schema: assignTechnicianSchema,
    input,
    revalidate: WO_PAGES,
    run: async (tx, data, actor) => {
      const current = await readWo(tx, data.id);
      if (!current) return fail("not_found", WO_NOT_FOUND_MESSAGE);
      const device = await lockDevice(tx, current.deviceId);
      const before = await lockWo(tx, data.id);
      if (!before || !device) return fail("not_found", WO_NOT_FOUND_MESSAGE);
      if (!canAssign(before.status)) {
        return fail("conflict", woStatusChangedMessage(before.number, before.status));
      }
      if (before.technicianId === data.technicianId) {
        const tech = await readTechnician(tx, data.technicianId);
        return fieldFailure("technicianId", alreadyAssignedMessage(tech?.name ?? "Teknisi ini"));
      }
      const techProblem = await technicianProblem(tx, data.technicianId, device.category);
      if (techProblem) return fieldFailure("technicianId", techProblem);

      const items = await readItems(tx, before.id);
      const [after] = await tx
        .update(workOrders)
        .set({ technicianId: data.technicianId })
        .where(eq(workOrders.id, before.id))
        .returning();
      await writeAudit(tx, {
        actorId: actor.id,
        action: "update",
        entityType: "work_order",
        entityId: after.id,
        entityLabel: after.number,
        before: woSnapshot(before, items),
        after: woSnapshot(after, items),
      });
      await notifyAssigned(tx, after.id, data.technicianId);
      return ok({ reassigned: before.technicianId !== null });
    },
  });
}

/**
 * MOD-07 (US-WO-04 AC1, AC7, AC8): batalkan WO Terjadwal atau Dikerjakan dengan alasan wajib.
 * WO preventif memajukan tenggat plan-nya (BR-09). Centang yang sudah ada tetap tersimpan
 * (P5 nomor 8); status device mengikuti BR-11 dengan sendirinya (T14).
 */
export async function cancelWo(input: unknown): Promise<ActionResult<undefined>> {
  return adminMutation({
    schema: cancelWoSchema,
    input,
    revalidate: WO_PAGES,
    run: async (tx, data, actor) => {
      const before = await lockWo(tx, data.id);
      if (!before) return fail("not_found", WO_NOT_FOUND_MESSAGE);
      if (!canCancel(before.status)) {
        return fail("conflict", woStatusChangedMessage(before.number, before.status));
      }
      const items = await readItems(tx, before.id);
      const [after] = await tx
        .update(workOrders)
        .set({ status: "cancelled", cancelReason: data.reason, cancelledAt: new Date() })
        .where(eq(workOrders.id, before.id))
        .returning();
      await writeAudit(tx, {
        actorId: actor.id,
        action: "wo_cancel",
        entityType: "work_order",
        entityId: after.id,
        entityLabel: after.number,
        before: woSnapshot(before, items),
        after: woSnapshot(after, items),
      });
      await advancePlan(tx, before, actor.id);
      return ok(undefined);
    },
  });
}

// ---------------------------------------------------------------------------
// Admin atau Teknisi yang ditugaskan
// ---------------------------------------------------------------------------

/**
 * Mulai pekerjaan (US-WO-04 AC2): WO Terjadwal yang punya teknisi menjadi Dikerjakan, dan
 * device tampil Maintenance (BR-11, T14). Teknisi yang tidak lagi memenuhi BR-12 dan device yang
 * bukan Aktif ditolak (P5 nomor 4).
 */
export async function startWo(input: unknown): Promise<ActionResult<undefined>> {
  return workMutation({
    schema: woIdSchema,
    input,
    revalidate: WO_PAGES,
    run: async (tx, data, actor) => {
      const current = await readWo(tx, data.id);
      if (!current) return fail("not_found", WO_NOT_FOUND_MESSAGE);
      const device = await lockDevice(tx, current.deviceId);
      const { wo: before, failure } = await lockWorkable(tx, data.id, actor);
      if (failure) return failure;
      if (!device) return fail("not_found", WO_NOT_FOUND_MESSAGE);
      const tech = await readTechnician(tx, before.technicianId);
      const problem = startProblem({ status: before.status, technician: tech, device });
      if (problem) {
        return fail(
          "conflict",
          startProblemMessage(problem, {
            number: before.number,
            status: before.status,
            technicianName: tech?.name ?? null,
            device,
          }),
        );
      }
      const items = await readItems(tx, before.id);
      const [after] = await tx
        .update(workOrders)
        .set({ status: "in_progress", startedAt: new Date() })
        .where(eq(workOrders.id, before.id))
        .returning();
      await writeAudit(tx, {
        actorId: actor.id,
        action: "wo_start",
        entityType: "work_order",
        entityId: after.id,
        entityLabel: after.number,
        before: woSnapshot(before, items),
        after: woSnapshot(after, items),
      });
      return ok(undefined);
    },
  });
}

/**
 * KOM-37: centang atau lepas satu item, tersimpan langsung, hanya selama Dikerjakan (P5
 * nomor 5). Setiap perubahan tercatat sebagai `update` WO (keputusan PR 10, P4); centang yang
 * sama dengan keadaan sekarang tidak mengubah apa pun.
 */
export async function toggleWoItem(input: unknown): Promise<ActionResult<undefined>> {
  return workMutation({
    schema: toggleWoItemSchema,
    input,
    revalidate: ITEM_PAGES,
    run: async (tx, data, actor) => {
      const { wo, failure } = await lockWorkable(tx, data.id, actor);
      if (failure) return failure;
      if (!canToggleItem(wo.status)) {
        return fail("conflict", woStatusChangedMessage(wo.number, wo.status));
      }
      const items = await readItems(tx, wo.id);
      const item = items.find((row) => row.id === data.itemId);
      if (!item) return fail("not_found", WO_ITEM_NOT_FOUND_MESSAGE);
      if (item.done === data.done) return ok(undefined);
      await tx
        .update(workOrderItems)
        .set(
          data.done
            ? { done: true, doneAt: new Date(), doneBy: actor.id }
            : { done: false, doneAt: null, doneBy: null },
        )
        .where(eq(workOrderItems.id, item.id));
      const after = items.map((row) => (row.id === item.id ? { ...row, done: data.done } : row));
      await writeAudit(tx, {
        actorId: actor.id,
        action: "update",
        entityType: "work_order",
        entityId: wo.id,
        entityLabel: wo.number,
        before: woSnapshot(wo, items),
        after: woSnapshot(wo, after),
      });
      return ok(undefined);
    },
  });
}

/**
 * Selesaikan pekerjaan (US-WO-04 AC3, AC4, AC5, AC7): hanya WO Dikerjakan dengan semua item
 * tercentang dan catatan hasil terisi. Waktu selesai tercatat; device kembali Aktif bila tidak
 * ada WO Dikerjakan lain (BR-11, T14); WO preventif memajukan tenggat plan-nya (BR-09).
 */
export async function completeWo(input: unknown): Promise<ActionResult<undefined>> {
  return workMutation({
    schema: completeWoSchema,
    input,
    revalidate: WO_PAGES,
    run: async (tx, data, actor) => {
      const { wo: before, failure } = await lockWorkable(tx, data.id, actor);
      if (failure) return failure;
      if (!canTransition(before.status, "done")) {
        return fail("conflict", woStatusChangedMessage(before.number, before.status));
      }
      const items = await readItems(tx, before.id);
      const shortfall = completeShortfall(items, data.resultNote);
      if (shortfall) return fail("validation", completeShortfallMessage(shortfall));
      const [after] = await tx
        .update(workOrders)
        .set({ status: "done", resultNote: data.resultNote, completedAt: new Date() })
        .where(eq(workOrders.id, before.id))
        .returning();
      await writeAudit(tx, {
        actorId: actor.id,
        action: "wo_complete",
        entityType: "work_order",
        entityId: after.id,
        entityLabel: after.number,
        before: woSnapshot(before, items),
        after: woSnapshot(after, items),
      });
      await advancePlan(tx, before, actor.id);
      return ok(undefined);
    },
  });
}

/**
 * KOM-36 di HAL-14 setelah device dipilih (US-IMP-02 AC1). Server action baca saja (pola
 * `getPlanDeviceImpact` PR 9); hanya Admin karena form ini khusus Admin.
 */
export async function getWoDeviceImpact(input: unknown): Promise<ActionResult<ImpactPanelData>> {
  const auth = await authorize("admin");
  if (!auth.ok) return fail(auth.code, auth.message);
  const parsed = woDeviceSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  return ok(await getImpactPanel(getDb(), parsed.data.deviceId));
}

// ---------------------------------------------------------------------------
// Foto bukti (US-PHOTO-01, PR 14)
// ---------------------------------------------------------------------------

function photoFailure(problem: PhotoProblem, wo: WoRow) {
  const message = photoProblemMessage(problem, {
    number: wo.number,
    status: wo.status,
    statusLabel: WO_STATUS_LABEL[wo.status],
  });
  return fail(problem === "status" ? "conflict" : "validation", message);
}

/**
 * Audit foto: satu `update` WO dengan daftar nama foto sebelum dan sesudah, sehingga MOD-09
 * menyorot foto yang ditambah atau dihapus (field "Foto bukti", `domain/audit-diff.ts`).
 */
async function auditPhotos(
  tx: Tx,
  wo: WoRow,
  actorId: string,
  before: readonly PhotoRow[],
  after: readonly PhotoRow[],
) {
  const items = await readItems(tx, wo.id);
  await writeAudit(tx, {
    actorId,
    action: "update",
    entityType: "work_order",
    entityId: wo.id,
    entityLabel: wo.number,
    before: { ...woSnapshot(wo, items), photos: before.map((photo) => photo.fileName) },
    after: { ...woSnapshot(wo, items), photos: after.map((photo) => photo.fileName) },
  });
}

/** FormData dari komponen HAL-15 menjadi objek untuk skema Zod. */
function photoInput(input: unknown) {
  if (input instanceof FormData) return { id: input.get("id"), photo: input.get("photo") };
  return input;
}

/**
 * Tambah foto bukti (AC1, AC2, AC4): WO Dikerjakan milik Teknisi ini atau Admin, paling banyak
 * 3 foto, jenis JPEG/PNG/WebP dari isi berkas, paling besar 2 MB. Foto disimpan dulu, lalu
 * barisnya dan audit ditulis di transaksi yang sama; bila transaksi batal, foto dihapus lagi.
 */
export async function uploadWoPhoto(input: unknown): Promise<ActionResult<{ id: string }>> {
  const storage = photoStorage();
  const stored: { pathname: string | null } = { pathname: null };
  const cleanUp = async () => {
    if (stored.pathname) await storage.remove(stored.pathname).catch(() => undefined);
  };
  try {
    const result = await workMutation({
      schema: uploadWoPhotoSchema,
      input: photoInput(input),
      revalidate: ITEM_PAGES,
      run: async (tx, data, actor) => {
        const { wo, failure } = await lockWorkable(tx, data.id, actor);
        if (failure) return failure;
        const photos = await readPhotos(tx, wo.id);
        const bytes = new Uint8Array(await data.photo.arrayBuffer());
        const problem = photoUploadProblem({ status: wo.status, existing: photos.length, bytes });
        const type = sniffImageType(bytes);
        if (problem || !type) return photoFailure(problem ?? "type", wo);

        const photoId = crypto.randomUUID();
        const pathname = photoStorageKey({
          environment: photoEnvironment(),
          workOrderId: wo.id,
          photoId,
          type,
        });
        await storage.save(pathname, bytes, type);
        stored.pathname = pathname;
        const [row] = await tx
          .insert(workOrderPhotos)
          .values({
            id: photoId,
            workOrderId: wo.id,
            pathname,
            fileName: photoFileName(data.photo.name, type),
            contentType: type,
            sizeBytes: bytes.length,
            uploadedBy: actor.id,
          })
          .returning();
        await auditPhotos(tx, wo, actor.id, photos, [...photos, row]);
        return ok({ id: row.id });
      },
    });
    if (!result.ok) await cleanUp();
    return result;
  } catch (error) {
    await cleanUp();
    throw error;
  }
}

/**
 * Hapus foto bukti (AC3, AC4): hanya selama Dikerjakan, oleh Teknisi yang ditugaskan atau
 * Admin. Baris dan audit dihapus di transaksi; isi foto dihapus setelah transaksi berhasil.
 */
export async function deleteWoPhoto(input: unknown): Promise<ActionResult<undefined>> {
  const result = await workMutation({
    schema: deleteWoPhotoSchema,
    input,
    revalidate: ITEM_PAGES,
    run: async (tx, data, actor) => {
      const { wo, failure } = await lockWorkable(tx, data.id, actor);
      if (failure) return failure;
      if (!canChangePhotos(wo.status)) return photoFailure("status", wo);
      const photos = await readPhotos(tx, wo.id);
      const photo = photos.find((row) => row.id === data.photoId);
      if (!photo) return fail("not_found", PHOTO_NOT_FOUND_MESSAGE);
      await tx.delete(workOrderPhotos).where(eq(workOrderPhotos.id, photo.id));
      await auditPhotos(
        tx,
        wo,
        actor.id,
        photos,
        photos.filter((row) => row.id !== photo.id),
      );
      return ok(photo.pathname);
    },
  });
  if (!result.ok) return result;
  // Bila gagal, yang tersisa hanya berkas tanpa baris (tidak pernah tampil).
  await photoStorage()
    .remove(result.data)
    .catch(() => undefined);
  return ok(undefined);
}
