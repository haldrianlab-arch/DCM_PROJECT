"use server";

/**
 * Server action HAL-31 Akun saya (US-AUTH-04, rencana PR 16). Urutan tech.md §7: hak akses
 * (semua peran, hanya akun sendiri) → Zod → transaksi → aturan → writeAudit → revalidatePath.
 *
 * Seperti MOD-12 (keputusan PR 8 P1), hash ditulis langsung ke tabel `account` Better Auth di
 * transaksi yang sama dengan audit. Setelah berganti, sesi lain user ini diakhiri dan sesi yang
 * sedang dipakai tetap berjalan (keputusan PR 16, P4). Audit tidak menyimpan password atau hash.
 */
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { changePasswordSchema } from "@/domain/schemas/account";
import { SAME_PASSWORD_MESSAGE, WRONG_CURRENT_PASSWORD_MESSAGE } from "@/domain/user-messages";
import { writeAudit } from "@/server/audit";
import { authorize, currentSessionId } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { account, session, user } from "@/server/db/schema";
import { fail, ok, validationFailure, type ActionResult } from "./result";

export async function changeOwnPassword(input: unknown): Promise<ActionResult> {
  const auth = await authorize("admin", "technician", "viewer");
  if (!auth.ok) return fail(auth.code, auth.message);

  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const { currentPassword, newPassword } = parsed.data;
  const keepSessionId = await currentSessionId();

  const result = await getDb().transaction(async (tx): Promise<ActionResult> => {
    const [row] = await tx
      .select({ id: account.id, password: account.password })
      .from(account)
      .where(and(eq(account.userId, auth.user.id), eq(account.providerId, "credential")))
      .for("update");
    if (
      !row?.password ||
      !(await verifyPassword({ hash: row.password, password: currentPassword }))
    ) {
      return fail("validation", WRONG_CURRENT_PASSWORD_MESSAGE, {
        currentPassword: WRONG_CURRENT_PASSWORD_MESSAGE,
      });
    }
    if (await verifyPassword({ hash: row.password, password: newPassword })) {
      return fail("validation", SAME_PASSWORD_MESSAGE, { newPassword: SAME_PASSWORD_MESSAGE });
    }

    await tx
      .update(account)
      .set({ password: await hashPassword(newPassword) })
      .where(eq(account.id, row.id));
    await tx
      .delete(session)
      .where(
        and(
          eq(session.userId, auth.user.id),
          keepSessionId ? ne(session.id, keepSessionId) : undefined,
        ),
      );

    const [me] = await tx
      .select({ name: user.name, email: user.email, role: user.role })
      .from(user)
      .where(eq(user.id, auth.user.id));
    await writeAudit(tx, {
      actorId: auth.user.id,
      action: "password_change",
      entityType: "user",
      entityId: auth.user.id,
      entityLabel: me?.name ?? auth.user.name,
      before: me ?? null,
      after: me ?? null,
    });
    return ok(undefined);
  });

  if (result.ok) revalidatePath("/audit-log");
  return result;
}
