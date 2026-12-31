import { revalidatePath } from "next/cache";

import { todayWIB } from "@/domain/dates";
import { isAuthorizedCron } from "@/server/cron/auth";
import { runDailyCron } from "@/server/cron/daily";
import { getDb } from "@/server/db/client";

/**
 * Cron harian, dipicu Vercel Cron Jobs (vercel.json, `0 0 * * *` UTC = 07.00-07.59 WIB di
 * paket Hobby; keputusan PR 11, P1 = A). Hanya permintaan dengan
 * `Authorization: Bearer ${CRON_SECRET}` yang dijalankan; selain itu 401 tanpa menyentuh
 * database. Langkah-langkahnya di `server/cron/daily.ts` (tech.md §8), dengan "hari ini" WIB
 * (BR-13): pukul 00.00 UTC = 07.00 WIB tanggal yang sama.
 *
 * Jawaban 500 bila ada langkah yang gagal, agar kegagalan tampil di log Vercel (risiko R2);
 * rinciannya juga tersimpan di `cron_runs`.
 */
export async function GET(request: Request) {
  if (!isAuthorizedCron(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return Response.json({ ok: false, message: "Tidak diizinkan." }, { status: 401 });
  }
  const result = await runDailyCron(getDb(), { today: todayWIB(), trigger: "schedule" });
  revalidatePath("/", "layout");
  return Response.json(result, { status: result.ok ? 200 : 500 });
}
