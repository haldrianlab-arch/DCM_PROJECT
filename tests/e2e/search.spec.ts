import { expect, test } from "@playwright/test";

import { ANDI, login, PASSWORD, RINA } from "./helpers";
import { jeda } from "./pace";

/**
 * E2E pencarian device (KOM-31, HAL-04; US-SRCH-01 AC1) terhadap data demo, baca saja.
 * Desktop: kolom cari di header dengan Ctrl K. HP: tombol Cari di bar bawah membuka HAL-04.
 */
test.skip(!PASSWORD, "SEED_PASSWORD kosong: jalankan pnpm db:seed dan isi .env.local.");

test.afterEach(async ({ page }) => {
  if (page.url() !== "about:blank") await page.waitForTimeout(500);
});

test.describe("US-SRCH-01 pencarian device", () => {
  test("AC1 desktop: Ctrl K, ketik sebagian nama → hasil beserta lokasi; Enter membuka HAL-04; pilih hasil membuka device", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Kolom cari header hanya di desktop; HP diuji lewat tombol Cari.");
    await login(page, ANDI);
    await page.goto("/devices");
    await expect(page.getByRole("heading", { level: 1, name: "Device" })).toBeVisible();

    const box = page.getByRole("combobox", { name: "Cari device" });
    await page.keyboard.press("Control+k");
    await expect(box).toBeFocused();
    await box.pressSequentially("srv-db", { delay: 50 });
    const results = page.getByRole("listbox", { name: "Hasil pencarian device" });
    await expect(results.getByRole("option")).toHaveCount(2);
    await expect(results.getByRole("option").first()).toContainText("srv-db-01");
    await expect(results.getByRole("option").first()).toContainText("RK-A01 · U38");
    // Data demo PR 10: srv-db-01 punya WO Dikerjakan (WO-0010), jadi berstatus Maintenance.
    await expect(results.getByRole("option").first()).toContainText("Maintenance");
    await expect(results.getByRole("option").nth(1)).toContainText("Aktif");
    await expect(page.getByText("Tekan Enter untuk melihat semua hasil")).toBeVisible();
    await jeda(page, 1500);

    await box.press("Enter");
    await expect(page).toHaveURL("/search?q=srv-db");
    await expect(page.getByText("2 device", { exact: true })).toBeVisible();
    await jeda(page);

    await page.keyboard.press("Control+k");
    await box.fill("srv-db-02");
    await expect(results.getByRole("option")).toHaveCount(1);
    await box.press("ArrowDown");
    await box.press("Enter");
    await expect(page.getByRole("heading", { level: 1, name: "srv-db-02" })).toBeVisible();
    await jeda(page);
  });

  test("AC1 HP dan desktop: halaman Pencarian mencari asset tag dan menampilkan lokasinya", async ({
    page,
    isMobile,
  }) => {
    await login(page, RINA);
    if (isMobile) {
      await page
        .getByRole("navigation", { name: "Navigasi bawah" })
        .getByRole("link", { name: "Cari" })
        .click();
    } else {
      await page.goto("/search");
    }
    await expect(page).toHaveURL(/\/search/);
    const box = page
      .getByRole("searchbox", { name: "Cari device" })
      .filter({ visible: true })
      .last();
    await expect(page.getByText("Ketik nama, asset tag, atau serial number device.")).toBeVisible();
    await expect(box).toBeFocused();
    await box.pressSequentially("dcm-0001", { delay: 50 });
    await expect(page).toHaveURL("/search?q=dcm-0001");
    const list = page.getByRole("list", { name: "Hasil pencarian" });
    await expect(list.getByRole("link")).toHaveCount(1);
    await expect(list).toContainText("DCM-0001");
    await jeda(page);

    await box.fill("tidak-ada-device-ini");
    await expect(page.getByText("Tidak ada device yang cocok.")).toBeVisible();
    await box.fill("srv-web-01");
    await expect(list.getByRole("link")).toHaveCount(1);
    await list.getByRole("link").click();
    await expect(page.getByRole("heading", { level: 1, name: "srv-web-01" })).toBeVisible();
    await jeda(page);
  });
});
