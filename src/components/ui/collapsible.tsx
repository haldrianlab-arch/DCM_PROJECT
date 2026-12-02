"use client";

import { ChevronRight } from "lucide-react";
import { Collapsible as CollapsiblePrimitive } from "radix-ui";
import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * KOM-21 Blok buka-tutup (design.md §8.3): bagian yang bisa dibuka-tutup dengan ketukan.
 * Ikon panah berputar sesuai keadaan.
 */
const Collapsible = CollapsiblePrimitive.Root;
const CollapsibleContent = CollapsiblePrimitive.Content;

function CollapsibleTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof CollapsiblePrimitive.Trigger>) {
  return (
    <CollapsiblePrimitive.Trigger
      className={cn(
        "group flex min-h-touch-target min-w-0 items-center gap-2 rounded-control px-1 text-left outline-none hover:bg-muted focus-visible:shadow-ring-focus md:min-h-control-height",
        className,
      )}
      {...props}
    >
      <ChevronRight
        className="size-icon-inline shrink-0 text-ink-muted transition-transform duration-(--duration-fast) group-data-[state=open]:rotate-90"
        aria-hidden
      />
      {children}
    </CollapsiblePrimitive.Trigger>
  );
}

export { Collapsible, CollapsibleContent, CollapsibleTrigger };
