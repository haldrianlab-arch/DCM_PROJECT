import { Cable } from "lucide-react";
import Link from "next/link";

import { CableRowMenu } from "@/components/sirama/cable-actions";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { cableEndText } from "@/domain/cable-messages";
import { PORT_KIND_LABEL } from "@/lib/labels";
import type { DevicePortView } from "@/server/queries/devices";

const linkClass =
  "sr-id rounded-control text-air outline-none hover:underline focus-visible:shadow-ring-focus";

/**
 * Tabel port HAL-10 tab Port & cable (design.md §9): nama, jenis, konektor, tersambung ke
 * (device · port, tautan), dan label cable. Port uplink dan port manual diberi keterangan
 * kecil. Admin: port kosong → "Sambungkan" (HAL-12 dengan Ujung A terisi), hanya bila device
 * Aktif atau Maintenance (US-CAB-01 AC7); port tersambung → menu "Ubah cable" dan "Lepas
 * cable" (MOD-06).
 */
export function DevicePortTable({
  device,
  ports,
  canManage,
}: {
  device: { id: string; name: string; canConnect: boolean };
  ports: DevicePortView[];
  canManage: boolean;
}) {
  if (ports.length === 0) {
    return <p className="text-body text-ink-muted">Device ini tidak punya port.</p>;
  }
  const back = `from=${device.id}`;
  return (
    <DataTable
      label="Port"
      withMenu={canManage}
      columns={[
        { key: "name", header: "Nama" },
        { key: "kind", header: "Jenis" },
        { key: "connector", header: "Konektor" },
        { key: "peer", header: "Tersambung ke" },
        { key: "cable", header: "Cable" },
      ]}
      rows={ports.map((port) => {
        const connection = port.connection;
        return {
          key: port.id,
          cells: [
            <span key="name" className="flex items-center gap-2">
              <span className="sr-id text-body-strong">{port.name}</span>
              {port.isUplink ? <span className="text-small text-ink-muted">uplink</span> : null}
              {port.isManual ? <span className="text-small text-ink-muted">manual</span> : null}
            </span>,
            PORT_KIND_LABEL[port.kind],
            port.connector ?? "—",
            connection ? (
              <Link key="peer" href={`/devices/${connection.peer.deviceId}`} className={linkClass}>
                {cableEndText(connection.peer.deviceName, connection.peer.portName)}
              </Link>
            ) : (
              "—"
            ),
            connection ? (
              <span key="cable" className="sr-id">
                {connection.cableLabel}
              </span>
            ) : (
              "—"
            ),
          ],
          menu: !canManage ? null : connection ? (
            <CableRowMenu
              cable={{
                id: connection.cableId,
                label: connection.cableLabel,
                endA: cableEndText(device.name, port.name),
                endB: cableEndText(connection.peer.deviceName, connection.peer.portName),
              }}
              editHref={`/cables/${connection.cableId}/edit?${back}`}
              editLabel="Ubah cable"
            />
          ) : device.canConnect ? (
            <Button variant="secondary" asChild>
              <Link href={`/cables/new?portA=${port.id}`} aria-label={`Sambungkan ${port.name}`}>
                <Cable aria-hidden />
                Sambungkan
              </Link>
            </Button>
          ) : null,
        };
      })}
    />
  );
}
