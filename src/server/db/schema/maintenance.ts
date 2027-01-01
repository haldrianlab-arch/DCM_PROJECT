/**
 * Maintenance plan dan work order (tech.md §4.2, §5.3).
 *
 * BR-08 (satu WO terbuka per maintenance plan) dijaga langsung oleh database lewat indeks
 * unik parsial, sehingga cron yang berjalan dua kali tidak bisa membuat WO ganda (NFR-06).
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { user } from "./auth";
import { id, timestamps } from "./columns";
import { intervalUnitEnum, woStatusEnum, woTypeEnum } from "./enums";
import { devices } from "./inventory";

export const maintenancePlans = pgTable(
  "maintenance_plans",
  {
    id: id(),
    title: text("title").notNull(),
    deviceId: uuid("device_id")
      .notNull()
      .references(() => devices.id, { onDelete: "restrict" }),
    intervalValue: integer("interval_value").notNull(),
    intervalUnit: intervalUnitEnum("interval_unit").notNull(),
    /** Tanggal WIB; diperbarui saat WO preventif ditutup (BR-09). */
    nextDue: date("next_due", { mode: "string" }).notNull(),
    defaultTechnicianId: uuid("default_technician_id").references(() => user.id, {
      onDelete: "restrict",
    }),
    active: boolean("active").notNull().default(true),
    ...timestamps,
  },
  (t) => [
    check("maintenance_plans_interval_positive", sql`${t.intervalValue} > 0`),
    index("maintenance_plans_device_id_idx").on(t.deviceId),
  ],
);

/** Checklist maintenance plan; minimal satu item (dicek di aplikasi). */
export const maintenancePlanItems = pgTable(
  "maintenance_plan_items",
  {
    id: id(),
    planId: uuid("plan_id")
      .notNull()
      .references(() => maintenancePlans.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    text: text("text").notNull(),
    ...timestamps,
  },
  (t) => [index("maintenance_plan_items_plan_id_idx").on(t.planId)],
);

export const workOrders = pgTable(
  "work_orders",
  {
    id: id(),
    /** `WO-0001`, hanya dibuat lewat `server/counters.ts` (BR-15). */
    number: text("number").notNull().unique(),
    type: woTypeEnum("type").notNull(),
    title: text("title").notNull(),
    deviceId: uuid("device_id")
      .notNull()
      .references(() => devices.id, { onDelete: "restrict" }),
    planId: uuid("plan_id").references(() => maintenancePlans.id, { onDelete: "restrict" }),
    /** Deskripsi masalah; wajib untuk WO korektif (dicek di aplikasi). */
    problem: text("problem"),
    /** Tenggat, tanggal WIB (T9). */
    due: date("due", { mode: "string" }).notNull(),
    technicianId: uuid("technician_id").references(() => user.id, { onDelete: "restrict" }),
    status: woStatusEnum("status").notNull().default("scheduled"),
    resultNote: text("result_note"),
    cancelReason: text("cancel_reason"),
    startedAt: timestamp("started_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    /** Pembuat WO; NULL = Sistem (cron). */
    createdBy: uuid("created_by").references(() => user.id, { onDelete: "restrict" }),
    ...timestamps,
  },
  (t) => [
    // BR-17: preventif selalu punya maintenance plan asal, korektif tidak pernah.
    check(
      "work_orders_type_matches_plan",
      sql`(${t.type} = 'preventive') = (${t.planId} IS NOT NULL)`,
    ),
    // BR-08: satu maintenance plan hanya boleh punya satu WO terbuka.
    uniqueIndex("work_orders_one_open_per_plan")
      .on(t.planId)
      .where(sql`${t.status} IN ('scheduled', 'in_progress')`),
    index("work_orders_device_id_idx").on(t.deviceId),
    index("work_orders_technician_id_idx").on(t.technicianId),
    index("work_orders_status_idx").on(t.status),
    index("work_orders_due_idx").on(t.due),
  ],
);

/** Checklist WO: disalin dari maintenance plan (preventif) atau diisi Admin (korektif). */
export const workOrderItems = pgTable(
  "work_order_items",
  {
    id: id(),
    workOrderId: uuid("work_order_id")
      .notNull()
      .references(() => workOrders.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    text: text("text").notNull(),
    done: boolean("done").notNull().default(false),
    doneAt: timestamp("done_at", { withTimezone: true }),
    doneBy: uuid("done_by").references(() => user.id, { onDelete: "restrict" }),
    ...timestamps,
  },
  (t) => [index("work_order_items_work_order_id_idx").on(t.workOrderId)],
);

/**
 * Foto bukti WO (US-PHOTO-01, PR 14). Isi berkas ada di Vercel Blob private (produksi dan
 * preview) atau folder lokal (`server/photo-storage.ts`); tabel ini menyimpan letaknya
 * (`pathname`) dan data untuk ditampilkan. Paling banyak 3 per WO, dijaga server action.
 */
export const workOrderPhotos = pgTable(
  "work_order_photos",
  {
    id: id(),
    workOrderId: uuid("work_order_id")
      .notNull()
      .references(() => workOrders.id, { onDelete: "cascade" }),
    pathname: text("pathname").notNull().unique(),
    fileName: text("file_name").notNull(),
    contentType: text("content_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    uploadedBy: uuid("uploaded_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    ...timestamps,
  },
  (t) => [
    index("work_order_photos_work_order_id_idx").on(t.workOrderId),
    check("work_order_photos_size_positive", sql`${t.sizeBytes} > 0`),
  ],
);
