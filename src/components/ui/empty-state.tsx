import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * KOM-25 Keadaan kosong (design.md §6.4): kalimat singkat yang menjelaskan keadaan + tombol
 * aksi pertama (hanya untuk peran yang berhak; kirim `action` hanya bila berhak).
 */
function EmptyState({
  icon: Icon,
  message,
  action,
  className,
}: {
  icon?: LucideIcon;
  message: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-card border border-line bg-surface px-4 py-10 text-center",
        className,
      )}
    >
      {Icon ? <Icon className="size-icon-nav text-ink-muted" aria-hidden /> : null}
      <p className="text-body text-ink-muted">{message}</p>
      {action}
    </div>
  );
}

export { EmptyState };
