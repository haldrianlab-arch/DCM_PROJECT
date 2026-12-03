import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DeviceForm } from "@/components/sirama/device-form";
import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { requireRole } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { getDeviceFormOptions } from "@/server/queries/devices";
import { loadDevice } from "../../load";

export async function generateMetadata({
  params,
}: PageProps<"/devices/[id]/edit">): Promise<Metadata> {
  const device = await loadDevice((await params).id);
  return { title: device ? `Ubah ${device.name}` : "Halaman tidak ditemukan" };
}

/**
 * HAL-09 Form device, mode ubah (design.md §9; US-DEV-01 AC4, US-DEV-02 AC9, US-DEV-03).
 * Asset tag tampil sebagai teks tetap di bawah judul; model terkunci; status Maintenance
 * tampil sebagai teks tetap. Hanya Admin; peran lain HAL-29.
 */
export default async function EditDevicePage({ params }: PageProps<"/devices/[id]/edit">) {
  await requireRole("admin");
  const device = await loadDevice((await params).id);
  if (!device) notFound();
  const options = await getDeviceFormOptions(getDb());

  return (
    <PageBody>
      <div className="flex flex-col gap-3">
        <Breadcrumb
          items={[
            { label: "Inventaris" },
            { label: "Device", href: "/devices" },
            { label: device.name, href: `/devices/${device.id}` },
            { label: "Ubah" },
          ]}
        />
        <PageHeader title="Ubah device">
          <p className="sr-id text-body text-ink-muted" data-testid="device-asset-tag">
            {device.assetTag}
          </p>
        </PageHeader>
      </div>
      <DeviceForm
        options={options}
        initial={{
          name: device.name,
          modelId: device.model.id,
          functionId: device.function.id,
          serial: device.serial ?? "",
          status: device.storedStatus,
          roomId: device.room?.id ?? null,
          rackId: device.rack?.id ?? null,
          face: device.face,
          positionU: device.positionU,
          purchaseDate: device.purchaseDate ?? "",
          vendor: device.vendor ?? "",
          warrantyEnd: device.warrantyEnd ?? "",
        }}
        device={{
          id: device.id,
          name: device.name,
          storedStatus: device.storedStatus,
          maintenance: device.status === "maintenance",
          modelLabel: device.model.label,
          impact: {
            location: device.room ? device.location : null,
            cables: device.impact.cables,
            activePlans: device.impact.activePlans,
            scheduledWos: device.impact.scheduledWos,
          },
        }}
        cancelHref={`/devices/${device.id}`}
      />
    </PageBody>
  );
}
