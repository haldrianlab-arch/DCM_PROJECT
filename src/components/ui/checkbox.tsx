"use client";

import { Check } from "lucide-react";
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * KOM-08 Kotak centang (design.md §8.2): ya/tidak, misalnya full-depth dan uplink.
 * Tercentang berisi `ink` dengan tanda `on-fill` (`air` hanya untuk navigasi utama).
 * Di HP area sentuh diperluas lewat label di sebelahnya.
 */
function Checkbox({ className, ...props }: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "flex size-4 shrink-0 items-center justify-center rounded-sm border border-line-strong bg-surface text-on-fill shadow-xs",
        "transition-colors duration-(--duration-fast) outline-none hover:border-ink-muted",
        "focus-visible:shadow-ring-focus data-[state=checked]:border-ink data-[state=checked]:bg-ink",
        "aria-invalid:border-status-red",
        "disabled:cursor-not-allowed disabled:opacity-(--opacity-disabled)",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator>
        <Check className="size-3" strokeWidth={3} aria-hidden />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

/** Kotak centang dengan label teks yang ikut bisa diklik (area sentuh 44 px di HP). */
function CheckboxField({
  id,
  label,
  className,
  ...props
}: React.ComponentProps<typeof CheckboxPrimitive.Root> & { id: string; label: string }) {
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex min-h-touch-target cursor-pointer items-center gap-2 text-body text-ink md:min-h-control-height",
        props.disabled ? "cursor-not-allowed" : null,
        className,
      )}
    >
      <Checkbox id={id} {...props} />
      <span>{label}</span>
    </label>
  );
}

export { Checkbox, CheckboxField };
