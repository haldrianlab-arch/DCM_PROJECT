import { asc, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { resetDemoData } from "../../db/seed/reset";
import { getAuth } from "@/server/auth";
import { getDb } from "@/server/db/client";
import { account, auditLogs, session, user } from "@/server/db/schema";
import { LOGIN_FAILED, attemptSignIn } from "@/server/sign-in";
import { canRunAuthTests, SEED_PASSWORD, sessionHeaders } from "./helpers";

/**
 * Server action kelola user (US-AUTH-02, US-AUTH-03, US-AUD-01 AC1) dijalankan sungguhan:
 * user baru bisa login, email ganda ditolak, nonaktifkan dan atur ulang password mengakhiri
 * sesi, aturan akun sendiri (AC6), hak akses Teknisi/Viewer, dan audit tanpa password.
 * Database dikembalikan ke data demo di akhir.
 */
let currentHeaders = new Headers();
vi.mock("next/headers", () => ({ headers: async () => currentHeaders }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const { activateUser, createUser, deactivateUser, resetUserPassword, updateUser } =
  await import("@/server/actions/users");

const db = getDb();
const as = {} as Record<"admin" | "technician" | "viewer", Headers>;
const anyId = "6f1c2b8e-4a5d-4c3b-9e7f-1a2b3c4d5e6f";
const NEW_PASSWORD = "password-baru-123";
let adminId = "";
let counter = 0;

const newEmail = () => `tes-user-${Date.now()}-${++counter}@kampus.ac.id`;

function unwrap<T>(result: { ok: true; data: T } | { ok: false; message: string }): T {
  if (!result.ok) throw new Error(result.message);
  return result.data;
}

async function asAdmin<T>(fn: () => Promise<T>): Promise<T> {
  currentHeaders = as.admin;
  return fn();
}

async function createTechnician(email = newEmail()) {
  const { id } = unwrap(
    await asAdmin(() =>
      createUser({
        name: "Tes Teknisi",
        email,
        password: SEED_PASSWORD,
        role: "technician",
        skill: "it",
      }),
    ),
  );
  return { id, email };
}

const login = (email: string, password = SEED_PASSWORD) =>
  attemptSignIn({ email, password }, new Headers());

async function auditFor(entityId: string) {
  return db
    .select()
    .from(auditLogs)
    .where(eq(auditLogs.entityId, entityId))
    .orderBy(asc(auditLogs.at));
}

async function sessionsOf(userId: string) {
  return db.select().from(session).where(eq(session.userId, userId));
}

describe.skipIf(!canRunAuthTests)("server action user", () => {
  beforeAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
    as.admin = await sessionHeaders("andi@kampus.ac.id");
    as.technician = await sessionHeaders("rina@kampus.ac.id");
    as.viewer = await sessionHeaders("sari@kampus.ac.id");
    const [admin] = await db.select().from(user).where(eq(user.email, "andi@kampus.ac.id"));
    adminId = admin.id;
  });

  afterAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
  });

  it("US-AUTH-02 AC1: user baru tersimpan dan bisa langsung login sesuai perannya", async () => {
    const email = newEmail();
    const { id } = await createTechnician(email.toUpperCase());
    const [row] = await db.select().from(user).where(eq(user.id, id));
    expect(row).toMatchObject({ email, role: "technician", skill: "it", banned: false });
    expect(await login(email)).toEqual({ ok: true, role: "technician" });
  });

  it("US-AUD-01 AC1: buat user tercatat satu kali tanpa password atau hash", async () => {
    const { id } = await createTechnician();
    const audit = await auditFor(id);
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({ actorId: adminId, action: "create", entityType: "user" });
    expect(audit[0].before).toBeNull();
    expect(Object.keys(audit[0].after ?? {}).sort()).toEqual([
      "banned",
      "email",
      "name",
      "role",
      "skill",
    ]);
    expect(JSON.stringify(audit[0].after)).not.toContain(SEED_PASSWORD);
  });

  it("US-AUTH-02 AC2: email yang sudah terdaftar ditolak, termasuk beda huruf besar", async () => {
    const result = await asAdmin(() =>
      createUser({
        name: "Andi lain",
        email: "ANDI@kampus.ac.id",
        password: SEED_PASSWORD,
        role: "viewer",
        skill: null,
      }),
    );
    expect(result).toMatchObject({
      ok: false,
      code: "conflict",
      fieldErrors: { email: "Email sudah dipakai. Pakai email lain." },
    });
  });

  it("US-AUTH-02 AC2: mengganti email ke email user lain ditolak", async () => {
    const { id, email } = await createTechnician();
    const result = await asAdmin(() =>
      updateUser({ id, name: "Tes", email: "rina@kampus.ac.id", role: "technician", skill: "it" }),
    );
    expect(result).toMatchObject({ ok: false, code: "conflict" });
    const [row] = await db.select().from(user).where(eq(user.id, id));
    expect(row.email).toBe(email);
  });

  it("Teknisi wajib punya keahlian: tanpa keahlian ditolak di kolom keahlian", async () => {
    const result = await asAdmin(() =>
      createUser({
        name: "Tanpa keahlian",
        email: newEmail(),
        password: SEED_PASSWORD,
        role: "technician",
        skill: null,
      }),
    );
    expect(result).toMatchObject({
      ok: false,
      code: "validation",
      fieldErrors: { skill: "Pilih keahlian untuk Teknisi." },
    });
  });

  it("ubah user: peran dari Teknisi ke Viewer mengosongkan keahlian dan tercatat di audit", async () => {
    const { id } = await createTechnician();
    unwrap(
      await asAdmin(() =>
        updateUser({ id, name: "Tes Viewer", email: newEmail(), role: "viewer", skill: "it" }),
      ),
    );
    const [row] = await db.select().from(user).where(eq(user.id, id));
    expect(row).toMatchObject({ name: "Tes Viewer", role: "viewer", skill: null });
    const audit = await auditFor(id);
    expect(audit.map((a) => a.action)).toEqual(["create", "update"]);
    expect(audit[1].before).toMatchObject({ role: "technician", skill: "it" });
    expect(audit[1].after).toMatchObject({ role: "viewer", skill: null });
  });

  it("US-AUTH-02 AC3: nonaktifkan → sesi aktif berakhir, login ditolak dengan pesan umum", async () => {
    const { id, email } = await createTechnician();
    const userSession = await sessionHeaders(email);
    expect(await sessionsOf(id)).not.toHaveLength(0);

    unwrap(await asAdmin(() => deactivateUser({ id })));

    expect(await sessionsOf(id)).toHaveLength(0);
    expect(await getAuth().api.getSession({ headers: userSession })).toBeNull();
    expect(await login(email)).toEqual({ ok: false, message: LOGIN_FAILED });
    const [row] = await db.select().from(user).where(eq(user.id, id));
    expect(row.banned).toBe(true);
    const audit = await auditFor(id);
    expect(audit.at(-1)).toMatchObject({
      action: "user_deactivate",
      before: { banned: false },
      after: { banned: true },
    });
  });

  it("aktifkan kembali → bisa login dengan password yang sama; tercatat user_activate", async () => {
    const { id, email } = await createTechnician();
    unwrap(await asAdmin(() => deactivateUser({ id })));
    unwrap(await asAdmin(() => activateUser({ id })));
    expect(await login(email)).toEqual({ ok: true, role: "technician" });
    expect((await auditFor(id)).map((a) => a.action)).toEqual([
      "create",
      "user_deactivate",
      "user_activate",
    ]);
  });

  it("nonaktifkan user yang sudah nonaktif tidak menulis audit lagi", async () => {
    const { id } = await createTechnician();
    unwrap(await asAdmin(() => deactivateUser({ id })));
    unwrap(await asAdmin(() => deactivateUser({ id })));
    expect((await auditFor(id)).map((a) => a.action)).toEqual(["create", "user_deactivate"]);
  });

  it("US-AUTH-02 AC5: atur ulang password → password lama ditolak, sesi berakhir, password baru bisa", async () => {
    const { id, email } = await createTechnician();
    await sessionHeaders(email);
    const [oldAccount] = await db.select().from(account).where(eq(account.userId, id));

    unwrap(await asAdmin(() => resetUserPassword({ id, password: NEW_PASSWORD })));

    expect(await sessionsOf(id)).toHaveLength(0);
    expect(await login(email)).toEqual({ ok: false, message: LOGIN_FAILED });
    expect(await login(email, NEW_PASSWORD)).toEqual({ ok: true, role: "technician" });
    const [newAccount] = await db.select().from(account).where(eq(account.userId, id));
    expect(newAccount.password).not.toBe(oldAccount.password);
    const audit = (await auditFor(id)).at(-1)!;
    expect(audit.action).toBe("password_reset");
    expect(JSON.stringify([audit.before, audit.after])).not.toContain(NEW_PASSWORD);
    expect(JSON.stringify([audit.before, audit.after])).not.toContain(newAccount.password!);
  });

  it("atur ulang dengan password yang sedang berlaku ditolak; password dan sesi tidak berubah", async () => {
    const { id, email } = await createTechnician();
    await sessionHeaders(email);
    const result = await asAdmin(() => resetUserPassword({ id, password: SEED_PASSWORD }));
    expect(result).toMatchObject({
      ok: false,
      code: "validation",
      fieldErrors: { password: "Password baru harus berbeda dari password saat ini." },
    });
    expect(await sessionsOf(id)).not.toHaveLength(0);
    expect((await auditFor(id)).map((a) => a.action)).toEqual(["create"]);
  });

  it("Simpan tanpa perubahan tidak menulis audit", async () => {
    const { id, email } = await createTechnician();
    const [row] = await db.select().from(user).where(eq(user.id, id));
    unwrap(
      await asAdmin(() =>
        updateUser({ id, name: row.name, email, role: "technician", skill: "it" }),
      ),
    );
    expect((await auditFor(id)).map((a) => a.action)).toEqual(["create"]);
  });

  it("password baru kurang dari 8 karakter ditolak", async () => {
    const { id } = await createTechnician();
    const result = await asAdmin(() => resetUserPassword({ id, password: "pendek" }));
    expect(result).toMatchObject({ ok: false, code: "validation" });
  });

  it("US-AUTH-02 AC6: Admin tidak dapat menonaktifkan, mengubah peran, atau mengatur ulang password akunnya sendiri", async () => {
    expect(await asAdmin(() => deactivateUser({ id: adminId }))).toMatchObject({
      ok: false,
      code: "forbidden",
      message: "Anda tidak dapat menonaktifkan akun sendiri.",
    });
    expect(
      await asAdmin(() =>
        updateUser({
          id: adminId,
          name: "Andi",
          email: "andi@kampus.ac.id",
          role: "viewer",
          skill: null,
        }),
      ),
    ).toMatchObject({ ok: false, code: "forbidden" });
    expect(
      await asAdmin(() => resetUserPassword({ id: adminId, password: NEW_PASSWORD })),
    ).toMatchObject({ ok: false, code: "forbidden" });
    const [row] = await db.select().from(user).where(eq(user.id, adminId));
    expect(row).toMatchObject({ role: "admin", banned: false });
    expect(await login("andi@kampus.ac.id")).toEqual({ ok: true, role: "admin" });
  });

  it("US-AUTH-02 AC6: Admin tetap boleh mengubah nama akunnya sendiri", async () => {
    unwrap(
      await asAdmin(() =>
        updateUser({
          id: adminId,
          name: "Andi Pratama",
          email: "andi@kampus.ac.id",
          role: "admin",
          skill: null,
        }),
      ),
    );
    const [row] = await db.select().from(user).where(eq(user.id, adminId));
    expect(row.name).toBe("Andi Pratama");
  });

  it("US-AUTH-02 AC4, US-AUTH-03 AC1: Teknisi dan Viewer ditolak di kelima action", async () => {
    const { id } = await createTechnician();
    for (const role of ["technician", "viewer"] as const) {
      currentHeaders = as[role];
      const results = await Promise.all([
        createUser({
          name: "X",
          email: newEmail(),
          password: SEED_PASSWORD,
          role: "admin",
          skill: null,
        }),
        updateUser({ id, name: "X", email: newEmail(), role: "admin", skill: null }),
        deactivateUser({ id }),
        activateUser({ id }),
        resetUserPassword({ id, password: NEW_PASSWORD }),
      ]);
      for (const result of results) expect(result).toMatchObject({ ok: false, code: "forbidden" });
    }
    const [row] = await db.select().from(user).where(eq(user.id, id));
    expect(row).toMatchObject({ role: "technician", banned: false });
    expect((await auditFor(id)).map((a) => a.action)).toEqual(["create"]);
  });

  it("tanpa login ditolak (unauthenticated)", async () => {
    currentHeaders = new Headers();
    expect(await deactivateUser({ id: anyId })).toMatchObject({
      ok: false,
      code: "unauthenticated",
    });
  });

  it("user yang tidak ada → not_found", async () => {
    expect(await asAdmin(() => deactivateUser({ id: anyId }))).toMatchObject({
      ok: false,
      code: "not_found",
    });
    expect(
      await asAdmin(() => resetUserPassword({ id: anyId, password: NEW_PASSWORD })),
    ).toMatchObject({ ok: false, code: "not_found" });
  });
});
