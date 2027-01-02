"use client";

import * as React from "react";

import { Dialog, DialogBody, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { dayTitle, itemKey, moreLabel, type CalendarItem } from "@/domain/calendar";
import type { IsoDate } from "@/domain/dates";
import { CalendarChip } from "./calendar-chip";

/**
 * "+n lainnya" KOM-46 (keputusan PR 16, P3): dialog berisi semua label satu tanggal, termasuk
 * tenggat plan yang tidak tampil di daftar WO.
 */
export function CalendarDayDialog({
  date,
  items,
  more,
}: {
  date: IsoDate;
  items: CalendarItem[];
  more: number;
}) {
  return (
    <Dialog>
      <DialogTrigger className="self-start rounded-control px-1 text-label-xs text-ink-muted outline-none hover:text-ink hover:underline focus-visible:shadow-ring-focus">
        {moreLabel(more)}
      </DialogTrigger>
      <DialogContent title={dayTitle(date)} description={`${items.length} label pada tanggal ini`}>
        <DialogBody>
          <ul className="flex flex-col gap-2">
            {items.map((item) => (
              <li key={itemKey(item)}>
                <CalendarChip item={item} wide />
              </li>
            ))}
          </ul>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
