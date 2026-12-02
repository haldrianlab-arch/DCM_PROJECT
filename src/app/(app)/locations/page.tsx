import { MapPin } from "lucide-react";
import type { Metadata } from "next";

import { AddSiteButton, LocationAddButtons } from "@/components/sirama/location-buttons";
import { LocationManager } from "@/components/sirama/location-manager";
import { LocationTree } from "@/components/sirama/location-tree";
import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { getLocationTree, getRoomOptions, getSiteOptions } from "@/server/queries/locations";

export const metadata: Metadata = { title: "Lokasi" };

/**
 * HAL-06 Lokasi (design.md §9, US-LOC-01, US-RAK-01): pohon site → room → rack untuk semua
 * peran. Tombol tambah dan menu Ubah/Hapus hanya dikirim untuk Admin; server action tetap
 * memeriksa peran sendiri (US-AUTH-03).
 */
export default async function LocationsPage() {
  const user = await requireUser();
  const canManage = user.role === "admin";
  const db = getDb();
  const [tree, sites, rooms] = await Promise.all([
    getLocationTree(db),
    canManage ? getSiteOptions(db) : [],
    canManage ? getRoomOptions(db) : [],
  ]);

  return (
    <LocationManager sites={sites} rooms={rooms}>
      <PageBody>
        <PageHeader
          title="Lokasi"
          actions={
            canManage ? (
              <LocationAddButtons hasSite={sites.length > 0} hasRoom={rooms.length > 0} />
            ) : null
          }
        />
        {tree.length === 0 ? (
          <EmptyState
            icon={MapPin}
            message="Belum ada site tercatat."
            action={canManage ? <AddSiteButton /> : null}
          />
        ) : (
          <LocationTree sites={tree} canManage={canManage} />
        )}
      </PageBody>
    </LocationManager>
  );
}
