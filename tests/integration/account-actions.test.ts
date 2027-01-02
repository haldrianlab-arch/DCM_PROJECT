import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { resetDemoData } from "../../db/seed/reset";
import { getDb } from "@/server/db/client";
import { auditLogs, session, user } from "@/server/db/schema";
import { attemptSignIn } from "@/server/sign-in";
import { canRunAuthTests, SEED_PASSWORD, sessionHeaders } from "./helpers";

/**
 * HAL-31 Ganti password sendiri (US-AUTH-04, rencana PR 16) dijalankan sungguhan terhadap
 * Better Auth: password lama salah, password baru sama dengan lama, berhasil (password lama
 * tidak berlaku, sesi lain berakhir, sesi yang dipakai tetap), audit tanpa password, dan tanpa
 * login ditolak. Memakai user uji sendiri (bukan akun demo) yang dibuat Admin.
 */
let currentHeaders = new Headers();
vi.mock("next/headers", () => ({ headers: async () => currentHeaders }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const { changeOwnPassword } = await import("@/server/actions/account");
const { createUser } = await import("@/server/actions/users");

const db = getDb();
const NEW_PASSWORD = "password-baru-123";
let counter = 0;

async function newUser() {
  const email = `tes-akun-${Date.now()}-${++counter}@kampus.ac.id`;
  currentHeaders = await sessionHeaders("andi@kampus.ac.id");
  const result = await createUser({
    name: "Tes Akun",
    email,
    password: SEED_PASSWORD,
    role: "viewer",
    skill: null,
  });
  if (!result.ok) throw new Error(result.message);
  return { id: result.data.id, email };
}

const login = (email: string, password: string) =>
  attemptSignIn({ email, password }, new Headers());

describe.skipIf(!canRunAuthTests)("server action ganti password sendiri", () => {
  beforeAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
  });

  afterAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
  });

  it("tanpa login ditolak", async () => {
    currentHeaders = new Headers();
    const result = await changeOwnPassword({
      currentPassword: SEED_PASSWORD,
      newPassword: NEW_PASSWORD,
      confirmPassword: NEW_PASSWORD,
    });
    expect(result).toMatchObject({ ok: false, code: "unauthenticated" });
  });

  it("AC2: password lama salah atau isian baru berbeda ditolak, password tidak berubah", async () => {
    const { email } = await newUser();
    currentHeaders = await sessionHeaders(email);
    const wrong = await changeOwnPassword({
      currentPassword: "bukan-password-ini",
      newPassword: NEW_PASSWORD,
      confirmPassword: NEW_PASSWORD,
    });
    expect(wrong).toMatchObject({
      ok: false,
      fieldErrors: { currentPassword: "Password lama salah." },
    });
    const mismatch = await changeOwnPassword({
      currentPassword: SEED_PASSWORD,
      newPassword: NEW_PASSWORD,
      confirmPassword: `${NEW_PASSWORD}x`,
    });
    expect(mismatch).toMatchObject({
      ok: false,
      fieldErrors: { confirmPassword: "Password baru tidak sama." },
    });
    const same = await changeOwnPassword({
      currentPassword: SEED_PASSWORD,
      newPassword: SEED_PASSWORD,
      confirmPassword: SEED_PASSWORD,
    });
    expect(same).toMatchObject({
      ok: false,
      fieldErrors: { newPassword: "Password baru harus berbeda dari password saat ini." },
    });
    expect(await login(email, SEED_PASSWORD)).toMatchObject({ ok: true });
  });

  it("AC1: password berganti; sesi lain berakhir, sesi yang dipakai tetap; audit tanpa hash", async () => {
    const { id, email } = await newUser();
    const other = await sessionHeaders(email);
    currentHeaders = await sessionHeaders(email);
    const before = await db.select().from(session).where(eq(session.userId, id));
    expect(before).toHaveLength(2);

    const result = await changeOwnPassword({
      currentPassword: SEED_PASSWORD,
      newPassword: NEW_PASSWORD,
      confirmPassword: NEW_PASSWORD,
    });
    expect(result).toEqual({ ok: true, data: undefined });

    expect(await login(email, SEED_PASSWORD)).toMatchObject({ ok: false });
    expect(await login(email, NEW_PASSWORD)).toMatchObject({ ok: true });

    // Sesi yang dipakai saat mengganti tetap ada; sesi di "perangkat lain" sudah dihapus.
    const otherToken = other.get("cookie") ?? "";
    const remaining = await db.select().from(session).where(eq(session.userId, id));
    const kept = remaining.filter((s) => (currentHeaders.get("cookie") ?? "").includes(s.token));
    expect(kept).toHaveLength(1);
    expect(remaining.some((s) => otherToken.includes(s.token))).toBe(false);

    const audit = await db
      .select()
      .from(auditLogs)
      .where(and(eq(auditLogs.entityId, id), eq(auditLogs.action, "password_change")));
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({ actorId: id, entityType: "user", entityLabel: "Tes Akun" });
    const text = JSON.stringify(audit[0]);
    expect(text).not.toContain(NEW_PASSWORD);
    expect(text).not.toContain(SEED_PASSWORD);
    const [row] = await db.select().from(user).where(eq(user.id, id));
    expect(row.email).toBe(email);
  });
});
