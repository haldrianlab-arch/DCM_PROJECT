"use client";

import { Command } from "cmdk";
import { Check, ChevronsUpDown } from "lucide-react";
import { Popover } from "radix-ui";
import * as React from "react";

import { cn } from "@/lib/utils";

export type ComboboxOption = {
  value: string;
  label: string;
  /** Keterangan kecil, misalnya site sebuah room atau lokasi singkat device. */
  description?: string;
};

/**
 * KOM-06 Pilihan dengan pencarian (design.md §8.2): memilih satu dari daftar panjang;
 * mengetik menyaring daftar. Navigasi panah, Enter, dan Esc ditangani cmdk (keputusan PR 4).
 */
function Combobox({
  id,
  options,
  value,
  onChange,
  onBlur,
  placeholder = "Pilih",
  searchPlaceholder = "Cari",
  emptyText = "Tidak ada yang cocok.",
  invalid = false,
  disabled = false,
  "aria-describedby": describedBy,
}: {
  id?: string;
  options: ComboboxOption[];
  value: string | null | undefined;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  invalid?: boolean;
  disabled?: boolean;
  "aria-describedby"?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const selected = options.find((option) => option.value === value);
  const listId = React.useId();

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) onBlur?.();
      }}
    >
      <Popover.Trigger
        id={id}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        disabled={disabled}
        className={cn(
          "flex h-touch-target w-full min-w-0 items-center justify-between gap-2 rounded-control border border-line bg-surface px-3 text-left text-input-mobile shadow-xs md:h-control-height md:text-body",
          "transition-colors duration-(--duration-fast) outline-none",
          "hover:border-line-strong focus-visible:border-air focus-visible:shadow-ring-focus",
          "aria-invalid:border-status-red aria-invalid:focus-visible:shadow-ring-error",
          "disabled:cursor-not-allowed disabled:opacity-(--opacity-disabled)",
        )}
      >
        <span className={cn("truncate", selected ? "sr-id text-ink" : "text-ink-muted")}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronsUpDown className="size-icon-inline shrink-0 text-ink-muted" aria-hidden />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={4}
          className="z-50 w-(--radix-popover-trigger-width) min-w-56 rounded-card border border-line bg-surface p-1 shadow-float"
        >
          <Command
            loop
            filter={(itemValue, search) =>
              itemValue.toLowerCase().includes(search.trim().toLowerCase()) ? 1 : 0
            }
          >
            <Command.Input
              placeholder={searchPlaceholder}
              className="mb-1 h-touch-target w-full rounded-control border border-line bg-surface px-3 text-input-mobile text-ink outline-none placeholder:text-ink-muted focus-visible:border-air md:h-control-height md:text-body"
            />
            <Command.List id={listId} className="max-h-64 overflow-y-auto">
              <Command.Empty className="px-2 py-3 text-small text-ink-muted">
                {emptyText}
              </Command.Empty>
              {options.map((option) => (
                <Command.Item
                  key={option.value}
                  value={`${option.label} ${option.description ?? ""} ${option.value}`}
                  onSelect={() => {
                    onChange(option.value);
                    setOpen(false);
                    onBlur?.();
                  }}
                  className="flex min-h-touch-target cursor-pointer items-center gap-2 rounded-control px-2 py-1 text-body text-ink outline-none data-[selected=true]:bg-muted md:min-h-control-height"
                >
                  <Check
                    className={cn(
                      "size-icon-inline shrink-0",
                      option.value === value ? "text-ink" : "invisible",
                    )}
                    aria-hidden
                  />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate sr-id">{option.label}</span>
                    {option.description ? (
                      <span className="truncate text-small text-ink-muted">
                        {option.description}
                      </span>
                    ) : null}
                  </span>
                </Command.Item>
              ))}
            </Command.List>
          </Command>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export { Combobox };
