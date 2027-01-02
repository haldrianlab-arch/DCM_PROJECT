import { expect, test, type Page } from "@playwright/test";

import { createTestUser, removeUserTestData, userPrefix } from "./fixtures/users";
import { login, PASSWORD } from "./helpers";
import { jeda } from "./pace";

/**
 * E2E HAL-31 Akun saya (US-AUTH-04, rencana PR 16). Memakai user uji milik worker ini, bukan
 * akun demo, karena password-nya diganti.
 */
test.skip(!PASSWORD, "SEED_PASSWORD kosong: jalankan pnpm db:seed dan isi .env.local.");

const NEW_PASSWORD = "password-baru-e2e-123";

test.afterAll(async ({}, info) => {
  await removeUserTestData(userPrefix(info));
});

async function openAccount(page: Page, isMobile: boolean) {
  if (isMobile) {
    await page.getByRole("button", { name: "Buka menu" }).click();
    await page.getByRole("link", { name: "Akun saya" }).click();
  } else {
    await page.getByRole("button", { name: /^Menu user/ }).click();
    await page.getByRole("menuitem", { name: "Akun saya" }).click();
  }
  await expect(page).toHaveURL(/\/account$/, { timeout: 30_000 });
}

test.describe("US-AUTH-04 ganti password sendiri", () => {
  test("AC1, AC2: user membuka Akun saya dari menu, salah password lama ditolak, lalu berhasil", async ({
    page,
    isMobile,
  }, info) => {
    test.setTimeout(90_000);
    const me = await createTestUser(userPrefix(info), PASSWORD);
    await login(page, me.email);
    await openAccount(page, isMobile);

    await test.step("Data akun hanya dibaca: nama, email, peran, keahlian", async () => {
      await expect(page.getByRole("heading", { name: "Akun saya" })).toBeVisible();
      await expect(page.getByText(me.email)).toBeVisible();
      await expect(page.getByText("Teknisi", { exact: true })).toBeVisible();
      await jeda(page);
    });

    const form = page.getByRole("region", { name: "Ganti password" });
    await test.step("AC2: password lama salah ditolak di kolomnya", async () => {
      await form.getByLabel("Password lama").fill("bukan-password-ini");
      await form.getByLabel("Password baru", { exact: true }).fill(NEW_PASSWORD);
      await form.getByLabel("Ulangi password baru").fill(NEW_PASSWORD);
      await form.getByRole("button", { name: "Simpan password" }).click();
      await expect(form.getByText("Password lama salah.")).toBeVisible();
      await jeda(page);
    });

    await test.step("AC2: dua isian password baru berbeda ditolak", async () => {
      await form.getByLabel("Password lama").fill(PASSWORD);
      await form.getByLabel("Ulangi password baru").fill(`${NEW_PASSWORD}x`);
      await form.getByRole("button", { name: "Simpan password" }).click();
      await expect(form.getByText("Password baru tidak sama.")).toBeVisible();
      await jeda(page);
    });

    await test.step("AC1: password berganti; form dikosongkan dan toast tampil", async () => {
      await form.getByLabel("Ulangi password baru").fill(NEW_PASSWORD);
      await form.getByRole("button", { name: "Simpan password" }).click();
      await expect(page.getByText("Password diganti", { exact: true }).first()).toBeVisible({
        timeout: 15_000,
      });
      await expect(form.getByLabel("Password lama")).toHaveValue("");
      await jeda(page);
    });

    await test.step("Login ulang: password lama ditolak, password baru berhasil", async () => {
      await page.context().clearCookies();
      await page.goto("/login");
      await page.getByLabel("Email").fill(me.email);
      await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
      await page.getByRole("button", { name: "Masuk" }).click();
      await expect(page.getByText("Email atau password salah.")).toBeVisible();
      await page.goto("/login");
      await page.getByLabel("Email").fill(me.email);
      await page.getByLabel("Password", { exact: true }).fill(NEW_PASSWORD);
      await page.getByRole("button", { name: "Masuk" }).click();
      await expect(page).not.toHaveURL(/\/login/, { timeout: 30_000 });
    });
  });
});
