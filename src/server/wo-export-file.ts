import writeXlsxFile, { type Sheet } from "write-excel-file/node";

import type { ExportSheet } from "@/domain/wo-export";

/**
 * Ubah sheet dari `domain/wo-export.ts` menjadi berkas `.xlsx` (US-WO-08, PR 15) dengan paket
 * `write-excel-file`. Baris judul kolom dibuat tetap di atas dan diberi filter Excel.
 */
export async function buildXlsx(sheets: ExportSheet[]): Promise<Buffer> {
  const data: Sheet<Buffer>[] = sheets.map((sheet) => ({
    sheet: sheet.name,
    data: sheet.rows,
    columns: sheet.widths.map((width) => ({ width })),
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
