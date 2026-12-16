import { sql } from "drizzle-orm";

import type { AuditAction, AuditEntity } from "@/domain/enums";
import type { Tx } from "@/server/db/client";
import { auditLogs } from "@/server/db/schema";

/**
 * Audit log (T7, US-AUD-01). Dipanggil di dalam transaksi yang sama dengan perubahan
 * datanya (tech.md §7 langkah 5): bila perubahan gagal, catatan audit ikut batal, dan
 * sebaliknya. Berkas ini sengaja hanya punya fungsi tulis; tidak ada fungsi ubah atau
 * hapus audit (US-AUD-01 AC3).
 */

/** Field yang tidak dicatat: waktu sistem dan data rahasia (tech.md §7). */
const OMITTED_FIELDS = new Set([
  "createdAt",
  "updatedAt",
  "password",
  "token",
  "accessToken",
  "refreshToken",
  "idToken",
]);

type Snapshot = Record<string, unknown>;

function toJsonValue(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(toJsonValue);
  if (value !== null && typeof value === "object") return auditSnapshot(value as Snapshot);
  return value;
}

/**
 * Salinan baris untuk kolom `before`/`after`: hanya field bisnis, tanggal sebagai teks ISO,
 * field bernilai `undefined` dibuang. `null` atau `undefined` menghasilkan `null`
 * (misalnya sisi "sebelum" untuk aksi Buat).
 */
export function auditSnapshot(row: Snapshot | null | undefined): Snapshot | null {
  if (row === null || row === undefined) return null;
  const result: Snapshot = {};
  for (const [key, value] of Object.entries(row)) {
    if (OMITTED_FIELDS.has(key) || value === undefined) continue;
    result[key] = toJsonValue(value);
  }
  return result;
}

export type AuditEntry = {
  /** User pelaku; `null` = Sistem (cron). */
  actorId: string | null;
  action: AuditAction;
  entityType: AuditEntity;
  entityId: string;
  /** Nama yang dikenali user: nama device, nomor WO, nama rack, dsb. */
  entityLabel: string;
  before?: Snapshot | null;
  after?: Snapshot | null;
};

/** JSON dengan kunci terurut, agar dua snapshot dengan isi sama selalu menghasilkan teks sama. */
function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value as Snapshot).sort(([a], [b]) => (a < b ? -1 : 1));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableJson(v)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

/** Aksi Ubah yang isinya sama persis sebelum dan sesudah (Simpan tanpa perubahan). */
function isUnchangedUpdate(entry: AuditEntry): boolean {
  if (entry.action !== "update") return false;
  return stableJson(auditSnapshot(entry.before)) === stableJson(auditSnapshot(entry.after));
}

/**
 * Tulis satu baris audit di dalam transaksi `tx`. Aksi Ubah tanpa perubahan apa pun tidak
 * dicatat (keputusan PR 8). Waktu memakai `clock_timestamp()`, bukan waktu awal transaksi:
 * beberapa catatan dalam satu transaksi (pindah ke stok: cable dilepas, lalu device) berurutan
 * sesuai urutan penulisan, sehingga audit log selalu menampilkan device di atas cable-nya.
 */
export async function writeAudit(tx: Tx, entry: AuditEntry): Promise<void> {
  if (isUnchangedUpdate(entry)) return;
  await tx.insert(auditLogs).values({
    at: sql`clock_timestamp()`,
    actorId: entry.actorId,
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId,
    entityLabel: entry.entityLabel,
    before: auditSnapshot(entry.before),
    after: auditSnapshot(entry.after),
  });
}
