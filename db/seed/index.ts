/**
 * `pnpm db:seed`: kembalikan database ke data demo (tech.md §11, NFR-08).
 * PR 3: akun demo + lokasi (site, room, rack). PR 5: katalog. PR 6: device. PR 7: cable.
 * PR 9: maintenance plan. PR 10: work order. PR 11: notifikasi dari jadwal otomatis.
 *
 * PERINGATAN: mengosongkan SEMUA tabel terlebih dahulu. Pastikan DATABASE_URL menunjuk
 * branch yang benar (lokal: branch Neon `dev`).
 */
import { existsSync } from "node:fs";

import { getDb } from "../../src/server/db/client";
import { resetDemoData } from "./reset";
import { DEMO_USERS } from "./users";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

async function main() {
  const password = process.env.SEED_PASSWORD;
  if (!password) {
    throw new Error("SEED_PASSWORD belum diisi. Isi di .env.local (lihat .env.example).");
  }
  const db = getDb();
  try {
    const summary = await resetDemoData(db, password);
    console.log(
      `Seed selesai: ${summary.users} akun demo (${DEMO_USERS.map((u) => u.email).join(", ")}), ` +
        `${summary.sites} site, ${summary.rooms} room, ${summary.racks} rack, ` +
        `${summary.manufacturers} manufacturer, ${summary.deviceFunctions} device function, ` +
        `${summary.models} model, ${summary.devices} device (${summary.ports} port), ${summary.cables} cable, ` +
        `${summary.plans} maintenance plan, ${summary.workOrders} work order, ` +
        `${summary.notifications} notifikasi.`,
    );
  } finally {
    await db.$client.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
