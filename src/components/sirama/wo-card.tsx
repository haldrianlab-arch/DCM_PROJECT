import Link from "next/link";

import { WoStatusWithOverdue } from "@/components/sirama/overdue-badge";
import { formatDate } from "@/lib/format";
import { WO_TYPE_LABEL } from "@/lib/labels";
import type { WoCardRow } from "@/server/queries/work-orders";

/**
 * KOM-42 Kartu WO (design.md §8.4): nomor dan judul; device dan lokasi singkat; tenggat;
 * lencana status (dan Terlambat); jenis sebagai teks kecil. Seluruh kartu dapat diketuk untuk
 * membuka HAL-15. Dipakai HAL-03 dan HAL-10.
 */
export function WoCard({ wo, today }: { wo: WoCardRow; today: string }) {
  return (
    <Link
      href={`/work-orders/${wo.id}`}
      className="flex min-h-touch-target flex-col gap-2 rounded-card border border-line bg-surface p-4 shadow-xs outline-none hover:border-ink-muted focus-visible:shadow-ring-focus"
      data-testid="wo-card"
      data-number={wo.number}
    >
      <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="font-mono text-code text-ink">{wo.number}</span>
        <span className="text-small text-ink-muted">{WO_TYPE_LABEL[wo.type]}</span>
      </span>
      <span className="text-body-strong text-ink">{wo.title}</span>
      <span className="sr-id text-small text-ink-muted">
        {wo.deviceName} · {wo.location}
      </span>
      <span className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-small text-ink">Tenggat {formatDate(wo.due)}</span>
        <WoStatusWithOverdue status={wo.status} due={wo.due} today={today} />
      </span>
    </Link>
  );
}
