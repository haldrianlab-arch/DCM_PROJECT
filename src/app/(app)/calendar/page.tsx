import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { CalendarView } from "@/components/sirama/calendar-view";
import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { FilterBar } from "@/components/ui/filter-bar";
import { monthGrid, monthOf, monthTitle, shiftMonth } from "@/domain/calendar";
import { todayWIB } from "@/domain/dates";
import { WO_TYPES } from "@/domain/enums";
import { NO_TECHNICIAN_TEXT } from "@/domain/work-order-messages";
import { WO_TYPE_LABEL } from "@/lib/labels";
import { listHref, paramOf } from "@/lib/list-params";
import { requireUser } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { getCalendarItems, getCalendarTechnicians } from "@/server/queries/calendar";
import { NO_TECHNICIAN_FILTER, woTypeOf } from "@/server/queries/work-orders";

export const metadata: Metadata = { title: "Kalender" };

/**
 * HAL-19 Kalender (design.md §9; US-CAL-01, rencana PR 16): KOM-46 berisi WO di tanggal
 * tenggatnya (warna status) dan tenggat maintenance plan aktif yang belum menjadi WO sampai
 * 6 bulan ke depan. Bulan lewat `?month=YYYY-MM`; filter Teknisi dan Jenis sama dengan HAL-13.
 * Semua peran.
 */
export default async function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  await requireUser();
  const raw = await searchParams;
  const today = todayWIB();
  const month = monthOf(paramOf(raw, "month"), today);
  const weeks = monthGrid(month);
  const db = getDb();
  const technicians = await getCalendarTechnicians(db);
  const technicianParam = paramOf(raw, "technician");
  const technician =
    technicianParam === NO_TECHNICIAN_FILTER || technicians.some((t) => t.id === technicianParam)
      ? technicianParam
      : undefined;
  const type = woTypeOf(paramOf(raw, "type"));
  const items = await getCalendarItems(
    db,
    { from: weeks[0][0], to: weeks[weeks.length - 1][6], type, technician },
    today,
  );
  const href = (target?: string) => listHref("/calendar", { month: target, type, technician });

  return (
    <PageBody>
      <div className="flex flex-col gap-3">
        <Breadcrumb items={[{ label: "Maintenance" }, { label: "Kalender" }]} />
        <PageHeader title="Kalender" />
      </div>
      <div className="flex flex-col gap-4">
        <FilterBar
          filters={[
            {
              key: "technician",
              label: "Teknisi",
              options: [
                ...technicians.map((t) => ({ value: t.id, label: t.name })),
                { value: NO_TECHNICIAN_FILTER, label: NO_TECHNICIAN_TEXT },
              ],
            },
            {
              key: "type",
              label: "Jenis",
              options: WO_TYPES.map((t) => ({ value: t, label: WO_TYPE_LABEL[t] })),
            },
          ]}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-section-title text-ink" aria-live="polite">
            {monthTitle(month)}
          </h2>
          <nav aria-label="Pindah bulan" className="flex items-center gap-2">
            <Button variant="secondary" className="px-2" asChild>
              <Link href={href(shiftMonth(month, -1))} aria-label="Bulan sebelumnya">
                <ChevronLeft aria-hidden />
              </Link>
            </Button>
            <Button variant="secondary" asChild>
              <Link href={href()}>Hari ini</Link>
            </Button>
            <Button variant="secondary" className="px-2" asChild>
              <Link href={href(shiftMonth(month, 1))} aria-label="Bulan berikutnya">
                <ChevronRight aria-hidden />
              </Link>
            </Button>
          </nav>
        </div>
        <CalendarView month={month} weeks={weeks} items={items} today={today} />
      </div>
    </PageBody>
  );
}
