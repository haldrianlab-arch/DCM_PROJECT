/**
 * Estimasi daya rack (BR-19, tech.md §5.5) dan perbandingannya dengan kapasitas daya rack
 * (US-RAK-03, Should).
 *
 * Murni: tanpa database, Next.js, atau React.
 */

export type PowerDevice = {
  /** Daya maksimum model; `null` = model tanpa data daya. */
  maxPowerW: number | null;
};

export type PowerEstimate = {
  /** Jumlah daya maksimum model semua device di rack, termasuk 0U. */
  totalW: number;
  /** Jumlah device yang modelnya tanpa data daya (dihitung 0 W). */
  withoutPowerData: number;
};

/** BR-19: jumlah daya maksimum model; model tanpa data daya dihitung 0 dan dilaporkan. */
export function rackPowerEstimate(devices: readonly PowerDevice[]): PowerEstimate {
  let totalW = 0;
  let withoutPowerData = 0;
  for (const device of devices) {
    if (device.maxPowerW === null) withoutPowerData++;
    else totalW += device.maxPowerW;
  }
  return { totalW, withoutPowerData };
}

export type PowerAgainstCapacity = {
  /** Persentase estimasi terhadap kapasitas, dibulatkan ke bilangan bulat. */
  percent: number;
  /** Melebihi kapasitas: hanya peringatan, tidak menolak (BR-19). */
  over: boolean;
};

/**
 * US-RAK-03 AC1 dan AC3: persentase hanya ada bila rack punya kapasitas daya; bila
 * kapasitas kosong hasilnya `null` (hanya estimasi yang ditampilkan).
 */
export function powerAgainstCapacity(
  totalW: number,
  capacityW: number | null,
): PowerAgainstCapacity | null {
  if (capacityW === null || capacityW <= 0) return null;
  return { percent: Math.round((totalW / capacityW) * 100), over: totalW > capacityW };
}
