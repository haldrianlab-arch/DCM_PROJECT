import { Plus, Repeat } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { PlanRowMenu } from "@/components/sirama/plan-actions";
import { PlanStatus } from "@/components/sirama/plan-status";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { CellLink, DataTable, TablePagination } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterBar } from "@/components/ui/filter-bar";
import { formatDate, formatInterval } from "@/lib/format";
import { listHref, listParams, pageSummary, paramOf, PAGE_SIZE } from "@/lib/list-params";
import { requireUser } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { getPlanFilterDevices, listPlans, type PlanStatusFilter } from "@/server/queries/plans";

export const metadata: Metadata = { title: "Maintenance plan" };

const STATUS_OPTIONS: { value: PlanStatusFilter; label: string }[] = [
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Nonaktif" },
];

function AddPlanButton() {
  return (
    <Button asChild>
      <Link href="/maintenance-plans/new">
        <Plus aria-hidden />
        Tambah maintenance plan
      </Link>
    </Button>
  );
}

/**
 * HAL-16 Daftar maintenance plan (design.md §9, TPL-01; US-MP-01): judul, device, interval,
 * tenggat berikutnya, teknisi bawaan, status (teks dengan ikon). Cari judul atau device; filter
 * status dan device; aktif dulu, lalu tenggat terdekat. Baris membuka HAL-18. Semua peran;
 * Admin: "Tambah maintenance plan" dan menu baris Ubah, Nonaktifkan/Aktifkan, Hapus (tinjauan
 * preview PR 9).
 */
export default async function PlansPage({ searchParams }: PageProps<"/maintenance-plans">) {
  const user = await requireUser();
  const canManage = user.role === "admin";
  const raw = await searchParams;
  const params = listParams(raw);
  const db = getDb();
  const deviceOptions = await getPlanFilterDevices(db);
  const filters = {
    status: STATUS_OPTIONS.find((o) => o.value === paramOf(raw, "status"))?.value,
    deviceId: deviceOptions.find((d) => d.id === paramOf(raw, "device"))?.id,
  };
  const result = await listPlans(db, { ...params, ...filters });
  const href = (page: number) =>
    listHref("/maintenance-plans", {
      q: params.q,
      status: filters.status,
      device: filters.deviceId,
      page,
    });
  const filtered = !!params.q || !!filters.status || !!filters.deviceId;

  return (
    <PageBody>
      <div className="flex flex-col gap-3">
        <Breadcrumb items={[{ label: "Maintenance" }, { label: "Maintenance plan" }]} />
        <PageHeader title="Maintenance plan" actions={canManage ? <AddPlanButton /> : null} />
      </div>
      <div className="flex flex-col gap-4">
        <FilterBar
          searchLabel="Cari judul atau device"
          filters={[
            { key: "status", label: "Status", options: STATUS_OPTIONS },
            {
              key: "device",
              label: "Device",
              options: deviceOptions.map((d) => ({ value: d.id, label: d.name })),
            },
          ]}
        />
        {result.total === 0 ? (
          <EmptyState
            icon={Repeat}
            message={
              filtered ? "Tidak ada maintenance plan yang cocok." : "Belum ada maintenance plan."
            }
            action={canManage && !filtered ? <AddPlanButton /> : null}
          />
        ) : (
          <>
            <DataTable
              label="Daftar maintenance plan"
              withMenu={canManage}
              columns={[
                { key: "title", header: "Judul" },
                { key: "device", header: "Device" },
                { key: "interval", header: "Interval" },
                { key: "due", header: "Tenggat berikutnya" },
                { key: "technician", header: "Teknisi bawaan" },
                { key: "status", header: "Status" },
              ]}
              rows={result.rows.map((row) => ({
                key: row.id,
                href: `/maintenance-plans/${row.id}`,
                cells: [
                  <CellLink key="title" href={`/maintenance-plans/${row.id}`}>
                    {row.title}
                  </CellLink>,
                  <span key="device" className="sr-id">
                    {row.deviceName}
                  </span>,
                  formatInterval(row.intervalValue, row.intervalUnit),
                  formatDate(row.nextDue),
                  row.technicianName ?? "—",
                  <PlanStatus key="status" active={row.active} />,
                ],
                menu: canManage ? (
                  <PlanRowMenu plan={{ id: row.id, title: row.title, active: row.active }} />
                ) : null,
              }))}
            />
            <TablePagination
              summary={pageSummary(result.page, result.total, "maintenance plan")}
              prevHref={result.page > 1 ? href(result.page - 1) : undefined}
              nextHref={result.page * PAGE_SIZE < result.total ? href(result.page + 1) : undefined}
            />
          </>
        )}
      </div>
    </PageBody>
  );
}
