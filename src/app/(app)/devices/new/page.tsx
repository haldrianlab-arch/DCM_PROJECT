import type { Metadata } from "next";

import { DeviceForm } from "@/components/sirama/device-form";
import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { RACK_FACES } from "@/domain/enums";
import type { DeviceFormValues } from "@/domain/schemas/devices";
import { paramOf } from "@/lib/list-params";
import { requireRole } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { getDeviceFormOptions } from "@/server/queries/devices";

export const metadata: Metadata = { title: "Tambah device" };

const EMPTY: DeviceFormValues = {
  name: "",
  modelId: "",
  functionId: "",
  serial: "",
  status: "active",
  roomId: null,
  rackId: null,
  face: null,
  positionU: null,
  purchaseDate: "",
  vendor: "",
  warrantyEnd: "",
};

/**
 * HAL-09 Form device, mode tambah (design.md §9). Dari HAL-08: kosong dengan status Aktif.
 * Dari slot kosong elevation (`?rack=&face=&u=`): room, rack, sisi, dan posisi U terisi;
 * room diambil dari rack. Nilai yang tidak sah diabaikan. Hanya Admin; peran lain HAL-29.
 */
export default async function NewDevicePage({ searchParams }: PageProps<"/devices/new">) {
  await requireRole("admin");
  const raw = await searchParams;
  const options = await getDeviceFormOptions(getDb());
  const rack = options.racks.find((r) => r.id === paramOf(raw, "rack"));
  const face = RACK_FACES.find((f) => f === paramOf(raw, "face")) ?? null;
  const u = Number(paramOf(raw, "u"));
  const initial: DeviceFormValues = rack
    ? {
        ...EMPTY,
        roomId: rack.roomId,
        rackId: rack.id,
        face,
        positionU: Number.isInteger(u) && u >= 1 && u <= rack.heightU ? u : null,
      }
    : EMPTY;

  return (
    <PageBody>
      <div className="flex flex-col gap-3">
        <Breadcrumb
          items={[
            { label: "Inventaris" },
            { label: "Device", href: "/devices" },
            { label: "Tambah device" },
          ]}
        />
        <PageHeader title="Tambah device" />
      </div>
      <DeviceForm
        options={options}
        initial={initial}
        cancelHref={rack ? `/racks/${rack.id}` : "/devices"}
      />
    </PageBody>
  );
}
