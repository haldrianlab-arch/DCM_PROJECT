import { notFound, redirect } from "next/navigation";

import { parseAssetTag } from "@/domain/qr-label";
import { requireUser } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { findDeviceByAssetTag } from "@/server/queries/devices";

/**
 * Tujuan pindai QR `/a/[asset-tag]` (design.md §5.1, F6; keputusan PR 12, P3 = A).
 * - Belum login: proxy sudah mengalihkan ke `/login?next=/a/...`; bila cookie ada tetapi sesi
 *   kedaluwarsa, `requireUser` melakukan hal yang sama. Setelah login user kembali ke sini
 *   (US-QR-02 AC2).
 * - Device dicari lewat asset tag, bukan nama, lalu dialihkan ke HAL-10 (AC1, AC3).
 * - Format salah atau tidak terdaftar: HAL-30 dengan kalimat asset tag (`not-found.tsx`).
 *
 * Halaman ini di luar grup `(app)` agar sidebar tidak dimuat sebelum dialihkan.
 */
export default async function ScanPage({ params }: PageProps<"/a/[assetTag]">) {
  await requireUser();
  const assetTag = parseAssetTag((await params).assetTag);
  const device = assetTag ? await findDeviceByAssetTag(getDb(), assetTag) : null;
  if (!device) notFound();
  redirect(`/devices/${device.id}`);
}
