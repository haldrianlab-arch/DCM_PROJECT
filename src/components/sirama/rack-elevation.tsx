"use client";

import Link from "next/link";
import * as React from "react";

import { DeviceStatusBadge } from "@/components/sirama/device-status-badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { EffectiveDeviceStatus, RackFace } from "@/domain/enums";
import { elevationLayout, type ElevationBlock } from "@/domain/rack-elevation";
import { occupiedFaces, occupiedRange } from "@/domain/rack-placement";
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
 * Slot yang akan ditempati device di form (HAL-09, mode pratinjau): disorot `air` bila kosong,
 * merah bila bertabrakan atau melebihi tinggi rack. Device full-depth disorot di kedua sisi
 * (sisi panel depan sebagai blok biasa, sisi lain berarsir), sama seperti hasilnya nanti.
 */
export type ElevationPreview = {
  positionU: number;
  heightU: number;
  fullDepth: boolean;
  face: RackFace;
  problem: boolean;
  /** Teks di dalam sorotan, misalnya nama device yang sedang diisi. */
  label: string;
};

/**
 * KOM-32 Elevation rack (design.md §8.4, US-RAK-02): kolom Depan (kiri) dan Belakang (kanan)
 * dari U tertinggi ke U1, blok device berwarna device function, device full-depth di kedua
 * sisi (sisi lain berarsir), dan daftar "Terpasang 0U". Dipakai di tiga tempat:
 *
 * - HAL-07 detail rack (`canPlace`): slot kosong untuk Admin membuka form device dengan rack,
 *   sisi, dan posisi terisi.
 * - HAL-09 form device (`onSelectSlot`, `preview`): klik slot kosong mengisi sisi dan posisi
 *   form; slot sasaran disorot. Blok device hanya menampilkan keterangan, tidak berpindah
 *   halaman, agar isian form tidak hilang.
 * - HAL-10 detail device (`size="compact"`, `highlightId`): slot lebih pendek, nama device
 *   hanya di keterangan, device yang dibahas bergaris tepi `air`.
 *
 * Sorot atau ketuk sekali sebuah blok: keterangan (nama, model, asset tag, status). Klik (atau
 * ketukan kedua di HP) membuka detail device, kecuali di form.
 */
export function RackElevation({
  rackId,
  heightU,
  devices,
  canPlace = false,
  onSelectSlot,
  preview,
  highlightId,
  size = "full",
}: {
  rackId: string;
  heightU: number;
  devices: ElevationDeviceView[];
  /** Admin di detail rack: slot kosong menjadi tautan ke form device. */
  canPlace?: boolean;
  /** Form device: slot kosong dapat diklik untuk mengisi sisi dan posisi. */
  onSelectSlot?: (face: RackFace, unit: number) => void;
  preview?: ElevationPreview | null;
  highlightId?: string;
  size?: "full" | "compact";
}) {
  const layout = elevationLayout(heightU, devices);
  const byId = new Map(devices.map((device) => [device.id, device]));
  const compact = size === "compact";
  const linkDevices = !onSelectSlot;
  const [openId, setOpenId] = React.useState<string | null>(null);
  // Ketukan sentuh terakhir dan blok yang sudah diketuk sekali (keterangannya tampil).
  const touched = React.useRef(false);
  const armed = React.useRef<string | null>(null);
  const unitHeight = compact ? "calc(var(--spacing) * 3)" : "var(--spacing-rack-unit)";
  const rows = { gridTemplateRows: `repeat(${heightU}, ${unitHeight})` };
  const target = preview ? occupiedRange(preview.positionU, Math.max(preview.heightU, 1)) : null;
  const targetFaces = preview ? occupiedFaces(preview.fullDepth, preview.face) : [];

  const slot = (face: RackFace, unit: number) => {
    if (onSelectSlot) return { kind: "select" as const, onSelect: () => onSelectSlot(face, unit) };
    if (canPlace) {
      return { kind: "link" as const, href: `/devices/new?rack=${rackId}&face=${face}&u=${unit}` };
    }
    return { kind: "none" as const };
  };

  const column = (face: RackFace) => {
    const data = face === "front" ? layout.front : layout.rear;
    return (
      <section
        aria-label={`Sisi ${RACK_FACE_LABEL[face].toLowerCase()}`}
        className={cn("flex-1", compact ? "min-w-24" : "min-w-40")}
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
              action={slot(face, u)}
            />
          ))}
          {data.blocks.map((block) => {
            const device = byId.get(block.deviceId);
            if (!device) return null;
            const key = `${device.id}-${face}`;
            return (
              <DeviceBlock
                key={key}
                block={block}
                device={device}
                rackHeight={heightU}
                compact={compact}
                highlighted={device.id === highlightId}
                href={linkDevices ? `/devices/${device.id}` : null}
                open={openId === key}
                onOpenChange={(open) => setOpenId(open ? key : null)}
                onTouchStart={() => {
                  touched.current = true;
                }}
                onClick={(event) => {
                  if (!linkDevices) {
                    setOpenId(openId === key ? null : key);
                    return;
                  }
                  // HP: ketukan pertama hanya menampilkan keterangan, ketukan kedua membuka detail.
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
          {preview && target && targetFaces.includes(face) ? (
            <div
              data-testid={face === preview.face ? "elevation-target" : "elevation-target-other"}
              data-state={preview.problem ? "problem" : "free"}
              data-face={face}
              aria-hidden
              className={cn(
                "pointer-events-none relative z-20 m-px flex min-w-0 items-center overflow-hidden rounded-rack border-2 px-1.5",
                // Bertabrakan: hanya garis merah, agar device penyebabnya tetap terbaca.
                preview.problem ? "border-status-red" : "border-air bg-air-soft",
                face !== preview.face && !preview.problem && "bg-hatch",
              )}
              style={{
                gridColumn: 1,
                gridRow: `${heightU - Math.min(target.top, heightU) + 1} / ${
                  heightU - Math.max(Math.min(target.bottom, heightU), 1) + 2
                }`,
              }}
            >
              {compact || preview.problem ? null : (
                <span
                  className={cn(
                    "truncate sr-id",
                    face === preview.face ? "text-small text-ink" : "text-label-xs text-ink-muted",
                  )}
                >
                  {preview.label}
                </span>
              )}
            </div>
          ) : null}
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
                    {/* Ringkas: nomor U setiap 5 U, ditambah U teratas dan U1. */}
                    {!compact || u === heightU || u === 1 || u % 5 === 0 ? `U${u}` : null}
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
            zeroU.map((device) =>
              linkDevices ? (
                <Link
                  key={device.id}
                  href={`/devices/${device.id}`}
                  className="flex items-center gap-1.5 rounded-control border border-line bg-surface px-2 py-1 outline-none hover:border-line-strong focus-visible:shadow-ring-focus"
                >
                  <span className="sr-id text-small text-ink">{device.name}</span>
                  <DeviceStatusBadge status={device.status} />
                </Link>
              ) : (
                <span
                  key={device.id}
                  className="flex items-center gap-1.5 rounded-control border border-line bg-surface px-2 py-1"
                >
                  <span className="sr-id text-small text-ink">{device.name}</span>
                  <DeviceStatusBadge status={device.status} />
                </span>
              ),
            )
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}

type SlotAction =
  { kind: "none" } | { kind: "link"; href: string } | { kind: "select"; onSelect: () => void };

function EmptySlot({
  row,
  unit,
  face,
  action,
}: {
  row: number;
  unit: number;
  face: RackFace;
  action: SlotAction;
}) {
  const style = { gridRow: `${row} / span 1`, gridColumn: 1 };
  const side = RACK_FACE_LABEL[face].toLowerCase();
  const className =
    "group flex items-center justify-center border-b border-line/60 text-label-xs text-air outline-none hover:bg-air-soft focus-visible:bg-air-soft focus-visible:shadow-ring-focus";
  if (action.kind === "link") {
    return (
      <Link
        href={action.href}
        style={style}
        aria-label={`Pasang device di U${unit} sisi ${side}`}
        className={className}
      >
        <span className="opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">
          + Pasang di sini
        </span>
      </Link>
    );
  }
  if (action.kind === "select") {
    return (
      <button
        type="button"
        style={style}
        onClick={action.onSelect}
        aria-label={`Pilih U${unit} sisi ${side}`}
        className={className}
      >
        <span className="opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">
          Pilih U{unit}
        </span>
      </button>
    );
  }
  return <div style={style} className="border-b border-line/60 last:border-b-0" />;
}

function DeviceBlock({
  block,
  device,
  rackHeight,
  compact,
  highlighted,
  href,
  open,
  onOpenChange,
  onTouchStart,
  onClick,
}: {
  block: ElevationBlock;
  device: ElevationDeviceView;
  rackHeight: number;
  compact: boolean;
  highlighted: boolean;
  /** Kosong di form: blok hanya menampilkan keterangan. */
  href: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onTouchStart: () => void;
  onClick: (event: React.MouseEvent) => void;
}) {
  const span = block.top - block.bottom + 1;
  const style = { gridRow: `${rackHeight - block.top + 1} / span ${span}`, gridColumn: 1 };
  const color = FUNCTION_COLOR_CLASS[functionColorKey(device.functionName)];
  const className = cn(
    "relative z-10 m-px flex min-w-0 items-center justify-between gap-1 overflow-hidden rounded-rack border-l-(length:--spacing-function-edge) px-1.5 text-left outline-none focus-visible:shadow-ring-focus",
    color,
    block.ghost ? "bg-hatch" : null,
    highlighted && "z-20 ring-2 ring-air",
  );
  const content = compact ? (
    <span className="sr-only">{device.name}</span>
  ) : (
    <>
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
    </>
  );
  const shared = {
    style,
    onTouchStart,
    onClick,
    className,
    "data-device": device.name,
    "data-ghost": block.ghost || undefined,
    "data-testid": highlighted && !block.ghost ? "elevation-current" : undefined,
  };

  return (
    <Tooltip open={open} onOpenChange={onOpenChange}>
      <TooltipTrigger asChild>
        {href ? (
          <Link href={href} {...shared}>
            {content}
          </Link>
        ) : (
          <button type="button" {...shared}>
            {content}
          </button>
        )}
      </TooltipTrigger>
      <TooltipContent side="top">
        <p className="sr-id text-body-strong text-ink">{device.name}</p>
        <p className="text-small text-ink-muted">{device.modelName}</p>
        <p className="mt-1 flex items-center gap-2">
          <span className="font-mono text-code text-ink">{device.assetTag}</span>
          <DeviceStatusBadge status={device.status} />
        </p>
        {href ? <p className="mt-1 text-small text-ink-muted">Klik untuk detail</p> : null}
      </TooltipContent>
    </Tooltip>
  );
}
