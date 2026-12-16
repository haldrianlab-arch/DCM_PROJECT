import { expect, test, type Page } from "@playwright/test";

import {
  catalogPrefix,
  createTestModel,
  insertModelFor,
  removeCatalogTestData,
} from "./fixtures/catalog";
import { ANDI, login, PASSWORD, RINA, SARI } from "./helpers";
import { jeda } from "./pace";

/**
 * E2E katalog (HAL-20 s.d. HAL-24, MOD-04, MOD-05, MOD-06, KOM-39; US-CAT-01 s.d. US-CAT-03).
 * Nama data uji memuat nama proyek Playwright agar desktop dan HP tidak saling mengganggu;
 * setiap worker hanya membersihkan datanya sendiri. `jeda()` memperlambat langkah penting
 * hanya saat `pnpm test:evidence`, agar alur tambah mudah diikuti di video.
 */
test.skip(!PASSWORD, "SEED_PASSWORD kosong: jalankan pnpm db:seed dan isi .env.local.");

test.afterEach(async ({ page }) => {
  if (page.url() !== "about:blank") await page.waitForTimeout(500);
});

// Setiap worker hanya membersihkan data dengan awalan proyek dan nomor worker-nya sendiri.
test.afterAll(async ({}, info) => {
  await removeCatalogTestData(catalogPrefix(info));
});

/** Menu titik tiga di baris `name`, lalu pilih `action`. */
async function rowAction(page: Page, name: string, action: string) {
  await page.getByRole("button", { name: `Aksi untuk ${name}`, exact: true }).click();
  await page.getByRole("menuitem", { name: action }).click();
}

/**
 * Isi kolom cari lalu tunggu URL berubah. Diulang bila ketikan jatuh sebelum halaman selesai
 * hidrasi (JavaScript belum aktif, ketikan tidak diproses), yang terjadi saat server dev sibuk.
 */
async function search(page: Page, label: string, text: string) {
  const box = page.getByRole("searchbox", { name: label });
  await expect(async () => {
    await box.fill("");
    await box.fill(text);
    await expect(page).toHaveURL(new RegExp(`q=${encodeURIComponent(text)}`), { timeout: 3_000 });
  }).toPass({ timeout: 20_000 });
}

const portName = (page: Page, n: number) => page.getByRole("textbox", { name: `Nama port ${n}` });
const portConnector = (page: Page, n: number) =>
  page.getByRole("textbox", { name: `Konektor port ${n}` });
const toast = (page: Page, text: string) => page.getByText(text, { exact: true });

test.describe("US-CAT-01 manufacturer dan device function (Admin)", () => {
  test("AC1: device function wajib memilih kategori; tambah, ubah nama, dan hapus", async ({
    page,
  }, info) => {
    test.setTimeout(120_000);
    const name = `${catalogPrefix(info)}fn-${Date.now()}`;
    const renamed = `${name}-baru`;
    await login(page, ANDI);
    await page.goto("/device-functions");
    await expect(page.getByRole("cell", { name: "CRAC", exact: true })).toBeVisible();

    await test.step("MOD-05: simpan tanpa kategori ditolak, lalu pilih Fasilitas", async () => {
      await page.getByRole("button", { name: "Tambah device function" }).first().click();
      const dialog = page.getByRole("dialog", { name: "Tambah device function" });
      await jeda(page);
      await dialog.getByLabel("Nama").fill(name);
      await dialog.getByRole("button", { name: "Simpan device function" }).click();
      await expect(dialog.getByText("Pilih kategori.")).toBeVisible();
      await expect(dialog.getByText("Menentukan teknisi yang dapat ditugaskan.")).toHaveCount(0);
      await jeda(page);
      await dialog.getByRole("radio", { name: "Fasilitas" }).click();
      await jeda(page);
      await dialog.getByRole("button", { name: "Simpan device function" }).click();
      await expect(dialog).toHaveCount(0);
      await expect(toast(page, "Device function tersimpan")).toBeVisible();
      await jeda(page);
    });

    await test.step("HAL-21: cari, lalu baris menampilkan kategori dan warna Lainnya", async () => {
      await search(page, "Cari device function", name);
      const row = page.getByRole("row", { name: new RegExp(name) });
      await expect(row).toContainText("Fasilitas");
      await expect(row).toContainText("Lainnya");
      await expect(row).toContainText("0");
    });

    await test.step("Ubah nama (MOD-05 mode ubah)", async () => {
      await rowAction(page, name, "Ubah");
      const dialog = page.getByRole("dialog", { name: "Ubah device function" });
      await expect(dialog.getByRole("radio", { name: "Fasilitas" })).toBeChecked();
      await dialog.getByLabel("Nama").fill(renamed);
      await jeda(page);
      await dialog.getByRole("button", { name: "Simpan device function" }).click();
      await expect(dialog).toHaveCount(0);
      await search(page, "Cari device function", renamed);
      await expect(page.getByRole("row", { name: new RegExp(renamed) })).toBeVisible();
    });

    await test.step("MOD-06: hapus device function yang tidak dipakai", async () => {
      await rowAction(page, renamed, "Hapus");
      const dialog = page.getByRole("alertdialog", { name: `Hapus device function ${renamed}?` });
      await jeda(page);
      await dialog.getByRole("button", { name: "Hapus" }).click();
      await expect(toast(page, "Device function dihapus")).toBeVisible();
      await expect(page.getByText("Tidak ada device function yang cocok.")).toBeVisible();
    });
  });

  test("AC2: manufacturer yang masih dipakai model tidak dapat dihapus; setelah kosong dapat dihapus", async ({
    page,
  }, info) => {
    test.setTimeout(120_000);
    const name = `${catalogPrefix(info)}mfr-ui-${Date.now()}`;
    await login(page, ANDI);
    await page.goto("/manufacturers");

    await test.step("MOD-04: tambah manufacturer", async () => {
      await page.getByRole("button", { name: "Tambah manufacturer" }).first().click();
      const dialog = page.getByRole("dialog", { name: "Tambah manufacturer" });
      await jeda(page);
      await dialog.getByLabel("Nama").fill(name);
      await jeda(page);
      await dialog.getByRole("button", { name: "Simpan manufacturer" }).click();
      await expect(dialog).toHaveCount(0);
      await expect(toast(page, "Manufacturer tersimpan")).toBeVisible();
      await jeda(page);
    });

    await test.step("Nama ganda ditolak di kolom nama", async () => {
      await page.getByRole("button", { name: "Tambah manufacturer" }).first().click();
      const dialog = page.getByRole("dialog", { name: "Tambah manufacturer" });
      await dialog.getByLabel("Nama").fill(name);
      await dialog.getByRole("button", { name: "Simpan manufacturer" }).click();
      await expect(
        dialog.getByText("Nama manufacturer sudah dipakai. Pakai nama lain."),
      ).toBeVisible();
      await jeda(page);
      await dialog.getByRole("button", { name: "Batal" }).click();
      await page
        .getByRole("alertdialog", { name: "Buang perubahan?" })
        .getByRole("button", { name: "Buang perubahan" })
        .click();
    });

    const held = await insertModelFor(name);

    await test.step("MOD-06 informasi: masih dipakai 1 model", async () => {
      await page.reload();
      await search(page, "Cari manufacturer", name);
      await expect(page.getByRole("row", { name: new RegExp(name) })).toContainText("1");
      await rowAction(page, name, "Hapus");
      const dialog = page.getByRole("alertdialog", { name: `${name} tidak dapat dihapus` });
      await expect(dialog).toContainText(
        "Manufacturer ini masih dipakai 1 model. Hapus model-nya terlebih dahulu.",
      );
      await jeda(page);
      await dialog.getByRole("button", { name: "Mengerti" }).click();
    });

    await test.step("Setelah modelnya dihapus, manufacturer dapat dihapus", async () => {
      await held.remove();
      await page.reload();
      await rowAction(page, name, "Hapus");
      await page
        .getByRole("alertdialog", { name: `Hapus manufacturer ${name}?` })
        .getByRole("button", { name: "Hapus" })
        .click();
      await expect(toast(page, "Manufacturer dihapus")).toBeVisible();
    });
  });
});

test.describe("Model dan port template (Admin)", () => {
  test("US-CAT-02 AC1, AC2, AC3 dan US-CAT-03 AC1: tambah model dengan pola rentang; nama port ganda ditolak", async ({
    page,
  }, info) => {
    test.setTimeout(150_000);
    const { manufacturer } = await createTestModel(catalogPrefix(info));
    await login(page, ANDI);
    await page.goto("/models");
    await page.getByRole("link", { name: "Tambah model" }).first().click();
    await expect(page).toHaveURL(/\/models\/new$/);
    await expect(page.getByRole("heading", { name: "Tambah model" })).toBeVisible();
    await jeda(page);

    await test.step("Spesifikasi: manufacturer, nama, tinggi, full-depth, daya", async () => {
      await page.getByRole("combobox", { name: "Manufacturer" }).click();
      await page.getByPlaceholder("Cari manufacturer").fill(manufacturer.name);
      await page.getByRole("option", { name: manufacturer.name }).click();
      await page.getByLabel("Nama", { exact: true }).fill("Switch Uji 24");
      await page.getByLabel("Tinggi").fill("1");
      await page.getByRole("checkbox", { name: "Full-depth" }).click();
      await page.getByLabel("Daya maksimum (opsional)").fill("250");
      await jeda(page);
    });

    await test.step("US-CAT-03 AC1: port[1-24] menjadi 24 port saat kolom ditinggalkan", async () => {
      await page.getByRole("button", { name: "Tambah port" }).click();
      await portConnector(page, 1).fill("RJ45");
      await portName(page, 1).fill("port[1-24]");
      await expect(page.getByText("Akan menjadi 24 port: port1 sampai port24")).toBeVisible();
      await jeda(page, 1500);
      await portName(page, 1).press("Tab");
      await expect(portName(page, 24)).toHaveValue("port24");
      await expect(portConnector(page, 24)).toHaveValue("RJ45");
      await expect(page.getByTestId("port-total")).toHaveText("Total: 24 port template.");
      await jeda(page);
    });

    await test.step("AC2: port uplink dan power inlet", async () => {
      await page.getByRole("button", { name: "Tambah port" }).click();
      await portName(page, 25).fill("uplink1");
      await page.getByRole("checkbox", { name: "Uplink port 25" }).click();
      await page.getByRole("button", { name: "Tambah port" }).click();
      await portName(page, 26).fill("PSU1");
      await page
        .getByRole("radiogroup", { name: "Jenis port 26" })
        .getByRole("radio", { name: "Power inlet" })
        .click();
      await expect(page.getByRole("checkbox", { name: "Uplink port 26" })).toBeDisabled();
      await portConnector(page, 26).fill("C14");
      await jeda(page);
    });

    await test.step("AC3: nama port ganda ditandai di barisnya", async () => {
      await page.getByRole("button", { name: "Tambah port" }).click();
      await portName(page, 27).fill("PSU1");
      await page.getByRole("button", { name: "Simpan model" }).click();
      await expect(page.getByText("Nama sudah dipakai di model ini.")).toBeVisible();
      await jeda(page, 1500);
      await portName(page, 27).fill("PSU2");
      await expect(page.getByText("Nama sudah dipakai di model ini.")).toHaveCount(0);
      await expect(page.getByTestId("port-total")).toHaveText("Total: 27 port template.");
      await jeda(page);
    });

    await test.step("Simpan → HAL-24 menampilkan spesifikasi dan 27 port template", async () => {
      await page.getByRole("button", { name: "Simpan model" }).click();
      await expect(page).toHaveURL(/\/models\/[0-9a-f-]{36}$/, { timeout: 15_000 });
      await expect(toast(page, "Model tersimpan")).toBeVisible();
      await expect(
        page.getByRole("heading", { name: `${manufacturer.name} Switch Uji 24` }),
      ).toBeVisible();
      await expect(page.getByText("1U, half-depth")).toBeVisible();
      await expect(page.getByText("250 W")).toBeVisible();
      await expect(page.getByRole("heading", { name: "Port template (27)" })).toBeVisible();
      const uplink = page.getByRole("row", { name: /uplink1/ });
      await expect(uplink).toContainText("uplink");
      await expect(page.getByRole("row", { name: /PSU2/ })).toContainText("Power inlet");
      await jeda(page);
    });

    await test.step("HAL-22: model tampil di daftar dengan filter manufacturer", async () => {
      await page.goto("/models");
      await page.getByRole("button", { name: "Manufacturer" }).click();
      await page.getByRole("menuitemradio", { name: manufacturer.name }).click();
      await expect(
        page.getByRole("button", { name: `Hapus filter Manufacturer: ${manufacturer.name}` }),
      ).toBeVisible();
      const row = page.getByRole("row", { name: /Switch Uji 24/ });
      await expect(row).toContainText("1U");
      await expect(row).toContainText("Tidak");
      await expect(row).toContainText("27");
    });
  });

  test("US-CAT-03 AC2: duplikat model berisi salinan spesifikasi dan port template", async ({
    page,
  }, info) => {
    test.setTimeout(120_000);
    const { model, label } = await createTestModel(catalogPrefix(info));
    await login(page, ANDI);
    await page.goto(`/models/${model.id}`);
    await page.getByRole("button", { name: `Aksi lain untuk ${label}` }).click();
    await page.getByRole("menuitem", { name: "Duplikat model" }).click();

    await expect(page).toHaveURL(new RegExp(`/models/new\\?from=${model.id}`));
    await expect(
      page.getByText(`Salinan dari ${label}. Ganti nama sebelum menyimpan.`),
    ).toBeVisible();
    const nameInput = page.getByLabel("Nama", { exact: true });
    await expect(nameInput).toHaveValue("Model Uji (salinan)");
    await expect(nameInput).toBeFocused();
    await expect(portName(page, 1)).toHaveValue("eth0");
    await expect(portName(page, 2)).toHaveValue("PSU1");
    await expect(page.getByLabel("Tinggi")).toHaveValue("2");
    await jeda(page, 1500);

    await nameInput.fill("Model Salinan");
    await jeda(page);
    await page.getByRole("button", { name: "Simpan model" }).click();
    await expect(page).toHaveURL(/\/models\/[0-9a-f-]{36}$/, { timeout: 15_000 });
    await expect(page.getByRole("heading", { name: /Model Salinan$/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Port template (2)" })).toBeVisible();
    await expect(page.getByText("2U, full-depth")).toBeVisible();
  });

  test("US-CAT-02 AC4, AC5, AC6: model yang dipakai device; spesifikasi terkunci dan hapus ditolak", async ({
    page,
  }, info) => {
    test.setTimeout(120_000);
    const { model, label, deviceName } = await createTestModel(catalogPrefix(info), {
      withDevice: true,
    });
    await login(page, ANDI);
    await page.goto(`/models/${model.id}`);
    await expect(page.getByRole("heading", { name: "Device dengan model ini (1)" })).toBeVisible();
    await expect(page.getByRole("link", { name: deviceName ?? "" })).toBeVisible();

    await test.step("AC5: hapus ditolak dengan jumlah device", async () => {
      await page.getByRole("button", { name: `Aksi lain untuk ${label}` }).click();
      await page.getByRole("menuitem", { name: "Hapus" }).click();
      const dialog = page.getByRole("alertdialog", { name: `${label} tidak dapat dihapus` });
      await expect(dialog).toContainText(
        "Model ini masih dipakai 1 device. Hapus device-nya terlebih dahulu.",
      );
      await jeda(page);
      await dialog.getByRole("button", { name: "Mengerti" }).click();
    });

    await test.step("AC4, AC6: form ubah mengunci tinggi dan full-depth", async () => {
      await page.getByRole("link", { name: "Ubah" }).click();
      // Server dev mengompilasi halaman ubah saat pertama dibuka; di bawah beban bisa > 5 detik.
      await expect(page.getByRole("heading", { name: "Ubah model" })).toBeVisible({
        timeout: 30_000,
      });
      const locked = page.getByTestId("model-spec-locked");
      await expect(locked).toContainText("2U, full-depth");
      await expect(locked).toContainText(
        "Tinggi dan full-depth tidak dapat diubah karena model ini dipakai 1 device.",
      );
      await expect(page.getByLabel("Tinggi")).toHaveCount(0);
      await expect(
        page.getByText(
          "Perubahan port template hanya berlaku untuk device yang dibuat setelah ini. 1 device yang sudah ada tidak berubah.",
        ),
      ).toBeVisible();
      await jeda(page, 1500);
    });

    await test.step("Daya maksimum tetap bisa diubah", async () => {
      await page.getByLabel("Daya maksimum (opsional)").fill("900");
      await page.getByRole("button", { name: "Simpan model" }).click();
      await expect(page).toHaveURL(new RegExp(`/models/${model.id}$`), { timeout: 15_000 });
      await expect(page.getByText("900 W")).toBeVisible();
    });
  });

  test("US-CAT-02 AC5: model yang tidak dipakai dihapus langsung dari menu baris daftar", async ({
    page,
  }, info) => {
    test.setTimeout(120_000);
    const { manufacturer, label } = await createTestModel(catalogPrefix(info));
    await login(page, ANDI);
    await page.goto("/models");
    await search(page, "Cari model", manufacturer.name);
    await expect(page.getByRole("row", { name: /Model Uji/ })).toBeVisible();

    await rowAction(page, label, "Hapus");
    const dialog = page.getByRole("alertdialog", { name: `Hapus model ${label}?` });
    await expect(dialog).toContainText("Model dan 2 port template-nya dihapus permanen.");
    await jeda(page);
    await dialog.getByRole("button", { name: "Hapus" }).click();
    await expect(toast(page, "Model dihapus")).toBeVisible();
    await expect(page).toHaveURL(/\/models\?q=/);
    await expect(page.getByText("Tidak ada model yang cocok.")).toBeVisible();
    await jeda(page);
  });

  test("US-CAT-02, design.md §6.2: meninggalkan form model yang sudah diubah meminta konfirmasi", async ({
    page,
  }) => {
    await login(page, ANDI);
    await page.goto("/models/new");
    await page.getByLabel("Nama", { exact: true }).fill("Belum disimpan");

    await page.getByRole("button", { name: "Batal" }).click();
    const dialog = page.getByRole("alertdialog", { name: "Buang perubahan?" });
    await expect(dialog).toContainText("Isian yang sudah diubah di form ini tidak disimpan.");
    await jeda(page);
    await dialog.getByRole("button", { name: "Batal" }).click();
    await expect(page).toHaveURL(/\/models\/new$/);
    await expect(page.getByLabel("Nama", { exact: true })).toHaveValue("Belum disimpan");

    // Tautan di dalam aplikasi (breadcrumb) juga ditahan.
    await page
      .getByRole("navigation", { name: "Breadcrumb" })
      .getByRole("link", { name: "Model" })
      .click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Buang perubahan" }).click();
    await expect(page).toHaveURL(/\/models$/);
  });
});

test.describe("US-AUTH-03 AC2 katalog untuk Teknisi dan Viewer", () => {
  for (const email of [RINA, SARI]) {
    test(`AC2: ${email.split("@")[0]} melihat katalog tanpa tombol tambah, ubah, atau hapus`, async ({
      page,
    }) => {
      await login(page, email);
      for (const path of ["/manufacturers", "/device-functions", "/models"]) {
        await page.goto(path);
        await expect(page.getByRole("table")).toBeVisible();
        await expect(page.getByRole("button", { name: /^Tambah/ })).toHaveCount(0);
        await expect(page.getByRole("link", { name: /^Tambah/ })).toHaveCount(0);
        await expect(page.getByRole("button", { name: /^Aksi untuk/ })).toHaveCount(0);
      }
      await expect(page.getByRole("cell", { name: "Dell", exact: true }).first()).toBeVisible();
      await page.getByRole("row", { name: /PowerEdge R650/ }).click();
      await expect(page.getByRole("heading", { name: "Dell PowerEdge R650" })).toBeVisible();
      await expect(page.getByRole("link", { name: "Ubah" })).toHaveCount(0);

      await page.goto("/models/new");
      await expect(page.getByRole("heading", { name: "Akses ditolak" })).toBeVisible();
    });
  }
});
