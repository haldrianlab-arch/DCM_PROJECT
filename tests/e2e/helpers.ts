import { expect, type Page } from "@playwright/test";

/** Akun demo dari `pnpm db:seed` (password = SEED_PASSWORD). */
export const PASSWORD = process.env.SEED_PASSWORD ?? "";
export const ANDI = "andi@kampus.ac.id";
export const RINA = "rina@kampus.ac.id";
export const JOKO = "joko@kampus.ac.id";
export const SARI = "sari@kampus.ac.id";

/**
 * Login lalu tunggu sampai keluar dari halaman login. Batas tunggu 30 detik: server dev lokal
 * mengompilasi halaman tujuan saat pertama dibuka.
 */
export async function login(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 30_000 });
}
