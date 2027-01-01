import { ClipboardList, FileSpreadsheet, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { CronRunButton } from "@/components/sirama/cron-run-button";
import { WoStatusWithOverdue } from "@/components/sirama/overdue-badge";
import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { CellLink, DataTable, TablePagination } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterBar } from "@/components/ui/filter-bar";
import { Notice } from "@/components/ui/notice";
import { todayWIB } from "@/domain/dates";
import { WO_STATUSES, WO_TYPES } from "@/domain/enums";
import { EXPORT_BUTTON_LABEL, PERIOD_FILTER_LABEL } from "@/domain/wo-export";
import { lastCronRunText } from "@/domain/notification-messages";
import { NO_TECHNICIAN_TEXT, WO_LIST_EMPTY, WO_LIST_NO_MATCH } from "@/domain/work-order-messages";
import { formatDate } from "@/lib/format";
import { WO_STATUS_LABEL, WO_TYPE_LABEL } from "@/lib/labels";
import { listHref, pageSummary, PAGE_SIZE } from "@/lib/list-params";
import { requireUser } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { getLastCronRun } from "@/server/queries/notifications";
import {
  getWoFilterTechnicians,
  listWorkOrders,
  NO_TECHNICIAN_FILTER,
  WO_DUE_FILTER_LABEL,
  woListFiltersOf,
  type WoDueFilter,
} from "@/server/queries/work-orders";

export const metadata: Metadata = { title: "Work order" };

/**
 * "Ekspor Excel" (US-WO-08, PR 15): tautan unduhan ke route ekspor dengan filter yang sedang
 * aktif. Periode terbalik: tombol nonaktif (pesannya tampil di bar filter).
 */
function ExportButton({ href }: { href: string | null }) {
  const content = (
    <>
      <FileSpreadsheet aria-hidden />
      {EXPORT_BUTTON_LABEL}
    </>
  );
  if (!href) {
    return (
      <Button variant="secondary" disabled>
        {content}
      </Button>
    );
  }
  return (
    <Button variant="secondary" asChild>
      <a href={href} download>
        {content}
      </a>
    </Button>
  );
}

function CreateWoButton() {
  return (
    <Button asChild>
      <Link href="/work-orders/new">
        <Plus aria-hidden />
        Buat WO korektif
      </Link>
    </Button>
  );
}

/**
 * HAL-13 Daftar work order (design.md §9, TPL-01; US-WO-05 AC1-AC2, US-WO-06 AC4): nomor,
 * judul, device, jenis, teknisi (atau "Belum ada teknisi" miring), tenggat, status ditambah
 * Terlambat. Cari nomor, judul, atau device; filter status, jenis, teknisi, tenggat (terlambat atau
 * 7 hari ke depan), dan periode tenggat dari-sampai (PR 15); "Ekspor Excel" untuk semua peran. WO
 * terbuka dulu dengan tenggat terdekat (keputusan PR 10, P6). Semua peran; Admin: "Buat WO
 * korektif" dan "Jalankan jadwal otomatis" beserta keterangan eksekusi terakhirnya (keputusan
 * PR 11, P2 = A; tech.md §8, risiko TR1).
 */
export default async function WorkOrdersPage({ searchParams }: PageProps<"/work-orders">) {
  const user = await requireUser();
  const canCreate = user.role === "admin";
  const raw = await searchParams;
  const db = getDb();
  const today = todayWIB();
  const [technicians, lastRun] = await Promise.all([
    getWoFilterTechnicians(db),
    canCreate ? getLastCronRun(db) : Promise.resolve(null),
  ]);
  const {
    invalidPeriod,
    page: pageParam,
    ...filters
  } = woListFiltersOf(
    raw,
    technicians.map((tech) => tech.id),
  );
  const result = await listWorkOrders(db, { ...filters, page: pageParam, today });
  const query = {
    q: filters.q || undefined,
    status: filters.status,
    type: filters.type,
    technician: filters.technician,
    due: filters.due,
    from: filters.from,
    to: filters.to,
  };
  const href = (page: number) => listHref("/work-orders", { ...query, page });
  const exportHref = invalidPeriod ? null : listHref("/api/work-orders/export", query);
  const filtered = Object.values(query).some(Boolean);

  return (
    <PageBody>
      <div className="flex flex-col gap-3">
        <Breadcrumb items={[{ label: "Maintenance" }, { label: "Work order" }]} />
        <PageHeader
          title="Work order"
          actions={
            <>
              <ExportButton href={exportHref} />
              {canCreate ? (
                <>
                  <CronRunButton />
                  <CreateWoButton />
                </>
              ) : null}
            </>
          }
        >
          {canCreate && lastRun?.ok !== false ? (
            <p className="text-small text-ink-muted" data-testid="last-cron-run">
              {lastCronRunText(lastRun)}
            </p>
          ) : null}
        </PageHeader>
        {canCreate && lastRun?.ok === false ? (
          <Notice variant="warning">{lastCronRunText(lastRun)}</Notice>
        ) : null}
      </div>
      <div className="flex flex-col gap-4">
        <FilterBar
          searchLabel="Cari nomor WO, judul, atau device"
          filters={[
            {
              key: "status",
              label: "Status",
              options: WO_STATUSES.map((value) => ({ value, label: WO_STATUS_LABEL[value] })),
            },
            {
              key: "type",
              label: "Jenis",
              options: WO_TYPES.map((value) => ({ value, label: WO_TYPE_LABEL[value] })),
            },
            {
              key: "technician",
              label: "Teknisi",
              options: [
                { value: NO_TECHNICIAN_FILTER, label: NO_TECHNICIAN_TEXT },
                ...technicians.map((tech) => ({ value: tech.id, label: tech.name })),
              ],
            },
            {
              key: "due",
              label: "Tenggat",
              options: (Object.keys(WO_DUE_FILTER_LABEL) as WoDueFilter[]).map((value) => ({
                value,
                label: WO_DUE_FILTER_LABEL[value],
              })),
            },
          ]}
          dateRange={{ label: PERIOD_FILTER_LABEL, fromKey: "from", toKey: "to" }}
        />
        {result.total === 0 ? (
          <EmptyState
            icon={ClipboardList}
            message={filtered ? WO_LIST_NO_MATCH : WO_LIST_EMPTY}
            action={canCreate && !filtered ? <CreateWoButton /> : null}
          />
        ) : (
          <>
            <DataTable
              label="Daftar work order"
              columns={[
                { key: "number", header: "Nomor" },
                { key: "title", header: "Judul" },
                { key: "device", header: "Device" },
                { key: "type", header: "Jenis" },
                { key: "technician", header: "Teknisi" },
                { key: "due", header: "Tenggat" },
                { key: "status", header: "Status" },
              ]}
              rows={result.rows.map((row) => ({
                key: row.id,
                href: `/work-orders/${row.id}`,
                cells: [
                  <CellLink key="number" href={`/work-orders/${row.id}`}>
                    <span className="font-mono text-code">{row.number}</span>
                  </CellLink>,
                  row.title,
                  <span key="device" className="sr-id">
                    {row.deviceName}
                  </span>,
                  WO_TYPE_LABEL[row.type],
                  row.technicianName ?? (
                    <em key="technician" className="text-ink-muted">
                      {NO_TECHNICIAN_TEXT}
                    </em>
                  ),
                  formatDate(row.due),
                  <WoStatusWithOverdue
                    key="status"
                    status={row.status}
                    due={row.due}
                    today={today}
                  />,
                ],
              }))}
            />
            <TablePagination
              summary={pageSummary(result.page, result.total, "work order")}
              prevHref={result.page > 1 ? href(result.page - 1) : undefined}
              nextHref={result.page * PAGE_SIZE < result.total ? href(result.page + 1) : undefined}
            />
          </>
        )}
      </div>
    </PageBody>
  );
}
