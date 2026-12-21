import { CircleCheck, CircleOff } from "lucide-react";

/**
 * Status maintenance plan (design.md HAL-16, HAL-18; keputusan PR 9 P5): teks dengan ikon,
 * bukan lencana status device. Aktif ikon `circle-check` hijau, Nonaktif ikon `circle-off` abu.
 */
export function PlanStatus({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex items-center gap-1.5 text-body text-ink" data-status="active">
      <CircleCheck className="size-icon-inline shrink-0 text-status-green-text" aria-hidden />
      Aktif
    </span>
  ) : (
    <span
      className="inline-flex items-center gap-1.5 text-body text-ink-muted"
      data-status="inactive"
    >
      <CircleOff className="size-icon-inline shrink-0" aria-hidden />
      Nonaktif
    </span>
  );
}
