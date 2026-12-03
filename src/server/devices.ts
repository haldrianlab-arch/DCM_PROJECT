/**
 * Penulisan device yang dipakai bersama server action (`actions/devices.ts`) dan seed
 * (tech.md §11: seed memakai fungsi yang sama agar data demo juga lolos aturan bisnis).
 * Bukan "use server": fungsi di sini tidak boleh bisa dipanggil langsung dari browser.
 *
 * Semua fungsi menerima `tx` dari transaksi pemanggil, sehingga asset tag, port, cable,
 * maintenance plan, WO, dan audit berhasil atau batal bersama.
 */
import { and, asc, eq, inArray, ne, or, sql } from "drizzle-orm";

import { addInterval } from "@/domain/dates";
import { leaveServiceCancelReason, type LeaveTarget } from "@/domain/device-messages";
import { checkPlacement, type PlacedOccupant, type PlacementCheck } from "@/domain/rack-placement";
import { writeAudit } from "@/server/audit";
import { nextAssetTag } from "@/server/counters";
import type { Tx } from "@/server/db/client";
import {
  cables,
  devices,
  maintenancePlans,
  models,
  ports,
  portTemplates,
  racks,
  workOrders,
} from "@/server/db/schema";

type Reader = Pick<Tx, "select">;
export type DeviceRow = typeof devices.$inferSelect;
export type NewDeviceValues = Omit<
  typeof devices.$inferInsert,
  "id" | "assetTag" | "createdAt" | "updatedAt"
>;

type PortTemplateRow = typeof portTemplates.$inferSelect;

/**
 * Port device salinan port template modelnya (US-DEV-01 AC1, BR-20): nama, jenis, konektor,
 * uplink, dan urutan sama; `is_manual = false`. Setelah itu port device tidak terhubung lagi
 * dengan port template (US-CAT-02 AC4). Dipakai form device dan seed.
 */
export function portsFromTemplates(deviceId: string, templates: readonly PortTemplateRow[]) {
  return [...templates]
    .sort((a, b) => a.position - b.position)
    .map((template) => ({
      deviceId,
      name: template.name,
      kind: template.kind,
      connector: template.connector,
      isUplink: template.isUplink,
      isManual: false,
      position: template.position,
    }));
}

/** Buat device dengan asset tag berikutnya (BR-07, lewat `counters.ts`) beserta port-nya. */
export async function insertDeviceWithPorts(tx: Tx, values: NewDeviceValues) {
  const assetTag = await nextAssetTag(tx);
  const [device] = await tx
    .insert(devices)
    .values({ ...values, assetTag })
    .returning();
  const templates = await tx
    .select()
    .from(portTemplates)
    .where(eq(portTemplates.modelId, values.modelId));
  const created =
    templates.length === 0
      ? []
      : await tx.insert(ports).values(portsFromTemplates(device.id, templates)).returning();
  return { device, ports: created };
}

/** Model device dibaca dengan `FOR SHARE`: perubahan tinggi model menunggu (tech.md §7). */
export async function readModelShared(tx: Tx, modelId: string) {
  const [model] = await tx.select().from(models).where(eq(models.id, modelId)).for("share");
  return model ?? null;
}

/**
 * Kunci baris rack (`FOR UPDATE`) sebelum memeriksa posisi (tech.md §5.1), agar dua Admin yang
 * memasang device ke rack yang sama tidak lolos berdua. Beberapa rack dikunci berurutan id,
 * sehingga dua transaksi yang memindah device antar-rack tidak saling menunggu (deadlock).
 */
export async function lockRacks(tx: Tx, rackIds: readonly (string | null)[]) {
  const ids = [...new Set(rackIds.filter((id): id is string => !!id))].sort();
  const locked = new Map<string, typeof racks.$inferSelect>();
  for (const id of ids) {
    const [rack] = await tx.select().from(racks).where(eq(racks.id, id)).for("update");
    if (rack) locked.set(id, rack);
  }
  return locked;
}

/** Device lain yang menempati U di rack (bukan 0U), untuk `checkPlacement`. */
export async function rackOccupantsExcept(
  db: Reader,
  rackId: string,
  exceptDeviceId?: string,
): Promise<(PlacedOccupant & { name: string })[]> {
  const rows = await db
    .select({
      deviceId: devices.id,
      name: devices.name,
      positionU: devices.positionU,
      face: devices.face,
      heightU: models.heightU,
      fullDepth: models.fullDepth,
    })
    .from(devices)
    .innerJoin(models, eq(models.id, devices.modelId))
    .where(
      and(eq(devices.rackId, rackId), exceptDeviceId ? ne(devices.id, exceptDeviceId) : undefined),
    );
  return rows.flatMap((row) =>
    row.positionU !== null && row.face !== null && row.heightU > 0
      ? [{ ...row, positionU: row.positionU, face: row.face }]
      : [],
  );
}

/** Periksa posisi kandidat terhadap device lain di rack, beserta nama device yang bertabrakan. */
export async function checkRackPosition(
  tx: Tx,
  rack: { id: string; heightU: number },
  candidate: { positionU: number; heightU: number; fullDepth: boolean; face: "front" | "rear" },
  exceptDeviceId?: string,
): Promise<{ check: PlacementCheck; collidingNames: string[] }> {
  const others = await rackOccupantsExcept(tx, rack.id, exceptDeviceId);
  const check = checkPlacement(rack.heightU, candidate, others);
  const names = new Map(others.map((other) => [other.deviceId, other.name]));
  const collidingNames = check.ok
    ? []
    : check.withDeviceIds.map((id) => names.get(id) ?? id).sort((a, b) => a.localeCompare(b));
  return { check, collidingNames };
}

/** Port milik device. */
function devicePortIds(deviceId: string) {
  return sql`(select ${ports.id} from ${ports} where ${ports.deviceId} = ${deviceId})`;
}

/** Cable yang salah satu ujungnya port device ini (A atau B, risiko R4). */
export function deviceCablesWhere(deviceId: string) {
  return or(
    inArray(cables.portAId, devicePortIds(deviceId)),
    inArray(cables.portBId, devicePortIds(deviceId)),
  );
}

/** Nomor WO Dikerjakan milik device (US-DEV-03 AC5, BR-16). */
export async function inProgressWoNumbers(db: Reader, deviceId: string): Promise<string[]> {
  const rows = await db
    .select({ number: workOrders.number })
    .from(workOrders)
    .where(and(eq(workOrders.deviceId, deviceId), eq(workOrders.status, "in_progress")))
    .orderBy(asc(workOrders.number));
  return rows.map((row) => row.number);
}

/** Hapus cable device dengan satu baris audit per cable. */
export async function deleteDeviceCables(tx: Tx, deviceId: string, actorId: string | null) {
  const removed = await tx.delete(cables).where(deviceCablesWhere(deviceId)).returning();
  for (const cable of removed) {
    await writeAudit(tx, {
      actorId,
      action: "delete",
      entityType: "cable",
      entityId: cable.id,
      entityLabel: cable.label,
      before: cable,
    });
  }
  return removed.length;
}

export type LeaveServiceResult = {
  cables: number;
  deactivatedPlans: number;
  cancelledWos: string[];
};

/**
 * Dampak device keluar dari layanan (US-DEV-03 AC3, tech.md §5.3), di transaksi pemanggil:
 * 1. cable device dilepas (dihapus);
 * 2. WO Terjadwal dibatalkan dengan alasan "Device dipindah ke status Stok/Pensiun"; untuk
 *    WO preventif, tenggat berikutnya maintenance plan = tenggat WO + interval (BR-09);
 * 3. maintenance plan aktif dinonaktifkan.
 * Setiap perubahan punya baris audit. Penempatan dikosongkan oleh pemanggil saat menyimpan
 * device (BR-05). WO Dikerjakan harus sudah ditolak sebelumnya (AC5).
 */
export async function leaveService(
  tx: Tx,
  deviceId: string,
  to: LeaveTarget,
  actorId: string | null,
  now: Date,
): Promise<LeaveServiceResult> {
  const cableCount = await deleteDeviceCables(tx, deviceId, actorId);

  const scheduled = await tx
    .select()
    .from(workOrders)
    .where(and(eq(workOrders.deviceId, deviceId), eq(workOrders.status, "scheduled")))
    .orderBy(asc(workOrders.number))
    .for("update");
  const plans = await tx
    .select()
    .from(maintenancePlans)
    .where(eq(maintenancePlans.deviceId, deviceId))
    .orderBy(asc(maintenancePlans.title))
    .for("update");
  const nextDue = new Map<string, string>();

  for (const wo of scheduled) {
    const [after] = await tx
      .update(workOrders)
      .set({ status: "cancelled", cancelReason: leaveServiceCancelReason(to), cancelledAt: now })
      .where(eq(workOrders.id, wo.id))
      .returning();
    await writeAudit(tx, {
      actorId,
      action: "wo_cancel",
      entityType: "work_order",
      entityId: wo.id,
      entityLabel: wo.number,
      before: wo,
      after,
    });
    const plan = wo.planId ? plans.find((p) => p.id === wo.planId) : undefined;
    if (plan) nextDue.set(plan.id, addInterval(wo.due, plan.intervalValue, plan.intervalUnit));
  }

  let deactivated = 0;
  for (const plan of plans) {
    const due = nextDue.get(plan.id);
    if (!plan.active && !due) continue;
    const [after] = await tx
      .update(maintenancePlans)
      .set({ active: false, ...(due ? { nextDue: due } : {}) })
      .where(eq(maintenancePlans.id, plan.id))
      .returning();
    if (plan.active) deactivated++;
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

  return {
    cables: cableCount,
    deactivatedPlans: deactivated,
    cancelledWos: scheduled.map((wo) => wo.number),
  };
}
