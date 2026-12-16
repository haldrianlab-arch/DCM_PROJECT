"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import * as React from "react";

import { Input } from "@/components/ui/input";
import { normalizeQuery } from "@/domain/search";

/** Jeda setelah berhenti mengetik sebelum URL diperbarui. */
const SEARCH_DELAY_MS = 250;

/**
 * Kolom cari HAL-04 (design.md §9): langsung aktif saat halaman dibuka (tombol Cari bar bawah
 * HP, §5.4). Kata kunci disimpan di URL `?q=` (keputusan PR 8 P3), sehingga hasil dirender di
 * server dan tombol kembali browser bekerja.
 */
export function SearchBox({ initialQuery }: { initialQuery: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = React.useState(initialQuery);
  const [, startTransition] = React.useTransition();

  React.useEffect(() => {
    const next = normalizeQuery(query);
    if (next === initialQuery) return;
    const timer = window.setTimeout(() => {
      startTransition(() =>
        router.replace(next ? `${pathname}?q=${encodeURIComponent(next)}` : pathname, {
          scroll: false,
        }),
      );
    }, SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [query, initialQuery, pathname, router]);

  return (
    <div className="relative md:max-w-md">
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-icon-inline -translate-y-1/2 text-ink-muted"
        aria-hidden
      />
      <Input
        type="search"
        aria-label="Cari device"
        placeholder="Cari nama, asset tag, atau serial..."
        autoComplete="off"
        // HAL-04: kolom langsung aktif.
        autoFocus
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="pl-9"
      />
    </div>
  );
}
