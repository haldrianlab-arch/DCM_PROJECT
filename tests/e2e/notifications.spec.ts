import { expect, test, type Page } from "@playwright/test";
import { eq, inArray, like } from "drizzle-orm";

import { addDays, todayWIB } from "@/domain/dates";
import { getDb } from "@/server/db/client";
import {
  auditLogs,
  maintenancePlanItems,
  maintenancePlans,
  notifications,
  user,
} from "@/server/db/schema";
import {
  createTestDevice,
  createTestRack,
  removeDeviceTestData,
  uniqueName,
} from "./fixtures/devices";
import { createTestUser, removeUserTestData, userPrefix } from "./fixtures/users";
import { createTestWo } from "./fixtures/work-orders";
import { login, PASSWORD, SARI } from "./helpers";
import { jeda } from "./pace";

/**
 * E2E jadwal otomatis dan notifikasi (HAL-05, HAL-13, HAL-15, KOM-28, KOM-30, MOD-08;
 * US-WO-01, US-NOTIF-01 s.d. 03; keputusan PR 11 P2, P3). Akun demo tidak dipakai untuk
 * notifikasi: setiap tes memakai Admin dan Teknisi uji milik worker sendiri, sehingga worker
 * desktop dan HP yang berjalan bersamaan tidak saling membaca atau menandai notifikasi yang
 * sama. Tombol "Jalankan jadwal otomatis" memproses seluruh database dev, jadi tes hanya
 * memeriksa WO dan notifikasi miliknya sendiri, tidak menghitung jumlah keseluruhan.
 */
test.skip(!PASSWORD, "SEED_PASSWORD kosong: jalankan pnpm db:seed dan isi .env.local.");

const prefixOf = (info: { project: { name: string }; workerIndex: number }) =>
  `tes-e2e-ntf-${info.project.name}-w${info.workerIndex}-`;

test.afterEach(async ({ page }) => {
  if (page.url() !== "about:blank") await page.waitForTimeout(500);
});

test.afterAll(async ({}, info) => {
  // WO dan notifikasinya dihapus bersama device uji; audit yang dilakukan Admin uji (tugaskan
  // teknisi) menahan user-nya (FK restrict), lalu user uji.
  await removeDeviceTestData(prefixOf(info));
  const db = getDb();
  const ids = db
    .select({ id: user.id })
    .from(user)
    .where(like(user.email, `${userPrefix(info)}%`));
  await db.delete(auditLogs).where(inArray(auditLogs.actorId, ids));
  await removeUserTestData(userPrefix(info));
});

/** Jadwal otomatis memproses semua plan di database dev (latensi Neon dari laptop). */
const CRON_TIMEOUT = 60_000;

async function testDevice(prefix: string) {
  const rack = await createTestRack(prefix);
  return createTestDevice(prefix, {
    roomId: rack.roomId,
    rackId: rack.id,
    face: "front",
    positionU: 14,
  });
}

/** HAL-05 dari tombol Notifikasi bar bawah (HP) atau "Lihat semua" di lonceng (desktop). */
async function openNotificationsPage(page: Page, isMobile: boolean) {
  if (isMobile) {
    await page
      .getByRole("navigation", { name: "Navigasi bawah" })
      .getByRole("link", { name: /Notifikasi/ })
      .click();
  } else {
    await page.getByTestId("notification-bell").click();
    await expect(page.getByRole("menu")).toBeVisible();
    await jeda(page);
    await page.getByRole("menuitem", { name: "Lihat semua" }).click();
  }
  await expect(page).toHaveURL(/\/notifications$/);
  await expect(page.getByRole("heading", { name: "Notifikasi", level: 1 })).toBeVisible();
}

test.describe("US-WO-01, US-NOTIF-02 jadwal otomatis (Admin)", () => {
  test("P2: Jalankan jadwal otomatis di HAL-13 membuat WO preventif; notifikasi WO belum punya teknisi membuka MOD-08 lalu teknisi ditugaskan", async ({
    page,
    isMobile,
  }, info) => {
    test.setTimeout(240_000);
    const prefix = prefixOf(info);
    const uPrefix = userPrefix(info);
    const admin = await createTestUser(uPrefix, PASSWORD, "Tes Admin", "admin");
    const tech = await createTestUser(uPrefix, PASSWORD, "Tes Teknisi");
    const device = await testDevice(prefix);
    const title = uniqueName(prefix, "Cek fisik otomatis");
    const db = getDb();
    const [plan] = await db
      .insert(maintenancePlans)
      .values({
        title,
        deviceId: device.id,
        intervalValue: 3,
        intervalUnit: "month",
        nextDue: addDays(todayWIB(), 5),
      })
      .returning();
    await db
      .insert(maintenancePlanItems)
      .values({ planId: plan.id, position: 0, text: "Cek lampu" });
    await login(page, admin.email);

    await test.step("HAL-13: tombol dan keterangan jadwal otomatis untuk Admin", async () => {
      await page.goto("/work-orders");
      await expect(page.getByTestId("last-cron-run")).toContainText("Jadwal otomatis");
      await jeda(page);
    });

    await test.step("Jalankan jadwal otomatis: toast ringkasan, WO preventif baru tampil", async () => {
      await page.getByRole("button", { name: "Jalankan jadwal otomatis" }).click();
      // Worker lain yang menekan tombol bersamaan bisa lebih dulu membuat WO ini; WO tetap satu.
      await expect(page.getByText(/^Jadwal otomatis selesai: /)).toBeVisible({
        timeout: CRON_TIMEOUT,
      });
      await jeda(page);
      await expect(page.getByTestId("last-cron-run")).toContainText(
        "Jadwal otomatis terakhir berjalan",
      );
      await page.getByRole("searchbox", { name: /Cari nomor WO/ }).fill(title);
      // Pencarian mengubah URL setelah jeda ketik; tunggu agar tidak menimpa navigasi berikutnya.
      await expect(page).toHaveURL(/[?&]q=/);
      await expect(page.getByText(title, { exact: true }).first()).toBeVisible({ timeout: 20_000 });
      await jeda(page);
    });

    await test.step("Notifikasi: WO belum punya teknisi, belum dibaca", async () => {
      await openNotificationsPage(page, isMobile);
      const note = page
        .getByTestId("notification")
        .filter({ hasText: `belum punya teknisi: ${title}` });
      await expect(note).toHaveAttribute("data-read", "false");
      await jeda(page);
      await note.click();
    });

    await test.step("HAL-15 dengan MOD-08 langsung terbuka; tugaskan teknisi", async () => {
      await expect(page).toHaveURL(/\/work-orders\/[0-9a-f-]+\?tugaskan=1$/, { timeout: 20_000 });
      const dialog = page.getByRole("dialog", { name: /^Tugaskan teknisi untuk WO-\d{4}$/ });
      await expect(dialog).toBeVisible();
      await jeda(page);
      await dialog.getByRole("combobox", { name: "Teknisi" }).click();
      await page.getByRole("option", { name: new RegExp(tech.name) }).click();
      await jeda(page);
      await dialog.getByRole("button", { name: "Simpan" }).click();
      await expect(page.getByText("Teknisi ditugaskan", { exact: true })).toBeVisible({
        timeout: 20_000,
      });
      await expect(page.getByTestId("wo-technician")).toHaveText(tech.name);
      await expect(page).not.toHaveURL(/tugaskan=1/);
      await jeda(page);
    });

    await test.step("Notifikasi yang dibuka tercatat sudah dibaca", async () => {
      await page.goto("/notifications");
      await expect(
        page.getByTestId("notification").filter({ hasText: `belum punya teknisi: ${title}` }),
      ).toHaveAttribute("data-read", "true");
      const rows = await db.select().from(notifications).where(eq(notifications.userId, tech.id));
      expect(rows.map((r) => r.type)).toEqual(["assigned"]);
    });
  });
});

test.describe("US-NOTIF-01, US-NOTIF-03 notifikasi Teknisi", () => {
  test("AC1-AC2: lonceng berangka, klik membuka WO dan menandai dibaca, Tandai semua sudah dibaca", async ({
    page,
    isMobile,
  }, info) => {
    test.setTimeout(180_000);
    const prefix = prefixOf(info);
    const tech = await createTestUser(userPrefix(info), PASSWORD, "Tes Teknisi");
    const device = await testDevice(prefix);
    const wo = await createTestWo(info, device.id, { technician: tech.email });
    // Penugasan dan pengingat disisipkan langsung (seperti yang ditulis action dan cron); pengingat
    // yang sudah ada membuat jadwal otomatis worker lain tidak menambah notifikasi untuk WO ini.
    await getDb()
      .insert(notifications)
      .values([
        {
          userId: tech.id,
          type: "assigned",
          workOrderId: wo.id,
          createdAt: new Date(Date.now() - 3 * 3_600_000),
        },
        { userId: tech.id, type: "due_reminder", workOrderId: wo.id },
      ]);
    await login(page, tech.email);

    await test.step("AC1: angka belum dibaca di lonceng (desktop) atau bar bawah (HP)", async () => {
      await page.goto("/my-tasks");
      const scope = isMobile
        ? page.getByRole("navigation", { name: "Navigasi bawah" })
        : page.getByTestId("notification-bell");
      await expect(scope.getByTestId("unread-badge")).toHaveText("2");
      await jeda(page);
    });

    await test.step("HAL-05: dua notifikasi belum dibaca dengan kalimat design.md", async () => {
      await openNotificationsPage(page, isMobile);
      const items = page.getByTestId("notification");
      await expect(items).toHaveCount(2);
      await expect(items.nth(0)).toContainText(`Tenggat ${wo.number} tinggal 2 hari`);
      await expect(items.nth(1)).toContainText(`${wo.number} ditugaskan kepada Anda: ${wo.title}`);
      await expect(items.nth(1)).toContainText("3 jam lalu");
      await jeda(page);
    });

    await test.step("AC2: klik penugasan membuka HAL-15 dan menandainya sudah dibaca", async () => {
      await page.getByTestId("notification").filter({ hasText: "ditugaskan kepada Anda" }).click();
      await expect(page).toHaveURL(new RegExp(`/work-orders/${wo.id}$`), { timeout: 20_000 });
      const scope = isMobile
        ? page.getByRole("navigation", { name: "Navigasi bawah" })
        : page.getByTestId("notification-bell");
      await expect(scope.getByTestId("unread-badge")).toHaveText("1");
      await jeda(page);
    });

    await test.step("AC2: Tandai semua sudah dibaca", async () => {
      await page.goto("/notifications");
      await page.getByRole("button", { name: "Tandai semua sudah dibaca" }).click();
      await expect(
        page.getByText("Semua notifikasi ditandai sudah dibaca", { exact: true }),
      ).toBeVisible();
      for (const item of await page.getByTestId("notification").all()) {
        await expect(item).toHaveAttribute("data-read", "true");
      }
      await expect(page.getByRole("button", { name: "Tandai semua sudah dibaca" })).toBeDisabled();
      await expect(page.getByTestId("unread-badge")).toHaveCount(0);
      await jeda(page);
    });
  });
});

test.describe("PRD §5 Viewer", () => {
  test("Viewer tidak punya lonceng atau tombol Notifikasi, dan HAL-05 ditolak", async ({
    page,
    isMobile,
  }) => {
    await login(page, SARI);
    await page.goto("/dashboard");
    if (isMobile) {
      await expect(
        page
          .getByRole("navigation", { name: "Navigasi bawah" })
          .getByRole("link", { name: /Notifikasi/ }),
      ).toHaveCount(0);
    } else {
      await expect(page.getByTestId("notification-bell")).toHaveCount(0);
    }
    await page.goto("/notifications");
    await expect(page.getByRole("heading", { name: "Akses ditolak" })).toBeVisible();
  });
});
