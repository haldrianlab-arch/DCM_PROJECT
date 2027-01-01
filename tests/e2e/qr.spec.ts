import { readFile } from "node:fs/promises";

import { expect, test, type Page } from "@playwright/test";

import { ANDI, JOKO, login, PASSWORD, RINA, SARI } from "./helpers";
import { jeda } from "./pace";

/**
 * E2E QR (US-QR-01, US-QR-02, US-DEV-04 AC1; keputusan PR 12). "Memindai" = membuka URL yang
 * tersimpan di QR, `/a/<asset tag>`, persis yang dilakukan kamera HP. Isi QR sendiri diuji unit
 * (`qr-label.test.ts`). Device demo srv-web-01 (DCM-0001) hanya dibaca, tidak diubah, agar
 * hitungan data demo di spec lain tidak bergeser; ganti nama (AC3) diuji di tes integrasi.
 */

test.skip(!PASSWORD, "SEED_PASSWORD kosong: jalankan pnpm db:seed dan isi .env.local.");

test.afterEach(async ({ page }) => {
  if (page.url() !== "about:blank") await page.waitForTimeout(500);
});

const DEVICE_URL = /\/devices\/[0-9a-f-]{36}$/;

async function fillLogin(page: Page, email: string) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Masuk" }).click();
}

/** Seksi Label QR: tab Ringkasan di desktop, blok Detail (buka-tutup) di HP. */
async function labelImage(page: Page, isMobile: boolean) {
  if (isMobile) await page.getByRole("button", { name: "Detail", exact: true }).click();
  const image = page.getByRole("img", { name: "Label QR DCM-0001" });
  await expect(image).toBeVisible();
  // Gambar benar-benar termuat dari route (bukan ikon gambar rusak).
  await expect
    .poll(() => image.evaluate((el) => (el as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  return image;
}

test.describe("US-QR-02 pindai QR", () => {
  test("AC2: belum login → login → kembali ke device yang dipindai", async ({ page }) => {
    await page.goto("/a/DCM-0001");
    await expect(page).toHaveURL("/login?next=%2Fa%2FDCM-0001");
    await jeda(page);
    await fillLogin(page, RINA);
    await expect(page).toHaveURL(DEVICE_URL, { timeout: 30_000 });
    await expect(page.getByRole("heading", { level: 1, name: "srv-web-01" })).toBeVisible();
    await expect(page.getByTestId("device-identity")).toContainText("DCM-0001");
  });

  test("AC1: sudah login → pindai → detail device (huruf kecil dari pemindai diterima)", async ({
    page,
  }) => {
    await login(page, JOKO);
    await page.goto("/a/dcm-0001");
    await expect(page).toHaveURL(DEVICE_URL, { timeout: 30_000 });
    await expect(page.getByRole("heading", { level: 1, name: "srv-web-01" })).toBeVisible();
    await jeda(page);
  });

  test("HAL-30: asset tag tidak terdaftar", async ({ page }) => {
    await login(page, SARI);
    const response = await page.goto("/a/DCM-9999");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Halaman tidak ditemukan" })).toBeVisible();
    await expect(page.getByText("Asset tag DCM-9999 tidak terdaftar.")).toBeVisible();
    await jeda(page);
  });

  test("?next= ke situs lain diabaikan: setelah login tetap di aplikasi", async ({
    page,
    baseURL,
  }) => {
    const host = new URL(baseURL ?? "http://localhost:3000").host;
    for (const [next, email, home] of [
      ["https://evil.example/a/DCM-0001", RINA, "/my-tasks"],
      ["//evil.example/a/DCM-0001", ANDI, "/dashboard"],
    ] as const) {
      await page.context().clearCookies();
      await page.goto(`/login?next=${encodeURIComponent(next)}`);
      await fillLogin(page, email);
      await expect(page).toHaveURL(home, { timeout: 30_000 });
      expect(new URL(page.url()).host).toBe(host);
    }
  });
});

test.describe("US-QR-01 label QR di detail device", () => {
  test("Admin melihat label dan mengunduh label-DCM-0001.svg; Viewer tanpa tombol", async ({
    page,
    isMobile,
  }) => {
    test.setTimeout(90_000);

    await test.step("Admin: label tampil dan Unduh label menghasilkan berkas SVG", async () => {
      await login(page, ANDI);
      await page.goto("/a/DCM-0001");
      await expect(page.getByRole("heading", { level: 1, name: "srv-web-01" })).toBeVisible({
        timeout: 30_000,
      });
      await labelImage(page, isMobile);
      await jeda(page);

      const downloading = page.waitForEvent("download");
      await page.getByRole("link", { name: "Unduh label" }).click();
      const download = await downloading;
      expect(download.suggestedFilename()).toBe("label-DCM-0001.svg");
      const svg = await readFile(await download.path(), "utf8");
      expect(svg).toContain('width="63.5mm"');
      expect(svg).toContain(">DCM-0001</text>");
      expect(svg).toContain(">srv-web-01</text>");
      expect(svg).toContain(">SIRAMA</text>");
      await jeda(page);
    });

    await test.step("Viewer: label tampil, tanpa Unduh label", async () => {
      await page.context().clearCookies();
      await login(page, SARI);
      await page.goto("/a/DCM-0001");
      await expect(page.getByRole("heading", { level: 1, name: "srv-web-01" })).toBeVisible({
        timeout: 30_000,
      });
      await labelImage(page, isMobile);
      await expect(page.getByRole("link", { name: "Unduh label" })).toHaveCount(0);
      await jeda(page);
    });
  });
});
