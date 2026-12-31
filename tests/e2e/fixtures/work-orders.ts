import { eq } from "drizzle-orm";

import { addDays, todayWIB } from "@/domain/dates";
import { getDb } from "@/server/db/client";
import { user, workOrderItems, workOrders } from "@/server/db/schema";

/**
 * Data uji E2E work order (US-WO-02 s.d. US-WO-06). WO korektif disisipkan langsung untuk
 * device uji milik worker sendiri (`createTestDevice`), sehingga 16 WO demo hanya dibaca.
 * Nomor WO uji tidak memakai counter (nomor demo WO-0017 untuk adegan demo tetap) dan memuat
 * nama proyek serta nomor worker. WO ikut terhapus oleh `removeDeviceTestData` bersama
 * device-nya.
 */
export const woPrefix = (info: { project: { name: string }; workerIndex: number }) =>
  `tes-e2e-wo-${info.project.name}-w${info.workerIndex}-`;

let sequence = 0;

async function userId(email: string) {
  const [row] = await getDb().select({ id: user.id }).from(user).where(eq(user.email, email));
  return row.id;
}

/** WO korektif Terjadwal uji (tenggat 2 hari lagi), dengan teknisi dan checklist opsional. */
export async function createTestWo(
  info: { project: { name: string }; workerIndex: number },
  deviceId: string,
  options: { technician?: string | null; items?: string[] } = {},
) {
  const db = getDb();
  const tag = `${info.project.name}-w${info.workerIndex}-${Date.now().toString(36)}${++sequence}`;
  const technician = options.technician === undefined ? "rina@kampus.ac.id" : options.technician;
  const [wo] = await db
    .insert(workOrders)
    .values({
      number: `E2E-${tag}`,
      type: "corrective",
      title: `${woPrefix(info)}Lampu PSU oranye ${tag}`,
      deviceId,
      problem: "Lampu indikator PSU berkedip oranye.",
      due: addDays(todayWIB(), 2),
      technicianId: technician ? await userId(technician) : null,
      createdBy: await userId("andi@kampus.ac.id"),
      status: "scheduled",
    })
    .returning();
  const items = options.items ?? ["Periksa lampu indikator", "Periksa log PSU"];
  if (items.length > 0) {
    await db
      .insert(workOrderItems)
      .values(items.map((text, position) => ({ workOrderId: wo.id, position, text })));
  }
  return wo;
}
