/**
 * Device, port, dan cable (tech.md §4.2).
 *
 * Aturan yang dijaga database di sini adalah pengaman terakhir; pesan untuk user tetap
 * berasal dari pemeriksaan di server action (tabrakan posisi BR-03, jenis port BR-06,
 * arah daya T8, room device = room rack).
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  numeric,
  pgTable,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

import { deviceFunctions, models } from "./catalog";
import { id, timestamps } from "./columns";
import { cableTypeEnum, deviceStatusEnum, portKindEnum, rackFaceEnum } from "./enums";
import { racks, rooms } from "./locations";

export const devices = pgTable(
  "devices",
  {
    id: id(),
    /** `DCM-0001`, hanya dibuat lewat `server/counters.ts` (BR-07). */
    assetTag: text("asset_tag").notNull().unique(),
    name: text("name").notNull().unique(),
    modelId: uuid("model_id")
      .notNull()
      .references(() => models.id, { onDelete: "restrict" }),
    functionId: uuid("function_id")
      .notNull()
      .references(() => deviceFunctions.id, { onDelete: "restrict" }),
    /** Unik bila diisi; PostgreSQL mengizinkan banyak NULL pada kolom unik. */
    serial: text("serial").unique(),
    /** Maintenance tidak disimpan; diturunkan dari WO Dikerjakan (T14). */
    status: deviceStatusEnum("status").notNull(),
    roomId: uuid("room_id").references(() => rooms.id, { onDelete: "restrict" }),
    rackId: uuid("rack_id").references(() => racks.id, { onDelete: "restrict" }),
    face: rackFaceEnum("face"),
    /** U terbawah yang ditempati (BR-01). Kosong untuk 0U dan device tanpa rack. */
    positionU: integer("position_u"),
    purchaseDate: date("purchase_date", { mode: "string" }),
    vendor: text("vendor"),
    warrantyEnd: date("warranty_end", { mode: "string" }),
    ...timestamps,
  },
  (t) => [
    // BR-05: Stok/Pensiun tidak punya penempatan; Aktif wajib punya room.
    check(
      "devices_unplaced_when_inactive",
      sql`${t.status} = 'active' OR (${t.roomId} IS NULL AND ${t.rackId} IS NULL AND ${t.face} IS NULL AND ${t.positionU} IS NULL)`,
    ),
    check("devices_active_has_room", sql`${t.status} <> 'active' OR ${t.roomId} IS NOT NULL`),
    // Rack hanya bila punya room (PRD Lampiran C). Kesamaan room device dan room rack dicek di aplikasi.
    check("devices_rack_needs_room", sql`${t.rackId} IS NULL OR ${t.roomId} IS NOT NULL`),
    // Sisi dan posisi U selalu berpasangan, dan hanya ada di dalam rack.
    check("devices_face_position_pair", sql`(${t.face} IS NULL) = (${t.positionU} IS NULL)`),
    check("devices_position_needs_rack", sql`${t.positionU} IS NULL OR ${t.rackId} IS NOT NULL`),
    check("devices_position_u_min", sql`${t.positionU} IS NULL OR ${t.positionU} >= 1`),
    index("devices_room_id_idx").on(t.roomId),
    index("devices_rack_id_idx").on(t.rackId),
    index("devices_model_id_idx").on(t.modelId),
    index("devices_function_id_idx").on(t.functionId),
    index("devices_status_idx").on(t.status),
  ],
);

/**
 * Port device: salinan port template saat device dibuat (BR-20), atau ditambah manual
 * (`is_manual`, US-DEV-06). Ikut terhapus bersama device-nya (tech.md §4.3).
 */
export const ports = pgTable(
  "ports",
  {
    id: id(),
    deviceId: uuid("device_id")
      .notNull()
      .references(() => devices.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    kind: portKindEnum("kind").notNull(),
    connector: text("connector"),
    isUplink: boolean("is_uplink").notNull().default(false),
    isManual: boolean("is_manual").notNull().default(false),
    position: integer("position").notNull(),
    ...timestamps,
  },
  (t) => [
    unique("ports_device_name_unique").on(t.deviceId, t.name),
    check("ports_uplink_data_only", sql`NOT ${t.isUplink} OR ${t.kind} = 'data'`),
  ],
);

/**
 * Cable antara dua port (T8). Untuk cable daya: port A = power outlet, port B = power inlet.
 * Satu port hanya satu cable (BR-06): unik di setiap kolom; satu port yang muncul sebagai A
 * di satu cable dan B di cable lain dicek di server action (TR5).
 */
export const cables = pgTable(
  "cables",
  {
    id: id(),
    label: text("label").notNull().unique(),
    type: cableTypeEnum("type").notNull(),
    color: text("color"),
    /** Meter, dua angka desimal (1,5 m). */
    lengthM: numeric("length_m", { precision: 6, scale: 2, mode: "number" }),
    portAId: uuid("port_a_id")
      .notNull()
      .references(() => ports.id, { onDelete: "restrict" }),
    portBId: uuid("port_b_id")
      .notNull()
      .references(() => ports.id, { onDelete: "restrict" }),
    ...timestamps,
  },
  (t) => [
    unique("cables_port_a_unique").on(t.portAId),
    unique("cables_port_b_unique").on(t.portBId),
    check("cables_distinct_ports", sql`${t.portAId} <> ${t.portBId}`),
    check("cables_length_positive", sql`${t.lengthM} IS NULL OR ${t.lengthM} > 0`),
  ],
);
