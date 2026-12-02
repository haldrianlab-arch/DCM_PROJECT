/**
 * Susunan elevation rack (KOM-32, US-RAK-02): blok device di kolom Depan dan Belakang,
 * slot kosong, dan daftar "Terpasang 0U". Komponen tampilan tinggal menggambar hasilnya.
 *
 * Murni: tanpa database, Next.js, atau React.
 */
import type { RackFace } from "./enums";
import { occupiedFaces, occupiedRange } from "./rack-placement";

export type ElevationDevice = {
  id: string;
  /** Kosong untuk device 0U. */
  positionU: number | null;
  heightU: number;
  fullDepth: boolean;
  face: RackFace | null;
};

export type ElevationBlock = {
  deviceId: string;
  /** U teratas dan terbawah yang ditutupi blok. */
  top: number;
  bottom: number;
  /**
   * Sisi lain device full-depth (US-RAK-02 AC2): tampil berarsir tanpa lencana, menandakan
   * bagian belakang (atau depan) device yang sama.
   */
  ghost: boolean;
};

export type ElevationColumn = {
  face: RackFace;
  /** Diurutkan dari U tertinggi ke terendah. */
  blocks: ElevationBlock[];
  /** Nomor U yang kosong di sisi ini, dari tertinggi ke terendah. */
  emptyUnits: number[];
};

export type ElevationLayout = {
  /** Nomor U dari tertinggi ke U1 (US-RAK-02 AC1). */
  units: number[];
  front: ElevationColumn;
  rear: ElevationColumn;
  /** Device 0U (US-RAK-02 AC4), urutan masukan dipertahankan. */
  zeroU: string[];
};

function column(
  face: RackFace,
  rackHeightU: number,
  units: number[],
  devices: readonly ElevationDevice[],
): ElevationColumn {
  const blocks: ElevationBlock[] = [];
  const taken = new Set<number>();

  for (const device of devices) {
    if (device.heightU <= 0 || device.positionU === null || device.face === null) continue;
    if (!occupiedFaces(device.fullDepth, device.face).includes(face)) continue;
    const range = occupiedRange(device.positionU, device.heightU);
    const bottom = Math.max(range.bottom, 1);
    const top = Math.min(range.top, rackHeightU);
    if (top < bottom) continue;
    blocks.push({ deviceId: device.id, top, bottom, ghost: device.face !== face });
    for (let u = bottom; u <= top; u++) taken.add(u);
  }

  blocks.sort((a, b) => b.top - a.top);
  return { face, blocks, emptyUnits: units.filter((u) => !taken.has(u)) };
}

export function elevationLayout(
  rackHeightU: number,
  devices: readonly ElevationDevice[],
): ElevationLayout {
  const units = Array.from({ length: rackHeightU }, (_, i) => rackHeightU - i);
  return {
    units,
    front: column("front", rackHeightU, units, devices),
    rear: column("rear", rackHeightU, units, devices),
    zeroU: devices.filter((d) => d.heightU <= 0).map((d) => d.id),
  };
}
