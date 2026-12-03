import { DataTable } from "@/components/ui/data-table";
import { PORT_KIND_LABEL } from "@/lib/labels";
import type { DevicePortView } from "@/server/queries/devices";

/**
 * Tabel port HAL-10 tab Port & cable (design.md §9): nama, jenis, konektor, tersambung ke,
 * dan label cable. Port uplink dan port manual diberi keterangan kecil. Kolom sambungan
 * berisi "—" sampai cable dibuat di PR 7.
 */
export function DevicePortTable({ ports }: { ports: DevicePortView[] }) {
  if (ports.length === 0) {
    return <p className="text-body text-ink-muted">Device ini tidak punya port.</p>;
  }
  return (
    <DataTable
      label="Port"
      columns={[
        { key: "name", header: "Nama" },
        { key: "kind", header: "Jenis" },
        { key: "connector", header: "Konektor" },
        { key: "peer", header: "Tersambung ke" },
        { key: "cable", header: "Cable" },
      ]}
      rows={ports.map((port) => ({
        key: port.id,
        cells: [
          <span key="name" className="flex items-center gap-2">
            <span className="sr-id text-body-strong">{port.name}</span>
            {port.isUplink ? <span className="text-small text-ink-muted">uplink</span> : null}
            {port.isManual ? <span className="text-small text-ink-muted">manual</span> : null}
          </span>,
          PORT_KIND_LABEL[port.kind],
          port.connector ?? "—",
          "—",
          "—",
        ],
      }))}
    />
  );
}
