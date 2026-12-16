"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";

import { DeviceStatusBadge } from "@/components/sirama/device-status-badge";
import { Input } from "@/components/ui/input";
import { normalizeQuery, SEARCH_ENTER_HINT, SEARCH_NO_RESULT } from "@/domain/search";
import { cn } from "@/lib/utils";
import { searchDevicesQuick } from "@/server/actions/search";
import type { SearchResult } from "@/server/queries/search";

/** Jeda setelah berhenti mengetik sebelum hasil diambil (keputusan PR 8 P3). */
const SEARCH_DELAY_MS = 200;
const LISTBOX_ID = "global-search-results";

/** `true` di Mac (petunjuk ⌘ K); dibaca setelah halaman tampil agar tidak beda dengan server. */
function useIsMac() {
  return React.useSyncExternalStore(
    () => () => {},
    () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent),
    () => false,
  );
}

/** URL HAL-04 untuk kata kunci. */
const searchPageHref = (query: string) =>
  query ? `/search?q=${encodeURIComponent(query)}` : "/search";

/**
 * KOM-31 Pencarian global (design.md §5.3, §8.3; US-SRCH-01). Kolom cari device di header
 * desktop; Ctrl K (⌘ K di Mac) memfokuskannya dari mana saja, dengan petunjuk tombol di dalam
 * kolom selama kosong. Saat mengetik, paling banyak 8 hasil tampil di bawah kolom (nama, asset
 * tag, lokasi singkat, lencana status). Panah atas/bawah memilih hasil; Enter membuka hasil
 * terpilih (HAL-10) atau, tanpa pilihan, HAL-04 dengan kata kunci itu; Esc menutup.
 */
export function GlobalSearch() {
  const router = useRouter();
  const isMac = useIsMac();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const requestRef = React.useRef(0);
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<SearchResult[] | null>(null);
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState(-1);
  const normalized = normalizeQuery(query);

  // Ctrl K / ⌘ K dari mana saja (design.md §6.7).
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Ambil hasil setelah user berhenti mengetik; jawaban lama diabaikan.
  React.useEffect(() => {
    if (!normalized) return;
    const request = ++requestRef.current;
    const timer = window.setTimeout(async () => {
      const result = await searchDevicesQuick(normalized);
      if (request !== requestRef.current) return;
      setResults(result.ok ? result.data.rows : []);
      setActive(-1);
    }, SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [normalized]);

  const close = () => {
    setOpen(false);
    setActive(-1);
  };

  const go = (href: string) => {
    close();
    setQuery("");
    setResults(null);
    inputRef.current?.blur();
    router.push(href);
  };

  const shown = normalized ? (results ?? []) : [];
  const expanded = open && !!normalized && results !== null;

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" && shown.length > 0) {
      event.preventDefault();
      setOpen(true);
      setActive((index) => (index + 1) % shown.length);
    } else if (event.key === "ArrowUp" && shown.length > 0) {
      event.preventDefault();
      setActive((index) => (index <= 0 ? shown.length - 1 : index - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const selected = active >= 0 ? shown[active] : undefined;
      go(selected ? `/devices/${selected.id}` : searchPageHref(normalized));
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
      inputRef.current?.blur();
    }
  };

  return (
    <div className="relative w-full max-w-md">
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-icon-inline -translate-y-1/2 text-ink-muted"
        aria-hidden
      />
      <Input
        ref={inputRef}
        type="search"
        role="combobox"
        aria-label="Cari device"
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={LISTBOX_ID}
        aria-activedescendant={expanded && active >= 0 ? `${LISTBOX_ID}-${active}` : undefined}
        placeholder="Cari nama, asset tag, atau serial..."
        autoComplete="off"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
          if (!normalizeQuery(event.target.value)) setResults(null);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(close, 150)}
        onKeyDown={onKeyDown}
        className="pr-16 pl-9"
      />
      {query ? null : (
        <kbd className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded-sm border border-line bg-muted px-1.5 text-label-xs text-ink-muted">
          {isMac ? "⌘ K" : "Ctrl K"}
        </kbd>
      )}
      {expanded ? (
        <div className="absolute inset-x-0 top-full z-50 mt-1 overflow-hidden rounded-card border border-line bg-surface shadow-float">
          <ul id={LISTBOX_ID} role="listbox" aria-label="Hasil pencarian device">
            {shown.map((device, index) => (
              <li
                key={device.id}
                id={`${LISTBOX_ID}-${index}`}
                role="option"
                aria-selected={index === active}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => go(`/devices/${device.id}`)}
                onMouseEnter={() => setActive(index)}
                className={cn(
                  "flex cursor-pointer items-center gap-3 px-3 py-2 text-body",
                  index === active ? "bg-muted" : null,
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate sr-id text-body-strong text-ink">
                    {device.name}
                  </span>
                  <span className="block truncate sr-id text-small text-ink-muted">
                    {device.assetTag} · {device.location}
                  </span>
                </span>
                <DeviceStatusBadge status={device.status} />
              </li>
            ))}
          </ul>
          <p className="border-t border-line px-3 py-2 text-small text-ink-muted">
            {shown.length === 0 ? SEARCH_NO_RESULT : SEARCH_ENTER_HINT}
          </p>
        </div>
      ) : null}
    </div>
  );
}
