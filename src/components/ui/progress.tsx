import { cn } from "@/lib/utils";

/**
 * KOM-15 Batang kemajuan (design.md §8.2): batang `ink` di atas lintasan `muted`; amber bila
 * daya melebihi kapasitas. Bukan `air` (air hanya untuk elemen yang bisa diklik).
 */
function Progress({
  value,
  warning = false,
  label,
  className,
}: {
  /** Persentase; nilai di atas 100 digambar penuh. */
  value: number;
  warning?: boolean;
  /** Nama untuk pembaca layar, misalnya "Utilisasi RK-A01". */
  label: string;
  className?: string;
}) {
  const width = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-muted", className)}
    >
      <div
        className={cn("h-full rounded-full", warning ? "bg-status-amber" : "bg-ink")}
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

export { Progress };
