import {
  CALENDAR_EMPTY_MONTH,
  CALENDAR_LEGEND_PLAN,
  CALENDAR_LEGEND_WO,
  dayTitle,
  firstDayOf,
  groupByDate,
  itemKey,
  lastDayOf,
  visibleItems,
  WEEKDAY_LABELS,
  type CalendarItem,
  type MonthKey,
} from "@/domain/calendar";
import type { IsoDate } from "@/domain/dates";
import { cn } from "@/lib/utils";
import { CalendarChip } from "./calendar-chip";
import { CalendarDayDialog } from "./calendar-day-dialog";

/**
 * KOM-46 Kalender bulanan (design.md §8; US-CAL-01, rencana PR 16). Desktop: grid minggu
 * Senin-Minggu, paling banyak 3 label per tanggal lalu "+n lainnya". HP (keputusan PR 16, P2):
 * daftar agenda per tanggal di bulan itu, karena grid 7 kolom di 375 px tidak muat nomor WO.
 * Keterangan arti kedua gaya label di bawah kalender.
 */
export function CalendarView({
  month,
  weeks,
  items,
  today,
}: {
  month: MonthKey;
  weeks: IsoDate[][];
  items: CalendarItem[];
  today: IsoDate;
}) {
  const byDate = groupByDate(items);
  const first = firstDayOf(month);
  const last = lastDayOf(month);
  const agenda = [...byDate.entries()]
    .filter(([date]) => date >= first && date <= last)
    .sort(([a], [b]) => a.localeCompare(b));

  return (
    <div className="flex flex-col gap-4">
      <div
        role="grid"
        aria-label="Kalender bulanan"
        className="hidden overflow-hidden rounded-card border border-line bg-surface md:block"
      >
        <div role="row" className="grid grid-cols-7 border-b border-line bg-muted">
          {WEEKDAY_LABELS.map((label) => (
            <div
              key={label}
              role="columnheader"
              className="px-2 py-1.5 text-label-xs text-ink-muted"
            >
              {label}
            </div>
          ))}
        </div>
        {weeks.map((week) => (
          <div
            key={week[0]}
            role="row"
            className="grid grid-cols-7 border-b border-line last:border-b-0"
          >
            {week.map((date) => {
              const dayItems = byDate.get(date) ?? [];
              const { shown, more } = visibleItems(dayItems);
              const inMonth = date >= first && date <= last;
              const isToday = date === today;
              return (
                <div
                  key={date}
                  role="gridcell"
                  aria-label={dayTitle(date)}
                  data-date={date}
                  className={cn(
                    "flex min-h-28 min-w-0 flex-col gap-1 border-r border-line p-1.5 last:border-r-0",
                    inMonth ? "bg-surface" : "bg-canvas",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-6 items-center justify-center self-start rounded-full text-label-xs tabular-nums",
                      isToday ? "bg-ink text-on-fill" : inMonth ? "text-ink" : "text-ink-muted",
                    )}
                    aria-current={isToday ? "date" : undefined}
                  >
                    {Number(date.slice(8))}
                  </span>
                  {shown.map((item) => (
                    <CalendarChip key={itemKey(item)} item={item} />
                  ))}
                  {more > 0 ? <CalendarDayDialog date={date} items={dayItems} more={more} /> : null}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-4 md:hidden" aria-label="Agenda bulan ini">
        {agenda.length === 0 ? (
          <p className="rounded-card border border-line bg-surface px-4 py-6 text-center text-body text-ink-muted">
            {CALENDAR_EMPTY_MONTH}
          </p>
        ) : (
          agenda.map(([date, dayItems]) => (
            <section key={date} aria-label={dayTitle(date)} className="flex flex-col gap-2">
              <h3
                className={cn("text-body-strong", date === today ? "text-ink" : "text-ink-muted")}
              >
                {dayTitle(date)}
                {date === today ? " (hari ini)" : ""}
              </h3>
              <ul className="flex flex-col gap-2">
                {dayItems.map((item) => (
                  <li key={itemKey(item)}>
                    <CalendarChip item={item} wide />
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>

      <div
        className="flex flex-col gap-2 text-small text-ink-muted sm:flex-row sm:gap-6"
        aria-label="Keterangan"
      >
        <span className="flex items-center gap-2">
          <span
            className="inline-block h-4 w-6 rounded-control border border-status-indigo-line bg-status-indigo-soft"
            aria-hidden
          />
          {CALENDAR_LEGEND_WO}
        </span>
        <span className="flex items-center gap-2">
          <span
            className="inline-block h-4 w-6 rounded-control border border-dashed border-ink-muted bg-surface"
            aria-hidden
          />
          {CALENDAR_LEGEND_PLAN}
        </span>
      </div>
    </div>
  );
}
