"use client";

import { Ellipsis } from "lucide-react";
import { DropdownMenu as MenuPrimitive } from "radix-ui";
import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Menu baris (design.md §6.1): tombol ikon titik tiga di ujung kanan berisi aksi per baris
 * (Ubah, Hapus), hanya untuk peran yang berhak. Pola sama dengan menu user di header.
 */
function RowMenu({
  label,
  children,
  className,
}: {
  /** Keterangan untuk pembaca layar, misalnya "Aksi untuk RK-A01". */
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <MenuPrimitive.Root>
      <MenuPrimitive.Trigger
        aria-label={label}
        className={cn(
          "flex size-touch-target shrink-0 items-center justify-center rounded-control text-ink-muted outline-none hover:bg-muted hover:text-ink focus-visible:shadow-ring-focus data-[state=open]:bg-muted md:size-control-height",
          className,
        )}
        onClick={(event) => event.stopPropagation()}
      >
        <Ellipsis className="size-icon-inline" aria-hidden />
      </MenuPrimitive.Trigger>
      <MenuPrimitive.Portal>
        <MenuPrimitive.Content
          align="end"
          sideOffset={4}
          className="z-50 min-w-40 rounded-card border border-line bg-surface p-1 shadow-float"
          onClick={(event) => event.stopPropagation()}
        >
          {children}
        </MenuPrimitive.Content>
      </MenuPrimitive.Portal>
    </MenuPrimitive.Root>
  );
}

function RowMenuItem({
  className,
  danger = false,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.Item> & { danger?: boolean }) {
  return (
    <MenuPrimitive.Item
      className={cn(
        "flex h-touch-target w-full cursor-pointer items-center gap-2 rounded-control px-2 text-body outline-none data-[highlighted]:bg-muted md:h-control-height",
        "[&_svg]:size-icon-inline [&_svg]:shrink-0",
        danger ? "text-status-red-text" : "text-ink",
        className,
      )}
      {...props}
    />
  );
}

export { RowMenu, RowMenuItem };
