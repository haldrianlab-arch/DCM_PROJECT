"use server";

/**
 * Server action device (US-DEV-01 s.d. US-DEV-05, US-RAK-03 AC2). Urutan tech.md §7 lewat
 * `adminMutation`: hak akses → Zod → transaksi → aturan bisnis → writeAudit → revalidatePath.
 *
 * Aturan yang dijaga di sini:
 * - model dibaca `FOR SHARE` dan rack dikunci `FOR UPDATE` sebelum memeriksa posisi
 *   (tech.md §5.1, §7), lalu `checkPlacement` dengan device lain di rack (BR-01 s.d. BR-03);
 * - rack harus di room yang dipilih; Stok/Pensiun tanpa penempatan (BR-05);
 * - nama unik, serial unik bila diisi (US-DEV-01 AC3); asset tag dan model tidak berubah;
 * - pindah ke Stok/Pensiun: cable dilepas, plan dinonaktifkan, WO Terjadwal dibatalkan
 *   (US-DEV-03 AC3), ditolak bila ada WO Dikerjakan (AC5);
 * - hapus hanya bila belum pernah punya WO (BR-14, US-DEV-05); port, cable, dan maintenance
 *   plan ikut terhapus (keputusan PR 6).
 */
import { and, asc, count, eq, ne } from "drizzle-orm";

import {
  DEVICE_HAS_WORK_ORDERS_MESSAGE,
  DEVICE_NAME_DUPLICATE_MESSAGE,
  placementProblemMessage,
  RACK_OTHER_ROOM_MESSAGE,
  serialDuplicateMessage,
  statusLockedMessage,
} from "@/domain/device-messages";
import {
  deviceDeleteBlocked,
  leavesService,
  missingPlacementFields,
  normalizePlacement,
  statusChangeBlockers,
  type Placement,
} from "@/domain/device-rules";
import type { DeviceStatus } from "@/domain/enums";
import {
  changeDeviceStatusSchema,
  deleteDeviceSchema,
  deviceSchema,
  updateDeviceSchema,
} from "@/domain/schemas/devices";
import { authorize } from "@/server/authz";
import { writeAudit } from "@/server/audit";
import { getDb, type Tx } from "@/server/db/client";
import { constraintOf, PG_UNIQUE_VIOLATION, pgError } from "@/server/db/errors";
import {
  deviceFunctions,
  devices,
  maintenancePlans,
  ports,
  rooms,
  workOrders,
} from "@/server/db/schema";
import {
  checkRackPosition,
  deleteDeviceCables,
  inProgressWoNumbers,
  insertDeviceWithPorts,
  leaveService,
  lockRacks,
  readModelShared,
  type DeviceRow,
} from "@/server/devices";
import { deviceActionData, getDeviceDetail, type DeviceActionData } from "@/server/queries/devices";
import { adminMutation, duplicate, type RevalidateTarget } from "./mutation";
import { fail, ok, validationFailure, type ActionFailure, type ActionResult } from "./result";

type Reader = Pick<Tx, "select">;

/** Device tampil di daftar dan detail device, lokasi, detail rack, dan katalog (jumlah device). */
const DEVICE_PAGES: readonly RevalidateTarget[] = [
  "/devices",
  ["/devices/[id]", "page"],
  "/locations",
  ["/racks/[id]", "page"],
  "/models",
  ["/models/[id]", "page"],
  "/device-functions",
];

const DEVICE_NOT_FOUND = "Device tidak ditemukan. Muat ulang halaman.";

async function nameTaken(db: Reader, name: string, exceptId?: string) {
  const [row] = await db
    .select({ id: devices.id })
    .from(devices)
    .where(and(eq(devices.name, name), exceptId ? ne(devices.id, exceptId) : undefined));
  return !!row;
}

/** Device lain yang sudah memakai serial ini (untuk pesan yang menyebut namanya). */
async function serialOwner(db: Reader, serial: string | null, exceptId?: string) {
  if (!serial) return null;
  const [row] = await db
    .select({ name: devices.name })
    .from(devices)
    .where(and(eq(devices.serial, serial), exceptId ? ne(devices.id, exceptId) : undefined));
  return row?.name ?? null;
}

/** Nama atau serial ganda yang lolos pemeriksaan karena dua Admin menyimpan bersamaan. */
async function onDeviceConstraint(error: unknown, data: { serial: string | null }) {
  if (pgError(error)?.code !== PG_UNIQUE_VIOLATION) return null;
  const constraint = constraintOf(error);
  if (constraint === "devices_serial_unique") {
    const message = serialDuplicateMessage((await serialOwner(getDb(), data.serial)) ?? undefined);
    return duplicate(message, "serial");
  }
  if (constraint === "devices_name_unique") return duplicate(DEVICE_NAME_DUPLICATE_MESSAGE);
  return null;
}

type DeviceFields = {
  name: string;
  functionId: string;
  serial: string | null;
  status: DeviceStatus;
  roomId: string | null;
  rackId: string | null;
  face: "front" | "rear" | null;
  positionU: number | null;
  purchaseDate: string | null;
  vendor: string | null;
  warrantyEnd: string | null;
};

/**
 * Pemeriksaan bersama tambah dan ubah: device function, kolom penempatan, room, rack, posisi
 * (dengan rack terkunci), nama, dan serial. Hasil = penempatan yang disimpan, atau penolakan.
 */
async function validateDevice(
  tx: Tx,
  data: DeviceFields,
  model: { heightU: number; fullDepth: boolean },
  existing?: DeviceRow,
): Promise<{ ok: true; placement: Placement } | ActionFailure> {
  const [fn] = await tx
    .select({ id: deviceFunctions.id })
    .from(deviceFunctions)
    .where(eq(deviceFunctions.id, data.functionId));
  if (!fn) {
    const message = "Device function tidak ditemukan. Muat ulang halaman.";
    return fail("not_found", message, { functionId: message });
  }

  const requested: Placement = {
    roomId: data.roomId,
    rackId: data.rackId,
    face: data.face,
    positionU: data.positionU,
  };
  const missing = missingPlacementFields(data.status, requested, model.heightU);
  if (Object.keys(missing).length > 0) {
    return fail("validation", "Periksa kembali isian yang ditandai.", missing);
  }
  const placement = normalizePlacement(data.status, requested, model.heightU);

  // Rack lama ikut dikunci saat device pindah rack (tech.md §5.1).
  const locked = await lockRacks(tx, [placement.rackId, existing?.rackId ?? null]);
  if (placement.rackId) {
    const rack = locked.get(placement.rackId);
    if (!rack) {
      const message = "Rack tidak ditemukan. Muat ulang halaman.";
      return fail("not_found", message, { rackId: message });
    }
    if (rack.roomId !== placement.roomId) {
      return fail("validation", RACK_OTHER_ROOM_MESSAGE, { rackId: RACK_OTHER_ROOM_MESSAGE });
    }
    if (placement.positionU !== null && placement.face !== null) {
      const candidate = {
        positionU: placement.positionU,
        face: placement.face,
        heightU: model.heightU,
        fullDepth: model.fullDepth,
      };
      const { check, collidingNames } = await checkRackPosition(tx, rack, candidate, existing?.id);
      if (!check.ok) {
        const message = placementProblemMessage(check.reason, {
          positionU: placement.positionU,
          heightU: model.heightU,
          rackHeightU: rack.heightU,
          collidingNames,
        });
        return fail("validation", message, { positionU: message });
      }
    }
  } else if (placement.roomId) {
    const [room] = await tx
      .select({ id: rooms.id })
      .from(rooms)
      .where(eq(rooms.id, placement.roomId));
    if (!room) {
      const message = "Room tidak ditemukan. Muat ulang halaman.";
      return fail("not_found", message, { roomId: message });
    }
  }

  if (await nameTaken(tx, data.name, existing?.id)) return duplicate(DEVICE_NAME_DUPLICATE_MESSAGE);
  const owner = await serialOwner(tx, data.serial, existing?.id);
  if (owner) return duplicate(serialDuplicateMessage(owner), "serial");

  return { ok: true, placement };
}

const columnsOf = (data: DeviceFields, placement: Placement) => ({
  name: data.name,
  functionId: data.functionId,
  serial: data.serial,
  status: data.status,
  ...placement,
  purchaseDate: data.purchaseDate,
  vendor: data.vendor,
  warrantyEnd: data.warrantyEnd,
});

/** US-DEV-01, US-DEV-02: tambah device dari model; port tersalin otomatis. */
export async function createDevice(input: unknown): Promise<ActionResult<{ id: string }>> {
  return adminMutation({
    schema: deviceSchema,
    input,
    revalidate: DEVICE_PAGES,
    run: async (tx, data, user) => {
      const model = await readModelShared(tx, data.modelId);
      if (!model) {
        const message = "Model tidak ditemukan. Muat ulang halaman.";
        return fail("not_found", message, { modelId: message });
      }
      const checked = await validateDevice(tx, data, model);
      if (!checked.ok) return checked;
      const { device, ports: created } = await insertDeviceWithPorts(tx, {
        ...columnsOf(data, checked.placement),
        modelId: model.id,
      });
      await writeAudit(tx, {
        actorId: user.id,
        action: "create",
        entityType: "device",
        entityId: device.id,
        entityLabel: device.name,
        after: { ...device, ports: created.map((port) => port.name) },
      });
      return ok({ id: device.id });
    },
    onConstraint: onDeviceConstraint,
  });
}

/** Device dikunci untuk diubah; `null` bila tidak ada. */
async function lockDevice(tx: Tx, id: string) {
  const [row] = await tx.select().from(devices).where(eq(devices.id, id)).for("update");
  return row ?? null;
}

/** US-DEV-03 AC5: status tidak boleh berubah selama ada WO Dikerjakan. */
async function statusLock(tx: Tx, before: DeviceRow, to: DeviceStatus) {
  const blockers = statusChangeBlockers(
    before.status,
    to,
    await inProgressWoNumbers(tx, before.id),
  );
  if (blockers.length === 0) return null;
  const message = statusLockedMessage(blockers);
  return fail("conflict", message, { status: message });
}

/**
 * US-DEV-02 AC9, US-DEV-03: ubah device (nama, device function, serial, status, penempatan,
 * pembelian). Model dan asset tag tidak dapat diubah.
 */
export async function updateDevice(input: unknown): Promise<ActionResult<{ id: string }>> {
  return adminMutation({
    schema: updateDeviceSchema,
    input,
    revalidate: DEVICE_PAGES,
    run: async (tx, data, user) => {
      const before = await lockDevice(tx, data.id);
      if (!before) return fail("not_found", DEVICE_NOT_FOUND);
      const locked = await statusLock(tx, before, data.status);
      if (locked) return locked;
      const model = await readModelShared(tx, before.modelId);
      if (!model) return fail("not_found", DEVICE_NOT_FOUND);

      const checked = await validateDevice(tx, data, model, before);
      if (!checked.ok) return checked;
      if (leavesService(before.status, data.status)) {
        await leaveService(tx, before.id, data.status as "stock" | "retired", user.id, new Date());
      }
      const [after] = await tx
        .update(devices)
        .set(columnsOf(data, checked.placement))
        .where(eq(devices.id, before.id))
        .returning();
      await writeAudit(tx, {
        actorId: user.id,
        action: "update",
        entityType: "device",
        entityId: after.id,
        entityLabel: after.name,
        before,
        after,
      });
      return ok({ id: after.id });
    },
    onConstraint: onDeviceConstraint,
  });
}

/** US-DEV-03 AC3: "Pindah ke stok" dan "Pensiunkan" dari HAL-10. */
export async function changeDeviceStatus(input: unknown): Promise<ActionResult<undefined>> {
  return adminMutation({
    schema: changeDeviceStatusSchema,
    input,
    revalidate: DEVICE_PAGES,
    run: async (tx, data, user) => {
      const before = await lockDevice(tx, data.id);
      if (!before) return fail("not_found", DEVICE_NOT_FOUND);
      if (before.status === data.status) return ok(undefined);
      const locked = await statusLock(tx, before, data.status);
      if (locked) return locked;
      await lockRacks(tx, [before.rackId]);
      await leaveService(tx, before.id, data.status, user.id, new Date());
      const [after] = await tx
        .update(devices)
        .set({ status: data.status, roomId: null, rackId: null, face: null, positionU: null })
        .where(eq(devices.id, before.id))
        .returning();
      await writeAudit(tx, {
        actorId: user.id,
        action: "update",
        entityType: "device",
        entityId: after.id,
        entityLabel: after.name,
        before,
        after,
      });
      return ok(undefined);
    },
  });
}

/**
 * US-DEV-05: hapus device yang salah input. Ditolak bila sudah punya riwayat WO (AC2, BR-14).
 * Bila boleh: cable dilepas, maintenance plan (tanpa riwayat WO) dihapus, lalu device dihapus
 * beserta port-nya (CASCADE). Audit satu baris per cable, plan, dan device.
 */
export async function deleteDevice(input: unknown): Promise<ActionResult<undefined>> {
  return adminMutation({
    schema: deleteDeviceSchema,
    input,
    revalidate: DEVICE_PAGES,
    run: async (tx, data, user) => {
      const before = await lockDevice(tx, data.id);
      if (!before) return fail("not_found", DEVICE_NOT_FOUND);
      const [wo] = await tx
        .select({ n: count() })
        .from(workOrders)
        .where(eq(workOrders.deviceId, before.id));
      if (deviceDeleteBlocked(wo?.n ?? 0)) {
        return fail("in_use", DEVICE_HAS_WORK_ORDERS_MESSAGE);
      }

      await deleteDeviceCables(tx, before.id, user.id);
      const plans = await tx
        .delete(maintenancePlans)
        .where(eq(maintenancePlans.deviceId, before.id))
        .returning();
      for (const plan of plans) {
        await writeAudit(tx, {
          actorId: user.id,
          action: "delete",
          entityType: "maintenance_plan",
          entityId: plan.id,
          entityLabel: plan.title,
          before: plan,
        });
      }
      const devicePorts = await tx
        .select({ name: ports.name })
        .from(ports)
        .where(eq(ports.deviceId, before.id))
        .orderBy(asc(ports.position));
      await tx.delete(devices).where(eq(devices.id, before.id));
      await writeAudit(tx, {
        actorId: user.id,
        action: "delete",
        entityType: "device",
        entityId: before.id,
        entityLabel: before.name,
        before: { ...before, ports: devicePorts.map((port) => port.name) },
      });
      return ok(undefined);
    },
  });
}

/**
 * Data MOD-06 untuk menu baris HAL-08 (tinjauan preview PR 9: menu titik tiga seragam dengan
 * tabel lain). Server action baca saja, hanya Admin; dibaca saat item menu dipilih agar daftar
 * tidak menghitung dampak setiap baris.
 */
export async function getDeviceActionData(input: unknown): Promise<ActionResult<DeviceActionData>> {
  const auth = await authorize("admin");
  if (!auth.ok) return fail(auth.code, auth.message);
  const parsed = deleteDeviceSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const device = await getDeviceDetail(getDb(), parsed.data.id);
  if (!device) return fail("not_found", DEVICE_NOT_FOUND);
  return ok(deviceActionData(device));
}
