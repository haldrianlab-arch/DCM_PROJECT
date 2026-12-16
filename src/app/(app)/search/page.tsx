import { Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { DeviceStatusBadge } from "@/components/sirama/device-status-badge";
import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { SearchBox } from "@/components/sirama/search-box";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { EmptyState } from "@/components/ui/empty-state";
import {
  normalizeQuery,
  SEARCH_EMPTY_HINT,
  SEARCH_NO_RESULT,
  SEARCH_PAGE_LIMIT,
  searchSummary,
} from "@/domain/search";
import { paramOf } from "@/lib/list-params";
import { requireUser } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { searchDevices } from "@/server/queries/search";

export const metadata: Metadata = { title: "Pencarian" };

/**
 * HAL-04 Pencarian (design.md §9; US-SRCH-01 AC1). Semua peran. Kolom cari langsung aktif;
 * hasil berupa daftar device (nama, asset tag, lokasi singkat, lencana status), paling banyak
 * 50 (keputusan PR 8 P3). Mencari pada nama, asset tag, dan serial number. Pintu masuk: tombol
 * Cari di bar bawah HP dan Enter pada pencarian global desktop (KOM-31).
 */
export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  await requireUser();
  const query = normalizeQuery(paramOf(await searchParams, "q"));
  const result = query ? await searchDevices(getDb(), query, SEARCH_PAGE_LIMIT) : null;

  return (
    <PageBody>
      <div className="flex flex-col gap-3">
        <Breadcrumb items={[{ label: "Pencarian" }]} />
        <PageHeader title="Pencarian" />
      </div>
      <div className="flex flex-col gap-4">
        <SearchBox initialQuery={query} />
        {!result ? (
          <p className="text-body text-ink-muted">{SEARCH_EMPTY_HINT}</p>
        ) : result.total === 0 ? (
          <EmptyState icon={Search} message={SEARCH_NO_RESULT} />
        ) : (
          <section aria-labelledby="search-summary" className="flex flex-col gap-2">
            <p id="search-summary" className="text-small text-ink-muted" aria-live="polite">
              {searchSummary(result.rows.length, result.total)}
            </p>
            <ul
              aria-label="Hasil pencarian"
              className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface md:max-w-2xl"
            >
              {result.rows.map((device) => (
                <li key={device.id}>
                  <Link
                    href={`/devices/${device.id}`}
                    className="flex min-h-touch-target items-start justify-between gap-3 px-4 py-3 outline-none hover:bg-canvas focus-visible:shadow-ring-focus"
                  >
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="sr-id text-body-strong text-ink">{device.name}</span>
                      <span className="sr-id text-small text-ink-muted">{device.assetTag}</span>
                      <span className="sr-id text-small text-ink-muted">{device.location}</span>
                    </span>
                    <DeviceStatusBadge status={device.status} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </PageBody>
  );
}
