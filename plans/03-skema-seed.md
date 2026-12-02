# PR 3: Skema + seed awal

Rencana ini disalin apa adanya ke `plans/03-skema-seed.md` (ikut di-commit) setelah disetujui.

| | |
|---|---|
| Branch | `feat/03-skema-seed` dari `main` (setelah `git checkout main` + `git pull`) |
| Judul PR | `PR 3: Skema database lengkap dan seed lokasi` |
| Acuan | tech.md §3, §4 (enum, tabel, kebijakan hapus, migrasi), §7 (`writeAudit`), §11 (seed), §15 baris 3, T7, T15; PRD Lampiran A (lokasi), Lampiran C (field), BR-05/06/07/08/14/15/17/22, US-LOC-01 AC4, US-RAK-01 AC1-2, US-AUD-01 AC1/AC3, NFR-06, NFR-08; design.md HAL-27, §5.1 |

## Konteks dan tujuan

PR 2 baru membuat tabel auth dan seed 4 akun demo. PR 3 menyiapkan **seluruh sisa skema database** (lokasi, katalog, device/port/cable, maintenance, notifikasi, audit log, counters, cron_runs) dalam satu migrasi, beserta dua fungsi bersama yang dipakai semua PR berikutnya: `writeAudit` (audit log dalam transaksi yang sama) dan `nextAssetTag`/`nextWoNumber` (nomor berurutan tanpa lompat). Seed diperluas dengan data lokasi. Tidak ada halaman baru; PR 4 dst. tinggal memakai tabel ini.

## Keputusan sesi ini (sudah dijawab tim)

1. **Room kedua di seed.** Kampus Utama berisi "Ruang Server Gedung A" (4 rack) dan "Ruang Server Gedung B" (kosong), mengikuti wireframe 02-inventaris dan design.md (pemilih room, contoh hapus room). PRD Lampiran A diperbarui ke v0.8.
2. **Aksi audit lengkap.** Enum `audit_action`: `create`, `update`, `delete`, `wo_start`, `wo_complete`, `wo_cancel`, `user_deactivate`, `user_activate`, `password_reset`, dengan label Indonesia di `lib/labels.ts`. Aksi baru di PR lain ditambah lewat migrasi. design.md HAL-27 diperbarui.
3. **CHECK sederhana tambahan** (di luar tech.md §4.2), dicatat di tech.md v0.4, masing-masing dites.

Keputusan teknis tanpa pertanyaan (sesuai ruang yang diberi tech.md, dicatat di tech.md v0.4):
- **Jenis objek audit** sebagai enum `audit_entity` berisi 11 jenis dari US-AUD-01 AC1: `site`, `room`, `rack`, `manufacturer`, `device_function`, `model`, `device`, `cable`, `maintenance_plan`, `work_order`, `user` (nilai tetap → enum, tech.md §4 pembuka).
- **Skema dipecah per kelompok** (tech.md §3 "satu file per kelompok bila membesar").
- **Counter memakai upsert** (`INSERT ... ON CONFLICT DO UPDATE ... RETURNING`): baris terkunci sampai transaksi selesai, rollback mengembalikan nomor, dan tidak perlu baris awal.
- **Seed jadi satu reset penuh** (`TRUNCATE` semua tabel dalam satu transaksi, lalu isi). Wajib, karena setelah PR 3 tabel lain mereferensikan `user` sehingga `seedUsers` lama (hapus tabel auth saja) akan gagal oleh FK RESTRICT.

## Rancangan

**Domain murni**
- `src/domain/enums.ts` (baru): daftar nilai enum tech.md §4.1 sebagai `as const` + tipe (`DEVICE_STATUSES`, `RACK_FACES`, `PORT_KINDS`, `CABLE_TYPES`, `INTERVAL_UNITS`, `WO_TYPES`, `WO_STATUSES`, `NOTIFICATION_TYPES`, `FUNCTION_CATEGORIES`, `AUDIT_ACTIONS`, `AUDIT_ENTITIES`). Pola sama dengan `ROLES`/`SKILLS` di `src/domain/roles.ts` (skema mengimpornya lewat path relatif agar drizzle-kit bisa membaca).
- `src/domain/identifiers.ts` (baru): `formatAssetTag(n)` → `DCM-0001`, `formatWoNumber(n)` → `WO-0001` (minimal 4 digit, BR-07, BR-15).
- `src/lib/labels.ts`: label Indonesia untuk semua enum baru (Stok/Aktif/Pensiun + Maintenance untuk status efektif, Depan/Belakang, Data/Power inlet/Power outlet, Cat6/Fiber/DAC/Power, hari/minggu/bulan, Preventif/Korektif, Terjadwal/Dikerjakan/Selesai/Dibatalkan, IT/Fasilitas, jenis notifikasi, aksi audit, jenis objek), teks mengikuti design.md.

**Skema (`src/server/db/schema/`)** menggantikan `schema.ts`: `index.ts` (ekspor semua), `enums.ts`, `auth.ts` (isi lama, tidak diubah), `locations.ts`, `catalog.ts`, `inventory.ts`, `maintenance.ts`, `system.ts`. `drizzle.config.ts` diarahkan ke `index.ts`; impor `@/server/db/schema` tetap jalan.
- Semua tabel dan constraint tech.md §4.2 apa adanya: unik per induk, CHECK `height_u` 1-60, CHECK BR-05, CHECK `is_uplink` hanya data, `port_a_id`/`port_b_id` unik + `<>`, CHECK `type = preventive ⇔ plan_id`, indeks unik parsial WO terbuka per plan (BR-08), indeks unik parsial notifikasi (NFR-06), `audit_logs` tanpa `updated_at`, `counters` pk `name`.
- Kolom `date` dengan `mode: "string"` (tech.md §5.4); `length_m` `numeric(6,2)`.
- FK `ON DELETE RESTRICT`, kecuali `ports.device_id`, `maintenance_plan_items.plan_id`, `work_order_items.work_order_id` = `CASCADE` (§4.3). FK ke `user` (teknisi, pelaku, penerima) RESTRICT; user tidak pernah dihapus, hanya dinonaktifkan.
- **CHECK tambahan:** `racks.power_capacity_w > 0`; `models.height_u` 0-60, `max_power_w >= 0`; `devices.position_u >= 1`, `face` dan `position_u` terisi berpasangan, `rack_id` kosong ⇒ `face`/`position_u` kosong; `cables.length_m > 0`; `maintenance_plans.interval_value > 0`.
- Indeks untuk kolom yang sering difilter: `devices` (room, rack, model, function, status), `work_orders` (device, technician, status, due), `notifications.user_id`, `audit_logs` (`entity_type`+`entity_id`, `at`, `actor_id`).
- Migrasi: `pnpm db:generate --name=inventory_maintenance` → `db/migrations/0001_inventory_maintenance.sql`. Ditinjau: hanya `CREATE`, tidak menyentuh tabel auth.

**Fungsi server**
- `src/server/db/client.ts`: tipe `Tx` (transaksi Drizzle) untuk dipakai bersama.
- `src/server/counters.ts`: `nextAssetTag(tx)`, `nextWoNumber(tx)` = upsert counter + `formatAssetTag`/`formatWoNumber`. Satu-satunya jalan membuat nomor (CLAUDE.md).
- `src/server/audit.ts`: `writeAudit(tx, { actorId | null, action, entityType, entityId, entityLabel, before?, after? })` + `auditSnapshot(row)` yang membuang `createdAt`, `updatedAt`, `password`, `token` dan mengubah `Date` ke ISO (tech.md §7). Tidak ada fungsi ubah atau hapus audit (US-AUD-01 AC3).

**Seed (`db/seed/`)**
- `reset.ts` (baru): `resetDemoData(db, password)`: satu transaksi → `TRUNCATE` semua tabel aplikasi → `seedUsers(tx)` → `seedLocations(tx)`.
- `users.ts`: `seedUsers` hanya menyisipkan (penghapusan pindah ke reset). `DEMO_USERS` tetap.
- `locations.ts` (baru): `DEMO_LOCATIONS`: Kampus Utama → Gedung A (`RK-A01` 42U, 5.000 W; `RK-A02` s.d. `RK-A04` 42U tanpa kapasitas) dan Gedung B (kosong).
- `index.ts`: memanggil `resetDemoData`; ringkasan jumlah per tabel di konsol.
- Seed belum memakai server action (belum ada; tech.md §11 "bila memungkinkan"). Seed tidak menulis audit log.

## AC dan aturan yang dicakup

| Kode | Cakupan di PR 3 | Tes |
|---|---|---|
| US-LOC-01 AC4 | Nama site unik; nama room unik per site, boleh sama di site lain (lapis database; pesan UI di PR 4) | Integrasi |
| US-RAK-01 AC1, AC2 | Tinggi bawaan 42U, CHECK 1-60; nama rack unik per room (lapis database) | Integrasi |
| US-AUD-01 AC1, AC3 | Tabel + `writeAudit` dalam transaksi yang sama (rollback ikut batal); tidak ada fungsi ubah/hapus. Pencatatan per entitas diuji di PR fiturnya | Unit + integrasi |
| BR-05 | CHECK Stok/Pensiun tanpa penempatan, Aktif wajib room | Integrasi |
| BR-06 (sebagian) | Satu port satu cable lewat unik `port_a_id`/`port_b_id`; port A ≠ B | Integrasi |
| BR-07, BR-15 | Nomor berurutan, unik, tanpa lompat saat rollback, aman bila bersamaan | Unit (format) + integrasi |
| BR-08 | Indeks unik parsial: plan tidak bisa punya dua WO terbuka; setelah Selesai boleh baru | Integrasi |
| BR-14 (pengaman) | RESTRICT: hapus room berisi rack ditolak database; hapus device ikut menghapus port-nya | Integrasi |
| BR-17 | CHECK jenis WO ⇔ maintenance plan asal | Integrasi |
| BR-22 (sebagian) | CHECK uplink hanya untuk port data | Integrasi |
| NFR-06 | Indeks unik notifikasi (selain `assigned`) menolak duplikat | Integrasi |
| NFR-08 | `pnpm db:seed` mengembalikan data demo dengan satu perintah; dua kali hasilnya sama | Integrasi |

Unit test BR-05/BR-08 versi domain (fungsi `domain/`) ditulis di PR fiturnya (PR 6, PR 10); PR 3 menguji lapis database.

## Tes yang ditulis

| Berkas | Isi |
|---|---|
| `tests/unit/identifiers.test.ts` | BR-07/BR-15: 1 → DCM-0001, 34 → DCM-0034, 10000 → DCM-10000; sama untuk WO |
| `tests/unit/audit-snapshot.test.ts` | Field sistem dan rahasia dibuang, `Date` jadi ISO, `null` tetap `null` |
| `tests/unit/labels.test.ts` | Setiap nilai enum punya label tidak kosong; contoh teks sesuai design.md |
| `tests/integration/schema.test.ts` | Setiap constraint di tabel AC di atas + CHECK tambahan. Data uji dibuat di transaksi yang di-rollback (helper `withRollback` + savepoint untuk mengharapkan pelanggaran), jadi tidak mengotori database |
| `tests/integration/counters.test.ts` | Berurutan 1, 2, 3; rollback tidak melompati nomor; 5 transaksi bersamaan → 1-5 tanpa ganda; dua counter tidak saling memengaruhi |
| `tests/integration/audit.test.ts` | Satu baris tertulis dengan pelaku, aksi, objek, before/after bersih; pelaku `null` = Sistem; rollback ikut membatalkan audit |
| `tests/integration/seed.test.ts` | Jumlah per tabel (4 user, 1 site, 2 room, 4 rack); RK-A01 5.000 W, lainnya kosong, semua 42U; Gedung B tanpa rack; seed dua kali hasil sama; reset tetap berhasil walau audit log mereferensikan user |
| `tests/integration/auth.test.ts`, `authz.test.ts` | Diganti memanggil `resetDemoData` |

E2E tidak berubah (tidak ada halaman baru); semua E2E PR 2 harus tetap lulus setelah migrasi.

## Dokumen yang diperbarui

- `plans/03-skema-seed.md` (rencana ini).
- `specs/tech.md` v0.4: §3 folder `schema/`; §4.1 daftar `audit_action` tetap + enum `audit_entity`; §4.2 CHECK tambahan dan counter upsert; §11 seed reset penuh dengan `TRUNCATE`; riwayat revisi.
- `specs/PRD.md` v0.8: Lampiran A lokasi (room Gedung B kosong); riwayat revisi.
- `specs/design.md`: HAL-27 kolom aksi menyebut aksi bermakna; naik versi + riwayat.
- `specs/README.md` (versi dokumen), `README.md` (struktur repo bila berubah; baris Build setelah merge).
- `CLAUDE.md`: komentar `pnpm db:seed` (bukan lagi "akun demo saja"), catatan tes integrasi (`resetDemoData`, data uji di transaksi rollback).
- `docs/penjelasan/pr-03-skema-seed.md` (pola PR 1/PR 2: tujuan, diagram relasi tabel sederhana, keputusan, pengujian, pertanyaan dosen).
- `docs/testing/` lewat `pnpm test:evidence`.
- `docs/devlog.md` sesi 15 + "Status saat ini".

Tidak ada dependensi baru dan tidak ada environment variable baru.

## Urutan kerja

1. `git checkout main`, `git pull`, buat `feat/03-skema-seed`, salin rencana ke `plans/03-skema-seed.md`.
2. Domain (`enums.ts`, `identifiers.ts`) + labels + unit test.
3. Pecah skema, tambah tabel, `pnpm db:generate`, tinjau SQL, `pnpm db:migrate` ke branch `dev`.
4. `counters.ts`, `audit.ts`, tipe `Tx` + tes integrasi.
5. Seed reset + lokasi, sesuaikan tes auth, tes seed.
6. Perbarui dokumen spec, CLAUDE.md, penjelasan PR 3.
7. Pemeriksaan lokal hijau → `pnpm test:evidence` → commit kecil → push → buka PR.
8. Setelah merge: devlog, Status saat ini, README baris Build.

## Yang perlu kamu siapkan

Sebelum mulai:
1. Pastikan `DATABASE_URL` di `.env.local` menunjuk branch Neon **`dev`** (seed dan tes mengosongkan semua tabel). `SEED_PASSWORD` sudah ada dari PR 2.
2. Tidak ada secret atau env baru di Vercel maupun GitHub.

Saat meninjau PR:
3. Tidak ada halaman baru di preview. Yang ditinjau: berkas `db/migrations/0001_inventory_maintenance.sql` di diff PR, CI hijau, dan preview masih bisa login (bukti migrasi berjalan di branch preview).

Setelah merge (aku tanyakan dulu): menjalankan `pnpm db:seed` ke produksi agar data lokasi muncul. Ini mengosongkan semua tabel produksi (akun demo dibuat ulang, sesi login yang aktif berakhir). Opsional: hapus project Neon Singapura yang masih tertunda dari sesi 14.

## Verifikasi

1. Lokal (branch `dev`): `pnpm db:migrate`, `pnpm db:seed` (dua kali), `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build`, `pnpm test:e2e` hijau.
2. `pnpm db:studio` atau query: 2 room, 4 rack, counter kosong; panggil `nextAssetTag` di tes menghasilkan DCM-0001.
3. CI: branch Neon sementara dimigrasi dari nol (0000 + 0001) dan semua tes hijau.
4. Preview: build menjalankan migrasi 0001 ke branch preview; login akun demo lewat `npx vercel curl` tetap berhasil.

## Pertanyaan terbuka

- Seed belum menulis audit log, sehingga halaman Audit log (PR 8) kosong setelah seed. Apakah data demo perlu riwayat audit diputuskan di PR 8.
- Lampiran A hanya ringkasan (jumlah device, cable, plan, WO); nama dan posisi tiap device ada di wireframe/mockup. Perlu dicocokkan saat PR 5-6 (contoh: estimasi daya RK-A01 di PRD 4.300 W, di wireframe 3.450 W).
