import { Tags } from "lucide-react";
import type { Metadata } from "next";

import {
  CatalogAddButton,
  CatalogManager,
  DeviceFunctionRowMenu,
} from "@/components/sirama/catalog-manager";
import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { DataTable, TablePagination } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterBar } from "@/components/ui/filter-bar";
import { formatNumber } from "@/lib/format";
import { FUNCTION_COLOR_CLASS, functionColorKey } from "@/lib/function-colors";
import { FUNCTION_CATEGORY_LABEL } from "@/lib/labels";
import { listHref, listParams, pageSummary, PAGE_SIZE } from "@/lib/list-params";
import { cn } from "@/lib/utils";
import { requireUser } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { listDeviceFunctions } from "@/server/queries/catalog";

export const metadata: Metadata = { title: "Device function" };

const COLOR_NAME = {
  server: "Server",
  network: "Jaringan",
  storage: "Storage",
  patch: "Patch panel",
  power: "Daya",
  other: "Lainnya",
} as const;

/**
 * HAL-21 Daftar device function (design.md §9, TPL-01; US-CAT-01): nama, kategori, contoh
 * warna elevation (§4.3, nama yang tidak dikenal memakai "Lainnya"), dan jumlah device.
 * Admin: "Tambah device function" (MOD-05), per baris Ubah (MOD-05) dan Hapus (MOD-06).
 */
export default async function DeviceFunctionsPage({
  searchParams,
}: PageProps<"/device-functions">) {
  const user = await requireUser();
  const canManage = user.role === "admin";
  const params = listParams(await searchParams);
  const result = await listDeviceFunctions(getDb(), params);
  const href = (page: number) => listHref("/device-functions", { q: params.q, page });

  return (
    <CatalogManager>
      <PageBody>
        <div className="flex flex-col gap-3">
          <Breadcrumb items={[{ label: "Katalog" }, { label: "Device function" }]} />
          <PageHeader
            title="Device function"
            actions={canManage ? <CatalogAddButton kind="device_function" /> : null}
          />
        </div>
        <div className="flex flex-col gap-4">
          <FilterBar searchLabel="Cari device function" />
          {result.total === 0 ? (
            <EmptyState
              icon={Tags}
              message={
                params.q
                  ? "Tidak ada device function yang cocok."
                  : "Belum ada device function tercatat."
              }
              action={canManage && !params.q ? <CatalogAddButton kind="device_function" /> : null}
            />
          ) : (
            <>
              <DataTable
                label="Daftar device function"
                withMenu={canManage}
                columns={[
                  { key: "name", header: "Nama" },
                  { key: "category", header: "Kategori" },
                  { key: "color", header: "Warna elevation" },
                  { key: "devices", header: "Jumlah device", numeric: true },
                ]}
                rows={result.rows.map((row) => {
                  const color = functionColorKey(row.name);
                  return {
                    key: row.id,
                    cells: [
                      <span key="name" className="text-body-strong">
                        {row.name}
                      </span>,
                      FUNCTION_CATEGORY_LABEL[row.category],
                      <span key="color" className="flex items-center gap-2">
                        <span
                          aria-hidden
                          className={cn(
                            "h-5 w-8 rounded-rack border-l-(length:--spacing-function-edge)",
                            FUNCTION_COLOR_CLASS[color],
                          )}
                        />
                        <span className="text-small text-ink-muted">{COLOR_NAME[color]}</span>
                      </span>,
                      formatNumber(row.deviceCount),
                    ],
                    menu: canManage ? <DeviceFunctionRowMenu deviceFunction={row} /> : null,
                  };
                })}
              />
              <TablePagination
                summary={pageSummary(result.page, result.total, "device function")}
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
