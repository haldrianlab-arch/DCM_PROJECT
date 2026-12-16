"use server";

/**
 * KOM-31 Pencarian global: daftar hasil di bawah kolom cari header, diambil saat mengetik
 * (keputusan PR 8 P3). Server action baca saja karena tech.md T4 membatasi Route Handler untuk
 * cron, QR, dan simulator. Semua peran boleh mencari (PRD §5: lihat semua data), tetapi tetap
 * wajib login: hak akses dicek di server.
 */
import { QUICK_SEARCH_LIMIT } from "@/domain/search";
import { ROLES } from "@/domain/roles";
import { authorize } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { searchDevices, type SearchPage } from "@/server/queries/search";
import { fail, ok, type ActionResult } from "./result";

export async function searchDevicesQuick(query: unknown): Promise<ActionResult<SearchPage>> {
  const auth = await authorize(...ROLES);
  if (!auth.ok) return fail(auth.code, auth.message);
  const text = typeof query === "string" ? query : "";
  return ok(await searchDevices(getDb(), text, QUICK_SEARCH_LIMIT));
}
