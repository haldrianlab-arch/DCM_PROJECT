import { expect, test } from "@playwright/test";

import { createRackWithDevices } from "./fixtures/rack-devices";
import { ANDI, login, PASSWORD, SARI } from "./helpers";

/**
 * E2E Detail rack dan elevation (HAL-07, KOM-32, US-RAK-02, US-RAK-03). Rack seed RK-A01
 * (8 device demo sejak PR 6, kapasitas 5.000 W) dan rack uji RK-E2E berisi device yang
 * disisipkan langsung ke database. Setiap tes direkam video.
 */
test.skip(!PASSWORD, "SEED_PASSWORD kosong: jalankan pnpm db:seed dan isi .env.local.");

test.afterEach(async ({ page }) => {
  if (page.url() !== "about:blank") await page.waitForTimeout(500);
});

test.describe("US-RAK-02 elevation rack data demo", () => {
  test("AC1, AC3: RK-A01 tampil 42 nomor U dari U42 ke U1, ringkasan 5,5U terpakai; US-RAK-03 AC1: 4.300 / 5.000 W (86%)", async ({
    page,
  }) => {
    await login(page, SARI);
    await page.goto("/locations");
    await page.getByRole("link", { name: "RK-A01" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "RK-A01" })).toBeVisible();
    await expect(page.getByTestId("rack-location")).toHaveText(
      "Kampus Utama / Ruang Server Gedung A",
    );

    const summary = page.getByTestId("rack-summary");
    await expect(summary).toContainText("42U · 5,5U terpakai · 36,5U kosong · 13%");
    await expect(summary).toContainText("Estimasi daya 4.300 / 5.000 W (86%)");
    await expect(summary).toContainText("(2 device tanpa data daya)");
    await expect(
      summary.getByRole("progressbar", { name: "Estimasi daya terhadap kapasitas" }),
    ).toBeVisible();

    const labels = page.getByTestId("rack-elevation").getByText(/^U\d+$/);
    await expect(labels).toHaveCount(42);
    await expect(labels.first()).toHaveText("U42");
    await expect(labels.last()).toHaveText("U1");
    await expect(page.getByTestId("elevation-front")).toContainText("srv-web-01");
    await expect(page.getByTestId("elevation-rear")).toContainText("sw-tor-01");
    await expect(page.getByTestId("zero-u")).toContainText("pdu-a01-a");
    await expect(page.getByTestId("zero-u")).toContainText("pdu-a01-b");
  });

  test("US-AUTH-03 AC2: Viewer tidak mendapat tombol Ubah, Hapus, maupun slot Pasang di sini", async ({
    page,
  }) => {
    await login(page, SARI);
    await page.goto("/locations");
    await page.getByRole("link", { name: "RK-A01" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "RK-A01" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Ubah" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Hapus" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /^Pasang device di/ })).toHaveCount(0);
  });

  test("HAL-30: id rack yang tidak ada → Halaman tidak ditemukan", async ({ page }) => {
    await login(page, SARI);
    for (const id of ["bukan-uuid", "6f1c2b8e-4a5d-4c3b-9e7f-1a2b3c4d5e6f"]) {
      const response = await page.goto(`/racks/${id}`);
      expect(response?.status()).toBe(404);
      await expect(page.getByRole("heading", { name: "Halaman tidak ditemukan" })).toBeVisible();
    }
  });
});

test.describe("US-RAK-02 elevation dengan device uji", () => {
  let fixture: Awaited<ReturnType<typeof createRackWithDevices>>;

  // Satu rack uji per proyek: tes di grup ini berjalan berurutan di satu worker.
  test.describe.configure({ mode: "default" });
  const srv = () => fixture.devices.srv.name;
  const sw = () => fixture.devices.sw.name;

  test.beforeAll(async ({}, info) => {
    fixture = await createRackWithDevices(info.project.name);
  });

  test.afterAll(async () => {
    await fixture?.remove();
  });

  test("AC2: full-depth tampil di dua sisi (sisi lain berarsir), half-depth hanya di sisinya; AC4: device 0U di bawah", async ({
    page,
  }) => {
    await login(page, ANDI);
    await page.goto(`/racks/${fixture.rack.id}`);

    const front = page.getByTestId("elevation-front");
    const rear = page.getByTestId("elevation-rear");
    await expect(front.locator(`[data-device="${srv()}"]:not([data-ghost])`)).toBeVisible();
    await expect(rear.locator(`[data-device="${srv()}"][data-ghost]`)).toBeVisible();
    await expect(rear.locator(`[data-device="${sw()}"]:not([data-ghost])`)).toBeVisible();
    await expect(front.locator(`[data-device="${sw()}"]`)).toHaveCount(0);

    // Device 2U di U10 menutupi U10 dan U11: setinggi dua slot (2 x 22 px, dikurangi margin).
    const box = await front.locator(`[data-device="${srv()}"]`).boundingBox();
    expect(box?.height).toBeGreaterThan(40);
    expect(box?.height).toBeLessThan(46);

    const zeroU = page.getByTestId("zero-u");
    await expect(
      zeroU.getByRole("link", { name: new RegExp(fixture.devices.pdu.name) }),
    ).toBeVisible();
    await expect(zeroU).toContainText("Aktif");
  });

  test("AC3: U terpakai per sisi; AC6: estimasi daya dan jumlah device tanpa data daya; US-RAK-03 AC3: tanpa kapasitas", async ({
    page,
  }) => {
    await login(page, SARI);
    await page.goto(`/racks/${fixture.rack.id}`);
    const summary = page.getByTestId("rack-summary");
    await expect(summary).toContainText("42U · 2,5U terpakai · 39,5U kosong · 6%");
    await expect(summary).toContainText("Estimasi daya 520 W (1 device tanpa data daya)");
    await expect(summary.getByRole("progressbar")).toHaveCount(0);
  });

  test("AC5: keterangan saat disorot, klik membuka detail device", async ({ page, isMobile }) => {
    test.skip(isMobile, "Di HP diuji dengan ketukan.");
    await login(page, SARI);
    await page.goto(`/racks/${fixture.rack.id}`);
    const block = page.getByTestId("elevation-front").locator(`[data-device="${srv()}"]`);
    await block.hover();
    const tooltip = page.getByRole("tooltip");
    await expect(tooltip).toContainText(srv());
    await expect(tooltip).toContainText(fixture.devices.srv.assetTag);
    await expect(tooltip).toContainText("Server 2U");
    await block.click();
    await expect(page).toHaveURL(`/devices/${fixture.devices.srv.id}`);
  });

  test("AC5 HP: ketukan pertama menampilkan keterangan, ketukan kedua membuka detail; elevation digeser di kotaknya", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "Khusus HP.");
    await login(page, SARI);
    await page.goto(`/racks/${fixture.rack.id}`);

    const scroller = page.getByTestId("rack-elevation");
    const overflow = await scroller.evaluate((el) => el.scrollWidth > el.clientWidth);
    expect(overflow).toBe(true);
    const pageOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(pageOverflow).toBe(false);

    const block = page.getByTestId("elevation-front").locator(`[data-device="${srv()}"]`);
    await block.tap();
    await expect(page.getByRole("tooltip")).toContainText(fixture.devices.srv.assetTag);
    // Beri waktu: ketukan pertama tidak boleh memicu perpindahan halaman.
    await page.waitForTimeout(1000);
    await expect(page).toHaveURL(`/racks/${fixture.rack.id}`);
    await block.tap();
    await expect(page).toHaveURL(`/devices/${fixture.devices.srv.id}`);
  });

  test("Admin: slot kosong membuka form device dengan rack, sisi, dan posisi terisi", async ({
    page,
  }) => {
    await login(page, ANDI);
    await page.goto(`/racks/${fixture.rack.id}`);
    const slot = page.getByRole("link", { name: "Pasang device di U1 sisi depan" });
    await expect(slot).toHaveAttribute(
      "href",
      `/devices/new?rack=${fixture.rack.id}&face=front&u=1`,
    );
    // Slot yang ditempati device tidak bisa diklik untuk memasang.
    await expect(page.getByRole("link", { name: "Pasang device di U10 sisi depan" })).toHaveCount(
      0,
    );
    await expect(
      page.getByRole("link", { name: "Pasang device di U10 sisi belakang" }),
    ).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Pasang device di U20 sisi depan" })).toHaveCount(
      1,
    );
  });

  test("US-RAK-01 AC3: hapus rack berisi device ditolak dengan jumlah device", async ({ page }) => {
    await login(page, ANDI);
    await page.goto(`/racks/${fixture.rack.id}`);
    await page.getByRole("button", { name: "Hapus" }).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog.getByRole("heading", { name: "RK-E2E tidak dapat dihapus" })).toBeVisible();
    await expect(dialog).toContainText(
      "Rack ini masih berisi 3 device. Pindahkan atau hapus device-nya terlebih dahulu.",
    );
    await dialog.getByRole("button", { name: "Mengerti" }).click();
    await expect(dialog).toHaveCount(0);
  });

  test("US-RAK-01 AC4: tinggi di bawah U tertinggi terpakai ditolak di kolom tinggi", async ({
    page,
  }) => {
    await login(page, ANDI);
    await page.goto(`/racks/${fixture.rack.id}`);
    await page.getByRole("button", { name: "Ubah" }).click();
    const dialog = page.getByRole("dialog", { name: "Ubah rack" });
    const height = dialog.getByLabel("Tinggi");
    await height.fill("19");
    await dialog.getByRole("button", { name: "Simpan rack" }).click();
    await expect(dialog).toContainText("Rack ini berisi device sampai U20. Tinggi minimal 20U.");
    await expect(height).toHaveAttribute("aria-invalid", "true");
  });
});
