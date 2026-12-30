"use server";

/**
 * Server action maintenance plan (US-MP-01). Urutan tech.md §7 lewat `adminMutation`:
 * hak akses → Zod → transaksi → aturan bisnis → writeAudit → revalidatePath.
 *
 * Aturan yang dijaga di sini (fungsi aturannya di `domain/plan-rules.ts`):
 * - device Aktif atau Maintenance saja (BR-16, AC2), dikunci `FOR SHARE` sebelum diperiksa;
 *   urutan kunci device → plan sama dengan `leaveService`, sehingga plan tidak lolos dibuat
 *   atau diaktifkan bersamaan dengan device yang dipindah ke Stok/Pensiun;
 * - teknisi bawaan memenuhi BR-12 (AC5), dicek setiap kali disimpan;
 * - tenggat baru tidak sebelum hari ini WIB dan terkunci selama ada WO terbuka (P2, P3);
 * - device tidak dapat diganti (P2): skema ubah tidak punya `deviceId`;
 * - aktifkan kembali memajukan tenggat yang sudah lewat (P4);
 * - hapus ditolak bila ada WO (BR-14, AC4); FK RESTRICT `work_orders.plan_id` pengaman terakhir.
 * Checklist disimpan ganti-semua: item WO adalah salinan, tanpa FK ke item plan.
 */
import { asc, eq } from "drizzle-orm";

import { todayWIB } from "@/domain/dates";
import type { ImpactPanelData } from "@/domain/chain-impact";
import {
  activateBlockedMessage,
  PLAN_DEVICE_INACTIVE_MESSAGE,
  PLAN_DEVICE_NOT_FOUND_MESSAGE,
  PLAN_NOT_FOUND_MESSAGE,
  planHasWorkOrdersMessage,
  technicianNotEligibleMessage,
} from "@/domain/plan-messages";
import {
  canAssignTechnician,
  canDeletePlan,
  canHavePlan,
  checkPlanDue,
  planActivation,
} from "@/domain/plan-rules";
import type { FunctionCategory } from "@/domain/enums";
import {
  createPlanSchema,
  planDeviceSchema,
  planIdSchema,
  updatePlanSchema,
} from "@/domain/schemas/plans";
import { writeAudit } from "@/server/audit";
import { authorize } from "@/server/authz";
import { getDb, type Tx } from "@/server/db/client";
import { PG_FOREIGN_KEY_VIOLATION, pgError } from "@/server/db/errors";
import {
  deviceFunctions,
  devices,
  maintenancePlanItems,
  maintenancePlans,
  user,
} from "@/server/db/schema";
import { getImpactPanel } from "@/server/queries/cables";
import {
  getPlanDetail,
  planActionData,
  planOpenWoNumbers,
  planWorkOrderCount,
  type PlanActionData,
} from "@/server/queries/plans";
import { adminMutation, type RevalidateTarget } from "./mutation";
import { fail, ok, validationFailure, type ActionResult } from "./result";

/** Plan tampil di daftar, detailnya, dan tab Maintenance detail device. */
const PLAN_PAGES: readonly RevalidateTarget[] = [
  "/maintenance-plans",
  ["/maintenance-plans/[id]", "page"],
  ["/devices/[id]", "page"],
];

type PlanRow = typeof maintenancePlans.$inferSelect;

/** Isi kolom `before`/`after` audit: kolom plan dan teks checklist berurutan. */
function planSnapshot(plan: PlanRow, items: readonly string[]) {
  return { ...plan, items: [...items] };
}

async function readItems(tx: Tx, planId: string): Promise<string[]> {
  const rows = await tx
    .select({ text: maintenancePlanItems.text })
    .from(maintenancePlanItems)
    .where(eq(maintenancePlanItems.planId, planId))
    .orderBy(asc(maintenancePlanItems.position), asc(maintenancePlanItems.id));
  return rows.map((row) => row.text);
}

async function insertItems(tx: Tx, planId: string, items: readonly string[]) {
  await tx
    .insert(maintenancePlanItems)
    .values(items.map((text, position) => ({ planId, position, text })));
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

async function readPlan(tx: Tx, id: string) {
  const [row] = await tx.select().from(maintenancePlans).where(eq(maintenancePlans.id, id));
  return row ?? null;
}

async function lockPlan(tx: Tx, id: string) {
  const [row] = await tx
    .select()
    .from(maintenancePlans)
    .where(eq(maintenancePlans.id, id))
    .for("update");
  return row ?? null;
}

/** BR-12: pesan di kolom teknisi bila teknisi bawaan tidak dapat ditugaskan; `null` bila boleh. */
async function technicianProblem(
  tx: Tx,
  technicianId: string | null,
  category: FunctionCategory,
): Promise<string | null> {
  if (!technicianId) return null;
  const [tech] = await tx
    .select({ name: user.name, role: user.role, skill: user.skill, banned: user.banned })
    .from(user)
    .where(eq(user.id, technicianId));
  if (tech && canAssignTechnician({ ...tech, active: !tech.banned }, category)) return null;
  return technicianNotEligibleMessage(tech?.name ?? "Teknisi ini");
}

const fieldFailure = (field: string, message: string) =>
  fail("validation", message, { [field]: message });

/** US-MP-01 AC1: buat maintenance plan; langsung aktif. */
export async function createPlan(input: unknown): Promise<ActionResult<{ id: string }>> {
  return adminMutation({
    schema: createPlanSchema,
    input,
    revalidate: PLAN_PAGES,
    run: async (tx, data, actor) => {
      const device = await lockDevice(tx, data.deviceId);
      if (!device) {
        return fail("not_found", PLAN_DEVICE_NOT_FOUND_MESSAGE, {
          deviceId: PLAN_DEVICE_NOT_FOUND_MESSAGE,
        });
      }
      if (!canHavePlan(device.status)) {
        return fieldFailure("deviceId", PLAN_DEVICE_INACTIVE_MESSAGE);
      }
      const dueProblem = checkPlanDue({
        nextDue: data.nextDue,
        stored: null,
        openWo: null,
        today: todayWIB(),
      });
      if (dueProblem) return fieldFailure("nextDue", dueProblem);
      const techProblem = await technicianProblem(tx, data.defaultTechnicianId, device.category);
      if (techProblem) return fieldFailure("defaultTechnicianId", techProblem);

      const [plan] = await tx
        .insert(maintenancePlans)
        .values({
          title: data.title,
          deviceId: device.id,
          intervalValue: data.intervalValue,
          intervalUnit: data.intervalUnit,
          nextDue: data.nextDue,
          defaultTechnicianId: data.defaultTechnicianId,
        })
        .returning();
      const items = data.items.map((item) => item.text);
      await insertItems(tx, plan.id, items);
      await writeAudit(tx, {
        actorId: actor.id,
        action: "create",
        entityType: "maintenance_plan",
        entityId: plan.id,
        entityLabel: plan.title,
        after: planSnapshot(plan, items),
      });
      return ok({ id: plan.id });
    },
  });
}

/**
 * Ubah judul, interval, tenggat, teknisi bawaan, dan checklist (keputusan PR 9, P2). Berlaku
 * untuk WO berikutnya; WO yang sudah ada tidak berubah.
 */
export async function updatePlan(input: unknown): Promise<ActionResult<{ id: string }>> {
  return adminMutation({
    schema: updatePlanSchema,
    input,
    revalidate: PLAN_PAGES,
    run: async (tx, data, actor) => {
      const current = await readPlan(tx, data.id);
      if (!current) return fail("not_found", PLAN_NOT_FOUND_MESSAGE);
      const device = await lockDevice(tx, current.deviceId);
      const before = await lockPlan(tx, data.id);
      if (!before || !device) return fail("not_found", PLAN_NOT_FOUND_MESSAGE);

      const [openWo] = await planOpenWoNumbers(tx, before.id);
      const dueProblem = checkPlanDue({
        nextDue: data.nextDue,
        stored: before.nextDue,
        openWo: openWo ?? null,
        today: todayWIB(),
      });
      if (dueProblem) return fieldFailure("nextDue", dueProblem);
      const techProblem = await technicianProblem(tx, data.defaultTechnicianId, device.category);
      if (techProblem) return fieldFailure("defaultTechnicianId", techProblem);

      const oldItems = await readItems(tx, before.id);
      const items = data.items.map((item) => item.text);
      if (JSON.stringify(oldItems) !== JSON.stringify(items)) {
        await tx.delete(maintenancePlanItems).where(eq(maintenancePlanItems.planId, before.id));
        await insertItems(tx, before.id, items);
      }
      const [after] = await tx
        .update(maintenancePlans)
        .set({
          title: data.title,
          intervalValue: data.intervalValue,
          intervalUnit: data.intervalUnit,
          nextDue: data.nextDue,
          defaultTechnicianId: data.defaultTechnicianId,
        })
        .where(eq(maintenancePlans.id, before.id))
        .returning();
      await writeAudit(tx, {
        actorId: actor.id,
        action: "update",
        entityType: "maintenance_plan",
        entityId: after.id,
        entityLabel: after.title,
        before: planSnapshot(before, oldItems),
        after: planSnapshot(after, items),
      });
      return ok({ id: after.id });
    },
  });
}

/**
 * US-MP-01 AC3: nonaktifkan. WO terbuka tetap ada; Admin memutuskan sendiri lewat WO-nya.
 * Plan yang sudah nonaktif tidak diubah dan tidak dicatat lagi.
 */
export async function deactivatePlan(input: unknown): Promise<ActionResult<undefined>> {
  return adminMutation({
    schema: planIdSchema,
    input,
    revalidate: PLAN_PAGES,
    run: async (tx, data, actor) => {
      const before = await lockPlan(tx, data.id);
      if (!before) return fail("not_found", PLAN_NOT_FOUND_MESSAGE);
      if (!before.active) return ok(undefined);
      const items = await readItems(tx, before.id);
      const [after] = await tx
        .update(maintenancePlans)
        .set({ active: false })
        .where(eq(maintenancePlans.id, before.id))
        .returning();
      await writeAudit(tx, {
        actorId: actor.id,
        action: "update",
        entityType: "maintenance_plan",
        entityId: after.id,
        entityLabel: after.title,
        before: planSnapshot(before, items),
        after: planSnapshot(after, items),
      });
      return ok(undefined);
    },
  });
}

/**
 * US-MP-01 AC3: aktifkan kembali. Ditolak bila device Stok/Pensiun (BR-16); tenggat yang sudah
 * lewat dimajukan per interval (keputusan PR 9, P4). Hasil: tenggat berikutnya yang berlaku.
 */
export async function activatePlan(input: unknown): Promise<ActionResult<{ nextDue: string }>> {
  return adminMutation({
    schema: planIdSchema,
    input,
    revalidate: PLAN_PAGES,
    run: async (tx, data, actor) => {
      const current = await readPlan(tx, data.id);
      if (!current) return fail("not_found", PLAN_NOT_FOUND_MESSAGE);
      const device = await lockDevice(tx, current.deviceId);
      const before = await lockPlan(tx, data.id);
      if (!before || !device) return fail("not_found", PLAN_NOT_FOUND_MESSAGE);
      if (before.active) return ok({ nextDue: before.nextDue });

      const activation = planActivation({ ...before, deviceStatus: device.status }, todayWIB());
      if (!activation.ok) {
        return fail("conflict", activateBlockedMessage(device.name, device.status));
      }
      const items = await readItems(tx, before.id);
      const [after] = await tx
        .update(maintenancePlans)
        .set({ active: true, nextDue: activation.nextDue })
        .where(eq(maintenancePlans.id, before.id))
        .returning();
      await writeAudit(tx, {
        actorId: actor.id,
        action: "update",
        entityType: "maintenance_plan",
        entityId: after.id,
        entityLabel: after.title,
        before: planSnapshot(before, items),
        after: planSnapshot(after, items),
      });
      return ok({ nextDue: after.nextDue });
    },
  });
}

/** US-MP-01 AC4, BR-14: hapus permanen beserta checklist, hanya bila belum punya WO. */
export async function deletePlan(input: unknown): Promise<ActionResult<undefined>> {
  return adminMutation({
    schema: planIdSchema,
    input,
    revalidate: PLAN_PAGES,
    run: async (tx, data, actor) => {
      const before = await lockPlan(tx, data.id);
      if (!before) return fail("not_found", PLAN_NOT_FOUND_MESSAGE);
      const woCount = await planWorkOrderCount(tx, before.id);
      if (!canDeletePlan(woCount)) return fail("in_use", planHasWorkOrdersMessage(woCount));
      const items = await readItems(tx, before.id);
      await tx.delete(maintenancePlans).where(eq(maintenancePlans.id, before.id));
      await writeAudit(tx, {
        actorId: actor.id,
        action: "delete",
        entityType: "maintenance_plan",
        entityId: before.id,
        entityLabel: before.title,
        before: planSnapshot(before, items),
      });
      return ok(undefined);
    },
    // WO yang dibuat cron tepat saat plan dihapus: FK RESTRICT menolak, pesan sama.
    onConstraint: async (error, data) => {
      if (pgError(error)?.code !== PG_FOREIGN_KEY_VIOLATION) return null;
      const count = await planWorkOrderCount(getDb(), data.id);
      return fail("in_use", planHasWorkOrdersMessage(Math.max(count, 1)));
    },
  });
}

/**
 * KOM-36 di HAL-17 setelah device dipilih (US-IMP-02 AC3). Server action baca saja (pola
 * KOM-31, tech.md T4); hanya Admin karena form ini khusus Admin.
 */
export async function getPlanDeviceImpact(input: unknown): Promise<ActionResult<ImpactPanelData>> {
  const auth = await authorize("admin");
  if (!auth.ok) return fail(auth.code, auth.message);
  const parsed = planDeviceSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  return ok(await getImpactPanel(getDb(), parsed.data.deviceId));
}

/**
 * Data MOD-06 untuk menu baris HAL-16 (tinjauan preview PR 9: menu titik tiga seragam dengan
 * tabel lain). Server action baca saja, hanya Admin; dibaca saat item menu dipilih agar daftar
 * tidak menghitung dampak setiap baris. `today` WIB untuk kalimat tenggat yang dimajukan.
 */
export async function getPlanActionData(
  input: unknown,
): Promise<ActionResult<{ plan: PlanActionData; today: string }>> {
  const auth = await authorize("admin");
  if (!auth.ok) return fail(auth.code, auth.message);
  const parsed = planIdSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const plan = await getPlanDetail(getDb(), parsed.data.id);
  if (!plan) return fail("not_found", PLAN_NOT_FOUND_MESSAGE);
  return ok({ plan: planActionData(plan), today: todayWIB() });
}
