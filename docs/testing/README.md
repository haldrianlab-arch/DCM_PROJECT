# Bukti testing SIRAMA

Dibuat otomatis oleh `pnpm test:evidence` (`scripts/test-evidence.mjs`). Jangan diubah manual; jalankan ulang perintahnya.

| | |
|---|---|
| Waktu | 3 Des 2026, 07.08 WIB |
| Commit | `d6ce675` (branch `feat/04-lokasi-rack`) |
| Node | v22.16.0 |
| Database | Neon branch `dev` (akun demo dari `pnpm db:seed`) |
| E2E | Build produksi (`next start`), Chromium desktop 1280 x 720 dan HP 375 x 812 |

## Ringkasan

| Pemeriksaan | Hasil | Durasi |
|---|---|---|
| Typecheck | Lulus | 4 detik |
| Lint | Lulus | 5 detik |
| Format | Lulus | 1 detik |
| Unit + integrasi (Vitest) | Lulus | 375 detik |
| Build produksi | Lulus | 7 detik |
| E2E (Playwright) | Lulus | 72 detik |

| Jenis tes | Jumlah | Lulus | Gagal | Dilewati |
|---|---|---|---|---|
| Unit (Vitest) | 354 | 354 | 0 | 0 |
| Integrasi (Vitest + Neon) | 84 | 84 | 0 | 0 |
| E2E (Playwright, desktop + HP) | 84 | 74 | 0 | 10 |

Tes E2E yang "Dilewati" sengaja hanya dijalankan di satu ukuran layar (misalnya sidebar hanya ada di desktop, bar bawah hanya di HP).

## Tes per PR

Kolom **PR** di setiap tabel menunjukkan PR (urutan Build di `specs/tech.md` §15) yang pertama menambahkan tes itu, atau yang terakhir mengganti judulnya. Ditentukan otomatis dari riwayat git: commit di `main` dibaca dari judul squash merge "PR N: ...", commit yang belum di-merge dari nama branch `feat/NN-...`.

| PR | Unit | Integrasi | Skenario E2E |
|---|---|---|---|
| PR 1 | 185 | 2 | 4 |
| PR 2 | 49 | 15 | 23 |
| PR 3 | 31 | 37 | 0 |
| PR 4 | 89 | 30 | 15 |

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
| 23 | PR 4 | US-LOC-01 dan US-RAK-01 kelola lokasi (Admin) | AC1: tambah site, room, dan rack lewat modal; AC5: nama yang diubah tampil; AC2, AC3: hapus | US-LOC-01 AC1, AC5, AC2, AC3; US-RAK-01 AC1, AC5, AC2, AC3 | Lulus, [video](e2e/23-us-loc-01-dan-us-rak-01-kelola-lokasi-admin-ac1-tambah-site-room-dan-r-desktop.webm) | Lulus, [video](e2e/23-us-loc-01-dan-us-rak-01-kelola-lokasi-admin-ac1-tambah-site-room-dan-r-hp.webm) |
| 24 | PR 4 | US-LOC-01 dan US-RAK-01 kelola lokasi (Admin) | AC4: nama site yang sudah dipakai ditolak; kolom kosong ditolak | US-LOC-01 AC4; US-RAK-01 AC4 | Lulus, [video](e2e/24-us-loc-01-dan-us-rak-01-kelola-lokasi-admin-ac4-nama-site-yang-sudah-d-desktop.webm) | Lulus, [video](e2e/24-us-loc-01-dan-us-rak-01-kelola-lokasi-admin-ac4-nama-site-yang-sudah-d-hp.webm) |
| 25 | PR 4 | US-LOC-01 dan US-RAK-01 kelola lokasi (Admin) | form yang sudah diubah meminta konfirmasi Buang perubahan? sebelum ditutup | US-LOC-01; US-RAK-01 | Lulus, [video](e2e/25-us-loc-01-dan-us-rak-01-kelola-lokasi-admin-form-yang-sudah-diubah-mem-desktop.webm) | Lulus, [video](e2e/25-us-loc-01-dan-us-rak-01-kelola-lokasi-admin-form-yang-sudah-diubah-mem-hp.webm) |
| 26 | PR 4 | US-AUTH-03 AC2 Lokasi untuk Teknisi dan Viewer | rina@kampus.ac.id: pohon lokasi tampil tanpa tombol tambah dan menu titik tiga | US-AUTH-03 AC2 | Lulus, [video](e2e/26-us-auth-03-ac2-lokasi-untuk-teknisi-dan-viewer-rina-pohon-lokasi-tampi-desktop.webm) | Lulus, [video](e2e/26-us-auth-03-ac2-lokasi-untuk-teknisi-dan-viewer-rina-pohon-lokasi-tampi-hp.webm) |
| 27 | PR 4 | US-AUTH-03 AC2 Lokasi untuk Teknisi dan Viewer | sari@kampus.ac.id: pohon lokasi tampil tanpa tombol tambah dan menu titik tiga | US-AUTH-03 AC2 | Lulus, [video](e2e/27-us-auth-03-ac2-lokasi-untuk-teknisi-dan-viewer-sari-pohon-lokasi-tampi-desktop.webm) | Lulus, [video](e2e/27-us-auth-03-ac2-lokasi-untuk-teknisi-dan-viewer-sari-pohon-lokasi-tampi-hp.webm) |
| 28 | PR 4 | US-RAK-02 elevation rack kosong (data demo) | AC1, AC3: RK-A01 tampil 42 slot per sisi dari U42 ke U1, ringkasan 0U terpakai; US-RAK-03 AC1: 0 / 5.000 W (0%) | US-RAK-02 AC1, AC3, AC1; US-RAK-03 AC1, AC3, AC1 | Lulus, [video](e2e/28-us-rak-02-elevation-rack-kosong-data-demo-ac1-ac3-rk-a01-tampil-42-slo-desktop.webm) | Lulus, [video](e2e/28-us-rak-02-elevation-rack-kosong-data-demo-ac1-ac3-rk-a01-tampil-42-slo-hp.webm) |
| 29 | PR 4 | US-RAK-02 elevation rack kosong (data demo) | US-AUTH-03 AC2: Viewer tidak mendapat tombol Ubah, Hapus, maupun slot Pasang di sini | US-RAK-02 AC2; US-AUTH-03 AC2 | Lulus, [video](e2e/29-us-rak-02-elevation-rack-kosong-data-demo-us-auth-03-ac2-viewer-tidak-desktop.webm) | Lulus, [video](e2e/29-us-rak-02-elevation-rack-kosong-data-demo-us-auth-03-ac2-viewer-tidak-hp.webm) |
| 30 | PR 4 | US-RAK-02 elevation rack kosong (data demo) | HAL-30: id rack yang tidak ada → Halaman tidak ditemukan | US-RAK-02; HAL-30 | Lulus, [video](e2e/30-us-rak-02-elevation-rack-kosong-data-demo-hal-30-id-rack-yang-tidak-ad-desktop.webm) | Lulus, [video](e2e/30-us-rak-02-elevation-rack-kosong-data-demo-hal-30-id-rack-yang-tidak-ad-hp.webm) |
| 31 | PR 4 | US-RAK-02 elevation dengan device uji | AC2: full-depth tampil di dua sisi (sisi lain berarsir), half-depth hanya di sisinya; AC4: device 0U di bawah | US-RAK-02 AC2, AC4 | Lulus, [video](e2e/31-us-rak-02-elevation-dengan-device-uji-ac2-full-depth-tampil-di-dua-sis-desktop.webm) | Lulus, [video](e2e/31-us-rak-02-elevation-dengan-device-uji-ac2-full-depth-tampil-di-dua-sis-hp.webm) |
| 32 | PR 4 | US-RAK-02 elevation dengan device uji | AC3: U terpakai per sisi; AC6: estimasi daya dan jumlah device tanpa data daya; US-RAK-03 AC3: tanpa kapasitas | US-RAK-02 AC3, AC6, AC3; US-RAK-03 AC3, AC6, AC3 | Lulus, [video](e2e/32-us-rak-02-elevation-dengan-device-uji-ac3-u-terpakai-per-sisi-ac6-esti-desktop.webm) | Lulus, [video](e2e/32-us-rak-02-elevation-dengan-device-uji-ac3-u-terpakai-per-sisi-ac6-esti-hp.webm) |
| 33 | PR 4 | US-RAK-02 elevation dengan device uji | AC5: keterangan saat disorot, klik membuka detail device | US-RAK-02 AC5 | Lulus, [video](e2e/33-us-rak-02-elevation-dengan-device-uji-ac5-keterangan-saat-disorot-klik-desktop.webm) | Dilewati |
| 34 | PR 4 | US-RAK-02 elevation dengan device uji | AC5 HP: ketukan pertama menampilkan keterangan, ketukan kedua membuka detail; elevation digeser di kotaknya | US-RAK-02 AC5 | Dilewati | Lulus, [video](e2e/34-us-rak-02-elevation-dengan-device-uji-ac5-hp-ketukan-pertama-menampilk-hp.webm) |
| 35 | PR 4 | US-RAK-02 elevation dengan device uji | Admin: slot kosong membuka form device dengan rack, sisi, dan posisi terisi | US-RAK-02 | Lulus, [video](e2e/35-us-rak-02-elevation-dengan-device-uji-admin-slot-kosong-membuka-form-d-desktop.webm) | Lulus, [video](e2e/35-us-rak-02-elevation-dengan-device-uji-admin-slot-kosong-membuka-form-d-hp.webm) |
| 36 | PR 4 | US-RAK-02 elevation dengan device uji | US-RAK-01 AC3: hapus rack berisi device ditolak dengan jumlah device | US-RAK-02 AC3; US-RAK-01 AC3 | Lulus, [video](e2e/36-us-rak-02-elevation-dengan-device-uji-us-rak-01-ac3-hapus-rack-berisi-desktop.webm) | Lulus, [video](e2e/36-us-rak-02-elevation-dengan-device-uji-us-rak-01-ac3-hapus-rack-berisi-hp.webm) |
| 37 | PR 4 | US-RAK-02 elevation dengan device uji | US-RAK-01 AC4: tinggi di bawah U tertinggi terpakai ditolak di kolom tinggi | US-RAK-02 AC4; US-RAK-01 AC4 | Lulus, [video](e2e/37-us-rak-02-elevation-dengan-device-uji-us-rak-01-ac4-tinggi-di-bawah-u-desktop.webm) | Lulus, [video](e2e/37-us-rak-02-elevation-dengan-device-uji-us-rak-01-ac4-tinggi-di-bawah-u-hp.webm) |
| 38 | PR 2 | smoke halaman | halaman login tampil tanpa error dan tanpa scroll horizontal | — | Lulus, [video](e2e/38-smoke-halaman-halaman-login-tampil-tanpa-error-dan-tanpa-scroll-horizo-desktop.webm) | Lulus, [video](e2e/38-smoke-halaman-halaman-login-tampil-tanpa-error-dan-tanpa-scroll-horizo-hp.webm) |
| 39 | PR 1 | smoke halaman | tombol utama memakai token air dan lebih gelap saat disorot | — | Lulus, [video](e2e/39-smoke-halaman-tombol-utama-memakai-token-air-dan-lebih-gelap-saat-diso-desktop.webm) | Lulus, [video](e2e/39-smoke-halaman-tombol-utama-memakai-token-air-dan-lebih-gelap-saat-diso-hp.webm) |
| 40 | PR 1 | smoke halaman | setiap token warna tersedia sebagai variabel CSS di browser | — | Lulus, [video](e2e/40-smoke-halaman-setiap-token-warna-tersedia-sebagai-variabel-css-di-brow-desktop.webm) | Lulus, [video](e2e/40-smoke-halaman-setiap-token-warna-tersedia-sebagai-variabel-css-di-brow-hp.webm) |
| 41 | PR 1 | smoke route | halaman /dev/components tidak tersedia di build produksi | — | Lulus | Lulus |
| 42 | PR 1 | smoke route | route cron menolak tanpa CRON_SECRET | — | Lulus | Lulus |

## Integrasi (Vitest + database Neon)

### `tests/integration/audit.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | writeAudit (US-AUD-01) | US-AUD-01 AC1: mencatat waktu, pelaku, aksi, objek, dan data sebelum-sesudah | Lulus | 947 ms |
| PR 3 | writeAudit (US-AUD-01) | US-AUD-01 AC1: pelaku kosong berarti Sistem (cron); aksi Buat tanpa data sebelum | Lulus | 1171 ms |
| PR 3 | writeAudit (US-AUD-01) | US-AUD-01 AC1: perubahan yang gagal tidak meninggalkan catatan audit | Lulus | 1174 ms |
| PR 3 | writeAudit (US-AUD-01) | US-AUD-01 AC3: modul audit hanya menyediakan fungsi tulis, tanpa ubah atau hapus | Lulus | 0 ms |

### `tests/integration/auth.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 2 | login (US-AUTH-01) | AC1: andi@kampus.ac.id login berhasil dengan peran admin | Lulus | 1088 ms |
| PR 2 | login (US-AUTH-01) | AC1: rina@kampus.ac.id login berhasil dengan peran technician | Lulus | 1011 ms |
| PR 2 | login (US-AUTH-01) | AC1: joko@kampus.ac.id login berhasil dengan peran technician | Lulus | 1018 ms |
| PR 2 | login (US-AUTH-01) | AC1: sari@kampus.ac.id login berhasil dengan peran viewer | Lulus | 1015 ms |
| PR 2 | login (US-AUTH-01) | AC1: email tidak peka huruf besar dan spasi | Lulus | 1014 ms |
| PR 2 | login (US-AUTH-01) | AC2: password salah → pesan umum | Lulus | 553 ms |
| PR 2 | login (US-AUTH-01) | AC2: email tidak terdaftar dan isian tidak valid → pesan yang sama | Lulus | 322 ms |
| PR 2 | login (US-AUTH-01) | AC3: akun dinonaktifkan → ditolak dengan pesan yang sama dan sesinya berakhir | Lulus | 5987 ms |
| PR 2 | login (US-AUTH-01) | AC5: pendaftaran mandiri ditolak | Lulus | 246 ms |
| PR 2 | tabel user dan seed | Teknisi wajib punya keahlian (CHECK user_technician_skill) | Lulus | 232 ms |

### `tests/integration/authz.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 2 | authorize (US-AUTH-03) | tanpa sesi → unauthenticated | Lulus | 3 ms |
| PR 2 | authorize (US-AUTH-03) | aksi khusus Admin ditolak untuk technician, walau dikirim langsung ke server | Lulus | 504 ms |
| PR 2 | authorize (US-AUTH-03) | aksi khusus Admin ditolak untuk viewer, walau dikirim langsung ke server | Lulus | 498 ms |
| PR 2 | authorize (US-AUTH-03) | Admin diizinkan dan menerima data user | Lulus | 494 ms |
| PR 2 | authorize (US-AUTH-03) | aksi untuk beberapa peran: Teknisi diizinkan, Viewer tidak | Lulus | 989 ms |

### `tests/integration/counters.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | counter nomor berurutan (BR-07, BR-15) | BR-07: asset tag berurutan mulai DCM-0001 | Lulus | 2244 ms |
| PR 3 | counter nomor berurutan (BR-07, BR-15) | BR-07: transaksi yang gagal tidak membuat nomor melompat | Lulus | 2408 ms |
| PR 3 | counter nomor berurutan (BR-07, BR-15) | BR-15: lima transaksi bersamaan mendapat nomor WO berbeda tanpa celah | Lulus | 2371 ms |
| PR 3 | counter nomor berurutan (BR-07, BR-15) | BR-07, BR-15: counter asset tag dan nomor WO tidak saling memengaruhi | Lulus | 1712 ms |

### `tests/integration/db.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 1 | koneksi database | select 1 | Lulus | 988 ms |
| PR 1 | koneksi database | transaksi interaktif tersedia | Lulus | 703 ms |

### `tests/integration/location-actions.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 4 | server action lokasi › US-RAK-02 data demo lokasi | AC1: Gedung A berisi RK-A01 s.d. RK-A04 (42U), Gedung B kosong; RK-A01 0 / 5.000 W | Lulus | 1181 ms |
| PR 4 | server action lokasi › US-AUTH-03 hak akses action lokasi | AC1: semua action lokasi ditolak untuk technician, walau dikirim langsung ke server | Lulus | 4380 ms |
| PR 4 | server action lokasi › US-AUTH-03 hak akses action lokasi | AC1: semua action lokasi ditolak untuk viewer, walau dikirim langsung ke server | Lulus | 4325 ms |
| PR 4 | server action lokasi › US-AUTH-03 hak akses action lokasi | AC1: tanpa sesi → ditolak (unauthenticated) | Lulus | 1 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC1: Admin membuat site lalu room di dalamnya; relasi benar dan audit tercatat | Lulus | 4522 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC1: nama kosong ditolak dengan pesan di kolomnya | Lulus | 494 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC4: nama site yang sudah dipakai ditolak | Lulus | 2874 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC4: nama room ganda di site yang sama ditolak; di site lain boleh | Lulus | 8550 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC4: mengganti nama site menjadi nama site lain ditolak | Lulus | 5574 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC5: nama site dan room yang diubah tampil di pohon lokasi dan detail rack | Lulus | 11447 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC6: room dipindah ke site lain, rack dan device ikut tanpa perubahan posisi | Lulus | 12929 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC6: nama room harus unik di site tujuan | Lulus | 8622 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC2: hapus room berisi rack dan device ditolak dengan jumlah keduanya | Lulus | 9148 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC2: hapus room yang hanya berisi device tanpa rack juga ditolak | Lulus | 6040 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC2: room kosong terhapus dan penghapusannya tercatat di audit | Lulus | 6040 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC3: hapus site berisi room ditolak dengan jumlah room; site kosong terhapus | Lulus | 10474 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC1: rack tersimpan dengan nama, room, dan tinggi 42U; audit tercatat | Lulus | 5821 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC1: tinggi di luar 1-60U ditolak | Lulus | 3945 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC2: nama rack ganda di room yang sama ditolak; di room lain boleh | Lulus | 11188 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC3: hapus rack berisi device ditolak; rack kosong terhapus | Lulus | 11589 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC4: tinggi kurang dari U tertinggi terpakai ditolak; tepat sama diterima | Lulus | 10451 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC5: rack dipindah ke room lain, device ikut dengan U dan sisi yang sama, audit per device | Lulus | 13043 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC5: nama rack harus unik di room tujuan | Lulus | 10699 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC1: rack yang sudah dihapus → tidak ditemukan | Lulus | 8349 ms |
| PR 4 | server action lokasi › US-RAK-03 kapasitas daya rack | AC1: kapasitas daya tersimpan dan tampil sebagai persentase; AC3: dapat dikosongkan | Lulus | 9879 ms |

### `tests/integration/location-queries.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 4 | US-RAK-02 query elevation dan pohon lokasi | AC3: U terpakai per sisi dan AC6: estimasi daya dihitung dari device di rack | Lulus | 5818 ms |
| PR 4 | US-RAK-02 query elevation dan pohon lokasi | AC2: device membawa model, full-depth, sisi, dan posisi untuk elevation | Lulus | 3016 ms |
| PR 4 | US-RAK-02 query elevation dan pohon lokasi | AC1: device Aktif dengan WO Dikerjakan tampil berstatus Maintenance (BR-11) | Lulus | 3249 ms |
| PR 4 | US-RAK-02 query elevation dan pohon lokasi | AC1: rack yang tidak ada → null (HAL-30) | Lulus | 694 ms |
| PR 4 | US-RAK-02 query elevation dan pohon lokasi | AC3: pohon lokasi berisi ringkasan rack, device tanpa rack, dan jumlah device room | Lulus | 3948 ms |

### `tests/integration/schema.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | skema database: constraint › lokasi | US-LOC-01 AC4: nama site unik | Lulus | 2247 ms |
| PR 3 | skema database: constraint › lokasi | US-LOC-01 AC4: nama room unik di site yang sama, boleh sama di site lain | Lulus | 4456 ms |
| PR 3 | skema database: constraint › lokasi | US-RAK-01 AC1: tinggi rack bawaan 42U dan harus 1-60 | Lulus | 4176 ms |
| PR 3 | skema database: constraint › lokasi | US-RAK-01 AC2: nama rack unik di room yang sama | Lulus | 3971 ms |
| PR 3 | skema database: constraint › lokasi | kapasitas daya rack, bila diisi, harus lebih dari 0 | Lulus | 3243 ms |
| PR 3 | skema database: constraint › lokasi | BR-14: room yang masih berisi rack tidak bisa dihapus (RESTRICT) | Lulus | 3233 ms |
| PR 3 | skema database: constraint › katalog | tinggi model 0-60 (0 = device 0U) dan daya maksimum tidak negatif | Lulus | 4624 ms |
| PR 3 | skema database: constraint › katalog | BR-22: uplink hanya untuk port template jenis data | Lulus | 3242 ms |
| PR 3 | skema database: constraint › katalog | hapus model ikut menghapus port template-nya | Lulus | 3487 ms |
| PR 3 | skema database: constraint › device (BR-05) | BR-05: device Stok atau Pensiun tidak boleh punya penempatan | Lulus | 4857 ms |
| PR 3 | skema database: constraint › device (BR-05) | BR-05: device Aktif wajib punya room; tanpa rack boleh (berdiri di lantai room) | Lulus | 4170 ms |
| PR 3 | skema database: constraint › device (BR-05) | sisi dan posisi U berpasangan, hanya di dalam rack, dan posisi minimal U1 | Lulus | 5563 ms |
| PR 3 | skema database: constraint › device (BR-05) | asset tag dan nama unik; serial unik bila diisi, boleh kosong di banyak device | Lulus | 6017 ms |
| PR 3 | skema database: constraint › device (BR-05) | BR-14: hapus device ikut menghapus port-nya; rack berisi device tidak bisa dihapus | Lulus | 3693 ms |
| PR 3 | skema database: constraint › port dan cable | BR-22: uplink hanya untuk port jenis data; nama port unik per device | Lulus | 3939 ms |
| PR 3 | skema database: constraint › port dan cable | BR-06: satu port hanya satu cable (di kolom A maupun B) dan ujungnya harus berbeda | Lulus | 5792 ms |
| PR 3 | skema database: constraint › port dan cable | label cable unik dan panjang, bila diisi, lebih dari 0 | Lulus | 4869 ms |
| PR 3 | skema database: constraint › port dan cable | port yang masih tersambung cable tidak bisa dihapus (RESTRICT) | Lulus | 3949 ms |
| PR 3 | skema database: constraint › maintenance | interval maintenance plan harus lebih dari 0 | Lulus | 3241 ms |
| PR 3 | skema database: constraint › maintenance | BR-17: WO preventif wajib punya maintenance plan asal, WO korektif tidak boleh | Lulus | 4861 ms |
| PR 3 | skema database: constraint › maintenance | BR-08: satu maintenance plan hanya boleh punya satu WO terbuka | Lulus | 5574 ms |
| PR 3 | skema database: constraint › maintenance | BR-15: nomor WO unik | Lulus | 3934 ms |
| PR 3 | skema database: constraint › maintenance | NFR-06: notifikasi pengingat tidak bisa ganda; penugasan boleh berulang | Lulus | 4883 ms |

### `tests/integration/seed.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | seed data demo (NFR-08) | NFR-08: mengosongkan semua tabel aplikasi, termasuk tabel PR 3 | Lulus | 2 ms |
| PR 3 | seed data demo (NFR-08) | NFR-08: berisi 4 akun demo, 1 site, 2 room, dan 4 rack | Lulus | 3535 ms |
| PR 3 | seed data demo (NFR-08) | NFR-08: lokasi sesuai PRD Lampiran A (Gedung A berisi RK-A01 s.d. RK-A04, Gedung B kosong) | Lulus | 3272 ms |
| PR 3 | seed data demo (NFR-08) | NFR-08: dijalankan dua kali hasilnya sama, dan counter mulai lagi dari 0001 | Lulus | 6472 ms |
| PR 3 | seed data demo (NFR-08) | NFR-08: tetap berhasil walau audit log mereferensikan akun demo | Lulus | 5762 ms |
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
| PR 1 | GET /api/cron/daily | 401 tanpa header Authorization | Lulus | 21 ms |
| PR 1 | GET /api/cron/daily | 401 dengan secret salah | Lulus | 2 ms |
| PR 1 | GET /api/cron/daily | 200 dengan secret benar | Lulus | 1 ms |

### `tests/unit/device-status.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 4 | status device yang ditampilkan (BR-11, T14) | BR-11: Aktif dengan WO Dikerjakan → Maintenance | Lulus | 1 ms |
| PR 4 | status device yang ditampilkan (BR-11, T14) | BR-11: Aktif tanpa WO Dikerjakan → Aktif | Lulus | 0 ms |
| PR 4 | status device yang ditampilkan (BR-11, T14) | BR-11: stock tetap, walau ada WO Dikerjakan | Lulus | 0 ms |
| PR 4 | status device yang ditampilkan (BR-11, T14) | BR-11: retired tetap, walau ada WO Dikerjakan | Lulus | 0 ms |

### `tests/unit/document-index.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | indeks dokumen (DOKUMEN.md) | setiap berkas .md di repo tercatat di DOKUMEN.md | Lulus | 9 ms |
| PR 3 | indeks dokumen (DOKUMEN.md) | setiap berkas .md yang disebut DOKUMEN.md benar-benar ada | Lulus | 5 ms |

### `tests/unit/format.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 4 | format angka Indonesia (design.md §6.5) | titik untuk ribuan, koma untuk desimal | Lulus | 2 ms |
| PR 4 | format angka Indonesia (design.md §6.5) | satuan watt, U, dan persen | Lulus | 0 ms |
| PR 4 | format angka Indonesia (design.md §6.5) | nomor U tanpa nol di depan, rentang U12-U13 | Lulus | 0 ms |
| PR 4 | format angka Indonesia (design.md §6.5) | isian angka "5250" → 5250 | Lulus | 0 ms |
| PR 4 | format angka Indonesia (design.md §6.5) | isian angka "5.250" → 5250 | Lulus | 0 ms |
| PR 4 | format angka Indonesia (design.md §6.5) | isian angka "12.500" → 12500 | Lulus | 0 ms |
| PR 4 | format angka Indonesia (design.md §6.5) | isian angka "1,5" → 1.5 | Lulus | 0 ms |
| PR 4 | format angka Indonesia (design.md §6.5) | isian angka "1.5" → 1.5 | Lulus | 0 ms |
| PR 4 | format angka Indonesia (design.md §6.5) | isian angka " 42 " → 42 | Lulus | 0 ms |
| PR 4 | format angka Indonesia (design.md §6.5) | isian angka "" → null | Lulus | 0 ms |
| PR 4 | format angka Indonesia (design.md §6.5) | isian angka "   " → null | Lulus | 0 ms |
| PR 4 | format angka Indonesia (design.md §6.5) | isian bukan angka "abc" → NaN (ditolak validasi) | Lulus | 0 ms |
| PR 4 | format angka Indonesia (design.md §6.5) | isian bukan angka "4x" → NaN (ditolak validasi) | Lulus | 0 ms |
| PR 4 | format angka Indonesia (design.md §6.5) | isian bukan angka "1,2,3" → NaN (ditolak validasi) | Lulus | 0 ms |
| PR 4 | warna device function (design.md §4.3) | Server → server | Lulus | 0 ms |
| PR 4 | warna device function (design.md §4.3) | Switch → network | Lulus | 0 ms |
| PR 4 | warna device function (design.md §4.3) | Firewall → network | Lulus | 0 ms |
| PR 4 | warna device function (design.md §4.3) | Storage → storage | Lulus | 0 ms |
| PR 4 | warna device function (design.md §4.3) | Patch panel → patch | Lulus | 0 ms |
| PR 4 | warna device function (design.md §4.3) | PDU → power | Lulus | 0 ms |
| PR 4 | warna device function (design.md §4.3) | UPS → power | Lulus | 0 ms |
| PR 4 | warna device function (design.md §4.3) | CRAC → other | Lulus | 0 ms |
| PR 4 | warna device function (design.md §4.3) | Fungsi baru → other | Lulus | 0 ms |
| PR 4 | warna device function (design.md §4.3) | setiap warna memakai token isian dan garis kiri | Lulus | 0 ms |

### `tests/unit/identifiers.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | format asset tag (BR-07) | BR-07: 1 → DCM-0001 | Lulus | 1 ms |
| PR 3 | format asset tag (BR-07) | BR-07: 34 → DCM-0034 | Lulus | 0 ms |
| PR 3 | format asset tag (BR-07) | BR-07: 9999 → DCM-9999 | Lulus | 0 ms |
| PR 3 | format asset tag (BR-07) | BR-07: 10000 → DCM-10000 | Lulus | 0 ms |
| PR 3 | format asset tag (BR-07) | BR-07: nomor tidak sah (0) ditolak | Lulus | 0 ms |
| PR 3 | format asset tag (BR-07) | BR-07: nomor tidak sah (-1) ditolak | Lulus | 0 ms |
| PR 3 | format asset tag (BR-07) | BR-07: nomor tidak sah (1.5) ditolak | Lulus | 0 ms |
| PR 3 | format asset tag (BR-07) | BR-07: nomor tidak sah (NaN) ditolak | Lulus | 0 ms |
| PR 3 | format nomor WO (BR-15) | BR-15: 1 → WO-0001 | Lulus | 0 ms |
| PR 3 | format nomor WO (BR-15) | BR-15: 12 → WO-0012 | Lulus | 0 ms |
| PR 3 | format nomor WO (BR-15) | BR-15: 10000 → WO-10000 | Lulus | 0 ms |
| PR 3 | format nomor WO (BR-15) | BR-15: nomor 0 ditolak | Lulus | 0 ms |

### `tests/unit/labels.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | label enum bahasa Indonesia | kategori device function: setiap nilai punya label, tanpa label berlebih | Lulus | 3 ms |
| PR 3 | label enum bahasa Indonesia | status device: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | sisi rack: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | jenis port: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | tipe cable: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | satuan interval: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | jenis WO: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | status WO: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | jenis notifikasi: setiap nilai punya label, tanpa label berlebih | Lulus | 1 ms |
| PR 3 | label enum bahasa Indonesia | aksi audit: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | jenis objek audit: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | teks sesuai design.md dan PRD | Lulus | 0 ms |

### `tests/unit/location-messages.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 4 | kalimat isi lokasi | menggabungkan bagian dengan 'dan' dan membuang bagian nol | Lulus | 17 ms |
| PR 4 | kalimat isi lokasi | angka ribuan memakai format Indonesia | Lulus | 0 ms |
| PR 4 | US-LOC-01 penolakan hapus site dan room (BR-14) | AC2: room berisi rack dan device → menyebut jumlah keduanya | Lulus | 0 ms |
| PR 4 | US-LOC-01 penolakan hapus site dan room (BR-14) | AC2: room hanya berisi device tanpa rack → hanya jumlah device | Lulus | 0 ms |
| PR 4 | US-LOC-01 penolakan hapus site dan room (BR-14) | AC2: room kosong → boleh dihapus (null) | Lulus | 0 ms |
| PR 4 | US-LOC-01 penolakan hapus site dan room (BR-14) | AC3: site berisi room → menyebut jumlah room | Lulus | 0 ms |
| PR 4 | US-LOC-01 penolakan hapus site dan room (BR-14) | AC2: judul varian informasi menyebut nama objek | Lulus | 0 ms |
| PR 4 | US-LOC-01 penolakan hapus site dan room (BR-14) | AC6: keterangan isi yang ikut pindah | Lulus | 0 ms |
| PR 4 | US-LOC-01 penolakan hapus site dan room (BR-14) | AC4: nama ganda | Lulus | 1 ms |
| PR 4 | US-RAK-01 kalimat rack | AC3: rack berisi device → menyebut jumlah device | Lulus | 0 ms |
| PR 4 | US-RAK-01 kalimat rack | AC2: nama rack ganda menyebut room-nya | Lulus | 0 ms |
| PR 4 | US-RAK-01 kalimat rack | AC4: tinggi di bawah U tertinggi terpakai (teks design.md MOD-03) | Lulus | 0 ms |
| PR 4 | US-RAK-01 kalimat rack | AC5: keterangan device yang ikut pindah | Lulus | 0 ms |

### `tests/unit/location-schemas.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 4 | US-LOC-01 validasi site dan room | AC1: nama di-trim | Lulus | 4 ms |
| PR 4 | US-LOC-01 validasi site dan room | AC1: nama kosong ditolak dengan pesan | Lulus | 1 ms |
| PR 4 | US-LOC-01 validasi site dan room | AC1: room wajib punya site | Lulus | 1 ms |
| PR 4 | US-RAK-01 validasi rack | AC1: tinggi bawaan 42U | Lulus | 1 ms |
| PR 4 | US-RAK-01 validasi rack | AC1: tinggi 0 ditolak (1 sampai 60U, bilangan bulat) | Lulus | 0 ms |
| PR 4 | US-RAK-01 validasi rack | AC1: tinggi 61 ditolak (1 sampai 60U, bilangan bulat) | Lulus | 0 ms |
| PR 4 | US-RAK-01 validasi rack | AC1: tinggi 41.5 ditolak (1 sampai 60U, bilangan bulat) | Lulus | 0 ms |
| PR 4 | US-RAK-01 validasi rack | AC1: tinggi 1 diterima | Lulus | 0 ms |
| PR 4 | US-RAK-01 validasi rack | AC1: tinggi 60 diterima | Lulus | 1 ms |
| PR 4 | US-RAK-01 validasi rack | AC1: tinggi kosong ditolak | Lulus | 0 ms |
| PR 4 | US-RAK-01 validasi rack | AC1: room wajib | Lulus | 0 ms |
| PR 4 | US-RAK-01 validasi rack | mode ubah wajib membawa id yang sah | Lulus | 1 ms |
| PR 4 | US-RAK-03 kapasitas daya rack (opsional) | AC3: boleh kosong | Lulus | 0 ms |
| PR 4 | US-RAK-03 kapasitas daya rack (opsional) | AC1: 5.000 W diterima | Lulus | 0 ms |
| PR 4 | US-RAK-03 kapasitas daya rack (opsional) | AC1: kapasitas 0 ditolak | Lulus | 0 ms |
| PR 4 | US-RAK-03 kapasitas daya rack (opsional) | AC1: kapasitas -100 ditolak | Lulus | 0 ms |
| PR 4 | US-RAK-03 kapasitas daya rack (opsional) | AC1: kapasitas 12.5 ditolak | Lulus | 0 ms |
| PR 4 | US-RAK-03 kapasitas daya rack (opsional) | AC1: kapasitas NaN ditolak | Lulus | 0 ms |

### `tests/unit/no-raw-colors.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 1 | tidak ada warna atau ukuran di luar token | ada berkas yang diperiksa | Lulus | 2 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\dashboard\page.tsx | Lulus | 3 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\layout.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\locations\page.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\my-tasks\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\racks\[id]\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(auth)\login\login-form.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(auth)\login\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\api\auth\[...all]\route.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\api\cron\daily\route.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\dev\components\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\forbidden.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\layout.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\not-found.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\_showcase\interactive-showcase.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\_showcase\showcase.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\bottom-nav.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\confirm-dialog.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\device-status-badge.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\form-dialog.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\location-buttons.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\location-forms.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\location-manager.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\location-tree.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\logo.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\message-page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\mobile-menu.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\nav-icons.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\nav-list.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\page-header.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\rack-elevation.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\rack-summary.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\sidebar.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\user-menu.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\badge.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\breadcrumb.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\button.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\collapsible.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\combobox.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\dialog.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\dropdown-menu.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\empty-state.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\form-field.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\input.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\number-input.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\password-input.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\progress.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\toast.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\tooltip.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\device-status.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\enums.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\identifiers.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\location-messages.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\power-estimate.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\rack-elevation.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\rack-placement.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\roles.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\schemas\locations.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\lib\format.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\lib\function-colors.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\lib\labels.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\lib\use-stored-value.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\lib\utils.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\proxy.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\actions\auth.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\actions\locations.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\actions\result.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\audit.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\auth.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\authz-constants.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\authz.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\base-url.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\counters.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\cron\auth.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\client.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\errors.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\auth.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\catalog.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\columns.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\enums.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\index.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\inventory.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\locations.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\maintenance.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\system.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\queries\locations.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\sign-in.ts | Lulus | 0 ms |

### `tests/unit/power-estimate.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 4 | US-RAK-02 estimasi daya rack (BR-19) | AC6: rack kosong → 0 W, tanpa device tanpa data daya | Lulus | 2 ms |
| PR 4 | US-RAK-02 estimasi daya rack (BR-19) | AC6: jumlah daya maksimum model semua device, termasuk device 0U | Lulus | 0 ms |
| PR 4 | US-RAK-02 estimasi daya rack (BR-19) | AC6: model tanpa data daya dihitung 0 dan jumlahnya dilaporkan | Lulus | 0 ms |
| PR 4 | US-RAK-03 estimasi daya terhadap kapasitas rack | AC1: rack punya kapasitas → persentase estimasi terhadap kapasitas | Lulus | 0 ms |
| PR 4 | US-RAK-03 estimasi daya terhadap kapasitas rack | AC1: rack kosong dengan kapasitas → 0% | Lulus | 0 ms |
| PR 4 | US-RAK-03 estimasi daya terhadap kapasitas rack | AC1: tepat sama dengan kapasitas belum melebihi | Lulus | 0 ms |
| PR 4 | US-RAK-03 estimasi daya terhadap kapasitas rack | AC1: melebihi kapasitas → ditandai (hanya peringatan, BR-19) | Lulus | 0 ms |
| PR 4 | US-RAK-03 estimasi daya terhadap kapasitas rack | AC3: kapasitas kosong → tanpa persentase | Lulus | 0 ms |

### `tests/unit/rack-elevation.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 4 | US-RAK-02 susunan elevation rack (KOM-32) | AC1: nomor U dari U tertinggi ke U1 | Lulus | 3 ms |
| PR 4 | US-RAK-02 susunan elevation rack (KOM-32) | AC1: rack kosong → semua slot kosong di kedua sisi | Lulus | 1 ms |
| PR 4 | US-RAK-02 susunan elevation rack (KOM-32) | AC1: device 2U di U39 menjadi satu blok U39-U40 | Lulus | 1 ms |
| PR 4 | US-RAK-02 susunan elevation rack (KOM-32) | AC2: full-depth tampil di kedua kolom; sisi lain berarsir (ghost) | Lulus | 0 ms |
| PR 4 | US-RAK-02 susunan elevation rack (KOM-32) | AC2: half-depth hanya tampil di kolom sisinya | Lulus | 0 ms |
| PR 4 | US-RAK-02 susunan elevation rack (KOM-32) | AC2: blok diurutkan dari U tertinggi | Lulus | 0 ms |
| PR 4 | US-RAK-02 susunan elevation rack (KOM-32) | AC4: device 0U masuk daftar terpisah, tidak menjadi blok | Lulus | 0 ms |

### `tests/unit/rack-placement.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 4 | rentang U dan sisi (BR-01, BR-03) | BR-01: device 2U di U5 menempati U5 dan U6 | Lulus | 2 ms |
| PR 4 | rentang U dan sisi (BR-01, BR-03) | BR-01: device 1U di U42 menempati U42 saja | Lulus | 0 ms |
| PR 4 | rentang U dan sisi (BR-01, BR-03) | BR-03: full-depth menempati depan dan belakang, apa pun sisi pemasangannya | Lulus | 0 ms |
| PR 4 | rentang U dan sisi (BR-01, BR-03) | BR-03: half-depth hanya menempati sisi yang dipilih | Lulus | 0 ms |
| PR 4 | US-RAK-02 utilisasi rack dihitung per sisi (BR-04) | AC3: rack kosong → 0U terpakai, 42U kosong, 0% | Lulus | 0 ms |
| PR 4 | US-RAK-02 utilisasi rack dihitung per sisi (BR-04) | AC3: device half-depth 1U dihitung 0,5U | Lulus | 0 ms |
| PR 4 | US-RAK-02 utilisasi rack dihitung per sisi (BR-04) | AC3: half-depth depan dan half-depth belakang di U yang sama = 1U | Lulus | 0 ms |
| PR 4 | US-RAK-02 utilisasi rack dihitung per sisi (BR-04) | AC3: device full-depth 2U dihitung 2U | Lulus | 0 ms |
| PR 4 | US-RAK-02 utilisasi rack dihitung per sisi (BR-04) | AC3: contoh campuran → 8,5U terpakai, 33,5U kosong, 20% | Lulus | 0 ms |
| PR 4 | US-RAK-02 utilisasi rack dihitung per sisi (BR-04) | AC3: rack penuh full-depth → 100% | Lulus | 0 ms |
| PR 4 | US-RAK-02 utilisasi rack dihitung per sisi (BR-04) | BR-04: device 0U tidak dihitung dalam utilisasi | Lulus | 0 ms |
| PR 4 | US-RAK-02 utilisasi rack dihitung per sisi (BR-04) | BR-03: device 4U menutupi dua device 1U di sisi yang sama tidak dihitung ganda | Lulus | 0 ms |
| PR 4 | US-RAK-01 tinggi rack tidak boleh di bawah U tertinggi terpakai | AC4: rack kosong → tidak ada batas (null) | Lulus | 0 ms |
| PR 4 | US-RAK-01 tinggi rack tidak boleh di bawah U tertinggi terpakai | AC4: device 2U di U39 → U tertinggi 40 | Lulus | 0 ms |
| PR 4 | US-RAK-01 tinggi rack tidak boleh di bawah U tertinggi terpakai | AC4: device 0U tidak menentukan tinggi minimal | Lulus | 0 ms |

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
| PR 2 | isSafeNextPath (cegah pengalihan ke situs lain) | menolak "https://evil.example" | Lulus | 0 ms |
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
| PR 2 | menu aktif dan grup terbuka | grup yang berisi halaman aktif terbuka otomatis | Lulus | 0 ms |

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
| PR 1 | token design system di globals.css | warna air | Lulus | 1 ms |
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
| PR 1 | token design system di globals.css | warna fn-patch-fill | Lulus | 1 ms |
| PR 1 | token design system di globals.css | warna fn-patch-edge | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna fn-power-fill | Lulus | 0 ms |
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
