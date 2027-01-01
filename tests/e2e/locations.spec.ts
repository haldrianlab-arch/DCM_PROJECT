import { expect, test, type Locator, type Page } from "@playwright/test";

import { removeTestSites } from "./fixtures/rack-devices";
import { ANDI, login, PASSWORD, RINA, SARI } from "./helpers";

/**
 * E2E halaman Lokasi (HAL-06, KOM-35, MOD-01 s.d. MOD-03, MOD-06; US-LOC-01, US-RAK-01).
 * Admin membuat site → room → rack lewat modal, mengubah, lalu menghapus semuanya lagi.
 * Nama site memuat nama proyek Playwright agar desktop dan HP tidak saling mengganggu; sisa
 * data dibersihkan di afterAll bila tes berhenti di tengah jalan. Setiap tes direkam video.
 */
test.skip(!PASSWORD, "SEED_PASSWORD kosong: jalankan pnpm db:seed dan isi .env.local.");

test.afterEach(async ({ page }) => {
  if (page.url() !== "about:blank") await page.waitForTimeout(500);
});

// Simpan dan hapus menunggu server action ke Neon; saat banyak worker berjalan di laptop bisa
// lebih dari 5 detik (gagal karena batas waktu di evidence PR 10, 12, dan 13).
const SAVE = { timeout: 15_000 };

const prefix = (project: string) => `tes-e2e-lok-${project}-`;

// Site yang dibuat tes di worker ini saja; worker lain mungkin masih memakai site miliknya.
const createdSites: string[] = [];

test.afterAll(async () => {
  for (const name of createdSites) await removeTestSites(name);
});

const siteBlock = (page: Page, name: string) => page.locator(`section[data-site="${name}"]`);
const roomBlock = (scope: Page | Locator, name: string) =>
  scope.locator(`section[data-room="${name}"]`);

/** Menu titik tiga di baris `name`, dicari di dalam `scope` (blok site milik tes ini). */
async function rowAction(scope: Locator, name: string, action: "Ubah" | "Hapus") {
  await scope.getByRole("button", { name: `Aksi untuk ${name}`, exact: true }).click();
  await scope.page().getByRole("menuitem", { name: action }).click();
}

test.describe("US-LOC-01 dan US-RAK-01 kelola lokasi (Admin)", () => {
  test("AC1: tambah site, room, dan rack lewat modal; AC5: nama yang diubah tampil; AC2, AC3: hapus", async ({
    page,
  }, info) => {
    const site = `${prefix(info.project.name)}${Date.now()}`;
    const renamed = `${site}-baru`;
    const room = `Ruang ${info.project.name}`;
    createdSites.push(site);
    // Alur panjang (belasan simpan dan hapus): batas 30 detik bawaan tidak cukup.
    test.setTimeout(180_000);
    await login(page, ANDI);
    await page.goto("/locations");

    await test.step("MOD-01: tambah site", async () => {
      await page.getByRole("button", { name: "Tambah site" }).first().click();
      const dialog = page.getByRole("dialog", { name: "Tambah site" });
      await dialog.getByLabel("Nama").fill(site);
      await dialog.getByRole("button", { name: "Simpan site" }).click();
      await expect(dialog).toHaveCount(0, SAVE);
      await expect(page.getByText("Site tersimpan", { exact: true })).toBeVisible();
      await expect(siteBlock(page, site)).toContainText("0 room");
      await expect(siteBlock(page, site)).toContainText("Belum ada room");
    });

    await test.step("MOD-02: tambah room dari baris site (site terisi)", async () => {
      await siteBlock(page, site).getByRole("button", { name: "Tambah room" }).first().click();
      const dialog = page.getByRole("dialog", { name: "Tambah room" });
      await expect(dialog.getByRole("combobox", { name: "Site" })).toHaveText(site);
      await dialog.getByLabel("Nama").fill(room);
      await dialog.getByRole("button", { name: "Simpan room" }).click();
      await expect(dialog).toHaveCount(0, SAVE);
      await expect(
        roomBlock(siteBlock(page, site), room).filter({ hasText: "0 rack" }),
      ).toBeVisible();
    });

    await test.step("MOD-03: tambah rack dari baris room (room terisi, tinggi 42U)", async () => {
      await roomBlock(siteBlock(page, site), room)
        .getByRole("button", { name: "Tambah rack" })
        .first()
        .click();
      const dialog = page.getByRole("dialog", { name: "Tambah rack" });
      await expect(dialog.getByRole("combobox", { name: "Room" })).toContainText(room);
      await expect(dialog.getByLabel("Tinggi")).toHaveValue("42");
      await dialog.getByLabel("Nama").fill("RK-T01");
      await dialog.getByRole("button", { name: "Simpan rack" }).click();
      await expect(dialog).toHaveCount(0, SAVE);
      await expect(
        roomBlock(siteBlock(page, site), room).locator('[data-rack="RK-T01"]'),
      ).toContainText("42U");
    });

    await test.step("US-RAK-01 AC2: nama rack ganda di room yang sama ditolak", async () => {
      await roomBlock(siteBlock(page, site), room)
        .getByRole("button", { name: "Tambah rack" })
        .first()
        .click();
      const dialog = page.getByRole("dialog", { name: "Tambah rack" });
      await dialog.getByLabel("Nama").fill("RK-T01");
      await dialog.getByRole("button", { name: "Simpan rack" }).click();
      await expect(dialog).toContainText(
        `Nama rack sudah dipakai di room ${room}. Pakai nama lain.`,
        SAVE,
      );
      await expect(dialog.getByLabel("Nama")).toHaveAttribute("aria-invalid", "true");
      await dialog.getByLabel("Nama").fill("RK-T02");
      await dialog.getByRole("button", { name: "Simpan rack" }).click();
      await expect(dialog).toHaveCount(0, SAVE);
      // Toast rack baru membawa tautan "Buka rack" ke HAL-07.
      await page.getByRole("link", { name: "Buka rack" }).last().click();
      await expect(page.getByRole("heading", { level: 1, name: "RK-T02" })).toBeVisible();
      await page.goto("/locations");
    });

    await test.step("AC5: ubah nama site tampil di pohon dan di halaman rack", async () => {
      await rowAction(siteBlock(page, site), site, "Ubah");
      const dialog = page.getByRole("dialog", { name: "Ubah site" });
      await expect(dialog.getByLabel("Nama")).toHaveValue(site);
      await dialog.getByLabel("Nama").fill(renamed);
      await dialog.getByRole("button", { name: "Simpan site" }).click();
      await expect(dialog).toHaveCount(0, SAVE);
      await expect(siteBlock(page, renamed)).toBeVisible();
      await siteBlock(page, renamed).getByRole("link", { name: "RK-T01" }).click();
      await expect(page.getByTestId("rack-location")).toHaveText(`${renamed} / ${room}`);
      await page.goto("/locations");
    });

    await test.step("AC2: hapus room berisi rack ditolak dengan jumlah isinya", async () => {
      await rowAction(siteBlock(page, renamed), room, "Hapus");
      const dialog = page.getByRole("alertdialog");
      await expect(
        dialog.getByRole("heading", { name: `${room} tidak dapat dihapus` }),
      ).toBeVisible();
      await expect(dialog).toContainText(
        "Room ini masih berisi 2 rack. Hapus atau pindahkan isinya terlebih dahulu.",
      );
      await dialog.getByRole("button", { name: "Mengerti" }).click();
    });

    await test.step("AC3: hapus site berisi room ditolak", async () => {
      await rowAction(siteBlock(page, renamed), renamed, "Hapus");
      const dialog = page.getByRole("alertdialog");
      await expect(dialog).toContainText(
        "Site ini masih berisi 1 room. Hapus atau pindahkan room-nya terlebih dahulu.",
      );
      await dialog.getByRole("button", { name: "Mengerti" }).click();
    });

    await test.step("MOD-06: hapus rack, room, dan site yang sudah kosong", async () => {
      for (const [name, kind, title] of [
        ["RK-T01", "rack", "Rack dihapus"],
        ["RK-T02", "rack", "Rack dihapus"],
        [room, "room", "Room dihapus"],
        [renamed, "site", "Site dihapus"],
      ] as const) {
        await rowAction(siteBlock(page, renamed), name, "Hapus");
        const dialog = page.getByRole("alertdialog", { name: `Hapus ${kind} ${name}?` });
        await expect(dialog).toContainText("Dihapus permanen.");
        await dialog.getByRole("button", { name: "Hapus" }).click();
        await expect(dialog).toHaveCount(0, SAVE);
        await expect(page.getByText(title, { exact: true }).last()).toBeVisible();
        // Tunggu pohon diperbarui sebelum menghapus induknya (jumlah isi dibaca dari pohon).
        await expect(
          siteBlock(page, renamed).getByRole("button", { name: `Aksi untuk ${name}`, exact: true }),
        ).toHaveCount(0);
      }
      await expect(siteBlock(page, renamed)).toHaveCount(0);
    });
  });

  test("AC4: nama site yang sudah dipakai ditolak; kolom kosong ditolak", async ({ page }) => {
    await login(page, ANDI);
    await page.goto("/locations");
    await page.getByRole("button", { name: "Tambah site" }).first().click();
    const dialog = page.getByRole("dialog", { name: "Tambah site" });
    await dialog.getByRole("button", { name: "Simpan site" }).click();
    await expect(dialog).toContainText("Isi nama site.");
    await dialog.getByLabel("Nama").fill("Kampus Utama");
    await dialog.getByRole("button", { name: "Simpan site" }).click();
    await expect(dialog).toContainText("Nama site sudah dipakai. Pakai nama lain.");
  });

  test("form yang sudah diubah meminta konfirmasi Buang perubahan? sebelum ditutup", async ({
    page,
  }) => {
    await login(page, ANDI);
    await page.goto("/locations");
    await page.getByRole("button", { name: "Tambah site" }).first().click();
    const dialog = page.getByRole("dialog", { name: "Tambah site" });
    await dialog.getByLabel("Nama").fill("Site belum disimpan");
    await dialog.getByRole("button", { name: "Batal" }).click();

    const confirm = page.getByRole("alertdialog", { name: "Buang perubahan?" });
    await confirm.getByRole("button", { name: "Batal" }).click();
    await expect(dialog.getByLabel("Nama")).toHaveValue("Site belum disimpan");

    await dialog.getByRole("button", { name: "Batal" }).click();
    await confirm.getByRole("button", { name: "Buang perubahan" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByText("Site belum disimpan")).toHaveCount(0);
  });
});

test.describe("US-AUTH-03 AC2 Lokasi untuk Teknisi dan Viewer", () => {
  for (const email of [RINA, SARI]) {
    test(`${email}: pohon lokasi tampil tanpa tombol tambah dan menu titik tiga`, async ({
      page,
    }) => {
      await login(page, email);
      await page.goto("/locations");
      await expect(siteBlock(page, "Kampus Utama")).toBeVisible();
      await expect(roomBlock(page, "Ruang Server Gedung A").locator("[data-rack]")).toHaveCount(4);
      await expect(page.getByRole("button", { name: /^Tambah/ })).toHaveCount(0);
      await expect(page.getByRole("button", { name: /^Aksi untuk/ })).toHaveCount(0);
    });
  }
});
