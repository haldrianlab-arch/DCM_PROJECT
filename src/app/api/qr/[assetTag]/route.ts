import type { NextRequest } from "next/server";

import { labelFileName, parseAssetTag } from "@/domain/qr-label";
import { userFromHeaders } from "@/server/authz";
import { resolveBaseUrl } from "@/server/base-url";
import { getDb } from "@/server/db/client";
import { renderDeviceLabel } from "@/server/qr";
import { findDeviceByAssetTag } from "@/server/queries/devices";

/**
 * Gambar label QR KOM-41 (SVG) sebuah device, tech.md §9 (keputusan PR 12, P1 = A, P2 = A).
 * Gambar yang sama dipakai untuk pratinjau di HAL-10 dan untuk "Unduh label" (`?unduh=1`).
 *
 * - Wajib login (PRD keputusan 12), semua peran boleh (PRD §5 "Lihat semua data"). Tanpa sesi
 *   dijawab 401, bukan dialihkan ke login, karena dipanggil dari `<img>`.
 * - Format asset tag salah atau tidak terdaftar: 404.
 * - Nama device adalah isian user, jadi teksnya di-escape (`domain/qr-label.ts`) dan jawaban
 *   diberi CSP tanpa skrip serta `nosniff`: SVG yang dibuka langsung tidak bisa menjalankan
 *   skrip. `no-cache` karena nama bisa berubah.
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/qr/[assetTag]">) {
  const user = await userFromHeaders(request.headers);
  if (!user) return text("Masuk dulu untuk melihat label.", 401);

  const assetTag = parseAssetTag((await ctx.params).assetTag);
  const device = assetTag ? await findDeviceByAssetTag(getDb(), assetTag) : null;
  if (!device) return text("Asset tag tidak terdaftar.", 404);

  const baseUrl = resolveBaseUrl() ?? request.nextUrl.origin;
  const headers = new Headers({
    "Content-Type": "image/svg+xml; charset=utf-8",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-cache",
  });
  if (request.nextUrl.searchParams.get("unduh") === "1") {
    headers.set("Content-Disposition", `attachment; filename="${labelFileName(device.assetTag)}"`);
  }
  return new Response(renderDeviceLabel(baseUrl, device), { status: 200, headers });
}

function text(message: string, status: number) {
  return new Response(message, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
