import { expect, test, type Locator, type Page } from "@playwright/test";

import {
  cableLabel,
  cablePrefix,
  createCableTestDevices,
  createTestCable,
  demoDeviceId,
} from "./fixtures/cables";
import { removeDeviceTestData } from "./fixtures/devices";
import { ANDI, login, PASSWORD, SARI } from "./helpers";
import { jeda } from "./pace";

/**
 * E2E cable dan panel dampak (HAL-10 tab Port & cable, HAL-11, HAL-12, KOM-36, KOM-40, MOD-06;
 * US-CAB-01, US-CAB-02, US-IMP-01 s.d. US-IMP-05). Tes yang mengubah data memakai rack dan
 * device uji sendiri (nama memuat nama proyek dan nomor worker); 61 cable demo hanya dibaca.
 * `jeda()` memperlambat langkah penting saat `pnpm test:evidence`.
 */
test.skip(!PASSWORD, "SEED_PASSWORD kosong: jalankan pnpm db:seed dan isi .env.local.");

test.afterEach(async ({ page }) => {
  if (page.url() !== "about:blank") await page.waitForTimeout(500);
});

test.afterAll(async ({}, info) => {
  await removeDeviceTestData(cablePrefix(info));
});

/** Simpan cable mengunci device dan port di Neon; saat banyak worker bisa lebih dari 5 detik. */
const SAVE_TIMEOUT = 20_000;

const toast = (page: Page, text: string) => page.getByText(text, { exact: true });
/** Desktop memakai tab, HP memakai blok buka-tutup: ambil yang tampil saja. */
const visible = (locator: Locator) => locator.filter({ visible: true }).first();
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Pilihan KOM-06 berisi nama lalu keterangan; cocokkan nama utuh di awal. */
const optionName = (name: string) => new RegExp(`^${escape(name)}(?![\\w])`);

const end = (page: Page, side: "A" | "B") => page.getByRole("group", { name: `Ujung ${side}` });

async function pickIn(scope: Locator, page: Page, label: string, option: string) {
  await scope.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: optionName(option) }).click();
}

async function openPorts(page: Page) {
  const tab = page.getByRole("tab", { name: /Port & cable/ });
  if (await tab.isVisible()) await tab.click();
  else await page.getByRole("button", { name: /Port & cable/ }).click();
}

async function save(page: Page) {
  await jeda(page);
  await page.getByRole("button", { name: "Simpan cable" }).click();
}

const portRow = (page: Page, port: string) =>
  visible(page.getByRole("row", { name: new RegExp(`^${escape(port)}(?![\\w])`) }));

test.describe("US-CAB-01 menyambungkan port (Admin)", () => {
  test("AC1: Sambungkan dari detail device; Ujung A terisi, port tak cocok disembunyikan; panel dampak terbarui", async ({
    page,
  }, info) => {
    test.setTimeout(120_000);
    const prefix = cablePrefix(info);
    const { server, tor } = await createCableTestDevices(prefix);
    const label = cableLabel(prefix);
    await login(page, ANDI);
    await page.goto(`/devices/${server.id}`);
    await openPorts(page);
    await expect(visible(page.getByTestId("impact-panel"))).toHaveText(
      "Tidak ada device terhubung.",
    );

    await visible(page.getByRole("link", { name: "Sambungkan eth0" })).click();
    await expect(page).toHaveURL(/\/cables\/new\?portA=/);
    await expect(page.getByRole("heading", { level: 1, name: "Tambah cable" })).toBeVisible();
    await expect(end(page, "A").getByRole("combobox", { name: "Device" })).toContainText(
      server.name,
    );
    await expect(end(page, "A").getByRole("combobox", { name: "Port" })).toContainText("eth0");
    await expect(page.getByRole("textbox", { name: "Label" })).toHaveValue(/^C-\d{4,}$/);
    await jeda(page);

    await pickIn(end(page, "B"), page, "Device", tor.name);
    await expect(page.getByTestId("hidden-ports-B")).toHaveText(
      "2 port disembunyikan: PSU1, PSU2 jenis tidak cocok.",
    );
    await pickIn(end(page, "B"), page, "Port", "port1");
    await page.getByRole("textbox", { name: "Label" }).fill(label);
    await save(page);

    await expect(toast(page, "Cable tersimpan")).toBeVisible({ timeout: SAVE_TIMEOUT });
    await expect(page).toHaveURL(new RegExp(`/devices/${server.id}\\?tab=ports`));
    await expect(portRow(page, "eth0")).toContainText(`${tor.name} · port1`);
    await expect(portRow(page, "eth0")).toContainText(label);
    const panel = visible(page.getByTestId("impact-panel"));
    await expect(panel).toContainText(`1 device terhubung ke ${server.name}`);
    await expect(panel.getByTestId("impact-row")).toHaveAttribute("data-device", tor.name);
    // Switch ada di hulu server: tanpa label hasil dan tanpa kalimat "Bila ... dimatikan:".
    await expect(panel).not.toContainText("dimatikan");
    await jeda(page);

    await test.step("US-IMP-05: dari sisi switch, server di hilir ikut terputus", async () => {
      await panel.getByRole("link", { name: tor.name }).click();
      await expect(page.getByRole("heading", { level: 1, name: tor.name })).toBeVisible();
      await openPorts(page);
      const torPanel = visible(page.getByTestId("impact-panel"));
      await expect(torPanel).toContainText(`Bila ${tor.name} dimatikan:`);
      await expect(torPanel).toContainText("Ikut terputus, tanpa jalur cadangan");
      await jeda(page);
    });
  });

  test("AC6, AC8, T8: tipe terkunci Power untuk port daya; label ganda ditolak; disimpan dengan outlet di Ujung A", async ({
    page,
  }, info) => {
    test.setTimeout(120_000);
    const prefix = cablePrefix(info);
    const { server, pdu } = await createCableTestDevices(prefix);
    const label = cableLabel(prefix);
    await login(page, ANDI);
    await page.goto("/cables/new");
    await jeda(page);

    await pickIn(end(page, "A"), page, "Device", server.name);
    await pickIn(end(page, "A"), page, "Port", "PSU1");
    await pickIn(end(page, "B"), page, "Device", pdu.name);
    await expect(page.getByTestId("hidden-ports-B")).toHaveText(
      "1 port disembunyikan: inlet jenis tidak cocok.",
    );
    await pickIn(end(page, "B"), page, "Port", "outlet3");
    const type = page.getByRole("radiogroup", { name: "Tipe" });
    await expect(type.getByRole("radio", { name: "Power" })).toBeChecked();
    await expect(type.getByRole("radio", { name: "Power" })).toBeDisabled();
    await expect(type.getByRole("radio")).toHaveCount(1);
    await expect(page.getByText("Kedua ujung port daya, jadi tipe cable Power.")).toBeVisible();

    await page.getByRole("textbox", { name: "Label" }).fill("C-0001");
    await save(page);
    await expect(page.getByText("Label C-0001 sudah dipakai. Pakai label lain.")).toBeVisible({
      timeout: SAVE_TIMEOUT,
    });
    await jeda(page);

    await page.getByRole("textbox", { name: "Label" }).fill(label);
    await save(page);
    await expect(toast(page, "Cable tersimpan")).toBeVisible({ timeout: SAVE_TIMEOUT });
    await expect(page).toHaveURL(/\/cables$/);
    await page.goto(`/cables?q=${encodeURIComponent(label)}`);
    const row = page.getByRole("row", { name: new RegExp(`^${escape(label)}`) });
    await expect(row).toContainText("Power");
    await expect(row.getByRole("cell").nth(3)).toHaveText(`${pdu.name} · outlet3`);
    await expect(row.getByRole("cell").nth(4)).toHaveText(`${server.name} · PSU1`);
    await jeda(page);
  });
});

test.describe("US-CAB-02 mengubah dan melepas cable (Admin)", () => {
  test("AC1: ubah warna dan panjang dari daftar; AC2: Lepas cable lewat MOD-06 → port kosong lagi", async ({
    page,
  }, info) => {
    test.setTimeout(120_000);
    const prefix = cablePrefix(info);
    const { server, tor } = await createCableTestDevices(prefix);
    const label = cableLabel(prefix);
    await createTestCable(
      { deviceId: server.id, port: "eth0" },
      { deviceId: tor.id, port: "port5" },
      label,
    );
    await login(page, ANDI);
    await page.goto(`/cables?q=${encodeURIComponent(label)}`);
    const row = page.getByRole("row", { name: new RegExp(`^${escape(label)}`) });
    await expect(row).toContainText("Biru");

    await row.getByRole("button", { name: `Aksi untuk cable ${label}` }).click();
    await page.getByRole("menuitem", { name: "Ubah" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Ubah cable" })).toBeVisible();
    await expect(end(page, "B").getByRole("combobox", { name: "Port" })).toContainText("port5");
    await jeda(page);
    await page.getByRole("combobox", { name: "Warna (opsional)" }).click();
    await page.getByRole("option", { name: optionName("Merah") }).click();
    await page.getByRole("textbox", { name: "Panjang (opsional)" }).fill("2,5");
    await save(page);
    await expect(toast(page, "Cable tersimpan")).toBeVisible({ timeout: SAVE_TIMEOUT });
    await expect(page).toHaveURL(/\/cables$/);

    await page.goto(`/cables?q=${encodeURIComponent(label)}`);
    await expect(row).toContainText("Merah");
    await expect(row).toContainText("2,5 m");
    await jeda(page);

    await row.getByRole("button", { name: `Aksi untuk cable ${label}` }).click();
    await page.getByRole("menuitem", { name: "Lepas cable" }).click();
    const dialog = page.getByRole("alertdialog", { name: `Lepas cable ${label}?` });
    await expect(dialog).toContainText(
      `Sambungan ${server.name} · eth0 dan ${tor.name} · port5 diputus; kedua port menjadi kosong.`,
    );
    await jeda(page);
    await dialog.getByRole("button", { name: "Lepas cable" }).click();
    await expect(toast(page, "Cable dilepas")).toBeVisible({ timeout: SAVE_TIMEOUT });
    await expect(page.getByText("Tidak ada cable yang cocok.")).toBeVisible();
    await jeda(page);

    await page.goto(`/devices/${server.id}?tab=ports`);
    await expect(visible(page.getByRole("link", { name: "Sambungkan eth0" }))).toBeVisible();
  });
});

test.describe("KOM-36 panel dampak data demo (dibaca saja)", () => {
  test("US-IMP-03, US-IMP-04: ups-01 (jalur A) → 4 PDU-A ikut mati, device di belakangnya menyala lewat PDU-B kecuali srv-backup-01", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await login(page, ANDI);
    await page.goto(`/devices/${await demoDeviceId("ups-01")}?tab=ports`);
    const panel = visible(page.getByTestId("impact-panel"));
    await expect(panel).toContainText(
      "23 device terhubung ke ups-01: 4 langsung, 19 lewat device lain",
    );
    await expect(panel).toContainText("Daya (23)");
    await expect(panel).toContainText(
      "Bila ups-01 dimatikan: 5 ikut mati dan 18 tetap menyala lewat jalur cadangan.",
    );
    const row = (name: string) => panel.locator(`[data-device="${name}"]`);
    await expect(row("pdu-a01-a")).toContainText("Ikut mati, tanpa jalur cadangan");
    await expect(row("srv-db-01")).toContainText("lewat pdu-a01-a");
    await expect(row("srv-db-01")).toContainText("Tetap menyala lewat jalur cadangan");
    await expect(row("srv-backup-01")).toContainText("lewat pdu-a04-a");
    await expect(row("srv-backup-01")).toContainText("Ikut mati, tanpa jalur cadangan");
    await expect(panel.locator('[data-outcome="down"]')).toHaveCount(5);
    await expect(panel.locator('[data-outcome="backup"]')).toHaveCount(18);
    await jeda(page, 2000);

    await test.step("US-IMP-05: core-sw-01 → 4 switch ToR dan 12 server ikut terputus", async () => {
      await page.goto(`/devices/${await demoDeviceId("core-sw-01")}?tab=ports`);
      const core = visible(page.getByTestId("impact-panel"));
      // Ditambah dua PDU RK-A01 di hulu kelompok Daya (tanpa label).
      await expect(core).toContainText(
        "18 device terhubung ke core-sw-01: 6 langsung, 12 lewat device lain",
      );
      await expect(core).toContainText("Bila core-sw-01 dimatikan: 16 ikut terputus.");
      await expect(core.locator('[data-outcome="down"]')).toHaveCount(16);
      await expect(core.locator('[data-device="srv-web-01"]')).toContainText("lewat sw-tor-01");
      await jeda(page, 2000);
    });
  });
});

test.describe("US-AUTH-03 Viewer", () => {
  test("daftar cable dan panel dampak terbaca tanpa tombol Admin; form → Akses ditolak", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await login(page, SARI);
    await page.goto("/cables");
    await expect(page.getByRole("heading", { level: 1, name: "Cable" })).toBeVisible();
    // Total tidak dicek: tes Admin di worker lain bisa sedang menambah cable uji.
    await expect(page.getByRole("row", { name: /^C-0001/ })).toContainText("srv-web-01 · eth0");
    await expect(page.getByRole("link", { name: "Tambah cable" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Aksi untuk cable/ })).toHaveCount(0);

    await page.goto(`/devices/${await demoDeviceId("srv-db-01")}?tab=ports`);
    await expect(portRow(page, "eth0")).toContainText("sw-tor-01 · port2");
    await expect(page.getByRole("link", { name: /^Sambungkan/ })).toHaveCount(0);
    await expect(visible(page.getByTestId("impact-panel"))).toContainText(
      "3 device terhubung ke srv-db-01",
    );
    await jeda(page);

    const response = await page.goto("/cables/new");
    expect(response?.status()).toBe(403);
    await expect(page.getByRole("heading", { name: "Akses ditolak" })).toBeVisible();
  });
});
