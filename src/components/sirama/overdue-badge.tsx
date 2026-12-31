import { TriangleAlert } from "lucide-react";

import { WoStatusBadge } from "@/components/sirama/wo-status-badge";
import { Badge } from "@/components/ui/badge";
import type { WoStatus } from "@/domain/enums";
import { OVERDUE_LABEL } from "@/domain/work-order-messages";
import { isOverdue } from "@/domain/work-order-rules";

/**
 * Lencana Terlambat (design.md §4.2, keputusan PR 10 P6): satu-satunya lencana pekat, latar
 * `status-red` dengan teks putih, agar WO yang lewat tenggat langsung tertangkap mata.
 */
export function OverdueBadge() {
  return (
    <Badge tone="red-solid" data-testid="overdue-badge">
      <TriangleAlert aria-hidden />
      {OVERDUE_LABEL}
    </Badge>
  );
}

/**
 * Lencana status WO ditambah lencana Terlambat bila berlaku (US-WO-05 AC1, BR-10). Terlambat
 * dihitung dari `today` WIB setiap kali ditampilkan, tidak disimpan.
 */
export function WoStatusWithOverdue({
  status,
  due,
  today,
}: {
  status: WoStatus;
  due: string;
  today: string;
}) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <WoStatusBadge status={status} />
      {isOverdue({ status, due }, today) ? <OverdueBadge /> : null}
    </span>
  );
}
