"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { DeviceStatusBadge } from "@/components/sirama/device-status-badge";
import { useLocationManager } from "@/components/sirama/location-manager";
import { powerText, withoutPowerText } from "@/components/sirama/rack-summary";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { RowMenu, RowMenuItem } from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import { tableHeadRowClass, tableRowClass } from "@/components/ui/table-styles";
import { formatNumber, formatPercent, formatU } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { LocatedDevice, RackSummary, RoomNode, SiteNode } from "@/server/queries/locations";

/** Room di site dengan lebih dari 5 room tertutup secara bawaan (design.md KOM-35). */
const COLLAPSE_ROOMS_ABOVE = 5;

/**
 * KOM-35 Pohon lokasi (design.md §8.4, US-LOC-01, US-RAK-01): site → room → rack. Admin
 * mendapat tombol tambah dan menu titik tiga (Ubah, Hapus) di setiap baris.
 */
export function LocationTree({ sites, canManage }: { sites: SiteNode[]; canManage: boolean }) {
  return (
    <div className="flex flex-col gap-4" data-testid="location-tree">
      {sites.map((site) => (
        <SiteBlock key={site.id} site={site} canManage={canManage} />
      ))}
    </div>
  );
}

function SiteBlock({ site, canManage }: { site: SiteNode; canManage: boolean }) {
  const { openForm, requestDelete } = useLocationManager();
  const roomsOpen = site.rooms.length <= COLLAPSE_ROOMS_ABOVE;

  return (
    <Collapsible defaultOpen asChild>
      <section
        id={`site-${site.id}`}
        aria-label={`Site ${site.name}`}
        data-site={site.name}
        className="rounded-card border border-line bg-surface"
      >
        <header className="flex items-center gap-2 py-2 pr-2 pl-2 md:pl-3">
          <CollapsibleTrigger className="min-w-0 flex-1">
            <span className="min-w-0 sr-id text-location-lg break-words text-ink md:truncate">
              {site.name}
            </span>
            <span className="shrink-0 text-small text-ink-muted">
              {formatNumber(site.rooms.length)} room
            </span>
          </CollapsibleTrigger>
          {canManage ? (
            <>
              <Button
                variant="ghost"
                className="h-touch-target px-2 md:h-control-height"
                aria-label="Tambah room"
                onClick={() => openForm({ kind: "room", siteId: site.id })}
              >
                <Plus aria-hidden />
                <span className="hidden md:inline">Tambah room</span>
              </Button>
              <RowMenu label={`Aksi untuk ${site.name}`}>
                <RowMenuItem onSelect={() => openForm({ kind: "site", site })}>
                  <Pencil aria-hidden />
                  Ubah
                </RowMenuItem>
                <RowMenuItem
                  danger
                  onSelect={() =>
                    requestDelete({
                      kind: "site",
                      id: site.id,
                      name: site.name,
                      contents: { rooms: site.rooms.length },
                    })
                  }
                >
                  <Trash2 aria-hidden />
                  Hapus
                </RowMenuItem>
              </RowMenu>
            </>
          ) : null}
        </header>
        <CollapsibleContent className="flex flex-col gap-3 border-t border-line px-2 py-3 md:px-3">
          {site.rooms.length === 0 ? (
            <EmptyRow
              message="Belum ada room"
              action={
                canManage ? (
                  <Button
                    variant="text"
                    onClick={() => openForm({ kind: "room", siteId: site.id })}
                  >
                    <Plus aria-hidden />
                    Tambah room
                  </Button>
                ) : null
              }
            />
          ) : (
            site.rooms.map((room) => (
              <RoomBlock key={room.id} room={room} canManage={canManage} defaultOpen={roomsOpen} />
            ))
          )}
        </CollapsibleContent>
      </section>
    </Collapsible>
  );
}

function RoomBlock({
  room,
  canManage,
  defaultOpen,
}: {
  room: RoomNode;
  canManage: boolean;
  defaultOpen: boolean;
}) {
  const { openForm, requestDelete } = useLocationManager();
  const floorCount = room.floorDevices.length;
  const roomTarget = {
    id: room.id,
    name: room.name,
    siteId: room.siteId,
    rackCount: room.racks.length,
    deviceCount: room.deviceCount,
  };

  return (
    <Collapsible defaultOpen={defaultOpen} asChild>
      <section
        id={`room-${room.id}`}
        aria-label={`Room ${room.name}`}
        data-room={room.name}
        className="rounded-card border border-line"
      >
        <header className="flex items-center gap-2 py-1 pr-2 pl-2">
          <CollapsibleTrigger className="min-w-0 flex-1 flex-wrap gap-y-0">
            <span className="min-w-0 sr-id text-card-title break-words text-ink md:truncate">
              {room.name}
            </span>
            <span className="text-small text-ink-muted">
              {formatNumber(room.racks.length)} rack
              {floorCount > 0 ? ` · ${formatNumber(floorCount)} device tanpa rack` : null}
            </span>
          </CollapsibleTrigger>
          {canManage ? (
            <>
              <Button
                variant="ghost"
                className="h-touch-target px-2 md:h-control-height"
                aria-label="Tambah rack"
                onClick={() => openForm({ kind: "rack", roomId: room.id })}
              >
                <Plus aria-hidden />
                <span className="hidden md:inline">Tambah rack</span>
              </Button>
              <RowMenu label={`Aksi untuk ${room.name}`}>
                <RowMenuItem onSelect={() => openForm({ kind: "room", room: roomTarget })}>
                  <Pencil aria-hidden />
                  Ubah
                </RowMenuItem>
                <RowMenuItem
                  danger
                  onSelect={() =>
                    requestDelete({
                      kind: "room",
                      id: room.id,
                      name: room.name,
                      contents: { racks: room.racks.length, devices: room.deviceCount },
                    })
                  }
                >
                  <Trash2 aria-hidden />
                  Hapus
                </RowMenuItem>
              </RowMenu>
            </>
          ) : null}
        </header>
        <CollapsibleContent className="flex flex-col gap-3 border-t border-line p-2">
          {room.racks.length === 0 ? (
            <EmptyRow
              message="Belum ada rack"
              action={
                canManage ? (
                  <Button
                    variant="text"
                    onClick={() => openForm({ kind: "rack", roomId: room.id })}
                  >
                    <Plus aria-hidden />
                    Tambah rack
                  </Button>
                ) : null
              }
            />
          ) : (
            <RackTable racks={room.racks} canManage={canManage} />
          )}
          {floorCount > 0 ? <FloorDevices devices={room.floorDevices} /> : null}
        </CollapsibleContent>
      </section>
    </Collapsible>
  );
}

function RackTable({ racks, canManage }: { racks: RackSummary[]; canManage: boolean }) {
  const router = useRouter();
  const { openForm, requestDelete } = useLocationManager();

  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-xl border-collapse text-body">
        <thead>
          <tr
            className={cn(
              tableHeadRowClass,
              "h-table-head text-left text-label-xs whitespace-nowrap text-ink-muted",
            )}
          >
            <th scope="col" className="px-2 font-medium">
              Rack
            </th>
            <th scope="col" className="px-2 font-medium">
              Tinggi
            </th>
            <th scope="col" className="px-2 font-medium">
              U terpakai
            </th>
            <th scope="col" className="w-40 px-2 font-medium">
              Utilisasi
            </th>
            <th scope="col" className="px-2 font-medium">
              Estimasi daya
            </th>
            {canManage ? (
              <th scope="col" className="w-12 px-2">
                <span className="sr-only">Aksi</span>
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {racks.map((rack) => {
            const missing = withoutPowerText(rack.power);
            return (
              <tr
                key={rack.id}
                data-rack={rack.name}
                onClick={() => router.push(`/racks/${rack.id}`)}
                className={cn("h-table-row cursor-pointer", tableRowClass)}
              >
                <td className="px-2">
                  <Link
                    href={`/racks/${rack.id}`}
                    onClick={(event) => event.stopPropagation()}
                    className="rounded-control sr-id text-body-strong whitespace-nowrap text-ink outline-none hover:underline focus-visible:shadow-ring-focus"
                  >
                    {rack.name}
                  </Link>
                </td>
                <td className="px-2 text-ink">{formatU(rack.heightU)}</td>
                <td className="px-2 text-ink">{formatU(rack.usage.usedU)}</td>
                <td className="px-2">
                  <div className="flex items-center gap-2">
                    <Progress value={rack.usage.percent} label={`Utilisasi ${rack.name}`} />
                    <span className="w-10 shrink-0 text-right text-small text-ink">
                      {formatPercent(rack.usage.percent)}
                    </span>
                  </div>
                </td>
                <td className="px-2 text-ink">
                  <span className="flex flex-col py-1">
                    <span className="flex items-center gap-2">
                      {powerText(rack.power, rack.powerCapacityW, rack.capacity)}
                      {rack.capacity ? (
                        <Progress
                          value={rack.capacity.percent}
                          warning={rack.capacity.over}
                          label={`Estimasi daya ${rack.name} terhadap kapasitas`}
                          className="w-16"
                        />
                      ) : null}
                    </span>
                    {missing ? <span className="text-small text-ink-muted">{missing}</span> : null}
                  </span>
                </td>
                {canManage ? (
                  <td className="px-2 text-right" onClick={(event) => event.stopPropagation()}>
                    <RowMenu label={`Aksi untuk ${rack.name}`} className="ml-auto">
                      <RowMenuItem
                        onSelect={() =>
                          openForm({
                            kind: "rack",
                            rack: {
                              id: rack.id,
                              name: rack.name,
                              roomId: rack.roomId,
                              heightU: rack.heightU,
                              powerCapacityW: rack.powerCapacityW,
                              deviceCount: rack.deviceCount,
                              highestU: rack.highestU,
                            },
                          })
                        }
                      >
                        <Pencil aria-hidden />
                        Ubah
                      </RowMenuItem>
                      <RowMenuItem
                        danger
                        onSelect={() =>
                          requestDelete({
                            kind: "rack",
                            id: rack.id,
                            name: rack.name,
                            contents: { devices: rack.deviceCount },
                          })
                        }
                      >
                        <Trash2 aria-hidden />
                        Hapus
                      </RowMenuItem>
                    </RowMenu>
                  </td>
                ) : null}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Baris "Tanpa rack": device di room yang tidak berada di rack (seperti KOM-34). */
function FloorDevices({ devices }: { devices: LocatedDevice[] }) {
  return (
    <div className="flex flex-wrap items-center gap-2 px-2" data-testid="floor-devices">
      <span className="text-body-strong text-ink">Tanpa rack</span>
      {devices.map((device) => (
        <Link
          key={device.id}
          href={`/devices/${device.id}`}
          className="flex items-center gap-1.5 rounded-control border border-line bg-surface px-2 py-1 outline-none hover:border-line-strong focus-visible:shadow-ring-focus"
        >
          <span className="sr-id text-small text-ink">{device.name}</span>
          <DeviceStatusBadge status={device.status} />
        </Link>
      ))}
    </div>
  );
}

function EmptyRow({ message, action }: { message: string; action: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2 px-2 py-1">
      <p className="text-body text-ink-muted">{message}</p>
      {action}
    </div>
  );
}
