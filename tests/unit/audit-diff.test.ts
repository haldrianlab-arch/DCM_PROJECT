import { describe, expect, it } from "vitest";

import { auditDiff, auditEntityHref, auditRefIds, DELETED_REF } from "@/domain/audit-diff";

/**
 * KOM-45 Perbandingan audit (US-AUD-01 AC1; keputusan PR 8 P4): label field bahasa Indonesia,
 * nilai terbaca, field teknis disembunyikan, id diganti nama, yang berubah di atas.
 */

const RACK_1 = "11111111-1111-4111-8111-111111111111";
const RACK_2 = "22222222-2222-4222-8222-222222222222";
const refs = { [RACK_1]: "RK-A01", [RACK_2]: "RK-A02" };

const device = {
  id: "d1",
  name: "srv-db-01",
  assetTag: "DCM-0007",
  status: "active",
  rackId: RACK_1,
  positionU: 37,
  face: null,
  purchaseDate: "2024-01-15",
};

describe("auditDiff", () => {
  it("aksi Buat: kolom Sebelum kosong, semua field ditandai berubah", () => {
    const rows = auditDiff("site", null, { id: "s1", name: "Kampus Utama" });
    expect(rows).toEqual([
      { field: "name", label: "Nama", before: null, after: "Kampus Utama", changed: true },
    ]);
  });

  it("aksi Hapus: kolom Sesudah kosong", () => {
    const rows = auditDiff("site", { id: "s1", name: "Kampus Utama" }, null);
    expect(rows[0]).toMatchObject({ before: "Kampus Utama", after: null, changed: true });
  });

  it("aksi Ubah: field yang berubah di atas, lalu sisanya dalam urutan tetap", () => {
    const rows = auditDiff("device", device, { ...device, rackId: RACK_2, positionU: 10 }, refs);
    expect(rows.map((row) => [row.label, row.changed])).toEqual([
      ["Rack", true],
      ["Posisi U", true],
      ["Nama", false],
      ["Asset tag", false],
      ["Status", false],
      ["Sisi", false],
      ["Tanggal beli", false],
    ]);
    expect(rows[0]).toMatchObject({ before: "RK-A01", after: "RK-A02" });
  });

  it("nilai diformat: label enum, tanggal Indonesia, kosong menjadi tanda pisah", () => {
    const rows = auditDiff("device", null, device, refs);
    const value = (label: string) => rows.find((row) => row.label === label)?.after;
    expect(value("Status")).toBe("Aktif");
    expect(value("Tanggal beli")).toBe("15 Jan 2024");
    expect(value("Sisi")).toBe("—");
  });

  it("satuan U, W, dan meter memakai format angka Indonesia", () => {
    const rack = auditDiff("rack", null, { name: "RK-A01", heightU: 42, powerCapacityW: 5000 });
    expect(rack.find((row) => row.label === "Tinggi")?.after).toBe("42U");
    expect(rack.find((row) => row.label === "Kapasitas daya")?.after).toBe("5.000 W");
    const cable = auditDiff("cable", null, { label: "C-0001", type: "cat6", lengthM: 1.5 });
    expect(cable.find((row) => row.label === "Panjang")?.after).toBe("1,5 m");
    expect(cable.find((row) => row.label === "Tipe")?.after).toBe("Cat6");
  });

  it("id objek yang sudah dihapus tampil sebagai (sudah dihapus)", () => {
    const rows = auditDiff(
      "device",
      null,
      { ...device, rackId: "99999999-9999-4999-8999-999999999999" },
      refs,
    );
    expect(rows.find((row) => row.label === "Rack")?.after).toBe(DELETED_REF);
  });

  it("field teknis disembunyikan: id, id port cable, data internal user", () => {
    const cable = auditDiff("cable", null, {
      id: "c1",
      label: "C-0001",
      portAId: "p1",
      portBId: "p2",
      endA: "srv-db-01 · eth0",
      endB: "sw-tor-01 · port3",
    });
    expect(cable.map((row) => row.label)).toEqual(["Label", "Ujung A", "Ujung B"]);
    const user = auditDiff("user", null, {
      name: "Rina",
      email: "rina@kampus.ac.id",
      emailVerified: true,
      banReason: null,
      banned: false,
    });
    expect(user.map((row) => row.label)).toEqual(["Nama", "Email", "Status"]);
    expect(user.find((row) => row.label === "Status")?.after).toBe("Aktif");
  });

  it("user: peran dan keahlian berlabel; nonaktif tampil sebagai Status Nonaktif", () => {
    const rows = auditDiff(
      "user",
      { name: "Rina", role: "technician", skill: "it", banned: false },
      { name: "Rina", role: "technician", skill: "it", banned: true },
    );
    expect(rows[0]).toEqual({
      field: "banned",
      label: "Status",
      before: "Aktif",
      after: "Nonaktif",
      changed: true,
    });
    expect(rows.find((row) => row.label === "Keahlian")?.after).toBe("IT");
    expect(rows.find((row) => row.label === "Peran")?.after).toBe("Teknisi");
  });

  it("model: nama manufacturer langsung, id-nya tidak tampil dua kali; port template terbaca", () => {
    const rows = auditDiff("model", null, {
      name: "PowerEdge R740",
      manufacturerId: "m1",
      manufacturerName: "Dell",
      fullDepth: true,
      portTemplates: [
        { name: "eth0", kind: "data", isUplink: true },
        { name: "PSU1", kind: "power_inlet", isUplink: false },
      ],
    });
    expect(rows.map((row) => row.label)).toEqual([
      "Nama",
      "Manufacturer",
      "Full-depth",
      "Port template",
    ]);
    expect(rows.find((row) => row.label === "Full-depth")?.after).toBe("Ya");
    expect(rows.find((row) => row.label === "Port template")?.after).toBe(
      "eth0 (Data, uplink), PSU1 (Power inlet)",
    );
  });

  it("device: daftar port digabung koma", () => {
    const rows = auditDiff("device", { ...device, ports: ["eth0", "eth1"] }, null);
    expect(rows.find((row) => row.label === "Port")?.before).toBe("eth0, eth1");
  });

  it("work order: status dan tipe memakai label WO, bukan label device dan cable", () => {
    const rows = auditDiff(
      "work_order",
      { number: "WO-0012", type: "corrective", status: "scheduled" },
      { number: "WO-0012", type: "corrective", status: "cancelled" },
    );
    expect(rows[0]).toMatchObject({ label: "Status", before: "Terjadwal", after: "Dibatalkan" });
    expect(rows.find((row) => row.label === "Jenis")?.after).toBe("Korektif");
  });

  it("field yang belum dikenal tetap tampil dengan nama aslinya", () => {
    const rows = auditDiff("site", null, { name: "A", catatanBaru: "x" });
    expect(rows.map((row) => row.label)).toEqual(["Nama", "catatanBaru"]);
  });
});

describe("maintenance plan di audit (keputusan PR 9)", () => {
  it("checklist tampil sebagai daftar dan status plan sebagai Aktif/Nonaktif", () => {
    const plan = {
      id: "p1",
      title: "Cek baterai ups-01",
      active: true,
      items: ["Periksa panel indikator", "Jalankan self-test UPS"],
    };
    const rows = auditDiff("maintenance_plan", plan, {
      ...plan,
      active: false,
      items: ["Periksa panel indikator"],
    });
    expect(rows.find((r) => r.field === "items")).toMatchObject({
      label: "Checklist",
      before: "Periksa panel indikator, Jalankan self-test UPS",
      after: "Periksa panel indikator",
      changed: true,
    });
    expect(rows.find((r) => r.field === "active")).toMatchObject({
      label: "Status",
      before: "Aktif",
      after: "Nonaktif",
    });
  });
});

describe("work order di audit (keputusan PR 10, P4)", () => {
  it("centang checklist tampil sebagai perubahan Checklist dengan tanda [x]", () => {
    const wo = {
      id: "w1",
      number: "WO-0010",
      type: "preventive",
      status: "in_progress",
      items: ["[x] Periksa lampu indikator", "[ ] Periksa kipas dan aliran udara"],
    };
    const rows = auditDiff("work_order", wo, {
      ...wo,
      items: ["[x] Periksa lampu indikator", "[x] Periksa kipas dan aliran udara"],
    });
    expect(rows[0]).toMatchObject({
      field: "items",
      label: "Checklist",
      before: "[x] Periksa lampu indikator, [ ] Periksa kipas dan aliran udara",
      after: "[x] Periksa lampu indikator, [x] Periksa kipas dan aliran udara",
      changed: true,
    });
  });

  it("status dan jenis WO memakai label WO, bukan label device atau cable", () => {
    const rows = auditDiff(
      "work_order",
      { status: "scheduled", type: "corrective" },
      { status: "in_progress", type: "corrective" },
    );
    expect(rows.find((r) => r.field === "status")).toMatchObject({
      before: "Terjadwal",
      after: "Dikerjakan",
    });
    expect(rows.find((r) => r.field === "type")).toMatchObject({ after: "Korektif" });
  });
});

describe("auditRefIds dan auditEntityHref", () => {
  it("mengumpulkan id per jenis objek dari kedua sisi tanpa ganda", () => {
    const ids = auditRefIds([
      { entityType: "device", before: device, after: { ...device, rackId: RACK_2 } },
      { entityType: "device", before: null, after: device },
    ]);
    expect([...(ids.get("rack") ?? [])].sort()).toEqual([RACK_1, RACK_2]);
    expect(ids.has("site")).toBe(false);
  });

  it("tautan objek MOD-09 sesuai sitemap; maintenance plan ke HAL-18, WO ke HAL-15", () => {
    expect(auditEntityHref("device", "x")).toBe("/devices/x");
    expect(auditEntityHref("user", "x")).toBe("/users/x/edit");
    expect(auditEntityHref("room", "x")).toBe("/locations");
    expect(auditEntityHref("maintenance_plan", "x")).toBe("/maintenance-plans/x");
    expect(auditEntityHref("work_order", "x")).toBe("/work-orders/x");
  });
});
