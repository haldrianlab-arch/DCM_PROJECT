import { asc, eq } from "drizzle-orm";

import { addDays, addInterval, todayWIB, type IsoDate } from "../../src/domain/dates";
import type { IntervalUnit } from "../../src/domain/enums";
import { canAssignTechnician } from "../../src/domain/plan-rules";
import { canCreateWo } from "../../src/domain/work-order-rules";
import { nextWoNumbers } from "../../src/server/counters";
import type { Tx } from "../../src/server/db/client";
import {
  deviceFunctions,
  devices,
  maintenancePlanItems,
  maintenancePlans,
  user,
  workOrderItems,
  workOrders,
} from "../../src/server/db/schema";

/**
 * Work order demo (PRD Lampiran A, keputusan PR 10 P2): 16 WO, 7 terbuka dan 9 riwayat.
 * Contoh tanggal untuk hari demo 9 Okt 2026:
 *
 * | No   | Jenis     | Device        | Tenggat      | Teknisi | Status                      |
 * |------|-----------|---------------|--------------|---------|-----------------------------|
 * | 0001 | Preventif | ups-01        | 11 Apr       | Joko    | Selesai                     |
 * | 0002 | Korektif  | srv-db-01     | 20 Mei       | Rina    | Selesai                     |
 * | 0003 | Preventif | srv-db-01     | 6 Jul        | Rina    | Selesai                     |
 * | 0004 | Preventif | ups-01        | 11 Jul       | Joko    | Selesai                     |
 * | 0005 | Preventif | crac-01       | 12 Agu       | Joko    | Selesai                     |
 * | 0006 | Preventif | crac-01       | 12 Sep       | Joko    | Selesai                     |
 * | 0007 | Korektif  | crac-02       | 10 Sep       | Joko    | Selesai                     |
 * | 0008 | Preventif | crac-02       | 18 Sep       | Joko    | Dibatalkan                  |
 * | 0009 | Korektif  | fw-01         | 25 Sep       | Rina    | Selesai                     |
 * | 0010 | Preventif | srv-db-01     | 6 Okt (-3)   | Rina    | Dikerjakan, 2/4, Terlambat  |
 * | 0011 | Preventif | ups-01        | 11 Okt (+2)  | Joko    | Terjadwal                   |
 * | 0012 | Preventif | crac-01       | 12 Okt (+3)  | —       | Terjadwal, tanpa teknisi    |
 * | 0013 | Preventif | sw-tor-01     | 14 Okt (+5)  | Rina    | Terjadwal                   |
 * | 0014 | Korektif  | srv-backup-01 | 13 Okt (+4)  | Rina    | Terjadwal, 4 item           |
 * | 0015 | Korektif  | stor-01       | 9 Okt (0)    | Rina    | Terjadwal, 3 item           |
 * | 0016 | Korektif  | crac-02       | 10 Okt (+1)  | Joko    | Terjadwal, tanpa checklist  |
 *
 * Aturan yang sama dengan aplikasi:
 * - WO preventif dibuat Sistem (`created_by` NULL) 7 hari sebelum tenggat pukul 07.00 WIB
 *   (BR-18, cron PR 11); korektif dibuat Andi. Nomor diberikan menurut waktu dibuat (BR-15).
 * - Tenggat WO preventif = tenggat plan saat WO dibuat. Riwayat plan memenuhi BR-09: tenggat WO
 *   berikutnya = tenggat WO sebelumnya + interval, dan tenggat berikutnya plan = tenggat WO
 *   tertutup terakhir + interval. Di akhir bulan (31 Mei - 3 bulan = 28 Feb, + 3 bulan = 28 Mei)
 *   tenggat plan PR 9 tidak dapat dicapai tepat, sehingga tenggat plan bergeser paling banyak
 *   3 hari: lebih lambat, kecuali srv-db-01 yang lebih awal agar WO-0010 tetap Terlambat.
 * - Device harus Aktif (BR-16), teknisi memenuhi BR-12, satu WO terbuka per plan (BR-08,
 *   indeks unik), preventif selalu punya plan (BR-17, CHECK).
 * - WO Selesai semua itemnya tercentang oleh teknisinya; WO-0010 dua item pertama.
 * Audit kosong setelah seed; notifikasi dibuat jadwal otomatis di akhir seed (`reset.ts`, PR 11).
 * Disimpan dengan dua insert.
 */

const ANDI = "andi@kampus.ac.id";
const JOKO = "joko@kampus.ac.id";
const RINA = "rina@kampus.ac.id";

type Closed =
  | { status: "done"; note: string }
  | { status: "cancelled"; reason: (numbers: Map<string, string>) => string };

/** Riwayat WO satu maintenance plan, dari yang paling lama. */
type PreventiveHistory = {
  plan: string;
  /** WO tertutup berurutan; teknisi per WO (plan crac-01 tanpa teknisi bawaan). */
  closed: readonly (Closed & { technician: string })[];
  /** WO terbuka dengan tenggat = tenggat plan; `null` bila plan belum punya WO terbuka. */
  open: {
    technician: string | null;
    status: "scheduled" | "in_progress";
    itemsDone?: number;
  } | null;
  /** Arah pergeseran tenggat di akhir bulan (lihat kepala berkas). */
  shift?: "early" | "late";
};

const PREVENTIVE: readonly PreventiveHistory[] = [
  {
    plan: "Cek baterai ups-01",
    closed: [
      {
        technician: JOKO,
        status: "done",
        note: "Semua blok baterai 13,5-13,6 V. Self-test lulus, tidak ada alarm.",
      },
      {
        technician: JOKO,
        status: "done",
        note: "Blok baterai 7 sedikit rendah (13,2 V), masih dalam batas. Ventilasi dibersihkan, self-test lulus.",
      },
    ],
    open: { technician: JOKO, status: "scheduled" },
  },
  {
    plan: "Cek fisik server srv-db-01",
    closed: [
      {
        technician: RINA,
        status: "done",
        note: "Kondisi fisik baik. Suhu inlet 24 °C dari panel manajemen.",
      },
    ],
    open: { technician: RINA, status: "in_progress", itemsDone: 2 },
    shift: "early",
  },
  {
    plan: "Bersihkan filter crac-01",
    closed: [
      {
        technician: JOKO,
        status: "done",
        note: "Filter dibersihkan. Setelah menyala: suhu 22 °C, kelembapan 48%.",
      },
      {
        technician: JOKO,
        status: "done",
        note: "Filter dibersihkan, saluran kondensasi lancar. Suhu 22 °C, kelembapan 50%.",
      },
    ],
    open: { technician: null, status: "scheduled" },
  },
  {
    plan: "Bersihkan filter crac-02",
    closed: [
      {
        technician: JOKO,
        status: "cancelled",
        reason: (numbers) =>
          `Filter sudah dibersihkan saat perbaikan ${numbers.get(CONDENSATE) ?? "WO korektif"}.`,
      },
    ],
    open: null,
  },
  {
    plan: "Update firmware sw-tor-01",
    closed: [],
    open: { technician: RINA, status: "scheduled" },
  },
];

/** Judul WO korektif crac-02 yang disebut alasan pembatalan WO preventif crac-02. */
const CONDENSATE = "Air kondensasi menetes dari crac-02";

type Corrective = {
  title: string;
  device: string;
  problem: string;
  /** Tenggat = hari ini + n hari. */
  dueInDays: number;
  /** Dibuat Andi pada hari ke-n relatif terhadap hari ini, pukul `createdTime` WIB. */
  createdInDays: number;
  createdTime: string;
  technician: string;
  items: readonly string[];
  closed?: { note: string; completedTime?: string; completedInDays?: number };
};

const CORRECTIVE: readonly Corrective[] = [
  {
    title: "RAM error, ganti DIMM B2",
    device: "srv-db-01",
    problem: "Log iDRAC mencatat correctable memory error berulang pada DIMM B2.",
    dueInDays: -142,
    createdInDays: -144,
    createdTime: "10:00",
    technician: RINA,
    items: [
      "Matikan server sesuai prosedur",
      "Ganti DIMM B2 dengan modul baru",
      "Jalankan memory test setelah server menyala",
    ],
    // Wireframe 03: "Selesai 19 Mei 2026, 15.20 WIB" untuk tenggat 20 Mei.
    closed: {
      note: "DIMM B2 diganti modul baru 32 GB. Memory test 2 jam tanpa error.",
      completedInDays: -143,
      completedTime: "15:20",
    },
  },
  {
    title: CONDENSATE,
    device: "crac-02",
    problem: "Air menetes dari bawah unit crac-02 ke lantai raised floor.",
    dueInDays: -29,
    createdInDays: -31,
    createdTime: "10:00",
    technician: JOKO,
    items: ["Periksa saluran pembuangan kondensasi", "Bersihkan saluran dan filter udara"],
    closed: {
      note: "Saluran kondensasi tersumbat dan sudah dibersihkan; filter sekalian dibersihkan. Tidak ada tetesan setelah 2 jam.",
    },
  },
  {
    title: "Kipas fw-01 berbunyi keras",
    device: "fw-01",
    problem: "Kipas fw-01 berbunyi keras sejak pagi; suhu masih normal.",
    dueInDays: -14,
    createdInDays: -16,
    createdTime: "10:00",
    technician: RINA,
    items: ["Identifikasi kipas yang bermasalah dari log", "Ganti kipas secara hot-swap"],
    closed: { note: "Kipas 2 diganti. Suara normal, suhu CPU 52 °C." },
  },
  {
    title: "PSU2 srv-backup-01 belum tersambung",
    device: "srv-backup-01",
    problem:
      "Panel dampak ups-01 menunjukkan srv-backup-01 ikut mati karena PSU2-nya belum tersambung ke PDU-B.",
    dueInDays: 4,
    createdInDays: -1,
    createdTime: "09:00",
    technician: RINA,
    items: [
      "Siapkan cable daya C13-C14 1,5 m",
      "Sambungkan PSU2 srv-backup-01 ke PDU-B di rack yang sama",
      "Catat cable baru di SIRAMA",
      "Pastikan panel dampak ups-01 tidak lagi menyebut srv-backup-01",
    ],
  },
  {
    title: "Disk 7 stor-01 predictive failure",
    device: "stor-01",
    problem: "Controller stor-01 melaporkan predictive failure pada disk 7.",
    dueInDays: 0,
    createdInDays: -1,
    createdTime: "13:00",
    technician: RINA,
    items: [
      "Siapkan disk pengganti dengan tipe yang sama",
      "Ganti disk 7 secara hot-swap",
      "Pantau rebuild RAID sampai selesai",
    ],
  },
  {
    title: "Alarm kelembapan tinggi crac-02",
    device: "crac-02",
    problem: "Sensor crac-02 melaporkan kelembapan 68%, di atas batas 60%.",
    dueInDays: 1,
    createdInDays: -1,
    createdTime: "16:00",
    technician: JOKO,
    items: [],
  },
];

/** Waktu WIB pada sebuah tanggal. */
const at = (date: IsoDate, time: string) => new Date(`${date}T${time}:00+07:00`);
const minutesAfter = (date: Date, minutes: number) => new Date(date.getTime() + minutes * 60_000);

/**
 * Tenggat riwayat plan (BR-09): `count` WO tertutup lalu tenggat berikutnya, dirantai maju dari
 * WO pertama. Tenggat WO pertama dipilih agar tenggat berikutnya sama dengan `target`, atau,
 * bila tidak mungkin di akhir bulan, sedekat mungkin setelahnya (`late`) atau sebelumnya
 * (`early`).
 */
export function planHistoryDues(
  target: IsoDate,
  count: number,
  value: number,
  unit: IntervalUnit,
  shift: "early" | "late" = "late",
): { closed: IsoDate[]; next: IsoDate } {
  const chain = (first: IsoDate) => {
    const dues = [first];
    for (let i = 0; i < count; i++) dues.push(addInterval(dues[i], value, unit));
    return dues;
  };
  let first = addInterval(target, -value * count, unit);
  let dues = chain(first);
  if (count > 0) {
    while (shift === "late" ? dues[count] < target : dues[count] > target) {
      first = addDays(first, shift === "late" ? 1 : -1);
      dues = chain(first);
    }
  }
  return { closed: dues.slice(0, count), next: dues[count] };
}

type Draft = {
  createdAt: Date;
  values: Omit<typeof workOrders.$inferInsert, "number" | "cancelReason"> & {
    cancelReason?: (numbers: Map<string, string>) => string;
  };
  items: { text: string; done: boolean; doneAt: Date | null; doneBy: string | null }[];
};

/** Isi work order demo beserta checklist-nya. Mengembalikan jumlah WO. */
export async function seedWorkOrders(
  tx: Tx,
  users: Map<string, string>,
  today: IsoDate = todayWIB(),
): Promise<number> {
  const deviceRows = await tx
    .select({
      id: devices.id,
      name: devices.name,
      status: devices.status,
      category: deviceFunctions.category,
    })
    .from(devices)
    .innerJoin(deviceFunctions, eq(deviceFunctions.id, devices.functionId));
  const deviceByName = new Map(deviceRows.map((row) => [row.name, row]));
  const deviceById = new Map(deviceRows.map((row) => [row.id, row]));
  const techRows = await tx
    .select({ id: user.id, role: user.role, skill: user.skill, banned: user.banned })
    .from(user);
  const techById = new Map(techRows.map((row) => [row.id, row]));
  const plans = await tx.select().from(maintenancePlans);
  const planByTitle = new Map(plans.map((row) => [row.title, row]));
  const planItems = await tx
    .select()
    .from(maintenancePlanItems)
    .orderBy(asc(maintenancePlanItems.position));

  const userId = (email: string) => {
    const id = users.get(email);
    if (!id) throw new Error(`Akun demo ${email} tidak ada.`);
    return id;
  };
  /** BR-12 dan BR-16 untuk satu WO demo. */
  const check = (title: string, deviceId: string, technicianId: string | null) => {
    const device = deviceById.get(deviceId);
    if (!device || !canCreateWo(device.status)) {
      throw new Error(`WO demo ${title} untuk device yang bukan Aktif (BR-16).`);
    }
    if (technicianId) {
      const tech = techById.get(technicianId);
      if (!tech || !canAssignTechnician({ ...tech, active: !tech.banned }, device.category)) {
        throw new Error(`Teknisi WO demo ${title} tidak memenuhi BR-12.`);
      }
    }
  };

  const drafts: Draft[] = [];
  const planUpdates: { id: string; nextDue: IsoDate }[] = [];

  for (const history of PREVENTIVE) {
    const plan = planByTitle.get(history.plan);
    if (!plan) throw new Error(`Plan demo ${history.plan} tidak ada.`);
    const texts = planItems.filter((item) => item.planId === plan.id).map((item) => item.text);
    const dues = planHistoryDues(
      plan.nextDue,
      history.closed.length,
      plan.intervalValue,
      plan.intervalUnit,
      history.shift,
    );
    if (dues.next !== plan.nextDue) planUpdates.push({ id: plan.id, nextDue: dues.next });
    const base = {
      type: "preventive" as const,
      title: plan.title,
      deviceId: plan.deviceId,
      planId: plan.id,
      createdBy: null,
    };

    history.closed.forEach((closed, index) => {
      const due = dues.closed[index];
      const technicianId = userId(closed.technician);
      check(plan.title, plan.deviceId, technicianId);
      const createdAt = at(addDays(due, -7), "07:00");
      if (closed.status === "done") {
        const startedAt = at(due, "09:00");
        const completedAt = at(due, "10:30");
        drafts.push({
          createdAt,
          values: {
            ...base,
            due,
            technicianId,
            status: "done",
            resultNote: closed.note,
            startedAt,
            completedAt,
            updatedAt: completedAt,
          },
          items: texts.map((text, i) => ({
            text,
            done: true,
            doneAt: minutesAfter(startedAt, 15 * (i + 1)),
            doneBy: technicianId,
          })),
        });
      } else {
        const cancelledAt = at(addDays(due, -6), "09:00");
        drafts.push({
          createdAt,
          values: {
            ...base,
            due,
            technicianId,
            status: "cancelled",
            cancelReason: closed.reason,
            cancelledAt,
            updatedAt: cancelledAt,
          },
          items: texts.map((text) => ({ text, done: false, doneAt: null, doneBy: null })),
        });
      }
    });

    if (history.open) {
      const due = dues.next;
      const technicianId = history.open.technician ? userId(history.open.technician) : null;
      check(plan.title, plan.deviceId, technicianId);
      const createdAt = at(addDays(due, -7), "07:00");
      const inProgress = history.open.status === "in_progress";
      const startedAt = inProgress ? at(addDays(today, -1), "09:00") : null;
      const done = history.open.itemsDone ?? 0;
      drafts.push({
        createdAt,
        values: {
          ...base,
          due,
          technicianId,
          status: history.open.status,
          startedAt,
          updatedAt: startedAt ?? createdAt,
        },
        items: texts.map((text, i) => ({
          text,
          done: startedAt !== null && i < done,
          doneAt: startedAt && i < done ? minutesAfter(startedAt, 15 * (i + 1)) : null,
          doneBy: startedAt && i < done ? technicianId : null,
        })),
      });
    }
  }

  const andi = userId(ANDI);
  for (const demo of CORRECTIVE) {
    const device = deviceByName.get(demo.device);
    if (!device) throw new Error(`Device demo ${demo.device} tidak ada.`);
    const technicianId = userId(demo.technician);
    check(demo.title, device.id, technicianId);
    const due = addDays(today, demo.dueInDays);
    const createdAt = at(addDays(today, demo.createdInDays), demo.createdTime);
    const base = {
      type: "corrective" as const,
      title: demo.title,
      deviceId: device.id,
      planId: null,
      problem: demo.problem,
      due,
      technicianId,
      createdBy: andi,
    };
    if (demo.closed) {
      const finishDay = addDays(today, demo.closed.completedInDays ?? demo.dueInDays);
      const completedAt = at(finishDay, demo.closed.completedTime ?? "10:30");
      const startedAt = minutesAfter(completedAt, -90);
      drafts.push({
        createdAt,
        values: {
          ...base,
          status: "done",
          resultNote: demo.closed.note,
          startedAt,
          completedAt,
          updatedAt: completedAt,
        },
        items: demo.items.map((text, i) => ({
          text,
          done: true,
          doneAt: minutesAfter(startedAt, 20 * (i + 1)),
          doneBy: technicianId,
        })),
      });
    } else {
      drafts.push({
        createdAt,
        values: { ...base, status: "scheduled", updatedAt: createdAt },
        items: demo.items.map((text) => ({ text, done: false, doneAt: null, doneBy: null })),
      });
    }
  }

  // Nomor menurut waktu dibuat (BR-15), sama dengan WO yang dibuat aplikasi satu per satu.
  drafts.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const numbers = await nextWoNumbers(tx, drafts.length);
  const numberByTitle = new Map<string, string>();
  drafts.forEach((draft, i) => numberByTitle.set(draft.values.title, numbers[i]));

  for (const update of planUpdates) {
    await tx
      .update(maintenancePlans)
      .set({ nextDue: update.nextDue })
      .where(eq(maintenancePlans.id, update.id));
  }

  const created = await tx
    .insert(workOrders)
    .values(
      drafts.map((draft, i) => {
        const { cancelReason, ...values } = draft.values;
        return {
          ...values,
          number: numbers[i],
          cancelReason: cancelReason ? cancelReason(numberByTitle) : null,
          createdAt: draft.createdAt,
        };
      }),
    )
    .returning({ id: workOrders.id, number: workOrders.number });
  const idByNumber = new Map(created.map((row) => [row.number, row.id]));
  const items = drafts.flatMap((draft, i) =>
    draft.items.map((item, position) => ({
      ...item,
      workOrderId: idByNumber.get(numbers[i])!,
      position,
    })),
  );
  if (items.length > 0) await tx.insert(workOrderItems).values(items);
  return created.length;
}
