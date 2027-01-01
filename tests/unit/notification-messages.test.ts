import { describe, expect, it } from "vitest";

import { emptySummary } from "@/domain/cron-rules";
import {
  bellLabel,
  cronResultToast,
  lastCronRunText,
  notificationHref,
  notificationPlainText,
  notificationText,
  unreadBadgeText,
} from "@/domain/notification-messages";

/** Kalimat notifikasi dan jadwal otomatis (design.md HAL-05, KOM-30, HAL-13; PR 11 P2, P4). */

const WO = { number: "WO-0012", title: "Cek baterai ups-01", due: "2026-10-11" };
/** 8 Okt 2026 pukul 07.00 WIB. */
const OCT_8_MORNING = new Date("2026-10-08T00:00:00Z");
const text = (type: Parameters<typeof notificationText>[0], at: Date | string = OCT_8_MORNING) =>
  notificationPlainText(notificationText(type, WO, at));

describe("HAL-05: kalimat per jenis", () => {
  it("penugasan", () => {
    expect(text("assigned")).toBe("WO-0012 ditugaskan kepada Anda: Cek baterai ups-01");
  });

  it("WO tanpa teknisi", () => {
    expect(text("unassigned")).toBe("WO-0012 belum punya teknisi: Cek baterai ups-01");
  });

  it("terlambat menyebut tenggat", () => {
    expect(
      notificationPlainText(
        notificationText("overdue", { ...WO, due: "2026-10-06" }, OCT_8_MORNING),
      ),
    ).toBe("WO-0012 terlambat sejak 6 Okt 2026");
  });

  it("nomor WO dipisah agar dirender Geist Mono", () => {
    expect(notificationText("due_reminder", WO, OCT_8_MORNING)).toEqual({
      before: "Tenggat ",
      number: "WO-0012",
      after: " tinggal 3 hari (11 Okt 2026)",
    });
  });
});

describe("HAL-05: pengingat dihitung dari tanggal notifikasi dibuat (P4)", () => {
  it.each([
    ["2026-10-08T00:00:00Z", "Tenggat WO-0012 tinggal 3 hari (11 Okt 2026)"],
    ["2026-10-10T00:00:00Z", "Tenggat WO-0012 tinggal 1 hari (11 Okt 2026)"],
    ["2026-10-11T00:00:00Z", "Tenggat WO-0012 hari ini (11 Okt 2026)"],
    ["2026-10-13T00:00:00Z", "Tenggat WO-0012 sudah lewat (11 Okt 2026)"],
  ])("dibuat %s", (at, expected) => {
    expect(text("due_reminder", at)).toBe(expected);
  });

  it("BR-13: tanggal notifikasi dibaca di WIB (23.30 WIB vs 00.30 WIB)", () => {
    // 10 Okt 23.30 WIB = 10 Okt 16.30 UTC; 11 Okt 00.30 WIB = 10 Okt 17.30 UTC.
    expect(text("due_reminder", "2026-10-10T16:30:00Z")).toBe(
      "Tenggat WO-0012 tinggal 1 hari (11 Okt 2026)",
    );
    expect(text("due_reminder", "2026-10-10T17:30:00Z")).toBe(
      "Tenggat WO-0012 hari ini (11 Okt 2026)",
    );
  });
});

describe("US-NOTIF-03 AC2: tujuan klik", () => {
  it("HAL-15 WO terkait; WO tanpa teknisi langsung membuka MOD-08", () => {
    expect(notificationHref("assigned", "abc")).toBe("/work-orders/abc");
    expect(notificationHref("due_reminder", "abc")).toBe("/work-orders/abc");
    expect(notificationHref("overdue", "abc")).toBe("/work-orders/abc");
    expect(notificationHref("unassigned", "abc")).toBe("/work-orders/abc?tugaskan=1");
  });
});

describe("US-NOTIF-03 AC1: angka lonceng", () => {
  it("angka di atas 99 ditulis 99+", () => {
    expect(unreadBadgeText(3)).toBe("3");
    expect(unreadBadgeText(99)).toBe("99");
    expect(unreadBadgeText(100)).toBe("99+");
  });

  it("keterangan untuk pembaca layar", () => {
    expect(bellLabel(0)).toBe("Notifikasi, tidak ada yang belum dibaca");
    expect(bellLabel(4)).toBe("Notifikasi, 4 belum dibaca");
  });
});

describe("HAL-13: jadwal otomatis (P2)", () => {
  const summary = (
    created: string[],
    notified: Partial<ReturnType<typeof emptySummary>["notifications"]>,
  ) => ({
    ...emptySummary("manual"),
    workOrdersCreated: created,
    notifications: { ...emptySummary("manual").notifications, ...notified },
  });

  it("toast menyebut jumlah WO dan notifikasi baru", () => {
    expect(cronResultToast(summary(["WO-0017"], { assigned: 1, overdue: 3 }))).toBe(
      "Jadwal otomatis selesai: 1 WO dibuat, 4 notifikasi",
    );
    expect(cronResultToast(summary([], { due_reminder: 2 }))).toBe(
      "Jadwal otomatis selesai: 2 notifikasi",
    );
    expect(cronResultToast(summary([], {}))).toBe(
      "Jadwal otomatis selesai: tidak ada WO atau notifikasi baru",
    );
  });

  it("keterangan eksekusi terakhir: belum pernah, berhasil, gagal, sedang berjalan", () => {
    const startedAt = new Date("2027-01-01T00:12:00Z");
    expect(lastCronRunText(null)).toBe("Jadwal otomatis belum pernah berjalan.");
    expect(
      lastCronRunText({ startedAt, ok: true, summary: summary(["WO-0017"], { assigned: 1 }) }),
    ).toBe("Jadwal otomatis terakhir berjalan 1 Jan 2027, 07.12 WIB: 1 WO dibuat, 1 notifikasi.");
    expect(lastCronRunText({ startedAt, ok: true, summary: summary([], {}) })).toBe(
      "Jadwal otomatis terakhir berjalan 1 Jan 2027, 07.12 WIB: tidak ada WO atau notifikasi baru.",
    );
    expect(lastCronRunText({ startedAt, ok: false, summary: null })).toBe(
      "Jadwal otomatis terakhir gagal (1 Jan 2027, 07.12 WIB). Jalankan lagi; WO dan notifikasi tidak akan ganda.",
    );
    expect(lastCronRunText({ startedAt, ok: null, summary: null })).toBe(
      "Jadwal otomatis sedang berjalan sejak 1 Jan 2027, 07.12 WIB.",
    );
  });
});
