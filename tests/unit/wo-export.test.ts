import { describe, expect, it } from "vitest";

import {
  EXPORT_COLUMNS,
  EXPORT_SHEET_LIST,
  EXPORT_SHEET_SUMMARY,
  excelDate,
  excelDateTimeWIB,
  exportFileName,
  exportRow,
  filterText,
  finishedOnTime,
  listSheet,
  periodText,
  summarize,
  summarySheet,
  type ExportCell,
  type ExportSheet,
  type WoExportFilters,
  type WoExportRow,
} from "@/domain/wo-export";

/**
 * Isi berkas ekspor Excel rekap WO (US-WO-08 AC1, AC2, AC5; rencana PR 15). Tanpa database dan
 * tanpa membuat berkas: yang diuji adalah baris dan ringkasan yang akan ditulis ke `.xlsx`.
 */
const TODAY = "2027-01-02";

function wo(overrides: Partial<WoExportRow> = {}): WoExportRow {
  return {
    number: "WO-0001",
    title: "Cek baterai UPS",
    type: "preventive",
    status: "scheduled",
    due: "2027-01-05",
    deviceName: "ups-01",
    assetTag: "DCM-0001",
    location: "Ruang Server Gedung A · RK-A01 · U1-U3",
    technicianName: "Rina",
    startedAt: null,
    completedAt: null,
    itemsDone: 0,
    itemsTotal: 0,
    photoCount: 0,
    resultNote: null,
    cancelReason: null,
    creatorName: null,
    ...overrides,
  };
}

/** 1 Jan 2027 pukul 20.00 WIB = 13.00 UTC. */
const JAN1_20WIB = new Date("2027-01-01T13:00:00Z");
/** 2 Jan 2027 pukul 01.00 WIB = 1 Jan 18.00 UTC: tanggal WIB sudah berganti. */
const JAN2_01WIB = new Date("2027-01-01T18:00:00Z");

const plain = (cell: ExportCell) =>
  cell !== null && typeof cell === "object" && !(cell instanceof Date) ? cell.value : cell;
const byLabelOf = (sheet: ExportSheet) =>
  new Map(sheet.rows.map((row) => [plain(row[0] ?? null), plain(row[1] ?? null)]));

describe("tanggal untuk sel Excel", () => {
  it("tanggal bisnis menjadi tengah malam UTC di hari yang sama", () => {
    expect(excelDate("2026-12-31").toISOString()).toBe("2026-12-31T00:00:00.000Z");
  });

  it("waktu kejadian digeser ke jam dinding WIB", () => {
    expect(excelDateTimeWIB(JAN1_20WIB).toISOString()).toBe("2027-01-01T20:00:00.000Z");
  });
});

describe("selesai tepat waktu (dihitung dari tanggal WIB)", () => {
  it("selesai di hari tenggat tepat waktu; sehari sesudahnya tidak", () => {
    const done = { status: "done" as const, due: "2027-01-01" };
    expect(finishedOnTime({ ...done, completedAt: JAN1_20WIB })).toBe(true);
    expect(finishedOnTime({ ...done, completedAt: JAN2_01WIB })).toBe(false);
  });

  it("WO yang belum Selesai tidak dihitung", () => {
    expect(finishedOnTime({ status: "in_progress", due: "2027-01-05", completedAt: null })).toBe(
      false,
    );
  });
});

describe("US-WO-08 AC2: ringkasan", () => {
  const rows = [
    wo({ status: "done", due: "2027-01-01", completedAt: JAN1_20WIB }),
    wo({ status: "done", due: "2027-01-01", completedAt: JAN2_01WIB, technicianName: "Joko" }),
    wo({ status: "scheduled", due: "2026-12-30", type: "corrective" }),
    wo({ status: "in_progress", due: "2027-01-03" }),
    wo({ status: "cancelled", due: "2026-12-20", technicianName: null }),
  ];

  it("jumlah per status dan jenis, terlambat hanya WO terbuka yang lewat tenggat (BR-10)", () => {
    const summary = summarize(rows, TODAY);
    expect(summary.total).toBe(5);
    expect(summary.byStatus).toEqual({ scheduled: 1, in_progress: 1, done: 2, cancelled: 1 });
    expect(summary.byType).toEqual({ preventive: 4, corrective: 1 });
    expect(summary.overdue).toBe(1);
  });

  it("persen tepat waktu dari WO Selesai; tanpa WO Selesai bernilai null", () => {
    expect(summarize(rows, TODAY)).toMatchObject({ done: 2, doneOnTime: 1, onTimeRatio: 0.5 });
    expect(summarize([wo()], TODAY).onTimeRatio).toBeNull();
  });

  it("per teknisi urut nama, WO tanpa teknisi di baris terakhir", () => {
    expect(summarize(rows, TODAY).byTechnician).toEqual([
      { name: "Joko", total: 1, done: 1, overdue: 0 },
      { name: "Rina", total: 3, done: 1, overdue: 1 },
      { name: "Belum ada teknisi", total: 1, done: 0, overdue: 0 },
    ]);
  });

  it("sheet Ringkasan memuat periode, filter, pengunduh, dan angka", () => {
    const sheet = summarySheet({
      rows,
      filters: { from: "2026-12-01", to: "2027-01-31", type: "preventive" },
      today: TODAY,
      now: JAN1_20WIB,
      requester: "Sari (Viewer)",
    });
    expect(sheet.name).toBe(EXPORT_SHEET_SUMMARY);
    const byLabel = byLabelOf(sheet);
    expect(byLabel.get("Periode tenggat")).toBe("1 Des 2026 - 31 Jan 2027");
    expect(byLabel.get("Filter lain")).toBe("Jenis: Preventif");
    expect(byLabel.get("Diunduh")).toBe("1 Jan 2027, 20.00 WIB oleh Sari (Viewer)");
    expect(byLabel.get("Selesai")).toBe(2);
    expect(byLabel.get("Selesai tepat waktu")).toBe(0.5);
    const onTime = sheet.rows.find((row) => plain(row[0] ?? null) === "Selesai tepat waktu");
    expect(onTime?.[1]).toEqual({ value: 0.5, format: "0%", style: "cell" });
  });

  it("tabel rincian untuk hal yang sedang disaring tidak ditampilkan; tabel lain bergaya", () => {
    const sheetWith = (filters: WoExportFilters) =>
      summarySheet({ rows, filters, today: TODAY, now: JAN1_20WIB, requester: "Sari (Viewer)" });
    const byType = byLabelOf(sheetWith({ type: "preventive" }));
    expect(byType.has("Jenis")).toBe(false);
    expect(byType.has("Korektif")).toBe(false);
    expect(byType.get("Dikerjakan")).toBe(1);
    expect(byType.has("Teknisi")).toBe(true);

    const byStatus = byLabelOf(sheetWith({ status: "done", technicianLabel: "Rina" }));
    expect(byStatus.has("Status")).toBe(false);
    expect(byStatus.has("Teknisi")).toBe(false);
    expect(byStatus.get("Preventif")).toBeDefined();

    const sheet = sheetWith({});
    const jenis = sheet.rows.findIndex((row) => plain(row[0] ?? null) === "Jenis");
    expect(sheet.rows[jenis]).toEqual([
      { value: "Jenis", style: "header" },
      { value: "Jumlah", style: "header-number" },
    ]);
    expect(sheet.rows[jenis + 1][0]).toEqual({ value: "Preventif", style: "cell" });
  });

  it("AC5: tanpa WO, ringkasan tetap dibuat dengan angka nol dan tepat waktu '-'", () => {
    const sheet = summarySheet({
      rows: [],
      filters: {},
      today: TODAY,
      now: JAN1_20WIB,
      requester: "Andi (Admin)",
    });
    const byLabel = byLabelOf(sheet);
    expect(byLabel.get("Terjadwal")).toBe(0);
    expect(byLabel.get("Selesai tepat waktu")).toBe("-");
    expect(byLabel.get("Periode tenggat")).toBe("Semua tenggat");
    expect(byLabel.get("Filter lain")).toBe("Tidak ada");
  });
});

describe("US-WO-08 AC2: baris sheet Work order", () => {
  it("kolom sesuai judul, tanggal sebagai tanggal Excel, Terlambat dihitung", () => {
    const row = exportRow(
      wo({
        due: "2026-12-30",
        status: "in_progress",
        startedAt: JAN1_20WIB,
        itemsDone: 3,
        itemsTotal: 5,
        photoCount: 2,
        creatorName: "Andi",
      }),
      TODAY,
    );
    expect(row).toHaveLength(EXPORT_COLUMNS.length);
    const cell = (header: string) => row[EXPORT_COLUMNS.findIndex((c) => c.header === header)];
    expect(cell("Status")).toBe("Dikerjakan");
    expect(cell("Terlambat")).toBe("Ya");
    expect(cell("Tenggat")).toEqual({ value: excelDate("2026-12-30"), format: "dd/mm/yyyy" });
    expect(cell("Dimulai")).toEqual({
      value: excelDateTimeWIB(JAN1_20WIB),
      format: "dd/mm/yyyy hh:mm",
    });
    expect(cell("Selesai")).toBeNull();
    expect(cell("Checklist")).toBe("3 dari 5");
    expect(cell("Foto bukti")).toBe(2);
    expect(cell("Dibuat oleh")).toBe("Andi");
  });

  it("tanpa teknisi, tanpa checklist, dibuat Sistem; WO Dibatalkan menulis alasannya", () => {
    const row = exportRow(
      wo({
        technicianName: null,
        status: "cancelled",
        cancelReason: "Device dipensiunkan.",
        resultNote: null,
      }),
      TODAY,
    );
    const cell = (header: string) => row[EXPORT_COLUMNS.findIndex((c) => c.header === header)];
    expect(cell("Teknisi")).toBe("Belum ada teknisi");
    expect(cell("Checklist")).toBe("-");
    expect(cell("Dibuat oleh")).toBe("Sistem");
    expect(cell("Catatan hasil / alasan batal")).toBe("Device dipensiunkan.");
    expect(cell("Terlambat")).toBe("Tidak");
  });

  it("AC5: sheet tanpa WO berisi judul kolom saja", () => {
    const sheet = listSheet([], TODAY);
    expect(sheet.name).toBe(EXPORT_SHEET_LIST);
    expect(sheet.rows).toHaveLength(1);
    expect(sheet.widths).toHaveLength(EXPORT_COLUMNS.length);
  });
});

describe("teks filter dan nama berkas", () => {
  it("periode terbuka di salah satu sisi", () => {
    expect(periodText("2026-12-01")).toBe("1 Des 2026 - ...");
    expect(periodText(undefined, "2026-12-31")).toBe("... - 31 Des 2026");
  });

  it("semua filter ditulis berurutan", () => {
    expect(
      filterText({
        status: "done",
        type: "corrective",
        technicianLabel: "Rina",
        dueLabel: "7 hari ke depan",
        q: "ups",
      }),
    ).toBe(
      'Status: Selesai; Jenis: Korektif; Teknisi: Rina; Tenggat: 7 hari ke depan; Cari: "ups"',
    );
  });

  it.each([
    ["2026-12-01", "2026-12-31", "rekap-wo-2026-12-01-sd-2026-12-31.xlsx"],
    ["2026-12-01", undefined, "rekap-wo-mulai-2026-12-01.xlsx"],
    [undefined, "2026-12-31", "rekap-wo-sampai-2026-12-31.xlsx"],
    [undefined, undefined, "rekap-wo-semua-2027-01-02.xlsx"],
  ] as const)("periode %s sampai %s: %s", (from, to, name) => {
    expect(exportFileName(from, to, TODAY)).toBe(name);
  });
});
