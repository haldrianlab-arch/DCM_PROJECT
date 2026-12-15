"use server";

/**
 * Server action cable (US-CAB-01, US-CAB-02). Urutan tech.md §7 lewat `adminMutation`:
 * hak akses → Zod → transaksi → aturan bisnis → writeAudit → revalidatePath.
 *
 * Aturan yang dijaga di sini:
 * - device kedua ujung dikunci `FOR SHARE` (pindah status device menunggu, sehingga cable tidak
 *   lolos ke device yang sedang dipindah ke Stok/Pensiun), lalu kedua port dikunci `FOR UPDATE`
 *   berurutan id (TR5: dua Admin yang menyambung port yang sama bergiliran);
 * - port belum dipakai cable lain di kolom A **maupun** B (US-CAB-01 AC2), jenis cocok (AC3,
 *   AC4, BR-06), device berbeda (AC5), device Aktif/Maintenance (AC7), tipe cocok (AC8),
 *   label unik (AC6), lewat `checkCableEnds` yang sama dengan form;
 * - cable daya disimpan dengan port A = outlet dan port B = inlet (T8, `orientCable`).
 * Constraint unik `label`, `port_a_id`, dan `port_b_id` tetap pengaman terakhir.
 */
import { and, eq, inArray, ne, or } from "drizzle-orm";

import {
  CABLE_NOT_FOUND_MESSAGE,
  cableEndText,
  cableLabelDuplicateMessage,
  cableProblemFieldErrors,
  PORT_NOT_FOUND_MESSAGE,
} from "@/domain/cable-messages";
import { checkCableEnds, orientCable, type CableEnd } from "@/domain/cable-rules";
import {
  cableSchema,
  deleteCableSchema,
  updateCableSchema,
  type CableInput,
} from "@/domain/schemas/cables";
import { writeAudit } from "@/server/audit";
import type { Tx } from "@/server/db/client";
import { constraintOf, PG_UNIQUE_VIOLATION, pgError } from "@/server/db/errors";
import { cables, devices, ports } from "@/server/db/schema";
import { adminMutation, duplicate, type RevalidateTarget } from "./mutation";
import { fail, ok, type ActionFailure, type ActionResult } from "./result";

/** Cable tampil di daftar cable dan detail kedua device (kolom sambungan dan panel dampak). */
const CABLE_PAGES: readonly RevalidateTarget[] = ["/cables", ["/devices/[id]", "page"]];

const PORT_TAKEN_MESSAGE = "Port sudah tersambung cable lain. Pilih port lain.";

type CableRow = typeof cables.$inferSelect;
type LockedEnd = CableEnd & { connector: string | null };

/** Device pemilik port, dikunci `FOR SHARE` berurutan id. */
async function lockPortDevices(tx: Tx, portIds: readonly string[]) {
  const owners = await tx
    .select({ deviceId: ports.deviceId })
    .from(ports)
    .where(inArray(ports.id, [...portIds]));
  const ids = [...new Set(owners.map((owner) => owner.deviceId))].sort();
  for (const id of ids) {
    await tx.select({ id: devices.id }).from(devices).where(eq(devices.id, id)).for("share");
  }
}

/**
 * Kedua ujung cable setelah dikunci, beserta label cable lain yang sudah memakai port itu
 * (kolom A atau B, kecuali `exceptCableId`). `null` bila port tidak ditemukan.
 */
async function lockEnds(
  tx: Tx,
  portIds: readonly [string, string],
  exceptCableId?: string,
): Promise<[LockedEnd | null, LockedEnd | null]> {
  for (const id of [...new Set(portIds)].sort()) {
    await tx.select({ id: ports.id }).from(ports).where(eq(ports.id, id)).for("update");
  }
  const rows = await tx
    .select({
      portId: ports.id,
      portName: ports.name,
      kind: ports.kind,
      connector: ports.connector,
      deviceId: devices.id,
      deviceName: devices.name,
      deviceStatus: devices.status,
    })
    .from(ports)
    .innerJoin(devices, eq(devices.id, ports.deviceId))
    .where(inArray(ports.id, [...portIds]));
  const used = await tx
    .select({ label: cables.label, a: cables.portAId, b: cables.portBId })
    .from(cables)
    .where(
      and(
        or(inArray(cables.portAId, [...portIds]), inArray(cables.portBId, [...portIds])),
        exceptCableId ? ne(cables.id, exceptCableId) : undefined,
      ),
    );
  const end = (portId: string): LockedEnd | null => {
    const row = rows.find((r) => r.portId === portId);
    if (!row) return null;
    const cable = used.find((c) => c.a === portId || c.b === portId);
    return { ...row, usedByCable: cable?.label ?? null };
  };
  return [end(portIds[0]), end(portIds[1])];
}

async function labelTaken(tx: Tx, label: string, exceptId?: string) {
  const [row] = await tx
    .select({ id: cables.id })
    .from(cables)
    .where(and(eq(cables.label, label), exceptId ? ne(cables.id, exceptId) : undefined));
  return !!row;
}

/**
 * Pemeriksaan bersama tambah dan ubah (dengan device dan port sudah dikunci). Hasil = kedua
 * ujung dalam urutan simpan (T8), atau penolakan.
 */
async function validateCable(
  tx: Tx,
  data: CableInput,
  exceptId?: string,
): Promise<{ ok: true; a: LockedEnd; b: LockedEnd } | ActionFailure> {
  const [endA, endB] = await lockEnds(tx, [data.portAId, data.portBId], exceptId);
  if (!endA || !endB) {
    const field = endA ? "portBId" : "portAId";
    return fail("not_found", PORT_NOT_FOUND_MESSAGE, { [field]: PORT_NOT_FOUND_MESSAGE });
  }
  const problems = checkCableEnds(endA, endB, data.type);
  if (problems.length > 0) {
    const conflict = problems.some((p) => p.code === "port_in_use");
    return fail(
      conflict ? "conflict" : "validation",
      "Periksa kembali isian yang ditandai.",
      cableProblemFieldErrors(problems),
    );
  }
  if (await labelTaken(tx, data.label, exceptId)) {
    return duplicate(cableLabelDuplicateMessage(data.label), "label");
  }
  const [a, b] = orientCable(endA, endB);
  return { ok: true, a, b };
}

/** Isi kolom `before`/`after` audit: atribut dan kedua ujung dalam bentuk terbaca. */
function cableSnapshot(cable: CableRow, a: LockedEnd, b: LockedEnd) {
  return {
    label: cable.label,
    type: cable.type,
    color: cable.color,
    lengthM: cable.lengthM,
    portAId: cable.portAId,
    portBId: cable.portBId,
    endA: cableEndText(a.deviceName, a.portName),
    endB: cableEndText(b.deviceName, b.portName),
  };
}

/** Ujung cable lama untuk audit `before` (tanpa kunci; cable sudah dikunci pemanggil). */
async function storedEnds(tx: Tx, cable: CableRow) {
  const rows = await tx
    .select({
      portId: ports.id,
      portName: ports.name,
      kind: ports.kind,
      connector: ports.connector,
      deviceId: devices.id,
      deviceName: devices.name,
      deviceStatus: devices.status,
    })
    .from(ports)
    .innerJoin(devices, eq(devices.id, ports.deviceId))
    .where(inArray(ports.id, [cable.portAId, cable.portBId]));
  const end = (id: string) => ({ ...rows.find((r) => r.portId === id)!, usedByCable: null });
  return [end(cable.portAId), end(cable.portBId)] as const;
}

/** Label atau port ganda yang lolos pemeriksaan karena dua Admin menyimpan bersamaan. */
async function onCableConstraint(error: unknown, data: { label: string }) {
  if (pgError(error)?.code !== PG_UNIQUE_VIOLATION) return null;
  const constraint = constraintOf(error);
  if (constraint === "cables_label_unique") {
    return duplicate(cableLabelDuplicateMessage(data.label), "label");
  }
  if (constraint === "cables_port_a_unique" || constraint === "cables_port_b_unique") {
    return fail("conflict", PORT_TAKEN_MESSAGE, {
      portAId: PORT_TAKEN_MESSAGE,
      portBId: PORT_TAKEN_MESSAGE,
    });
  }
  return null;
}

const columnsOf = (data: CableInput, a: LockedEnd, b: LockedEnd) => ({
  label: data.label,
  type: data.type,
  color: data.color,
  lengthM: data.lengthM,
  portAId: a.portId,
  portBId: b.portId,
});

/** US-CAB-01: sambungkan dua port dengan cable. */
export async function createCable(input: unknown): Promise<ActionResult<{ id: string }>> {
  return adminMutation({
    schema: cableSchema,
    input,
    revalidate: CABLE_PAGES,
    run: async (tx, data, user) => {
      await lockPortDevices(tx, [data.portAId, data.portBId]);
      const checked = await validateCable(tx, data);
      if (!checked.ok) return checked;
      const [cable] = await tx
        .insert(cables)
        .values(columnsOf(data, checked.a, checked.b))
        .returning();
      await writeAudit(tx, {
        actorId: user.id,
        action: "create",
        entityType: "cable",
        entityId: cable.id,
        entityLabel: cable.label,
        after: cableSnapshot(cable, checked.a, checked.b),
      });
      return ok({ id: cable.id });
    },
    onConstraint: onCableConstraint,
  });
}

/** Baca cable tanpa kunci; `null` bila tidak ada. */
async function readCable(tx: Tx, id: string) {
  const [row] = await tx.select().from(cables).where(eq(cables.id, id));
  return row ?? null;
}

/** Cable dikunci setelah device-nya dikunci (urutan device → cable, sama dengan hapus device). */
async function lockCable(tx: Tx, id: string) {
  const [row] = await tx.select().from(cables).where(eq(cables.id, id)).for("update");
  return row ?? null;
}

/** US-CAB-02 AC1: ubah atribut atau ujung cable; aturan US-CAB-01 tetap berlaku. */
export async function updateCable(input: unknown): Promise<ActionResult<{ id: string }>> {
  return adminMutation({
    schema: updateCableSchema,
    input,
    revalidate: CABLE_PAGES,
    run: async (tx, data, user) => {
      const current = await readCable(tx, data.id);
      if (!current) return fail("not_found", CABLE_NOT_FOUND_MESSAGE);
      await lockPortDevices(tx, [current.portAId, current.portBId, data.portAId, data.portBId]);
      const before = await lockCable(tx, data.id);
      if (!before) return fail("not_found", CABLE_NOT_FOUND_MESSAGE);
      const [oldA, oldB] = await storedEnds(tx, before);

      const checked = await validateCable(tx, data, before.id);
      if (!checked.ok) return checked;
      const [after] = await tx
        .update(cables)
        .set(columnsOf(data, checked.a, checked.b))
        .where(eq(cables.id, before.id))
        .returning();
      await writeAudit(tx, {
        actorId: user.id,
        action: "update",
        entityType: "cable",
        entityId: after.id,
        entityLabel: after.label,
        before: cableSnapshot(before, oldA, oldB),
        after: cableSnapshot(after, checked.a, checked.b),
      });
      return ok({ id: after.id });
    },
    onConstraint: onCableConstraint,
  });
}

/** US-CAB-02 AC2: lepas cable; kedua port kembali kosong. */
export async function deleteCable(input: unknown): Promise<ActionResult<undefined>> {
  return adminMutation({
    schema: deleteCableSchema,
    input,
    revalidate: CABLE_PAGES,
    run: async (tx, data, user) => {
      const current = await readCable(tx, data.id);
      if (!current) return fail("not_found", CABLE_NOT_FOUND_MESSAGE);
      await lockPortDevices(tx, [current.portAId, current.portBId]);
      const before = await lockCable(tx, data.id);
      if (!before) return fail("not_found", CABLE_NOT_FOUND_MESSAGE);
      const [endA, endB] = await storedEnds(tx, before);
      await tx.delete(cables).where(eq(cables.id, before.id));
      await writeAudit(tx, {
        actorId: user.id,
        action: "delete",
        entityType: "cable",
        entityId: before.id,
        entityLabel: before.label,
        before: cableSnapshot(before, endA, endB),
      });
      return ok(undefined);
    },
  });
}
