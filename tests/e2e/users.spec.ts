import { expect, test, type Page } from "@playwright/test";

import { createTestUser, removeUserTestData, testEmail, userPrefix } from "./fixtures/users";
import { ANDI, login, PASSWORD, RINA, SARI } from "./helpers";
import { jeda } from "./pace";

/**
 * E2E kelola user (HAL-25, HAL-26, MOD-06, MOD-12; US-AUTH-02, US-AUTH-03 AC2). Hanya user uji
 * (email memuat nama proyek dan nomor worker) yang diubah; akun demo hanya dipakai login.
 * `jeda()` memperlambat langkah penting saat `pnpm test:evidence`.
 */
test.skip(!PASSWORD, "SEED_PASSWORD kosong: jalankan pnpm db:seed dan isi .env.local.");

test.afterEach(async ({ page }) => {
  if (page.url() !== "about:blank") await page.waitForTimeout(500);
});

test.afterAll(async ({}, info) => {
  await removeUserTestData(userPrefix(info));
});

/** Simpan user menulis ke Neon dan meng-hash password; saat banyak worker bisa beberapa detik. */
const SAVE_TIMEOUT = 20_000;
const NEW_PASSWORD = "password-baru-e2e";

const toast = (page: Page, text: string) => page.getByText(text, { exact: true });
const loginError = (page: Page) => page.locator("form").getByRole("alert");

/** Keluar dengan menghapus cookie, lalu coba login sebagai `email`. */
async function loginAgainAs(page: Page, email: string, password = PASSWORD) {
  await page.context().clearCookies();
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Masuk" }).click();
}

/** Baris user di HAL-25 setelah dicari dengan emailnya. */
async function openUserRow(page: Page, email: string) {
  await page.goto(`/users?q=${encodeURIComponent(email)}`);
  const row = page.getByRole("row", {
    name: new RegExp(email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
  });
  await expect(row).toBeVisible();
  return row;
}

test.describe("US-AUTH-02 kelola user (Admin)", () => {
  test("AC1, AC2: tambah Teknisi (keahlian muncul setelah memilih Teknisi), email ganda ditolak, user baru bisa login", async ({
    page,
  }, info) => {
    test.setTimeout(120_000);
    const email = testEmail(userPrefix(info), "baru");
    await login(page, ANDI);
    await page.goto("/users");
    await expect(page.getByRole("heading", { level: 1, name: "User" })).toBeVisible();
    await page.getByRole("link", { name: "Tambah user" }).first().click();
    await expect(page.getByRole("heading", { level: 1, name: "Tambah user" })).toBeVisible();
    await jeda(page);

    await test.step("AC2: email yang sudah terdaftar ditolak di kolom email", async () => {
      await page.getByLabel("Nama").fill("Dimas");
      await page.getByLabel("Email").fill(ANDI.toUpperCase());
      await page.getByLabel("Password awal").fill(PASSWORD);
      await page.getByRole("radio", { name: "Viewer" }).click();
      await jeda(page);
      await page.getByRole("button", { name: "Simpan user" }).click();
      await expect(page.getByText("Email sudah dipakai. Pakai email lain.")).toBeVisible({
        timeout: SAVE_TIMEOUT,
      });
      await jeda(page);
    });

    await test.step("AC1: keahlian wajib dan hanya tampil untuk Teknisi", async () => {
      await page.getByLabel("Email").fill(email);
      await expect(page.getByRole("radiogroup", { name: "Keahlian" })).toHaveCount(0);
      await page.getByRole("radio", { name: "Teknisi" }).click();
      await expect(page.getByRole("radiogroup", { name: "Keahlian" })).toBeVisible();
      await page.getByRole("button", { name: "Simpan user" }).click();
      await expect(page.getByText("Pilih keahlian untuk Teknisi.")).toBeVisible();
      await page.getByRole("radio", { name: "Keduanya" }).click();
      await jeda(page);
      await page.getByRole("button", { name: "Simpan user" }).click();
      await expect(toast(page, "User tersimpan")).toBeVisible({ timeout: SAVE_TIMEOUT });
      await expect(page).toHaveURL(/\/users$/);
      const row = await openUserRow(page, email);
      await expect(row).toContainText("Teknisi");
      await expect(row).toContainText("Keduanya");
      await expect(row).toContainText("Aktif");
      await jeda(page);
    });

    await test.step("AC1: user baru login dan masuk ke Tugas saya", async () => {
      await loginAgainAs(page, email);
      await expect(page).toHaveURL(/\/my-tasks/, { timeout: 30_000 });
      await jeda(page);
    });
  });

  test("AC3, AC5: Nonaktifkan (login ditolak), Aktifkan, lalu Atur ulang password (MOD-12)", async ({
    page,
  }, info) => {
    test.setTimeout(150_000);
    const target = await createTestUser(userPrefix(info), PASSWORD);
    await login(page, ANDI);

    await test.step("AC3: Nonaktifkan lewat MOD-06 → status Nonaktif", async () => {
      const row = await openUserRow(page, target.email);
      await row.getByRole("button", { name: `Aksi untuk user ${target.name}` }).click();
      await page.getByRole("menuitem", { name: "Nonaktifkan" }).click();
      const dialog = page.getByRole("alertdialog", { name: `Nonaktifkan ${target.name}?` });
      await expect(dialog).toContainText(`${target.name} tidak dapat login dan sesinya berakhir.`);
      await jeda(page);
      await dialog.getByRole("button", { name: "Nonaktifkan" }).click();
      await expect(toast(page, "User dinonaktifkan")).toBeVisible({ timeout: SAVE_TIMEOUT });
      await expect(row).toContainText("Nonaktif");
      await jeda(page);
    });

    await test.step("AC3: user nonaktif tidak bisa login, pesan sama dengan password salah", async () => {
      await loginAgainAs(page, target.email);
      await expect(loginError(page)).toHaveText("Email atau password salah.");
      await jeda(page);
    });

    await test.step("Aktifkan lewat MOD-06 → status Aktif", async () => {
      await login(page, ANDI);
      const row = await openUserRow(page, target.email);
      await row.getByRole("button", { name: `Aksi untuk user ${target.name}` }).click();
      await page.getByRole("menuitem", { name: "Aktifkan" }).click();
      const dialog = page.getByRole("alertdialog", { name: `Aktifkan ${target.name}?` });
      await jeda(page);
      await dialog.getByRole("button", { name: "Aktifkan" }).click();
      await expect(toast(page, "User diaktifkan")).toBeVisible({ timeout: SAVE_TIMEOUT });
      await expect(row).not.toContainText("Nonaktif");
    });

    await test.step("AC5: Atur ulang password dari form ubah (MOD-12)", async () => {
      await page.goto(`/users/${target.id}/edit`);
      await expect(page.getByRole("heading", { level: 1, name: "Ubah user" })).toBeVisible();
      await expect(page.getByLabel("Password awal")).toHaveCount(0);
      // design.md §6.2: mode ubah tanpa perubahan → Simpan nonaktif.
      await expect(page.getByRole("button", { name: "Simpan user" })).toBeDisabled();
      await page.getByRole("button", { name: "Atur ulang password" }).click();
      const dialog = page.getByRole("dialog", { name: `Atur ulang password ${target.name}?` });
      await expect(dialog).toContainText("Password lama tidak berlaku");
      await dialog.getByLabel("Password baru").fill(PASSWORD);
      await dialog.getByRole("button", { name: "Atur ulang password" }).click();
      await expect(
        dialog.getByText("Password baru harus berbeda dari password saat ini."),
      ).toBeVisible({ timeout: SAVE_TIMEOUT });
      await jeda(page);
      await dialog.getByLabel("Password baru").fill(NEW_PASSWORD);
      await jeda(page);
      await dialog.getByRole("button", { name: "Atur ulang password" }).click();
      await expect(toast(page, "Password diatur ulang")).toBeVisible({ timeout: SAVE_TIMEOUT });
      await jeda(page);
    });

    await test.step("AC5: password lama ditolak, password baru diterima", async () => {
      await loginAgainAs(page, target.email);
      await expect(loginError(page)).toHaveText("Email atau password salah.");
      await loginAgainAs(page, target.email, NEW_PASSWORD);
      await expect(page).toHaveURL(/\/my-tasks/, { timeout: 30_000 });
      await jeda(page);
    });
  });

  test("AC6: akun sendiri tanpa Nonaktifkan, peran terkunci, tanpa Atur ulang password", async ({
    page,
  }) => {
    await login(page, ANDI);
    const row = await openUserRow(page, ANDI);
    await row.getByRole("button", { name: /^Aksi untuk user / }).click();
    await expect(page.getByRole("menuitem", { name: "Ubah" })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "Nonaktifkan" })).toHaveCount(0);
    await jeda(page);
    await page.getByRole("menuitem", { name: "Ubah" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Ubah user" })).toBeVisible();
    await expect(page.getByRole("radio", { name: "Admin" })).toBeDisabled();
    await expect(page.getByText("Anda tidak dapat mengubah peran akun sendiri.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Atur ulang password" })).toHaveCount(0);
    await jeda(page);
  });
});

test.describe("US-AUTH-02 akun sendiri (Admin uji)", () => {
  test("ubah nama dan email akun sendiri: Simpan aktif setelah diubah, nama di header langsung berganti, sesi tetap", async ({
    page,
    isMobile,
  }, info) => {
    test.setTimeout(120_000);
    const prefix = userPrefix(info);
    const admin = await createTestUser(prefix, PASSWORD, "Tes Admin", "admin");
    const renamed = `${admin.name} Baru`;
    const newEmail = testEmail(prefix, "admin-baru");
    await login(page, admin.email);
    await page.goto(`/users/${admin.id}/edit`);
    const save = page.getByRole("button", { name: "Simpan user" });
    await expect(save).toBeDisabled();
    await page.getByLabel("Nama").fill(renamed);
    await page.getByLabel("Email").fill(newEmail);
    await expect(save).toBeEnabled();
    await jeda(page);
    await save.click();
    await expect(toast(page, "User tersimpan")).toBeVisible({ timeout: SAVE_TIMEOUT });
    await expect(toast(page, "Gunakan email baru saat login berikutnya.")).toBeVisible();
    await expect(page).toHaveURL(/\/users$/);
    if (isMobile) {
      await page.getByRole("button", { name: "Buka menu" }).click();
      await expect(page.getByRole("dialog").getByText(renamed)).toBeVisible();
    } else {
      await expect(page.getByRole("button", { name: /^Menu user: / })).toContainText(renamed);
    }
    await jeda(page);

    await loginAgainAs(page, newEmail);
    await expect(page).not.toHaveURL(/\/login/, { timeout: 30_000 });
  });
});

test.describe("US-AUTH-02 AC4, US-AUTH-03 AC2 hak akses", () => {
  for (const [role, email] of [
    ["Teknisi", RINA],
    ["Viewer", SARI],
  ] as const) {
    test(`${role}: halaman User dan Audit log → Akses ditolak; menu Administrasi tidak ada`, async ({
      page,
    }) => {
      await login(page, email);
      await expect(page.getByRole("link", { name: "Audit log" })).toHaveCount(0);
      await page.goto("/users");
      await expect(page.getByRole("heading", { name: "Akses ditolak" })).toBeVisible();
      await jeda(page);
      await page.goto("/users/new");
      await expect(page.getByRole("heading", { name: "Akses ditolak" })).toBeVisible();
      await page.goto("/audit-log");
      await expect(page.getByRole("heading", { name: "Akses ditolak" })).toBeVisible();
      await jeda(page);
    });
  }
});
