import { expect, test, type Locator, type Page } from "@playwright/test";

import { addDays, todayWIB } from "@/domain/dates";
import { createTestDevice, createTestRack, removeDeviceTestData } from "./fixtures/devices";
import { createTestPlan, planPrefix } from "./fixtures/plans";
import { ANDI, login, PASSWORD, RINA, SARI } from "./helpers";
import { jeda } from "./pace";

/**
 * E2E maintenance plan (HAL-16, HAL-17, HAL-18, tab Maintenance HAL-10, KOM-36, KOM-38, MOD-06;
 * US-MP-01, US-IMP-02 AC3, US-AUTH-03). Setiap tes memakai device uji sendiri; nama data uji
 * memuat nama proyek dan nomor worker, dan setiap worker hanya membersihkan datanya sendiri.
 * 19 plan demo hanya dibaca. `jeda()` memperlambat langkah penting saat `pnpm test:evidence`.
 */
test.skip(!PASSWORD, "SEED_PASSWORD kosong: jalankan pnpm db:seed dan isi .env.local.");

test.afterEach(async ({ page }) => {
  if (page.url() !== "about:blank") await page.waitForTimeout(500);
});

test.afterAll(async ({}, info) => {
  await removeDeviceTestData(planPrefix(info));
});

/** Simpan plan mengunci device dan menulis checklist ke Neon; bisa beberapa detik. */
const SAVE_TIMEOUT = 20_000;

const toast = (page: Page, text: string) => page.getByText(text, { exact: true });
/** Desktop memakai tab, HP memakai blok buka-tutup: ambil yang tampil saja. */
const visible = (locator: Locator) => locator.filter({ visible: true }).first();

/** Device Aktif uji (server, kategori IT) di rack uji milik worker ini. */
async function testDevice(info: Parameters<typeof planPrefix>[0]) {
  const prefix = planPrefix(info);
  const rack = await createTestRack(prefix);
  return createTestDevice(prefix, {
    roomId: rack.roomId,
    rackId: rack.id,
    face: "front",
    positionU: 10,
  });
}

async function openMenu(page: Page, title: string, item: string) {
  await page.getByRole("button", { name: `Aksi lain untuk ${title}` }).click();
  await page.getByRole("menuitem", { name: item }).click();
}

const checklistRow = (page: Page, index: number) => page.getByTestId("checklist-row").nth(index);

test.describe("US-MP-01 maintenance plan (Admin)", () => {
  test("AC1, AC5, US-IMP-02 AC3: dari tab Maintenance device, panel dampak tampil, teknisi tersaring, checklist disusun, lalu tersimpan", async ({
    page,
  }, info) => {
    test.setTimeout(150_000);
    const device = await testDevice(info);
    const title = `${planPrefix(info)}Cek fisik ${Date.now().toString(36)}`;
    await login(page, ANDI);

    await test.step("Tab Maintenance device masih kosong → Tambah maintenance plan", async () => {
      await page.goto(`/devices/${device.id}?tab=maintenance`);
      await expect(
        visible(page.getByText("Belum ada maintenance plan aktif untuk device ini.")),
      ).toBeVisible();
      await visible(page.getByRole("link", { name: "Tambah maintenance plan" })).click();
      await expect(
        page.getByRole("heading", { level: 1, name: "Tambah maintenance plan" }),
      ).toBeVisible();
    });

    await test.step("US-IMP-02 AC3: device terisi dan panel dampak tampil", async () => {
      await expect(page.getByRole("combobox", { name: "Device", exact: true })).toHaveText(
        device.name,
      );
      await expect(page.getByTestId("impact-panel")).toContainText("Tidak ada device terhubung.");
      await jeda(page);
    });

    await test.step("AC5, BR-12: teknisi tersaring sesuai kategori IT (Rina ada, Joko tidak)", async () => {
      await page.getByRole("textbox", { name: "Judul" }).fill(title);
      await page.getByRole("textbox", { name: "Interval", exact: true }).fill("3");
      await page.getByLabel("Tenggat pertama").fill(addDays(todayWIB(), 10));
      await expect(
        page.getByText(/Device kategori IT: menampilkan teknisi IT dan Keduanya\./),
      ).toBeVisible();
      await page.getByRole("combobox", { name: "Teknisi bawaan (opsional)" }).click();
      await expect(page.getByRole("option", { name: /^Rina/ })).toBeVisible();
      await expect(page.getByRole("option", { name: /^Joko/ })).toHaveCount(0);
      await jeda(page);
      await page.getByRole("option", { name: /^Rina/ }).click();
    });

    await test.step("KOM-38: tambah, naikkan, dan hapus item checklist", async () => {
      await page.getByRole("textbox", { name: "Item checklist 1" }).fill("Langkah A");
      await page.getByRole("button", { name: "Tambah item" }).click();
      await expect(page.getByRole("textbox", { name: "Item checklist 2" })).toBeFocused();
      await page.getByRole("textbox", { name: "Item checklist 2" }).fill("Langkah B");
      await page.getByRole("button", { name: "Tambah item" }).click();
      await page.getByRole("textbox", { name: "Item checklist 3" }).fill("Langkah C");
      await checklistRow(page, 2).getByRole("button", { name: "Naikkan item" }).click();
      await checklistRow(page, 0).getByRole("button", { name: "Hapus item" }).click();
      await expect(page.getByRole("textbox", { name: "Item checklist 1" })).toHaveValue(
        "Langkah C",
      );
      await expect(page.getByRole("textbox", { name: "Item checklist 2" })).toHaveValue(
        "Langkah B",
      );
      await jeda(page);
    });

    await test.step("AC1: Simpan → HAL-18 dengan status Aktif, interval, teknisi, dan checklist", async () => {
      await page.getByRole("button", { name: "Simpan maintenance plan" }).click();
      await expect(toast(page, "Maintenance plan tersimpan")).toBeVisible({
        timeout: SAVE_TIMEOUT,
      });
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
      await expect(page.getByTestId("plan-status")).toHaveText("Aktif");
      await expect(page.getByText("setiap 3 bulan")).toBeVisible();
      await expect(page.getByRole("link", { name: device.name })).toBeVisible();
      await expect(
        page.getByRole("region", { name: "Checklist" }).getByRole("listitem"),
      ).toHaveText(["Langkah C", "Langkah B"]);
      await expect(page.getByText("Belum ada work order dari maintenance plan ini.")).toBeVisible();
      await jeda(page);
    });

    await test.step("Plan tampil di HAL-16 dan di tab Maintenance device", async () => {
      await page.goto(`/maintenance-plans?q=${encodeURIComponent(title)}`);
      const row = page.getByRole("row", { name: new RegExp(device.name) });
      await expect(row).toContainText("setiap 3 bulan");
      await expect(row).toContainText("Rina");
      await expect(row).toContainText("Aktif");
      await page.goto(`/devices/${device.id}?tab=maintenance`);
      await expect(visible(page.getByRole("link", { name: title }))).toBeVisible();
      await jeda(page);
    });
  });

  test("Validasi HAL-17: device Stok tidak ditawarkan, checklist kosong dan tenggat kemarin ditolak", async ({
    page,
  }, info) => {
    test.setTimeout(120_000);
    const device = await testDevice(info);
    await login(page, ANDI);
    await page.goto("/maintenance-plans/new");
    await expect(
      page.getByRole("heading", { level: 1, name: "Tambah maintenance plan" }),
    ).toBeVisible();

    await test.step("BR-16: device Stok/Pensiun disembunyikan; teknisi menunggu device", async () => {
      await expect(
        page.getByText(/device disembunyikan: berstatus Stok atau Pensiun\./),
      ).toBeVisible();
      await expect(
        page.getByRole("combobox", { name: "Teknisi bawaan (opsional)" }),
      ).toBeDisabled();
      await expect(page.getByText("Pilih device terlebih dahulu.")).toBeVisible();
      await page.getByRole("combobox", { name: "Device", exact: true }).click();
      await page.getByPlaceholder("Cari device").fill("srv-app-03");
      await expect(page.getByText("Tidak ada yang cocok.")).toBeVisible();
      await page.getByPlaceholder("Cari device").fill(device.name);
      await page.getByRole("option", { name: new RegExp(device.name) }).click();
      await expect(page.getByTestId("impact-panel")).toBeVisible();
      await jeda(page);
    });

    await test.step("Checklist minimal satu item", async () => {
      await page.getByRole("textbox", { name: "Judul" }).fill(`${planPrefix(info)}validasi`);
      await page.getByRole("textbox", { name: "Interval", exact: true }).fill("2");
      await page.getByRole("radio", { name: "Minggu" }).click();
      await page.getByLabel("Tenggat pertama").fill(addDays(todayWIB(), -1));
      await checklistRow(page, 0).getByRole("button", { name: "Hapus item" }).click();
      await page.getByRole("button", { name: "Simpan maintenance plan" }).click();
      await expect(page.getByText("Tambahkan minimal satu item checklist.")).toBeVisible();
      await jeda(page);
    });

    await test.step("P3: tenggat sebelum hari ini ditolak", async () => {
      await page.getByRole("button", { name: "Tambah item" }).click();
      await page.getByRole("textbox", { name: "Item checklist 1" }).fill("Cek fisik");
      await page.getByRole("button", { name: "Simpan maintenance plan" }).click();
      await expect(page.getByText("Tenggat tidak boleh sebelum hari ini.")).toBeVisible();
      await expect(page).toHaveURL(/\/maintenance-plans\/new/);
      await jeda(page);
    });
  });

  test("Ubah (P2): Simpan nonaktif sampai berubah, device tetap; tenggat terkunci selama ada WO terbuka", async ({
    page,
  }, info) => {
    test.setTimeout(120_000);
    const device = await testDevice(info);
    const plan = await createTestPlan(planPrefix(info), device.id);
    const locked = await createTestPlan(planPrefix(info), device.id, {
      withWorkOrder: "scheduled",
    });
    await login(page, ANDI);

    await test.step("Mode ubah: device sebagai teks tetap, label Tenggat berikutnya", async () => {
      await page.goto(`/maintenance-plans/${plan.id}/edit`);
      await expect(
        page.getByRole("heading", { level: 1, name: "Ubah maintenance plan" }),
      ).toBeVisible();
      await expect(page.getByTestId("plan-device")).toContainText(device.name);
      await expect(
        page.getByText("Device tidak dapat diganti. Buat maintenance plan baru untuk device lain."),
      ).toBeVisible();
      await expect(page.getByLabel("Tenggat berikutnya")).toBeVisible();
      await expect(page.getByRole("button", { name: "Simpan maintenance plan" })).toBeDisabled();
      await jeda(page);
    });

    await test.step("Interval diubah → Simpan aktif → HAL-18 menampilkan interval baru", async () => {
      await page.getByRole("textbox", { name: "Interval", exact: true }).fill("6");
      await expect(page.getByRole("button", { name: "Simpan maintenance plan" })).toBeEnabled();
      await jeda(page);
      await page.getByRole("button", { name: "Simpan maintenance plan" }).click();
      await expect(toast(page, "Maintenance plan tersimpan")).toBeVisible({
        timeout: SAVE_TIMEOUT,
      });
      await expect(page).toHaveURL(new RegExp(`/maintenance-plans/${plan.id}$`));
      await expect(page.getByText("setiap 6 bulan")).toBeVisible();
      await jeda(page);
    });

    await test.step("P2: plan dengan WO terbuka → tenggat tampil sebagai teks dengan keterangan", async () => {
      await page.goto(`/maintenance-plans/${locked.id}/edit`);
      await expect(page.getByTestId("plan-due-locked")).toBeVisible();
      await expect(
        page.getByText(
          `Tenggat berikutnya dihitung ulang saat ${locked.woNumber} selesai atau dibatalkan.`,
        ),
      ).toBeVisible();
      await jeda(page);
    });
  });

  test("AC3, AC4: Nonaktifkan, Aktifkan, Hapus (MOD-06); plan dengan WO → varian informasi", async ({
    page,
  }, info) => {
    test.setTimeout(150_000);
    const device = await testDevice(info);
    const plan = await createTestPlan(planPrefix(info), device.id);
    const withHistory = await createTestPlan(planPrefix(info), device.id, {
      withWorkOrder: "done",
    });
    await login(page, ANDI);
    await page.goto(`/maintenance-plans/${plan.id}`);
    await expect(page.getByRole("heading", { level: 1, name: plan.title })).toBeVisible();

    await test.step("AC3: Nonaktifkan → status Nonaktif", async () => {
      await openMenu(page, plan.title, "Nonaktifkan");
      const dialog = page.getByRole("alertdialog", { name: `Nonaktifkan ${plan.title}?` });
      await expect(dialog).toContainText("Tidak ada WO baru yang dibuat.");
      await jeda(page);
      await dialog.getByRole("button", { name: "Nonaktifkan" }).click();
      await expect(toast(page, "Maintenance plan dinonaktifkan")).toBeVisible({
        timeout: SAVE_TIMEOUT,
      });
      await expect(page.getByTestId("plan-status")).toHaveText("Nonaktif");
      await jeda(page);
    });

    await test.step("AC3: Aktifkan → status Aktif", async () => {
      await openMenu(page, plan.title, "Aktifkan");
      const dialog = page.getByRole("alertdialog", { name: `Aktifkan ${plan.title}?` });
      await expect(dialog).toContainText(
        "WO preventif dibuat otomatis 7 hari sebelum tenggat berikutnya",
      );
      await jeda(page);
      await dialog.getByRole("button", { name: "Aktifkan" }).click();
      await expect(toast(page, "Maintenance plan diaktifkan")).toBeVisible({
        timeout: SAVE_TIMEOUT,
      });
      await expect(page.getByTestId("plan-status")).toHaveText("Aktif");
    });

    await test.step("AC4: Hapus plan tanpa WO → kembali ke daftar", async () => {
      await openMenu(page, plan.title, "Hapus");
      const dialog = page.getByRole("alertdialog", { name: `Hapus ${plan.title}?` });
      await expect(dialog).toContainText(
        "Maintenance plan dan 1 item checklist-nya dihapus permanen.",
      );
      await jeda(page);
      await dialog.getByRole("button", { name: "Hapus" }).click();
      await expect(toast(page, "Maintenance plan dihapus")).toBeVisible({ timeout: SAVE_TIMEOUT });
      await expect(page).toHaveURL(/\/maintenance-plans$/);
      await jeda(page);
    });

    await test.step("AC4, BR-14: plan dengan riwayat WO → varian informasi, saran menonaktifkan", async () => {
      await page.goto(`/maintenance-plans/${withHistory.id}`);
      await expect(page.getByRole("cell", { name: withHistory.woNumber! })).toBeVisible();
      await openMenu(page, withHistory.title, "Hapus");
      const dialog = page.getByRole("alertdialog", {
        name: `${withHistory.title} tidak dapat dihapus`,
      });
      await expect(dialog).toContainText("Maintenance plan ini punya 1 work order. Nonaktifkan");
      await jeda(page);
      await dialog.getByRole("button", { name: "Mengerti" }).click();
      await expect(page.getByRole("heading", { level: 1, name: withHistory.title })).toBeVisible();
    });
  });
});

test.describe("HAL-16 menu baris (Admin, tinjauan preview PR 9)", () => {
  test("AC3, AC4: Nonaktifkan dan Hapus dari menu titik tiga di daftar, tetap di daftar", async ({
    page,
  }, info) => {
    test.setTimeout(120_000);
    const device = await testDevice(info);
    const plan = await createTestPlan(planPrefix(info), device.id);
    await login(page, ANDI);
    await page.goto(`/maintenance-plans?q=${encodeURIComponent(plan.title)}`);
    const row = page.getByRole("row", { name: new RegExp(`^${plan.title}`) });
    await expect(row).toContainText("Aktif");
    const rowMenu = async (item: string) => {
      await row.getByRole("button", { name: `Aksi untuk ${plan.title}` }).click();
      await page.getByRole("menuitem", { name: item }).click();
    };

    await test.step("AC3: Nonaktifkan dari baris", async () => {
      await rowMenu("Nonaktifkan");
      const dialog = page.getByRole("alertdialog", { name: `Nonaktifkan ${plan.title}?` });
      await expect(dialog).toContainText("Tidak ada WO baru yang dibuat.");
      await jeda(page);
      await dialog.getByRole("button", { name: "Nonaktifkan" }).click();
      await expect(toast(page, "Maintenance plan dinonaktifkan")).toBeVisible({
        timeout: SAVE_TIMEOUT,
      });
      await expect(row).toContainText("Nonaktif");
      await jeda(page);
    });

    await test.step("AC4: Hapus dari baris, daftar dimuat ulang", async () => {
      await rowMenu("Hapus");
      const dialog = page.getByRole("alertdialog", { name: `Hapus ${plan.title}?` });
      await expect(dialog).toContainText(
        "Maintenance plan dan 1 item checklist-nya dihapus permanen.",
      );
      await jeda(page);
      await dialog.getByRole("button", { name: "Hapus" }).click();
      await expect(toast(page, "Maintenance plan dihapus")).toBeVisible({ timeout: SAVE_TIMEOUT });
      await expect(page.getByText("Tidak ada maintenance plan yang cocok.")).toBeVisible();
      await expect(page).toHaveURL(/\/maintenance-plans\?q=/);
      await jeda(page);
    });
  });
});

test.describe("US-AUTH-03: Viewer dan Teknisi hanya melihat", () => {
  for (const email of [SARI, RINA]) {
    test(`${email}: daftar dan detail tanpa tombol Admin; form → Akses ditolak`, async ({
      page,
    }) => {
      test.setTimeout(90_000);
      await login(page, email);
      await page.goto("/maintenance-plans?q=baterai");
      await expect(page.getByRole("heading", { level: 1, name: "Maintenance plan" })).toBeVisible();
      await expect(page.getByRole("link", { name: "Tambah maintenance plan" })).toHaveCount(0);
      await expect(page.getByRole("button", { name: /^Aksi untuk/ })).toHaveCount(0);
      await page.getByRole("link", { name: "Cek baterai ups-01" }).click();
      // Batas 30 detik: server dev lokal mengompilasi HAL-18 saat pertama dibuka.
      await expect(page.getByRole("heading", { level: 1, name: "Cek baterai ups-01" })).toBeVisible(
        { timeout: 30_000 },
      );
      await expect(page.getByRole("link", { name: "Ubah" })).toHaveCount(0);
      await expect(page.getByRole("button", { name: /Aksi lain/ })).toHaveCount(0);
      await jeda(page);
      await page.goto("/maintenance-plans/new");
      await expect(page.getByRole("heading", { name: "Akses ditolak" })).toBeVisible({
        timeout: 30_000,
      });
    });
  }
});
