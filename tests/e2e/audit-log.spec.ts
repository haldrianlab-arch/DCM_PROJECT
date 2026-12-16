import { expect, test, type Locator, type Page } from "@playwright/test";

import { todayWIB } from "@/domain/dates";
import {
  createTestDevice,
  createTestRack,
  devicePrefix,
  removeDeviceTestData,
} from "./fixtures/devices";
import { createTestUser, removeUserTestData, userPrefix } from "./fixtures/users";
import { ANDI, login, PASSWORD } from "./helpers";
import { jeda } from "./pace";

/**
 * E2E audit log (HAL-27, MOD-09, KOM-45, HAL-10 tab Riwayat; US-AUD-01). Perubahan dibuat pada
 * user dan device uji milik worker ini, lalu dibaca di audit log. Data demo tidak diubah.
 */
test.skip(!PASSWORD, "SEED_PASSWORD kosong: jalankan pnpm db:seed dan isi .env.local.");

test.afterEach(async ({ page }) => {
  if (page.url() !== "about:blank") await page.waitForTimeout(500);
});

test.afterAll(async ({}, info) => {
  await removeUserTestData(userPrefix(info));
  await removeDeviceTestData(devicePrefix(info));
});

const SAVE_TIMEOUT = 20_000;
const toast = (page: Page, text: string) => page.getByText(text, { exact: true });
const visible = (locator: Locator) => locator.filter({ visible: true }).first();

/** Pilih satu nilai di menu filter KOM-18. */
async function pickFilter(page: Page, filter: string, option: string) {
  await page.getByRole("button", { name: filter, exact: true }).click();
  await page.getByRole("menuitemradio", { name: option, exact: true }).click();
}

test.describe("US-AUD-01 audit log (Admin)", () => {
  test("AC1, AC2: perubahan user tercatat; filter jenis objek, pelaku, dan tanggal; MOD-09 menyorot field yang berubah", async ({
    page,
  }, info) => {
    test.setTimeout(150_000);
    const target = await createTestUser(userPrefix(info), PASSWORD);
    const renamed = `${target.name} Baru`;
    await login(page, ANDI);

    await test.step("Admin mengubah nama user uji", async () => {
      await page.goto(`/users/${target.id}/edit`);
      await page.getByLabel("Nama").fill(renamed);
      await jeda(page);
      await page.getByRole("button", { name: "Simpan user" }).click();
      await expect(toast(page, "User tersimpan")).toBeVisible({ timeout: SAVE_TIMEOUT });
    });

    await test.step("AC2: filter jenis objek User, pelaku Andi, dan tanggal hari ini", async () => {
      await page.goto("/audit-log");
      await expect(page.getByRole("heading", { level: 1, name: "Audit log" })).toBeVisible();
      await pickFilter(page, "Jenis objek", "User");
      await expect(page).toHaveURL(/entity=user/);
      await pickFilter(page, "Pelaku", "Andi");
      await expect(page).toHaveURL(/actor=/);
      const today = todayWIB();
      await page.getByLabel("Dari").fill(today);
      await expect(page).toHaveURL(new RegExp(`from=${today}`));
      await page.getByLabel("Sampai").fill(today);
      await expect(page).toHaveURL(new RegExp(`to=${today}`));
      await expect(page.getByRole("list", { name: "Filter aktif" })).toContainText(
        "Jenis objek: User",
      );
      await jeda(page);
    });

    await test.step("AC1: baris berisi pelaku, aksi, jenis, dan nama objek; MOD-09 Sebelum/Sesudah", async () => {
      const row = page.getByRole("row", { name: new RegExp(renamed) });
      await expect(row).toContainText("Andi");
      await expect(row).toContainText("Ubah");
      await expect(row).toContainText("User");
      await row.getByRole("button").click();
      const panel = page.getByRole("dialog", { name: "Detail audit" });
      await expect(panel).toBeVisible();
      await expect(panel.getByTestId("audit-detail")).toContainText("Andi · Ubah");
      await expect(panel.getByRole("link", { name: renamed })).toBeVisible();
      const first = panel.getByRole("row").nth(1);
      await expect(first).toHaveAttribute("data-changed", "true");
      await expect(first).toContainText("Nama");
      await expect(first).toContainText(target.name);
      await expect(first).toContainText(renamed);
      await jeda(page, 1500);
      await page.keyboard.press("Escape");
      await expect(panel).toHaveCount(0);
    });

    await test.step("AC3: tidak ada aksi ubah atau hapus di audit log", async () => {
      // Tombol waktu di tiap baris memuat kata "Ubah" sebagai aksi tercatat, jadi cocokkan utuh.
      await expect(page.getByRole("button", { name: /^(Ubah|Hapus)$/ })).toHaveCount(0);
      await expect(page.getByRole("button", { name: /^Aksi / })).toHaveCount(0);
    });
  });

  test("AC4: riwayat perubahan di detail device (tab Riwayat desktop, blok Riwayat HP)", async ({
    page,
    isMobile,
  }, info) => {
    test.setTimeout(150_000);
    const prefix = devicePrefix(info);
    const rack = await createTestRack(prefix);
    const device = await createTestDevice(prefix, { roomId: rack.roomId });
    await login(page, ANDI);
    await page.goto(`/devices/${device.id}`);
    await expect(page.getByRole("heading", { level: 1, name: device.name })).toBeVisible();

    await test.step("Admin memindahkan device uji ke stok", async () => {
      await page.getByRole("button", { name: `Aksi lain untuk ${device.name}` }).click();
      await page.getByRole("menuitem", { name: "Pindah ke stok" }).click();
      const dialog = page.getByRole("alertdialog", { name: `Pindahkan ${device.name} ke stok?` });
      await jeda(page);
      await dialog.getByRole("button", { name: "Pindahkan ke stok" }).click();
      await expect(toast(page, "Device dipindahkan ke stok")).toBeVisible({
        timeout: SAVE_TIMEOUT,
      });
    });

    await test.step("Riwayat berisi perubahan itu; MOD-09 menunjukkan status Aktif → Stok", async () => {
      // Pilih menurut proyek, bukan isVisible(): setelah toast halaman dimuat ulang, sehingga tab
      // desktop bisa sesaat belum tampil dan tes salah memilih tombol HP.
      if (isMobile) await page.getByRole("button", { name: /^Riwayat/ }).click();
      else await page.getByRole("tab", { name: /Riwayat/ }).click();
      const table = visible(page.getByRole("table", { name: "Riwayat device" }));
      const row = table.getByRole("row").nth(1);
      await expect(row).toContainText("Andi");
      await expect(row).toContainText("Ubah");
      await jeda(page);
      await row.getByRole("button").click();
      const panel = page.getByRole("dialog", { name: "Detail audit" });
      const status = panel.getByRole("row", { name: /^Status/ });
      await expect(status).toHaveAttribute("data-changed", "true");
      await expect(status).toContainText("Aktif");
      await expect(status).toContainText("Stok");
      await jeda(page, 1500);
    });
  });
});
