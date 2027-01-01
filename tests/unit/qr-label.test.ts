import QRCode from "qrcode";
import { describe, expect, it } from "vitest";

import {
  assetUrl,
  buildLabelSvg,
  escapeXml,
  LABEL_NAME_LINE_CHARS,
  labelFileName,
  labelImageUrl,
  labelNameLines,
  parseAssetTag,
  qrPath,
  scannedCodeFromPath,
} from "@/domain/qr-label";
import { qrMatrix, renderDeviceLabel } from "@/server/qr";

/**
 * Label QR KOM-41 dan tujuan pindai (US-QR-01, US-QR-02; keputusan PR 12). Isi QR diperiksa
 * dari segmen data yang dihasilkan paket `qrcode`, tanpa pemindai gambar.
 */

const BASE = "https://dcmproject.vercel.app";

/** Teks yang tersimpan di QR: gabungan semua segmen (byte, alfanumerik, angka). */
function encodedText(text: string): string {
  return QRCode.create(text, { errorCorrectionLevel: "M" })
    .segments.map((segment) =>
      typeof segment.data === "string"
        ? segment.data
        : new TextDecoder().decode(Uint8Array.from(Object.values(segment.data))),
    )
    .join("");
}

const textOf = (svg: string) =>
  [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((match) => match[1]);

describe("parseAssetTag (format asset tag dari URL)", () => {
  it("menerima DCM- dengan minimal empat angka, termasuk di atas 9999", () => {
    expect(parseAssetTag("DCM-0001")).toBe("DCM-0001");
    expect(parseAssetTag("DCM-0035")).toBe("DCM-0035");
    expect(parseAssetTag("DCM-10000")).toBe("DCM-10000");
  });

  it("huruf kecil dan spasi di tepi dari pemindai dirapikan", () => {
    expect(parseAssetTag("dcm-0001")).toBe("DCM-0001");
    expect(parseAssetTag(" Dcm-0007 ")).toBe("DCM-0007");
  });

  it("menolak format lain sebelum menyentuh database", () => {
    for (const raw of [
      "",
      "DCM-1",
      "DCM-001",
      "DCM0001",
      "WO-0001",
      "DCM-0001/../x",
      "DCM-0001 x",
      "srv-web-01",
      "DCM-00a1",
    ]) {
      expect(parseAssetTag(raw), raw).toBeNull();
    }
    expect(parseAssetTag(undefined)).toBeNull();
    expect(parseAssetTag(["DCM-0001"])).toBeNull();
  });
});

describe("assetUrl (US-QR-01 AC1: QR berisi tautan asset tag, bukan nama)", () => {
  it("menjadi https://<domain>/a/<asset tag>", () => {
    expect(assetUrl(BASE, "DCM-0001")).toBe("https://dcmproject.vercel.app/a/DCM-0001");
  });

  it("garis miring di akhir domain dirapikan", () => {
    expect(assetUrl(`${BASE}/`, "DCM-0001")).toBe("https://dcmproject.vercel.app/a/DCM-0001");
    expect(assetUrl("http://localhost:3000//", "DCM-0002")).toBe(
      "http://localhost:3000/a/DCM-0002",
    );
  });

  it("isi QR sama persis dengan URL asset tag dan tidak memuat nama device", () => {
    const url = assetUrl(BASE, "DCM-0001");
    expect(encodedText(url)).toBe(url);
    const svg = renderDeviceLabel(BASE, { assetTag: "DCM-0001", name: "srv-web-01" });
    // Matriks di label sama dengan matriks URL itu: nama tidak ikut dikodekan.
    expect(svg).toContain(qrPath(qrMatrix(url)));
    expect(svg).not.toContain(qrPath(qrMatrix(assetUrl(BASE, "srv-web-01"))));
  });
});

describe("buildLabelSvg (KOM-41, US-QR-01 AC2)", () => {
  const svg = renderDeviceLabel(BASE, { assetTag: "DCM-0001", name: "srv-web-01" });

  it("berukuran fisik 63,5 × 33,9 mm", () => {
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="63.5mm"/);
    expect(svg).toContain('height="33.9mm"');
    expect(svg).toContain('viewBox="0 0 63.5 33.9"');
  });

  it("berisi asset tag, nama device, dan wordmark SIRAMA, berurutan dari atas", () => {
    expect(textOf(svg)).toEqual(["DCM-0001", "srv-web-01", "SIRAMA"]);
  });

  it("asset tag paling besar dan tebal, SIRAMA paling kecil", () => {
    const sizes = [...svg.matchAll(/<text[^>]*font-size="([\d.]+)"/g)].map((m) => Number(m[1]));
    expect(sizes[0]).toBe(Math.max(...sizes));
    expect(sizes.at(-1)).toBe(Math.min(...sizes));
    expect(svg).toMatch(/<text[^>]*font-weight="700"[^>]*>DCM-0001</);
  });

  it("hanya hitam dan putih, tanpa skrip atau gambar luar", () => {
    const fills = new Set([...svg.matchAll(/fill="([^"]+)"/g)].map((m) => m[1]));
    expect([...fills].sort()).toEqual(["black", "white"]);
    expect(svg).not.toMatch(/<script|href=|on\w+=/i);
  });

  it("pita putih 4 modul di sekeliling QR", () => {
    const matrix = qrMatrix(assetUrl(BASE, "DCM-0001"));
    const side = matrix.size + 8;
    expect(svg).toContain(`viewBox="0 0 ${side} ${side}"`);
    // Modul pertama yang gelap (pojok finder kiri atas) dimulai di modul ke-4.
    expect(qrPath(matrix).startsWith("M4 4h")).toBe(true);
  });

  it("nama dengan karakter HTML di-escape sehingga tidak menjadi elemen", () => {
    const evil = buildLabelSvg({
      matrix: qrMatrix("x"),
      assetTag: "DCM-0001",
      name: `<script>alert("x")</script>&'`,
    });
    expect(evil).not.toContain("<script>");
    expect(evil).toContain("&lt;script&gt;");
    expect(evil).toContain("&amp;");
  });

  it("nama panjang menjadi dua baris di label", () => {
    const long = buildLabelSvg({
      matrix: qrMatrix("x"),
      assetTag: "DCM-0001",
      name: "srv-backup-cadangan-gedung-b-lantai-2",
    });
    expect(textOf(long)).toHaveLength(4);
  });
});

describe("labelNameLines (nama device paling banyak dua baris)", () => {
  it("nama pendek tetap satu baris", () => {
    expect(labelNameLines("srv-backup-01")).toEqual(["srv-backup-01"]);
    expect(labelNameLines("a".repeat(LABEL_NAME_LINE_CHARS))).toHaveLength(1);
  });

  it("dipatahkan setelah tanda hubung atau spasi bila ada", () => {
    expect(labelNameLines("srv-backup-cadangan-01")).toEqual(["srv-backup-", "cadangan-01"]);
    expect(labelNameLines("Server cadangan lama")).toEqual(["Server cadangan", "lama"]);
  });

  it("tanpa tanda pemisah dipotong di batas baris", () => {
    expect(labelNameLines("abcdefghijklmnopqrst")).toEqual(["abcdefghijklmnop", "qrst"]);
  });

  it("baris kedua yang masih terlalu panjang diakhiri …", () => {
    const lines = labelNameLines("x".repeat(100));
    expect(lines).toHaveLength(2);
    expect(lines[0]).toHaveLength(LABEL_NAME_LINE_CHARS);
    expect(lines[1]).toHaveLength(LABEL_NAME_LINE_CHARS);
    expect(lines[1].endsWith("…")).toBe(true);
  });
});

describe("escapeXml", () => {
  it("mengganti kelima karakter khusus XML", () => {
    expect(escapeXml(`<a href="x">Tom & Jerry's</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&apos;s&lt;/a&gt;",
    );
  });
});

describe("alamat gambar dan nama berkas label", () => {
  it("route gambar, dengan ?unduh=1 untuk berkas unduhan", () => {
    expect(labelImageUrl("DCM-0001")).toBe("/api/qr/DCM-0001");
    expect(labelImageUrl("DCM-0001", { download: true })).toBe("/api/qr/DCM-0001?unduh=1");
  });

  it("berkas bernama label-<asset tag>.svg", () => {
    expect(labelFileName("DCM-0001")).toBe("label-DCM-0001.svg");
  });
});

describe("scannedCodeFromPath (kalimat HAL-30 untuk QR tidak terdaftar)", () => {
  it("mengambil kode dari /a/<kode> dalam huruf besar", () => {
    expect(scannedCodeFromPath("/a/DCM-9999")).toBe("DCM-9999");
    expect(scannedCodeFromPath("/a/dcm-9999?x=1")).toBe("DCM-9999");
    expect(scannedCodeFromPath("/a/ABC%20123")).toBe("ABC 123");
  });

  it("null untuk path lain, kosong, atau kode rusak", () => {
    expect(scannedCodeFromPath(null)).toBeNull();
    expect(scannedCodeFromPath("/devices/DCM-0001")).toBeNull();
    expect(scannedCodeFromPath("/a/")).toBeNull();
    expect(scannedCodeFromPath("/a/%E0%A4%A")).toBeNull();
    expect(scannedCodeFromPath("/a/%0A")).toBeNull();
  });

  it("kode sangat panjang dipotong", () => {
    const code = scannedCodeFromPath(`/a/${"A".repeat(80)}`);
    expect(code).toHaveLength(32);
    expect(code?.endsWith("…")).toBe(true);
  });
});
