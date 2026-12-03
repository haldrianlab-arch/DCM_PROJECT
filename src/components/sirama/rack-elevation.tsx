"use client";

import Link from "next/link";
import * as React from "react";

import { DeviceStatusBadge } from "@/components/sirama/device-status-badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { EffectiveDeviceStatus, RackFace } from "@/domain/enums";
import { elevationLayout, type ElevationBlock } from "@/domain/rack-elevation";
import { FUNCTION_COLOR_CLASS, functionColorKey } from "@/lib/function-colors";
import { RACK_FACE_LABEL } from "@/lib/labels";
import { cn } from "@/lib/utils";

export type ElevationDeviceView = {
  id: string;
  name: string;
  assetTag: string;
  status: EffectiveDeviceStatus;
  modelName: string;
  functionName: string;
  positionU: number | null;
  heightU: number;
  fullDepth: boolean;
  face: RackFace | null;
};

/**
 * KOM-32 Elevation rack (design.md §8.4, US-RAK-02): kolom Depan (kiri) dan Belakang (kanan)
 * dari U tertinggi ke U1, slot 22 px per U, blok device berwarna device function, device
 * full-depth di kedua sisi (sisi lain berarsir), dan daftar "Terpasang 0U".
 *
 * - Sorot atau ketuk sekali sebuah blok: keterangan (nama, model, asset tag, status).
 *   Klik (atau ketukan kedua di HP) membuka detail device (HAL-10, dibuat di PR 6).
 * - Slot kosong untuk Admin: "+ Pasang di sini" membuka form device dengan rack, sisi, dan
 *   posisi terisi (HAL-09, PR 6). Untuk Teknisi dan Viewer slot kosong tidak bereaksi.
 */
export function RackElevation({
  rackId,
  heightU,
  devices,
  canPlace,
}: {
  rackId: string;
  heightU: number;
  devices: ElevationDeviceView[];
  /** Admin: slot kosong dapat diklik. */
  canPlace: boolean;
}) {
  const layout = elevationLayout(heightU, devices);
  const byId = new Map(devices.map((device) => [device.id, device]));
  const [openId, setOpenId] = React.useState<string | null>(null);
  // Ketukan sentuh terakhir dan blok yang sudah diketuk sekali (keterangannya tampil).
  const touched = React.useRef(false);
  const armed = React.useRef<string | null>(null);
  const rows = { gridTemplateRows: `repeat(${heightU}, var(--spacing-rack-unit))` };

  const column = (face: RackFace) => {
    const data = face === "front" ? layout.front : layout.rear;
    return (
      <section
        aria-label={`Sisi ${RACK_FACE_LABEL[face].toLowerCase()}`}
        className="min-w-40 flex-1"
      >
        <h3 className="mb-2 text-center text-label-xs text-ink-muted">{RACK_FACE_LABEL[face]}</h3>
        <div
          className="grid rounded-control border-x-4 border-y-2 border-line-strong bg-canvas"
          style={rows}
          data-testid={`elevation-${face}`}
        >
          {data.emptyUnits.map((u) => (
            <EmptySlot
              key={`empty-${u}`}
              row={heightU - u + 1}
              unit={u}
              face={face}
              href={canPlace ? `/devices/new?rack=${rackId}&face=${face}&u=${u}` : null}
            />
          ))}
          {data.blocks.map((block) => {
            const device = byId.get(block.deviceId);
            if (!device) return null;
            return (
              <DeviceBlock
                key={`${block.deviceId}-${face}`}
                block={block}
                device={device}
                rackHeight={heightU}
                open={openId === `${device.id}-${face}`}
                onOpenChange={(open) => setOpenId(open ? `${device.id}-${face}` : null)}
                onTouchStart={() => {
                  touched.current = true;
                }}
                onClick={(event) => {
                  // HP: ketukan pertama hanya menampilkan keterangan, ketukan kedua membuka detail.
                  const key = `${device.id}-${face}`;
                  const touch = touched.current;
                  touched.current = false;
                  if (touch && armed.current !== key) {
                    event.preventDefault();
                    armed.current = key;
                    setOpenId(key);
                  }
                }}
              />
            );
          })}
        </div>
      </section>
    );
  };

  const zeroU = layout.zeroU.flatMap((id) => byId.get(id) ?? []);

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex flex-col gap-4">
        <div className="overflow-x-auto" data-testid="rack-elevation">
          <div className="flex min-w-max gap-3 md:min-w-0">
            <div className="pt-6" aria-hidden>
              <div className="grid" style={rows}>
                {layout.units.map((u) => (
                  <span
                    key={u}
                    className="flex items-center justify-end pr-1 sr-id text-label-xs text-ink-muted"
                  >
                    U{u}
                  </span>
                ))}
              </div>
            </div>
            {column("front")}
            {column("rear")}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2" data-testid="zero-u">
          <span className="text-body-strong text-ink">Terpasang 0U</span>
          {zeroU.length === 0 ? (
            <span className="text-small text-ink-muted">Tidak ada</span>
          ) : (
            zeroU.map((device) => (
              <Link
                key={device.id}
                href={`/devices/${device.id}`}
                className="flex items-center gap-1.5 rounded-control border border-line bg-surface px-2 py-1 outline-none hover:border-line-strong focus-visible:shadow-ring-focus"
              >
                <span className="sr-id text-small text-ink">{device.name}</span>
                <DeviceStatusBadge status={device.status} />
              </Link>
            ))
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}

function EmptySlot({
  row,
  unit,
  face,
  href,
}: {
  row: number;
  unit: number;
  face: RackFace;
  href: string | null;
}) {
  const style = { gridRow: `${row} / span 1`, gridColumn: 1 };
  if (!href) {
    return <div style={style} className="border-b border-line/60 last:border-b-0" />;
  }
  return (
    <Link
      href={href}
      style={style}
      aria-label={`Pasang device di U${unit} sisi ${RACK_FACE_LABEL[face].toLowerCase()}`}
      className="group flex items-center justify-center border-b border-line/60 text-label-xs text-air outline-none hover:bg-air-soft focus-visible:bg-air-soft focus-visible:shadow-ring-focus"
    >
      <span className="opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">
        + Pasang di sini
      </span>
    </Link>
  );
}

function DeviceBlock({
  block,
  device,
  rackHeight,
  open,
  onOpenChange,
  onTouchStart,
  onClick,
}: {
  block: ElevationBlock;
  device: ElevationDeviceView;
  rackHeight: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onTouchStart: () => void;
  onClick: (event: React.MouseEvent) => void;
}) {
  const span = block.top - block.bottom + 1;
  const style = { gridRow: `${rackHeight - block.top + 1} / span ${span}`, gridColumn: 1 };
  const color = FUNCTION_COLOR_CLASS[functionColorKey(device.functionName)];

  return (
    <Tooltip open={open} onOpenChange={onOpenChange}>
      <TooltipTrigger asChild>
        <Link
          href={`/devices/${device.id}`}
          style={style}
          onTouchStart={onTouchStart}
          onClick={onClick}
          data-device={device.name}
          data-ghost={block.ghost || undefined}
          className={cn(
            "relative z-10 m-px flex min-w-0 items-center justify-between gap-1 overflow-hidden rounded-rack border-l-(length:--spacing-function-edge) px-1.5 outline-none focus-visible:shadow-ring-focus",
            color,
            block.ghost ? "bg-hatch" : null,
          )}
        >
          <span
            className={cn(
              "truncate sr-id text-ink",
              block.ghost ? "text-label-xs text-ink-muted" : "text-small",
            )}
          >
            {device.name}
          </span>
          {block.ghost ? null : (
            <DeviceStatusBadge status={device.status} compact={span < 2} className="shrink-0" />
          )}
        </Link>
      </TooltipTrigger>
      <TooltipContent side="top">
        <p className="sr-id text-body-strong text-ink">{device.name}</p>
        <p className="text-small text-ink-muted">{device.modelName}</p>
        <p className="mt-1 flex items-center gap-2">
          <span className="font-mono text-code text-ink">{device.assetTag}</span>
          <DeviceStatusBadge status={device.status} />
        </p>
        <p className="mt-1 text-small text-ink-muted">Klik untuk detail</p>
      </TooltipContent>
    </Tooltip>
  );
}
