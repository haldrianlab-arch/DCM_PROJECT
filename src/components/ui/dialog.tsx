"use client";

import { X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * KOM-23 Modal (design.md §8.3, TPL-04): jendela di atas halaman dengan latar hitam 40% dan
 * blur 4 px. Di HP tampil layar penuh. Tutup dengan tombol tutup, Esc, atau klik di luar;
 * klik di luar diabaikan bila `dirty` (form yang sudah diubah tidak hilang tanpa sengaja).
 */
const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogClose = DialogPrimitive.Close;

function DialogContent({
  title,
  description,
  dirty = false,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof DialogPrimitive.Content>, "title"> & {
  title: string;
  /** Keterangan untuk pembaca layar; tidak ditampilkan. */
  description?: string;
  dirty?: boolean;
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-overlay backdrop-blur-overlay data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
      <DialogPrimitive.Content
        onInteractOutside={(event) => {
          if (dirty) event.preventDefault();
        }}
        className={cn(
          "fixed inset-0 z-50 flex flex-col bg-surface shadow-overlay outline-none",
          "md:inset-auto md:top-1/2 md:left-1/2 md:max-h-[calc(100dvh-var(--spacing)*16)] md:w-full md:max-w-lg md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-modal",
          "duration-(--duration-base) data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0",
          className,
        )}
        {...props}
      >
        <div className="flex h-header-height-mobile shrink-0 items-center justify-between gap-2 border-b border-line pr-1 pl-4 md:h-auto md:border-0 md:pt-5 md:pr-3 md:pl-6">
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
        <DialogPrimitive.Description className="sr-only">
          {description ?? title}
        </DialogPrimitive.Description>
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

/** Isi modal yang dapat digulir. */
function DialogBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-4 md:px-6", className)}
      {...props}
    />
  );
}

/** Tombol di kanan bawah: "Batal" lalu tombol utama. Di HP menempel di bawah layar. */
function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex shrink-0 justify-end gap-2 border-t border-line px-4 pt-3 pb-[calc(var(--spacing)*3+env(safe-area-inset-bottom))] md:border-0 md:px-6 md:pt-2 md:pb-6",
        className,
      )}
      {...props}
    />
  );
}

export { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter, DialogTrigger };
