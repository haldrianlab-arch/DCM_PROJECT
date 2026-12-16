import { CircleCheck, CircleOff } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { USER_STATUS_LABEL } from "@/lib/labels";

/**
 * Lencana status user (HAL-25; keputusan PR 8 P5): Aktif hijau, Nonaktif abu, mengikuti
 * design.md §4.2. Selalu warna + ikon + teks.
 */
export function UserStatusBadge({ active }: { active: boolean }) {
  return active ? (
    <Badge tone="green">
      <CircleCheck aria-hidden />
      {USER_STATUS_LABEL.active}
    </Badge>
  ) : (
    <Badge tone="gray">
      <CircleOff aria-hidden />
      {USER_STATUS_LABEL.inactive}
    </Badge>
  );
}
