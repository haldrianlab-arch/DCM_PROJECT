import { Cable, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { CableRowMenu } from "@/components/sirama/cable-actions";
import { CableColorLabel } from "@/components/sirama/cable-color";
import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { DataTable, TablePagination } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterBar } from "@/components/ui/filter-bar";
import { cableEndText } from "@/domain/cable-messages";
import { CABLE_TYPES } from "@/domain/enums";
import { formatNumber } from "@/lib/format";
import { CABLE_TYPE_LABEL } from "@/lib/labels";
import { listHref, listParams, pageSummary, paramOf, PAGE_SIZE } from "@/lib/list-params";
import { requireUser } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { getCableFilterDevices, listCables, type CableEndView } from "@/server/queries/cables";

export const metadata: Metadata = { title: "Cable" };

function AddCableButton() {
  return (
    <Button asChild>
      <Link href="/cables/new">
        <Plus aria-hidden />
        Tambah cable
      </Link>
    </Button>
  );
}

const linkClass =
  "sr-id rounded-control text-ink outline-none hover:underline focus-visible:shadow-ring-focus";

/** Ujung cable: nama device (tautan ke HAL-10) · port. */
function EndCell({ end }: { end: CableEndView }) {
  return (
    <Link href={`/devices/${end.deviceId}`} className={linkClass}>
      {cableEndText(end.deviceName, end.portName)}
    </Link>
  );
}

/**
 * HAL-11 Daftar cable (design.md §9, TPL-01; US-CAB-01, US-CAB-02): label, tipe, warna
 * (lingkaran dan nama), Ujung A, Ujung B, panjang. Cari label atau nama device; filter tipe dan
 * device. Tidak ada halaman detail cable, jadi baris tidak dapat diklik; nama device menuju
 * HAL-10. Admin: "Tambah cable" dan menu baris Ubah serta Lepas cable (MOD-06).
 */
export default async function CablesPage({ searchParams }: PageProps<"/cables">) {
  const user = await requireUser();
  const canManage = user.role === "admin";
  const raw = await searchParams;
  const params = listParams(raw);
  const db = getDb();
  const deviceOptions = await getCableFilterDevices(db);
  const filters = {
    type: CABLE_TYPES.find((type) => type === paramOf(raw, "type")),
    deviceId: deviceOptions.find((d) => d.id === paramOf(raw, "device"))?.id,
  };
  const result = await listCables(db, { ...params, ...filters });
  const href = (page: number) =>
    listHref("/cables", { q: params.q, type: filters.type, device: filters.deviceId, page });
  const filtered = !!params.q || !!filters.type || !!filters.deviceId;

  return (
    <PageBody>
      <div className="flex flex-col gap-3">
        <Breadcrumb items={[{ label: "Inventaris" }, { label: "Cable" }]} />
        <PageHeader title="Cable" actions={canManage ? <AddCableButton /> : null} />
      </div>
      <div className="flex flex-col gap-4">
        <FilterBar
          searchLabel="Cari label atau device"
          filters={[
            {
              key: "type",
              label: "Tipe",
              options: CABLE_TYPES.map((type) => ({ value: type, label: CABLE_TYPE_LABEL[type] })),
            },
            {
              key: "device",
              label: "Device",
              options: deviceOptions.map((d) => ({ value: d.id, label: d.name })),
            },
          ]}
        />
        {result.total === 0 ? (
          <EmptyState
            icon={Cable}
            message={filtered ? "Tidak ada cable yang cocok." : "Belum ada cable."}
            action={canManage && !filtered ? <AddCableButton /> : null}
          />
        ) : (
          <>
            <DataTable
              label="Daftar cable"
              withMenu={canManage}
              columns={[
                { key: "label", header: "Label" },
                { key: "type", header: "Tipe" },
                { key: "color", header: "Warna" },
                { key: "a", header: "Ujung A" },
                { key: "b", header: "Ujung B" },
                { key: "length", header: "Panjang", numeric: true },
              ]}
              rows={result.rows.map((row) => ({
                key: row.id,
                cells: [
                  <span key="label" className="sr-id text-body-strong">
                    {row.label}
                  </span>,
                  CABLE_TYPE_LABEL[row.type],
                  <CableColorLabel key="color" color={row.color} />,
                  <EndCell key="a" end={row.a} />,
                  <EndCell key="b" end={row.b} />,
                  row.lengthM === null ? "—" : `${formatNumber(row.lengthM)} m`,
                ],
                menu: canManage ? (
                  <CableRowMenu
                    cable={{
                      id: row.id,
                      label: row.label,
                      endA: cableEndText(row.a.deviceName, row.a.portName),
                      endB: cableEndText(row.b.deviceName, row.b.portName),
                    }}
                    editHref={`/cables/${row.id}/edit`}
                  />
                ) : null,
              }))}
            />
            <TablePagination
              summary={pageSummary(result.page, result.total, "cable")}
              prevHref={result.page > 1 ? href(result.page - 1) : undefined}
              nextHref={result.page * PAGE_SIZE < result.total ? href(result.page + 1) : undefined}
            />
          </>
        )}
      </div>
    </PageBody>
  );
}
