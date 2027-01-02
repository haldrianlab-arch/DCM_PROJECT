import { Plus, Server } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { DeviceRowMenu } from "@/components/sirama/device-actions";
import { DeviceStatusBadge } from "@/components/sirama/device-status-badge";
import {
  LABEL_FIELD,
  LABEL_FORM_ID,
  LabelPrintButton,
  SelectAllLabels,
} from "@/components/sirama/label-print-controls";
import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { WarrantyBadge } from "@/components/sirama/warranty-badge";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { CellLink, DataTable, TablePagination } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterBar } from "@/components/ui/filter-bar";
import { todayWIB } from "@/domain/dates";
import { EFFECTIVE_DEVICE_STATUSES, type EffectiveDeviceStatus } from "@/domain/enums";
import { formatDate } from "@/lib/format";
import { DEVICE_STATUS_LABEL } from "@/lib/labels";
import { listHref, listParams, pageSummary, paramOf, PAGE_SIZE } from "@/lib/list-params";
import { requireUser } from "@/server/authz";
import { getDb } from "@/server/db/client";
import {
  DEVICE_WARRANTY_FILTERS,
  getDeviceFilterOptions,
  listDevices,
  NO_RACK,
  type DeviceWarrantyFilter,
} from "@/server/queries/devices";

export const metadata: Metadata = { title: "Device" };

/** Pilihan filter Garansi; "Habis atau segera habis" ditambah di PR 13 (P1) untuk dashboard. */
const WARRANTY_FILTERS: Record<DeviceWarrantyFilter, string> = {
  soon: "Segera habis",
  expired: "Habis",
  attention: "Habis atau segera habis",
};

function AddDeviceButton() {
  return (
    <Button asChild>
      <Link href="/devices/new">
        <Plus aria-hidden />
        Tambah device
      </Link>
    </Button>
  );
}

/** Nilai parameter URL bila termasuk pilihan yang sah; selain itu diabaikan. */
function oneOf<T extends string>(value: string | undefined, allowed: readonly T[]): T | undefined {
  return allowed.find((item) => item === value);
}

/**
 * HAL-08 Daftar device (design.md §9, TPL-01; US-DEV-01, US-DEV-04 AC2): nama, asset tag,
 * device function, model, lokasi singkat, status, dan akhir garansi dengan penandanya.
 * Cari pada nama, asset tag, dan serial; filter status (termasuk Maintenance), device
 * function, room, rack ("Tanpa rack"), dan garansi. Admin: "Tambah device" (HAL-09), menu
 * baris Ubah, Pindah ke stok, Pensiunkan, Hapus (tinjauan preview PR 9), dan kotak centang
 * baris lalu "Cetak label" ke HAL-28 (US-QR-03, PR 16; pilihan berlaku di halaman yang tampil).
 */
export default async function DevicesPage({ searchParams }: PageProps<"/devices">) {
  const user = await requireUser();
  const canManage = user.role === "admin";
  const raw = await searchParams;
  const params = listParams(raw);
  const db = getDb();
  const options = await getDeviceFilterOptions(db);
  const filters = {
    status: oneOf(paramOf(raw, "status"), EFFECTIVE_DEVICE_STATUSES),
    functionId: oneOf(
      paramOf(raw, "function"),
      options.functions.map((f) => f.id),
    ),
    roomId: oneOf(
      paramOf(raw, "room"),
      options.rooms.map((r) => r.id),
    ),
    rack: oneOf(paramOf(raw, "rack"), [NO_RACK, ...options.racks.map((r) => r.id)]),
    warranty: oneOf(paramOf(raw, "warranty"), DEVICE_WARRANTY_FILTERS),
  };
  const today = todayWIB();
  const result = await listDevices(db, { ...params, ...filters }, today);
  const href = (page: number) =>
    listHref("/devices", {
      q: params.q,
      status: filters.status,
      function: filters.functionId,
      room: filters.roomId,
      rack: filters.rack,
      warranty: filters.warranty,
      page,
    });
  const filtered = !!params.q || Object.values(filters).some(Boolean);

  return (
    <PageBody>
      <div className="flex flex-col gap-3">
        <Breadcrumb items={[{ label: "Inventaris" }, { label: "Device" }]} />
        <PageHeader title="Device" actions={canManage ? <AddDeviceButton /> : null} />
      </div>
      <div className="flex flex-col gap-4">
        <FilterBar
          searchLabel="Cari nama, asset tag, atau serial"
          filters={[
            {
              key: "status",
              label: "Status",
              options: EFFECTIVE_DEVICE_STATUSES.map((status: EffectiveDeviceStatus) => ({
                value: status,
                label: DEVICE_STATUS_LABEL[status],
              })),
            },
            {
              key: "function",
              label: "Device function",
              options: options.functions.map((f) => ({ value: f.id, label: f.name })),
            },
            {
              key: "room",
              label: "Room",
              options: options.rooms.map((r) => ({ value: r.id, label: r.name })),
            },
            {
              key: "rack",
              label: "Rack",
              options: [
                { value: NO_RACK, label: "Tanpa rack" },
                ...options.racks.map((r) => ({ value: r.id, label: r.name })),
              ],
            },
            {
              key: "warranty",
              label: "Garansi",
              options: Object.entries(WARRANTY_FILTERS).map(([value, label]) => ({
                value,
                label,
              })),
            },
          ]}
        />
        {result.total === 0 ? (
          <EmptyState
            icon={Server}
            message={filtered ? "Tidak ada device yang cocok." : "Belum ada device tercatat."}
            action={canManage && !filtered ? <AddDeviceButton /> : null}
          />
        ) : (
          <>
            {canManage ? (
              <div className="flex justify-end">
                <LabelPrintButton />
              </div>
            ) : null}
            <DataTable
              label="Daftar device"
              withMenu={canManage}
              selection={
                canManage
                  ? { formId: LABEL_FORM_ID, name: LABEL_FIELD, header: <SelectAllLabels /> }
                  : undefined
              }
              columns={[
                { key: "name", header: "Nama" },
                { key: "tag", header: "Asset tag" },
                { key: "function", header: "Device function" },
                { key: "model", header: "Model" },
                { key: "location", header: "Lokasi" },
                { key: "status", header: "Status" },
                { key: "warranty", header: "Akhir garansi" },
              ]}
              rows={result.rows.map((row) => ({
                key: row.id,
                href: `/devices/${row.id}`,
                selectLabel: `Pilih ${row.name} untuk cetak label`,
                cells: [
                  <CellLink key="name" href={`/devices/${row.id}`}>
                    <span className="sr-id">{row.name}</span>
                  </CellLink>,
                  <span key="tag" className="sr-id">
                    {row.assetTag}
                  </span>,
                  row.functionName,
                  row.modelLabel,
                  <span key="location" className="sr-id">
                    {row.location}
                  </span>,
                  <DeviceStatusBadge key="status" status={row.status} />,
                  row.warrantyEnd ? (
                    <span key="warranty" className="flex flex-col items-start gap-1">
                      {formatDate(row.warrantyEnd)}
                      <WarrantyBadge state={row.warranty} />
                    </span>
                  ) : (
                    ""
                  ),
                ],
                menu: canManage ? (
                  <DeviceRowMenu
                    device={{
                      id: row.id,
                      name: row.name,
                      storedStatus: row.status === "maintenance" ? "active" : row.status,
                      maintenance: row.status === "maintenance",
                    }}
                  />
                ) : null,
              }))}
            />
            <TablePagination
              summary={pageSummary(result.page, result.total, "device")}
              prevHref={result.page > 1 ? href(result.page - 1) : undefined}
              nextHref={result.page * PAGE_SIZE < result.total ? href(result.page + 1) : undefined}
            />
          </>
        )}
      </div>
    </PageBody>
  );
}
