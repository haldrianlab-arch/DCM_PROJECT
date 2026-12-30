import { eq } from "drizzle-orm";

import { addDays, todayWIB } from "../../src/domain/dates";
import type { IntervalUnit } from "../../src/domain/enums";
import { canAssignTechnician, canHavePlan } from "../../src/domain/plan-rules";
import type { Tx } from "../../src/server/db/client";
import {
  deviceFunctions,
  devices,
  maintenancePlanItems,
  maintenancePlans,
  user,
} from "../../src/server/db/schema";

/**
 * Maintenance plan demo (PRD Lampiran A, keputusan PR 9 P1 dan PR 10 P2): 20 plan, 19 aktif dan
 * 1 nonaktif.
 *
 * | Plan                       | Device                               | Interval | Teknisi |
 * |----------------------------|--------------------------------------|----------|---------|
 * | Cek baterai                | ups-01, ups-02 (PR 10)               | 3 bulan  | Joko    |
 * | Bersihkan filter           | crac-01 (tanpa teknisi), crac-02     | 1 bulan  | Joko    |
 * | Update firmware            | sw-tor-01 s.d. sw-tor-04             | 6 bulan  | Rina    |
 * | Cek fisik server           | 11 server aktif (kecuali srv-lms-02) | 3 bulan  | Rina    |
 * | Cek fisik server, nonaktif | srv-old-01 (Pensiun)                 | 3 bulan  | Rina    |
 *
 * `srv-lms-02` sengaja tanpa plan, untuk demo "Tambah maintenance plan" dari tab Maintenance.
 * `crac-01` tanpa teknisi bawaan menjadi bahan WO preventif tanpa teknisi (PR 10-11).
 *
 * Tenggat relatif terhadap hari ini (WIB), mengikuti mockup (hari demo 9 Okt 2026): ups-01
 * +2 hari, crac-01 +3, sw-tor-01 +5, srv-db-01 -3 (sudah lewat, untuk WO terlambat di PR 10),
 * srv-old-01 -222 (1 Mar 2026 di mockup), ups-02 +47; sisanya tersebar 2-12 minggu ke depan.
 * Plan yang punya riwayat WO bisa bergeser sampai 3 hari di akhir bulan agar BR-09 tetap
 * benar (lihat `work-orders.ts`).
 *
 * Aturan yang sama dengan aplikasi: plan aktif hanya untuk device Aktif (BR-16, `canHavePlan`)
 * dan teknisi bawaan memenuhi BR-12 (`canAssignTechnician`). Disimpan dengan dua insert.
 */

type DemoPlan = {
  title: string;
  device: string;
  intervalValue: number;
  intervalUnit: IntervalUnit;
  /** Tenggat berikutnya = hari ini + n hari. */
  dueInDays: number;
  /** Email teknisi bawaan, atau `null`. */
  technician: string | null;
  items: readonly string[];
  active?: boolean;
};

const JOKO = "joko@kampus.ac.id";
const RINA = "rina@kampus.ac.id";

/** Checklist UPS dari wireframe 03 (HAL-17, HAL-18). */
const UPS_ITEMS = [
  "Periksa panel indikator, tidak ada alarm",
  "Ukur tegangan setiap blok baterai",
  "Periksa fisik baterai",
  "Bersihkan debu pada ventilasi UPS",
  "Jalankan self-test UPS",
];

const CRAC_ITEMS = [
  "Matikan unit sesuai prosedur",
  "Lepas dan bersihkan filter udara",
  "Periksa saluran pembuangan kondensasi",
  "Catat suhu dan kelembapan setelah unit menyala",
];

const SWITCH_ITEMS = [
  "Unduh konfigurasi sebagai cadangan",
  "Periksa versi firmware terbaru dari vendor",
  "Pasang firmware pada jadwal pemeliharaan",
  "Periksa status port dan uplink setelah restart",
];

const SERVER_ITEMS = [
  "Periksa lampu indikator dan panel status",
  "Periksa kipas dan aliran udara",
  "Pastikan cable daya dan cable data terpasang kuat",
  "Catat suhu dari panel manajemen server",
];

const server = (device: string, dueInDays: number, active = true): DemoPlan => ({
  title: `Cek fisik server ${device}`,
  device,
  intervalValue: 3,
  intervalUnit: "month",
  dueInDays,
  technician: RINA,
  items: SERVER_ITEMS,
  active,
});

const tor = (n: number, dueInDays: number): DemoPlan => ({
  title: `Update firmware sw-tor-0${n}`,
  device: `sw-tor-0${n}`,
  intervalValue: 6,
  intervalUnit: "month",
  dueInDays,
  technician: RINA,
  items: SWITCH_ITEMS,
});

const crac = (n: number, dueInDays: number, technician: string | null): DemoPlan => ({
  title: `Bersihkan filter crac-0${n}`,
  device: `crac-0${n}`,
  intervalValue: 1,
  intervalUnit: "month",
  dueInDays,
  technician,
  items: CRAC_ITEMS,
});

export const DEMO_PLANS: readonly DemoPlan[] = [
  {
    title: "Cek baterai ups-01",
    device: "ups-01",
    intervalValue: 3,
    intervalUnit: "month",
    dueInDays: 2,
    technician: JOKO,
    items: UPS_ITEMS,
  },
  crac(1, 3, null),
  crac(2, 9, JOKO),
  tor(1, 5),
  tor(2, 21),
  tor(3, 42),
  tor(4, 63),
  server("srv-db-01", -3),
  server("srv-web-01", 14),
  server("srv-web-02", 18),
  server("srv-app-01", 24),
  server("srv-app-02", 30),
  server("srv-db-02", 35),
  server("srv-web-03", 45),
  server("srv-mail-01", 52),
  server("srv-file-01", 60),
  server("srv-backup-01", 70),
  server("srv-lms-01", 84),
  server("srv-old-01", -222, false),
  // PR 10 (P2): kedua UPS sama-sama dicek baterainya. Tenggat sengaja jauh dari ups-01 karena
  // kedua jalur daya tidak boleh di-maintenance bersamaan. Paling akhir agar urutan lain tetap.
  {
    title: "Cek baterai ups-02",
    device: "ups-02",
    intervalValue: 3,
    intervalUnit: "month",
    dueInDays: 47,
    technician: JOKO,
    items: UPS_ITEMS,
  },
];

/** Isi maintenance plan demo beserta checklist-nya. Mengembalikan jumlah plan. */
export async function seedPlans(
  tx: Tx,
  users: Map<string, string>,
  today: string = todayWIB(),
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
  const byName = new Map(deviceRows.map((row) => [row.name, row]));
  const techRows = await tx
    .select({ id: user.id, role: user.role, skill: user.skill, banned: user.banned })
    .from(user);
  const techById = new Map(techRows.map((row) => [row.id, row]));

  const values = DEMO_PLANS.map((demo) => {
    const device = byName.get(demo.device);
    if (!device) throw new Error(`Device demo ${demo.device} tidak ada.`);
    const active = demo.active ?? true;
    if (active && !canHavePlan(device.status)) {
      throw new Error(`Plan demo ${demo.title} aktif untuk device ${device.status} (BR-16).`);
    }
    const technicianId = demo.technician ? (users.get(demo.technician) ?? null) : null;
    if (demo.technician) {
      const tech = technicianId ? techById.get(technicianId) : undefined;
      if (!tech || !canAssignTechnician({ ...tech, active: !tech.banned }, device.category)) {
        throw new Error(`Teknisi bawaan plan demo ${demo.title} tidak memenuhi BR-12.`);
      }
    }
    return {
      title: demo.title,
      deviceId: device.id,
      intervalValue: demo.intervalValue,
      intervalUnit: demo.intervalUnit,
      nextDue: addDays(today, demo.dueInDays),
      defaultTechnicianId: technicianId,
      active,
    };
  });

  const created = await tx
    .insert(maintenancePlans)
    .values(values)
    .returning({ id: maintenancePlans.id, title: maintenancePlans.title });
  const ids = new Map(created.map((row) => [row.title, row.id]));
  await tx
    .insert(maintenancePlanItems)
    .values(
      DEMO_PLANS.flatMap((demo) =>
        demo.items.map((text, position) => ({ planId: ids.get(demo.title)!, position, text })),
      ),
    );
  return created.length;
}
