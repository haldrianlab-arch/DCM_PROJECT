import { asc, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { resetDemoData } from "../../db/seed/reset";
import { addDays, todayWIB } from "@/domain/dates";
import {
  activateBlockedMessage,
  PLAN_DEVICE_INACTIVE_MESSAGE,
  PLAN_DUE_PAST_MESSAGE,
  planDueLockedMessage,
  planHasWorkOrdersMessage,
  technicianNotEligibleMessage,
} from "@/domain/plan-messages";
import { getDb } from "@/server/db/client";
import {
  auditLogs,
  devices,
  maintenancePlanItems,
  maintenancePlans,
  user,
  workOrders,
} from "@/server/db/schema";
import { uniqueName } from "./db-helpers";
import { canRunAuthTests, SEED_PASSWORD, sessionHeaders } from "./helpers";

/**
 * Server action maintenance plan (US-MP-01, US-IMP-02 AC3, US-AUTH-03 AC1, US-AUD-01 AC1)
 * dijalankan sungguhan terhadap database: BR-12, BR-14, BR-16, keputusan PR 9 P2-P4, hak akses,
 * dan audit. WO disisipkan langsung karena halaman WO baru ada di PR 10. Tanggal dihitung dari
 * hari ini WIB, sama dengan server action. Database dikembalikan ke data demo di akhir.
 */
let currentHeaders = new Headers();
vi.mock("next/headers", () => ({ headers: async () => currentHeaders }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const {
  activatePlan,
  createPlan,
  deactivatePlan,
  deletePlan,
  getPlanActionData,
  getPlanDeviceImpact,
  updatePlan,
} = await import("@/server/actions/plans");

const db = getDb();
const as = {} as Record<"admin" | "technician" | "viewer", Headers>;
const people = { andi: "", rina: "", joko: "" };
const anyId = "6f1c2b8e-4a5d-4c3b-9e7f-1a2b3c4d5e6f";
const today = todayWIB();

async function asAdmin<T>(fn: () => Promise<T>): Promise<T> {
  currentHeaders = as.admin;
  return fn();
}

function unwrap<T>(result: { ok: true; data: T } | { ok: false; message: string }): T {
  if (!result.ok) throw new Error(result.message);
  return result.data;
}

async function deviceId(name: string) {
  const [row] = await db.select({ id: devices.id }).from(devices).where(eq(devices.name, name));
  return row.id;
}

function planInput(device: string, overrides: Record<string, unknown> = {}) {
  return {
    deviceId: device,
    title: uniqueName("plan"),
    intervalValue: 3,
    intervalUnit: "month",
    nextDue: addDays(today, 10),
    defaultTechnicianId: "",
    items: [{ text: "Periksa lampu indikator" }, { text: "Periksa kipas" }],
    ...overrides,
  };
}

async function newPlan(device: string, overrides: Record<string, unknown> = {}) {
  return unwrap(await asAdmin(() => createPlan(planInput(device, overrides)))).id;
}

async function planRow(id: string) {
  const [row] = await db.select().from(maintenancePlans).where(eq(maintenancePlans.id, id));
  return row;
}

async function itemsOf(id: string) {
  const rows = await db
    .select({ text: maintenancePlanItems.text })
    .from(maintenancePlanItems)
    .where(eq(maintenancePlanItems.planId, id))
    .orderBy(asc(maintenancePlanItems.position));
  return rows.map((row) => row.text);
}

async function auditFor(entityId: string) {
  return db
    .select()
    .from(auditLogs)
    .where(eq(auditLogs.entityId, entityId))
    .orderBy(asc(auditLogs.at));
}

/** Masukan form ubah dari isi plan saat ini (seperti HAL-17 mode ubah). */
async function editInput(id: string, overrides: Record<string, unknown> = {}) {
  const plan = await planRow(id);
  return {
    id,
    title: plan.title,
    intervalValue: plan.intervalValue,
    intervalUnit: plan.intervalUnit,
    nextDue: plan.nextDue,
    defaultTechnicianId: plan.defaultTechnicianId ?? "",
    items: (await itemsOf(id)).map((text) => ({ text })),
    ...overrides,
  };
}

async function newWo(planId: string, overrides: Partial<typeof workOrders.$inferInsert> = {}) {
  const plan = await planRow(planId);
  const [wo] = await db
    .insert(workOrders)
    .values({
      number: uniqueName("WO"),
      type: "preventive",
      title: plan.title,
      deviceId: plan.deviceId,
      planId,
      due: plan.nextDue,
      status: "scheduled",
      ...overrides,
    })
    .returning();
  return wo;
}

/** Plan demo "Cek baterai ups-01" (PRD Lampiran A). */
async function upsPlan() {
  const [plan] = await db
    .select()
    .from(maintenancePlans)
    .where(eq(maintenancePlans.title, "Cek baterai ups-01"));
  return plan;
}

async function newTechnician(skill: "it" | "facility" | "both", banned = false) {
  const [row] = await db
    .insert(user)
    .values({
      name: uniqueName("teknisi"),
      email: `${uniqueName("teknisi")}@kampus.ac.id`,
      role: "technician",
      skill,
      banned,
    })
    .returning();
  return row;
}

describe.skipIf(!canRunAuthTests)("server action maintenance plan", () => {
  beforeAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
    as.admin = await sessionHeaders("andi@kampus.ac.id");
    as.technician = await sessionHeaders("rina@kampus.ac.id");
    as.viewer = await sessionHeaders("sari@kampus.ac.id");
    const rows = await db.select({ id: user.id, email: user.email }).from(user);
    const idOf = (email: string) => rows.find((r) => r.email === email)!.id;
    people.andi = idOf("andi@kampus.ac.id");
    people.rina = idOf("rina@kampus.ac.id");
    people.joko = idOf("joko@kampus.ac.id");
  });

  afterAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
  });

  describe("buat (US-MP-01 AC1, AC2, AC5)", () => {
    it("US-MP-01 AC1: plan tersimpan aktif dengan checklist berurutan dan satu audit beserta checklist", async () => {
      const device = await deviceId("srv-lms-02");
      const id = await newPlan(device, {
        title: "  Cek fisik server srv-lms-02 ",
        defaultTechnicianId: people.rina,
        items: [{ text: "Langkah satu" }, { text: " Langkah dua " }, { text: "Langkah tiga" }],
      });
      expect(await planRow(id)).toMatchObject({
        title: "Cek fisik server srv-lms-02",
        deviceId: device,
        intervalValue: 3,
        intervalUnit: "month",
        nextDue: addDays(today, 10),
        defaultTechnicianId: people.rina,
        active: true,
      });
      expect(await itemsOf(id)).toEqual(["Langkah satu", "Langkah dua", "Langkah tiga"]);
      const audit = await auditFor(id);
      expect(audit).toHaveLength(1);
      expect(audit[0]).toMatchObject({
        actorId: people.andi,
        action: "create",
        entityType: "maintenance_plan",
        entityLabel: "Cek fisik server srv-lms-02",
        before: null,
      });
      expect(audit[0].after).toMatchObject({
        active: true,
        items: ["Langkah satu", "Langkah dua", "Langkah tiga"],
      });
    });

    it.each(["srv-app-03", "srv-old-01"])(
      "US-MP-01 AC2, BR-16: device %s (Stok/Pensiun) ditolak",
      async (name) => {
        const rejected = await asAdmin(async () => createPlan(planInput(await deviceId(name))));
        expect(rejected).toMatchObject({
          ok: false,
          code: "validation",
          fieldErrors: { deviceId: PLAN_DEVICE_INACTIVE_MESSAGE },
        });
      },
    );

    it("BR-16: device berstatus Maintenance (ada WO Dikerjakan) boleh diberi plan", async () => {
      const device = await deviceId("srv-web-02");
      await db.insert(workOrders).values({
        number: uniqueName("WO"),
        type: "corrective",
        title: "Ganti kipas",
        deviceId: device,
        due: today,
        status: "in_progress",
      });
      const result = await asAdmin(() => createPlan(planInput(device)));
      expect(result.ok).toBe(true);
    });

    it("US-MP-01 AC5, BR-12: teknisi dengan keahlian tidak cocok ditolak di kolom teknisi", async () => {
      const result = await asAdmin(async () =>
        createPlan(planInput(await deviceId("srv-lms-02"), { defaultTechnicianId: people.joko })),
      );
      expect(result).toMatchObject({
        ok: false,
        code: "validation",
        fieldErrors: { defaultTechnicianId: technicianNotEligibleMessage("Joko") },
      });
    });

    it("BR-12: teknisi nonaktif dan user bukan Teknisi ditolak", async () => {
      const banned = await newTechnician("it", true);
      const device = await deviceId("srv-lms-02");
      for (const technician of [banned.id, people.andi]) {
        const result = await asAdmin(() =>
          createPlan(planInput(device, { defaultTechnicianId: technician })),
        );
        expect(result).toMatchObject({ ok: false, code: "validation" });
        expect(result.ok ? null : result.fieldErrors).toHaveProperty("defaultTechnicianId");
      }
    });

    it("BR-12: teknisi Keduanya diterima untuk device IT maupun Fasilitas", async () => {
      const both = await newTechnician("both");
      for (const name of ["srv-lms-02", "crac-02"]) {
        const result = await asAdmin(async () =>
          createPlan(planInput(await deviceId(name), { defaultTechnicianId: both.id })),
        );
        expect(result.ok).toBe(true);
      }
    });

    it("P3: tenggat sebelum hari ini WIB ditolak; tepat hari ini diterima", async () => {
      const device = await deviceId("srv-lms-02");
      const past = await asAdmin(() =>
        createPlan(planInput(device, { nextDue: addDays(today, -1) })),
      );
      expect(past).toMatchObject({
        ok: false,
        fieldErrors: { nextDue: PLAN_DUE_PAST_MESSAGE },
      });
      const exact = await asAdmin(() => createPlan(planInput(device, { nextDue: today })));
      expect(exact.ok).toBe(true);
    });

    it("checklist kosong ditolak skema yang sama dengan form (PRD Lampiran C)", async () => {
      const result = await asAdmin(async () =>
        createPlan(planInput(await deviceId("srv-lms-02"), { items: [] })),
      );
      expect(result).toMatchObject({ ok: false, code: "validation" });
      expect(result.ok ? null : result.fieldErrors).toHaveProperty("items");
    });

    it("device yang tidak ada ditolak sebagai tidak ditemukan", async () => {
      const result = await asAdmin(() => createPlan(planInput(anyId)));
      expect(result).toMatchObject({ ok: false, code: "not_found" });
    });
  });

  describe("ubah (keputusan PR 9, P2 dan P3)", () => {
    it("judul, interval, teknisi, dan checklist berubah; item diganti dan audit mencatat sebelum-sesudah", async () => {
      const id = await newPlan(await deviceId("srv-lms-02"));
      const result = await asAdmin(async () =>
        updatePlan(
          await editInput(id, {
            title: "Judul baru",
            intervalValue: 2,
            intervalUnit: "week",
            defaultTechnicianId: people.rina,
            items: [{ text: "Periksa kipas" }, { text: "Item baru" }],
          }),
        ),
      );
      expect(result.ok).toBe(true);
      expect(await planRow(id)).toMatchObject({
        title: "Judul baru",
        intervalValue: 2,
        intervalUnit: "week",
        defaultTechnicianId: people.rina,
      });
      expect(await itemsOf(id)).toEqual(["Periksa kipas", "Item baru"]);
      const audit = await auditFor(id);
      expect(audit).toHaveLength(2);
      expect(audit[1]).toMatchObject({ action: "update", entityLabel: "Judul baru" });
      expect(audit[1].before).toMatchObject({
        intervalUnit: "month",
        items: ["Periksa lampu indikator", "Periksa kipas"],
      });
      expect(audit[1].after).toMatchObject({
        intervalUnit: "week",
        items: ["Periksa kipas", "Item baru"],
      });
    });

    it("Simpan tanpa perubahan tidak menulis audit", async () => {
      const id = await newPlan(await deviceId("srv-lms-02"));
      expect((await asAdmin(async () => updatePlan(await editInput(id)))).ok).toBe(true);
      expect(await auditFor(id)).toHaveLength(1);
    });

    it("P2: device tidak berubah walau device lain ikut dikirim", async () => {
      const device = await deviceId("srv-lms-02");
      const id = await newPlan(device);
      const other = await deviceId("srv-web-01");
      const result = await asAdmin(async () =>
        updatePlan({ ...(await editInput(id, { title: "Ganti judul" })), deviceId: other }),
      );
      expect(result.ok).toBe(true);
      expect((await planRow(id)).deviceId).toBe(device);
    });

    it("P2: selama ada WO terbuka tenggat tidak dapat diubah, tetapi kolom lain tetap bisa", async () => {
      const id = await newPlan(await deviceId("srv-lms-02"));
      const wo = await newWo(id);
      const moved = await asAdmin(async () =>
        updatePlan(await editInput(id, { nextDue: addDays(today, 40) })),
      );
      expect(moved).toMatchObject({
        ok: false,
        fieldErrors: { nextDue: planDueLockedMessage(wo.number) },
      });
      const renamed = await asAdmin(async () =>
        updatePlan(await editInput(id, { title: "Judul saat WO terbuka" })),
      );
      expect(renamed.ok).toBe(true);
    });

    it("P3: plan yang tenggatnya sudah lewat tetap bisa disimpan bila tenggat tidak diubah", async () => {
      const id = await newPlan(await deviceId("srv-lms-02"));
      await db
        .update(maintenancePlans)
        .set({ nextDue: addDays(today, -5) })
        .where(eq(maintenancePlans.id, id));
      const kept = await asAdmin(async () =>
        updatePlan(await editInput(id, { title: "Tenggat lama tetap" })),
      );
      expect(kept.ok).toBe(true);
      const changed = await asAdmin(async () =>
        updatePlan(await editInput(id, { nextDue: addDays(today, -1) })),
      );
      expect(changed).toMatchObject({ ok: false, fieldErrors: { nextDue: PLAN_DUE_PAST_MESSAGE } });
    });

    it("BR-12: teknisi bawaan yang diganti ke teknisi tidak cocok ditolak saat ubah", async () => {
      const id = await newPlan(await deviceId("srv-lms-02"));
      const result = await asAdmin(async () =>
        updatePlan(await editInput(id, { defaultTechnicianId: people.joko })),
      );
      expect(result).toMatchObject({
        ok: false,
        fieldErrors: { defaultTechnicianId: technicianNotEligibleMessage("Joko") },
      });
    });
  });

  describe("nonaktifkan dan aktifkan (US-MP-01 AC3)", () => {
    it("US-MP-01 AC3: nonaktifkan; WO terbuka tetap ada dan perubahan tercatat", async () => {
      const id = await newPlan(await deviceId("srv-lms-02"));
      const wo = await newWo(id);
      expect((await asAdmin(() => deactivatePlan({ id }))).ok).toBe(true);
      expect((await planRow(id)).active).toBe(false);
      const [after] = await db.select().from(workOrders).where(eq(workOrders.id, wo.id));
      expect(after.status).toBe("scheduled");
      const audit = await auditFor(id);
      expect(audit[audit.length - 1]).toMatchObject({ action: "update" });
      expect(audit[audit.length - 1].after).toMatchObject({ active: false });
    });

    it("nonaktifkan plan yang sudah nonaktif tidak menulis audit lagi", async () => {
      const id = await newPlan(await deviceId("srv-lms-02"));
      await asAdmin(() => deactivatePlan({ id }));
      const before = (await auditFor(id)).length;
      expect((await asAdmin(() => deactivatePlan({ id }))).ok).toBe(true);
      expect(await auditFor(id)).toHaveLength(before);
    });

    it("US-MP-01 AC3: aktifkan kembali; tenggat yang belum lewat tetap", async () => {
      const id = await newPlan(await deviceId("srv-lms-02"));
      await asAdmin(() => deactivatePlan({ id }));
      const result = await asAdmin(() => activatePlan({ id }));
      expect(result).toEqual({ ok: true, data: { nextDue: addDays(today, 10) } });
      expect(await planRow(id)).toMatchObject({ active: true, nextDue: addDays(today, 10) });
    });

    it("P4: aktifkan plan yang tenggatnya sudah lewat → dimajukan per interval, tidak sebelum hari ini", async () => {
      const id = await newPlan(await deviceId("srv-lms-02"), {
        intervalValue: 1,
        intervalUnit: "week",
      });
      await db
        .update(maintenancePlans)
        .set({ active: false, nextDue: addDays(today, -15) })
        .where(eq(maintenancePlans.id, id));
      const result = await asAdmin(() => activatePlan({ id }));
      expect(result).toEqual({ ok: true, data: { nextDue: addDays(today, 6) } });
    });

    it("BR-16: plan device Pensiun tidak dapat diaktifkan (srv-old-01 di data demo)", async () => {
      const [plan] = await db
        .select()
        .from(maintenancePlans)
        .where(eq(maintenancePlans.deviceId, await deviceId("srv-old-01")));
      const result = await asAdmin(() => activatePlan({ id: plan.id }));
      expect(result).toMatchObject({
        ok: false,
        code: "conflict",
        message: activateBlockedMessage("srv-old-01", "retired"),
      });
      expect((await planRow(plan.id)).active).toBe(false);
    });
  });

  describe("hapus (US-MP-01 AC4, BR-14)", () => {
    it("US-MP-01 AC4: plan tanpa WO dihapus permanen beserta checklist; audit menyimpan isinya", async () => {
      const id = await newPlan(await deviceId("srv-lms-02"));
      expect((await asAdmin(() => deletePlan({ id }))).ok).toBe(true);
      expect(await planRow(id)).toBeUndefined();
      expect(await itemsOf(id)).toEqual([]);
      const audit = await auditFor(id);
      expect(audit[audit.length - 1]).toMatchObject({ action: "delete", after: null });
      expect(audit[audit.length - 1].before).toMatchObject({
        items: ["Periksa lampu indikator", "Periksa kipas"],
      });
    });

    it("US-MP-01 AC4, BR-14: plan dengan riwayat WO ditolak dengan saran menonaktifkan", async () => {
      const id = await newPlan(await deviceId("srv-lms-02"));
      await newWo(id, { status: "done" });
      const result = await asAdmin(() => deletePlan({ id }));
      expect(result).toMatchObject({
        ok: false,
        code: "in_use",
        message: planHasWorkOrdersMessage(1),
      });
      expect(await planRow(id)).toBeDefined();
    });
  });

  describe("hak akses (US-AUTH-03 AC1, PRD §5)", () => {
    it.each(["technician", "viewer"] as const)(
      "semua action plan ditolak untuk %s",
      async (role) => {
        const plan = await upsPlan();
        currentHeaders = as[role];
        const results = [
          await createPlan(planInput(plan.deviceId)),
          await updatePlan(await editInput(plan.id, { title: "x" })),
          await deactivatePlan({ id: plan.id }),
          await activatePlan({ id: plan.id }),
          await deletePlan({ id: plan.id }),
          await getPlanDeviceImpact({ deviceId: plan.deviceId }),
          await getPlanActionData({ id: plan.id }),
        ];
        for (const result of results)
          expect(result).toMatchObject({ ok: false, code: "forbidden" });
        expect(await planRow(plan.id)).toMatchObject({ title: "Cek baterai ups-01", active: true });
      },
    );

    it("tanpa login ditolak", async () => {
      currentHeaders = new Headers();
      expect(await deactivatePlan({ id: anyId })).toMatchObject({
        ok: false,
        code: "unauthenticated",
      });
    });

    it("plan yang tidak ada: ubah, nonaktifkan, aktifkan, dan hapus menjawab tidak ditemukan", async () => {
      const ups = await upsPlan();
      const results = await asAdmin(async () => [
        await updatePlan({ ...(await editInput(ups.id)), id: anyId }),
        await deactivatePlan({ id: anyId }),
        await activatePlan({ id: anyId }),
        await deletePlan({ id: anyId }),
      ]);
      for (const result of results) expect(result).toMatchObject({ ok: false, code: "not_found" });
    });
  });

  it("menu baris HAL-16: data MOD-06 sama dengan header HAL-18 (jumlah item, riwayat WO, WO terbuka, hari ini WIB)", async () => {
    const id = await newPlan(await deviceId("srv-lms-01"), {
      items: [{ text: "A" }, { text: "B" }],
    });
    const wo = await newWo(id);
    const data = unwrap(await asAdmin(() => getPlanActionData({ id })));
    expect(data).toEqual({
      today: todayWIB(),
      plan: expect.objectContaining({
        id,
        active: true,
        device: { name: "srv-lms-01", status: "active" },
        itemCount: 2,
        workOrderCount: 1,
        openWos: [wo.number],
      }),
    });
    expect(await asAdmin(() => getPlanActionData({ id: anyId }))).toMatchObject({
      ok: false,
      code: "not_found",
    });
  });

  it("US-IMP-02 AC3: panel dampak HAL-17 untuk device terpilih (ups-01 menyuplai 4 PDU-A)", async () => {
    const result = await asAdmin(async () =>
      getPlanDeviceImpact({ deviceId: await deviceId("ups-01") }),
    );
    const panel = unwrap(result);
    expect([panel.total, panel.direct]).toEqual([23, 4]);
    expect(panel.groups.map((g) => g.group)).toEqual(["power"]);
  });
});
