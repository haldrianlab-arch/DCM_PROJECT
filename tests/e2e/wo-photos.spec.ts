import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test, type Locator, type Page } from "@playwright/test";
import { eq } from "drizzle-orm";

import { photoStorageKey } from "@/domain/wo-photos";
import { getDb } from "@/server/db/client";
import { user, workOrderPhotos, workOrders } from "@/server/db/schema";
import { photoStorage } from "@/server/photo-storage";
import { createTestDevice, createTestRack, removeDeviceTestData } from "./fixtures/devices";
import { createTestWo, woPrefix } from "./fixtures/work-orders";
import { login, PASSWORD, RINA, SARI } from "./helpers";
import { jeda } from "./pace";

/**
 * E2E foto bukti WO (US-PHOTO-01 AC1-AC5, HAL-15; rencana PR 14). Device dan WO uji milik
 * worker sendiri (pola `work-orders.spec.ts`). Di laptop, CI, dan workflow Bukti testing foto
 * disimpan di folder lokal `.data/photos/` (tanpa `BLOB_STORE_ID`), sama untuk server tes dan
 * proses tes ini.
 */
test.skip(!PASSWORD, "SEED_PASSWORD kosong: jalankan pnpm db:seed dan isi .env.local.");

test.afterEach(async ({ page }) => {
  if (page.url() !== "about:blank") await page.waitForTimeout(500);
});

test.afterAll(async ({}, info) => {
  await removeDeviceTestData(woPrefix(info));
});

/** Simpan foto menulis berkas, baris, dan audit ke Neon; WO dimulai mengunci device. */
const SAVE_TIMEOUT = 20_000;
const FIXTURE = join(process.cwd(), "tests", "e2e", "fixtures", "foto-bukti.png");

async function testWo(info: Parameters<typeof woPrefix>[0]) {
  const prefix = woPrefix(info);
  const rack = await createTestRack(prefix);
  const device = await createTestDevice(prefix, {
    roomId: rack.roomId,
    rackId: rack.id,
    face: "front",
    positionU: 14,
  });
  return createTestWo(info, device.id, { items: [] });
}

const section = (page: Page) => page.getByTestId("wo-photos");
const photos = (page: Page) => section(page).getByTestId("wo-photo");

/** Gambar benar-benar termuat dari route foto (bukan ikon rusak). */
async function expectLoaded(image: Locator) {
  await expect(image).toBeVisible();
  await expect
    .poll(() => image.evaluate((el) => (el as HTMLImageElement).naturalWidth), { timeout: 15_000 })
    .toBeGreaterThan(0);
}

test.describe("US-PHOTO-01 foto bukti work order", () => {
  test("AC1-AC3, AC5: Rina menambah dua foto, menghapus satu, lalu menyelesaikan WO; foto tetap tampil tanpa tombol", async ({
    page,
  }, info) => {
    test.setTimeout(150_000);
    const wo = await testWo(info);
    await login(page, RINA);
    await page.goto(`/work-orders/${wo.id}`);

    await test.step("Terjadwal: belum ada bagian Foto bukti; Mulai pekerjaan", async () => {
      await expect(page.getByRole("button", { name: "Mulai pekerjaan" })).toBeVisible({
        timeout: 30_000,
      });
      await expect(section(page)).toHaveCount(0);
      await jeda(page);
      await page.getByRole("button", { name: "Mulai pekerjaan" }).click();
      await expect(page.getByText("Pekerjaan dimulai", { exact: true })).toBeVisible({
        timeout: SAVE_TIMEOUT,
      });
    });

    await test.step("Dikerjakan: bagian Foto bukti kosong dan opsional", async () => {
      await expect(section(page).getByRole("heading", { name: /Foto bukti/ })).toContainText(
        "0 dari 3",
      );
      await expect(section(page)).toContainText("Belum ada foto.");
      await expect(section(page)).toContainText("Opsional. Paling banyak 3 foto");
      await jeda(page);
    });

    await test.step("Tambah dua foto (dikecilkan di browser, lalu dikirim)", async () => {
      for (const count of [1, 2]) {
        await section(page).getByTestId("wo-photo-input").setInputFiles(FIXTURE);
        await expect(page.getByText("Foto ditambahkan", { exact: true }).last()).toBeVisible({
          timeout: SAVE_TIMEOUT,
        });
        await expect(photos(page)).toHaveCount(count, { timeout: SAVE_TIMEOUT });
      }
      await expect(section(page).getByTestId("wo-photo-count")).toContainText("2 dari 3");
      await expectLoaded(photos(page).first().getByRole("img"));
      await jeda(page);
    });

    await test.step("Hapus foto pertama lewat MOD-06", async () => {
      await section(page)
        .getByRole("button", { name: `Hapus Foto bukti 1 ${wo.number}` })
        .click();
      const dialog = page.getByRole("alertdialog", { name: "Hapus foto ini?" });
      await expect(dialog).toContainText("Foto dihapus permanen dari work order ini.");
      await jeda(page);
      await dialog.getByRole("button", { name: "Hapus foto" }).click();
      await expect(page.getByText("Foto dihapus", { exact: true })).toBeVisible({
        timeout: SAVE_TIMEOUT,
      });
      await expect(photos(page)).toHaveCount(1, { timeout: SAVE_TIMEOUT });
    });

    await test.step("Selesaikan: foto tetap tampil, tanpa tombol tambah dan hapus", async () => {
      await page.getByLabel("Catatan hasil").fill("PSU diganti, lampu indikator hijau.");
      await jeda(page);
      await page.getByRole("button", { name: "Selesaikan pekerjaan" }).click();
      await expect(page.getByText("Pekerjaan selesai", { exact: true })).toBeVisible({
        timeout: SAVE_TIMEOUT,
      });
      await expect(photos(page)).toHaveCount(1);
      await expectLoaded(photos(page).first().getByRole("img"));
      await expect(section(page).getByRole("button", { name: "Tambah foto" })).toHaveCount(0);
      await expect(section(page).getByRole("button", { name: /^Hapus/ })).toHaveCount(0);
      await jeda(page);
    });
  });

  test("AC4: Sari melihat foto tanpa tombol; foto tidak dapat dibuka tanpa login", async ({
    page,
    playwright,
    baseURL,
  }, info) => {
    test.setTimeout(90_000);
    const wo = await testWo(info);
    const db = getDb();
    const [rina] = await db.select({ id: user.id }).from(user).where(eq(user.email, RINA));
    await db
      .update(workOrders)
      .set({ status: "in_progress", startedAt: new Date() })
      .where(eq(workOrders.id, wo.id));
    const photoId = crypto.randomUUID();
    const pathname = photoStorageKey({
      environment: "local",
      workOrderId: wo.id,
      photoId,
      type: "image/png",
    });
    const bytes = readFileSync(FIXTURE);
    await photoStorage().save(pathname, bytes, "image/png");
    await db.insert(workOrderPhotos).values({
      id: photoId,
      workOrderId: wo.id,
      pathname,
      fileName: "foto-bukti.png",
      contentType: "image/png",
      sizeBytes: bytes.length,
      uploadedBy: rina.id,
    });

    await login(page, SARI);
    await page.goto(`/work-orders/${wo.id}`);
    await expect(section(page)).toBeVisible({ timeout: 30_000 });
    await expect(section(page).getByTestId("wo-photo-count")).toContainText("1 dari 3");
    await expectLoaded(photos(page).first().getByRole("img"));
    await expect(section(page).getByRole("button")).toHaveCount(0);
    await expect(section(page)).not.toContainText("Opsional");
    await jeda(page);

    const withSession = await page.request.get(`/api/wo-photos/${photoId}`);
    expect(withSession.status()).toBe(200);
    expect(withSession.headers()["content-type"]).toBe("image/png");

    const anonymous = await playwright.request.newContext({ baseURL });
    const response = await anonymous.get(`/api/wo-photos/${photoId}`);
    expect(response.status()).toBe(401);
    await anonymous.dispose();
  });
});
