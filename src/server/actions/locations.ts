"use server";

/**
 * Server action site, room, dan rack (US-LOC-01, US-RAK-01, US-RAK-03). Setiap action
 * mengikuti urutan tech.md §7:
 *   1. authorize("admin")   hak akses dicek di server (US-AUTH-03 AC1)
 *   2. validasi Zod         skema yang sama dengan form
 *   3. db.transaction       semua perubahan berhasil atau batal bersama
 *   4. aturan bisnis        nama unik, master data yang masih dipakai (BR-14), tinggi rack
 *   5. writeAudit           di transaksi yang sama (US-AUD-01 AC1)
 *   6. revalidatePath       halaman menampilkan data terbaru
 * Kesalahan user dikembalikan sebagai `{ ok: false, ... }`, bukan dilempar.
 */
import { and, count, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { z } from "zod";

import {
  deleteBlockedMessage,
  duplicateNameMessage,
  rackTooShortMessage,
  type LocationContents,
  type LocationKind,
} from "@/domain/location-messages";
import { highestOccupiedU } from "@/domain/rack-placement";
import {
  deleteLocationSchema,
  rackSchema,
  roomSchema,
  siteSchema,
  updateRackSchema,
  updateRoomSchema,
  updateSiteSchema,
} from "@/domain/schemas/locations";
import { writeAudit } from "@/server/audit";
import { authorize, type AppUser } from "@/server/authz";
import { getDb, type Tx } from "@/server/db/client";
import { PG_FOREIGN_KEY_VIOLATION, PG_UNIQUE_VIOLATION, pgError } from "@/server/db/errors";
import { devices, models, racks, rooms, sites } from "@/server/db/schema";
import { fail, ok, validationFailure, type ActionFailure, type ActionResult } from "./result";

type Created = ActionResult<{ id: string }>;
type Done = ActionResult<undefined>;
type Reader = Pick<Tx, "select">;

const NOT_FOUND = {
  site: "Site tidak ditemukan. Muat ulang halaman.",
  room: "Room tidak ditemukan. Muat ulang halaman.",
  rack: "Rack tidak ditemukan. Muat ulang halaman.",
} satisfies Record<LocationKind, string>;

/**
 * Langkah 1-3 dan 6 bersama: hak akses, validasi, `run` di dalam satu transaksi, lalu
 * segarkan halaman. `onConstraint` mengubah pelanggaran constraint database (terjadi bila dua
 * Admin menyimpan bersamaan) menjadi pesan yang sama dengan pemeriksaan di `run`.
 */
async function adminMutation<S extends z.ZodType, T>(
  schema: S,
  input: unknown,
  run: (tx: Tx, data: z.output<S>, user: AppUser) => Promise<ActionResult<T>>,
  onConstraint: (error: unknown, data: z.output<S>) => Promise<ActionFailure | null>,
): Promise<ActionResult<T>> {
  const auth = await authorize("admin");
  if (!auth.ok) return fail(auth.code, auth.message);

  const parsed = schema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  try {
    const result = await getDb().transaction((tx) => run(tx, parsed.data, auth.user));
    if (result.ok) {
      revalidatePath("/locations");
      revalidatePath("/racks/[id]", "page");
    }
    return result;
  } catch (error) {
    const mapped = await onConstraint(error, parsed.data);
    if (mapped) return mapped;
    throw error;
  }
}

function duplicate(message: string): ActionFailure {
  return fail("conflict", message, { name: message });
}

/** Nama ganda yang lolos pemeriksaan karena balapan: pesan yang sama dengan pemeriksaan. */
function onDuplicate<D>(message: (data: D) => Promise<string>) {
  return async (error: unknown, data: D) =>
    pgError(error)?.code === PG_UNIQUE_VIOLATION ? duplicate(await message(data)) : null;
}

/** Isi yang ditambahkan bersamaan saat menghapus: pesan penolakan dengan jumlah terbaru. */
function onStillUsed(kind: LocationKind) {
  return async (error: unknown, data: { id: string }) => {
    if (pgError(error)?.code !== PG_FOREIGN_KEY_VIOLATION) return null;
    const contents = await countContents(getDb(), kind, data.id);
    return fail("in_use", deleteBlockedMessage(kind, contents) ?? NOT_FOUND[kind]);
  };
}

async function siteName(db: Reader, siteId: string) {
  const [row] = await db.select({ name: sites.name }).from(sites).where(eq(sites.id, siteId));
  return row?.name;
}

async function roomName(db: Reader, roomId: string) {
  const [row] = await db.select({ name: rooms.name }).from(rooms).where(eq(rooms.id, roomId));
  return row?.name;
}

/**
 * Isi yang menahan penghapusan (BR-14): site → room; room → rack dan semua device di room
 * (di dalam rack maupun tanpa rack, keputusan PR 4); rack → device.
 */
async function countContents(
  db: Reader,
  kind: LocationKind,
  id: string,
): Promise<LocationContents> {
  const total = async (query: Promise<{ n: number }[]>) => (await query)[0]?.n ?? 0;
  if (kind === "site") {
    return {
      rooms: await total(db.select({ n: count() }).from(rooms).where(eq(rooms.siteId, id))),
    };
  }
  if (kind === "room") {
    return {
      racks: await total(db.select({ n: count() }).from(racks).where(eq(racks.roomId, id))),
      devices: await total(db.select({ n: count() }).from(devices).where(eq(devices.roomId, id))),
    };
  }
  return {
    devices: await total(db.select({ n: count() }).from(devices).where(eq(devices.rackId, id))),
  };
}

// ---------------------------------------------------------------------------
// Site
// ---------------------------------------------------------------------------

async function siteNameTaken(tx: Tx, name: string, exceptId?: string) {
  const [row] = await tx
    .select({ id: sites.id })
    .from(sites)
    .where(and(eq(sites.name, name), exceptId ? ne(sites.id, exceptId) : undefined));
  return !!row;
}

export async function createSite(input: unknown): Promise<Created> {
  return adminMutation(
    siteSchema,
    input,
    async (tx, data, user) => {
      if (await siteNameTaken(tx, data.name)) return duplicate(duplicateNameMessage("site"));
      const [site] = await tx.insert(sites).values({ name: data.name }).returning();
      await writeAudit(tx, {
        actorId: user.id,
        action: "create",
        entityType: "site",
        entityId: site.id,
        entityLabel: site.name,
        after: site,
      });
      return ok({ id: site.id });
    },
    onDuplicate(async () => duplicateNameMessage("site")),
  );
}

export async function updateSite(input: unknown): Promise<Done> {
  return adminMutation(
    updateSiteSchema,
    input,
    async (tx, data, user) => {
      const [before] = await tx.select().from(sites).where(eq(sites.id, data.id)).for("update");
      if (!before) return fail("not_found", NOT_FOUND.site);
      if (await siteNameTaken(tx, data.name, data.id)) {
        return duplicate(duplicateNameMessage("site"));
      }
      const [after] = await tx
        .update(sites)
        .set({ name: data.name })
        .where(eq(sites.id, data.id))
        .returning();
      await writeAudit(tx, {
        actorId: user.id,
        action: "update",
        entityType: "site",
        entityId: after.id,
        entityLabel: after.name,
        before,
        after,
      });
      return ok(undefined);
    },
    onDuplicate(async () => duplicateNameMessage("site")),
  );
}

export async function deleteSite(input: unknown): Promise<Done> {
  return adminMutation(
    deleteLocationSchema,
    input,
    async (tx, data, user) => {
      const [before] = await tx.select().from(sites).where(eq(sites.id, data.id)).for("update");
      if (!before) return fail("not_found", NOT_FOUND.site);
      const blocked = deleteBlockedMessage("site", await countContents(tx, "site", data.id));
      if (blocked) return fail("in_use", blocked);
      await tx.delete(sites).where(eq(sites.id, data.id));
      await writeAudit(tx, {
        actorId: user.id,
        action: "delete",
        entityType: "site",
        entityId: before.id,
        entityLabel: before.name,
        before,
      });
      return ok(undefined);
    },
    onStillUsed("site"),
  );
}

// ---------------------------------------------------------------------------
// Room
// ---------------------------------------------------------------------------

async function roomNameTaken(tx: Tx, siteId: string, name: string, exceptId?: string) {
  const [row] = await tx
    .select({ id: rooms.id })
    .from(rooms)
    .where(
      and(
        eq(rooms.siteId, siteId),
        eq(rooms.name, name),
        exceptId ? ne(rooms.id, exceptId) : undefined,
      ),
    );
  return !!row;
}

const roomDuplicateMessage = async (data: { siteId: string }) =>
  duplicateNameMessage("room", await siteName(getDb(), data.siteId));

export async function createRoom(input: unknown): Promise<Created> {
  return adminMutation(
    roomSchema,
    input,
    async (tx, data, user) => {
      const parent = await siteName(tx, data.siteId);
      if (!parent) return fail("not_found", NOT_FOUND.site, { siteId: NOT_FOUND.site });
      if (await roomNameTaken(tx, data.siteId, data.name)) {
        return duplicate(duplicateNameMessage("room", parent));
      }
      const [room] = await tx
        .insert(rooms)
        .values({ siteId: data.siteId, name: data.name })
        .returning();
      await writeAudit(tx, {
        actorId: user.id,
        action: "create",
        entityType: "room",
        entityId: room.id,
        entityLabel: room.name,
        after: room,
      });
      return ok({ id: room.id });
    },
    onDuplicate(roomDuplicateMessage),
  );
}

/**
 * Ubah room. Mengganti site memindahkan room beserta semua rack dan device di dalamnya
 * (US-LOC-01 AC6): rack dan device menunjuk ke room, jadi cukup `site_id` room yang berubah;
 * posisi rack dan device tidak tersentuh.
 */
export async function updateRoom(input: unknown): Promise<Done> {
  return adminMutation(
    updateRoomSchema,
    input,
    async (tx, data, user) => {
      const [before] = await tx.select().from(rooms).where(eq(rooms.id, data.id)).for("update");
      if (!before) return fail("not_found", NOT_FOUND.room);
      const parent = await siteName(tx, data.siteId);
      if (!parent) return fail("not_found", NOT_FOUND.site, { siteId: NOT_FOUND.site });
      if (await roomNameTaken(tx, data.siteId, data.name, data.id)) {
        return duplicate(duplicateNameMessage("room", parent));
      }
      const [after] = await tx
        .update(rooms)
        .set({ name: data.name, siteId: data.siteId })
        .where(eq(rooms.id, data.id))
        .returning();
      await writeAudit(tx, {
        actorId: user.id,
        action: "update",
        entityType: "room",
        entityId: after.id,
        entityLabel: after.name,
        before,
        after,
      });
      return ok(undefined);
    },
    onDuplicate(roomDuplicateMessage),
  );
}

export async function deleteRoom(input: unknown): Promise<Done> {
  return adminMutation(
    deleteLocationSchema,
    input,
    async (tx, data, user) => {
      const [before] = await tx.select().from(rooms).where(eq(rooms.id, data.id)).for("update");
      if (!before) return fail("not_found", NOT_FOUND.room);
      const blocked = deleteBlockedMessage("room", await countContents(tx, "room", data.id));
      if (blocked) return fail("in_use", blocked);
      await tx.delete(rooms).where(eq(rooms.id, data.id));
      await writeAudit(tx, {
        actorId: user.id,
        action: "delete",
        entityType: "room",
        entityId: before.id,
        entityLabel: before.name,
        before,
      });
      return ok(undefined);
    },
    onStillUsed("room"),
  );
}

// ---------------------------------------------------------------------------
// Rack
// ---------------------------------------------------------------------------

async function rackNameTaken(tx: Tx, roomId: string, name: string, exceptId?: string) {
  const [row] = await tx
    .select({ id: racks.id })
    .from(racks)
    .where(
      and(
        eq(racks.roomId, roomId),
        eq(racks.name, name),
        exceptId ? ne(racks.id, exceptId) : undefined,
      ),
    );
  return !!row;
}

const rackDuplicateMessage = async (data: { roomId: string }) =>
  duplicateNameMessage("rack", await roomName(getDb(), data.roomId));

export async function createRack(input: unknown): Promise<Created> {
  return adminMutation(
    rackSchema,
    input,
    async (tx, data, user) => {
      const parent = await roomName(tx, data.roomId);
      if (!parent) return fail("not_found", NOT_FOUND.room, { roomId: NOT_FOUND.room });
      if (await rackNameTaken(tx, data.roomId, data.name)) {
        return duplicate(duplicateNameMessage("rack", parent));
      }
      const [rack] = await tx
        .insert(racks)
        .values({
          roomId: data.roomId,
          name: data.name,
          heightU: data.heightU,
          powerCapacityW: data.powerCapacityW,
        })
        .returning();
      await writeAudit(tx, {
        actorId: user.id,
        action: "create",
        entityType: "rack",
        entityId: rack.id,
        entityLabel: rack.name,
        after: rack,
      });
      return ok({ id: rack.id });
    },
    onDuplicate(rackDuplicateMessage),
  );
}

/**
 * Ubah rack.
 * - Baris rack dikunci (`FOR UPDATE`) lebih dulu, sehingga pemasangan device ke rack ini
 *   (PR 6, juga mengunci rack) menunggu sampai perubahan tinggi selesai (tech.md §4.2).
 * - Tinggi tidak boleh di bawah U tertinggi yang terpakai (US-RAK-01 AC4).
 * - Mengganti room memindahkan semua device di rack: `room_id` device ikut diperbarui,
 *   posisi U dan sisi tetap (US-RAK-01 AC5); setiap device yang pindah dicatat di audit log
 *   (keputusan PR 4).
 */
export async function updateRack(input: unknown): Promise<Done> {
  return adminMutation(
    updateRackSchema,
    input,
    async (tx, data, user) => {
      const [before] = await tx.select().from(racks).where(eq(racks.id, data.id)).for("update");
      if (!before) return fail("not_found", NOT_FOUND.rack);
      const parent = await roomName(tx, data.roomId);
      if (!parent) return fail("not_found", NOT_FOUND.room, { roomId: NOT_FOUND.room });
      if (await rackNameTaken(tx, data.roomId, data.name, data.id)) {
        return duplicate(duplicateNameMessage("rack", parent));
      }

      const rackDevices = await tx
        .select({ device: devices, heightU: models.heightU, fullDepth: models.fullDepth })
        .from(devices)
        .innerJoin(models, eq(models.id, devices.modelId))
        .where(eq(devices.rackId, data.id))
        .for("update", { of: devices });
      const highest = highestOccupiedU(
        rackDevices.flatMap(({ device, heightU, fullDepth }) =>
          device.positionU !== null && device.face !== null
            ? [{ positionU: device.positionU, heightU, fullDepth, face: device.face }]
            : [],
        ),
      );
      if (highest !== null && data.heightU < highest) {
        const message = rackTooShortMessage(highest);
        return fail("validation", message, { heightU: message });
      }

      const [after] = await tx
        .update(racks)
        .set({
          name: data.name,
          roomId: data.roomId,
          heightU: data.heightU,
          powerCapacityW: data.powerCapacityW,
        })
        .where(eq(racks.id, data.id))
        .returning();

      if (before.roomId !== data.roomId && rackDevices.length > 0) {
        const moved = await tx
          .update(devices)
          .set({ roomId: data.roomId })
          .where(eq(devices.rackId, data.id))
          .returning();
        const movedById = new Map(moved.map((device) => [device.id, device]));
        for (const { device } of rackDevices) {
          await writeAudit(tx, {
            actorId: user.id,
            action: "update",
            entityType: "device",
            entityId: device.id,
            entityLabel: device.name,
            before: device,
            after: movedById.get(device.id),
          });
        }
      }

      await writeAudit(tx, {
        actorId: user.id,
        action: "update",
        entityType: "rack",
        entityId: after.id,
        entityLabel: after.name,
        before,
        after,
      });
      return ok(undefined);
    },
    onDuplicate(rackDuplicateMessage),
  );
}

export async function deleteRack(input: unknown): Promise<Done> {
  return adminMutation(
    deleteLocationSchema,
    input,
    async (tx, data, user) => {
      const [before] = await tx.select().from(racks).where(eq(racks.id, data.id)).for("update");
      if (!before) return fail("not_found", NOT_FOUND.rack);
      const blocked = deleteBlockedMessage("rack", await countContents(tx, "rack", data.id));
      if (blocked) return fail("in_use", blocked);
      await tx.delete(racks).where(eq(racks.id, data.id));
      await writeAudit(tx, {
        actorId: user.id,
        action: "delete",
        entityType: "rack",
        entityId: before.id,
        entityLabel: before.name,
        before,
      });
      return ok(undefined);
    },
    onStillUsed("rack"),
  );
}
