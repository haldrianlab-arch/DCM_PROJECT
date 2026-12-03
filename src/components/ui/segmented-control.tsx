"use client";

import { RadioGroup } from "radix-ui";

import { cn } from "@/lib/utils";

export type SegmentOption<T extends string> = { value: T; label: string };

/**
 * KOM-09 Pilihan tersegmen (design.md §8.2): satu dari 2-4 pilihan yang selalu terlihat,
 * misalnya kategori (IT/Fasilitas) dan jenis port. Terpilih berlatar `surface` dengan teks
 * `ink` dan `shadow-xs` (bukan `air`, design-system README). Secara semantik berupa grup
 * radio: panah kiri/kanan berpindah pilihan.
 */
function SegmentedControl<T extends string>({
  id,
  value,
  onChange,
  onBlur,
  options,
  label,
  invalid = false,
  disabled = false,
  className,
  "aria-describedby": describedBy,
}: {
  id?: string;
  value: T | "" | null | undefined;
  onChange: (value: T) => void;
  onBlur?: () => void;
  options: readonly SegmentOption<T>[];
  /** Nama grup untuk pembaca layar (label kolom). */
  label: string;
  invalid?: boolean;
  disabled?: boolean;
  className?: string;
  "aria-describedby"?: string;
}) {
  return (
    <RadioGroup.Root
      id={id}
      value={value ?? ""}
      onValueChange={(next) => onChange(next as T)}
      onBlur={onBlur}
      orientation="horizontal"
      disabled={disabled}
      aria-label={label}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className={cn(
        "inline-flex min-h-touch-target w-full gap-0.5 rounded-control border border-transparent bg-muted p-0.5 md:min-h-control-height md:w-auto",
        "aria-invalid:border-status-red",
        className,
      )}
    >
      {options.map((option) => (
        <RadioGroup.Item
          key={option.value}
          value={option.value}
          className={cn(
            "flex flex-1 cursor-pointer items-center justify-center rounded-control px-3 text-body-strong whitespace-nowrap text-ink-muted",
            "transition-colors duration-(--duration-fast) outline-none hover:text-ink focus-visible:shadow-ring-focus",
            "data-[state=checked]:bg-surface data-[state=checked]:text-ink data-[state=checked]:shadow-xs",
            "disabled:cursor-not-allowed disabled:opacity-(--opacity-disabled)",
          )}
        >
          {option.label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}

export { SegmentedControl };
