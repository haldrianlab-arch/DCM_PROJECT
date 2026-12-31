"use server";

import { revalidatePath } from "next/cache";

import type { CronSummary } from "@/domain/cron-rules";
import { todayWIB } from "@/domain/dates";
import { authorize } from "@/server/authz";
import { runDailyCron } from "@/server/cron/daily";
import { getDb } from "@/server/db/client";
import { fail, ok, type ActionResult } from "./result";

/**
 * Tombol "Jalankan jadwal otomatis" di HAL-13 (keputusan PR 11, P2 = A; tech.md §8, risiko
 * TR1): menjalankan fungsi yang sama dengan cron pagi, saat itu juga, untuk hari ini WIB. Hanya
 * Admin, dicek di server. Tanpa input sehingga tanpa skema Zod; transaksi, aturan, dan audit
 * ada di dalam `runDailyCron`. WO yang dibuat tetap tercatat dibuat oleh Sistem; Admin yang
 * menekan dicatat di `cron_runs`. Idempoten, sehingga tidak perlu dialog konfirmasi.
 */
export async function runDailyCronNow(): Promise<
  ActionResult<{ ok: boolean; summary: CronSummary }>
> {
  const auth = await authorize("admin");
  if (!auth.ok) return fail(auth.code, auth.message);
  const result = await runDailyCron(getDb(), {
    today: todayWIB(),
    trigger: "manual",
    actorId: auth.user.id,
  });
  // WO baru tampil di HAL-13, HAL-03, HAL-10, dan angka lonceng di layout.
  revalidatePath("/", "layout");
  return ok({ ok: result.ok, summary: result.summary });
}
