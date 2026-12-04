import { describe, expect, it } from "vitest";

import {
  AUDIT_ACTIONS,
  AUDIT_ENTITIES,
  CABLE_COLORS,
  CABLE_TYPES,
  EFFECTIVE_DEVICE_STATUSES,
  FUNCTION_CATEGORIES,
  INTERVAL_UNITS,
  NOTIFICATION_TYPES,
  PORT_KINDS,
  RACK_FACES,
  WO_STATUSES,
  WO_TYPES,
} from "@/domain/enums";
import {
  AUDIT_ACTION_LABEL,
  AUDIT_ENTITY_LABEL,
  CABLE_COLOR_LABEL,
  CABLE_TYPE_LABEL,
  DEVICE_STATUS_LABEL,
  FUNCTION_CATEGORY_LABEL,
  INTERVAL_UNIT_LABEL,
  NOTIFICATION_TYPE_LABEL,
  PORT_KIND_LABEL,
  RACK_FACE_LABEL,
  WO_STATUS_LABEL,
  WO_TYPE_LABEL,
} from "@/lib/labels";

/** Label tampilan tidak disimpan di database (tech.md §4.1); setiap nilai enum wajib punya label. */
describe("label enum bahasa Indonesia", () => {
  const pairs: Array<[string, readonly string[], Record<string, string>]> = [
    ["kategori device function", FUNCTION_CATEGORIES, FUNCTION_CATEGORY_LABEL],
    ["status device", EFFECTIVE_DEVICE_STATUSES, DEVICE_STATUS_LABEL],
    ["sisi rack", RACK_FACES, RACK_FACE_LABEL],
    ["jenis port", PORT_KINDS, PORT_KIND_LABEL],
    ["tipe cable", CABLE_TYPES, CABLE_TYPE_LABEL],
    ["warna cable", CABLE_COLORS, CABLE_COLOR_LABEL],
    ["satuan interval", INTERVAL_UNITS, INTERVAL_UNIT_LABEL],
    ["jenis WO", WO_TYPES, WO_TYPE_LABEL],
    ["status WO", WO_STATUSES, WO_STATUS_LABEL],
    ["jenis notifikasi", NOTIFICATION_TYPES, NOTIFICATION_TYPE_LABEL],
    ["aksi audit", AUDIT_ACTIONS, AUDIT_ACTION_LABEL],
    ["jenis objek audit", AUDIT_ENTITIES, AUDIT_ENTITY_LABEL],
  ];

  it.each(pairs)("%s: setiap nilai punya label, tanpa label berlebih", (_, values, labels) => {
    expect(Object.keys(labels).sort()).toEqual([...values].sort());
    for (const value of values) expect(labels[value].trim()).not.toBe("");
  });

  it("teks sesuai design.md dan PRD", () => {
    expect(DEVICE_STATUS_LABEL).toEqual({
      stock: "Stok",
      active: "Aktif",
      maintenance: "Maintenance",
      retired: "Pensiun",
    });
    expect(WO_STATUS_LABEL).toEqual({
      scheduled: "Terjadwal",
      in_progress: "Dikerjakan",
      done: "Selesai",
      cancelled: "Dibatalkan",
    });
    expect(PORT_KIND_LABEL.power_inlet).toBe("Power inlet");
    expect(RACK_FACE_LABEL).toEqual({ front: "Depan", rear: "Belakang" });
    expect(AUDIT_ACTION_LABEL.create).toBe("Buat");
    expect(AUDIT_ENTITY_LABEL.device_function).toBe("Device function");
  });
});
