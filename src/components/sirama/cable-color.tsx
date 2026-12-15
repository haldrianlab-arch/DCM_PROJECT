import type { CableColor } from "@/domain/enums";
import { CABLE_COLOR_LABEL } from "@/lib/labels";
import { cn } from "@/lib/utils";

/** Kelas isian per warna; ditulis lengkap agar dikenali Tailwind (token `cable-*`). */
const DOT_CLASS: Record<CableColor, string> = {
  blue: "bg-cable-blue",
  yellow: "bg-cable-yellow",
  green: "bg-cable-green",
  red: "bg-cable-red",
  orange: "bg-cable-orange",
  black: "bg-cable-black",
  gray: "bg-cable-gray",
  white: "bg-cable-white",
};

/** Lingkaran kecil berisi warna cable (keputusan PR 7, P3). */
export function CableColorDot({ color, className }: { color: CableColor; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block size-2.5 shrink-0 rounded-full border border-line-strong",
        DOT_CLASS[color],
        className,
      )}
    />
  );
}

/** Warna cable di HAL-11: lingkaran warna dan namanya (design.md HAL-11), atau "—". */
export function CableColorLabel({ color }: { color: CableColor | null }) {
  if (!color) return <span className="text-ink-muted">—</span>;
  return (
    <span className="inline-flex items-center gap-2">
      <CableColorDot color={color} />
      {CABLE_COLOR_LABEL[color]}
    </span>
  );
}
