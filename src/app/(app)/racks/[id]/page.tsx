import { Printer } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { z } from "zod";

import { RackActions } from "@/components/sirama/location-buttons";
import { LocationManager } from "@/components/sirama/location-manager";
import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { RackElevation } from "@/components/sirama/rack-elevation";
import { RackSummaryLine } from "@/components/sirama/rack-summary";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { RACK_LABEL_BUTTON, rackLabelHref } from "@/domain/label-sheet";
import { requireUser } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { getRackDetail, getRoomOptions } from "@/server/queries/locations";

/** Satu kali baca per permintaan, dipakai judul tab dan isi halaman. Id bukan UUID → null. */
const loadRack = cache(async (id: string) =>
  z.uuid().safeParse(id).success ? getRackDetail(getDb(), id) : null,
);

export async function generateMetadata({ params }: PageProps<"/racks/[id]">): Promise<Metadata> {
  const rack = await loadRack((await params).id);
  return { title: rack?.name ?? "Halaman tidak ditemukan" };
}

/**
 * HAL-07 Detail rack (design.md §9, US-RAK-02, US-RAK-03): lokasi, ringkasan U dan estimasi
 * daya, lalu elevation (KOM-32). Rack yang tidak ada → HAL-30. Admin: Ubah dan Hapus.
 */
export default async function RackDetailPage({ params }: PageProps<"/racks/[id]">) {
  const user = await requireUser();
  const rack = await loadRack((await params).id);
  if (!rack) notFound();

  const canManage = user.role === "admin";
  const rooms = canManage ? await getRoomOptions(getDb()) : [];

  return (
    <LocationManager sites={[]} rooms={rooms}>
      <PageBody>
        <div className="flex flex-col gap-3">
          <Breadcrumb
            items={[
              { label: "Inventaris" },
              { label: "Lokasi", href: "/locations" },
              { label: rack.name },
            ]}
          />
          <PageHeader
            title={rack.name}
            actions={
              canManage ? (
                <>
                  {rack.deviceCount > 0 ? (
                    <Button variant="secondary" asChild>
                      <Link href={rackLabelHref(rack.id)}>
                        <Printer aria-hidden />
                        {RACK_LABEL_BUTTON}
                      </Link>
                    </Button>
                  ) : null}
                  <RackActions
                    rack={{
                      id: rack.id,
                      name: rack.name,
                      roomId: rack.roomId,
                      heightU: rack.heightU,
                      powerCapacityW: rack.powerCapacityW,
                      deviceCount: rack.deviceCount,
                      highestU: rack.highestU,
                    }}
                  />
                </>
              ) : null
            }
          >
            <p className="sr-id text-body text-ink-muted" data-testid="rack-location">
              <Link
                href={`/locations#site-${rack.site.id}`}
                className="rounded-control outline-none hover:text-ink hover:underline focus-visible:shadow-ring-focus"
              >
                {rack.site.name}
              </Link>
              {" / "}
              <Link
                href={`/locations#room-${rack.room.id}`}
                className="rounded-control outline-none hover:text-ink hover:underline focus-visible:shadow-ring-focus"
              >
                {rack.room.name}
              </Link>
            </p>
          </PageHeader>
        </div>

        <section className="flex flex-col gap-4 rounded-card border border-line bg-surface p-4 md:p-6">
          <RackSummaryLine
            heightU={rack.heightU}
            usage={rack.usage}
            power={rack.power}
            powerCapacityW={rack.powerCapacityW}
            capacity={rack.capacity}
          />
          <RackElevation
            rackId={rack.id}
            heightU={rack.heightU}
            devices={rack.devices}
            canPlace={canManage}
          />
        </section>
      </PageBody>
    </LocationManager>
  );
}
