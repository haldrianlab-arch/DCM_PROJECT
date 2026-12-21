import { Plus } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { CellLink, DataTable } from "@/components/ui/data-table";
import { formatDate, formatInterval } from "@/lib/format";
import type { DevicePlanRow } from "@/server/queries/plans";

/**
 * Tab Maintenance HAL-10, bagian PR 9 (design.md §9; keputusan PR 9 P5): maintenance plan
 * aktif device ini (judul sebagai tautan ke HAL-18, interval, tenggat berikutnya, teknisi
 * bawaan). Admin: "Tambah maintenance plan" (HAL-17 dengan device terisi), hanya bila device
 * Aktif atau Maintenance (BR-16). WO terbuka dan riwayat WO ditambah PR 10.
 */
export function DevicePlans({
  deviceId,
  plans,
  canAdd,
}: {
  deviceId: string;
  plans: DevicePlanRow[];
  /** Admin dan device Aktif/Maintenance. */
  canAdd: boolean;
}) {
  return (
    <div className="flex flex-col gap-4">
      {canAdd ? (
        <div>
          <Button variant="secondary" asChild>
            <Link href={`/maintenance-plans/new?device=${deviceId}`}>
              <Plus aria-hidden />
              Tambah maintenance plan
            </Link>
          </Button>
        </div>
      ) : null}
      {plans.length === 0 ? (
        <p className="text-body text-ink-muted">
          Belum ada maintenance plan aktif untuk device ini.
        </p>
      ) : (
        <DataTable
          label="Maintenance plan aktif"
          columns={[
            { key: "title", header: "Maintenance plan" },
            { key: "interval", header: "Interval" },
            { key: "due", header: "Tenggat berikutnya" },
            { key: "technician", header: "Teknisi bawaan" },
          ]}
          rows={plans.map((plan) => ({
            key: plan.id,
            href: `/maintenance-plans/${plan.id}`,
            cells: [
              <CellLink key="title" href={`/maintenance-plans/${plan.id}`}>
                {plan.title}
              </CellLink>,
              formatInterval(plan.intervalValue, plan.intervalUnit),
              formatDate(plan.nextDue),
              plan.technicianName ?? "—",
            ],
          }))}
        />
      )}
    </div>
  );
}
