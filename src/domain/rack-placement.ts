/**
 * Posisi device di rack (BR-01 s.d. BR-04, tech.md §5.1): rentang U, sisi yang ditempati,
 * pemeriksaan tabrakan saat memasang device (`checkPlacement`, area rawan PRD §11 R1), dan
 * U terpakai per sisi.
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

/** Device lain yang sudah terpasang di rack yang sama (untuk pemeriksaan tabrakan). */
export type PlacedOccupant = RackOccupant & { deviceId: string };

export type PlacementProblem = "below_1" | "over_height" | "collision";

export type PlacementCheck =
  { ok: true } | { ok: false; reason: PlacementProblem; withDeviceIds: string[] };

/** Dua rentang U beririsan bila salah satu tidak seluruhnya di atas yang lain. */
function rangesOverlap(a: { bottom: number; top: number }, b: { bottom: number; top: number }) {
  return a.bottom <= b.top && b.bottom <= a.top;
}

/**
 * Boleh tidaknya device dipasang di posisi `candidate` (US-DEV-02 AC1-AC5, AC7, AC9):
 * - BR-02: posisi minimal U1, dan U teratas (P + H - 1) tidak melebihi tinggi rack;
 * - BR-03: bertabrakan bila rentang U beririsan **dan** ada sisi yang sama-sama ditempati
 *   (full-depth menempati depan dan belakang, half-depth hanya sisinya).
 *
 * `others` = device lain di rack itu, **tanpa** device yang sedang dipindah (AC9), sehingga
 * device boleh digeser ke posisi yang beririsan dengan posisi lamanya sendiri. Device 0U dan
 * device tanpa rack tidak pernah diperiksa (BR-04); bila tetap dikirim, dianggap sah.
 */
export function checkPlacement(
  rackHeightU: number,
  candidate: RackOccupant,
  others: readonly PlacedOccupant[],
): PlacementCheck {
  if (candidate.heightU <= 0) return { ok: true };
  const range = occupiedRange(candidate.positionU, candidate.heightU);
  if (range.bottom < 1) return { ok: false, reason: "below_1", withDeviceIds: [] };
  if (range.top > rackHeightU) return { ok: false, reason: "over_height", withDeviceIds: [] };

  const faces = occupiedFaces(candidate.fullDepth, candidate.face);
  const withDeviceIds = others
    .filter((other) => {
      if (other.heightU <= 0) return false;
      if (!rangesOverlap(range, occupiedRange(other.positionU, other.heightU))) return false;
      const otherFaces = occupiedFaces(other.fullDepth, other.face);
      return faces.some((face) => otherFaces.includes(face));
    })
    .map((other) => other.deviceId);

  return withDeviceIds.length > 0
    ? { ok: false, reason: "collision", withDeviceIds: [...new Set(withDeviceIds)] }
    : { ok: true };
}
