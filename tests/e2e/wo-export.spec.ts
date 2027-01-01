import { expect, test } from "@playwright/test";
import readExcelFile from "read-excel-file/node";

import { addDays, todayWIB } from "@/domain/dates";
import { login, PASSWORD, SARI } from "./helpers";
import { jeda } from "./pace";

/**
 * E2E ekspor Excel rekap WO (US-WO-08, HAL-13; rencana PR 15). Hanya membaca data demo. Filter
 * pencarian "ups-01" dipakai agar WO uji buatan spec lain yang berjalan bersamaan (device
 * `tes-e2e-...`) tidak ikut terhitung.
 */
test.skip(!PASSWORD, "SEED_PASSWORD kosong: jalankan pnpm db:seed dan isi .env.local.");

test.afterEach(async ({ page }) => {
  if (page.url() !== "about:blank") await page.waitForTimeout(500);
});

const today = todayWIB();
const FROM = addDays(today, -100);
const TO = addDays(today, 7);

test.describe("US-WO-08 ekspor Excel rekap work order", () => {
  test("AC1, AC2, AC4: Sari menyaring periode tenggat lalu mengunduh rekap yang sama dengan daftar", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await login(page, SARI);
    await page.goto("/work-orders?q=ups-01");
    const period = page.getByRole("group", { name: "Periode tenggat" });
    await expect(period).toBeVisible({ timeout: 30_000 });

    await test.step("Isi periode tenggat: daftar tersaring dan chip filter tampil", async () => {
      await period.getByLabel("Dari").fill(FROM);
      await expect(page).toHaveURL(new RegExp(`from=${FROM}`));
      await period.getByLabel("Sampai").fill(TO);
      await expect(page).toHaveURL(new RegExp(`to=${TO}`));
      await expect(
        page.getByRole("list", { name: "Filter aktif" }).getByText(/^Periode tenggat:/),
      ).toBeVisible();
      await jeda(page);
    });

    const table = page.getByRole("table", { name: "Daftar work order" });
    await expect(table.getByRole("row")).not.toHaveCount(0);
    const listed = (await table.locator("tbody tr td:first-child").allInnerTexts()).map((t) =>
      t.trim(),
    );
    expect(listed.length).toBeGreaterThan(0);

    await test.step("Ekspor Excel: berkas bernama periode, isinya sama dengan daftar", async () => {
      const downloadPromise = page.waitForEvent("download");
      await page.getByRole("link", { name: "Ekspor Excel" }).click();
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toBe(`rekap-wo-${FROM}-sd-${TO}.xlsx`);

      const sheets = await readExcelFile(await download.path());
      expect(sheets.map((s) => s.sheet)).toEqual(["Ringkasan", "Work order"]);
      const rows = sheets[1].data.slice(1);
      expect(rows.map((row) => row[0])).toEqual(listed);
      const summary = new Map(sheets[0].data.map((row) => [row[0], row[1]]));
      expect(summary.get("Jumlah work order")).toBe(listed.length);
      expect(summary.get("Filter lain")).toBe('Cari: "ups-01"');
      expect(String(summary.get("Diunduh"))).toContain("oleh Sari (Viewer)");
      await jeda(page);
    });
  });

  test("AC3: periode terbalik menampilkan pesan dan tombol ekspor nonaktif", async ({ page }) => {
    await login(page, SARI);
    await page.goto(`/work-orders?from=${today}&to=${addDays(today, -1)}`);
    await expect(page.getByText("Tanggal akhir tidak boleh sebelum tanggal awal.")).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByRole("button", { name: "Ekspor Excel" })).toBeDisabled();
    await expect(page.getByRole("link", { name: "Ekspor Excel" })).toHaveCount(0);
    await jeda(page);
  });
});
