/**
 * Lokasi tiga tingkat: site → room → rack (tech.md §4.2, PRD Asumsi 6).
 * Hapus memakai RESTRICT: site berisi room dan room berisi rack tidak bisa dihapus (BR-14).
 */
import { sql } from "drizzle-orm";
import { check, integer, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";

import { id, timestamps } from "./columns";

export const sites = pgTable("sites", {
  id: id(),
  name: text("name").notNull().unique(),
  ...timestamps,
});

export const rooms = pgTable(
  "rooms",
  {
    id: id(),
    siteId: uuid("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    ...timestamps,
  },
  // Unik di dalam site yang sama; nama sama di site lain boleh (US-LOC-01 AC4).
  (t) => [unique("rooms_site_name_unique").on(t.siteId, t.name)],
);

export const racks = pgTable(
  "racks",
  {
    id: id(),
    roomId: uuid("room_id")
      .notNull()
      .references(() => rooms.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    heightU: integer("height_u").notNull().default(42),
    powerCapacityW: integer("power_capacity_w"),
    ...timestamps,
  },
  (t) => [
    unique("racks_room_name_unique").on(t.roomId, t.name),
    check("racks_height_u_range", sql`${t.heightU} BETWEEN 1 AND 60`),
    check(
      "racks_power_capacity_positive",
      sql`${t.powerCapacityW} IS NULL OR ${t.powerCapacityW} > 0`,
    ),
  ],
);
