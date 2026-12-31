import { WoStatusWithOverdue } from "@/components/sirama/overdue-badge";
import { WoCard } from "@/components/sirama/wo-card";
import { CellLink, DataTable } from "@/components/ui/data-table";
import { NO_OPEN_WO, NO_WO_HISTORY } from "@/domain/work-order-messages";
import { formatDate } from "@/lib/format";
import { WO_TYPE_LABEL } from "@/lib/labels";
import type { WoCardRow, WoHistoryRow } from "@/server/queries/work-orders";

/**
 * WO terbuka device sebagai kartu (KOM-42), tenggat terdekat dulu. Dipakai tab Maintenance
 * HAL-10 dan blok tugas aktif di HP (design.md HAL-10, bagian PR 10).
 */
export function DeviceOpenWorkOrders({
  workOrders,
  today,
  emptyText = NO_OPEN_WO,
}: {
  workOrders: WoCardRow[];
  today: string;
  emptyText?: string;
}) {
  if (workOrders.length === 0) return <p className="text-body text-ink-muted">{emptyText}</p>;
  return (
    <ul className="grid gap-3 md:grid-cols-2" aria-label="Work order terbuka">
      {workOrders.map((wo) => (
        <li key={wo.id}>
          <WoCard wo={wo} today={today} />
        </li>
      ))}
    </ul>
  );
}

/**
 * Riwayat WO device (design.md HAL-10): nomor, judul, jenis, teknisi, tenggat, status; WO yang
 * sudah Selesai atau Dibatalkan, tenggat terbaru dulu. Baris membuka HAL-15.
 */
export function DeviceWorkOrderHistory({
  history,
  today,
}: {
  history: WoHistoryRow[];
  today: string;
}) {
  if (history.length === 0) return <p className="text-body text-ink-muted">{NO_WO_HISTORY}</p>;
  return (
    <DataTable
      label="Riwayat work order"
      columns={[
        { key: "number", header: "Nomor" },
        { key: "title", header: "Judul" },
        { key: "type", header: "Jenis" },
        { key: "technician", header: "Teknisi" },
        { key: "due", header: "Tenggat" },
        { key: "status", header: "Status" },
      ]}
      rows={history.map((wo) => ({
        key: wo.id,
        href: `/work-orders/${wo.id}`,
        cells: [
          <CellLink key="number" href={`/work-orders/${wo.id}`}>
            <span className="font-mono text-code">{wo.number}</span>
          </CellLink>,
          wo.title,
          WO_TYPE_LABEL[wo.type],
          wo.technicianName ?? "—",
          formatDate(wo.due),
          <WoStatusWithOverdue key="status" status={wo.status} due={wo.due} today={today} />,
        ],
      }))}
    />
  );
}
