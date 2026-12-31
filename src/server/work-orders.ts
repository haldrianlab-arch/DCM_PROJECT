import type { workOrderItems, workOrders } from "@/server/db/schema";

type WoRow = typeof workOrders.$inferSelect;
type ItemRow = typeof workOrderItems.$inferSelect;

/**
 * Isi kolom `before`/`after` audit work order: kolom WO dan checklist berurutan dalam bentuk
 * terbaca, "[x] teks" untuk item yang sudah dicentang, sehingga MOD-09 menyorot item yang
 * berubah (keputusan PR 10, P4). Dipakai server action WO dan cron (PR 11), sehingga WO
 * korektif dan preventif tercatat dengan bentuk yang sama.
 */
export function woSnapshot(wo: WoRow, items: readonly Pick<ItemRow, "text" | "done">[]) {
  return { ...wo, items: items.map((item) => `${item.done ? "[x]" : "[ ]"} ${item.text}`) };
}
