import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * KOM-04 Area teks (design.md §8.2): deskripsi masalah, catatan hasil, alasan pembatalan.
 * Gaya sama dengan KOM-03 Input; di HP isi 16 px agar halaman tidak diperbesar.
 */
function Textarea({ className, rows = 3, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      rows={rows}
      className={cn(
        "w-full min-w-0 rounded-control border border-line bg-surface px-3 py-2 text-input-mobile text-ink shadow-xs md:text-body",
        "transition-colors duration-(--duration-fast) outline-none placeholder:text-ink-muted",
        "hover:border-line-strong focus-visible:border-air focus-visible:shadow-ring-focus",
        "aria-invalid:border-status-red aria-invalid:focus-visible:shadow-ring-error",
        "disabled:cursor-not-allowed disabled:opacity-(--opacity-disabled)",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
