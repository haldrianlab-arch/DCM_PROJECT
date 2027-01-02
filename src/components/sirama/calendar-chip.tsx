import Link from "next/link";

import { PLAN_ITEM_NOTE, type CalendarItem } from "@/domain/calendar";
import type { WoStatus } from "@/domain/enums";
import { WO_STATUS_LABEL } from "@/lib/labels";
import { cn } from "@/lib/utils";

/** Warna label WO = warna lencana status WO (design.md §4.2, KOM-12). */
const WO_TONE: Record<WoStatus, string> = {
  scheduled: "border-status-indigo-line bg-status-indigo-soft text-status-indigo-text",
  in_progress: "border-status-amber-line bg-status-amber-soft text-status-amber-text",
  done: "border-status-green-line bg-status-green-soft text-status-green-text",
  cancelled: "border-status-gray-line bg-status-gray-soft text-status-gray-text",
};

const BASE =
  "flex min-w-0 items-center gap-1 rounded-control border px-1.5 py-0.5 text-label-xs outline-none hover:underline focus-visible:shadow-ring-focus";

/**
 * Label kecil KOM-46 (US-CAL-01): WO berisi nomor dan judul dengan warna status, membuka HAL-15;
 * tenggat plan bergaris putus-putus tanpa isian berisi judul plan dan "terjadwal otomatis",
 * membuka HAL-18. `wide` (agenda HP dan dialog) menampilkan judul tanpa dipotong.
 */
export function CalendarChip({ item, wide = false }: { item: CalendarItem; wide?: boolean }) {
  if (item.kind === "wo") {
    return (
      <Link
        href={`/work-orders/${item.id}`}
        title={`${item.number} · ${item.title} (${WO_STATUS_LABEL[item.status]})`}
        aria-label={`${item.number} ${item.title}, ${WO_STATUS_LABEL[item.status]}`}
        className={cn(BASE, WO_TONE[item.status], wide ? "py-1" : null)}
      >
        <span className="shrink-0 font-mono font-semibold">{item.number}</span>
        <span className={wide ? "min-w-0" : "truncate"}>{item.title}</span>
      </Link>
    );
  }
  return (
    <Link
      href={`/maintenance-plans/${item.planId}`}
      title={`${item.title} · ${item.deviceName} (${PLAN_ITEM_NOTE})`}
      aria-label={`${item.title}, ${item.deviceName}, ${PLAN_ITEM_NOTE}`}
      className={cn(
        BASE,
        "border-dashed border-ink-muted bg-surface text-ink",
        wide ? "flex-wrap py-1" : "flex-col items-stretch gap-0",
      )}
    >
      <span className={wide ? "min-w-0" : "truncate"}>{item.title}</span>
      <span className={cn("text-ink-muted", wide ? "shrink-0" : "truncate")}>
        {wide ? "· " : ""}
        {PLAN_ITEM_NOTE}
      </span>
    </Link>
  );
}
