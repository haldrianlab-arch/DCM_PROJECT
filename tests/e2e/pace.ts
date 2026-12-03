import type { Page } from "@playwright/test";

/**
 * Jeda untuk video bukti testing (keputusan PR 5). Playwright mengisi form seketika, sehingga
 * di video modal hanya tampak sekejap. `jeda()` berhenti sebentar di langkah penting (modal
 * atau form terbuka, sebelum Simpan, setelah toast) agar penonton bisa mengikuti.
 *
 * Hanya aktif bila `E2E_JEDA=1`, yang diset `pnpm test:evidence`; CI dan `pnpm test:e2e`
 * tetap cepat.
 */
export const JEDA_AKTIF = process.env.E2E_JEDA === "1";

export async function jeda(page: Page, ms = 1000): Promise<void> {
  if (JEDA_AKTIF) await page.waitForTimeout(ms);
}
