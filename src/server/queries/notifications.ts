/**
 * Query baca notifikasi (KOM-30 lonceng, HAL-05; US-NOTIF-03) dan eksekusi jadwal otomatis
 * terakhir (HAL-13, keputusan PR 11 P2). Setiap fungsi notifikasi menerima `userId` user yang
 * login dan hanya membaca notifikasi miliknya (AC3). Menerima `db` (koneksi biasa atau
 * transaksi) agar dapat diuji di dalam transaksi yang dibatalkan.
 */
import { and, count, desc, eq, isNull } from "drizzle-orm";

import type { CronSummary } from "@/domain/cron-rules";
import type { IsoDate } from "@/domain/dates";
import type { NotificationType } from "@/domain/enums";
import type { LastCronRun } from "@/domain/notification-messages";
import { clampPage, PAGE_SIZE } from "@/lib/list-params";
import { cronRuns, notifications, workOrders } from "@/server/db/schema";
import type { ListPage } from "./catalog";
import type { DbLike } from "./locations";

/** KOM-30: jumlah notifikasi terbaru di dropdown lonceng. */
export const BELL_LATEST = 5;

export type NotificationRow = {
  id: string;
  type: NotificationType;
  createdAt: Date;
  read: boolean;
  workOrderId: string;
  wo: { number: string; title: string; due: IsoDate };
};

export type NotificationSummary = { unread: number; latest: NotificationRow[] };

const columns = {
  id: notifications.id,
  type: notifications.type,
  createdAt: notifications.createdAt,
  readAt: notifications.readAt,
  workOrderId: notifications.workOrderId,
  number: workOrders.number,
  title: workOrders.title,
  due: workOrders.due,
};

type Selected = {
  id: string;
  type: NotificationType;
  createdAt: Date;
  readAt: Date | null;
  workOrderId: string;
  number: string;
  title: string;
  due: IsoDate;
};

function toRow(row: Selected): NotificationRow {
  return {
    id: row.id,
    type: row.type,
    createdAt: row.createdAt,
    read: row.readAt !== null,
    workOrderId: row.workOrderId,
    wo: { number: row.number, title: row.title, due: row.due },
  };
}

/** Terbaru di atas (HAL-05); id sebagai penentu urutan untuk waktu yang sama. */
function latestFirst(db: DbLike, userId: string) {
  return db
    .select(columns)
    .from(notifications)
    .innerJoin(workOrders, eq(workOrders.id, notifications.workOrderId))
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt), desc(notifications.id));
}

/** US-NOTIF-03 AC1: jumlah belum dibaca. */
export async function countUnread(db: DbLike, userId: string): Promise<number> {
  const [row] = await db
    .select({ value: count() })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  return row?.value ?? 0;
}

/** KOM-30: jumlah belum dibaca dan 5 notifikasi terbaru. */
export async function getNotificationSummary(
  db: DbLike,
  userId: string,
): Promise<NotificationSummary> {
  const [unread, latest] = await Promise.all([
    countUnread(db, userId),
    latestFirst(db, userId).limit(BELL_LATEST),
  ]);
  return { unread, latest: latest.map(toRow) };
}

/** HAL-05: semua notifikasi user, 25 per halaman. */
export async function listNotifications(
  db: DbLike,
  userId: string,
  requestedPage: number,
): Promise<ListPage<NotificationRow> & { unread: number }> {
  const [[{ total }], unread] = await Promise.all([
    db.select({ total: count() }).from(notifications).where(eq(notifications.userId, userId)),
    countUnread(db, userId),
  ]);
  const page = clampPage(requestedPage, total);
  const rows = await latestFirst(db, userId)
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  return { rows: rows.map(toRow), total, page, unread };
}

/** HAL-13 (Admin): eksekusi jadwal otomatis terakhir, apa pun pemicunya. */
export async function getLastCronRun(db: DbLike): Promise<LastCronRun | null> {
  const [row] = await db
    .select({ startedAt: cronRuns.startedAt, ok: cronRuns.ok, summary: cronRuns.summary })
    .from(cronRuns)
    .orderBy(desc(cronRuns.startedAt), desc(cronRuns.id))
    .limit(1);
  if (!row) return null;
  return {
    startedAt: row.startedAt,
    ok: row.ok,
    summary: (row.summary as CronSummary | null) ?? null,
  };
}
