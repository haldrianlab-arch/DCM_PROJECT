import { expect, test } from "@playwright/test";
import { asc, count, eq } from "drizzle-orm";

import { getDb } from "@/server/db/client";
import { devices, racks } from "@/server/db/schema";
import { ANDI, login, PASSWORD, SARI } from "./helpers";
import { jeda } from "./pace";

/**
 * E2E HAL-28 Cetak label (US-QR-03, rencana PR 16). Hanya membaca data demo: memilih device di
 * HAL-08, semua device satu rack dari HAL-07, dan Viewer ditolak.
 */
test.skip(!PASSWORD, "SEED_PASSWORD kosong: jalankan pnpm db:seed dan isi .env.local.");

/** Rack demo pertama (urut nama) yang berisi device. */
async function demoRack() {
  const [row] = await getDb()
    .select({ id: racks.id, name: racks.name, total: count(devices.id) })
    .from(racks)
    .innerJoin(devices, eq(devices.rackId, racks.id))
    .groupBy(racks.id, racks.name)
    .orderBy(asc(racks.name))
    .limit(1);
  return row;
}

test.describe("US-QR-03 cetak label massal", () => {
  test("AC1: Andi mencentang dua device di daftar lalu Cetak label: dua label di lembar A4", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await login(page, ANDI);
    await page.goto("/devices?q=srv");
    const table = page.getByRole("table", { name: "Daftar device" });
    await expect(table).toBeVisible({ timeout: 30_000 });
    const button = page.getByRole("button", { name: /^Cetak label/ });
    await expect(button).toBeDisabled();

    const tags = (await table.locator("tbody tr td:nth-child(3)").allInnerTexts())
      .slice(0, 2)
      .map((t) => t.trim());
    const names = (await table.locator("tbody tr td:nth-child(2)").allInnerTexts())
      .slice(0, 2)
      .map((t) => t.trim());
    for (const name of names) {
      await page.getByLabel(`Pilih ${name} untuk cetak label`).check();
    }
    await expect(button).toHaveText("Cetak label (2)");
    await jeda(page);
    await button.click();

    await expect(page).toHaveURL(/\/labels\/print\?device=/);
    await expect(page.getByRole("heading", { name: "Cetak label" })).toBeVisible();
    await expect(page.getByText("2 label, 1 lembar A4")).toBeVisible();
    const labels = page.getByTestId("label");
    await expect(labels).toHaveCount(2);
    expect(
      await labels.evaluateAll((els) => els.map((e) => e.getAttribute("data-asset-tag"))),
    ).toEqual([...tags].sort());
    await expect(page.getByRole("button", { name: "Cetak", exact: true })).toBeVisible();
    await jeda(page);
  });

  test("AC1: dari detail rack, Cetak label semua device berisi semua device di rack", async ({
    page,
  }) => {
    const rack = await demoRack();
    await login(page, ANDI);
    await page.goto(`/racks/${rack.id}`);
    await page.getByRole("link", { name: "Cetak label semua device" }).click();
    await expect(page).toHaveURL(new RegExp(`/labels/print\\?rack=${rack.id}`));
    await expect(page.getByText(`Semua device di rack ${rack.name}`)).toBeVisible();
    await expect(page.getByTestId("label")).toHaveCount(Number(rack.total));
    await jeda(page);
  });

  test("Viewer tidak melihat kotak centang dan halaman cetak ditolak", async ({ page }) => {
    const rack = await demoRack();
    await login(page, SARI);
    await page.goto("/devices");
    await expect(page.getByRole("table", { name: "Daftar device" })).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByRole("button", { name: /^Cetak label/ })).toHaveCount(0);
    await page.goto(`/labels/print?rack=${rack.id}`);
    await expect(page.getByRole("heading", { name: "Akses ditolak" })).toBeVisible();
  });
});
