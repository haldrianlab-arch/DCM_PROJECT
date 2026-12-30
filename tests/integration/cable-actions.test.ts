import { and, asc, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { resetDemoData } from "../../db/seed/reset";
import { getDb } from "@/server/db/client";
import { auditLogs, cables, devices, ports, workOrders } from "@/server/db/schema";
import { getImpactPanel } from "@/server/queries/cables";
import { uniqueName } from "./db-helpers";
import { canRunAuthTests, SEED_PASSWORD, sessionHeaders } from "./helpers";

/**
 * Server action cable (US-CAB-01, US-CAB-02) dijalankan sungguhan terhadap data demo: hak
 * akses, aturan sambungan (BR-06, AC2-AC8), arah simpan cable daya (T8), audit, dan dua Admin
 * yang menyambung port yang sama bersamaan (TR5). Port yang dipakai adalah port kosong di
 * device demo; database dikembalikan ke data demo di akhir.
 */
let currentHeaders = new Headers();
vi.mock("next/headers", () => ({ headers: async () => currentHeaders }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const { createCable, deleteCable, updateCable } = await import("@/server/actions/cables");

const db = getDb();
const as = {} as Record<"admin" | "technician" | "viewer", Headers>;
const anyId = "6f1c2b8e-4a5d-4c3b-9e7f-1a2b3c4d5e6f";

function unwrap<T>(result: { ok: true; data: T } | { ok: false; message: string }): T {
  if (!result.ok) throw new Error(result.message);
  return result.data;
}

async function asAdmin<T>(fn: () => Promise<T>): Promise<T> {
  currentHeaders = as.admin;
  return fn();
}

async function portId(device: string, port: string) {
  const [row] = await db
    .select({ id: ports.id })
    .from(ports)
    .innerJoin(devices, eq(devices.id, ports.deviceId))
    .where(and(eq(devices.name, device), eq(ports.name, port)));
  return row.id;
}

async function cableInput(
  a: [string, string],
  b: [string, string],
  overrides: Record<string, unknown> = {},
) {
  return {
    portAId: await portId(...a),
    portBId: await portId(...b),
    label: uniqueName("C"),
    type: "cat6",
    color: null,
    lengthM: null,
    ...overrides,
  };
}

async function cableRow(id: string) {
  const [row] = await db.select().from(cables).where(eq(cables.id, id));
  return row;
}

async function cableByLabel(label: string) {
  const [row] = await db.select().from(cables).where(eq(cables.label, label));
  return row;
}

async function auditFor(entityId: string) {
  return db
    .select()
    .from(auditLogs)
    .where(eq(auditLogs.entityId, entityId))
    .orderBy(asc(auditLogs.at));
}

describe.skipIf(!canRunAuthTests)("server action cable", () => {
  beforeAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
    as.admin = await sessionHeaders("andi@kampus.ac.id");
    as.technician = await sessionHeaders("rina@kampus.ac.id");
    as.viewer = await sessionHeaders("sari@kampus.ac.id");
  });

  afterAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
  });

  describe("US-AUTH-03 hak akses action cable", () => {
    const input = { portAId: anyId, portBId: anyId, label: "X", type: "cat6" };
    const calls = {
      createCable: () => createCable(input),
      updateCable: () => updateCable({ ...input, id: anyId }),
      deleteCable: () => deleteCable({ id: anyId }),
    };

    for (const role of ["technician", "viewer"] as const) {
      it(`AC1: semua action cable ditolak untuk ${role}, walau dikirim langsung ke server`, async () => {
        currentHeaders = as[role];
        for (const [name, call] of Object.entries(calls)) {
          expect(await call(), name).toMatchObject({ ok: false, code: "forbidden" });
        }
      });
    }

    it("AC1: tanpa sesi → ditolak (unauthenticated)", async () => {
      currentHeaders = new Headers();
      expect(await deleteCable({ id: anyId })).toMatchObject({
        ok: false,
        code: "unauthenticated",
      });
    });
  });

  describe("US-CAB-01 menyambungkan dua port", () => {
    it("AC1: cable data tersimpan dengan atributnya; satu baris audit dengan kedua ujung terbaca", async () => {
      const input = await cableInput(["srv-db-01", "eth1"], ["sw-tor-01", "port10"], {
        label: "C-0101",
        color: "green",
        lengthM: 2.5,
      });
      const { id } = unwrap(await asAdmin(() => createCable(input)));
      expect(await cableRow(id)).toMatchObject({
        label: "C-0101",
        type: "cat6",
        color: "green",
        lengthM: 2.5,
        portAId: input.portAId,
        portBId: input.portBId,
      });
      const audit = await auditFor(id);
      expect(audit).toHaveLength(1);
      expect(audit[0]).toMatchObject({
        action: "create",
        entityType: "cable",
        entityLabel: "C-0101",
        before: null,
        after: {
          label: "C-0101",
          type: "cat6",
          color: "green",
          lengthM: 2.5,
          endA: "srv-db-01 · eth1",
          endB: "sw-tor-01 · port10",
        },
      });
    });

    it("T8: cable daya yang dipilih dari sisi inlet disimpan dengan port A = outlet", async () => {
      // PSU2 srv-backup-01 sengaja kosong di data demo (PR 9): satu-satunya PSU server yang bebas.
      const input = await cableInput(["srv-backup-01", "PSU2"], ["pdu-a04-b", "outlet10"], {
        type: "power",
      });
      const { id } = unwrap(await asAdmin(() => createCable(input)));
      const row = await cableRow(id);
      expect([row.portAId, row.portBId]).toEqual([input.portBId, input.portAId]);
      const [audit] = await auditFor(id);
      expect(audit.after).toMatchObject({
        endA: "pdu-a04-b · outlet10",
        endB: "srv-backup-01 · PSU2",
      });
    });

    it("US-IMP-02 AC4: cable baru langsung tampil di panel dampak", async () => {
      const [pdu] = await db.select().from(devices).where(eq(devices.name, "pdu-a04-b"));
      const panel = await getImpactPanel(db, pdu.id);
      const server = panel.groups[0].rows.find((r) => r.deviceName === "srv-backup-01");
      // PSU1 masih dari pdu-a04-a, jadi kini punya jalur cadangan.
      expect(server).toMatchObject({ direction: "downstream", outcome: "backup", depth: 1 });
    });

    it("AC2: port yang sudah tersambung ditolak, di kolom A maupun B cable lain, dengan label cable-nya", async () => {
      const usedAsA = await cableInput(["srv-db-01", "eth0"], ["sw-tor-01", "port11"]);
      expect(await asAdmin(() => createCable(usedAsA))).toMatchObject({
        ok: false,
        code: "conflict",
        fieldErrors: {
          portAId: "Port eth0 di srv-db-01 sudah tersambung cable C-0002. Pilih port lain.",
        },
      });
      const usedAsB = await cableInput(["srv-app-01", "eth1"], ["sw-tor-01", "port2"]);
      expect(await asAdmin(() => createCable(usedAsB))).toMatchObject({
        ok: false,
        code: "conflict",
        fieldErrors: {
          portBId: "Port port2 di sw-tor-01 sudah tersambung cable C-0002. Pilih port lain.",
        },
      });
    });

    it("AC3: port data ke port daya ditolak", async () => {
      const input = await cableInput(["srv-app-01", "eth1"], ["pdu-a02-a", "outlet10"]);
      expect(await asAdmin(() => createCable(input))).toMatchObject({
        ok: false,
        code: "validation",
        fieldErrors: { portBId: "Port data hanya dapat disambung ke port data." },
      });
    });

    it("AC4: inlet ke inlet dan outlet ke outlet ditolak", async () => {
      const inlets = await cableInput(["ups-01", "inlet"], ["crac-01", "inlet"], {
        type: "power",
      });
      const outlets = await cableInput(["pdu-a03-b", "outlet20"], ["pdu-a04-b", "outlet20"], {
        type: "power",
      });
      for (const input of [inlets, outlets]) {
        expect(await asAdmin(() => createCable(input))).toMatchObject({
          ok: false,
          code: "validation",
          fieldErrors: { portBId: "Cable daya harus menyambung power inlet ke power outlet." },
        });
      }
    });

    it("AC5: dua port di device yang sama ditolak", async () => {
      const input = await cableInput(["sw-tor-03", "port20"], ["sw-tor-03", "port21"]);
      expect(await asAdmin(() => createCable(input))).toMatchObject({
        ok: false,
        code: "validation",
        fieldErrors: {
          portBId: "Kedua ujung berada di sw-tor-03. Pilih device lain untuk Ujung B.",
        },
      });
    });

    it("AC6: label ganda ditolak di kolom label", async () => {
      const input = await cableInput(["srv-app-02", "eth1"], ["sw-tor-02", "port10"], {
        label: "C-0001",
      });
      expect(await asAdmin(() => createCable(input))).toMatchObject({
        ok: false,
        code: "conflict",
        fieldErrors: { label: "Label C-0001 sudah dipakai. Pakai label lain." },
      });
    });

    it("AC7: device Stok ditolak; device Maintenance (WO Dikerjakan) boleh", async () => {
      const stock = await cableInput(["srv-app-03", "eth0"], ["sw-tor-02", "port11"]);
      expect(await asAdmin(() => createCable(stock))).toMatchObject({
        ok: false,
        code: "validation",
        fieldErrors: {
          portAId:
            "srv-app-03 berstatus Stok. Hanya device Aktif atau Maintenance yang dapat disambung cable.",
        },
      });

      const [fw] = await db.select().from(devices).where(eq(devices.name, "fw-01"));
      await db.insert(workOrders).values({
        number: uniqueName("WO"),
        type: "corrective",
        title: "WO uji",
        deviceId: fw.id,
        due: "2026-12-04",
        status: "in_progress",
      });
      const maintenance = await cableInput(["fw-01", "port1"], ["sw-tor-02", "port12"]);
      expect(await asAdmin(() => createCable(maintenance))).toMatchObject({ ok: true });
    });

    it("AC8: tipe harus cocok dengan jenis port", async () => {
      const powerAsCat6 = await cableInput(["pdu-a03-b", "outlet11"], ["crac-02", "inlet"]);
      expect(await asAdmin(() => createCable(powerAsCat6))).toMatchObject({
        ok: false,
        code: "validation",
        fieldErrors: { type: "Cable daya harus bertipe Power." },
      });
      const dataAsPower = await cableInput(["srv-app-02", "eth1"], ["sw-tor-02", "port13"], {
        type: "power",
      });
      expect(await asAdmin(() => createCable(dataAsPower))).toMatchObject({
        ok: false,
        code: "validation",
        fieldErrors: { type: "Tipe Power hanya untuk port daya. Pilih Cat6, Fiber, atau DAC." },
      });
    });

    it("validasi isian: port sama di kedua ujung, warna di luar daftar, panjang negatif; port tidak ada", async () => {
      const port = await portId("srv-app-02", "eth1");
      const result = await asAdmin(() =>
        createCable({
          portAId: port,
          portBId: port,
          label: "C-0200",
          type: "cat6",
          color: "ungu",
          lengthM: -1,
        }),
      );
      expect(result).toMatchObject({
        ok: false,
        code: "validation",
        fieldErrors: {
          color: "Pilih warna dari daftar.",
          lengthM: "Panjang harus lebih dari 0 m. Kosongkan bila tidak diketahui.",
        },
      });
      const missing = await asAdmin(async () =>
        createCable({
          ...(await cableInput(["srv-app-02", "eth1"], ["sw-tor-02", "port14"])),
          portBId: anyId,
        }),
      );
      expect(missing).toMatchObject({ ok: false, code: "not_found" });
      expect(await db.select().from(cables).where(eq(cables.label, "C-0200"))).toEqual([]);
    });

    it("TR5: dua Admin menyambung port yang sama bersamaan → satu tersimpan, satu ditolak", async () => {
      const first = await cableInput(["srv-app-02", "eth1"], ["sw-tor-02", "port15"]);
      const second = await cableInput(["srv-db-02", "eth1"], ["sw-tor-02", "port15"]);
      currentHeaders = as.admin;
      const results = await Promise.all([createCable(first), createCable(second)]);
      expect(results.filter((r) => r.ok)).toHaveLength(1);
      expect(results.find((r) => !r.ok)).toMatchObject({ ok: false, code: "conflict" });
      const port = await portId("sw-tor-02", "port15");
      const using = await db.select().from(cables).where(eq(cables.portBId, port));
      expect(using).toHaveLength(1);
    });
  });

  describe("US-CAB-02 mengubah dan melepas cable", () => {
    it("AC1: atribut dan ujung cable dapat diubah; port sendiri tidak dianggap terpakai; audit sebelum dan sesudah", async () => {
      const c3 = await cableByLabel("C-0003");
      const input = await cableInput(["srv-web-02", "eth0"], ["sw-tor-01", "port3"], {
        id: c3.id,
        label: "C-0003",
        type: "fiber",
        color: "yellow",
        lengthM: 2,
      });
      unwrap(await asAdmin(() => updateCable(input)));
      expect(await cableRow(c3.id)).toMatchObject({ type: "fiber", color: "yellow", lengthM: 2 });

      const moved = await cableInput(["srv-web-02", "eth0"], ["sw-tor-01", "port30"], {
        id: c3.id,
        label: "C-0003-B",
        color: null,
      });
      unwrap(await asAdmin(() => updateCable(moved)));
      expect(await cableRow(c3.id)).toMatchObject({
        label: "C-0003-B",
        portBId: moved.portBId,
        color: null,
      });

      const audit = await auditFor(c3.id);
      expect(audit.map((a) => a.action)).toEqual(["update", "update"]);
      expect(audit[1]).toMatchObject({
        entityLabel: "C-0003-B",
        before: { label: "C-0003", endB: "sw-tor-01 · port3" },
        after: { label: "C-0003-B", endB: "sw-tor-01 · port30" },
      });
    });

    it("AC1: aturan US-CAB-01 tetap berlaku saat mengubah (port dipakai cable lain, label ganda)", async () => {
      const c4 = await cableByLabel("C-0004");
      const taken = await cableInput(["srv-app-01", "eth0"], ["sw-tor-02", "port2"], {
        id: c4.id,
        label: "C-0004",
      });
      expect(await asAdmin(() => updateCable(taken))).toMatchObject({
        ok: false,
        code: "conflict",
        fieldErrors: {
          portBId: "Port port2 di sw-tor-02 sudah tersambung cable C-0005. Pilih port lain.",
        },
      });
      const label = await cableInput(["srv-app-01", "eth0"], ["sw-tor-02", "port1"], {
        id: c4.id,
        label: "C-0005",
      });
      expect(await asAdmin(() => updateCable(label))).toMatchObject({
        ok: false,
        fieldErrors: { label: "Label C-0005 sudah dipakai. Pakai label lain." },
      });
      expect(await cableRow(c4.id)).toMatchObject({ label: "C-0004" });
    });

    it("cable yang sudah tidak ada → not_found", async () => {
      const input = await cableInput(["srv-app-01", "eth0"], ["sw-tor-02", "port1"], { id: anyId });
      expect(await asAdmin(() => updateCable(input))).toMatchObject({
        ok: false,
        code: "not_found",
      });
    });

    it("AC2: lepas cable → kedua port kosong dan dapat dipakai lagi; audit delete; lepas kedua kali → not_found", async () => {
      const c6 = await cableByLabel("C-0006");
      unwrap(await asAdmin(() => deleteCable({ id: c6.id })));
      expect(await cableRow(c6.id)).toBeUndefined();
      const [audit] = await auditFor(c6.id);
      expect(audit).toMatchObject({
        action: "delete",
        entityLabel: "C-0006",
        before: { endA: "srv-db-02 · eth0", endB: "sw-tor-02 · port3" },
        after: null,
      });
      expect(await asAdmin(() => deleteCable({ id: c6.id }))).toMatchObject({
        ok: false,
        code: "not_found",
      });

      const again = await cableInput(["srv-db-02", "eth0"], ["sw-tor-02", "port3"], {
        label: "C-0006",
      });
      expect(await asAdmin(() => createCable(again))).toMatchObject({ ok: true });
    });
  });
});
