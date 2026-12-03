import { Clock, TriangleAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { WarrantyState } from "@/domain/dates";

/**
 * Penanda garansi (US-DEV-04 AC2; design.md §4.2, §4.5): amber dengan ikon jam bila habis
 * dalam 30 hari, merah dengan ikon segitiga bila sudah habis. Garansi yang masih lama atau
 * tidak diisi tidak diberi penanda.
 */
export function WarrantyBadge({ state }: { state: WarrantyState | null }) {
  if (state === "soon") {
    return (
      <Badge tone="amber">
        <Clock aria-hidden />
        Garansi segera habis
      </Badge>
    );
  }
  if (state === "expired") {
    return (
      <Badge tone="red">
        <TriangleAlert aria-hidden />
        Garansi habis
      </Badge>
    );
  }
  return null;
}
