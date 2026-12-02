"use client";

import * as React from "react";

import { formatNumber, parseIdNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * KOM-05 Input angka (design.md §8.2, §6.5): satuan di dalam kolom, menerima ketikan "1,5"
 * atau "5250" lalu merapikannya ke format Indonesia ("5.250") saat kolom ditinggalkan.
 * Di HP membuka papan angka. Nilai: angka, `null` (kosong), atau `NaN` (bukan angka; ditolak
 * validasi).
 */
function NumberInput({
  value,
  onChange,
  onBlur,
  unit,
  decimal = false,
  className,
  ...props
}: Omit<React.ComponentProps<"input">, "value" | "onChange" | "type"> & {
  value: number | null | undefined;
  onChange: (value: number | null) => void;
  unit?: string;
  /** Izinkan desimal (panjang cable); bawaan bilangan bulat. */
  decimal?: boolean;
}) {
  const display = (v: number | null | undefined) =>
    v === null || v === undefined || Number.isNaN(v) ? "" : formatNumber(v);
  const [text, setText] = React.useState(() => display(value));
  const [prevValue, setPrevValue] = React.useState(value);

  // Nilai diganti dari luar (misalnya reset form): samakan teksnya. Nilai hasil ketikan
  // sendiri sudah sama dengan isi teks, jadi teks yang sedang diketik tidak diubah.
  if (!Object.is(prevValue, value)) {
    setPrevValue(value);
    if (!Object.is(parseIdNumber(text), value ?? null)) setText(display(value));
  }

  return (
    <div className={cn("relative", className)}>
      <input
        type="text"
        inputMode={decimal ? "decimal" : "numeric"}
        autoComplete="off"
        data-slot="input"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          onChange(parseIdNumber(event.target.value));
        }}
        onBlur={(event) => {
          const parsed = parseIdNumber(text);
          if (parsed !== null && !Number.isNaN(parsed)) setText(formatNumber(parsed));
          onBlur?.(event);
        }}
        className={cn(
          "h-touch-target w-full min-w-0 rounded-control border border-line bg-surface px-3 text-input-mobile text-ink shadow-xs md:h-control-height md:text-body",
          "transition-colors duration-(--duration-fast) outline-none placeholder:text-ink-muted",
          "hover:border-line-strong focus-visible:border-air focus-visible:shadow-ring-focus",
          "aria-invalid:border-status-red aria-invalid:focus-visible:shadow-ring-error",
          "disabled:cursor-not-allowed disabled:opacity-(--opacity-disabled)",
          unit ? "pr-10" : null,
        )}
        {...props}
      />
      {unit ? (
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-body text-ink-muted">
          {unit}
        </span>
      ) : null}
    </div>
  );
}

export { NumberInput };
