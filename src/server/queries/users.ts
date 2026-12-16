/**
 * Query baca kelola user: HAL-25 Daftar user dan HAL-26 Form user (US-AUTH-02).
 * Menerima `db` (koneksi biasa atau transaksi) agar bisa diuji di `withRollback` (tech.md §7).
 */
import { and, asc, count, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";

import type { Role, Skill } from "@/domain/roles";
import type { UserStatus } from "@/lib/labels";
import { clampPage, likePattern, PAGE_SIZE, type ListParams } from "@/lib/list-params";
import { user } from "@/server/db/schema";
import type { ListPage } from "./catalog";
import type { DbLike } from "./locations";

export type UserListFilters = ListParams & { role?: Role; status?: UserStatus };

export type UserRow = {
  id: string;
  name: string;
  email: string;
  role: Role;
  skill: Skill | null;
  active: boolean;
  /** WO Terjadwal/Dikerjakan yang ditugaskan kepadanya (dampak MOD-06 nonaktifkan). */
  openWorkOrders: number;
};

/**
 * WO terbuka milik user di baris luar. Nama tabel ditulis lengkap: pada query satu tabel Drizzle
 * menulis kolom tanpa nama tabel, sehingga `"id"` di dalam subquery akan dibaca sebagai id WO.
 */
const openWoCount = sql<number>`(
  select count(*)::int from "work_orders"
  where "work_orders"."technician_id" = "user"."id"
    and "work_orders"."status" in ('scheduled', 'in_progress')
)`;

const columns = {
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  skill: user.skill,
  banned: user.banned,
  openWorkOrders: openWoCount,
};

type Selected = {
  id: string;
  name: string;
  email: string;
  role: Role;
  skill: Skill | null;
  banned: boolean;
  openWorkOrders: number;
};

const toRow = ({ banned, ...row }: Selected): UserRow => ({ ...row, active: !banned });

function listWhere(filters: UserListFilters): SQL | undefined {
  const words = filters.q.split(/\s+/).filter(Boolean);
  return and(
    ...words.map((word) =>
      or(ilike(user.name, likePattern(word)), ilike(user.email, likePattern(word))),
    ),
    filters.role ? eq(user.role, filters.role) : undefined,
    filters.status ? eq(user.banned, filters.status === "inactive") : undefined,
  );
}

/** HAL-25: cari nama atau email, filter peran dan status, urut nama A-Z, 25 baris. */
export async function listUsers(db: DbLike, filters: UserListFilters): Promise<ListPage<UserRow>> {
  const where = listWhere(filters);
  const [{ n: total }] = await db.select({ n: count() }).from(user).where(where);
  const page = clampPage(filters.page, total);
  const rows = await db
    .select(columns)
    .from(user)
    .where(where)
    .orderBy(asc(sql`lower(${user.name})`), asc(user.email))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  return { total, page, rows: rows.map(toRow) };
}

/** HAL-26 mode ubah; `null` bila tidak ada. */
export async function getUserForEdit(db: DbLike, id: string): Promise<UserRow | null> {
  const [row] = await db.select(columns).from(user).where(eq(user.id, id));
  return row ? toRow(row) : null;
}

/** Pilihan filter pelaku HAL-27: semua user, termasuk yang nonaktif. */
export async function getUserOptions(db: DbLike, ids?: readonly string[]) {
  return db
    .select({ id: user.id, name: user.name })
    .from(user)
    .where(ids ? inArray(user.id, [...ids]) : undefined)
    .orderBy(asc(sql`lower(${user.name})`));
}
