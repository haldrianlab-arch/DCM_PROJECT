/**
 * Tabel sistem: notifikasi, audit log, counter nomor berurutan, dan riwayat cron
 * (tech.md §4.2).
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import type { CounterName } from "../../../domain/enums";
import { user } from "./auth";
import { id, timestamps } from "./columns";
import { auditActionEnum, auditEntityEnum, notificationTypeEnum } from "./enums";
import { workOrders } from "./maintenance";

export const notifications = pgTable(
  "notifications",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    type: notificationTypeEnum("type").notNull(),
    workOrderId: uuid("work_order_id")
      .notNull()
      .references(() => workOrders.id, { onDelete: "restrict" }),
    readAt: timestamp("read_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    // NFR-06: cron yang berjalan berulang tidak membuat pengingat ganda. Penugasan
    // dikecualikan karena WO yang dipindah lalu dikembalikan boleh memberi tahu lagi.
    uniqueIndex("notifications_once_per_wo")
      .on(t.userId, t.workOrderId, t.type)
      .where(sql`${t.type} <> 'assigned'`),
    index("notifications_user_id_idx").on(t.userId),
  ],
);

/**
 * Audit log (T7, US-AUD-01). Hanya ditulis lewat `writeAudit` di dalam transaksi perubahan
 * datanya; aplikasi tidak punya fungsi ubah atau hapus (AC3). Tanpa `updated_at`.
 */
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: id(),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
    /** Pelaku; NULL = Sistem (cron). */
    actorId: uuid("actor_id").references(() => user.id, { onDelete: "restrict" }),
    action: auditActionEnum("action").notNull(),
    entityType: auditEntityEnum("entity_type").notNull(),
    entityId: uuid("entity_id").notNull(),
    /** Nama objek saat dicatat, agar tetap terbaca walau objeknya sudah dihapus. */
    entityLabel: text("entity_label").notNull(),
    before: jsonb("before").$type<Record<string, unknown>>(),
    after: jsonb("after").$type<Record<string, unknown>>(),
  },
  (t) => [
    index("audit_logs_entity_idx").on(t.entityType, t.entityId),
    index("audit_logs_at_idx").on(t.at),
    index("audit_logs_actor_id_idx").on(t.actorId),
  ],
);

/**
 * Nilai terakhir setiap nomor berurutan (T15). Dinaikkan di dalam transaksi pembuat
 * device/WO, sehingga nomor tidak melompat bila transaksi gagal.
 */
export const counters = pgTable("counters", {
  name: text("name").$type<CounterName>().primaryKey(),
  value: integer("value").notNull(),
  ...timestamps,
});

/** Riwayat eksekusi cron harian untuk menelusuri kegagalan (risiko R2). */
export const cronRuns = pgTable(
  "cron_runs",
  {
    id: id(),
    /** Tanggal "hari ini" WIB yang dipakai eksekusi itu. */
    runDate: date("run_date", { mode: "string" }).notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    ok: boolean("ok"),
    summary: jsonb("summary").$type<Record<string, unknown>>(),
    ...timestamps,
  },
  (t) => [index("cron_runs_run_date_idx").on(t.runDate)],
);
