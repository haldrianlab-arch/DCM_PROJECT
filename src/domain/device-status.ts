/**
 * Status device yang ditampilkan (T14, tech.md §5.3). Kolom `status` hanya menyimpan Stok,
 * Aktif, atau Pensiun; "Maintenance" diturunkan dari WO berstatus Dikerjakan (BR-11).
 *
 * Murni: tanpa database, Next.js, atau React.
 */
import type { DeviceStatus, EffectiveDeviceStatus } from "./enums";

/** Device Aktif yang punya minimal satu WO Dikerjakan ditampilkan sebagai Maintenance. */
export function effectiveStatus(
  status: DeviceStatus,
  hasInProgressWo: boolean,
): EffectiveDeviceStatus {
  return status === "active" && hasInProgressWo ? "maintenance" : status;
}
