import { Factory } from "lucide-react";
import type { Metadata } from "next";

import {
  CatalogAddButton,
  CatalogManager,
  ManufacturerRowMenu,
} from "@/components/sirama/catalog-manager";
import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { DataTable, TablePagination } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterBar } from "@/components/ui/filter-bar";
import { formatNumber } from "@/lib/format";
import { listHref, listParams, pageSummary, PAGE_SIZE } from "@/lib/list-params";
import { requireUser } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { listManufacturers } from "@/server/queries/catalog";

export const metadata: Metadata = { title: "Manufacturer" };

/**
 * HAL-20 Daftar manufacturer (design.md §9, TPL-01; US-CAT-01): nama dan jumlah model.
 * Admin: "Tambah manufacturer" (MOD-04), per baris Ubah (MOD-04) dan Hapus (MOD-06).
 * Manufacturer tidak punya halaman detail, jadi baris tidak bisa diklik.
 */
export default async function ManufacturersPage({ searchParams }: PageProps<"/manufacturers">) {
  const user = await requireUser();
  const canManage = user.role === "admin";
  const params = listParams(await searchParams);
  const result = await listManufacturers(getDb(), params);
  const href = (page: number) => listHref("/manufacturers", { q: params.q, page });

  return (
    <CatalogManager>
      <PageBody>
        <div className="flex flex-col gap-3">
          <Breadcrumb items={[{ label: "Katalog" }, { label: "Manufacturer" }]} />
          <PageHeader
            title="Manufacturer"
            actions={canManage ? <CatalogAddButton kind="manufacturer" /> : null}
          />
        </div>
        <div className="flex flex-col gap-4">
          <FilterBar searchLabel="Cari manufacturer" />
          {result.total === 0 ? (
            <EmptyState
              icon={Factory}
              message={
                params.q ? "Tidak ada manufacturer yang cocok." : "Belum ada manufacturer tercatat."
              }
              action={canManage && !params.q ? <CatalogAddButton kind="manufacturer" /> : null}
            />
          ) : (
            <>
              <DataTable
                label="Daftar manufacturer"
                withMenu={canManage}
                columns={[
                  { key: "name", header: "Nama" },
                  { key: "models", header: "Jumlah model", numeric: true },
                ]}
                rows={result.rows.map((row) => ({
                  key: row.id,
                  cells: [
                    <span key="name" className="text-body-strong">
                      {row.name}
                    </span>,
                    formatNumber(row.modelCount),
                  ],
                  menu: canManage ? <ManufacturerRowMenu manufacturer={row} /> : null,
                }))}
              />
              <TablePagination
                summary={pageSummary(result.page, result.total, "manufacturer")}
                prevHref={result.page > 1 ? href(result.page - 1) : undefined}
                nextHref={
                  result.page * PAGE_SIZE < result.total ? href(result.page + 1) : undefined
                }
              />
            </>
          )}
        </div>
      </PageBody>
    </CatalogManager>
  );
}
