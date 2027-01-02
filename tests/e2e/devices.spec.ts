import { expect, test, type Locator, type Page } from "@playwright/test";

import {
  createTestDevice,
  createTestRack,
  devicePrefix,
  removeDeviceTestData,
  uniqueName,
} from "./fixtures/devices";
import { ANDI, login, PASSWORD, SARI } from "./helpers";
import { jeda } from "./pace";

/**
 * E2E device (HAL-08, HAL-09, HAL-10, KOM-32, KOM-33, MOD-06; US-DEV-01 s.d. US-DEV-05, US-RAK-03 AC2).
 * Setiap tes memakai rack uji sendiri; nama data uji memuat nama proyek dan nomor worker
 * Playwright, dan setiap worker hanya membersihkan datanya sendiri. Device seed (35 device)
 * hanya dibaca. `jeda()` memperlambat langkah penting saat `pnpm test:evidence`.
 */
test.skip(!PASSWORD, "SEED_PASSWORD kosong: jalankan pnpm db:seed dan isi .env.local.");

test.afterEach(async ({ page }) => {
  if (page.url() !== "about:blank") await page.waitForTimeout(500);
});

test.afterAll(async ({}, info) => {
  await removeDeviceTestData(devicePrefix(info));
});

const toast = (page: Page, text: string) => page.getByText(text, { exact: true });
/** Desktop memakai tab, HP memakai blok buka-tutup: ambil yang tampil saja. */
const visible = (locator: Locator) => locator.filter({ visible: true }).first();

/** Pilih satu isi KOM-06 (combobox dengan pencarian). */
async function pick(page: Page, label: string, option: string | RegExp) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page
    .getByRole(
      "option",
      typeof option === "string" ? { name: option, exact: true } : { name: option },
    )
    .click();
}

async function fillIdentity(page: Page, name: string, model: RegExp, fn: string) {
  await page.getByRole("textbox", { name: "Nama", exact: true }).fill(name);
  await pick(page, "Model", model);
  await pick(page, "Device function", fn);
}

/**
 * Simpan device mengunci rack, mengambil asset tag, dan menyalin port dalam satu transaksi
 * ke Neon; saat banyak worker E2E berjalan bersamaan bisa lebih dari 5 detik (batas bawaan).
 */
const SAVE_TIMEOUT = 20_000;

async function save(page: Page) {
  await jeda(page);
  await page.getByRole("button", { name: "Simpan device" }).click();
}

async function openPorts(page: Page) {
  const tab = page.getByRole("tab", { name: /Port & cable/ });
  if (await tab.isVisible()) await tab.click();
  else await page.getByRole("button", { name: /Port & cable/ }).click();
}

/** Di HP elevation di form tersembunyi sampai "Lihat isi rack" diketuk; di desktop selalu tampil. */
async function openRackPreview(page: Page) {
  const toggle = page.getByRole("button", { name: "Lihat isi rack" });
  if (await toggle.isVisible()) await toggle.click();
}

async function openDeviceMenu(page: Page, name: string, item: string) {
  await page.getByRole("button", { name: `Aksi lain untuk ${name}` }).click();
  await page.getByRole("menuitem", { name: item }).click();
}

test.describe("US-DEV-01, US-DEV-02 tambah device dengan pratinjau posisi (Admin)", () => {
  test("AC1-AC2, AC7: dari slot kosong elevation, pratinjau merah saat bertabrakan, simpan, port tersalin", async ({
    page,
  }, info) => {
    test.setTimeout(180_000);
    const prefix = devicePrefix(info);
    const rack = await createTestRack(prefix);
    const occupant = await createTestDevice(
      prefix,
      { roomId: rack.roomId, rackId: rack.id, face: "front", positionU: 10 },
      { label: "penghuni" },
    );
    const name = uniqueName(prefix, "baru");
    await login(page, ANDI);

    await test.step("Slot U11 depan membuka HAL-09 dengan room, rack, sisi, dan posisi terisi", async () => {
      await page.goto(`/racks/${rack.id}`);
      await page.getByRole("link", { name: "Pasang device di U11 sisi depan" }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Tambah device" })).toBeVisible();
      await expect(page.getByRole("combobox", { name: "Room" })).toContainText(rack.roomName);
      await expect(page.getByRole("combobox", { name: "Rack (opsional)" })).toContainText(
        rack.name,
      );
      await expect(page.getByRole("radio", { name: "Depan" })).toBeChecked();
      await expect(page.getByRole("combobox", { name: "Posisi U" })).toContainText("U11");
      await jeda(page);
    });

    await test.step("KOM-33: R750 2U di U11-U12 kosong; estimasi daya sebelum → sesudah", async () => {
      await fillIdentity(page, name, /^Dell PowerEdge R750/, "Server");
      await expect(page.getByTestId("elevation-target")).toHaveAttribute("data-state", "free");
      await expect(page.getByTestId("power-preview")).toHaveText(
        "Estimasi daya rack: 800 W → 1.900 W (tanpa kapasitas daya)",
      );
      await jeda(page);
    });

    await test.step("AC2, AC7: U10 bertabrakan dengan device di U10 (pratinjau merah, simpan ditolak)", async () => {
      await pick(page, "Posisi U", "U10");
      const message = `Posisi U10-U11 bertabrakan dengan ${occupant.name}. Pilih posisi lain.`;
      await expect(page.getByTestId("elevation-target")).toHaveAttribute("data-state", "problem");
      await expect(page.getByTestId("placement-problem")).toHaveText(message);
      await save(page);
      await expect(page.locator("#device-position-error")).toHaveText(message);
      await expect(page).toHaveURL(/\/devices\/new/);
    });

    await test.step("KOM-32 di form: klik slot belakang mengisi sisi dan posisi; full-depth disorot di kedua sisi (BR-03)", async () => {
      await openRackPreview(page);
      await page.getByRole("button", { name: "Pilih U20 sisi belakang" }).click();
      await expect(page.getByRole("radio", { name: "Belakang" })).toBeChecked();
      await expect(page.getByRole("combobox", { name: "Posisi U" })).toContainText("U20");
      await expect(page.getByText("Sisi panel depan", { exact: true })).toBeVisible();
      await expect(
        page.getByText("Device full-depth memakai kedua sisi rack; pilih arah panel depannya."),
      ).toBeVisible();
      await expect(page.getByTestId("elevation-target")).toHaveAttribute("data-face", "rear");
      await expect(page.getByTestId("elevation-target")).toHaveAttribute("data-state", "free");
      await expect(page.getByTestId("elevation-target-other")).toHaveAttribute(
        "data-face",
        "front",
      );
      await expect(page.getByTestId("rack-preview")).toContainText(occupant.name);
      await jeda(page);
    });

    await test.step("Klik slot U11 depan, simpan: asset tag terbentuk dan port tersalin dari model", async () => {
      await page.getByRole("button", { name: "Pilih U11 sisi depan" }).click();
      await expect(page.getByRole("radio", { name: "Depan" })).toBeChecked();
      await expect(page.getByRole("combobox", { name: "Posisi U" })).toContainText("U11");
      await expect(page.getByTestId("elevation-target")).toHaveAttribute("data-state", "free");
      await save(page);
      await expect(toast(page, "Device tersimpan")).toBeVisible({ timeout: SAVE_TIMEOUT });
      await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
      await expect(page.getByTestId("device-identity")).toContainText(/DCM-\d{4,}/);
      await expect(page.getByTestId("device-identity")).toContainText("Aktif");
      await expect(visible(page.getByText("U11-U12"))).toBeVisible();
      await jeda(page);
      await openPorts(page);
      for (const port of ["eth0", "eth1", "PSU1", "PSU2"]) {
        await expect(visible(page.getByRole("cell", { name: port }))).toBeVisible();
      }
      await jeda(page);
    });

    await test.step("Elevation rack menampilkan device baru", async () => {
      await page.goto(`/racks/${rack.id}`);
      await expect(page.getByTestId("elevation-front")).toContainText(name);
    });
  });

  test("AC6, AC8, US-RAK-03 AC2: kapasitas daya hanya peringatan; device 0U dan device tanpa rack", async ({
    page,
  }, info) => {
    test.setTimeout(240_000);
    const prefix = devicePrefix(info);
    const rack = await createTestRack(prefix, 1000);
    await createTestDevice(prefix, {
      roomId: rack.roomId,
      rackId: rack.id,
      face: "front",
      positionU: 1,
    });
    const [server, pdu, floor] = ["over", "pdu", "lantai"].map((l) => uniqueName(prefix, l));
    await login(page, ANDI);

    await test.step("US-RAK-03 AC2: estimasi melebihi kapasitas → peringatan amber, tetap tersimpan", async () => {
      await page.goto("/devices/new");
      await fillIdentity(page, server, /^Dell PowerEdge R750/, "Server");
      await pick(page, "Room", new RegExp(`^${rack.roomName}`));
      await pick(page, "Rack (opsional)", new RegExp(`^${rack.name}`));
      await page.getByRole("radio", { name: "Depan" }).click();
      await pick(page, "Posisi U", "U20");
      await expect(page.getByTestId("power-preview")).toHaveText(
        "Estimasi daya rack: 800 W → 1.900 W",
      );
      await expect(
        page.getByText(
          "Estimasi daya menjadi 1.900 W, melebihi kapasitas 1.000 W. Device tetap dapat disimpan.",
        ),
      ).toBeVisible();
      await save(page);
      await expect(toast(page, "Device tersimpan")).toBeVisible({ timeout: SAVE_TIMEOUT });
      await expect(page.getByRole("heading", { level: 1, name: server })).toBeVisible();
    });

    await test.step("AC6: model 0U di rack tanpa sisi dan posisi U", async () => {
      await page.goto("/devices/new");
      await fillIdentity(page, pdu, /^APC AP8941/, "PDU");
      await pick(page, "Room", new RegExp(`^${rack.roomName}`));
      await pick(page, "Rack (opsional)", new RegExp(`^${rack.name}`));
      await expect(page.getByText("Device 0U dipasang tanpa posisi U.")).toBeVisible();
      await expect(page.getByRole("combobox", { name: "Posisi U" })).toHaveCount(0);
      await save(page);
      await expect(toast(page, "Device tersimpan")).toBeVisible({ timeout: SAVE_TIMEOUT });
      await expect(page.getByRole("heading", { level: 1, name: pdu })).toBeVisible();
    });

    await test.step("Elevation: R750 di depan, PDU di Terpasang 0U", async () => {
      await page.goto(`/racks/${rack.id}`);
      await expect(page.getByTestId("elevation-front")).toContainText(server);
      await expect(page.getByTestId("zero-u")).toContainText(pdu);
      await jeda(page);
    });

    await test.step("AC8: device Aktif tanpa rack berdiri di lantai room", async () => {
      await page.goto("/devices/new");
      await fillIdentity(page, floor, /^Dell PowerEdge R650/, "Server");
      await pick(page, "Room", new RegExp(`^${rack.roomName}`));
      await expect(page.getByRole("combobox", { name: "Rack (opsional)" })).toContainText(
        "Tanpa rack (berdiri di lantai room)",
      );
      await expect(page.getByTestId("rack-preview")).toHaveCount(0);
      await save(page);
      await expect(toast(page, "Device tersimpan")).toBeVisible({ timeout: SAVE_TIMEOUT });
      await expect(visible(page.getByText(/tanpa rack/i))).toBeVisible();
    });
  });
});

test.describe("US-DEV-01 AC4, US-DEV-02 AC9, US-DEV-03 ubah device dan status (Admin)", () => {
  test("AC9: pindah ke posisi yang beririsan dengan posisi lamanya; lalu pindah ke Stok lewat MOD-06", async ({
    page,
  }, info) => {
    test.setTimeout(180_000);
    const prefix = devicePrefix(info);
    const rack = await createTestRack(prefix);
    const device = await createTestDevice(
      prefix,
      { roomId: rack.roomId, rackId: rack.id, face: "front", positionU: 10 },
      { model: "Dell PowerEdge R750" },
    );
    await login(page, ANDI);

    await test.step("AC4: asset tag teks tetap; model terkunci", async () => {
      await page.goto(`/devices/${device.id}/edit`);
      await expect(page.getByRole("heading", { level: 1, name: "Ubah device" })).toBeVisible();
      await expect(page.getByTestId("device-asset-tag")).toHaveText(device.assetTag);
      const locked = page.getByTestId("device-model-locked");
      await expect(locked).toContainText("Dell PowerEdge R750");
      await expect(locked).toContainText("Model tidak dapat diubah karena port sudah terbentuk");
      await expect(page.getByRole("combobox", { name: "Model" })).toHaveCount(0);
      await jeda(page);
    });

    await test.step("AC9: U10-U11 → U11-U12 (beririsan dengan posisi lamanya) diterima", async () => {
      await pick(page, "Posisi U", "U11");
      await expect(page.getByTestId("elevation-target")).toHaveAttribute("data-state", "free");
      await save(page);
      await expect(toast(page, "Device tersimpan")).toBeVisible({ timeout: SAVE_TIMEOUT });
      await expect(visible(page.getByText("U11-U12"))).toBeVisible();
    });

    await test.step("US-DEV-03 AC1, AC3: status Stok menyembunyikan Penempatan; MOD-06 sebelum disimpan", async () => {
      await page.goto(`/devices/${device.id}/edit`);
      await page.getByRole("radio", { name: "Stok" }).click();
      await expect(page.getByRole("heading", { name: "Penempatan" })).toHaveCount(0);
      await save(page);
      const dialog = page.getByRole("alertdialog", { name: `Pindahkan ${device.name} ke stok?` });
      await expect(dialog).toContainText(`Penempatan ${rack.name} · U11-U12 dikosongkan.`);
      await jeda(page);
      await dialog.getByRole("button", { name: "Pindahkan ke stok" }).click();
      await expect(toast(page, "Device dipindahkan ke stok")).toBeVisible({
        timeout: SAVE_TIMEOUT,
      });
      await expect(page.getByTestId("device-identity")).toContainText("Stok");
      await expect(visible(page.getByText("Tidak ditempatkan (status Stok)"))).toBeVisible();
      await jeda(page);
    });
  });

  test("US-DEV-03 AC3: Pensiunkan dari detail device; MOD-06 menyebut penempatan yang dikosongkan", async ({
    page,
  }, info) => {
    test.setTimeout(120_000);
    const prefix = devicePrefix(info);
    const rack = await createTestRack(prefix);
    const device = await createTestDevice(prefix, {
      roomId: rack.roomId,
      rackId: rack.id,
      face: "front",
      positionU: 5,
    });
    await login(page, ANDI);
    await page.goto(`/devices/${device.id}`);
    await expect(page.getByRole("heading", { level: 1, name: device.name })).toBeVisible();

    await openDeviceMenu(page, device.name, "Pensiunkan");
    const dialog = page.getByRole("alertdialog", { name: `Pensiunkan ${device.name}?` });
    await expect(dialog).toContainText(`Penempatan ${rack.name} · U5 dikosongkan.`);
    await jeda(page);
    await dialog.getByRole("button", { name: "Pensiunkan" }).click();
    await expect(toast(page, "Device dipensiunkan")).toBeVisible({ timeout: SAVE_TIMEOUT });
    await expect(page.getByTestId("device-identity")).toContainText("Pensiun");
    await expect(visible(page.getByText("Tidak ditempatkan (status Pensiun)"))).toBeVisible();
    await jeda(page);
  });
});

test.describe("US-DEV-05 hapus device (Admin)", () => {
  test("AC1: tanpa riwayat WO dihapus beserta port-nya; AC2: dengan riwayat WO → varian informasi", async ({
    page,
  }, info) => {
    test.setTimeout(120_000);
    const prefix = devicePrefix(info);
    const rack = await createTestRack(prefix);
    const fresh = await createTestDevice(prefix, { roomId: rack.roomId }, { label: "salah-input" });
    const used = await createTestDevice(
      prefix,
      { roomId: rack.roomId },
      { label: "riwayat", withWorkOrder: true },
    );
    await login(page, ANDI);

    await test.step("AC1: MOD-06 menyebut jumlah port, lalu kembali ke daftar", async () => {
      await page.goto(`/devices/${fresh.id}`);
      await openDeviceMenu(page, fresh.name, "Hapus");
      const dialog = page.getByRole("alertdialog", { name: `Hapus ${fresh.name}?` });
      await expect(dialog).toContainText("Device dan 4 port dihapus permanen.");
      await jeda(page);
      await dialog.getByRole("button", { name: "Hapus" }).click();
      await expect(toast(page, "Device dihapus")).toBeVisible({ timeout: SAVE_TIMEOUT });
      await expect(page).toHaveURL(/\/devices$/);
      await page.goto(`/devices/${fresh.id}`);
      await expect(page.getByRole("heading", { name: "Halaman tidak ditemukan" })).toBeVisible();
    });

    await test.step("AC2: device dengan riwayat WO tidak dapat dihapus", async () => {
      await page.goto(`/devices/${used.id}`);
      await openDeviceMenu(page, used.name, "Hapus");
      const dialog = page.getByRole("alertdialog", { name: `${used.name} tidak dapat dihapus` });
      await expect(dialog).toContainText(
        "Device ini punya riwayat work order. Ubah statusnya menjadi Pensiun.",
      );
      await jeda(page);
      await dialog.getByRole("button", { name: "Mengerti" }).click();
      await expect(page.getByRole("heading", { level: 1, name: used.name })).toBeVisible();
    });
  });
});

test.describe("HAL-08 menu baris (Admin, tinjauan preview PR 9)", () => {
  test("Pensiunkan dan Hapus dari menu titik tiga di daftar; dialog sama dengan detail, tetap di daftar", async ({
    page,
  }, info) => {
    test.setTimeout(120_000);
    const prefix = devicePrefix(info);
    const rack = await createTestRack(prefix);
    const device = await createTestDevice(prefix, { roomId: rack.roomId }, { label: "baris" });
    await login(page, ANDI);
    await page.goto(`/devices?q=${device.name}`);
    // Nama baris Admin diawali kotak centang "Pilih <nama> untuk cetak label" (PR 16).
    const row = page.getByRole("row", {
      name: new RegExp(`Pilih ${device.name} untuk cetak label`),
    });
    await expect(row).toContainText("Aktif");
    const rowMenu = async (item: string) => {
      await row.getByRole("button", { name: `Aksi untuk ${device.name}` }).click();
      await page.getByRole("menuitem", { name: item }).click();
    };

    await test.step("US-DEV-03 AC3: Pensiunkan dari baris", async () => {
      await rowMenu("Pensiunkan");
      const dialog = page.getByRole("alertdialog", { name: `Pensiunkan ${device.name}?` });
      await expect(dialog).toBeVisible();
      await jeda(page);
      await dialog.getByRole("button", { name: "Pensiunkan" }).click();
      await expect(toast(page, "Device dipensiunkan")).toBeVisible({ timeout: SAVE_TIMEOUT });
      await expect(row).toContainText("Pensiun");
      await expect(page).toHaveURL(/\/devices\?q=/);
      await jeda(page);
    });

    await test.step("US-DEV-05 AC1: Hapus dari baris, daftar dimuat ulang", async () => {
      await rowMenu("Hapus");
      const dialog = page.getByRole("alertdialog", { name: `Hapus ${device.name}?` });
      await expect(dialog).toContainText("Device dan 4 port dihapus permanen.");
      await jeda(page);
      await dialog.getByRole("button", { name: "Hapus" }).click();
      await expect(toast(page, "Device dihapus")).toBeVisible({ timeout: SAVE_TIMEOUT });
      await expect(page.getByText("Tidak ada device yang cocok.")).toBeVisible();
      await expect(page).toHaveURL(/\/devices\?q=/);
      await jeda(page);
    });
  });
});

test.describe("HAL-08 daftar device dan hak akses", () => {
  test("US-DEV-04 AC2: cari dan filter lewat URL; penanda garansi; Viewer tanpa tombol Admin", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await login(page, SARI);
    await page.goto("/devices");
    await expect(page.getByRole("heading", { level: 1, name: "Device" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Tambah device" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Aksi untuk/ })).toHaveCount(0);

    await test.step("Cari srv-db-01: lokasi singkat dan Garansi habis", async () => {
      // Diulang bila ketikan jatuh sebelum halaman selesai hidrasi (server dev sibuk).
      const box = page.getByRole("searchbox", { name: "Cari nama, asset tag, atau serial" });
      await expect(async () => {
        await box.fill("");
        await box.fill("srv-db-01");
        await expect(page).toHaveURL(/q=srv-db-01/, { timeout: 10_000 });
      }).toPass({ timeout: 40_000 });
      const row = page.getByRole("row", { name: /srv-db-01/ });
      await expect(row).toContainText("RK-A01 · U38");
      await expect(row).toContainText("Garansi habis");
      await jeda(page);
    });

    await test.step("Filter garansi segera habis (≤ 30 hari)", async () => {
      await page.goto("/devices?warranty=soon");
      for (const name of ["srv-app-02", "srv-mail-01", "sw-tor-03"]) {
        await expect(page.getByRole("row", { name: new RegExp(name) })).toContainText(
          "Garansi segera habis",
        );
      }
      await expect(page.getByText("Menampilkan 1-3 dari 3 device")).toBeVisible();
      await jeda(page);
    });

    await test.step("Filter rack Tanpa rack lewat menu filter", async () => {
      await page.goto("/devices");
      // URL baru berubah setelah server selesai merender daftar; di lokal server menunggu Neon
      // us-east-2, sehingga saat banyak worker berjalan perlu lebih dari 5 detik. Diulang bila
      // klik jatuh sebelum halaman selesai hidrasi (menu tertutup tanpa navigasi).
      await expect(async () => {
        await page.keyboard.press("Escape");
        await page.getByRole("button", { name: "Rack", exact: true }).click();
        await page.getByRole("menuitemradio", { name: "Tanpa rack" }).click({ timeout: 3_000 });
        await expect(page).toHaveURL(/rack=none/, { timeout: 10_000 });
      }).toPass({ timeout: 40_000 });
      for (const name of ["ups-01", "ups-02", "crac-01", "crac-02"]) {
        await expect(page.getByRole("row", { name: new RegExp(`^${name}`) })).toContainText(
          "Ruang Server Gedung A · tanpa rack",
        );
      }
      await jeda(page);
    });

    await test.step("US-AUTH-03 AC2: detail terbaca tanpa Ubah dan menu aksi; form → Akses ditolak", async () => {
      await page.goto("/devices?q=srv-web-01");
      await page.getByRole("link", { name: "srv-web-01" }).click();
      await expect(page.getByRole("heading", { level: 1, name: "srv-web-01" })).toBeVisible();
      await expect(page.getByTestId("device-identity")).toContainText("DCM-0001");
      await expect(page.getByRole("link", { name: "Ubah" })).toHaveCount(0);
      await expect(page.getByRole("button", { name: /^Aksi lain/ })).toHaveCount(0);
      const response = await page.goto("/devices/new");
      expect(response?.status()).toBe(403);
      await expect(page.getByRole("heading", { name: "Akses ditolak" })).toBeVisible();
    });
  });

  test("HAL-09: form yang diubah lalu Batal memunculkan Buang perubahan?", async ({
    page,
  }, info) => {
    await login(page, ANDI);
    await page.goto("/devices/new");
    await page
      .getByRole("textbox", { name: "Nama", exact: true })
      .fill(uniqueName(devicePrefix(info), "batal"));
    await page.getByRole("button", { name: "Batal" }).click();
    const dialog = page.getByRole("alertdialog", { name: "Buang perubahan?" });
    await expect(dialog).toBeVisible();
    await jeda(page);
    await dialog.getByRole("button", { name: "Buang perubahan" }).click();
    await expect(page).toHaveURL(/\/devices$/);
  });
});
