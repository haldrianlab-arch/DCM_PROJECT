import { expect, test, type Page } from "@playwright/test";

import { ANDI, login, PASSWORD, SARI } from "./helpers";
import { jeda } from "./pace";

/**
 * E2E Dashboard (US-DASH-01 AC1-AC3, NFR-02; keputusan PR 13). Data demo hanya dibaca. Angka
 * tidak dibandingkan persis karena spec lain menambah device uji bersamaan (di site uji sendiri);
 * angka pasti diuji di `dashboard-queries.test.ts`. Peta room bawaan tetap Gedung A karena room
 * itu punya rack terbanyak dan pilihan room diingat per browser (cookie), bukan per akun.
 */

test.skip(!PASSWORD, "SEED_PASSWORD kosong: jalankan pnpm db:seed dan isi .env.local.");

test.afterEach(async ({ page }) => {
  if (page.url() !== "about:blank") await page.waitForTimeout(500);
});

const GEDUNG_A = "Ruang Server Gedung A · 4 rack";
const GEDUNG_B = "Ruang Server Gedung B · 0 rack";

// Navigasi pertama ke halaman tujuan bisa menunggu kompilasi server dev dan latensi Neon saat
// banyak worker berjalan (pola yang sama dengan catalog.spec dan qr.spec).
const NAV = { timeout: 15_000 };

async function openDashboard(page: Page, email: string) {
  await login(page, email);
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  await expect(page.getByTestId("room-map-content")).toBeVisible({ timeout: 30_000 });
}

async function top(page: Page, name: string) {
  const box = await page.getByRole("heading", { level: 2, name, exact: true }).boundingBox();
  return box?.y ?? -1;
}

test.describe("US-DASH-01 dashboard", () => {
  test("AC1, AC2: lencana status membuka daftar device terfilter; rack di peta membuka detail rack", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await openDashboard(page, ANDI);

    const summary = page.getByTestId("status-summary");
    for (const label of ["Aktif", "Maintenance", "Stok", "Pensiun"]) {
      await expect(summary).toContainText(label);
    }
    await jeda(page);
    await summary.getByRole("link", { name: /Maintenance/ }).click();
    await expect(page).toHaveURL("/devices?status=maintenance", NAV);
    await expect(page.getByRole("row", { name: /srv-db-01/ })).toBeVisible();
    await jeda(page);

    await page.goBack();
    const map = page.getByTestId("room-map-content");
    await expect(map).toHaveAttribute("data-room", "Ruang Server Gedung A");
    await expect(map.getByTestId("room-map-rack")).toHaveCount(4);
    await expect(map.getByRole("link", { name: /^RK-A01: utilisasi \d+%/ })).toContainText(/kW/);
    await map.getByRole("link", { name: /^RK-A01:/ }).click();
    await expect(page).toHaveURL(/\/racks\/[0-9a-f-]{36}$/, NAV);
    await expect(page.getByRole("heading", { level: 1, name: "RK-A01" })).toBeVisible();
    await jeda(page);
  });

  test("AC3: ganti room tanpa meninggalkan dashboard; pilihan room diingat setelah dimuat ulang", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await openDashboard(page, ANDI);
    const map = page.getByTestId("room-map");
    await expect(map.getByRole("button", { name: GEDUNG_A })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(map.getByText("Tanpa rack")).toBeVisible();
    await jeda(page);

    await map.getByRole("button", { name: GEDUNG_B }).click();
    await expect(map.getByText("Belum ada rack di room ini.")).toBeVisible();
    await expect(map.getByRole("link", { name: "Buka Lokasi" })).toHaveAttribute(
      "href",
      "/locations",
    );
    await expect(page).toHaveURL("/dashboard");
    await jeda(page);

    await page.reload();
    await expect(map.getByRole("button", { name: GEDUNG_B })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(map.getByText("Belum ada rack di room ini.")).toBeVisible();

    await map.getByRole("button", { name: GEDUNG_A }).click();
    await expect(map.getByTestId("room-map-rack")).toHaveCount(4);
    await jeda(page);
  });

  test("AC1, AC2: Perlu perhatian dan Garansi membuka detail; Lihat semua membuka daftar terfilter", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await openDashboard(page, ANDI);

    const overdue = page.getByTestId("attention-overdue");
    await expect(overdue).toContainText("Cek fisik server srv-db-01");
    await expect(overdue.getByTestId("overdue-badge").first()).toBeVisible();
    await expect(page.getByTestId("attention-upcoming")).toContainText(
      "Disk 7 stor-01 predictive failure",
    );
    await jeda(page);
    await overdue.getByRole("link", { name: /Cek fisik server srv-db-01/ }).click();
    await expect(page).toHaveURL(/\/work-orders\/[0-9a-f-]{36}$/, NAV);
    await expect(
      page.getByRole("heading", { level: 1, name: /Cek fisik server srv-db-01/ }),
    ).toBeVisible();

    await page.goBack();
    const attention = page.getByRole("region", { name: "Perlu perhatian" });
    await attention.getByRole("link", { name: "Lihat semua" }).click();
    await expect(page).toHaveURL("/work-orders?due=week", NAV);
    await expect(page.getByRole("list", { name: "Filter aktif" })).toContainText("7 hari ke depan");
    await expect(page.getByRole("row", { name: /Cek fisik server srv-db-01/ })).toBeVisible();
    await jeda(page);

    await page.goBack();
    const warranty = page.getByRole("region", { name: "Garansi" });
    await expect(warranty.getByTestId("warranty-item").first()).toContainText("srv-db-01");
    await expect(warranty).toContainText("Garansi habis");
    await expect(warranty).toContainText("Garansi segera habis");
    await warranty.getByRole("link", { name: /srv-db-01/ }).click();
    await expect(page).toHaveURL(/\/devices\/[0-9a-f-]{36}$/, NAV);
    await expect(page.getByRole("heading", { level: 1, name: "srv-db-01" })).toBeVisible();

    await page.goBack();
    await warranty.getByRole("link", { name: "Lihat semua" }).click();
    await expect(page).toHaveURL("/devices?warranty=attention", NAV);
    await expect(page.getByRole("list", { name: "Filter aktif" })).toContainText(
      "Habis atau segera habis",
    );
    await expect(page.getByRole("row", { name: /srv-app-02/ })).toBeVisible();
    await jeda(page);
  });

  test("P2, NFR-02: Viewer melihat dashboard yang sama; urutan bagian mengikuti desktop atau HP", async ({
    page,
    isMobile,
  }) => {
    test.setTimeout(90_000);
    await openDashboard(page, SARI);
    await expect(page.getByTestId("attention-overdue")).toContainText("Cek fisik server srv-db-01");
    await expect(page.getByTestId("room-map-rack")).toHaveCount(4);

    const status = await top(page, "Device per status");
    const map = await top(page, "Peta room");
    const attention = await top(page, "Perlu perhatian");
    const warranty = await top(page, "Garansi");
    if (isMobile) {
      // HAL-02 HP: Perlu perhatian, ringkasan status, peta room, Garansi.
      expect(attention).toBeLessThan(status);
      expect(status).toBeLessThan(map);
      expect(map).toBeLessThan(warranty);
      // Rack di peta digeser ke samping, tidak turun ke baris berikutnya.
      const racks = page.getByTestId("room-map-rack");
      const first = await racks.first().boundingBox();
      const last = await racks.last().boundingBox();
      expect(last?.y).toBe(first?.y);
    } else {
      // Desktop: status, peta room, lalu Perlu perhatian dan Garansi berdampingan.
      expect(status).toBeLessThan(map);
      expect(map).toBeLessThan(attention);
      expect(warranty).toBe(attention);
    }
    await jeda(page);
  });
});
