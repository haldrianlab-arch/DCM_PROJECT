import QRCode from "qrcode";

import { assetUrl, buildLabelSvg, type QrMatrix } from "@/domain/qr-label";

/**
 * Matriks QR untuk sebuah teks (tech.md §9). Paket `qrcode` hanya dipakai untuk menghitung
 * modul; SVG label dibuat `domain/qr-label.ts`. Koreksi kesalahan M (sekitar 15% modul boleh
 * rusak), cukup untuk stiker di rack.
 */
export function qrMatrix(text: string): QrMatrix {
  return QRCode.create(text, { errorCorrectionLevel: "M" }).modules;
}

/** Label KOM-41 (SVG) untuk satu device; QR berisi `<baseUrl>/a/<asset tag>`. */
export function renderDeviceLabel(
  baseUrl: string,
  device: { assetTag: string; name: string },
): string {
  return buildLabelSvg({
    matrix: qrMatrix(assetUrl(baseUrl, device.assetTag)),
    assetTag: device.assetTag,
    name: device.name,
  });
}
