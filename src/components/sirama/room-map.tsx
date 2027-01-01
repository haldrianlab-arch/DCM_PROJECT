"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import * as React from "react";

import { DeviceStatusBadge } from "@/components/sirama/device-status-badge";
import { RackMini } from "@/components/sirama/rack-mini";
import { Combobox } from "@/components/ui/combobox";
import { defaultRoomOf } from "@/domain/dashboard";
import { formatKilowatt, formatPercent } from "@/lib/format";
import { ROOM_MAP_COOKIE, ROOM_MAP_COOKIE_MAX_AGE } from "@/lib/room-map-cookie";
import { cn } from "@/lib/utils";
import type { MapRoom, MapSite } from "@/server/queries/dashboard";

function rememberRoom(roomId: string | null) {
  if (!roomId) return;
  document.cookie = `${ROOM_MAP_COOKIE}=${encodeURIComponent(roomId)}; path=/; max-age=${ROOM_MAP_COOKIE_MAX_AGE}; samesite=lax`;
}

const linkClass =
  "inline-flex items-center gap-1 rounded-control text-body-strong text-air outline-none hover:underline focus-visible:shadow-ring-focus";

/**
 * KOM-34 Peta room (design.md §8.4, US-DASH-01 AC3): isi rack satu room sekaligus. Pemilih site
 * hanya bila site lebih dari satu; chip room hanya bila site punya lebih dari satu room. Ganti
 * site atau room hanya mengganti isi kotak, tanpa memuat ulang halaman; pilihan room diingat di
 * cookie browser. Semua room sudah dimuat server, jadi ganti room seketika.
 */
export function RoomMap({
  sites,
  initial,
  className,
}: {
  sites: MapSite[];
  initial: { siteId: string; roomId: string | null };
  className?: string;
}) {
  const [siteId, setSiteId] = React.useState(initial.siteId);
  const [roomId, setRoomId] = React.useState(initial.roomId);
  const site = sites.find((s) => s.id === siteId) ?? sites[0];
  const room = site.rooms.find((r) => r.id === roomId) ?? null;

  const chooseSite = (id: string) => {
    const next = sites.find((s) => s.id === id);
    if (!next) return;
    const nextRoom = defaultRoomOf(next.rooms);
    setSiteId(id);
    setRoomId(nextRoom);
    rememberRoom(nextRoom);
  };

  const chooseRoom = (id: string) => {
    setRoomId(id);
    rememberRoom(id);
  };

  return (
    <section aria-labelledby="room-map" className={cn("flex min-w-0 flex-col gap-3", className)}>
      <h2 id="room-map" className="text-section-title text-ink">
        Peta room
      </h2>
      <div
        className="flex min-w-0 flex-col gap-4 rounded-card border border-line bg-surface p-4"
        data-testid="room-map"
      >
        {sites.length > 1 ? (
          <div className="flex flex-col gap-1.5 md:w-72">
            <span id="room-map-site" className="text-small font-medium text-ink">
              Site
            </span>
            <div aria-labelledby="room-map-site">
              <Combobox
                options={sites.map((s) => ({ value: s.id, label: s.name }))}
                value={site.id}
                onChange={chooseSite}
                searchPlaceholder="Cari site"
              />
            </div>
          </div>
        ) : null}

        {site.rooms.length > 1 ? (
          <div
            role="group"
            aria-label="Pilih room"
            className="-mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0"
          >
            {site.rooms.map((r) => {
              const selected = r.id === room?.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => chooseRoom(r.id)}
                  className={cn(
                    "inline-flex min-h-touch-target shrink-0 items-center rounded-control border px-3 text-small font-medium whitespace-nowrap outline-none focus-visible:shadow-ring-focus md:min-h-control-height",
                    selected
                      ? "border-air bg-air-soft text-air"
                      : "border-line bg-surface text-ink hover:border-line-strong",
                  )}
                >
                  {r.name} · {r.rackCount} rack
                </button>
              );
            })}
          </div>
        ) : null}

        {room ? (
          <RoomContent room={room} />
        ) : (
          <p className="text-body text-ink-muted">
            Belum ada room di site ini.{" "}
            <Link href="/locations" className={linkClass}>
              Buka Lokasi
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}

function RoomContent({ room }: { room: MapRoom }) {
  return (
    <div
      className="flex min-w-0 flex-col gap-4"
      data-testid="room-map-content"
      data-room={room.name}
    >
      {room.racks.length === 0 ? (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-body text-ink-muted">
          Belum ada rack di room ini.
          <Link href="/locations" className={linkClass}>
            Buka Lokasi
            <ChevronRight className="size-icon-inline" aria-hidden />
          </Link>
        </p>
      ) : (
        <ul
          aria-label={`Rack di ${room.name}`}
          className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
        >
          {room.racks.map((rack) => {
            const caption = `${formatPercent(rack.usagePercent)} · ${formatKilowatt(rack.powerW)}`;
            return (
              <li key={rack.id} className="shrink-0">
                <Link
                  href={`/racks/${rack.id}`}
                  aria-label={`${rack.name}: utilisasi ${formatPercent(rack.usagePercent)}, estimasi daya ${formatKilowatt(rack.powerW)}`}
                  className="flex flex-col items-center gap-1.5 rounded-control p-1 outline-none hover:bg-canvas focus-visible:shadow-ring-focus"
                  data-testid="room-map-rack"
                >
                  <RackMini rack={rack} />
                  <span className="sr-id text-small font-medium text-ink">{rack.name}</span>
                  <span className="text-label-xs whitespace-nowrap text-ink-muted tabular-nums">
                    {caption}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {room.floorDevices.length > 0 ? (
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-3">
          <span className="text-small text-ink-muted">Tanpa rack</span>
          <ul aria-label="Device tanpa rack" className="flex flex-wrap gap-2">
            {room.floorDevices.map((device) => (
              <li key={device.id}>
                <Link
                  href={`/devices/${device.id}`}
                  className="inline-flex min-h-touch-target items-center gap-2 rounded-control border border-line bg-surface px-2 outline-none hover:border-line-strong focus-visible:shadow-ring-focus md:min-h-control-height"
                >
                  <span className="sr-id text-small font-medium text-ink">{device.name}</span>
                  <DeviceStatusBadge status={device.status} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
