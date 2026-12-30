import { ArrowLeftRight, CircleCheck, TriangleAlert } from "lucide-react";
import Link from "next/link";

import {
  IMPACT_GROUP_LABEL,
  IMPACT_OUTCOME_LABEL,
  impactCaption,
  impactPanelTitle,
  impactViaText,
  NO_CONNECTIONS_MESSAGE,
  portListText,
} from "@/domain/cable-messages";
import type { ImpactPanelData, PanelGroup, PanelRow } from "@/domain/chain-impact";
import { cn } from "@/lib/utils";

/** Jorok satu tingkat per kedalaman (device tidak langsung di bawah penyuplainya). */
const INDENT = ["", "pl-6", "pl-12", "pl-18", "pl-24"];

const linkClass =
  "sr-id rounded-control text-body-strong text-ink outline-none hover:underline focus-visible:shadow-ring-focus";

function Outcome({ row, group }: { row: PanelRow; group: PanelGroup["group"] }) {
  if (!row.outcome) return null;
  const down = row.outcome === "down";
  const Icon = down ? TriangleAlert : CircleCheck;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-small",
        down ? "text-status-amber-text" : "text-ink-muted",
      )}
      data-outcome={row.outcome}
    >
      <Icon className="size-icon-inline shrink-0" aria-hidden />
      {IMPACT_OUTCOME_LABEL[group][row.outcome]}
    </span>
  );
}

function Row({
  row,
  group,
  rootName,
}: {
  row: PanelRow;
  group: PanelGroup["group"];
  rootName: string;
}) {
  return (
    <li
      className={cn(
        "flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-1.5",
        INDENT[Math.min(row.depth - 1, INDENT.length - 1)],
      )}
      data-testid="impact-row"
      data-device={row.deviceName}
    >
      <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-body">
        <Link href={`/devices/${row.deviceId}`} className={linkClass}>
          {row.deviceName}
        </Link>
        {row.via ? (
          <span className="text-small text-ink-muted">{impactViaText(row.via.name)}</span>
        ) : (
          <>
            <span className="sr-id text-ink-muted">
              {portListText(row.links.map((link) => link.peerPort))}
            </span>
            <ArrowLeftRight
              className="size-icon-inline shrink-0 text-ink-muted"
              aria-label="tersambung ke"
            />
            <span className="sr-id text-ink">
              {rootName} {portListText(row.links.map((link) => link.rootPort))}
            </span>
          </>
        )}
      </span>
      <Outcome row={row} group={group} />
    </li>
  );
}

/**
 * KOM-36 Panel dampak (design.md §8.4; US-IMP-01 s.d. US-IMP-05): device yang terhubung
 * langsung beserta pasangan port, ditambah device di hilir rantai daya dan data dengan
 * keterangan "lewat [device]" dan label jalur cadangan. Label menggambarkan akibat bila device
 * dimatikan, bukan kondisi saat ini, sehingga memakai amber, bukan merah. Hanya informasi.
 * Dipakai HAL-10; nanti HAL-14, HAL-15, dan HAL-17.
 */
export function ImpactPanel({ deviceName, panel }: { deviceName: string; panel: ImpactPanelData }) {
  if (panel.total === 0) {
    return (
      <p
        className="rounded-card border border-line bg-muted px-4 py-3 text-body text-ink"
        data-testid="impact-panel"
      >
        {NO_CONNECTIONS_MESSAGE}
      </p>
    );
  }
  return (
    <section
      aria-label={impactPanelTitle(panel.total, deviceName, panel.direct)}
      className="flex flex-col gap-4 rounded-card border border-status-amber-line bg-status-amber-soft px-4 py-3"
      data-testid="impact-panel"
    >
      <h3 className="flex items-center gap-2 text-body-strong text-ink">
        <TriangleAlert className="size-icon-inline shrink-0 text-status-amber" aria-hidden />
        <span className="sr-id">{impactPanelTitle(panel.total, deviceName, panel.direct)}</span>
      </h3>
      {panel.groups.map((group) => (
        <div
          key={group.group}
          className="flex flex-col gap-1"
          data-testid={`impact-${group.group}`}
        >
          <p className="text-small font-medium text-ink">
            {IMPACT_GROUP_LABEL[group.group]} ({group.deviceCount.toLocaleString("id-ID")})
          </p>
          {group.rows.some((row) => row.outcome) ? (
            <p className="sr-id text-small text-ink-muted">
              {impactCaption(deviceName, group.group, group.outcomes)}
            </p>
          ) : null}
          <ul className="flex flex-col divide-y divide-status-amber-line">
            {group.rows.map((row) => (
              <Row
                key={`${row.deviceId}-${row.via?.id ?? "root"}`}
                row={row}
                group={group.group}
                rootName={deviceName}
              />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
