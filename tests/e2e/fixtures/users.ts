import { hashPassword } from "better-auth/crypto";
import { eq, inArray, like } from "drizzle-orm";

import { getDb } from "@/server/db/client";
import { account, auditLogs, notifications, user } from "@/server/db/schema";

/**
 * Data uji user untuk E2E (US-AUTH-02, US-AUD-01). Email diawali `userPrefix` yang memuat nama
 * proyek dan nomor worker Playwright, sehingga pembersihan hanya menghapus user milik worker itu
 * sendiri. Akun demo (Andi, Rina, Joko, Sari) tidak pernah diubah oleh tes ini.
 */
export const userPrefix = (info: { project: { name: string }; workerIndex: number }) =>
  `tes-e2e-usr-${info.project.name}-w${info.workerIndex}-`;

let sequence = 0;

/** Email unik milik worker ini. */
export const testEmail = (prefix: string, label: string) =>
  `${prefix}${label}-${Date.now().toString(36)}${++sequence}@kampus.ac.id`;

/**
 * User uji (bawaan Teknisi IT) yang langsung bisa login dengan `password`; disisipkan tanpa audit. Nama memuat
 * cap waktu agar baris audit worker lain (desktop dan HP berjalan bersamaan) tidak bernama sama.
 */
export async function createTestUser(
  prefix: string,
  password: string,
  name = "Tes Teknisi",
  role: "technician" | "admin" = "technician",
) {
  const db = getDb();
  const email = testEmail(prefix, "teknisi");
  const [row] = await db
    .insert(user)
    .values({
      name: `${name} ${Date.now().toString(36)}${sequence}`,
      email,
      emailVerified: true,
      role,
      skill: role === "technician" ? "it" : null,
    })
    .returning();
  await db.insert(account).values({
    userId: row.id,
    accountId: row.id,
    providerId: "credential",
    password: await hashPassword(password),
  });
  return { id: row.id, name: row.name, email };
}

export async function userIdByEmail(email: string) {
  const [row] = await getDb().select({ id: user.id }).from(user).where(eq(user.email, email));
  return row?.id;
}

/**
 * Hapus user uji milik `prefix` beserta sesi, akun, catatan audit tentang mereka, dan
 * notifikasinya (Admin uji ikut menerima notifikasi jadwal otomatis yang dijalankan tes lain,
 * PR 11; FK notifikasi ke user RESTRICT).
 */
export async function removeUserTestData(prefix: string) {
  const db = getDb();
  const rows = await db
    .select({ id: user.id })
    .from(user)
    .where(like(user.email, `${prefix}%`));
  const ids = rows.map((row) => row.id);
  if (ids.length === 0) return;
  await db.delete(auditLogs).where(inArray(auditLogs.entityId, ids));
  await db.delete(notifications).where(inArray(notifications.userId, ids));
  await db.delete(user).where(inArray(user.id, ids));
}
