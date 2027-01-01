/**
 * Label QR device (KOM-41, US-QR-01) dan tujuan pindai `/a/[asset-tag]` (US-QR-02).
 * Murni: tanpa database, Next.js, React, atau paket QR. Matriks modul QR dihitung
 * `server/qr.ts` (paket `qrcode`) lalu diberikan ke `buildLabelSvg`; tata letak label dalam
 * milimeter ditulis di sini agar bisa diuji unit (tests/unit/qr-label.test.ts).
 */

/** `DCM-` lalu minimal empat angka, sama dengan `formatAssetTag` (DCM-0001, DCM-10000). */
const ASSET_TAG = /^DCM-\d{4,}$/;

/**
 * Asset tag dari URL pindai atau route gambar, atau null bila formatnya salah. Huruf kecil
 * diterima (`dcm-0001` → `DCM-0001`) karena sebagian pemindai mengubah huruf.
 */
export function parseAssetTag(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const tag = raw.trim().toUpperCase();
  return ASSET_TAG.test(tag) ? tag : null;
}

/**
 * Isi QR: `https://<domain>/a/DCM-0001` (tech.md §9). Hanya asset tag, tidak pernah nama
 * device, sehingga label lama tetap benar setelah nama diubah (US-QR-01 AC1, US-QR-02 AC3).
 */
export function assetUrl(baseUrl: string, assetTag: string): string {
  return `${baseUrl.replace(/\/+$/, "")}/a/${encodeURIComponent(assetTag)}`;
}

/**
 * Kode yang dipindai, dari path `/a/<kode>` (untuk kalimat HAL-30 *"Asset tag [kode] tidak
 * terdaftar."*). Huruf besar, paling panjang 32 karakter; null bila path bukan tujuan pindai.
 */
export function scannedCodeFromPath(path: string | null | undefined): string | null {
  const match = /^\/a\/([^/?#]+)/.exec(path ?? "");
  if (!match) return null;
  let code: string;
  try {
    code = decodeURIComponent(match[1]);
  } catch {
    return null;
  }
  code = code.trim().toUpperCase();
  if (!code || /[\u0000-\u001f]/.test(code)) return null;
  return code.length > 32 ? `${code.slice(0, 31)}…` : code;
}

/** Alamat gambar label (route `/api/qr/[assetTag]`); `download` menambah `?unduh=1`. */
export function labelImageUrl(assetTag: string, options: { download?: boolean } = {}): string {
  const url = `/api/qr/${encodeURIComponent(assetTag)}`;
  return options.download ? `${url}?unduh=1` : url;
}

/** Nama berkas unduhan: `label-DCM-0001.svg`. */
export function labelFileName(assetTag: string): string {
  return `label-${assetTag}.svg`;
}

/** Teks aman di dalam SVG/XML: nama device adalah isian user (cegah skrip di SVG). */
export function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Batas karakter nama per baris di label (kolom teks sekitar 28 mm, huruf 3,2 mm). */
export const LABEL_NAME_LINE_CHARS = 16;

/**
 * Nama device untuk label: paling banyak dua baris, baris kedua dipotong dengan "…" bila
 * masih terlalu panjang (nama boleh 100 karakter). Baris dipatahkan setelah spasi, `-`, `_`,
 * atau `.` bila ada di paruh kedua baris pertama, agar `srv-backup-cadangan-01` terbaca utuh.
 */
export function labelNameLines(name: string, max = LABEL_NAME_LINE_CHARS): string[] {
  const text = name.trim().replace(/\s+/g, " ");
  if (text.length <= max) return [text];

  let cut = max;
  for (let i = max; i >= Math.ceil(max / 2); i--) {
    if (/[\s\-_.]/.test(text[i - 1])) {
      cut = i;
      break;
    }
  }
  const first = text.slice(0, cut).trimEnd();
  const rest = text.slice(cut).trimStart();
  const second = rest.length <= max ? rest : `${rest.slice(0, max - 1).trimEnd()}…`;
  return [first, second];
}

/** Matriks modul QR (bentuk `BitMatrix` paket `qrcode`): baris demi baris, 1 = gelap. */
export type QrMatrix = { size: number; data: ArrayLike<number> };

/** Pita putih di sekeliling QR, dalam modul (standar QR: 4). */
export const QR_QUIET_ZONE = 4;

/** Ukuran label KOM-41 dalam milimeter (ukuran umum kertas label A4 isi 24). */
export const LABEL_WIDTH_MM = 63.5;
export const LABEL_HEIGHT_MM = 33.9;

const PAD = 1.5;
const QR_SIDE = LABEL_HEIGHT_MM - 2 * PAD;
const TEXT_X = PAD + QR_SIDE + 1;
const MONO = "'Geist Mono', ui-monospace, 'Courier New', monospace";
const SANS = "Geist, Arial, Helvetica, sans-serif";

const mm = (value: number) => String(Number(value.toFixed(2)));

/** Jalur SVG modul gelap: satu persegi panjang untuk setiap deret modul gelap dalam satu baris. */
export function qrPath(matrix: QrMatrix): string {
  const parts: string[] = [];
  for (let row = 0; row < matrix.size; row++) {
    let col = 0;
    while (col < matrix.size) {
      if (!matrix.data[row * matrix.size + col]) {
        col++;
        continue;
      }
      const start = col;
      while (col < matrix.size && matrix.data[row * matrix.size + col]) col++;
      const x = start + QR_QUIET_ZONE;
      const y = row + QR_QUIET_ZONE;
      parts.push(`M${x} ${y}h${col - start}v1h-${col - start}z`);
    }
  }
  return parts.join("");
}

/**
 * Label KOM-41 sebagai SVG berukuran fisik 63,5 × 33,9 mm, hitam putih: QR di kiri (setinggi
 * hampir seluruh label), di kanan rata kiri dari atas asset tag (paling besar dan tebal),
 * nama device, dan wordmark SIRAMA (paling kecil). Warna hanya `black` dan `white` agar jelas
 * di printer apa pun; ini gambar cetak, bukan UI, sehingga tidak memakai token warna.
 */
export function buildLabelSvg(input: { matrix: QrMatrix; assetTag: string; name: string }): string {
  const { matrix } = input;
  const assetTag = escapeXml(input.assetTag);
  const modules = matrix.size + 2 * QR_QUIET_ZONE;
  const nameLines = labelNameLines(input.name)
    .map(
      (line, i) =>
        `<text x="${mm(TEXT_X)}" y="${mm(12.8 + i * 4)}" font-family="${SANS}" font-size="3.2" fill="black">${escapeXml(line)}</text>`,
    )
    .join("");

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${LABEL_WIDTH_MM}mm" height="${LABEL_HEIGHT_MM}mm" viewBox="0 0 ${LABEL_WIDTH_MM} ${LABEL_HEIGHT_MM}" role="img" aria-label="Label QR ${assetTag}">`,
    `<title>Label QR ${assetTag}</title>`,
    `<rect width="${LABEL_WIDTH_MM}" height="${LABEL_HEIGHT_MM}" fill="white"/>`,
    `<svg x="${PAD}" y="${PAD}" width="${mm(QR_SIDE)}" height="${mm(QR_SIDE)}" viewBox="0 0 ${modules} ${modules}" shape-rendering="crispEdges">`,
    `<rect width="${modules}" height="${modules}" fill="white"/>`,
    `<path d="${qrPath(matrix)}" fill="black"/>`,
    `</svg>`,
    `<text x="${mm(TEXT_X)}" y="7.4" font-family="${MONO}" font-size="5.2" font-weight="700" fill="black">${assetTag}</text>`,
    nameLines,
    `<text x="${mm(TEXT_X)}" y="${mm(LABEL_HEIGHT_MM - PAD - 1)}" font-family="${SANS}" font-size="2.4" font-weight="700" letter-spacing="0.3" fill="black">SIRAMA</text>`,
    `</svg>`,
  ].join("");
}
