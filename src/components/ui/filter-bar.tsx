"use client";

import { ListFilter, Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DropdownMenu as MenuPrimitive } from "radix-ui";
import * as React from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type FilterDefinition = {
  /** Nama parameter URL, misalnya "manufacturer". */
  key: string;
  label: string;
  options: { value: string; label: string }[];
};

/** Jeda setelah berhenti mengetik sebelum URL diperbarui. */
const SEARCH_DELAY_MS = 300;

/**
 * KOM-18 Bar cari dan filter (design.md §6.1, §8.3): kolom cari, tombol filter yang membuka
 * daftar pilihan, dan chip filter aktif (KOM-13) yang dapat dihapus satu per satu. Nilai
 * disimpan di URL (`?q=`, `?manufacturer=`), dan setiap perubahan kembali ke halaman 1.
 */
function FilterBar({
  searchLabel,
  filters = [],
}: {
  /** Teks di kolom cari, misalnya "Cari model". */
  searchLabel: string;
  filters?: FilterDefinition[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [query, setQuery] = React.useState(params.get("q") ?? "");
  const [, startTransition] = React.useTransition();

  const navigate = React.useCallback(
    (changes: Record<string, string | null>) => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      next.delete("page");
      const text = next.toString();
      startTransition(() =>
        router.replace(text ? `${pathname}?${text}` : pathname, { scroll: false }),
      );
    },
    [params, pathname, router],
  );

  // Perbarui URL setelah user berhenti mengetik.
  React.useEffect(() => {
    if (query.trim() === (params.get("q") ?? "")) return;
    const timer = window.setTimeout(() => navigate({ q: query.trim() || null }), SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [query, params, navigate]);

  const active = filters.flatMap((filter) => {
    const value = params.get(filter.key);
    const option = filter.options.find((o) => o.value === value);
    return option ? [{ filter, option }] : [];
  });

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-2 md:flex-row md:items-center">
        <div className="relative md:w-80">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-icon-inline -translate-y-1/2 text-ink-muted"
            aria-hidden
          />
          <Input
            type="search"
            aria-label={searchLabel}
            placeholder={`${searchLabel}...`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="pl-9"
          />
        </div>
        {filters.map((filter) => (
          <MenuPrimitive.Root key={filter.key}>
            <MenuPrimitive.Trigger className="inline-flex h-touch-target items-center gap-2 rounded-control border border-line bg-surface px-3 text-body-strong text-ink shadow-xs outline-none hover:border-line-strong focus-visible:shadow-ring-focus md:h-control-height">
              <ListFilter className="size-icon-inline" aria-hidden />
              {filter.label}
            </MenuPrimitive.Trigger>
            <MenuPrimitive.Portal>
              <MenuPrimitive.Content
                align="start"
                sideOffset={4}
                className="z-50 max-h-80 min-w-48 overflow-y-auto rounded-card border border-line bg-surface p-1 shadow-float"
              >
                <MenuPrimitive.RadioGroup
                  value={params.get(filter.key) ?? ""}
                  onValueChange={(value) => navigate({ [filter.key]: value || null })}
                >
                  {[{ value: "", label: "Semua" }, ...filter.options].map((option) => (
                    <MenuPrimitive.RadioItem
                      key={option.value || "semua"}
                      value={option.value}
                      className={cn(
                        "flex h-touch-target cursor-pointer items-center rounded-control px-2 text-body text-ink outline-none data-[highlighted]:bg-muted md:h-control-height",
                        "data-[state=checked]:text-body-strong",
                      )}
                    >
                      {option.label}
                    </MenuPrimitive.RadioItem>
                  ))}
                </MenuPrimitive.RadioGroup>
              </MenuPrimitive.Content>
            </MenuPrimitive.Portal>
          </MenuPrimitive.Root>
        ))}
      </div>
      {active.length > 0 ? (
        <ul className="flex flex-wrap gap-2" aria-label="Filter aktif">
          {active.map(({ filter, option }) => (
            <li key={filter.key}>
              <span className="inline-flex h-badge-height items-center gap-1 rounded-control border border-line bg-muted pr-0.5 pl-2 text-small text-ink">
                {filter.label}: {option.label}
                <button
                  type="button"
                  aria-label={`Hapus filter ${filter.label}: ${option.label}`}
                  onClick={() => navigate({ [filter.key]: null })}
                  className="flex size-5 items-center justify-center rounded-sm text-ink-muted outline-none hover:bg-line hover:text-ink focus-visible:shadow-ring-focus"
                >
                  <X className="size-3" aria-hidden />
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export { FilterBar };
