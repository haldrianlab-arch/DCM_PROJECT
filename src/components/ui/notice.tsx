import { Info, TriangleAlert } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Pemberitahuan di dalam halaman atau form, misalnya "Salinan dari Dell PowerEdge R650."
 * (info) atau "Perubahan port template hanya berlaku untuk device yang dibuat setelah ini."
 * (peringatan, design.md HAL-23). Tanpa garis kiri tebal (design.md §4.3: khusus elevation).
 */
function Notice({
  variant = "info",
  children,
  className,
}: {
  variant?: "info" | "warning";
  children: React.ReactNode;
  className?: string;
}) {
  const Icon = variant === "warning" ? TriangleAlert : Info;
  return (
    <div
      role="status"
      className={cn(
        "flex items-start gap-2 rounded-control border px-3 py-2 text-small",
        variant === "warning"
          ? "border-status-amber-line bg-status-amber-soft text-status-amber-text"
          : "border-line bg-muted text-ink",
        className,
      )}
    >
      <Icon className="mt-px size-icon-inline shrink-0" aria-hidden />
      <p>{children}</p>
    </div>
  );
}

export { Notice };
