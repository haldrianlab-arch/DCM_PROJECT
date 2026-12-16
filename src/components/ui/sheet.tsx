"use client";

import { X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * KOM-24 Panel samping (design.md §8.3): meluncur dari kanan di desktop dan dari bawah di HP,
 * untuk detail tambahan tanpa meninggalkan halaman (MOD-09 Detail audit). Tutup dengan tombol
 * tutup, Esc, atau klik di luar. Dibangun dari Dialog Radix, jadi fokus terkunci di dalam panel.
 */
const Sheet = DialogPrimitive.Root;

function SheetContent({
  title,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof DialogPrimitive.Content>, "title"> & { title: string }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-overlay backdrop-blur-overlay data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
      <DialogPrimitive.Content
        className={cn(
          "fixed z-50 flex flex-col bg-surface shadow-overlay outline-none",
          // HP: dari bawah, setinggi paling banyak 85% layar.
          "inset-x-0 bottom-0 max-h-[85dvh] rounded-t-modal",
          // Desktop: dari kanan, setinggi layar.
          "md:inset-y-0 md:right-0 md:left-auto md:max-h-none md:w-full md:max-w-xl md:rounded-none",
          "duration-(--duration-base) data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0",
          className,
        )}
        {...props}
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line py-2 pr-1 pl-4 md:py-3 md:pr-3 md:pl-6">
          <DialogPrimitive.Title className="text-section-title text-ink">
            {title}
          </DialogPrimitive.Title>
          <DialogPrimitive.Close
            className="flex size-touch-target items-center justify-center rounded-control text-ink-muted outline-none hover:bg-muted hover:text-ink focus-visible:shadow-ring-focus md:size-control-height"
            aria-label="Tutup"
          >
            <X className="size-icon-nav md:size-icon-inline" aria-hidden />
          </DialogPrimitive.Close>
        </div>
        <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4 pb-[calc(var(--spacing)*4+env(safe-area-inset-bottom))] md:px-6">
          {children}
        </div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export { Sheet, SheetContent };
