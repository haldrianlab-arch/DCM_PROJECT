import writeXlsxFile, { type Cell, type CellObject, type Sheet } from "write-excel-file/node";

import tokens from "../../specs/design-system/tokens.json";
import type { ExportCell, ExportCellStyle, ExportSheet } from "@/domain/wo-export";

/** Warna dari token desain (specs/design-system/tokens.json), bukan warna literal. */
function tokenColor(name: string): string {
  const token = tokens.color.tokens.find((t) => t.name === name);
  if (!token || !token.value.startsWith("#")) throw new Error(`Token warna ${name} tidak ada`);
  return token.value;
}

const INK = tokenColor("ink");
const MUTED = tokenColor("muted");
// Garis tepi lebih gelap dari garis bantu Excel (abu-abu muda) agar tabel jelas terlihat.
const BORDER = tokenColor("ink-muted");

/** Tinggi satu baris teks Excel (poin) dengan huruf bawaan 11, ditambah sedikit ruang. */
const LINE_HEIGHT = 16;
/** Huruf proporsional: satu satuan lebar kolom Excel memuat sekitar 1,2 huruf biasa. */
const CHARS_PER_WIDTH = 1.2;

const bordered = { borderStyle: "thin", borderColor: BORDER } as const;

/** Terjemahan peran sel (`ExportCellStyle`) ke gaya `write-excel-file`. */
const STYLE: Record<ExportCellStyle, Omit<CellObject, "value" | "type">> = {
  title: { fontWeight: "bold", fontSize: 14, textColor: INK },
  label: { ...bordered, fontWeight: "bold", backgroundColor: MUTED, alignVertical: "top" },
  header: { ...bordered, fontWeight: "bold", backgroundColor: MUTED, alignVertical: "center" },
  "header-number": {
    ...bordered,
    fontWeight: "bold",
    backgroundColor: MUTED,
    alignVertical: "center",
    align: "right",
  },
  cell: { ...bordered, alignVertical: "top", wrap: true },
  total: { ...bordered, fontWeight: "bold", alignVertical: "top" },
};

/**
 * Excel tidak menambah tinggi baris otomatis untuk teks panjang di sel gabungan, jadi jumlah
 * barisnya diperkirakan dengan memindahkan kata ke baris baru seperti Excel.
 */
function spanHeight(value: unknown, width: number): number | undefined {
  if (typeof value !== "string") return undefined;
  const capacity = Math.floor(width * CHARS_PER_WIDTH);
  let lines = 1;
  let used = 0;
  for (const word of value.split(" ")) {
    const needed = used === 0 ? word.length : used + 1 + word.length;
    if (needed > capacity && used > 0) {
      lines += 1;
      used = word.length;
    } else {
      used = needed;
    }
  }
  return lines > 1 ? lines * LINE_HEIGHT + 4 : undefined;
}

function toCell(cell: ExportCell, fallback?: ExportCellStyle, spanWidth = 0): Cell {
  const object = cell !== null && typeof cell === "object" && !(cell instanceof Date);
  const value = object ? cell.value : cell;
  const format = object ? cell.format : undefined;
  const columnSpan = object ? cell.columnSpan : undefined;
  const style = (object ? cell.style : undefined) ?? fallback;
  if (!style && !format && !columnSpan) return value;
  return {
    value: value ?? undefined,
    ...(format ? { format } : {}),
    ...(columnSpan ? { columnSpan, height: spanHeight(value, spanWidth) } : {}),
    ...(style ? STYLE[style] : {}),
  } as Cell;
}

/**
 * Ubah sheet dari `domain/wo-export.ts` menjadi berkas `.xlsx` (US-WO-08, PR 15) dengan paket
 * `write-excel-file`. Sheet berbentuk satu tabel (`headerRow`) mendapat judul kolom berlatar
 * abu-abu yang tetap di atas dan diberi filter Excel, dan semua selnya bergaris tepi. Garis bantu
 * Excel disembunyikan agar garis tepi tabel terlihat jelas.
 */
export async function buildXlsx(sheets: ExportSheet[]): Promise<Buffer> {
  const data: Sheet<Buffer>[] = sheets.map((sheet) => ({
    sheet: sheet.name,
    data: sheet.rows.map((row, index) =>
      sheet.headerRow
        ? Array.from({ length: sheet.widths.length }, (_, col) =>
            toCell(row[col] ?? null, index === 0 ? "header" : "cell"),
          )
        : row.map((cell, col) => {
            const span =
              cell && typeof cell === "object" && "columnSpan" in cell ? cell.columnSpan : 0;
            const width = sheet.widths.slice(col, col + (span ?? 0)).reduce((a, b) => a + b, 0);
            return toCell(cell, undefined, width);
          }),
    ),
    columns: sheet.widths.map((width) => ({ width })),
    // Garis bantu Excel disembunyikan: yang terlihat hanya garis tepi tabel.
    showGridLines: false,
    ...(sheet.headerRow
      ? {
          stickyRowsCount: 1,
          // Rentang ditulis sendiri karena data berbentuk baris (bukan objek + kolom).
          autoFilter: {
            from: { row: 1, column: 1 },
            to: { row: sheet.rows.length, column: sheet.widths.length },
          },
        }
      : {}),
  }));
  return writeXlsxFile(data).toBuffer();
}
