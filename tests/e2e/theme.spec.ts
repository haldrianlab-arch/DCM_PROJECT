import { expect, test, type Page } from "@playwright/test";
import { asc } from "drizzle-orm";

import { getDb } from "@/server/db/client";
import { racks } from "@/server/db/schema";
import { ANDI, login, PASSWORD, SARI } from "./helpers";
import { jeda } from "./pace";

/**
 * E2E pilihan tema (US-AUTH-05, rencana PR 17). Tema disimpan di cookie per browser, jadi setiap
 * tes (konteks browser sendiri) mulai dari Terang dan tidak memengaruhi tes lain.
 */
test.skip(!PASSWORD, "SEED_PASSWORD kosong: jalankan pnpm db:seed dan isi .env.local.");

/** Latar halaman (token `canvas`) di tema terang dan gelap, dari tokens.json. */
const LIGHT_CANVAS = "rgb(250, 250, 250)";
const DARK_CANVAS = "rgb(16, 16, 18)";
const WHITE = "rgb(255, 255, 255)";

const canvasOf = (page: Page) =>
  page.locator("body").evaluate((el) => getComputedStyle(el).backgroundColor);

async function chooseFromMenu(page: Page, isMobile: boolean, label: "Terang" | "Gelap") {
  if (isMobile) {
    await page.getByRole("button", { name: "Buka menu" }).click();
    await page
      .getByRole("radiogroup", { name: "Tema" })
      .getByRole("radio", { name: label })
      .click();
    await jeda(page);
    await page.getByRole("button", { name: "Tutup menu" }).click();
  } else {
    await page.getByRole("button", { name: /^Menu user/ }).click();
    await jeda(page);
    await page.getByRole("menuitemradio", { name: label }).click();
  }
}

test.describe("US-AUTH-05 pilihan tema", () => {
  test("AC1, AC3: Sari mulai Terang, memilih Gelap dari menu, tetap Gelap setelah dimuat ulang", async ({
    page,
    isMobile,
  }) => {
    test.setTimeout(90_000);
    await login(page, SARI);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    expect(await canvasOf(page)).toBe(LIGHT_CANVAS);

    await test.step("AC1: memilih Gelap langsung mengganti tampilan tanpa memuat ulang", async () => {
      await chooseFromMenu(page, isMobile, "Gelap");
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
      await expect.poll(() => canvasOf(page)).toBe(DARK_CANVAS);
      await jeda(page);
    });

    await test.step("AC1: tetap Gelap setelah dimuat ulang; Akun saya menandai Gelap", async () => {
      await page.goto("/account");
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
      expect(await canvasOf(page)).toBe(DARK_CANVAS);
      const themes = page.getByRole("region", { name: "Tampilan" }).getByRole("radiogroup", {
        name: "Tema",
      });
      await expect(themes.getByRole("radio", { name: "Gelap" })).toBeChecked();
      await jeda(page);
      await themes.getByRole("radio", { name: "Terang" }).click();
      await expect.poll(() => canvasOf(page)).toBe(LIGHT_CANVAS);
      await page.reload();
      expect(await canvasOf(page)).toBe(LIGHT_CANVAS);
    });
  });

  test("AC2: Ikuti sistem mengikuti pengaturan gelap atau terang sistem operasi", async ({
    page,
  }) => {
    await login(page, SARI);
    await page.goto("/account");
    await page
      .getByRole("region", { name: "Tampilan" })
      .getByRole("radio", { name: "Ikuti sistem" })
      .click();
    await page.emulateMedia({ colorScheme: "dark" });
    await expect.poll(() => canvasOf(page)).toBe(DARK_CANVAS);
    await page.emulateMedia({ colorScheme: "light" });
    await expect.poll(() => canvasOf(page)).toBe(LIGHT_CANVAS);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "system");
  });

  test("AC4: dengan tema Gelap, lembar label tetap putih dan hasil cetak terang", async ({
    page,
    context,
    baseURL,
  }) => {
    const [rack] = await getDb()
      .select({ id: racks.id })
      .from(racks)
      .orderBy(asc(racks.name))
      .limit(1);
    await login(page, ANDI);
    await context.addCookies([{ name: "sirama-theme", value: "dark", url: baseURL! }]);
    await page.goto(`/labels/print?rack=${rack.id}`);
    expect(await canvasOf(page)).toBe(DARK_CANVAS);
    const sheet = page.locator("section.label-sheet").first();
    expect(await sheet.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(WHITE);
    await jeda(page);
    await page.emulateMedia({ media: "print" });
    await expect.poll(() => canvasOf(page)).toBe(WHITE);
  });
});
