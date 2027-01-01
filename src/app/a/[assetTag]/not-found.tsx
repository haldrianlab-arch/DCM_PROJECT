import { FileQuestionMark } from "lucide-react";
import { headers } from "next/headers";

import { MessagePage } from "@/components/sirama/message-page";
import { scannedCodeFromPath } from "@/domain/qr-label";
import { PATH_HEADER } from "@/server/authz-constants";

/**
 * HAL-30 untuk QR yang asset tag-nya tidak terdaftar (design.md HAL-30). Komponen not-found
 * tidak menerima params, jadi kode diambil dari path yang diteruskan proxy; bila tidak ada,
 * kalimat HAL-30 umum.
 */
export default async function AssetTagNotFound() {
  const code = scannedCodeFromPath((await headers()).get(PATH_HEADER));
  return (
    <MessagePage
      icon={FileQuestionMark}
      title="Halaman tidak ditemukan"
      description={
        code
          ? `Asset tag ${code} tidak terdaftar.`
          : "Alamat ini tidak ada atau halamannya belum tersedia."
      }
    />
  );
}
