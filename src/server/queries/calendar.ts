/**
 * Query baca HAL-19 Kalender (US-CAL-01, rencana PR 16): WO bertenggat di rentang grid dan
 * maintenance plan aktif untuk menghitung tenggat yang belum menjadi WO. Aturan tanggal ada di
 * `domain/calendar.ts`. Menerima `db` agar bisa diuji di dalam transaksi (tech.md §7).
 */
import { and, asc, eq, exists, gte, inArray, isNull, lte, or, type SQL } from "drizzle-orm";

import { planDueDates, planHorizon, type CalendarItem } from "@/domain/calendar";
import type { IsoDate } from "@/domain/dates";
import { OPEN_WO_STATUSES, type WoType } from "@/domain/enums";
import { devices, maintenancePlans, user, workOrders } from "@/server/db/schema";
import type { DbLike } from "./locations";
import { NO_TECHNICIAN_FILTER } from "./work-orders";

export type CalendarFilters = {
  from: IsoDate;
  to: IsoDate;
  type?: WoType;
  /** Id teknisi atau `none` (Belum ada teknisi), sama dengan filter HAL-13. */
  technician?: string;
};

function technicianWhere(column: typeof workOrders.technicianId, technician?: string) {
  if (!technician) return undefined;
  return technician === NO_TECHNICIAN_FILTER ? isNull(column) : eq(column, technician);
}

/** Label kalender di rentang `from`-`to`: WO (AC1) dan tenggat plan yang belum menjadi WO (AC2). */
export async function getCalendarItems(
  db: DbLike,
  filters: CalendarFilters,
  today: IsoDate,
): Promise<CalendarItem[]> {
  const woWhere: SQL[] = [gte(workOrders.due, filters.from), lte(workOrders.due, filters.to)];
  if (filters.type) woWhere.push(eq(workOrders.type, filters.type));
  const woTech = technicianWhere(workOrders.technicianId, filters.technician);
  if (woTech) woWhere.push(woTech);
  const woRows = await db
    .select({
      id: workOrders.id,
      number: workOrders.number,
      title: workOrders.title,
      status: workOrders.status,
      due: workOrders.due,
    })
    .from(workOrders)
    .where(and(...woWhere))
    .orderBy(asc(workOrders.due), asc(workOrders.number));
  const items: CalendarItem[] = woRows.map((row) => ({ kind: "wo", ...row }));

  // Tenggat plan selalu WO preventif: filter Jenis Korektif menyembunyikannya.
  if (filters.type === "corrective") return items;

  const planWhere: SQL[] = [eq(maintenancePlans.active, true)];
  if (filters.technician) {
    planWhere.push(
      filters.technician === NO_TECHNICIAN_FILTER
        ? isNull(maintenancePlans.defaultTechnicianId)
        : eq(maintenancePlans.defaultTechnicianId, filters.technician),
    );
  }
  const openWo = db
    .select({ id: workOrders.id })
    .from(workOrders)
    .where(
      and(
        eq(workOrders.planId, maintenancePlans.id),
        inArray(workOrders.status, [...OPEN_WO_STATUSES]),
      ),
    );
  const plans = await db
    .select({
      id: maintenancePlans.id,
      title: maintenancePlans.title,
      active: maintenancePlans.active,
      nextDue: maintenancePlans.nextDue,
      intervalValue: maintenancePlans.intervalValue,
      intervalUnit: maintenancePlans.intervalUnit,
      deviceName: devices.name,
      hasOpenWo: exists(openWo).mapWith(Boolean),
    })
    .from(maintenancePlans)
    .innerJoin(devices, eq(devices.id, maintenancePlans.deviceId))
    .where(and(...planWhere))
    .orderBy(asc(maintenancePlans.title));

  const horizon = planHorizon(today);
  for (const plan of plans) {
    for (const due of planDueDates(plan, filters, horizon)) {
      items.push({
        kind: "plan",
        planId: plan.id,
        title: plan.title,
        deviceName: plan.deviceName,
        due,
      });
    }
  }
  return items;
}

/**
 * Pilihan filter Teknisi kalender: teknisi yang punya WO atau menjadi teknisi bawaan plan,
 * urut nama.
 */
export async function getCalendarTechnicians(db: DbLike) {
  const rows = await db
    .selectDistinct({ id: user.id, name: user.name })
    .from(user)
    .where(
      or(
        exists(
          db
            .select({ id: workOrders.id })
            .from(workOrders)
            .where(eq(workOrders.technicianId, user.id)),
        ),
        exists(
          db
            .select({ id: maintenancePlans.id })
            .from(maintenancePlans)
            .where(eq(maintenancePlans.defaultTechnicianId, user.id)),
        ),
      ),
    );
  return rows.sort((a, b) => a.name.localeCompare(b.name, "id"));
}
