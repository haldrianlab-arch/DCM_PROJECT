# Bukti testing SIRAMA

Dibuat otomatis oleh `pnpm test:evidence` (`scripts/test-evidence.mjs`). Jangan diubah manual; jalankan ulang perintahnya.

| | |
|---|---|
| Waktu | 3 Des 2026, 05.29 WIB |
| Commit | `e4c60bb` (branch `feat/03-skema-seed`) |
| Node | v22.16.0 |
| Database | Neon branch `dev` (akun demo dari `pnpm db:seed`) |
| E2E | Build produksi (`next start`), Chromium desktop 1280 x 720 dan HP 375 x 812 |

## Ringkasan

| Pemeriksaan | Hasil | Durasi |
|---|---|---|
| Typecheck | Lulus | 4 detik |
| Lint | Lulus | 4 detik |
| Format | Lulus | 1 detik |
| Unit + integrasi (Vitest) | Lulus | 166 detik |
| Build produksi | Lulus | 7 detik |
| E2E (Playwright) | Lulus | 23 detik |

| Jenis tes | Jumlah | Lulus | Gagal | Dilewati |
|---|---|---|---|---|
| Unit (Vitest) | 231 | 231 | 0 | 0 |
| Integrasi (Vitest + Neon) | 54 | 54 | 0 | 0 |
| E2E (Playwright, desktop + HP) | 54 | 46 | 0 | 8 |

Tes E2E yang "Dilewati" sengaja hanya dijalankan di satu ukuran layar (misalnya sidebar hanya ada di desktop, bar bawah hanya di HP).

## Tes per PR

Kolom **PR** di setiap tabel menunjukkan PR (urutan Build di `specs/tech.md` §15) yang pertama menambahkan tes itu, atau yang terakhir mengganti judulnya. Ditentukan otomatis dari riwayat git: commit di `main` dibaca dari judul squash merge "PR N: ...", commit yang belum di-merge dari nama branch `feat/NN-...`.

| PR | Unit | Integrasi | Skenario E2E |
|---|---|---|---|
| PR 1 | 151 | 2 | 4 |
| PR 2 | 49 | 15 | 23 |
| PR 3 | 31 | 37 | 0 |

## Jenis pemeriksaan

| Jenis | Alat | Yang dibuktikan | Bukti |
|---|---|---|---|
| Typecheck | TypeScript (`tsc`) | Tipe data konsisten di seluruh kode | Baris Ringkasan |
| Lint | ESLint | Pola kode berbahaya, aturan `src/domain/` murni | Baris Ringkasan |
| Format | Prettier | Penulisan kode seragam | Baris Ringkasan |
| Unit | Vitest | Fungsi murni (aturan bisnis, peran, token) tanpa database | Tabel Unit di bawah |
| Integrasi | Vitest + Neon | Kode server dengan database sungguhan (login, hak akses, seed) | Tabel Integrasi di bawah |
| E2E (blackbox) | Playwright | Aplikasi dipakai seperti user di browser | Tabel E2E + video |

## E2E (Playwright)

Satu baris = satu skenario. Klik "video" untuk melihat rekamannya.

| No | PR | Kelompok | Skenario | Mencakup | Desktop | HP 375 px |
|---|---|---|---|---|---|---|
| 01 | PR 2 | US-AUTH-01 login | AC1: andi@kampus.ac.id masuk ke halaman awal perannya (/dashboard) | US-AUTH-01 AC1 | Lulus, [video](e2e/01-us-auth-01-login-ac1-andi-masuk-ke-halaman-awal-perannya-dashboard-desktop.webm) | Lulus, [video](e2e/01-us-auth-01-login-ac1-andi-masuk-ke-halaman-awal-perannya-dashboard-hp.webm) |
| 02 | PR 2 | US-AUTH-01 login | AC1: rina@kampus.ac.id masuk ke halaman awal perannya (/my-tasks) | US-AUTH-01 AC1 | Lulus, [video](e2e/02-us-auth-01-login-ac1-rina-masuk-ke-halaman-awal-perannya-my-tasks-desktop.webm) | Lulus, [video](e2e/02-us-auth-01-login-ac1-rina-masuk-ke-halaman-awal-perannya-my-tasks-hp.webm) |
| 03 | PR 2 | US-AUTH-01 login | AC1: joko@kampus.ac.id masuk ke halaman awal perannya (/my-tasks) | US-AUTH-01 AC1 | Lulus, [video](e2e/03-us-auth-01-login-ac1-joko-masuk-ke-halaman-awal-perannya-my-tasks-desktop.webm) | Lulus, [video](e2e/03-us-auth-01-login-ac1-joko-masuk-ke-halaman-awal-perannya-my-tasks-hp.webm) |
| 04 | PR 2 | US-AUTH-01 login | AC1: sari@kampus.ac.id masuk ke halaman awal perannya (/dashboard) | US-AUTH-01 AC1 | Lulus, [video](e2e/04-us-auth-01-login-ac1-sari-masuk-ke-halaman-awal-perannya-dashboard-desktop.webm) | Lulus, [video](e2e/04-us-auth-01-login-ac1-sari-masuk-ke-halaman-awal-perannya-dashboard-hp.webm) |
| 05 | PR 2 | US-AUTH-01 login | AC2: password salah → pesan umum, tetap di halaman login | US-AUTH-01 AC2 | Lulus, [video](e2e/05-us-auth-01-login-ac2-password-salah-pesan-umum-tetap-di-halaman-login-desktop.webm) | Lulus, [video](e2e/05-us-auth-01-login-ac2-password-salah-pesan-umum-tetap-di-halaman-login-hp.webm) |
| 06 | PR 2 | US-AUTH-01 login | AC2: email tidak terdaftar → pesan yang sama | US-AUTH-01 AC2 | Lulus, [video](e2e/06-us-auth-01-login-ac2-email-tidak-terdaftar-pesan-yang-sama-desktop.webm) | Lulus, [video](e2e/06-us-auth-01-login-ac2-email-tidak-terdaftar-pesan-yang-sama-hp.webm) |
| 07 | PR 2 | US-AUTH-01 login | AC3: akun dinonaktifkan → ditolak dengan pesan yang sama | US-AUTH-01 AC3 | Lulus, [video](e2e/07-us-auth-01-login-ac3-akun-dinonaktifkan-ditolak-dengan-pesan-yang-sama-desktop.webm) | Lulus, [video](e2e/07-us-auth-01-login-ac3-akun-dinonaktifkan-ditolak-dengan-pesan-yang-sama-hp.webm) |
| 08 | PR 2 | US-AUTH-01 login | AC4: belum login → ke halaman login, lalu kembali ke tujuan | US-AUTH-01 AC4 | Lulus, [video](e2e/08-us-auth-01-login-ac4-belum-login-ke-halaman-login-lalu-kembali-ke-tuju-desktop.webm) | Lulus, [video](e2e/08-us-auth-01-login-ac4-belum-login-ke-halaman-login-lalu-kembali-ke-tuju-hp.webm) |
| 09 | PR 2 | US-AUTH-01 login | AC4: halaman yang belum dibuat pun tetap meminta login dulu | US-AUTH-01 AC4 | Lulus, [video](e2e/09-us-auth-01-login-ac4-halaman-yang-belum-dibuat-pun-tetap-meminta-login-desktop.webm) | Lulus, [video](e2e/09-us-auth-01-login-ac4-halaman-yang-belum-dibuat-pun-tetap-meminta-login-hp.webm) |
| 10 | PR 2 | US-AUTH-01 login | AC4: halaman awal / tanpa login → halaman login | US-AUTH-01 AC4 | Lulus, [video](e2e/10-us-auth-01-login-ac4-halaman-awal-tanpa-login-halaman-login-desktop.webm) | Lulus, [video](e2e/10-us-auth-01-login-ac4-halaman-awal-tanpa-login-halaman-login-hp.webm) |
| 11 | PR 2 | US-AUTH-01 login | AC5: tidak ada tautan pendaftaran atau lupa password | US-AUTH-01 AC5 | Lulus, [video](e2e/11-us-auth-01-login-ac5-tidak-ada-tautan-pendaftaran-atau-lupa-password-desktop.webm) | Lulus, [video](e2e/11-us-auth-01-login-ac5-tidak-ada-tautan-pendaftaran-atau-lupa-password-hp.webm) |
| 12 | PR 2 | US-AUTH-01 login | password dapat ditampilkan dan disembunyikan | US-AUTH-01 | Lulus, [video](e2e/12-us-auth-01-login-password-dapat-ditampilkan-dan-disembunyikan-desktop.webm) | Lulus, [video](e2e/12-us-auth-01-login-password-dapat-ditampilkan-dan-disembunyikan-hp.webm) |
| 13 | PR 2 | US-AUTH-03 AC2 menu sesuai peran | desktop: sidebar Admin punya Administrasi, tanpa Tugas saya | US-AUTH-03 AC2 | Lulus, [video](e2e/13-us-auth-03-ac2-menu-sesuai-peran-desktop-sidebar-admin-punya-administr-desktop.webm) | Dilewati |
| 14 | PR 2 | US-AUTH-03 AC2 menu sesuai peran | desktop: sidebar Teknisi punya Tugas saya, tanpa Administrasi | US-AUTH-03 AC2 | Lulus, [video](e2e/14-us-auth-03-ac2-menu-sesuai-peran-desktop-sidebar-teknisi-punya-tugas-s-desktop.webm) | Dilewati |
| 15 | PR 2 | US-AUTH-03 AC2 menu sesuai peran | desktop: sidebar Viewer tanpa Tugas saya dan tanpa Administrasi | US-AUTH-03 AC2 | Lulus, [video](e2e/15-us-auth-03-ac2-menu-sesuai-peran-desktop-sidebar-viewer-tanpa-tugas-sa-desktop.webm) | Dilewati |
| 16 | PR 2 | US-AUTH-03 AC2 menu sesuai peran | HP: bar bawah rina@kampus.ac.id sesuai design.md §5.4 | US-AUTH-03 AC2 | Dilewati | Lulus, [video](e2e/16-us-auth-03-ac2-menu-sesuai-peran-hp-bar-bawah-rina-sesuai-design-md-5-hp.webm) |
| 17 | PR 2 | US-AUTH-03 AC2 menu sesuai peran | HP: bar bawah andi@kampus.ac.id sesuai design.md §5.4 | US-AUTH-03 AC2 | Dilewati | Lulus, [video](e2e/17-us-auth-03-ac2-menu-sesuai-peran-hp-bar-bawah-andi-sesuai-design-md-5-hp.webm) |
| 18 | PR 2 | US-AUTH-03 AC2 menu sesuai peran | HP: bar bawah sari@kampus.ac.id sesuai design.md §5.4 | US-AUTH-03 AC2 | Dilewati | Lulus, [video](e2e/18-us-auth-03-ac2-menu-sesuai-peran-hp-bar-bawah-sari-sesuai-design-md-5-hp.webm) |
| 19 | PR 2 | US-AUTH-03 AC2 menu sesuai peran | HP: menu MOD-10 berisi menu dan tombol Keluar | US-AUTH-03 AC2; MOD-10 | Dilewati | Lulus, [video](e2e/19-us-auth-03-ac2-menu-sesuai-peran-hp-menu-mod-10-berisi-menu-dan-tombol-hp.webm) |
| 20 | PR 2 | keluar dan halaman pesan | Keluar mengakhiri sesi | — | Lulus, [video](e2e/20-keluar-dan-halaman-pesan-keluar-mengakhiri-sesi-desktop.webm) | Dilewati |
| 21 | PR 2 | keluar dan halaman pesan | HAL-30: alamat tidak dikenal → Halaman tidak ditemukan | HAL-30 | Lulus, [video](e2e/21-keluar-dan-halaman-pesan-hal-30-alamat-tidak-dikenal-halaman-tidak-dit-desktop.webm) | Lulus, [video](e2e/21-keluar-dan-halaman-pesan-hal-30-alamat-tidak-dikenal-halaman-tidak-dit-hp.webm) |
| 22 | PR 2 | keluar dan halaman pesan | HAL-29: Admin membuka Tugas saya (khusus Teknisi) → Akses ditolak | HAL-29 | Lulus, [video](e2e/22-keluar-dan-halaman-pesan-hal-29-admin-membuka-tugas-saya-khusus-teknis-desktop.webm) | Lulus, [video](e2e/22-keluar-dan-halaman-pesan-hal-29-admin-membuka-tugas-saya-khusus-teknis-hp.webm) |
| 23 | PR 2 | smoke halaman | halaman login tampil tanpa error dan tanpa scroll horizontal | — | Lulus, [video](e2e/23-smoke-halaman-halaman-login-tampil-tanpa-error-dan-tanpa-scroll-horizo-desktop.webm) | Lulus, [video](e2e/23-smoke-halaman-halaman-login-tampil-tanpa-error-dan-tanpa-scroll-horizo-hp.webm) |
| 24 | PR 1 | smoke halaman | tombol utama memakai token air dan lebih gelap saat disorot | — | Lulus, [video](e2e/24-smoke-halaman-tombol-utama-memakai-token-air-dan-lebih-gelap-saat-diso-desktop.webm) | Lulus, [video](e2e/24-smoke-halaman-tombol-utama-memakai-token-air-dan-lebih-gelap-saat-diso-hp.webm) |
| 25 | PR 1 | smoke halaman | setiap token warna tersedia sebagai variabel CSS di browser | — | Lulus, [video](e2e/25-smoke-halaman-setiap-token-warna-tersedia-sebagai-variabel-css-di-brow-desktop.webm) | Lulus, [video](e2e/25-smoke-halaman-setiap-token-warna-tersedia-sebagai-variabel-css-di-brow-hp.webm) |
| 26 | PR 1 | smoke route | halaman /dev/components tidak tersedia di build produksi | — | Lulus | Lulus |
| 27 | PR 1 | smoke route | route cron menolak tanpa CRON_SECRET | — | Lulus | Lulus |

## Integrasi (Vitest + database Neon)

### `tests/integration/audit.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | writeAudit (US-AUD-01) | US-AUD-01 AC1: mencatat waktu, pelaku, aksi, objek, dan data sebelum-sesudah | Lulus | 947 ms |
| PR 3 | writeAudit (US-AUD-01) | US-AUD-01 AC1: pelaku kosong berarti Sistem (cron); aksi Buat tanpa data sebelum | Lulus | 1180 ms |
| PR 3 | writeAudit (US-AUD-01) | US-AUD-01 AC1: perubahan yang gagal tidak meninggalkan catatan audit | Lulus | 1155 ms |
| PR 3 | writeAudit (US-AUD-01) | US-AUD-01 AC3: modul audit hanya menyediakan fungsi tulis, tanpa ubah atau hapus | Lulus | 0 ms |

### `tests/integration/auth.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 2 | login (US-AUTH-01) | AC1: andi@kampus.ac.id login berhasil dengan peran admin | Lulus | 1467 ms |
| PR 2 | login (US-AUTH-01) | AC1: rina@kampus.ac.id login berhasil dengan peran technician | Lulus | 1061 ms |
| PR 2 | login (US-AUTH-01) | AC1: joko@kampus.ac.id login berhasil dengan peran technician | Lulus | 1034 ms |
| PR 2 | login (US-AUTH-01) | AC1: sari@kampus.ac.id login berhasil dengan peran viewer | Lulus | 1033 ms |
| PR 2 | login (US-AUTH-01) | AC1: email tidak peka huruf besar dan spasi | Lulus | 1044 ms |
| PR 2 | login (US-AUTH-01) | AC2: password salah → pesan umum | Lulus | 562 ms |
| PR 2 | login (US-AUTH-01) | AC2: email tidak terdaftar dan isian tidak valid → pesan yang sama | Lulus | 319 ms |
| PR 2 | login (US-AUTH-01) | AC3: akun dinonaktifkan → ditolak dengan pesan yang sama dan sesinya berakhir | Lulus | 6151 ms |
| PR 2 | login (US-AUTH-01) | AC5: pendaftaran mandiri ditolak | Lulus | 246 ms |
| PR 2 | tabel user dan seed | Teknisi wajib punya keahlian (CHECK user_technician_skill) | Lulus | 246 ms |

### `tests/integration/authz.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 2 | authorize (US-AUTH-03) | tanpa sesi → unauthenticated | Lulus | 3 ms |
| PR 2 | authorize (US-AUTH-03) | aksi khusus Admin ditolak untuk technician, walau dikirim langsung ke server | Lulus | 487 ms |
| PR 2 | authorize (US-AUTH-03) | aksi khusus Admin ditolak untuk viewer, walau dikirim langsung ke server | Lulus | 492 ms |
| PR 2 | authorize (US-AUTH-03) | Admin diizinkan dan menerima data user | Lulus | 491 ms |
| PR 2 | authorize (US-AUTH-03) | aksi untuk beberapa peran: Teknisi diizinkan, Viewer tidak | Lulus | 965 ms |

### `tests/integration/counters.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | counter nomor berurutan (BR-07, BR-15) | BR-07: asset tag berurutan mulai DCM-0001 | Lulus | 2120 ms |
| PR 3 | counter nomor berurutan (BR-07, BR-15) | BR-07: transaksi yang gagal tidak membuat nomor melompat | Lulus | 2310 ms |
| PR 3 | counter nomor berurutan (BR-07, BR-15) | BR-15: lima transaksi bersamaan mendapat nomor WO berbeda tanpa celah | Lulus | 2316 ms |
| PR 3 | counter nomor berurutan (BR-07, BR-15) | BR-07, BR-15: counter asset tag dan nomor WO tidak saling memengaruhi | Lulus | 1616 ms |

### `tests/integration/db.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 1 | koneksi database | select 1 | Lulus | 977 ms |
| PR 1 | koneksi database | transaksi interaktif tersedia | Lulus | 713 ms |

### `tests/integration/schema.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | skema database: constraint › lokasi | US-LOC-01 AC4: nama site unik | Lulus | 2142 ms |
| PR 3 | skema database: constraint › lokasi | US-LOC-01 AC4: nama room unik di site yang sama, boleh sama di site lain | Lulus | 4206 ms |
| PR 3 | skema database: constraint › lokasi | US-RAK-01 AC1: tinggi rack bawaan 42U dan harus 1-60 | Lulus | 4213 ms |
| PR 3 | skema database: constraint › lokasi | US-RAK-01 AC2: nama rack unik di room yang sama | Lulus | 3252 ms |
| PR 3 | skema database: constraint › lokasi | kapasitas daya rack, bila diisi, harus lebih dari 0 | Lulus | 3272 ms |
| PR 3 | skema database: constraint › lokasi | BR-14: room yang masih berisi rack tidak bisa dihapus (RESTRICT) | Lulus | 3238 ms |
| PR 3 | skema database: constraint › katalog | tinggi model 0-60 (0 = device 0U) dan daya maksimum tidak negatif | Lulus | 4669 ms |
| PR 3 | skema database: constraint › katalog | BR-22: uplink hanya untuk port template jenis data | Lulus | 3230 ms |
| PR 3 | skema database: constraint › katalog | hapus model ikut menghapus port template-nya | Lulus | 3499 ms |
| PR 3 | skema database: constraint › device (BR-05) | BR-05: device Stok atau Pensiun tidak boleh punya penempatan | Lulus | 4872 ms |
| PR 3 | skema database: constraint › device (BR-05) | BR-05: device Aktif wajib punya room; tanpa rack boleh (berdiri di lantai room) | Lulus | 4202 ms |
| PR 3 | skema database: constraint › device (BR-05) | sisi dan posisi U berpasangan, hanya di dalam rack, dan posisi minimal U1 | Lulus | 5580 ms |
| PR 3 | skema database: constraint › device (BR-05) | asset tag dan nama unik; serial unik bila diisi, boleh kosong di banyak device | Lulus | 6092 ms |
| PR 3 | skema database: constraint › device (BR-05) | BR-14: hapus device ikut menghapus port-nya; rack berisi device tidak bisa dihapus | Lulus | 3711 ms |
| PR 3 | skema database: constraint › port dan cable | BR-22: uplink hanya untuk port jenis data; nama port unik per device | Lulus | 3987 ms |
| PR 3 | skema database: constraint › port dan cable | BR-06: satu port hanya satu cable (di kolom A maupun B) dan ujungnya harus berbeda | Lulus | 5809 ms |
| PR 3 | skema database: constraint › port dan cable | label cable unik dan panjang, bila diisi, lebih dari 0 | Lulus | 4901 ms |
| PR 3 | skema database: constraint › port dan cable | port yang masih tersambung cable tidak bisa dihapus (RESTRICT) | Lulus | 3977 ms |
| PR 3 | skema database: constraint › maintenance | interval maintenance plan harus lebih dari 0 | Lulus | 3284 ms |
| PR 3 | skema database: constraint › maintenance | BR-17: WO preventif wajib punya maintenance plan asal, WO korektif tidak boleh | Lulus | 4899 ms |
| PR 3 | skema database: constraint › maintenance | BR-08: satu maintenance plan hanya boleh punya satu WO terbuka | Lulus | 5618 ms |
| PR 3 | skema database: constraint › maintenance | BR-15: nomor WO unik | Lulus | 3967 ms |
| PR 3 | skema database: constraint › maintenance | NFR-06: notifikasi pengingat tidak bisa ganda; penugasan boleh berulang | Lulus | 4946 ms |

### `tests/integration/seed.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | seed data demo (NFR-08) | NFR-08: mengosongkan semua tabel aplikasi, termasuk tabel PR 3 | Lulus | 2 ms |
| PR 3 | seed data demo (NFR-08) | NFR-08: berisi 4 akun demo, 1 site, 2 room, dan 4 rack | Lulus | 3823 ms |
| PR 3 | seed data demo (NFR-08) | NFR-08: lokasi sesuai PRD Lampiran A (Gedung A berisi RK-A01 s.d. RK-A04, Gedung B kosong) | Lulus | 3206 ms |
| PR 3 | seed data demo (NFR-08) | NFR-08: dijalankan dua kali hasilnya sama, dan counter mulai lagi dari 0001 | Lulus | 6344 ms |
| PR 3 | seed data demo (NFR-08) | NFR-08: tetap berhasil walau audit log mereferensikan akun demo | Lulus | 5637 ms |
| PR 3 | seed data demo (NFR-08) | seed menolak password pendek | Lulus | 1 ms |

## Unit (Vitest)

### `tests/unit/audit-snapshot.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | auditSnapshot (US-AUD-01 AC1) | menyimpan field bisnis dan membuang waktu sistem | Lulus | 1 ms |
| PR 3 | auditSnapshot (US-AUD-01 AC1) | tidak pernah mencatat password atau token | Lulus | 0 ms |
| PR 3 | auditSnapshot (US-AUD-01 AC1) | tanggal menjadi teks ISO, termasuk di dalam objek bersarang | Lulus | 1 ms |
| PR 3 | auditSnapshot (US-AUD-01 AC1) | field undefined dibuang; tanggal bisnis bertipe teks tetap apa adanya | Lulus | 0 ms |
| PR 3 | auditSnapshot (US-AUD-01 AC1) | sisi kosong (sebelum untuk Buat, sesudah untuk Hapus) menjadi null | Lulus | 0 ms |

### `tests/unit/base-url.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 2 | normalizeOrigin | "https://dcmproject.vercel.app" → https://dcmproject.vercel.app | Lulus | 2 ms |
| PR 2 | normalizeOrigin | "https://dcmproject.vercel.app/" → https://dcmproject.vercel.app | Lulus | 0 ms |
| PR 2 | normalizeOrigin | "https://dcmproject.vercel.app/login" → https://dcmproject.vercel.app | Lulus | 0 ms |
| PR 2 | normalizeOrigin | "dcmproject.vercel.app" → https://dcmproject.vercel.app | Lulus | 0 ms |
| PR 2 | normalizeOrigin | "  dcmproject.vercel.app  " → https://dcmproject.vercel.app | Lulus | 0 ms |
| PR 2 | normalizeOrigin | "\"https://dcmproject.vercel.app\"" → https://dcmproject.vercel.app | Lulus | 0 ms |
| PR 2 | normalizeOrigin | "'dcmproject.vercel.app'" → https://dcmproject.vercel.app | Lulus | 0 ms |
| PR 2 | normalizeOrigin | "http://localhost:3000" → http://localhost:3000 | Lulus | 0 ms |
| PR 2 | normalizeOrigin | "localhost:3100" → http://localhost:3100 | Lulus | 1 ms |
| PR 2 | normalizeOrigin | "HTTPS://DCMPROJECT.VERCEL.APP" → https://dcmproject.vercel.app | Lulus | 0 ms |
| PR 2 | normalizeOrigin | nilai rusak undefined → null | Lulus | 0 ms |
| PR 2 | normalizeOrigin | nilai rusak "" → null | Lulus | 0 ms |
| PR 2 | normalizeOrigin | nilai rusak "   " → null | Lulus | 0 ms |
| PR 2 | normalizeOrigin | nilai rusak "\"\"" → null | Lulus | 0 ms |
| PR 2 | normalizeOrigin | nilai rusak "https://" → null | Lulus | 0 ms |
| PR 2 | normalizeOrigin | nilai rusak "bukan url sama sekali" → null | Lulus | 0 ms |
| PR 2 | normalizeOrigin | nilai rusak "http://a b.com" → null | Lulus | 0 ms |
| PR 2 | resolveBaseUrl | memakai BETTER_AUTH_URL bila valid (lokal dan produksi) | Lulus | 0 ms |
| PR 2 | resolveBaseUrl | preview tanpa BETTER_AUTH_URL memakai URL branch dari Vercel | Lulus | 0 ms |
| PR 2 | resolveBaseUrl | BETTER_AUTH_URL rusak tidak menggagalkan build: kembali ke URL Vercel | Lulus | 0 ms |
| PR 2 | resolveBaseUrl | produksi dengan BETTER_AUTH_URL rusak memakai domain utama, bukan alamat branch | Lulus | 0 ms |
| PR 2 | resolveBaseUrl | tanpa sumber apa pun → undefined (Better Auth memakai origin permintaan) | Lulus | 0 ms |
| PR 2 | resolveTrustedOrigins | menggabungkan semua sumber yang valid tanpa duplikat dan tanpa nilai rusak | Lulus | 1 ms |

### `tests/unit/cron-route.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 1 | isAuthorizedCron | menolak bila CRON_SECRET belum diisi, walau header ada | Lulus | 2 ms |
| PR 1 | isAuthorizedCron | menolak tanpa header | Lulus | 0 ms |
| PR 1 | isAuthorizedCron | menolak secret salah atau tanpa awalan Bearer | Lulus | 1 ms |
| PR 1 | isAuthorizedCron | menerima header yang benar | Lulus | 0 ms |
| PR 1 | GET /api/cron/daily | 401 tanpa header Authorization | Lulus | 19 ms |
| PR 1 | GET /api/cron/daily | 401 dengan secret salah | Lulus | 1 ms |
| PR 1 | GET /api/cron/daily | 200 dengan secret benar | Lulus | 1 ms |

### `tests/unit/document-index.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | indeks dokumen (DOKUMEN.md) | setiap berkas .md di repo tercatat di DOKUMEN.md | Lulus | 8 ms |
| PR 3 | indeks dokumen (DOKUMEN.md) | setiap berkas .md yang disebut DOKUMEN.md benar-benar ada | Lulus | 4 ms |

### `tests/unit/identifiers.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | format asset tag (BR-07) | BR-07: 1 → DCM-0001 | Lulus | 2 ms |
| PR 3 | format asset tag (BR-07) | BR-07: 34 → DCM-0034 | Lulus | 0 ms |
| PR 3 | format asset tag (BR-07) | BR-07: 9999 → DCM-9999 | Lulus | 0 ms |
| PR 3 | format asset tag (BR-07) | BR-07: 10000 → DCM-10000 | Lulus | 0 ms |
| PR 3 | format asset tag (BR-07) | BR-07: nomor tidak sah (0) ditolak | Lulus | 0 ms |
| PR 3 | format asset tag (BR-07) | BR-07: nomor tidak sah (-1) ditolak | Lulus | 0 ms |
| PR 3 | format asset tag (BR-07) | BR-07: nomor tidak sah (1.5) ditolak | Lulus | 0 ms |
| PR 3 | format asset tag (BR-07) | BR-07: nomor tidak sah (NaN) ditolak | Lulus | 0 ms |
| PR 3 | format nomor WO (BR-15) | BR-15: 1 → WO-0001 | Lulus | 1 ms |
| PR 3 | format nomor WO (BR-15) | BR-15: 12 → WO-0012 | Lulus | 0 ms |
| PR 3 | format nomor WO (BR-15) | BR-15: 10000 → WO-10000 | Lulus | 0 ms |
| PR 3 | format nomor WO (BR-15) | BR-15: nomor 0 ditolak | Lulus | 0 ms |

### `tests/unit/labels.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | label enum bahasa Indonesia | kategori device function: setiap nilai punya label, tanpa label berlebih | Lulus | 3 ms |
| PR 3 | label enum bahasa Indonesia | status device: setiap nilai punya label, tanpa label berlebih | Lulus | 1 ms |
| PR 3 | label enum bahasa Indonesia | sisi rack: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | jenis port: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | tipe cable: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | satuan interval: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | jenis WO: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | status WO: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | jenis notifikasi: setiap nilai punya label, tanpa label berlebih | Lulus | 1 ms |
| PR 3 | label enum bahasa Indonesia | aksi audit: setiap nilai punya label, tanpa label berlebih | Lulus | 1 ms |
| PR 3 | label enum bahasa Indonesia | jenis objek audit: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | teks sesuai design.md dan PRD | Lulus | 0 ms |

### `tests/unit/no-raw-colors.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 1 | tidak ada warna atau ukuran di luar token | ada berkas yang diperiksa | Lulus | 2 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\dashboard\page.tsx | Lulus | 3 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\layout.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\my-tasks\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(auth)\login\login-form.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(auth)\login\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\api\auth\[...all]\route.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\api\cron\daily\route.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\dev\components\page.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\forbidden.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\layout.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\not-found.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\_showcase\showcase.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\bottom-nav.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\logo.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\message-page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\mobile-menu.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\nav-icons.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\nav-list.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\page-header.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\sidebar.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\user-menu.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\badge.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\button.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\form-field.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\input.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\password-input.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\enums.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\identifiers.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\roles.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\lib\labels.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\lib\use-stored-value.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\lib\utils.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\proxy.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\actions\auth.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\audit.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\auth.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\authz-constants.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\authz.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\base-url.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\counters.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\cron\auth.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\client.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\auth.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\catalog.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\columns.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\enums.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\index.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\inventory.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\locations.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\maintenance.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\system.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\sign-in.ts | Lulus | 0 ms |

### `tests/unit/roles.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 2 | homePathFor (design.md §5.2, US-AUTH-01 AC1) | Admin dan Viewer ke Dashboard, Teknisi ke Tugas saya | Lulus | 2 ms |
| PR 2 | isRole | hanya menerima tiga peran | Lulus | 0 ms |
| PR 2 | isSafeNextPath (cegah pengalihan ke situs lain) | menerima path internal /devices/123 | Lulus | 0 ms |
| PR 2 | isSafeNextPath (cegah pengalihan ke situs lain) | menerima path internal /racks/abc?tab=port | Lulus | 0 ms |
| PR 2 | isSafeNextPath (cegah pengalihan ke situs lain) | menerima path internal /my-tasks | Lulus | 0 ms |
| PR 2 | isSafeNextPath (cegah pengalihan ke situs lain) | menerima path internal /a/DCM-0001 | Lulus | 0 ms |
| PR 2 | isSafeNextPath (cegah pengalihan ke situs lain) | menolak "//evil.example" | Lulus | 0 ms |
| PR 2 | isSafeNextPath (cegah pengalihan ke situs lain) | menolak "/\\evil.example" | Lulus | 0 ms |
| PR 2 | isSafeNextPath (cegah pengalihan ke situs lain) | menolak "https://evil.example" | Lulus | 1 ms |
| PR 2 | isSafeNextPath (cegah pengalihan ke situs lain) | menolak "javascript:alert(1)" | Lulus | 0 ms |
| PR 2 | isSafeNextPath (cegah pengalihan ke situs lain) | menolak "devices" | Lulus | 0 ms |
| PR 2 | isSafeNextPath (cegah pengalihan ke situs lain) | menolak "" | Lulus | 0 ms |
| PR 2 | isSafeNextPath (cegah pengalihan ke situs lain) | menolak "/login" | Lulus | 0 ms |
| PR 2 | isSafeNextPath (cegah pengalihan ke situs lain) | menolak "/login?next=/x" | Lulus | 0 ms |
| PR 2 | isSafeNextPath (cegah pengalihan ke situs lain) | menolak "/api/auth/sign-out" | Lulus | 0 ms |
| PR 2 | isSafeNextPath (cegah pengalihan ke situs lain) | menolak "/api" | Lulus | 0 ms |
| PR 2 | isSafeNextPath (cegah pengalihan ke situs lain) | menolak "/x\nSet-Cookie: a=b" | Lulus | 0 ms |
| PR 2 | isSafeNextPath (cegah pengalihan ke situs lain) | menolak bukan string dan path terlalu panjang | Lulus | 0 ms |
| PR 2 | sidebarFor (design.md §5.3, US-AUTH-03 AC2) | grup Administrasi hanya untuk Admin | Lulus | 1 ms |
| PR 2 | sidebarFor (design.md §5.3, US-AUTH-03 AC2) | Tugas saya hanya untuk Teknisi, tepat setelah Dashboard | Lulus | 1 ms |
| PR 2 | sidebarFor (design.md §5.3, US-AUTH-03 AC2) | urutan grup dan isinya sesuai design.md §5.3 | Lulus | 0 ms |
| PR 2 | bottomNavFor (design.md §5.4) | isi bar bawah per peran, kiri ke kanan | Lulus | 0 ms |
| PR 2 | bottomNavFor (design.md §5.4) | Viewer tidak punya Notifikasi (tidak menerima notifikasi, PRD §5) | Lulus | 0 ms |
| PR 2 | menu aktif dan grup terbuka | halaman turunan mengaktifkan menu induknya | Lulus | 0 ms |
| PR 2 | menu aktif dan grup terbuka | detail rack mengaktifkan menu Lokasi (wireframe 00-kerangka) | Lulus | 0 ms |
| PR 2 | menu aktif dan grup terbuka | grup yang berisi halaman aktif terbuka otomatis | Lulus | 1 ms |

### `tests/unit/tokens.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 1 | token design system di globals.css | warna ink | Lulus | 2 ms |
| PR 1 | token design system di globals.css | warna ink-muted | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna surface | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna canvas | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna sidebar | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna muted | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna line | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna line-strong | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna air | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna air-soft | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna air-ring | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna on-fill | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna overlay | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna status-green | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna status-green-soft | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna status-green-text | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna status-green-line | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna status-amber | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna status-amber-soft | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna status-amber-text | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna status-amber-line | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna status-indigo | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna status-indigo-soft | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna status-indigo-text | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna status-indigo-line | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna status-gray | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna status-gray-soft | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna status-gray-text | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna status-gray-line | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna status-gray-dark | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna status-gray-dark-soft | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna status-gray-dark-text | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna status-gray-dark-line | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna status-red | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna status-red-soft | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna status-red-text | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna status-red-line | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna fn-server-fill | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna fn-server-edge | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna fn-network-fill | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna fn-network-edge | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna fn-storage-fill | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna fn-storage-edge | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna fn-patch-fill | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna fn-patch-edge | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna fn-power-fill | Lulus | 1 ms |
| PR 1 | token design system di globals.css | warna fn-power-edge | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna fn-other-fill | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna fn-other-edge | Lulus | 0 ms |
| PR 1 | token design system di globals.css | tidak ada warna literal di globals.css yang bukan token | Lulus | 1 ms |
| PR 1 | token design system di globals.css | sudut radius-rack | Lulus | 0 ms |
| PR 1 | token design system di globals.css | sudut radius-control | Lulus | 0 ms |
| PR 1 | token design system di globals.css | sudut radius-card | Lulus | 0 ms |
| PR 1 | token design system di globals.css | sudut radius-modal | Lulus | 0 ms |
| PR 1 | token design system di globals.css | bayangan shadow-xs | Lulus | 0 ms |
| PR 1 | token design system di globals.css | bayangan shadow-float | Lulus | 0 ms |
| PR 1 | token design system di globals.css | bayangan shadow-overlay | Lulus | 0 ms |
| PR 1 | token design system di globals.css | bayangan ring-focus | Lulus | 0 ms |
| PR 1 | token design system di globals.css | ukuran sidebar-width | Lulus | 0 ms |
| PR 1 | token design system di globals.css | ukuran sidebar-collapsed | Lulus | 0 ms |
| PR 1 | token design system di globals.css | ukuran header-height | Lulus | 0 ms |
| PR 1 | token design system di globals.css | ukuran header-height-mobile | Lulus | 0 ms |
| PR 1 | token design system di globals.css | ukuran bottom-nav-height | Lulus | 0 ms |
| PR 1 | token design system di globals.css | ukuran breakpoint-mobile | Lulus | 0 ms |
| PR 1 | token design system di globals.css | ukuran control-height | Lulus | 0 ms |
| PR 1 | token design system di globals.css | ukuran table-row | Lulus | 0 ms |
| PR 1 | token design system di globals.css | ukuran table-head | Lulus | 0 ms |
| PR 1 | token design system di globals.css | ukuran badge-height | Lulus | 0 ms |
| PR 1 | token design system di globals.css | ukuran touch-target | Lulus | 0 ms |
| PR 1 | token design system di globals.css | ukuran rack-unit | Lulus | 0 ms |
| PR 1 | token design system di globals.css | ukuran form-max | Lulus | 0 ms |
| PR 1 | token design system di globals.css | ukuran ring-width | Lulus | 0 ms |
| PR 1 | token design system di globals.css | ukuran function-edge | Lulus | 0 ms |
| PR 1 | token design system di globals.css | ukuran icon-inline | Lulus | 0 ms |
| PR 1 | token design system di globals.css | ukuran icon-nav | Lulus | 0 ms |
| PR 1 | token design system di globals.css | skala jarak 4 px | Lulus | 0 ms |
| PR 1 | token design system di globals.css | duration-fast | Lulus | 0 ms |
| PR 1 | token design system di globals.css | duration-base | Lulus | 0 ms |
| PR 1 | token design system di globals.css | opacity-disabled | Lulus | 0 ms |
| PR 1 | token design system di globals.css | blur-overlay | Lulus | 0 ms |
| PR 1 | token design system di globals.css | gaya teks page-title | Lulus | 0 ms |
| PR 1 | token design system di globals.css | gaya teks section-title | Lulus | 0 ms |
| PR 1 | token design system di globals.css | gaya teks card-title | Lulus | 0 ms |
| PR 1 | token design system di globals.css | gaya teks body | Lulus | 0 ms |
| PR 1 | token design system di globals.css | gaya teks body-strong | Lulus | 0 ms |
| PR 1 | token design system di globals.css | gaya teks small | Lulus | 0 ms |
| PR 1 | token design system di globals.css | gaya teks location-lg | Lulus | 0 ms |
| PR 1 | token design system di globals.css | gaya teks label-xs | Lulus | 0 ms |
| PR 1 | token design system di globals.css | gaya teks code | Lulus | 0 ms |
| PR 1 | token design system di globals.css | gaya teks code-strong | Lulus | 0 ms |

## Cara membuat ulang

```
pnpm test:evidence
```

Butuh `.env.local` berisi `DATABASE_URL` (branch Neon `dev`) dan `SEED_PASSWORD`. Laporan HTML Playwright lengkap ada di `playwright-report/` (tidak di-commit): buka dengan `pnpm exec playwright show-report`. Di CI, laporan yang sama tersedia sebagai artefak `playwright-report` pada setiap run GitHub Actions (disimpan 14 hari).
