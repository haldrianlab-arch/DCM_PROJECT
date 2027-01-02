import { expect, test, type Page } from "@playwright/test";

import { monthTitle, shiftMonth } from "@/domain/calendar";
import { todayWIB } from "@/domain/dates";
import { login, PASSWORD, SARI } from "./helpers";
import { jeda } from "./pace";

/**
 * E2E HAL-19 Kalender (US-CAL-01, rencana PR 16). Hanya membaca data demo. Desktop menampilkan
 * grid bulan; HP menampilkan agenda per tanggal (keputusan PR 16, P2).
 */
test.skip(!PASSWORD, "SEED_PASSWORD kosong: jalankan pnpm db:seed dan isi .env.local.");

const thisMonth = todayWIB().slice(0, 7);

const calendarOf = (page: Page, isMobile: boolean) =>
  isMobile
    ? page.getByLabel("Agenda bulan ini")
    : page.getByRole("grid", { name: "Kalender bulanan" });

test.describe("US-CAL-01 kalender maintenance", () => {
  test("AC1, AC2: Sari melihat WO berwarna status dan tenggat plan terjadwal otomatis", async ({
    page,
    isMobile,
  }) => {
    test.setTimeout(90_000);
    await login(page, SARI);
    await page.goto("/calendar");
    await expect(
      page.getByRole("heading", { name: monthTitle(thisMonth), exact: true }),
    ).toBeVisible({
      timeout: 30_000,
    });
    const calendar = calendarOf(page, isMobile);

    await test.step("AC1: WO bulan ini tampil dan membuka detail WO", async () => {
      const woLink = calendar.locator('a[href^="/work-orders/"]').first();
      await expect(woLink).toBeVisible();
      await expect(page.getByText("Work order, warna sesuai status")).toBeVisible();
      await jeda(page);
    });

    await test.step("AC2: tenggat plan bergaris putus-putus tampil dalam 6 bulan ke depan", async () => {
      let month = thisMonth;
      for (let i = 0; i < 6; i++) {
        if ((await calendar.locator('a[href^="/maintenance-plans/"]').count()) > 0) break;
        month = shiftMonth(month, 1);
        await page.getByRole("link", { name: "Bulan berikutnya" }).click();
        await expect(
          page.getByRole("heading", { name: monthTitle(month), exact: true }),
        ).toBeVisible();
      }
      const planLink = calendar.locator('a[href^="/maintenance-plans/"]').first();
      await expect(planLink).toBeVisible();
      await expect(planLink).toHaveAttribute("aria-label", /terjadwal otomatis$/);
      await jeda(page);
      await planLink.click();
      await expect(page).toHaveURL(/\/maintenance-plans\/[0-9a-f-]+$/);
    });
  });

  test("navigasi bulan dan filter Jenis Korektif menyembunyikan tenggat plan", async ({
    page,
    isMobile,
  }) => {
    await login(page, SARI);
    await page.goto(`/calendar?month=${shiftMonth(thisMonth, 1)}`);
    await expect(
      page.getByRole("heading", { name: monthTitle(shiftMonth(thisMonth, 1)), exact: true }),
    ).toBeVisible({
      timeout: 30_000,
    });
    await page.getByRole("link", { name: "Bulan sebelumnya" }).click();
    await expect(
      page.getByRole("heading", { name: monthTitle(thisMonth), exact: true }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Bulan berikutnya" }).click();
    await page.getByRole("link", { name: "Hari ini" }).click();
    await expect(
      page.getByRole("heading", { name: monthTitle(thisMonth), exact: true }),
    ).toBeVisible();

    await page.goto("/calendar?type=corrective");
    const calendar = calendarOf(page, isMobile);
    await expect(
      page.getByRole("heading", { name: monthTitle(thisMonth), exact: true }),
    ).toBeVisible();
    await expect(calendar.locator('a[href^="/maintenance-plans/"]')).toHaveCount(0);
    await jeda(page);
  });
});
