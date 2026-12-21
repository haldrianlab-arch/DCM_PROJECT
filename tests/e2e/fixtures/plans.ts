import { eq } from "drizzle-orm";

import { addDays, todayWIB } from "@/domain/dates";
import { getDb } from "@/server/db/client";
import { maintenancePlanItems, maintenancePlans, workOrders } from "@/server/db/schema";
import { uniqueName } from "./devices";

/**
 * Data uji E2E maintenance plan (US-MP-01). Plan disisipkan langsung untuk device uji milik
 * worker sendiri (`createTestDevice`), sehingga 19 plan demo tidak diubah. Judul memuat
 * awalan worker; plan dan WO-nya ikut terhapus oleh `removeDeviceTestData` bersama device-nya.
 */
export const planPrefix = (info: { project: { name: string }; workerIndex: number }) =>
  `tes-e2e-mp-${info.project.name}-w${info.workerIndex}-`;

/** Plan aktif (3 bulan, tenggat 10 hari lagi, satu item checklist), opsional dengan satu WO. */
export async function createTestPlan(
  prefix: string,
  deviceId: string,
  options: { withWorkOrder?: "scheduled" | "done" } = {},
) {
  const db = getDb();
  const title = uniqueName(prefix, "plan");
  const [plan] = await db
    .insert(maintenancePlans)
    .values({
      title,
      deviceId,
      intervalValue: 3,
      intervalUnit: "month",
      nextDue: addDays(todayWIB(), 10),
    })
    .returning();
  await db.insert(maintenancePlanItems).values({ planId: plan.id, position: 0, text: "Cek fisik" });
  let woNumber: string | null = null;
  if (options.withWorkOrder) {
    woNumber = uniqueName(prefix, "WO");
    await db.insert(workOrders).values({
      number: woNumber,
      type: "preventive",
      title,
      deviceId,
      planId: plan.id,
      due: plan.nextDue,
      status: options.withWorkOrder,
    });
  }
  return { ...plan, woNumber };
}

/** Plan dengan judul tertentu (plan yang dibuat lewat form), atau `undefined`. */
export async function findPlan(title: string) {
  const [plan] = await getDb()
    .select()
    .from(maintenancePlans)
    .where(eq(maintenancePlans.title, title));
  return plan;
}
