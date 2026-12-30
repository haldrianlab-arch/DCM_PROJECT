import { CalendarClock, CircleCheck, CircleSlash, Wrench, type LucideIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { WoStatus } from "@/domain/enums";
import { WO_STATUS_LABEL } from "@/lib/labels";

/**
 * KOM-12 Lencana status WO (design.md §4.2, §4.5): Terjadwal indigo, Dikerjakan amber,
 * Selesai hijau, Dibatalkan abu; selalu warna + ikon + teks. Dipakai tabel WO di HAL-18
 * (PR 9); penanda Terlambat (BR-10) ditambah bersama halaman WO di PR 10.
 */
const STYLE: Record<WoStatus, { tone: "indigo" | "amber" | "green" | "gray"; icon: LucideIcon }> = {
  scheduled: { tone: "indigo", icon: CalendarClock },
  in_progress: { tone: "amber", icon: Wrench },
  done: { tone: "green", icon: CircleCheck },
  cancelled: { tone: "gray", icon: CircleSlash },
};

export function WoStatusBadge({ status }: { status: WoStatus }) {
  const { tone, icon: Icon } = STYLE[status];
  return (
    <Badge tone={tone}>
      <Icon aria-hidden />
      {WO_STATUS_LABEL[status]}
    </Badge>
  );
}
