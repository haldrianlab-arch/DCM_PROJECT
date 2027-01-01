import { expect, test, type Locator, type Page } from "@playwright/test";

import { addDays, todayWIB } from "@/domain/dates";
import { createTestDevice, createTestRack, removeDeviceTestData } from "./fixtures/devices";
import { createTestWo, woPrefix } from "./fixtures/work-orders";
import { ANDI, JOKO, login, PASSWORD, RINA, SARI } from "./helpers";
import { jeda } from "./pace";

/**
 * E2E work order (HAL-03, HAL-10, HAL-13, HAL-14, HAL-15, KOM-36, KOM-37, KOM-42, KOM-44,
 * MOD-07, MOD-08; US-WO-02 s.d. US-WO-06, US-IMP-02 AC1). Setiap tes memakai device uji
 * sendiri; nama data uji memuat nama proyek dan nomor worker, dan setiap worker hanya
 * membersihkan datanya sendiri. 16 WO demo hanya dibaca (tidak dihitung jumlahnya).
 * `jeda()` memperlambat langkah penting saat `pnpm test:evidence`.
 */
test.skip(!PASSWORD, "SEED_PASSWORD kosong: jalankan pnpm db:seed dan isi .env.local.");

test.afterEach(async ({ page }) => {
  if (page.url() !== "about:blank") await page.waitForTimeout(500);
});

test.afterAll(async ({}, info) => {
  await removeDeviceTestData(woPrefix(info));
});

/** Simpan WO mengunci device dan menulis checklist, audit, serta notifikasi ke Neon. */
const SAVE_TIMEOUT = 20_000;

const toast = (page: Page, text: string | RegExp) =>
  typeof text === "string" ? page.getByText(text, { exact: true }) : page.getByText(text);
/** Desktop memakai tab, HP memakai blok buka-tutup: ambil yang tampil saja. */
const visible = (locator: Locator) => locator.filter({ visible: true }).first();

/** Device Aktif uji (server, kategori IT) di rack uji milik worker ini. */
async function testDevice(info: Parameters<typeof woPrefix>[0]) {
  const prefix = woPrefix(info);
  const rack = await createTestRack(prefix);
  return createTestDevice(prefix, {
    roomId: rack.roomId,
    rackId: rack.id,
    face: "front",
    positionU: 12,
  });
}

const status = (page: Page) => page.getByTestId("wo-status");

test.describe("US-WO-02, US-WO-03 WO korektif (Admin)", () => {
  test("AC1, US-IMP-02 AC1: dari tab Maintenance device, panel dampak tampil, teknisi tersaring, checklist disusun, lalu tersimpan dengan nomor baru", async ({
    page,
    isMobile,
  }, info) => {
    test.setTimeout(150_000);
    const device = await testDevice(info);
    const title = `${woPrefix(info)}Kipas berbunyi ${Date.now().toString(36)}`;
    await login(page, ANDI);

    await test.step("Tab Maintenance device kosong → Buat WO korektif", async () => {
      await page.goto(`/devices/${device.id}?tab=maintenance`);
      // HAL-10: di HP WO terbuka tampil di blok Tugas aktif, di desktop di tab Maintenance.
      await expect(
        visible(page.getByText(isMobile ? "Tidak ada tugas aktif" : "Tidak ada WO terbuka.")),
      ).toBeVisible();
      await expect(visible(page.getByText("Belum ada riwayat work order."))).toBeVisible();
      await visible(page.getByRole("link", { name: "Buat WO korektif" })).click();
      await expect(page.getByRole("heading", { level: 1, name: "Buat WO korektif" })).toBeVisible({
        timeout: 30_000,
      });
      await expect(
        page.getByText("WO preventif dibuat otomatis dari maintenance plan."),
      ).toBeVisible();
    });

    await test.step("US-IMP-02 AC1: device terisi dan panel dampak tampil", async () => {
      await expect(page.getByRole("combobox", { name: "Device", exact: true })).toHaveText(
        device.name,
      );
      await expect(page.getByTestId("impact-panel")).toContainText("Tidak ada device terhubung.");
      await jeda(page);
    });

    await test.step("US-WO-03 AC1, BR-12: teknisi tersaring sesuai kategori IT", async () => {
      await page.getByRole("textbox", { name: "Judul" }).fill(title);
      await page
        .getByRole("textbox", { name: "Deskripsi masalah" })
        .fill("Kipas berbunyi keras sejak pagi.");
      await page.getByLabel("Tenggat").fill(addDays(todayWIB(), 2));
      await page.getByRole("combobox", { name: "Teknisi (opsional)" }).click();
      await expect(page.getByRole("option", { name: /^Rina/ })).toBeVisible();
      await expect(page.getByRole("option", { name: /^Joko/ })).toHaveCount(0);
      await jeda(page);
      await page.getByRole("option", { name: /^Rina/ }).click();
    });

    await test.step("KOM-38: checklist opsional, dua item", async () => {
      await page.getByRole("button", { name: "Tambah item" }).click();
      await page.getByRole("textbox", { name: "Item checklist 1" }).fill("Identifikasi kipas");
      await page.getByRole("button", { name: "Tambah item" }).click();
      await page.getByRole("textbox", { name: "Item checklist 2" }).fill("Ganti kipas");
      await jeda(page);
    });

    let number = "";
    await test.step("US-WO-02 AC1, US-WO-06 AC1: Simpan → toast nomor WO → HAL-15 Terjadwal, dibuat oleh Andi", async () => {
      await page.getByRole("button", { name: "Simpan work order" }).click();
      const saved = toast(page, /^WO-\d{4} tersimpan$/);
      await expect(saved).toBeVisible({ timeout: SAVE_TIMEOUT });
      number = ((await saved.textContent()) ?? "").split(" ")[0];
      await expect(page.getByRole("heading", { level: 1, name: `${number} ${title}` })).toBeVisible(
        { timeout: 30_000 },
      );
      await expect(status(page)).toContainText("Terjadwal");
      await expect(status(page)).toContainText("Korektif");
      await expect(page.getByTestId("wo-technician")).toHaveText("Rina");
      await expect(page.getByTestId("checklist-item")).toHaveText([
        "Identifikasi kipas",
        "Ganti kipas",
      ]);
      await expect(
        page.getByText("Checklist dapat dicentang setelah pekerjaan dimulai."),
      ).toBeVisible();
      await expect(page.getByTestId("wo-created-by")).toContainText("Dibuat oleh: Andi,");
      await jeda(page);
    });

    await test.step("US-WO-06 AC4: WO dicari dari HAL-13 dan tampil di tab Maintenance device", async () => {
      await page.goto(`/work-orders?q=${encodeURIComponent(number)}`);
      const row = page.getByRole("row", { name: new RegExp(number) });
      await expect(row).toContainText(device.name);
      await expect(row).toContainText("Rina");
      await expect(row).toContainText("Terjadwal");
      await page.goto(`/devices/${device.id}?tab=maintenance`);
      await expect(
        visible(page.locator(`[data-testid="wo-card"][data-number="${number}"]`)),
      ).toBeVisible();
      await jeda(page);
    });
  });

  test("Validasi HAL-14: kolom wajib, tenggat kemarin ditolak, device Stok tidak ditawarkan", async ({
    page,
  }, info) => {
    test.setTimeout(120_000);
    const device = await testDevice(info);
    await login(page, ANDI);
    await page.goto("/work-orders/new");
    await expect(page.getByRole("heading", { level: 1, name: "Buat WO korektif" })).toBeVisible();

    await test.step("BR-16: device Stok/Pensiun disembunyikan; teknisi menunggu device", async () => {
      await expect(
        page.getByText(/device disembunyikan: berstatus Stok atau Pensiun\./),
      ).toBeVisible();
      await expect(page.getByRole("combobox", { name: "Teknisi (opsional)" })).toBeDisabled();
      await page.getByRole("combobox", { name: "Device", exact: true }).click();
      await page.getByPlaceholder("Cari device").fill("srv-app-03");
      await expect(page.getByText("Tidak ada yang cocok.")).toBeVisible();
      await page.getByPlaceholder("Cari device").fill(device.name);
      await page.getByRole("option", { name: new RegExp(device.name) }).click();
      await expect(page.getByTestId("impact-panel")).toBeVisible();
      await jeda(page);
    });

    await test.step("Kolom wajib kosong ditolak", async () => {
      await page.getByRole("button", { name: "Simpan work order" }).click();
      await expect(page.getByText("Isi judul.")).toBeVisible();
      await expect(page.getByText("Isi deskripsi masalah.")).toBeVisible();
      await expect(page.getByText("Isi tenggat.")).toBeVisible();
      await jeda(page);
    });

    await test.step("P5 nomor 1: tenggat sebelum hari ini ditolak", async () => {
      await page.getByRole("textbox", { name: "Judul" }).fill(`${woPrefix(info)}validasi`);
      await page.getByRole("textbox", { name: "Deskripsi masalah" }).fill("Uji validasi.");
      await page.getByLabel("Tenggat").fill(addDays(todayWIB(), -1));
      await page.getByRole("button", { name: "Simpan work order" }).click();
      await expect(page.getByText("Tenggat tidak boleh sebelum hari ini.")).toBeVisible();
      await expect(page).toHaveURL(/\/work-orders\/new/);
      await jeda(page);
    });
  });
});

test.describe("US-WO-04 pengerjaan (Teknisi)", () => {
  test("AC2-AC4: Tugas saya → Mulai → device Maintenance → centang → Selesaikan menunggu catatan → Selesai → device Aktif", async ({
    page,
  }, info) => {
    test.setTimeout(180_000);
    const device = await testDevice(info);
    const wo = await createTestWo(info, device.id);
    await login(page, RINA);

    await test.step("US-WO-05 AC3: WO uji tampil sebagai kartu di Tugas saya", async () => {
      await page.goto("/my-tasks");
      await expect(page.getByRole("heading", { level: 1, name: "Tugas saya" })).toBeVisible();
      const card = page.locator(`[data-testid="wo-card"][data-number="${wo.number}"]`);
      await expect(card).toContainText(wo.title);
      await expect(card).toContainText(device.name);
      await expect(page.getByTestId("task-group-week")).toContainText(wo.number);
      await expect(
        page.getByRole("heading", { level: 2, name: /^7 hari ke depan \(\d+\)$/ }),
      ).toBeVisible();
      await jeda(page);
      await card.click();
      // Server dev mengompilasi HAL-15 saat pertama dibuka.
      await expect(
        page.getByRole("heading", { level: 1, name: `${wo.number} ${wo.title}` }),
      ).toBeVisible({ timeout: 30_000 });
    });

    await test.step("AC2: Mulai pekerjaan → Dikerjakan; checklist aktif", async () => {
      await expect(page.getByRole("checkbox", { name: "Periksa lampu indikator" })).toBeDisabled();
      await jeda(page);
      await page.getByRole("button", { name: "Mulai pekerjaan" }).click();
      await expect(toast(page, "Pekerjaan dimulai")).toBeVisible({ timeout: SAVE_TIMEOUT });
      await expect(status(page)).toContainText("Dikerjakan");
      await expect(page.getByRole("checkbox", { name: "Periksa lampu indikator" })).toBeEnabled();
      await jeda(page);
    });

    await test.step("BR-11: device tampil Maintenance di detail device", async () => {
      await page.goto(`/devices/${device.id}`);
      await expect(page.getByTestId("device-identity")).toContainText("Maintenance");
      await page.goBack();
    });

    await test.step("AC3, AC4: centang semua; Selesaikan nonaktif sampai catatan hasil terisi", async () => {
      await page.getByRole("checkbox", { name: "Periksa lampu indikator" }).click();
      await page.getByRole("checkbox", { name: "Periksa log PSU" }).click();
      await expect(page.getByTestId("checklist-progress")).toContainText("2 dari 2 selesai");
      await expect(page.getByRole("button", { name: "Selesaikan pekerjaan" })).toBeDisabled();
      await expect(page.getByTestId("complete-shortfall")).toHaveText("Catatan hasil kosong.");
      await jeda(page);
      await page.getByLabel("Catatan hasil").fill("Konektor PSU dipasang ulang, lampu hijau.");
      await expect(page.getByRole("button", { name: "Selesaikan pekerjaan" })).toBeEnabled();
      await jeda(page);
    });

    await test.step("AC3: Selesai dengan catatan dan waktu selesai; device kembali Aktif", async () => {
      await page.getByRole("button", { name: "Selesaikan pekerjaan" }).click();
      await expect(toast(page, "Pekerjaan selesai")).toBeVisible({ timeout: SAVE_TIMEOUT });
      await expect(status(page)).toContainText("Selesai");
      await expect(page.getByText("Konektor PSU dipasang ulang, lampu hijau.")).toBeVisible();
      await expect(page.getByText(/^Selesai \d{1,2} \w{3} \d{4}, \d{2}\.\d{2} WIB$/)).toBeVisible();
      await expect(page.getByRole("checkbox", { name: "Periksa log PSU" })).toBeDisabled();
      await jeda(page);
      await page.goto(`/devices/${device.id}`);
      await expect(page.getByTestId("device-identity")).toContainText("Aktif");
    });
  });
});

test.describe("US-WO-03, US-WO-04 tugaskan dan batalkan (Admin)", () => {
  test("MOD-08: WO tanpa teknisi → Tugaskan teknisi → Mulai aktif; MOD-07: Batalkan dengan alasan wajib", async ({
    page,
  }, info) => {
    test.setTimeout(150_000);
    const device = await testDevice(info);
    const wo = await createTestWo(info, device.id, { technician: null, items: [] });
    await login(page, ANDI);
    await page.goto(`/work-orders/${wo.id}`);
    await expect(
      page.getByRole("heading", { level: 1, name: `${wo.number} ${wo.title}` }),
    ).toBeVisible();

    await test.step("Belum ada teknisi: pemberitahuan dan Mulai nonaktif", async () => {
      await expect(page.getByTestId("wo-technician")).toHaveText("Belum ada teknisi");
      await expect(
        page.getByText("WO ini belum punya teknisi dan belum dapat dimulai."),
      ).toBeVisible();
      await expect(page.getByRole("button", { name: "Mulai pekerjaan" })).toBeDisabled();
      await expect(page.getByTestId("start-blocked")).toHaveText(
        "Tugaskan teknisi terlebih dahulu.",
      );
      await jeda(page);
    });

    await test.step("US-WO-03 AC1-AC3: MOD-08 hanya menawarkan teknisi IT; Simpan → Rina", async () => {
      await page.getByRole("button", { name: "Tugaskan teknisi" }).click();
      const dialog = page.getByRole("dialog", { name: `Tugaskan teknisi untuk ${wo.number}` });
      await expect(dialog).toContainText(
        "Device kategori IT: menampilkan teknisi IT dan Keduanya.",
      );
      await expect(dialog.getByRole("button", { name: "Simpan" })).toBeDisabled();
      await dialog.getByRole("combobox", { name: "Teknisi" }).click();
      await expect(page.getByRole("option", { name: /^Joko/ })).toHaveCount(0);
      await jeda(page);
      await page.getByRole("option", { name: /^Rina/ }).click();
      await dialog.getByRole("button", { name: "Simpan" }).click();
      await expect(toast(page, "Teknisi ditugaskan")).toBeVisible({ timeout: SAVE_TIMEOUT });
      await expect(page.getByTestId("wo-technician")).toHaveText("Rina");
      await expect(page.getByRole("button", { name: "Mulai pekerjaan" })).toBeEnabled();
      await jeda(page);
    });

    await test.step("US-WO-04 AC1: MOD-07 alasan wajib → Dibatalkan dengan alasannya", async () => {
      await page.getByRole("button", { name: "Batalkan", exact: true }).click();
      const dialog = page.getByRole("dialog", { name: `Batalkan ${wo.number}?` });
      await expect(dialog).toContainText("WO ini tidak dapat dikerjakan lagi setelah dibatalkan.");
      await expect(dialog.getByRole("button", { name: "Batalkan WO" })).toBeDisabled();
      await dialog.getByLabel("Alasan pembatalan").fill("Lampu normal kembali setelah reboot.");
      await jeda(page);
      await dialog.getByRole("button", { name: "Batalkan WO" }).click();
      await expect(toast(page, "WO dibatalkan")).toBeVisible({ timeout: SAVE_TIMEOUT });
      await expect(status(page)).toContainText("Dibatalkan");
      await expect(page.getByText("Lampu normal kembali setelah reboot.")).toBeVisible();
      await expect(page.getByRole("button", { name: "Batalkan", exact: true })).toHaveCount(0);
      await jeda(page);
    });
  });
});

test.describe("hak akses (US-WO-04 AC6, PRD §5)", () => {
  test("Teknisi lain dan Viewer membaca WO tanpa tombol aksi; form WO korektif ditolak", async ({
    page,
  }, info) => {
    test.setTimeout(120_000);
    const device = await testDevice(info);
    const wo = await createTestWo(info, device.id);

    await test.step("AC6: Joko membuka WO milik Rina tanpa tombol Mulai", async () => {
      await login(page, JOKO);
      await page.goto(`/work-orders/${wo.id}`);
      await expect(status(page)).toContainText("Terjadwal");
      await expect(page.getByRole("button", { name: "Mulai pekerjaan" })).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Ganti teknisi" })).toHaveCount(0);
      await jeda(page);
    });

    await test.step("Viewer: daftar dan detail tanpa tombol; /work-orders/new → Akses ditolak", async () => {
      await page.context().clearCookies();
      await login(page, SARI);
      await page.goto("/work-orders");
      await expect(page.getByRole("heading", { level: 1, name: "Work order" })).toBeVisible();
      await expect(page.getByRole("link", { name: "Buat WO korektif" })).toHaveCount(0);
      await page.goto(`/work-orders/${wo.id}`);
      await expect(page.getByRole("button", { name: "Mulai pekerjaan" })).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Batalkan", exact: true })).toHaveCount(0);
      await page.goto("/work-orders/new");
      await expect(page.getByText("Akses ditolak")).toBeVisible();
      await jeda(page);
    });
  });
});

test.describe("data demo work order (dibaca saja)", () => {
  test("US-WO-05 AC1, AC3: filter terlambat menampilkan WO srv-db-01 dengan lencana Terlambat; Tugas saya Rina berkelompok", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await login(page, ANDI);

    await test.step("BR-10: HAL-13 Hanya yang terlambat", async () => {
      await page.goto("/work-orders?due=overdue");
      const row = page.getByRole("row", { name: /Cek fisik server srv-db-01/ });
      await expect(row).toContainText("Dikerjakan");
      await expect(row.getByTestId("overdue-badge")).toHaveText("Terlambat");
      await jeda(page);
    });

    await test.step("US-WO-05 AC3: Tugas saya Rina berisi kelompok Terlambat dan Hari ini", async () => {
      await page.context().clearCookies();
      await login(page, RINA);
      await page.goto("/my-tasks");
      await expect(page.getByTestId("task-group-overdue")).toContainText(
        "Cek fisik server srv-db-01",
      );
      await expect(page.getByRole("heading", { level: 2, name: "Terlambat (1)" })).toBeVisible();
      await expect(page.getByTestId("task-group-today")).toContainText(
        "Disk 7 stor-01 predictive failure",
      );
      await jeda(page);
    });
  });
});
