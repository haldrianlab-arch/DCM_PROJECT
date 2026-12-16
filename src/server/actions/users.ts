"use server";

/**
 * Server action kelola user (US-AUTH-02). Urutan tech.md §7 lewat `adminMutation`:
 * hak akses → Zod → transaksi → aturan → writeAudit → revalidatePath.
 *
 * Keputusan PR 8 P1: perubahan ditulis langsung ke tabel Better Auth di dalam transaksi yang
 * sama dengan audit, bukan lewat `auth.api` (yang memakai koneksi sendiri sehingga audit tidak
 * bisa atomik). Caranya sama dengan seed akun demo sejak PR 2:
 * - buat user = sisip `user` + `account` (provider `credential`, hash dari `better-auth/crypto`);
 * - nonaktifkan = `banned = true` lalu hapus semua sesi user itu (AC3). Login berikutnya ditolak
 *   plugin admin karena kolom `banned` yang sama, dan `getCurrentUser` juga memeriksanya;
 * - atur ulang password = ganti hash di `account` lalu hapus semua sesinya (AC5).
 * Audit tidak pernah menyimpan password atau hash: snapshot hanya dari tabel `user`.
 */
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { revalidatePath } from "next/cache";
import { and, eq, ne, sql } from "drizzle-orm";

import {
  EMAIL_TAKEN_MESSAGE,
  SAME_PASSWORD_MESSAGE,
  USER_NOT_FOUND_MESSAGE,
} from "@/domain/user-messages";
import { selfActionProblem, updateUserProblem } from "@/domain/user-rules";
import {
  createUserSchema,
  resetPasswordSchema,
  updateUserSchema,
  userIdSchema,
} from "@/domain/schemas/users";
import { writeAudit } from "@/server/audit";
import type { Tx } from "@/server/db/client";
import { constraintOf, PG_UNIQUE_VIOLATION, pgError } from "@/server/db/errors";
import { account, session, user } from "@/server/db/schema";
import { adminMutation, duplicate, type RevalidateTarget } from "./mutation";
import { fail, ok, type ActionResult } from "./result";

const USER_PAGES: readonly RevalidateTarget[] = [
  "/users",
  ["/users/[id]/edit", "page"],
  "/audit-log",
];

type UserRow = typeof user.$inferSelect;

/** Isi `before`/`after` audit: field bisnis user saja (PRD Lampiran C). */
function userSnapshot(row: UserRow) {
  return { name: row.name, email: row.email, role: row.role, skill: row.skill, banned: row.banned };
}

/** Email sudah dipakai user lain (tidak peka huruf besar). */
async function emailTaken(tx: Tx, email: string, exceptId?: string) {
  const [row] = await tx
    .select({ id: user.id })
    .from(user)
    .where(and(sql`lower(${user.email}) = ${email}`, exceptId ? ne(user.id, exceptId) : undefined));
  return !!row;
}

/** Baris user dikunci untuk diubah; `null` bila tidak ada. */
async function lockUser(tx: Tx, id: string) {
  const [row] = await tx.select().from(user).where(eq(user.id, id)).for("update");
  return row ?? null;
}

/** Email ganda yang lolos pemeriksaan karena dua Admin menyimpan bersamaan (AC2). */
async function onEmailConstraint(error: unknown) {
  if (pgError(error)?.code === PG_UNIQUE_VIOLATION && constraintOf(error) === "user_email_unique") {
    return duplicate(EMAIL_TAKEN_MESSAGE, "email");
  }
  return null;
}

/** US-AUTH-02 AC1, AC2: buat user; langsung bisa dipakai login. */
export async function createUser(input: unknown): Promise<ActionResult<{ id: string }>> {
  return adminMutation({
    schema: createUserSchema,
    input,
    revalidate: USER_PAGES,
    run: async (tx, data, actor) => {
      if (await emailTaken(tx, data.email)) return duplicate(EMAIL_TAKEN_MESSAGE, "email");
      const [row] = await tx
        .insert(user)
        .values({
          name: data.name,
          email: data.email,
          emailVerified: true,
          role: data.role,
          skill: data.skill,
        })
        .returning();
      await tx.insert(account).values({
        userId: row.id,
        accountId: row.id,
        providerId: "credential",
        password: await hashPassword(data.password),
      });
      await writeAudit(tx, {
        actorId: actor.id,
        action: "create",
        entityType: "user",
        entityId: row.id,
        entityLabel: row.name,
        after: userSnapshot(row),
      });
      return ok({ id: row.id });
    },
    onConstraint: onEmailConstraint,
  });
}

/** HAL-26 mode ubah: nama, email, peran, keahlian. Peran akun sendiri tidak berubah (AC6). */
export async function updateUser(input: unknown): Promise<ActionResult<{ id: string }>> {
  return adminMutation({
    schema: updateUserSchema,
    input,
    revalidate: USER_PAGES,
    run: async (tx, data, actor) => {
      const before = await lockUser(tx, data.id);
      if (!before) return fail("not_found", USER_NOT_FOUND_MESSAGE);
      const problem = updateUserProblem(actor.id, before, data.role);
      if (problem) return fail("forbidden", problem, { role: problem });
      if (await emailTaken(tx, data.email, before.id)) {
        return duplicate(EMAIL_TAKEN_MESSAGE, "email");
      }
      const [after] = await tx
        .update(user)
        .set({ name: data.name, email: data.email, role: data.role, skill: data.skill })
        .where(eq(user.id, before.id))
        .returning();
      await writeAudit(tx, {
        actorId: actor.id,
        action: "update",
        entityType: "user",
        entityId: after.id,
        entityLabel: after.name,
        before: userSnapshot(before),
        after: userSnapshot(after),
      });
      // Akun sendiri: nama di header dan menu HP dibaca di layout, jadi seluruh layout dimuat
      // ulang agar perubahan nama langsung tampil. Sesi tetap berjalan walau email berubah.
      if (after.id === actor.id) revalidatePath("/", "layout");
      return ok({ id: after.id });
    },
    onConstraint: onEmailConstraint,
  });
}

/** Ubah status aktif (MOD-06). Tidak menulis apa pun bila statusnya sudah sama. */
async function setActive(input: unknown, active: boolean): Promise<ActionResult> {
  return adminMutation({
    schema: userIdSchema,
    input,
    revalidate: USER_PAGES,
    run: async (tx, data, actor) => {
      if (!active) {
        const problem = selfActionProblem(actor.id, data.id, "deactivate");
        if (problem) return fail("forbidden", problem);
      }
      const before = await lockUser(tx, data.id);
      if (!before) return fail("not_found", USER_NOT_FOUND_MESSAGE);
      if (before.banned === !active) return ok(undefined);
      const [after] = await tx
        .update(user)
        .set({ banned: !active, banReason: null, banExpires: null })
        .where(eq(user.id, before.id))
        .returning();
      // AC3: sesi aktif berakhir saat itu juga.
      if (!active) await tx.delete(session).where(eq(session.userId, before.id));
      await writeAudit(tx, {
        actorId: actor.id,
        action: active ? "user_activate" : "user_deactivate",
        entityType: "user",
        entityId: after.id,
        entityLabel: after.name,
        before: userSnapshot(before),
        after: userSnapshot(after),
      });
      return ok(undefined);
    },
  });
}

/** US-AUTH-02 AC3: nonaktifkan user; tidak bisa login dan sesinya berakhir. */
export async function deactivateUser(input: unknown): Promise<ActionResult> {
  return setActive(input, false);
}

/** MOD-06 Aktifkan user: dapat login kembali dengan password yang sama. */
export async function activateUser(input: unknown): Promise<ActionResult> {
  return setActive(input, true);
}

/**
 * US-AUTH-02 AC5 (MOD-12): password lama tidak berlaku, semua sesi berakhir, password baru
 * langsung bisa dipakai. Tidak tersedia untuk akun sendiri (AC6).
 */
export async function resetUserPassword(input: unknown): Promise<ActionResult> {
  return adminMutation({
    schema: resetPasswordSchema,
    input,
    revalidate: USER_PAGES,
    run: async (tx, data, actor) => {
      const problem = selfActionProblem(actor.id, data.id, "reset_password");
      if (problem) return fail("forbidden", problem);
      const target = await lockUser(tx, data.id);
      if (!target) return fail("not_found", USER_NOT_FOUND_MESSAGE);
      const [current] = await tx
        .select({ password: account.password })
        .from(account)
        .where(and(eq(account.userId, target.id), eq(account.providerId, "credential")));
      if (
        current?.password &&
        (await verifyPassword({ hash: current.password, password: data.password }))
      ) {
        return fail("validation", SAME_PASSWORD_MESSAGE, { password: SAME_PASSWORD_MESSAGE });
      }
      const hash = await hashPassword(data.password);
      const updated = await tx
        .update(account)
        .set({ password: hash })
        .where(and(eq(account.userId, target.id), eq(account.providerId, "credential")))
        .returning({ id: account.id });
      if (updated.length === 0) {
        await tx.insert(account).values({
          userId: target.id,
          accountId: target.id,
          providerId: "credential",
          password: hash,
        });
      }
      await tx.delete(session).where(eq(session.userId, target.id));
      await writeAudit(tx, {
        actorId: actor.id,
        action: "password_reset",
        entityType: "user",
        entityId: target.id,
        entityLabel: target.name,
        before: userSnapshot(target),
        after: userSnapshot(target),
      });
      return ok(undefined);
    },
  });
}
