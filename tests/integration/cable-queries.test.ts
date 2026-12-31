import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";

import { resetDemoData } from "../../db/seed/reset";
import type { ImpactPanelData } from "@/domain/chain-impact";
import { getDb } from "@/server/db/client";
import { cables, devices, workOrders } from "@/server/db/schema";
import {
  getCableFilterDevices,
  getCableForEdit,
  getCableFormOptions,
  getImpactPanel,
  listCables,
  type CableListFilters,
} from "@/server/queries/cables";
import type { DbLike } from "@/server/queries/locations";
import { withRollback } from "./db-helpers";
import { canRunAuthTests, SEED_PASSWORD } from "./helpers";

/**
 * Query cable (HAL-11, HAL-12) dan panel dampak (KOM-36, US-IMP-01 s.d. US-IMP-05) terhadap
 * 61 cable demo (PR 7, jalur daya A/B PR 9; jalur cadangan Maintenance PR 10 P1). Panel dampak adalah area rawan R4 (arah cable A/B, berantai, jalur
 * cadangan); hasil dari data demo dicocokkan dengan tabel di plans/07-cable.md. Perubahan
 * data (tukar ujung A/B, cable tambahan) dilakukan di transaksi yang selalu dibatalkan.
 */
const db = getDb();
const all: CableListFilters = { q: "", page: 1 };

async function deviceId(name: string, conn: DbLike = db) {
  const [row] = await conn.select({ id: devices.id }).from(devices).where(eq(devices.name, name));
  return row.id;
}

async function labels(filters: Partial<CableListFilters>) {
  const page = await listCables(db, { ...all, ...filters });
  return page.rows.map((row) => row.label);
}

async function panelOf(name: string, conn: DbLike = db) {
  return getImpactPanel(conn, await deviceId(name, conn));
}

/** Ringkasan panel yang mudah dibaca: [nama, kedalaman, via, arah, hasil] per baris. */
function rowsOf(panel: ImpactPanelData, group: "data" | "power") {
  return (
    panel.groups
      .find((g) => g.group === group)
      ?.rows.map((r) => [r.deviceName, r.depth, r.via?.name ?? null, r.direction, r.outcome]) ?? []
  );
}

describe.skipIf(!canRunAuthTests)("query cable", () => {
  beforeAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
  });

  describe("HAL-11 daftar cable", () => {
    it("25 baris per halaman urut label; halaman berikutnya lanjut dari label ke-26 (61 cable demo)", async () => {
      const first = await listCables(db, all);
      expect(first.total).toBe(61);
      expect(first.rows).toHaveLength(25);
      expect(first.rows[0]).toEqual({
        id: expect.any(String),
        label: "C-0001",
        type: "cat6",
        color: "blue",
        lengthM: 1,
        a: { deviceId: expect.any(String), deviceName: "srv-web-01", portName: "eth0" },
        b: { deviceId: expect.any(String), deviceName: "sw-tor-01", portName: "port1" },
      });
      const second = await listCables(db, { ...all, page: 2 });
      expect(second.rows.map((r) => r.label)).toEqual(
        Array.from({ length: 25 }, (_, i) => `C-${String(i + 26).padStart(4, "0")}`),
      );
      const third = await listCables(db, { ...all, page: 3 });
      expect(third.rows.map((r) => r.label)).toEqual(
        Array.from({ length: 11 }, (_, i) => `C-${String(i + 51).padStart(4, "0")}`),
      );
    });

    it("cari label atau nama device di ujung A maupun B", async () => {
      expect(await labels({ q: "srv-db-01" })).toEqual(["C-0002", "C-0015", "C-0016"]);
      expect(await labels({ q: "c-0046" })).toEqual(["C-0046"]);
      expect(await labels({ q: "tidak-ada" })).toEqual([]);
    });

    it("filter tipe dan device (ujung mana pun), bisa digabung dengan cari", async () => {
      expect(await labels({ type: "fiber" })).toEqual(["C-0036", "C-0037", "C-0038", "C-0039"]);
      expect(await labels({ deviceId: await deviceId("ups-01") })).toEqual([
        "C-0040",
        "C-0041",
        "C-0042",
        "C-0043",
      ]);
      expect(
        await labels({ deviceId: await deviceId("sw-tor-02"), type: "cat6", q: "srv-app" }),
      ).toEqual(["C-0004", "C-0005"]);
    });

    it("pilihan filter device: hanya device yang punya cable, urut nama", async () => {
      const options = await getCableFilterDevices(db);
      expect(options).toHaveLength(29);
      expect(options.map((d) => d.name)).toContain("ups-02");
      expect(options.map((d) => d.name)).not.toContain("crac-01");
      const sorted = [...options.map((d) => d.name)].sort((a, b) =>
        a.localeCompare(b, "id", { numeric: true }),
      );
      expect(options.map((d) => d.name)).toEqual(sorted);
    });
  });

  describe("HAL-12 pilihan form cable", () => {
    it("hanya device berstatus tersimpan Aktif (US-CAB-01 AC7); port berisi label cable yang memakainya", async () => {
      const options = await getCableFormOptions(db);
      const names = options.devices.map((d) => d.name);
      expect(names).toContain("srv-db-01");
      expect(names).not.toContain("srv-app-03");
      const db01 = options.devices.find((d) => d.name === "srv-db-01")!;
      expect(db01.location).toContain("RK-A01");
      expect(db01.ports.map((p) => [p.name, p.kind, p.isUplink, p.usedBy])).toEqual([
        ["eth0", "data", true, "C-0002"],
        ["eth1", "data", true, null],
        ["PSU1", "power_inlet", false, "C-0015"],
        ["PSU2", "power_inlet", false, "C-0016"],
      ]);
      expect(options.labels).toHaveLength(61);
    });

    it("device Maintenance (Aktif dengan WO Dikerjakan) tetap dapat dipilih", async () => {
      await withRollback(async (tx) => {
        await tx.insert(workOrders).values({
          number: "WO-UJI-CAB",
          type: "corrective",
          title: "WO uji",
          deviceId: await deviceId("fw-01", tx),
          due: "2026-12-04",
          status: "in_progress",
        });
        const options = await getCableFormOptions(tx);
        expect(options.devices.map((d) => d.name)).toContain("fw-01");
      });
    });

    it("mode ubah: port milik cable yang diubah tidak dianggap terpakai", async () => {
      const [c2] = await db.select().from(cables).where(eq(cables.label, "C-0002"));
      const options = await getCableFormOptions(db, c2.id);
      const db01 = options.devices.find((d) => d.name === "srv-db-01")!;
      expect(db01.ports.find((p) => p.name === "eth0")?.usedBy).toBeNull();
      const tor = options.devices.find((d) => d.name === "sw-tor-01")!;
      expect(tor.ports.find((p) => p.name === "port2")?.usedBy).toBeNull();
      expect(tor.ports.find((p) => p.name === "port1")?.usedBy).toBe("C-0001");
    });

    it("cable untuk diubah: atribut, port, dan device kedua ujung; id tidak ada → null", async () => {
      const [c13] = await db.select().from(cables).where(eq(cables.label, "C-0013"));
      expect(await getCableForEdit(db, c13.id)).toMatchObject({
        label: "C-0013",
        type: "power",
        color: "black",
        lengthM: 1.5,
        deviceAId: await deviceId("pdu-a01-a"),
        deviceBId: await deviceId("srv-web-01"),
        a: { deviceName: "pdu-a01-a", portName: "outlet1" },
        b: { deviceName: "srv-web-01", portName: "PSU1" },
      });
      expect(await getCableForEdit(db, "6f1c2b8e-4a5d-4c3b-9e7f-1a2b3c4d5e6f")).toBeNull();
    });
  });

  describe("KOM-36 panel dampak dari data demo (R4)", () => {
    it("US-IMP-04: ups-01 (jalur A) → 4 PDU-A ikut mati; device di belakangnya tetap menyala lewat PDU-B, kecuali srv-backup-01 yang PSU2-nya kosong", async () => {
      const panel = await panelOf("ups-01");
      expect([panel.total, panel.direct]).toEqual([23, 4]);
      expect(panel.groups.map((g) => [g.group, g.deviceCount, g.outcomes])).toEqual([
        ["power", 23, { down: 5, backup: 18, backup_maintenance: 0 }],
      ]);
      const pdu = (name: string) => [name, 1, null, "downstream", "down"];
      const via = (name: string, pduName: string, outcome = "backup") => [
        name,
        2,
        pduName,
        "downstream",
        outcome,
      ];
      expect(rowsOf(panel, "power")).toEqual([
        pdu("pdu-a01-a"),
        ...["core-sw-01", "fw-01", "srv-db-01", "srv-web-01", "srv-web-02", "sw-tor-01"].map((n) =>
          via(n, "pdu-a01-a"),
        ),
        pdu("pdu-a02-a"),
        ...["srv-app-01", "srv-app-02", "srv-db-02", "sw-tor-02"].map((n) => via(n, "pdu-a02-a")),
        pdu("pdu-a03-a"),
        ...["srv-file-01", "srv-mail-01", "srv-web-03", "sw-tor-03"].map((n) =>
          via(n, "pdu-a03-a"),
        ),
        pdu("pdu-a04-a"),
        via("srv-backup-01", "pdu-a04-a", "down"),
        ...["srv-lms-01", "srv-lms-02", "stor-01", "sw-tor-04"].map((n) => via(n, "pdu-a04-a")),
      ]);
      const direct = panel.groups[0].rows[0];
      expect(direct.links).toEqual([
        { peerPort: "inlet", rootPort: "outlet1", cableLabel: "C-0040" },
      ]);
    });

    it("US-IMP-04: ups-02 (jalur B) → 4 PDU-B ikut mati; 18 device tetap menyala lewat PDU-A", async () => {
      const panel = await panelOf("ups-02");
      expect([panel.total, panel.direct]).toEqual([22, 4]);
      expect(panel.groups[0].outcomes).toEqual({ down: 4, backup: 18, backup_maintenance: 0 });
      expect(rowsOf(panel, "power").map((r) => r[0])).not.toContain("srv-backup-01");
    });

    it("US-IMP-03: pdu-a01-a → keenam device tetap menyala lewat PDU-B; ups-01 di hulu tanpa label", async () => {
      const panel = await panelOf("pdu-a01-a");
      expect(panel.total).toBe(7);
      expect(rowsOf(panel, "power")).toEqual([
        ["core-sw-01", 1, null, "downstream", "backup"],
        ["fw-01", 1, null, "downstream", "backup"],
        ["srv-db-01", 1, null, "downstream", "backup"],
        ["srv-web-01", 1, null, "downstream", "backup"],
        ["srv-web-02", 1, null, "downstream", "backup"],
        ["sw-tor-01", 1, null, "downstream", "backup"],
        ["ups-01", 1, null, "upstream", null],
      ]);
    });

    it("US-IMP-03: pdu-a04-a → srv-backup-01 ikut mati karena hanya PSU1 yang dicolok", async () => {
      const panel = await panelOf("pdu-a04-a");
      expect(panel.groups[0].outcomes).toEqual({ down: 1, backup: 4, backup_maintenance: 0 });
      expect(rowsOf(panel, "power").find((r) => r[0] === "srv-backup-01")).toEqual([
        "srv-backup-01",
        1,
        null,
        "downstream",
        "down",
      ]);
    });

    it("US-IMP-05: core-sw-01 → 4 switch ToR dan 12 server ikut terputus (arah dari port uplink, BR-22)", async () => {
      const panel = await panelOf("core-sw-01");
      // 16 di kelompok Data, ditambah dua PDU RK-A01 di hulu kelompok Daya.
      expect(panel.total).toBe(18);
      expect(panel.groups.map((g) => [g.group, g.deviceCount])).toEqual([
        ["data", 16],
        ["power", 2],
      ]);
      const rows = rowsOf(panel, "data");
      expect(rows.slice(0, 4)).toEqual([
        ["sw-tor-01", 1, null, "downstream", "down"],
        ["srv-db-01", 2, "sw-tor-01", "downstream", "down"],
        ["srv-web-01", 2, "sw-tor-01", "downstream", "down"],
        ["srv-web-02", 2, "sw-tor-01", "downstream", "down"],
      ]);
      expect(rows.every((r) => r[4] === "down")).toBe(true);
      expect(rows.filter((r) => r[1] === 1).map((r) => r[0])).toEqual([
        "sw-tor-01",
        "sw-tor-02",
        "sw-tor-03",
        "sw-tor-04",
      ]);
    });

    it("US-IMP-01: sw-tor-02 → core-sw-01 di hulu, tiga server di hilir ikut terputus", async () => {
      const panel = await panelOf("sw-tor-02");
      expect(panel.total).toBe(6);
      expect(rowsOf(panel, "data")).toEqual([
        ["core-sw-01", 1, null, "upstream", null],
        ["srv-app-01", 1, null, "downstream", "down"],
        ["srv-app-02", 1, null, "downstream", "down"],
        ["srv-db-02", 1, null, "downstream", "down"],
      ]);
      const core = panel.groups[0].rows[0];
      expect(core.links).toEqual([{ peerPort: "eth2", rootPort: "uplink1", cableLabel: "C-0037" }]);
    });

    it("US-IMP-01 AC1: srv-db-01 → 3 device di hulu (ToR, dua PDU) dengan pasangan port", async () => {
      const panel = await panelOf("srv-db-01");
      expect(panel.total).toBe(3);
      expect(panel.groups.map((g) => [g.group, g.deviceCount])).toEqual([
        ["data", 1],
        ["power", 2],
      ]);
      expect(panel.groups[0].rows[0]).toMatchObject({
        deviceName: "sw-tor-01",
        direction: "upstream",
        outcome: null,
        links: [{ peerPort: "port2", rootPort: "eth0", cableLabel: "C-0002" }],
      });
      expect(panel.groups[1].rows.map((r) => [r.deviceName, r.links[0].rootPort])).toEqual([
        ["pdu-a01-a", "PSU1"],
        ["pdu-a01-b", "PSU2"],
      ]);
    });

    it("US-IMP-01 AC2: device tanpa cable → panel kosong", async () => {
      expect(await panelOf("crac-01")).toEqual({ total: 0, direct: 0, groups: [] });
    });

    it("P1 PR 10 (BR-21): ups-02 punya WO Dikerjakan → 18 device di belakang ups-01 berlabel jalur cadangan Maintenance", async () => {
      await withRollback(async (tx) => {
        const [wo] = await tx
          .insert(workOrders)
          .values({
            number: "WO-UJI-P1",
            type: "corrective",
            title: "Ganti baterai ups-02",
            deviceId: await deviceId("ups-02", tx),
            problem: "Baterai ups-02 diganti.",
            due: "2026-12-30",
            status: "in_progress",
          })
          .returning();
        const panel = await panelOf("ups-01", tx);
        expect(panel.groups[0].outcomes).toEqual({ down: 5, backup: 0, backup_maintenance: 18 });
        expect(panel.groups[0].maintenanceCauses).toEqual([
          { id: wo.deviceId, name: "ups-02", woNumbers: ["WO-UJI-P1"] },
        ]);
        const server = panel.groups[0].rows.find((r) => r.deviceName === "srv-web-01");
        expect(server).toMatchObject({ outcome: "backup_maintenance", causes: [wo.deviceId] });
        // srv-backup-01 tetap "Ikut mati": PSU2-nya memang tidak tersambung.
        expect(rowsOf(panel, "power").find((r) => r[0] === "srv-backup-01")?.[4]).toBe("down");
      });
    });

    it("P1 PR 10: WO Dikerjakan demo srv-db-01 tidak mengubah panel karena srv-db-01 tidak menyuplai device lain", async () => {
      const panel = await panelOf("ups-01");
      expect(panel.groups[0].maintenanceCauses).toEqual([]);
      expect(panel.groups[0].outcomes.backup_maintenance).toBe(0);
    });

    it("US-IMP-01 AC3 (R4): hasil sama walau ujung A dan B cable data serta daya dicatat terbalik", async () => {
      const before = {
        ups: await panelOf("ups-01"),
        core: await panelOf("core-sw-01"),
        tor: await panelOf("sw-tor-01"),
      };
      await withRollback(async (tx) => {
        for (const label of ["C-0001", "C-0013", "C-0037", "C-0041", "C-0045"]) {
          const [cable] = await tx.select().from(cables).where(eq(cables.label, label));
          await tx
            .update(cables)
            .set({ portAId: cable.portBId, portBId: cable.portAId })
            .where(eq(cables.id, cable.id));
        }
        expect(await panelOf("ups-01", tx)).toEqual(before.ups);
        expect(await panelOf("core-sw-01", tx)).toEqual(before.core);
        expect(await panelOf("sw-tor-01", tx)).toEqual(before.tor);
      });
    });

    it("US-IMP-02 AC4: panel dihitung dari cable saat ini (cable dilepas → device hilang dari panel)", async () => {
      await withRollback(async (tx) => {
        await tx.delete(cables).where(eq(cables.label, "C-0036"));
        const panel = await panelOf("core-sw-01", tx);
        expect(panel.total).toBe(14);
        expect(rowsOf(panel, "data").map((r) => r[0])).not.toContain("sw-tor-01");
      });
    });
  });
});
