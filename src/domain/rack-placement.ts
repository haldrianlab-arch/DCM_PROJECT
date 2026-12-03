/**
 * Posisi device di rack (BR-01 s.d. BR-04, tech.md §5.1).
 * Pemeriksaan tabrakan saat memasang device (`checkPlacement`) ditambahkan di PR 6.
 *
 * Murni: tanpa database, Next.js, atau React.
 */
import type { RackFace } from "./enums";

/** Device yang menempati U di sebuah rack. Device 0U tidak pernah masuk ke sini (BR-04). */
export type RackOccupant = {
  /** U terbawah yang ditempati (BR-01). */
  positionU: number;
  heightU: number;
  fullDepth: boolean;
  /** Sisi pemasangan. Untuk full-depth tetap diisi, walau menempati dua sisi. */
  face: RackFace;
};

/** BR-01: device setinggi H di posisi P menempati U P sampai P+H-1. */
export function occupiedRange(positionU: number, heightU: number): { bottom: number; top: number } {
  return { bottom: positionU, top: positionU + heightU - 1 };
}

/** BR-03: full-depth menempati depan dan belakang; half-depth hanya sisi yang dipilih. */
export function occupiedFaces(fullDepth: boolean, face: RackFace): RackFace[] {
  return fullDepth ? ["front", "rear"] : [face];
}

export type RackUsage = {
  /** U terpakai, kelipatan 0,5 (keputusan PR 4: dihitung per sisi). */
  usedU: number;
  freeU: number;
  /** Persentase utilisasi, dibulatkan ke bilangan bulat. */
  percent: number;
};

/**
 * Utilisasi rack (US-RAK-02 AC3), dihitung per sisi (keputusan PR 4, BR-04): setiap U punya
 * slot depan dan slot belakang. U terpakai = (slot depan terisi + slot belakang terisi) / 2,
 * sehingga device half-depth 1U = 0,5U dan device full-depth 2U = 2U. Device 0U dan device
 * tanpa rack tidak dihitung (BR-04).
 */
export function rackUsage(rackHeightU: number, occupants: readonly RackOccupant[]): RackUsage {
  const slots: Record<RackFace, Set<number>> = { front: new Set(), rear: new Set() };
  for (const occupant of occupants) {
    if (occupant.heightU <= 0) continue;
    const { bottom, top } = occupiedRange(occupant.positionU, occupant.heightU);
    for (const face of occupiedFaces(occupant.fullDepth, occupant.face)) {
      for (let u = Math.max(bottom, 1); u <= Math.min(top, rackHeightU); u++) slots[face].add(u);
    }
  }
  const usedU = (slots.front.size + slots.rear.size) / 2;
  return {
    usedU,
    freeU: rackHeightU - usedU,
    percent: rackHeightU > 0 ? Math.round((usedU / rackHeightU) * 100) : 0,
  };
}

/**
 * U tertinggi yang ditempati device, atau `null` bila rack kosong. Tinggi rack tidak boleh
 * diubah menjadi kurang dari angka ini (US-RAK-01 AC4).
 */
export function highestOccupiedU(occupants: readonly RackOccupant[]): number | null {
  let highest: number | null = null;
  for (const occupant of occupants) {
    if (occupant.heightU <= 0) continue;
    const { top } = occupiedRange(occupant.positionU, occupant.heightU);
    if (highest === null || top > highest) highest = top;
  }
  return highest;
}
