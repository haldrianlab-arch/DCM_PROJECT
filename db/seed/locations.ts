import type { Tx } from "../../src/server/db/client";
import { racks, rooms, sites } from "../../src/server/db/schema";

/**
 * Lokasi demo (PRD Lampiran A v0.8): site Kampus Utama dengan dua room. Gedung A berisi
 * empat rack 42U; hanya RK-A01 yang punya kapasitas daya (5.000 W) agar persentase dan
 * peringatan daya bisa diperlihatkan. Gedung B sengaja kosong untuk memperlihatkan pemilih
 * room di dashboard dan penghapusan room yang tidak dipakai.
 */
export const DEMO_LOCATIONS = [
  {
    site: "Kampus Utama",
    rooms: [
      {
        name: "Ruang Server Gedung A",
        racks: [
          { name: "RK-A01", heightU: 42, powerCapacityW: 5000 },
          { name: "RK-A02", heightU: 42, powerCapacityW: null },
          { name: "RK-A03", heightU: 42, powerCapacityW: null },
          { name: "RK-A04", heightU: 42, powerCapacityW: null },
        ],
      },
      { name: "Ruang Server Gedung B", racks: [] },
    ],
  },
] as const satisfies ReadonlyArray<{
  site: string;
  rooms: ReadonlyArray<{
    name: string;
    racks: ReadonlyArray<{ name: string; heightU: number; powerCapacityW: number | null }>;
  }>;
}>;

/** Isi site, room, dan rack demo. Mengembalikan id rack per nama untuk bagian seed berikutnya. */
export async function seedLocations(tx: Tx): Promise<Map<string, string>> {
  const rackIds = new Map<string, string>();

  for (const demoSite of DEMO_LOCATIONS) {
    const [site] = await tx
      .insert(sites)
      .values({ name: demoSite.site })
      .returning({ id: sites.id });

    for (const demoRoom of demoSite.rooms) {
      const [room] = await tx
        .insert(rooms)
        .values({ siteId: site.id, name: demoRoom.name })
        .returning({ id: rooms.id });

      if (demoRoom.racks.length === 0) continue;
      const created = await tx
        .insert(racks)
        .values(demoRoom.racks.map((demoRack) => ({ roomId: room.id, ...demoRack })))
        .returning({ id: racks.id, name: racks.name });
      for (const rack of created) rackIds.set(rack.name, rack.id);
    }
  }
  return rackIds;
}
