import { todayWIB, type IsoDate } from "./dates";
import { WO_STATUSES, WO_TYPES, type WoStatus, type WoType } from "./enums";
import { isOverdue } from "./work-order-rules";
import { NO_TECHNICIAN_TEXT } from "./work-order-messages";
import { formatDate, formatDateTime, formatNumber } from "@/lib/format";
import { SYSTEM_ACTOR_LABEL, WO_STATUS_LABEL, WO_TYPE_LABEL } from "@/lib/labels";

/**
 * Ekspor Excel rekap work order (US-WO-08, rencana PR 15): isi dua sheet, Ringkasan dan
 * Work order, sebagai data biasa. Server (`server/wo-export-file.ts`) hanya mengubahnya menjadi
 * berkas `.xlsx`, jadi semua aturan isi diuji tanpa database dan tanpa membuat berkas.
 */

/** Batas baris satu ekspor, agar satu unduhan tidak membebani server. */
export const WO_EXPORT_MAX_ROWS = 5000;

export const EXPORT_BUTTON_LABEL = "Ekspor Excel";
export const PERIOD_FILTER_LABEL = "Periode tenggat";
export const EXPORT_TOO_MANY_MESSAGE = `Lebih dari ${formatNumber(WO_EXPORT_MAX_ROWS)} work order cocok dengan filter. Persempit periode lalu ekspor lagi.`;
export const EXPORT_INVALID_PERIOD_MESSAGE = "Tanggal akhir tidak boleh sebelum tanggal awal.";
export const EXPORT_SHEET_SUMMARY = "Ringkasan";
export const EXPORT_SHEET_LIST = "Work order";

/**
 * Gaya sel, berupa peran (bukan warna): `server/wo-export-file.ts` yang menerjemahkannya ke
 * warna token dan garis tepi. `title` judul berkas, `label` kepala baris keterangan, `header`
 * judul kolom tabel (`header-number` untuk kolom angka, rata kanan), `cell` isi tabel, `total`
 * baris jumlah.
 */
export type ExportCellStyle = "title" | "label" | "header" | "header-number" | "cell" | "total";

/** Satu sel: nilai biasa, atau objek dengan format angka/tanggal dan gaya. */
export type ExportCell =
  | string
  | number
  | Date
  | null
  | {
      value: string | number | Date | null;
      format?: string;
      style?: ExportCellStyle;
      /** Gabungkan sel ini dengan sel di kanannya; sel yang tergabung ditulis `null`. */
      columnSpan?: number;
    };
export type ExportSheet = {
  name: string;
  rows: ExportCell[][];
  widths: number[];
  /**
   * Sheet berbentuk satu tabel: baris pertama judul kolom (tetap terlihat saat digulir, diberi
   * filter Excel), baris lain isi tabel. Gayanya diberikan `server/wo-export-file.ts`.
   */
  headerRow?: boolean;
};

/** Data satu WO yang diekspor (dibaca query `listWorkOrdersForExport`). */
export type WoExportRow = {
  number: string;
  title: string;
  type: WoType;
  status: WoStatus;
  due: IsoDate;
  deviceName: string;
  assetTag: string;
  /** "Ruang Server Gedung A · RK-A01 · U10-U11"; `null` bila device tanpa room. */
  location: string | null;
  technicianName: string | null;
  startedAt: Date | null;
  completedAt: Date | null;
  itemsDone: number;
  itemsTotal: number;
  photoCount: number;
  resultNote: string | null;
  cancelReason: string | null;
  /** `null` = dibuat jadwal otomatis (Sistem). */
  creatorName: string | null;
};

export type WoExportFilters = {
  from?: IsoDate;
  to?: IsoDate;
  status?: WoStatus;
  type?: WoType;
  /** Nama teknisi, atau "Belum ada teknisi". */
  technicianLabel?: string;
  /** Label filter Tenggat ("Hanya yang terlambat", "7 hari ke depan"). */
  dueLabel?: string;
  q?: string;
};

const DATE_FORMAT = "dd/mm/yyyy";
const DATE_TIME_FORMAT = "dd/mm/yyyy hh:mm";
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

/**
 * Tanggal untuk sel Excel. Excel tidak menyimpan zona waktu, jadi tanggal bisnis ditulis
 * sebagai tengah malam UTC dan waktu kejadian digeser ke jam dinding WIB.
 */
export function excelDate(date: IsoDate): Date {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function excelDateTimeWIB(value: Date): Date {
  return new Date(value.getTime() + WIB_OFFSET_MS);
}

/** Selesai tepat waktu: WO Selesai yang tanggal selesainya (WIB) tidak melewati tenggat. */
export function finishedOnTime(row: Pick<WoExportRow, "status" | "completedAt" | "due">): boolean {
  return row.status === "done" && !!row.completedAt && todayWIB(row.completedAt) <= row.due;
}

export function periodText(from?: IsoDate, to?: IsoDate): string {
  if (!from && !to) return "Semua tenggat";
  return `${from ? formatDate(from) : "..."} - ${to ? formatDate(to) : "..."}`;
}

/** Filter selain periode, dalam satu kalimat; tanpa filter: "Tidak ada". */
export function filterText(filters: WoExportFilters): string {
  const parts = [
    filters.status ? `Status: ${WO_STATUS_LABEL[filters.status]}` : null,
    filters.type ? `Jenis: ${WO_TYPE_LABEL[filters.type]}` : null,
    filters.technicianLabel ? `Teknisi: ${filters.technicianLabel}` : null,
    filters.dueLabel ? `Tenggat: ${filters.dueLabel}` : null,
    filters.q ? `Cari: "${filters.q}"` : null,
  ].filter((part): part is string => part !== null);
  return parts.length > 0 ? parts.join("; ") : "Tidak ada";
}

/**
 * Nama berkas unduhan: `rekap-wo-2026-12-01-sd-2026-12-31.xlsx`; tanpa periode memakai tanggal
 * unduh (`rekap-wo-semua-2027-01-02.xlsx`).
 */
export function exportFileName(from: IsoDate | undefined, to: IsoDate | undefined, today: IsoDate) {
  if (from && to) return `rekap-wo-${from}-sd-${to}.xlsx`;
  if (from) return `rekap-wo-mulai-${from}.xlsx`;
  if (to) return `rekap-wo-sampai-${to}.xlsx`;
  return `rekap-wo-semua-${today}.xlsx`;
}

export type WoExportSummary = {
  total: number;
  byStatus: Record<WoStatus, number>;
  byType: Record<WoType, number>;
  overdue: number;
  done: number;
  doneOnTime: number;
  /** Persen WO Selesai yang tepat waktu (0-1); `null` bila belum ada yang Selesai. */
  onTimeRatio: number | null;
  /** Per teknisi, urut nama; WO tanpa teknisi di baris terakhir. */
  byTechnician: { name: string; total: number; done: number; overdue: number }[];
};

export function summarize(rows: WoExportRow[], today: IsoDate): WoExportSummary {
  const byStatus = Object.fromEntries(WO_STATUSES.map((s) => [s, 0])) as Record<WoStatus, number>;
  const byType = Object.fromEntries(WO_TYPES.map((t) => [t, 0])) as Record<WoType, number>;
  const technicians = new Map<string | null, { total: number; done: number; overdue: number }>();
  let overdue = 0;
  let doneOnTime = 0;
  for (const row of rows) {
    byStatus[row.status] += 1;
    byType[row.type] += 1;
    const late = isOverdue(row, today);
    if (late) overdue += 1;
    if (finishedOnTime(row)) doneOnTime += 1;
    const tech = technicians.get(row.technicianName) ?? { total: 0, done: 0, overdue: 0 };
    tech.total += 1;
    if (row.status === "done") tech.done += 1;
    if (late) tech.overdue += 1;
    technicians.set(row.technicianName, tech);
  }
  const named = [...technicians.entries()]
    .filter(
      (entry): entry is [string, { total: number; done: number; overdue: number }] => !!entry[0],
    )
    .sort(([a], [b]) => a.localeCompare(b, "id"))
    .map(([name, counts]) => ({ name, ...counts }));
  const unassigned = technicians.get(null);
  const done = byStatus.done;
  return {
    total: rows.length,
    byStatus,
    byType,
    overdue,
    done,
    doneOnTime,
    onTimeRatio: done > 0 ? doneOnTime / done : null,
    byTechnician: unassigned ? [...named, { name: NO_TECHNICIAN_TEXT, ...unassigned }] : named,
  };
}

const styled =
  (style: ExportCellStyle) =>
  (value: ExportCell): ExportCell =>
    value !== null && typeof value === "object" && !(value instanceof Date)
      ? { ...value, style }
      : { value, style };
const header = styled("header");
const headerNumber = styled("header-number");
const cell = styled("cell");
const total = styled("total");
const label = styled("label");
/** Isi baris keterangan memakai tiga kolom angka sekaligus agar kolom angka tetap sempit. */
const info = (text: string): ExportCell[] => [
  { value: text, style: "cell", columnSpan: 3 },
  null,
  null,
];

/** Satu tabel kecil di sheet Ringkasan: baris kosong pemisah, judul kolom, lalu isinya. */
function table(headers: string[], body: ExportCell[][]): ExportCell[][] {
  return [
    [],
    headers.map((text, i) => (i === 0 ? header(text) : headerNumber(text))),
    ...body.map((row) => row.map(cell)),
  ];
}

/**
 * Sheet Ringkasan: keterangan unduhan, angka utama, lalu tabel rincian per status, jenis, dan
 * teknisi. Tabel rincian untuk hal yang sedang disaring tidak ditampilkan (misalnya tabel Jenis
 * saat filter Jenis: Preventif), karena isinya hanya satu baris yang sama dengan jumlah total.
 */
export function summarySheet(input: {
  rows: WoExportRow[];
  filters: WoExportFilters;
  today: IsoDate;
  now: Date;
  requester: string;
}): ExportSheet {
  const { filters } = input;
  const summary = summarize(input.rows, input.today);
  const onTime: ExportCell =
    summary.onTimeRatio === null ? "-" : { value: summary.onTimeRatio, format: "0%" };
  const rows: ExportCell[][] = [
    [{ value: "Rekap work order SIRAMA", style: "title" }],
    [],
    [label("Periode tenggat"), ...info(periodText(filters.from, filters.to))],
    [label("Filter lain"), ...info(filterText(filters))],
    [label("Diunduh"), ...info(`${formatDateTime(input.now, true)} oleh ${input.requester}`)],
    [],
    [header("Ringkasan"), headerNumber("Jumlah")],
    [total("Jumlah work order"), total(summary.total)],
    [cell("Terlambat (masih terbuka)"), cell(summary.overdue)],
    [cell("Selesai tepat waktu"), cell(onTime)],
    ...(filters.status
      ? []
      : table(
          ["Status", "Jumlah"],
          WO_STATUSES.map((s) => [WO_STATUS_LABEL[s], summary.byStatus[s]]),
        )),
    ...(filters.type
      ? []
      : table(
          ["Jenis", "Jumlah"],
          WO_TYPES.map((t) => [WO_TYPE_LABEL[t], summary.byType[t]]),
        )),
    ...(filters.technicianLabel
      ? []
      : table(
          ["Teknisi", "Jumlah", "Selesai", "Terlambat"],
          summary.byTechnician.map((t) => [t.name, t.total, t.done, t.overdue]),
        )),
  ];
  return { name: EXPORT_SHEET_SUMMARY, rows, widths: [30, 12, 12, 12] };
}

export const EXPORT_COLUMNS = [
  { header: "Nomor", width: 10 },
  { header: "Judul", width: 36 },
  { header: "Jenis", width: 11 },
  { header: "Status", width: 12 },
  { header: "Terlambat", width: 13 },
  { header: "Device", width: 18 },
  { header: "Asset tag", width: 13 },
  { header: "Lokasi", width: 34 },
  { header: "Teknisi", width: 16 },
  { header: "Tenggat", width: 11 },
  { header: "Dimulai", width: 16 },
  { header: "Selesai", width: 16 },
  { header: "Checklist", width: 13 },
  { header: "Foto bukti", width: 13 },
  { header: "Catatan hasil / alasan batal", width: 40 },
  { header: "Dibuat oleh", width: 15 },
] as const;

const date = (value: IsoDate): ExportCell => ({ value: excelDate(value), format: DATE_FORMAT });
const dateTime = (value: Date | null): ExportCell =>
  value ? { value: excelDateTimeWIB(value), format: DATE_TIME_FORMAT } : null;

/** Satu baris sheet Work order, urutan kolom sama dengan `EXPORT_COLUMNS`. */
export function exportRow(row: WoExportRow, today: IsoDate): ExportCell[] {
  return [
    row.number,
    row.title,
    WO_TYPE_LABEL[row.type],
    WO_STATUS_LABEL[row.status],
    isOverdue(row, today) ? "Ya" : "Tidak",
    row.deviceName,
    row.assetTag,
    row.location,
    row.technicianName ?? NO_TECHNICIAN_TEXT,
    date(row.due),
    dateTime(row.startedAt),
    dateTime(row.completedAt),
    row.itemsTotal > 0 ? `${row.itemsDone} dari ${row.itemsTotal}` : "-",
    row.photoCount,
    row.status === "cancelled" ? row.cancelReason : row.resultNote,
    row.creatorName ?? SYSTEM_ACTOR_LABEL,
  ];
}

export function listSheet(rows: WoExportRow[], today: IsoDate): ExportSheet {
  return {
    name: EXPORT_SHEET_LIST,
    rows: [EXPORT_COLUMNS.map((c) => c.header), ...rows.map((r) => exportRow(r, today))],
    widths: EXPORT_COLUMNS.map((c) => c.width),
    headerRow: true,
  };
}
