import { and, asc, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { resetDemoData } from "../../db/seed/reset";
import { addDays, addInterval, todayWIB } from "@/domain/dates";
import { technicianNotEligibleMessage } from "@/domain/plan-messages";
import {
  alreadyAssignedMessage,
  WO_DEVICE_INACTIVE_MESSAGE,
  WO_DUE_PAST_MESSAGE,
  WO_NOT_YOURS_MESSAGE,
} from "@/domain/work-order-messages";
import { getDb } from "@/server/db/client";
import {
  auditLogs,
  devices,
  maintenancePlans,
  notifications,
  user,
  workOrderItems,
  workOrders,
} from "@/server/db/schema";
import { getDeviceDetail } from "@/server/queries/devices";
import { uniqueName } from "./db-helpers";
import { canRunAuthTests, SEED_PASSWORD, sessionHeaders } from "./helpers";

/**
 * Server action work order (US-WO-02 s.d. US-WO-04, US-WO-06, US-IMP-02 AC1, US-AUD-01 AC1)
 * dijalankan sungguhan terhadap database: BR-09, BR-11, BR-12, BR-15, BR-16, keputusan PR 10
 * P3-P5, hak akses, audit, dan notifikasi penugasan. WO uji dibuat sendiri (bukan WO demo),
 * sehingga tes tidak bergantung pada nomor WO demo. Database dikembalikan ke data demo di akhir.
 */
let currentHeaders = new Headers();
vi.mock("next/headers", () => ({ headers: async () => currentHeaders }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const {
  assignTechnician,
  cancelWo,
  completeWo,
  createCorrectiveWo,
  getWoDeviceImpact,
  startWo,
  toggleWoItem,
} = await import("@/server/actions/work-orders");

type Who = "admin" | "rina" | "joko" | "viewer";
const db = getDb();
const as = {} as Record<Who, Headers>;
const people = { andi: "", rina: "", joko: "" };
const anyId = "6f1c2b8e-4a5d-4c3b-9e7f-1a2b3c4d5e6f";
const today = todayWIB();

async function run<T>(who: Who, fn: () => Promise<T>): Promise<T> {
  currentHeaders = as[who];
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

/** Status device yang tampil di aplikasi (T14: Maintenance bila ada WO Dikerjakan). */
async function deviceStatus(id: string) {
  return (await getDeviceDetail(db, id))?.status;
}

function woInput(device: string, overrides: Record<string, unknown> = {}) {
  return {
    title: uniqueName("WO uji"),
    deviceId: device,
    problem: "Lampu indikator berkedip oranye.",
    due: addDays(today, 3),
    technicianId: people.rina,
    items: [{ text: "Periksa lampu indikator" }, { text: "Periksa log" }],
    ...overrides,
  };
}

async function newWo(device: string, overrides: Record<string, unknown> = {}) {
  return unwrap(await run("admin", () => createCorrectiveWo(woInput(device, overrides))));
}

async function woRow(id: string) {
  const [row] = await db.select().from(workOrders).where(eq(workOrders.id, id));
  return row;
}

async function itemsOf(id: string) {
  return db
    .select()
    .from(workOrderItems)
    .where(eq(workOrderItems.workOrderId, id))
    .orderBy(asc(workOrderItems.position));
}

async function auditFor(entityId: string) {
  return db
    .select()
    .from(auditLogs)
    .where(eq(auditLogs.entityId, entityId))
    .orderBy(asc(auditLogs.at));
}

async function notificationsFor(workOrderId: string) {
  return db
    .select({ userId: notifications.userId, type: notifications.type })
    .from(notifications)
    .where(eq(notifications.workOrderId, workOrderId))
    .orderBy(asc(notifications.createdAt));
}

/** WO korektif uji yang sudah Dikerjakan oleh Rina. */
async function startedWo(device: string, overrides: Record<string, unknown> = {}) {
  const wo = await newWo(device, overrides);
  unwrap(await run("rina", () => startWo({ id: wo.id })));
  return wo;
}

async function checkAll(id: string, who: Who = "rina") {
  for (const item of await itemsOf(id)) {
    unwrap(await run(who, () => toggleWoItem({ id, itemId: item.id, done: true })));
  }
}

/** Plan uji dengan WO preventif terbuka (seperti buatan cron PR 11). */
async function preventiveWo(options: {
  device: string;
  due: string;
  intervalValue?: number;
  intervalUnit?: "day" | "week" | "month";
  active?: boolean;
  technicianId?: string | null;
}) {
  const [plan] = await db
    .insert(maintenancePlans)
    .values({
      title: uniqueName("plan uji"),
      deviceId: await deviceId(options.device),
      intervalValue: options.intervalValue ?? 1,
      intervalUnit: options.intervalUnit ?? "month",
      nextDue: options.due,
      defaultTechnicianId: options.technicianId ?? people.rina,
      active: options.active ?? true,
    })
    .returning();
  const [wo] = await db
    .insert(workOrders)
    .values({
      number: uniqueName("WO"),
      type: "preventive",
      title: plan.title,
      deviceId: plan.deviceId,
      planId: plan.id,
      due: options.due,
      technicianId: options.technicianId === undefined ? people.rina : options.technicianId,
      status: "scheduled",
    })
    .returning();
  await db.insert(workOrderItems).values({ workOrderId: wo.id, position: 0, text: "Langkah" });
  return { plan, wo };
}

async function planNextDue(id: string) {
  const [row] = await db.select().from(maintenancePlans).where(eq(maintenancePlans.id, id));
  return row.nextDue;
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

describe.skipIf(!canRunAuthTests)("server action work order", () => {
  let server: string;
  let crac: string;

  beforeAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
    as.admin = await sessionHeaders("andi@kampus.ac.id");
    as.rina = await sessionHeaders("rina@kampus.ac.id");
    as.joko = await sessionHeaders("joko@kampus.ac.id");
    as.viewer = await sessionHeaders("sari@kampus.ac.id");
    const rows = await db.select({ id: user.id, email: user.email }).from(user);
    const idOf = (email: string) => rows.find((r) => r.email === email)!.id;
    people.andi = idOf("andi@kampus.ac.id");
    people.rina = idOf("rina@kampus.ac.id");
    people.joko = idOf("joko@kampus.ac.id");
    server = await deviceId("srv-lms-02");
    crac = await deviceId("crac-01");
  });

  afterAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
  });

  describe("buat WO korektif (US-WO-02, US-WO-03 AC1-AC3)", () => {
    it("US-WO-02 AC1, BR-15: nomor berurutan, Korektif, Terjadwal, checklist tersalin, satu audit", async () => {
      const first = await newWo(server, { title: "  Lampu PSU srv-lms-02 oranye " });
      const second = await newWo(server);
      expect(Number(second.number.slice(3))).toBe(Number(first.number.slice(3)) + 1);
      expect(await woRow(first.id)).toMatchObject({
        number: first.number,
        type: "corrective",
        status: "scheduled",
        title: "Lampu PSU srv-lms-02 oranye",
        deviceId: server,
        planId: null,
        problem: "Lampu indikator berkedip oranye.",
        due: addDays(today, 3),
        technicianId: people.rina,
        createdBy: people.andi,
      });
      expect((await itemsOf(first.id)).map((item) => [item.text, item.done])).toEqual([
        ["Periksa lampu indikator", false],
        ["Periksa log", false],
      ]);
      const audit = await auditFor(first.id);
      expect(audit).toHaveLength(1);
      expect(audit[0]).toMatchObject({
        actorId: people.andi,
        action: "create",
        entityType: "work_order",
        entityLabel: first.number,
        before: null,
      });
      expect(audit[0].after).toMatchObject({
        status: "scheduled",
        items: ["[ ] Periksa lampu indikator", "[ ] Periksa log"],
      });
    });

    it("US-WO-03 AC3, P3: teknisi yang ditugaskan saat dibuat menerima notifikasi", async () => {
      const wo = await newWo(server);
      expect(await notificationsFor(wo.id)).toEqual([{ userId: people.rina, type: "assigned" }]);
    });

    it("US-WO-02 AC2: tanpa checklist dan tanpa teknisi boleh; tidak ada notifikasi", async () => {
      const wo = await newWo(server, { items: [], technicianId: "" });
      expect(await woRow(wo.id)).toMatchObject({ technicianId: null, status: "scheduled" });
      expect(await itemsOf(wo.id)).toEqual([]);
      expect(await notificationsFor(wo.id)).toEqual([]);
    });

    it("BR-16: device Maintenance (ada WO Dikerjakan) boleh diberi WO korektif", async () => {
      // srv-db-01 punya WO-0010 Dikerjakan di data demo.
      const device = await deviceId("srv-db-01");
      expect(await deviceStatus(device)).toBe("maintenance");
      await newWo(device);
    });

    it.each(["srv-app-03", "srv-old-01"])(
      "US-WO-02 AC3, BR-16: device Stok/Pensiun (%s) ditolak di kolom device tanpa memakai nomor",
      async (name) => {
        const before = await newWo(server);
        const rejected = await run("admin", async () =>
          createCorrectiveWo(woInput(await deviceId(name))),
        );
        expect(rejected).toMatchObject({
          ok: false,
          code: "validation",
          fieldErrors: { deviceId: WO_DEVICE_INACTIVE_MESSAGE },
        });
        const after = await newWo(server);
        expect(Number(after.number.slice(3))).toBe(Number(before.number.slice(3)) + 1);
      },
    );

    it("US-WO-03 AC1, AC2, BR-12: teknisi IT untuk CRAC ditolak; Fasilitas dan Keduanya diterima", async () => {
      const rejected = await run("admin", () => createCorrectiveWo(woInput(crac)));
      expect(rejected).toMatchObject({
        ok: false,
        fieldErrors: { technicianId: technicianNotEligibleMessage("Rina") },
      });
      await newWo(crac, { technicianId: people.joko });
      const both = await newTechnician("both");
      await newWo(crac, { technicianId: both.id });
    });

    it("BR-12: teknisi nonaktif dan user bukan Teknisi ditolak", async () => {
      const banned = await newTechnician("it", true);
      for (const technicianId of [banned.id, people.andi]) {
        const result = await run("admin", () =>
          createCorrectiveWo(woInput(server, { technicianId })),
        );
        expect(result).toMatchObject({
          ok: false,
          fieldErrors: { technicianId: expect.any(String) },
        });
      }
    });

    it("P5 nomor 1: tenggat sebelum hari ini WIB ditolak; tepat hari ini diterima", async () => {
      const result = await run("admin", () =>
        createCorrectiveWo(woInput(server, { due: addDays(today, -1) })),
      );
      expect(result).toMatchObject({ ok: false, fieldErrors: { due: WO_DUE_PAST_MESSAGE } });
      await newWo(server, { due: today });
    });

    it("deskripsi masalah kosong ditolak skema yang sama dengan form", async () => {
      const result = await run("admin", () =>
        createCorrectiveWo(woInput(server, { problem: " " })),
      );
      expect(result).toMatchObject({
        ok: false,
        fieldErrors: { problem: "Isi deskripsi masalah." },
      });
    });
  });

  describe("tugaskan dan ganti teknisi (US-WO-03, MOD-08)", () => {
    it("US-WO-03 AC3: menugaskan WO tanpa teknisi; audit dan notifikasi untuk teknisi", async () => {
      const wo = await newWo(server, { technicianId: "" });
      const result = await run("admin", () =>
        assignTechnician({ id: wo.id, technicianId: people.rina }),
      );
      expect(unwrap(result)).toEqual({ reassigned: false });
      expect((await woRow(wo.id)).technicianId).toBe(people.rina);
      const audit = await auditFor(wo.id);
      expect(audit.at(-1)).toMatchObject({ action: "update", actorId: people.andi });
      expect(audit.at(-1)?.before).toMatchObject({ technicianId: null });
      expect(audit.at(-1)?.after).toMatchObject({ technicianId: people.rina });
      expect(await notificationsFor(wo.id)).toEqual([{ userId: people.rina, type: "assigned" }]);
    });

    it("US-WO-03 AC3: mengganti teknisi WO Dikerjakan; teknisi baru menerima notifikasi", async () => {
      const wo = await startedWo(server);
      const both = await newTechnician("both");
      const result = await run("admin", () =>
        assignTechnician({ id: wo.id, technicianId: both.id }),
      );
      expect(unwrap(result)).toEqual({ reassigned: true });
      expect(await notificationsFor(wo.id)).toEqual([
        { userId: people.rina, type: "assigned" },
        { userId: both.id, type: "assigned" },
      ]);
    });

    it("P5 nomor 3: teknisi yang sama ditolak; BR-12 berlaku untuk teknisi baru", async () => {
      const wo = await newWo(crac, { technicianId: people.joko });
      expect(
        await run("admin", () => assignTechnician({ id: wo.id, technicianId: people.joko })),
      ).toMatchObject({ ok: false, fieldErrors: { technicianId: alreadyAssignedMessage("Joko") } });
      expect(
        await run("admin", () => assignTechnician({ id: wo.id, technicianId: people.rina })),
      ).toMatchObject({
        ok: false,
        fieldErrors: { technicianId: technicianNotEligibleMessage("Rina") },
      });
    });

    it("WO yang sudah Selesai atau Dibatalkan tidak dapat diganti teknisinya", async () => {
      const wo = await newWo(server);
      unwrap(await run("admin", () => cancelWo({ id: wo.id, reason: "Duplikat" })));
      expect(
        await run("admin", () => assignTechnician({ id: wo.id, technicianId: people.rina })),
      ).toMatchObject({ ok: false, code: "conflict" });
    });
  });

  describe("mulai pekerjaan (US-WO-04 AC2, BR-11)", () => {
    it("US-WO-04 AC2: Dikerjakan, waktu mulai tercatat, device tampil Maintenance, audit wo_start", async () => {
      const device = await deviceId("srv-web-03");
      expect(await deviceStatus(device)).toBe("active");
      const wo = await newWo(device);
      unwrap(await run("rina", () => startWo({ id: wo.id })));
      const row = await woRow(wo.id);
      expect(row.status).toBe("in_progress");
      expect(row.startedAt).toBeInstanceOf(Date);
      expect(await deviceStatus(device)).toBe("maintenance");
      expect((await auditFor(wo.id)).at(-1)).toMatchObject({
        action: "wo_start",
        actorId: people.rina,
      });
    });

    it("WO tanpa teknisi tidak dapat dimulai, juga oleh Admin", async () => {
      const wo = await newWo(server, { technicianId: "" });
      expect(await run("admin", () => startWo({ id: wo.id }))).toMatchObject({
        ok: false,
        code: "conflict",
        message: "Tugaskan teknisi terlebih dahulu.",
      });
    });

    it("mulai yang kedua ditolak karena WO sudah Dikerjakan", async () => {
      const wo = await startedWo(server);
      expect(await run("admin", () => startWo({ id: wo.id }))).toMatchObject({
        ok: false,
        code: "conflict",
        message: `${wo.number} sudah dimulai. Muat ulang halaman.`,
      });
    });

    it("dua orang menekan Mulai bersamaan: tepat satu berhasil", async () => {
      const wo = await newWo(server);
      const results = await Promise.all([
        run("rina", () => startWo({ id: wo.id })),
        run("admin", () => startWo({ id: wo.id })),
      ]);
      expect(results.filter((result) => result.ok)).toHaveLength(1);
    });

    it("P5 nomor 4: teknisi yang sudah dinonaktifkan tidak dapat memulai; Admin harus mengganti teknisi", async () => {
      const tech = await newTechnician("it");
      const wo = await newWo(server, { technicianId: tech.id });
      await db.update(user).set({ banned: true }).where(eq(user.id, tech.id));
      expect(await run("admin", () => startWo({ id: wo.id }))).toMatchObject({
        ok: false,
        code: "conflict",
        message: `${tech.name} tidak lagi memenuhi syarat untuk WO ini. Ganti teknisi terlebih dahulu.`,
      });
    });

    it("US-WO-04 AC6: Teknisi lain ditolak di server; Admin boleh memulai WO teknisi mana pun", async () => {
      const wo = await newWo(server);
      expect(await run("joko", () => startWo({ id: wo.id }))).toMatchObject({
        ok: false,
        code: "forbidden",
        message: WO_NOT_YOURS_MESSAGE,
      });
      unwrap(await run("admin", () => startWo({ id: wo.id })));
    });
  });

  describe("checklist (KOM-37, P4, P5 nomor 5)", () => {
    it("centang tersimpan langsung dengan pelaku dan waktunya; setiap centang tercatat di audit", async () => {
      const wo = await startedWo(server);
      const [first] = await itemsOf(wo.id);
      unwrap(await run("rina", () => toggleWoItem({ id: wo.id, itemId: first.id, done: true })));
      const [checked] = await itemsOf(wo.id);
      expect(checked).toMatchObject({ done: true, doneBy: people.rina });
      expect(checked.doneAt).toBeInstanceOf(Date);
      const last = (await auditFor(wo.id)).at(-1);
      expect(last).toMatchObject({ action: "update", actorId: people.rina });
      expect(last?.before).toMatchObject({
        items: ["[ ] Periksa lampu indikator", "[ ] Periksa log"],
      });
      expect(last?.after).toMatchObject({
        items: ["[x] Periksa lampu indikator", "[ ] Periksa log"],
      });
    });

    it("centang yang sama dengan keadaan sekarang tidak menulis audit; lepas centang mengosongkan pelaku", async () => {
      const wo = await startedWo(server);
      const [first] = await itemsOf(wo.id);
      unwrap(await run("rina", () => toggleWoItem({ id: wo.id, itemId: first.id, done: true })));
      const count = (await auditFor(wo.id)).length;
      unwrap(await run("rina", () => toggleWoItem({ id: wo.id, itemId: first.id, done: true })));
      expect(await auditFor(wo.id)).toHaveLength(count);
      unwrap(await run("rina", () => toggleWoItem({ id: wo.id, itemId: first.id, done: false })));
      expect((await itemsOf(wo.id))[0]).toMatchObject({ done: false, doneBy: null, doneAt: null });
    });

    it("P5 nomor 5: WO Terjadwal belum dapat dicentang", async () => {
      const wo = await newWo(server);
      const [first] = await itemsOf(wo.id);
      expect(
        await run("rina", () => toggleWoItem({ id: wo.id, itemId: first.id, done: true })),
      ).toMatchObject({ ok: false, code: "conflict" });
    });

    it("US-WO-04 AC6: Teknisi lain tidak dapat mencentang; item WO lain tidak ditemukan", async () => {
      const wo = await startedWo(server);
      const other = await startedWo(server);
      const [first] = await itemsOf(wo.id);
      const [foreign] = await itemsOf(other.id);
      expect(
        await run("joko", () => toggleWoItem({ id: wo.id, itemId: first.id, done: true })),
      ).toMatchObject({ ok: false, code: "forbidden" });
      expect(
        await run("rina", () => toggleWoItem({ id: wo.id, itemId: foreign.id, done: true })),
      ).toMatchObject({ ok: false, code: "not_found" });
    });

    it("P5 nomor 5: Admin yang mencentang tercatat sebagai pelaku", async () => {
      const wo = await startedWo(server);
      const [first] = await itemsOf(wo.id);
      unwrap(await run("admin", () => toggleWoItem({ id: wo.id, itemId: first.id, done: true })));
      expect((await itemsOf(wo.id))[0].doneBy).toBe(people.andi);
    });
  });

  describe("selesaikan pekerjaan (US-WO-04 AC3-AC5, AC7)", () => {
    it("US-WO-04 AC4: item belum dicentang ditolak; catatan kosong ditolak", async () => {
      const wo = await startedWo(server);
      expect(
        await run("rina", () => completeWo({ id: wo.id, resultNote: "Normal." })),
      ).toMatchObject({ ok: false, code: "validation", message: "2 item belum dicentang." });
      await checkAll(wo.id);
      expect(await run("rina", () => completeWo({ id: wo.id, resultNote: "  " }))).toMatchObject({
        ok: false,
        fieldErrors: { resultNote: "Isi catatan hasil." },
      });
      expect((await woRow(wo.id)).status).toBe("in_progress");
    });

    it("US-WO-04 AC3: Selesai dengan catatan dan waktu selesai; device kembali Aktif; audit wo_complete", async () => {
      const device = await deviceId("srv-mail-01");
      const wo = await startedWo(device);
      expect(await deviceStatus(device)).toBe("maintenance");
      await checkAll(wo.id);
      unwrap(
        await run("rina", () => completeWo({ id: wo.id, resultNote: " Lampu kembali hijau. " })),
      );
      const row = await woRow(wo.id);
      expect(row).toMatchObject({ status: "done", resultNote: "Lampu kembali hijau." });
      expect(row.completedAt).toBeInstanceOf(Date);
      expect(await deviceStatus(device)).toBe("active");
      expect((await auditFor(wo.id)).at(-1)).toMatchObject({
        action: "wo_complete",
        actorId: people.rina,
      });
    });

    it("US-WO-04 AC5, BR-11: device tetap Maintenance selama masih ada WO Dikerjakan lain", async () => {
      const device = await deviceId("srv-file-01");
      const first = await startedWo(device, { items: [] });
      const second = await startedWo(device, { items: [] });
      unwrap(await run("rina", () => completeWo({ id: first.id, resultNote: "Selesai." })));
      expect(await deviceStatus(device)).toBe("maintenance");
      unwrap(await run("rina", () => completeWo({ id: second.id, resultNote: "Selesai." })));
      expect(await deviceStatus(device)).toBe("active");
    });

    it("US-WO-02 AC2: WO tanpa checklist selesai cukup dengan catatan hasil", async () => {
      const wo = await startedWo(server, { items: [] });
      unwrap(await run("rina", () => completeWo({ id: wo.id, resultNote: "Sudah normal." })));
      expect((await woRow(wo.id)).status).toBe("done");
    });

    it("US-WO-04 AC6: Teknisi lain tidak dapat menyelesaikan; WO Terjadwal tidak dapat diselesaikan", async () => {
      const wo = await startedWo(server, { items: [] });
      expect(
        await run("joko", () => completeWo({ id: wo.id, resultNote: "Selesai." })),
      ).toMatchObject({ ok: false, code: "forbidden" });
      const scheduled = await newWo(server, { items: [] });
      expect(
        await run("rina", () => completeWo({ id: scheduled.id, resultNote: "Selesai." })),
      ).toMatchObject({ ok: false, code: "conflict" });
    });

    it("US-WO-04 AC7, BR-09: WO preventif Selesai → tenggat plan = tenggat WO + interval, bukan tanggal selesai", async () => {
      const due = addDays(today, -10);
      const { plan, wo } = await preventiveWo({ device: "srv-lms-02", due });
      unwrap(await run("rina", () => startWo({ id: wo.id })));
      await checkAll(wo.id);
      unwrap(await run("rina", () => completeWo({ id: wo.id, resultNote: "Normal." })));
      expect(await planNextDue(plan.id)).toBe(addInterval(due, 1, "month"));
      const planAudit = (await auditFor(plan.id)).at(-1);
      expect(planAudit).toMatchObject({
        action: "update",
        entityType: "maintenance_plan",
        actorId: people.rina,
      });
      expect(planAudit?.before).toMatchObject({ nextDue: due });
      expect(planAudit?.after).toMatchObject({ nextDue: addInterval(due, 1, "month") });
    });
  });

  describe("batalkan (US-WO-04 AC1, AC7, AC8; MOD-07)", () => {
    it("alasan wajib", async () => {
      const wo = await newWo(server);
      expect(await run("admin", () => cancelWo({ id: wo.id, reason: " " }))).toMatchObject({
        ok: false,
        fieldErrors: { reason: "Isi alasan pembatalan." },
      });
    });

    it("US-WO-04 AC8: batal WO Dikerjakan → device Aktif lagi; centang yang ada tetap tersimpan", async () => {
      const device = await deviceId("srv-web-02");
      const wo = await startedWo(device);
      const [first] = await itemsOf(wo.id);
      unwrap(await run("rina", () => toggleWoItem({ id: wo.id, itemId: first.id, done: true })));
      unwrap(await run("admin", () => cancelWo({ id: wo.id, reason: " Salah device " })));
      const row = await woRow(wo.id);
      expect(row).toMatchObject({ status: "cancelled", cancelReason: "Salah device" });
      expect(row.cancelledAt).toBeInstanceOf(Date);
      expect((await itemsOf(wo.id))[0].done).toBe(true);
      expect(await deviceStatus(device)).toBe("active");
      expect((await auditFor(wo.id)).at(-1)).toMatchObject({
        action: "wo_cancel",
        actorId: people.andi,
      });
    });

    it("US-WO-04 AC7, BR-09: WO preventif Dibatalkan juga memajukan tenggat plan", async () => {
      const due = addDays(today, 2);
      const { plan, wo } = await preventiveWo({
        device: "srv-lms-02",
        due,
        intervalValue: 2,
        intervalUnit: "week",
      });
      unwrap(await run("admin", () => cancelWo({ id: wo.id, reason: "Digabung dengan WO lain" })));
      expect(await planNextDue(plan.id)).toBe(addDays(due, 14));
    });

    it("P5 nomor 7: BR-09 tetap berjalan walau plan sudah nonaktif", async () => {
      const due = addDays(today, 1);
      const { plan, wo } = await preventiveWo({ device: "srv-lms-02", due, active: false });
      unwrap(await run("admin", () => cancelWo({ id: wo.id, reason: "Plan dihentikan" })));
      expect(await planNextDue(plan.id)).toBe(addInterval(due, 1, "month"));
    });

    it("WO yang sudah Selesai tidak dapat dibatalkan", async () => {
      const wo = await startedWo(server, { items: [] });
      unwrap(await run("rina", () => completeWo({ id: wo.id, resultNote: "Selesai." })));
      expect(await run("admin", () => cancelWo({ id: wo.id, reason: "Telat" }))).toMatchObject({
        ok: false,
        code: "conflict",
        message: `${wo.number} sudah berstatus Selesai. Muat ulang halaman.`,
      });
    });
  });

  describe("hak akses (US-AUTH-03 AC1, PRD §5)", () => {
    it("Viewer ditolak untuk semua action WO", async () => {
      const wo = await newWo(server);
      const [item] = await itemsOf(wo.id);
      const results = await run("viewer", async () => [
        await createCorrectiveWo(woInput(server)),
        await assignTechnician({ id: wo.id, technicianId: people.rina }),
        await cancelWo({ id: wo.id, reason: "x" }),
        await startWo({ id: wo.id }),
        await toggleWoItem({ id: wo.id, itemId: item.id, done: true }),
        await completeWo({ id: wo.id, resultNote: "x" }),
        await getWoDeviceImpact({ deviceId: server }),
      ]);
      for (const result of results) expect(result).toMatchObject({ ok: false, code: "forbidden" });
    });

    it("Teknisi ditolak untuk buat, tugaskan, batalkan, dan panel dampak HAL-14 (khusus Admin)", async () => {
      const wo = await newWo(server);
      const results = await run("rina", async () => [
        await createCorrectiveWo(woInput(server)),
        await assignTechnician({ id: wo.id, technicianId: people.rina }),
        await cancelWo({ id: wo.id, reason: "x" }),
        await getWoDeviceImpact({ deviceId: server }),
      ]);
      for (const result of results) expect(result).toMatchObject({ ok: false, code: "forbidden" });
      expect((await woRow(wo.id)).status).toBe("scheduled");
    });

    it("tanpa login ditolak", async () => {
      currentHeaders = new Headers();
      expect(await startWo({ id: anyId })).toMatchObject({ ok: false, code: "unauthenticated" });
      expect(await createCorrectiveWo(woInput(server))).toMatchObject({
        ok: false,
        code: "unauthenticated",
      });
    });

    it("WO yang tidak ada menjawab tidak ditemukan", async () => {
      const results = await run("admin", async () => [
        await assignTechnician({ id: anyId, technicianId: people.rina }),
        await cancelWo({ id: anyId, reason: "x" }),
        await startWo({ id: anyId }),
        await toggleWoItem({ id: anyId, itemId: anyId, done: true }),
        await completeWo({ id: anyId, resultNote: "x" }),
      ]);
      for (const result of results) expect(result).toMatchObject({ ok: false, code: "not_found" });
      expect(await run("admin", () => createCorrectiveWo(woInput(anyId)))).toMatchObject({
        ok: false,
        code: "validation",
        fieldErrors: { deviceId: expect.any(String) },
      });
    });
  });

  it("US-IMP-02 AC1: panel dampak HAL-14 untuk device terpilih (ups-01 menyuplai 4 PDU-A)", async () => {
    const panel = unwrap(
      await run("admin", async () => getWoDeviceImpact({ deviceId: await deviceId("ups-01") })),
    );
    expect([panel.total, panel.direct]).toEqual([23, 4]);
  });

  it("US-DEV-03 AC5: device dengan WO Dikerjakan dari action tidak dapat dipindah ke Stok", async () => {
    const { changeDeviceStatus } = await import("@/server/actions/devices");
    const device = await deviceId("srv-app-02");
    await startedWo(device);
    const result = await run("admin", () => changeDeviceStatus({ id: device, status: "stock" }));
    expect(result.ok).toBe(false);
    const open = await db
      .select()
      .from(workOrders)
      .where(and(eq(workOrders.deviceId, device), eq(workOrders.status, "in_progress")));
    expect(open).toHaveLength(1);
  });
});
