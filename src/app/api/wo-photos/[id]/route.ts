import type { NextRequest } from "next/server";
import { z } from "zod";

import { userFromHeaders } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { photoStorage } from "@/server/photo-storage";
import { findWoPhoto } from "@/server/queries/work-orders";

/**
 * Isi satu foto bukti WO (US-PHOTO-01 AC4, rencana PR 14 P4 = A). Foto disimpan private (Vercel
 * Blob tanpa URL publik), jadi setiap foto dibuka lewat route ini:
 *
 * - Wajib login; semua peran boleh melihat, sama dengan isi WO lainnya (PRD §5). Tanpa sesi
 *   dijawab 401, bukan dialihkan ke login, karena dipanggil dari `<img>`.
 * - Id bukan UUID atau foto tidak ada: 404.
 * - Jenis isi dari database (sudah diperiksa dari isi berkas saat unggah), `nosniff`, dan CSP
 *   tanpa skrip. Foto tidak pernah berubah (hapus lalu unggah baru = id baru), jadi boleh
 *   disimpan browser, tetapi hanya di browser user itu (`private`).
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/wo-photos/[id]">) {
  const user = await userFromHeaders(request.headers);
  if (!user) return text("Masuk dulu untuk melihat foto.", 401);

  const id = (await ctx.params).id;
  const photo = z.uuid().safeParse(id).success ? await findWoPhoto(getDb(), id) : null;
  const stored = photo ? await photoStorage().read(photo.pathname) : null;
  if (!photo || !stored) return text("Foto tidak ditemukan.", 404);

  return new Response(stored.stream, {
    status: 200,
    headers: {
      "Content-Type": photo.contentType,
      "Content-Length": String(stored.size),
      "Content-Disposition": `inline; filename="${photo.fileName}"`,
      "Content-Security-Policy": "default-src 'none'",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=86400, immutable",
    },
  });
}

function text(message: string, status: number) {
  return new Response(message, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
