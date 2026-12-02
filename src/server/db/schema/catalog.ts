/**
 * Katalog: manufacturer, device function, model, dan port template (tech.md §4.2).
 * Port template ikut terhapus bersama modelnya; model yang masih dipakai device ditolak
 * (RESTRICT di tabel devices).
 */
import { sql } from "drizzle-orm";
import { boolean, check, integer, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";

import { id, timestamps } from "./columns";
import { functionCategoryEnum, portKindEnum } from "./enums";

export const manufacturers = pgTable("manufacturers", {
  id: id(),
  name: text("name").notNull().unique(),
  ...timestamps,
});

export const deviceFunctions = pgTable("device_functions", {
  id: id(),
  name: text("name").notNull().unique(),
  category: functionCategoryEnum("category").notNull(),
  ...timestamps,
});

export const models = pgTable(
  "models",
  {
    id: id(),
    manufacturerId: uuid("manufacturer_id")
      .notNull()
      .references(() => manufacturers.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    /** 0 = device 0U (misalnya PDU vertikal). */
    heightU: integer("height_u").notNull(),
    fullDepth: boolean("full_depth").notNull().default(false),
    maxPowerW: integer("max_power_w"),
    ...timestamps,
  },
  (t) => [
    unique("models_manufacturer_name_unique").on(t.manufacturerId, t.name),
    check("models_height_u_range", sql`${t.heightU} BETWEEN 0 AND 60`),
    check("models_max_power_non_negative", sql`${t.maxPowerW} IS NULL OR ${t.maxPowerW} >= 0`),
  ],
);

/**
 * Port bawaan model. Disalin menjadi port device saat device dibuat (BR-20). Kolom
 * `position` menjaga urutan tampil sesuai urutan input Admin.
 * Hapus: ikut terhapus bersama modelnya (bagian dari model, tech.md §4.3).
 */
export const portTemplates = pgTable(
  "port_templates",
  {
    id: id(),
    modelId: uuid("model_id")
      .notNull()
      .references(() => models.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    kind: portKindEnum("kind").notNull(),
    connector: text("connector"),
    isUplink: boolean("is_uplink").notNull().default(false),
    position: integer("position").notNull(),
    ...timestamps,
  },
  (t) => [
    unique("port_templates_model_name_unique").on(t.modelId, t.name),
    // Uplink hanya berlaku untuk port data (BR-22).
    check("port_templates_uplink_data_only", sql`NOT ${t.isUplink} OR ${t.kind} = 'data'`),
  ],
);
