import { Layers, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { CatalogManager, ModelRowMenu } from "@/components/sirama/catalog-manager";
import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { CellLink, DataTable, TablePagination } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterBar } from "@/components/ui/filter-bar";
import { formatNumber, formatU, formatWatt } from "@/lib/format";
import { listHref, listParams, pageSummary, paramOf, PAGE_SIZE } from "@/lib/list-params";
import { requireUser } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { getManufacturerOptions, listModels } from "@/server/queries/catalog";

export const metadata: Metadata = { title: "Model" };

function AddModelButton() {
  return (
    <Button asChild>
      <Link href="/models/new">
        <Plus aria-hidden />
        Tambah model
      </Link>
    </Button>
  );
}

/**
 * HAL-22 Daftar model (design.md §9, TPL-01; US-CAT-02, US-CAT-03): manufacturer, nama,
 * tinggi, full-depth, daya maksimum, jumlah port, dan jumlah device; filter manufacturer.
 * Klik baris membuka HAL-24. Admin: "Tambah model" (HAL-23) dan menu "Duplikat model".
 */
export default async function ModelsPage({ searchParams }: PageProps<"/models">) {
  const user = await requireUser();
  const canManage = user.role === "admin";
  const raw = await searchParams;
  const params = listParams(raw);
  const db = getDb();
  const manufacturers = await getManufacturerOptions(db);
  const manufacturerParam = paramOf(raw, "manufacturer");
  const manufacturerId = manufacturers.some((m) => m.id === manufacturerParam)
    ? manufacturerParam
    : undefined;
  const result = await listModels(db, { ...params, manufacturerId });
  const href = (page: number) =>
    listHref("/models", { q: params.q, manufacturer: manufacturerId, page });
  const filtered = !!params.q || !!manufacturerId;

  return (
    <CatalogManager>
      <PageBody>
        <div className="flex flex-col gap-3">
          <Breadcrumb items={[{ label: "Katalog" }, { label: "Model" }]} />
          <PageHeader title="Model" actions={canManage ? <AddModelButton /> : null} />
        </div>
        <div className="flex flex-col gap-4">
          <FilterBar
            searchLabel="Cari model"
            filters={[
              {
                key: "manufacturer",
                label: "Manufacturer",
                options: manufacturers.map((m) => ({ value: m.id, label: m.name })),
              },
            ]}
          />
          {result.total === 0 ? (
            <EmptyState
              icon={Layers}
              message={filtered ? "Tidak ada model yang cocok." : "Belum ada model tercatat."}
              action={canManage && !filtered ? <AddModelButton /> : null}
            />
          ) : (
            <>
              <DataTable
                label="Daftar model"
                withMenu={canManage}
                columns={[
                  { key: "manufacturer", header: "Manufacturer" },
                  { key: "name", header: "Nama" },
                  { key: "height", header: "Tinggi" },
                  { key: "depth", header: "Full-depth" },
                  { key: "power", header: "Daya maksimum", numeric: true },
                  { key: "ports", header: "Port", numeric: true },
                  { key: "devices", header: "Device", numeric: true },
                ]}
                rows={result.rows.map((row) => {
                  const label = `${row.manufacturerName} ${row.name}`;
                  return {
                    key: row.id,
                    href: `/models/${row.id}`,
                    cells: [
                      <CellLink key="maker" href={`/models/${row.id}`}>
                        {row.manufacturerName}
                      </CellLink>,
                      row.name,
                      formatU(row.heightU),
                      row.heightU === 0 ? "—" : row.fullDepth ? "Ya" : "Tidak",
                      row.maxPowerW === null ? "—" : formatWatt(row.maxPowerW),
                      formatNumber(row.portCount),
                      formatNumber(row.deviceCount),
                    ],
                    menu: canManage ? (
                      <ModelRowMenu
                        model={{
                          id: row.id,
                          label,
                          deviceCount: row.deviceCount,
                          portCount: row.portCount,
                        }}
                      />
                    ) : null,
                  };
                })}
              />
              <TablePagination
                summary={pageSummary(result.page, result.total, "model")}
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
