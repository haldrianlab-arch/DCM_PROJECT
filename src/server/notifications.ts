import type { Tx } from "@/server/db/client";
import { notifications } from "@/server/db/schema";

/**
 * Notifikasi penugasan (US-WO-03 AC3, US-NOTIF-01 AC1; keputusan PR 10, P3). Ditulis di
 * transaksi yang sama dengan WO dan audit, sehingga ikut batal bila penyimpanan gagal.
 * Notifikasi hanya di dalam aplikasi; lonceng (KOM-30) dan HAL-05 yang menampilkannya dibuat
 * PR 11. Penugasan boleh berulang (WO dipindah lalu dikembalikan), jadi tanpa ON CONFLICT.
 */
export async function notifyAssigned(tx: Tx, workOrderId: string, technicianId: string) {
  await tx.insert(notifications).values({ userId: technicianId, type: "assigned", workOrderId });
}
