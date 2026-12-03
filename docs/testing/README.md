# Bukti testing SIRAMA

Dibuat otomatis oleh `pnpm test:evidence` (`scripts/test-evidence.mjs`). Jangan diubah manual; jalankan ulang perintahnya.

| | |
|---|---|
| Waktu | 4 Des 2026, 05.52 WIB |
| Commit | `96d3a1c` (branch `feat/06-device`) |
| Node | v22.16.0 |
| Database | Neon branch `dev` (akun demo dari `pnpm db:seed`) |
| E2E | Build produksi (`next start`), Chromium desktop 1280 x 720 dan HP 375 x 812 |

## Ringkasan

| Pemeriksaan | Hasil | Durasi |
|---|---|---|
| Typecheck | Lulus | 4 detik |
| Lint | Lulus | 6 detik |
| Format | Lulus | 2 detik |
| Unit + integrasi (Vitest) | Lulus | 860 detik |
| Build produksi | Lulus | 12 detik |
| E2E (Playwright) | Lulus | 187 detik |

| Jenis tes | Jumlah | Lulus | Gagal | Dilewati |
|---|---|---|---|---|
| Unit (Vitest) | 524 | 524 | 0 | 0 |
| Integrasi (Vitest + Neon) | 162 | 162 | 0 | 0 |
| E2E (Playwright, desktop + HP) | 116 | 106 | 0 | 10 |

Tes E2E yang "Dilewati" sengaja hanya dijalankan di satu ukuran layar (misalnya sidebar hanya ada di desktop, bar bawah hanya di HP).

## Tes per PR

Kolom **PR** di setiap tabel menunjukkan PR (urutan Build di `specs/tech.md` §15) yang pertama menambahkan tes itu, atau yang terakhir mengganti judulnya. Ditentukan otomatis dari riwayat git: commit di `main` dibaca dari judul squash merge "PR N: ...", commit yang belum di-merge dari nama branch `feat/NN-...`.

| PR | Unit | Integrasi | Skenario E2E |
|---|---|---|---|
| PR 1 | 232 | 2 | 4 |
| PR 2 | 49 | 15 | 23 |
| PR 3 | 31 | 36 | 0 |
| PR 4 | 89 | 29 | 14 |
| PR 5 | 50 | 32 | 9 |
| PR 6 | 73 | 48 | 8 |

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
| 23 | PR 5 | US-CAT-01 manufacturer dan device function (Admin) | AC1: device function wajib memilih kategori; tambah, ubah nama, dan hapus | US-CAT-01 AC1 | Lulus, [video](e2e/23-us-cat-01-manufacturer-dan-device-function-admin-ac1-device-function-w-desktop.webm) | Lulus, [video](e2e/23-us-cat-01-manufacturer-dan-device-function-admin-ac1-device-function-w-hp.webm) |
| 24 | PR 5 | US-CAT-01 manufacturer dan device function (Admin) | AC2: manufacturer yang masih dipakai model tidak dapat dihapus; setelah kosong dapat dihapus | US-CAT-01 AC2 | Lulus, [video](e2e/24-us-cat-01-manufacturer-dan-device-function-admin-ac2-manufacturer-yang-desktop.webm) | Lulus, [video](e2e/24-us-cat-01-manufacturer-dan-device-function-admin-ac2-manufacturer-yang-hp.webm) |
| 25 | PR 5 | Model dan port template (Admin) | US-CAT-02 AC1, AC2, AC3 dan US-CAT-03 AC1: tambah model dengan pola rentang; nama port ganda ditolak | US-CAT-02 AC1, AC2, AC3; US-CAT-03 AC1 | Lulus, [video](e2e/25-model-dan-port-template-admin-us-cat-02-ac1-ac2-ac3-dan-us-cat-03-ac1-desktop.webm) | Lulus, [video](e2e/25-model-dan-port-template-admin-us-cat-02-ac1-ac2-ac3-dan-us-cat-03-ac1-hp.webm) |
| 26 | PR 5 | Model dan port template (Admin) | US-CAT-03 AC2: duplikat model berisi salinan spesifikasi dan port template | US-CAT-03 AC2 | Lulus, [video](e2e/26-model-dan-port-template-admin-us-cat-03-ac2-duplikat-model-berisi-sali-desktop.webm) | Lulus, [video](e2e/26-model-dan-port-template-admin-us-cat-03-ac2-duplikat-model-berisi-sali-hp.webm) |
| 27 | PR 5 | Model dan port template (Admin) | US-CAT-02 AC4, AC5, AC6: model yang dipakai device; spesifikasi terkunci dan hapus ditolak | US-CAT-02 AC4, AC5, AC6 | Lulus, [video](e2e/27-model-dan-port-template-admin-us-cat-02-ac4-ac5-ac6-model-yang-dipakai-desktop.webm) | Lulus, [video](e2e/27-model-dan-port-template-admin-us-cat-02-ac4-ac5-ac6-model-yang-dipakai-hp.webm) |
| 28 | PR 5 | Model dan port template (Admin) | US-CAT-02 AC5: model yang tidak dipakai dihapus langsung dari menu baris daftar | US-CAT-02 AC5 | Lulus, [video](e2e/28-model-dan-port-template-admin-us-cat-02-ac5-model-yang-tidak-dipakai-d-desktop.webm) | Lulus, [video](e2e/28-model-dan-port-template-admin-us-cat-02-ac5-model-yang-tidak-dipakai-d-hp.webm) |
| 29 | PR 5 | Model dan port template (Admin) | US-CAT-02, design.md §6.2: meninggalkan form model yang sudah diubah meminta konfirmasi | US-CAT-02 | Lulus, [video](e2e/29-model-dan-port-template-admin-us-cat-02-design-md-6-2-meninggalkan-for-desktop.webm) | Lulus, [video](e2e/29-model-dan-port-template-admin-us-cat-02-design-md-6-2-meninggalkan-for-hp.webm) |
| 30 | PR 5 | US-AUTH-03 AC2 katalog untuk Teknisi dan Viewer | AC2: rina melihat katalog tanpa tombol tambah, ubah, atau hapus | US-AUTH-03 AC2 | Lulus, [video](e2e/30-us-auth-03-ac2-katalog-untuk-teknisi-dan-viewer-ac2-rina-melihat-katal-desktop.webm) | Lulus, [video](e2e/30-us-auth-03-ac2-katalog-untuk-teknisi-dan-viewer-ac2-rina-melihat-katal-hp.webm) |
| 31 | PR 5 | US-AUTH-03 AC2 katalog untuk Teknisi dan Viewer | AC2: sari melihat katalog tanpa tombol tambah, ubah, atau hapus | US-AUTH-03 AC2 | Lulus, [video](e2e/31-us-auth-03-ac2-katalog-untuk-teknisi-dan-viewer-ac2-sari-melihat-katal-desktop.webm) | Lulus, [video](e2e/31-us-auth-03-ac2-katalog-untuk-teknisi-dan-viewer-ac2-sari-melihat-katal-hp.webm) |
| 32 | PR 6 | US-DEV-01, US-DEV-02 tambah device dengan pratinjau posisi (Admin) | AC1-AC2, AC7: dari slot kosong elevation, pratinjau merah saat bertabrakan, simpan, port tersalin | US-DEV-01 AC1, AC2, AC7; US-DEV-02 AC1, AC2, AC7 | Lulus, [video](e2e/32-us-dev-01-us-dev-02-tambah-device-dengan-pratinjau-posisi-admin-ac1-ac-desktop.webm) | Lulus, [video](e2e/32-us-dev-01-us-dev-02-tambah-device-dengan-pratinjau-posisi-admin-ac1-ac-hp.webm) |
| 33 | PR 6 | US-DEV-01, US-DEV-02 tambah device dengan pratinjau posisi (Admin) | AC6, AC8, US-RAK-03 AC2: kapasitas daya hanya peringatan; device 0U dan device tanpa rack | US-DEV-01 AC6, AC8; US-DEV-02 AC6, AC8; US-RAK-03 AC2 | Lulus, [video](e2e/33-us-dev-01-us-dev-02-tambah-device-dengan-pratinjau-posisi-admin-ac6-ac-desktop.webm) | Lulus, [video](e2e/33-us-dev-01-us-dev-02-tambah-device-dengan-pratinjau-posisi-admin-ac6-ac-hp.webm) |
| 34 | PR 6 | US-DEV-01 AC4, US-DEV-02 AC9, US-DEV-03 ubah device dan status (Admin) | AC9: pindah ke posisi yang beririsan dengan posisi lamanya; lalu pindah ke Stok lewat MOD-06 | US-DEV-01 AC4; US-DEV-02 AC9; US-DEV-03 AC9; MOD-06 | Lulus, [video](e2e/34-us-dev-01-ac4-us-dev-02-ac9-us-dev-03-ubah-device-dan-status-admin-ac9-desktop.webm) | Lulus, [video](e2e/34-us-dev-01-ac4-us-dev-02-ac9-us-dev-03-ubah-device-dan-status-admin-ac9-hp.webm) |
| 35 | PR 6 | US-DEV-01 AC4, US-DEV-02 AC9, US-DEV-03 ubah device dan status (Admin) | US-DEV-03 AC3: Pensiunkan dari detail device; MOD-06 menyebut penempatan yang dikosongkan | US-DEV-01 AC4; US-DEV-02 AC9; US-DEV-03 AC3; MOD-06 | Lulus, [video](e2e/35-us-dev-01-ac4-us-dev-02-ac9-us-dev-03-ubah-device-dan-status-admin-us-desktop.webm) | Lulus, [video](e2e/35-us-dev-01-ac4-us-dev-02-ac9-us-dev-03-ubah-device-dan-status-admin-us-hp.webm) |
| 36 | PR 6 | US-DEV-05 hapus device (Admin) | AC1: tanpa riwayat WO dihapus beserta port-nya; AC2: dengan riwayat WO → varian informasi | US-DEV-05 AC1, AC2 | Lulus, [video](e2e/36-us-dev-05-hapus-device-admin-ac1-tanpa-riwayat-wo-dihapus-beserta-port-desktop.webm) | Lulus, [video](e2e/36-us-dev-05-hapus-device-admin-ac1-tanpa-riwayat-wo-dihapus-beserta-port-hp.webm) |
| 37 | PR 6 | HAL-08 daftar device dan hak akses | US-DEV-04 AC2: cari dan filter lewat URL; penanda garansi; Viewer tanpa tombol Admin | US-DEV-04 AC2; HAL-08 | Lulus, [video](e2e/37-hal-08-daftar-device-dan-hak-akses-us-dev-04-ac2-cari-dan-filter-lewat-desktop.webm) | Lulus, [video](e2e/37-hal-08-daftar-device-dan-hak-akses-us-dev-04-ac2-cari-dan-filter-lewat-hp.webm) |
| 38 | PR 6 | HAL-08 daftar device dan hak akses | HAL-09: form yang diubah lalu Batal memunculkan Buang perubahan? | HAL-08; HAL-09 | Lulus, [video](e2e/38-hal-08-daftar-device-dan-hak-akses-hal-09-form-yang-diubah-lalu-batal-desktop.webm) | Lulus, [video](e2e/38-hal-08-daftar-device-dan-hak-akses-hal-09-form-yang-diubah-lalu-batal-hp.webm) |
| 39 | PR 4 | US-LOC-01 dan US-RAK-01 kelola lokasi (Admin) | AC1: tambah site, room, dan rack lewat modal; AC5: nama yang diubah tampil; AC2, AC3: hapus | US-LOC-01 AC1, AC5, AC2, AC3; US-RAK-01 AC1, AC5, AC2, AC3 | Lulus, [video](e2e/39-us-loc-01-dan-us-rak-01-kelola-lokasi-admin-ac1-tambah-site-room-dan-r-desktop.webm) | Lulus, [video](e2e/39-us-loc-01-dan-us-rak-01-kelola-lokasi-admin-ac1-tambah-site-room-dan-r-hp.webm) |
| 40 | PR 4 | US-LOC-01 dan US-RAK-01 kelola lokasi (Admin) | AC4: nama site yang sudah dipakai ditolak; kolom kosong ditolak | US-LOC-01 AC4; US-RAK-01 AC4 | Lulus, [video](e2e/40-us-loc-01-dan-us-rak-01-kelola-lokasi-admin-ac4-nama-site-yang-sudah-d-desktop.webm) | Lulus, [video](e2e/40-us-loc-01-dan-us-rak-01-kelola-lokasi-admin-ac4-nama-site-yang-sudah-d-hp.webm) |
| 41 | PR 4 | US-LOC-01 dan US-RAK-01 kelola lokasi (Admin) | form yang sudah diubah meminta konfirmasi Buang perubahan? sebelum ditutup | US-LOC-01; US-RAK-01 | Lulus, [video](e2e/41-us-loc-01-dan-us-rak-01-kelola-lokasi-admin-form-yang-sudah-diubah-mem-desktop.webm) | Lulus, [video](e2e/41-us-loc-01-dan-us-rak-01-kelola-lokasi-admin-form-yang-sudah-diubah-mem-hp.webm) |
| 42 | PR 4 | US-AUTH-03 AC2 Lokasi untuk Teknisi dan Viewer | rina@kampus.ac.id: pohon lokasi tampil tanpa tombol tambah dan menu titik tiga | US-AUTH-03 AC2 | Lulus, [video](e2e/42-us-auth-03-ac2-lokasi-untuk-teknisi-dan-viewer-rina-pohon-lokasi-tampi-desktop.webm) | Lulus, [video](e2e/42-us-auth-03-ac2-lokasi-untuk-teknisi-dan-viewer-rina-pohon-lokasi-tampi-hp.webm) |
| 43 | PR 4 | US-AUTH-03 AC2 Lokasi untuk Teknisi dan Viewer | sari@kampus.ac.id: pohon lokasi tampil tanpa tombol tambah dan menu titik tiga | US-AUTH-03 AC2 | Lulus, [video](e2e/43-us-auth-03-ac2-lokasi-untuk-teknisi-dan-viewer-sari-pohon-lokasi-tampi-desktop.webm) | Lulus, [video](e2e/43-us-auth-03-ac2-lokasi-untuk-teknisi-dan-viewer-sari-pohon-lokasi-tampi-hp.webm) |
| 44 | PR 6 | US-RAK-02 elevation rack data demo | AC1, AC3: RK-A01 tampil 42 nomor U dari U42 ke U1, ringkasan 5,5U terpakai; US-RAK-03 AC1: 4.300 / 5.000 W (86%) | US-RAK-02 AC1, AC3; US-RAK-03 AC1 | Lulus, [video](e2e/44-us-rak-02-elevation-rack-data-demo-ac1-ac3-rk-a01-tampil-42-nomor-u-da-desktop.webm) | Lulus, [video](e2e/44-us-rak-02-elevation-rack-data-demo-ac1-ac3-rk-a01-tampil-42-nomor-u-da-hp.webm) |
| 45 | PR 4 | US-RAK-02 elevation rack data demo | US-AUTH-03 AC2: Viewer tidak mendapat tombol Ubah, Hapus, maupun slot Pasang di sini | US-RAK-02 AC2; US-AUTH-03 AC2 | Lulus, [video](e2e/45-us-rak-02-elevation-rack-data-demo-us-auth-03-ac2-viewer-tidak-mendapa-desktop.webm) | Lulus, [video](e2e/45-us-rak-02-elevation-rack-data-demo-us-auth-03-ac2-viewer-tidak-mendapa-hp.webm) |
| 46 | PR 4 | US-RAK-02 elevation rack data demo | HAL-30: id rack yang tidak ada → Halaman tidak ditemukan | US-RAK-02; HAL-30 | Lulus, [video](e2e/46-us-rak-02-elevation-rack-data-demo-hal-30-id-rack-yang-tidak-ada-halam-desktop.webm) | Lulus, [video](e2e/46-us-rak-02-elevation-rack-data-demo-hal-30-id-rack-yang-tidak-ada-halam-hp.webm) |
| 47 | PR 4 | US-RAK-02 elevation dengan device uji | AC2: full-depth tampil di dua sisi (sisi lain berarsir), half-depth hanya di sisinya; AC4: device 0U di bawah | US-RAK-02 AC2, AC4 | Lulus, [video](e2e/47-us-rak-02-elevation-dengan-device-uji-ac2-full-depth-tampil-di-dua-sis-desktop.webm) | Lulus, [video](e2e/47-us-rak-02-elevation-dengan-device-uji-ac2-full-depth-tampil-di-dua-sis-hp.webm) |
| 48 | PR 4 | US-RAK-02 elevation dengan device uji | AC3: U terpakai per sisi; AC6: estimasi daya dan jumlah device tanpa data daya; US-RAK-03 AC3: tanpa kapasitas | US-RAK-02 AC3, AC6; US-RAK-03 AC3 | Lulus, [video](e2e/48-us-rak-02-elevation-dengan-device-uji-ac3-u-terpakai-per-sisi-ac6-esti-desktop.webm) | Lulus, [video](e2e/48-us-rak-02-elevation-dengan-device-uji-ac3-u-terpakai-per-sisi-ac6-esti-hp.webm) |
| 49 | PR 4 | US-RAK-02 elevation dengan device uji | AC5: keterangan saat disorot, klik membuka detail device | US-RAK-02 AC5 | Lulus, [video](e2e/49-us-rak-02-elevation-dengan-device-uji-ac5-keterangan-saat-disorot-klik-desktop.webm) | Dilewati |
| 50 | PR 4 | US-RAK-02 elevation dengan device uji | AC5 HP: ketukan pertama menampilkan keterangan, ketukan kedua membuka detail; elevation digeser di kotaknya | US-RAK-02 AC5 | Dilewati | Lulus, [video](e2e/50-us-rak-02-elevation-dengan-device-uji-ac5-hp-ketukan-pertama-menampilk-hp.webm) |
| 51 | PR 4 | US-RAK-02 elevation dengan device uji | Admin: slot kosong membuka form device dengan rack, sisi, dan posisi terisi | US-RAK-02 | Lulus, [video](e2e/51-us-rak-02-elevation-dengan-device-uji-admin-slot-kosong-membuka-form-d-desktop.webm) | Lulus, [video](e2e/51-us-rak-02-elevation-dengan-device-uji-admin-slot-kosong-membuka-form-d-hp.webm) |
| 52 | PR 4 | US-RAK-02 elevation dengan device uji | US-RAK-01 AC3: hapus rack berisi device ditolak dengan jumlah device | US-RAK-02 AC3; US-RAK-01 AC3 | Lulus, [video](e2e/52-us-rak-02-elevation-dengan-device-uji-us-rak-01-ac3-hapus-rack-berisi-desktop.webm) | Lulus, [video](e2e/52-us-rak-02-elevation-dengan-device-uji-us-rak-01-ac3-hapus-rack-berisi-hp.webm) |
| 53 | PR 4 | US-RAK-02 elevation dengan device uji | US-RAK-01 AC4: tinggi di bawah U tertinggi terpakai ditolak di kolom tinggi | US-RAK-02 AC4; US-RAK-01 AC4 | Lulus, [video](e2e/53-us-rak-02-elevation-dengan-device-uji-us-rak-01-ac4-tinggi-di-bawah-u-desktop.webm) | Lulus, [video](e2e/53-us-rak-02-elevation-dengan-device-uji-us-rak-01-ac4-tinggi-di-bawah-u-hp.webm) |
| 54 | PR 2 | smoke halaman | halaman login tampil tanpa error dan tanpa scroll horizontal | — | Lulus, [video](e2e/54-smoke-halaman-halaman-login-tampil-tanpa-error-dan-tanpa-scroll-horizo-desktop.webm) | Lulus, [video](e2e/54-smoke-halaman-halaman-login-tampil-tanpa-error-dan-tanpa-scroll-horizo-hp.webm) |
| 55 | PR 1 | smoke halaman | tombol utama memakai token air dan lebih gelap saat disorot | — | Lulus, [video](e2e/55-smoke-halaman-tombol-utama-memakai-token-air-dan-lebih-gelap-saat-diso-desktop.webm) | Lulus, [video](e2e/55-smoke-halaman-tombol-utama-memakai-token-air-dan-lebih-gelap-saat-diso-hp.webm) |
| 56 | PR 1 | smoke halaman | setiap token warna tersedia sebagai variabel CSS di browser | — | Lulus, [video](e2e/56-smoke-halaman-setiap-token-warna-tersedia-sebagai-variabel-css-di-brow-desktop.webm) | Lulus, [video](e2e/56-smoke-halaman-setiap-token-warna-tersedia-sebagai-variabel-css-di-brow-hp.webm) |
| 57 | PR 1 | smoke route | halaman /dev/components tidak tersedia di build produksi | — | Lulus | Lulus |
| 58 | PR 1 | smoke route | route cron menolak tanpa CRON_SECRET | — | Lulus | Lulus |

## Integrasi (Vitest + database Neon)

### `tests/integration/audit.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | writeAudit (US-AUD-01) | US-AUD-01 AC1: mencatat waktu, pelaku, aksi, objek, dan data sebelum-sesudah | Lulus | 1033 ms |
| PR 3 | writeAudit (US-AUD-01) | US-AUD-01 AC1: pelaku kosong berarti Sistem (cron); aksi Buat tanpa data sebelum | Lulus | 1255 ms |
| PR 3 | writeAudit (US-AUD-01) | US-AUD-01 AC1: perubahan yang gagal tidak meninggalkan catatan audit | Lulus | 1333 ms |
| PR 3 | writeAudit (US-AUD-01) | US-AUD-01 AC3: modul audit hanya menyediakan fungsi tulis, tanpa ubah atau hapus | Lulus | 0 ms |

### `tests/integration/auth.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 2 | login (US-AUTH-01) | AC1: andi@kampus.ac.id login berhasil dengan peran admin | Lulus | 1093 ms |
| PR 2 | login (US-AUTH-01) | AC1: rina@kampus.ac.id login berhasil dengan peran technician | Lulus | 1016 ms |
| PR 2 | login (US-AUTH-01) | AC1: joko@kampus.ac.id login berhasil dengan peran technician | Lulus | 1026 ms |
| PR 2 | login (US-AUTH-01) | AC1: sari@kampus.ac.id login berhasil dengan peran viewer | Lulus | 1035 ms |
| PR 2 | login (US-AUTH-01) | AC1: email tidak peka huruf besar dan spasi | Lulus | 1025 ms |
| PR 2 | login (US-AUTH-01) | AC2: password salah → pesan umum | Lulus | 550 ms |
| PR 2 | login (US-AUTH-01) | AC2: email tidak terdaftar dan isian tidak valid → pesan yang sama | Lulus | 311 ms |
| PR 2 | login (US-AUTH-01) | AC3: akun dinonaktifkan → ditolak dengan pesan yang sama dan sesinya berakhir | Lulus | 5933 ms |
| PR 2 | login (US-AUTH-01) | AC5: pendaftaran mandiri ditolak | Lulus | 248 ms |
| PR 2 | tabel user dan seed | Teknisi wajib punya keahlian (CHECK user_technician_skill) | Lulus | 237 ms |

### `tests/integration/authz.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 2 | authorize (US-AUTH-03) | tanpa sesi → unauthenticated | Lulus | 3 ms |
| PR 2 | authorize (US-AUTH-03) | aksi khusus Admin ditolak untuk technician, walau dikirim langsung ke server | Lulus | 471 ms |
| PR 2 | authorize (US-AUTH-03) | aksi khusus Admin ditolak untuk viewer, walau dikirim langsung ke server | Lulus | 470 ms |
| PR 2 | authorize (US-AUTH-03) | Admin diizinkan dan menerima data user | Lulus | 520 ms |
| PR 2 | authorize (US-AUTH-03) | aksi untuk beberapa peran: Teknisi diizinkan, Viewer tidak | Lulus | 925 ms |

### `tests/integration/catalog-actions.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 5 | server action katalog › US-AUTH-03 hak akses action katalog | AC1: semua action katalog ditolak untuk technician, walau dikirim langsung ke server | Lulus | 4232 ms |
| PR 5 | server action katalog › US-AUTH-03 hak akses action katalog | AC1: semua action katalog ditolak untuk viewer, walau dikirim langsung ke server | Lulus | 4214 ms |
| PR 5 | server action katalog › US-AUTH-03 hak akses action katalog | AC1: tanpa sesi → ditolak (unauthenticated) | Lulus | 1 ms |
| PR 5 | server action katalog › US-CAT-01 manufacturer dan device function | manufacturer: tambah, ubah, hapus; setiap perubahan satu baris audit (US-AUD-01 AC1) | Lulus | 6093 ms |
| PR 5 | server action katalog › US-CAT-01 manufacturer dan device function | nama manufacturer ganda ditolak di kolom nama | Lulus | 1164 ms |
| PR 5 | server action katalog › US-CAT-01 manufacturer dan device function | AC1: device function tanpa kategori ditolak; dengan kategori tersimpan | Lulus | 2556 ms |
| PR 5 | server action katalog › US-CAT-01 manufacturer dan device function | nama device function ganda ditolak | Lulus | 1170 ms |
| PR 5 | server action katalog › US-CAT-01 manufacturer dan device function | AC2: manufacturer yang masih dipakai model ditolak dengan jumlah model | Lulus | 1882 ms |
| PR 5 | server action katalog › US-CAT-01 manufacturer dan device function | AC2: device function yang masih dipakai device ditolak dengan jumlah device | Lulus | 8890 ms |
| PR 5 | server action katalog › US-CAT-01 manufacturer dan device function | AC3: nama device function yang diubah tampil di semua device-nya | Lulus | 8649 ms |
| PR 5 | server action katalog › US-CAT-01 manufacturer dan device function | kategori device function yang dipakai device boleh diubah (keputusan PR 5) | Lulus | 8650 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | AC1, AC2: model tersimpan beserta port template sesuai urutan; audit mencatat port template | Lulus | 5367 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | AC1: model 0U disimpan bukan full-depth | Lulus | 4300 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | nama model unik per manufacturer; manufacturer lain boleh memakai nama yang sama | Lulus | 5606 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | AC3: nama port template ganda di model yang sama ditolak di barisnya | Lulus | 461 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | AC4: port template diubah → device yang sudah ada tidak berubah | Lulus | 11690 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | AC5: model yang masih dipakai device ditolak dengan jumlah device | Lulus | 9839 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | AC5: model tanpa device dihapus beserta port template-nya; audit menyimpan port template | Lulus | 6792 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | AC6: tinggi dan full-depth model yang dipakai device tidak dapat diubah | Lulus | 11691 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | AC6: nama, daya maksimum, dan manufacturer model yang dipakai tetap bisa diubah | Lulus | 11649 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | model tanpa device bebas diubah tinggi dan full-depth-nya | Lulus | 8649 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | nama model yang diubah langsung tampil di detail rack (nama model device) | Lulus | 10003 ms |
| PR 5 | server action katalog › US-CAT-03 pola rentang lewat server action | AC1: port[1-48] tersimpan sebagai 48 port template port1 sampai port48 | Lulus | 4229 ms |
| PR 5 | server action katalog › US-CAT-03 pola rentang lewat server action | AC1: pola tidak valid ditolak di barisnya tanpa menyimpan apa pun | Lulus | 2331 ms |

### `tests/integration/catalog-queries.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 5 | query katalog | HAL-20: manufacturer urut nama dengan jumlah model | Lulus | 3094 ms |
| PR 5 | query katalog | HAL-20: cari tidak peka huruf besar-kecil; % dan _ dibaca sebagai huruf biasa | Lulus | 3073 ms |
| PR 5 | query katalog | HAL-21: device function dengan kategori dan jumlah device | Lulus | 2120 ms |
| PR 5 | query katalog | HAL-22: model dengan manufacturer, jumlah port, dan jumlah device; filter manufacturer | Lulus | 2833 ms |
| PR 5 | query katalog | HAL-22: cari pada nama model, manufacturer, atau gabungannya | Lulus | 3058 ms |
| PR 5 | query katalog | design.md §6.1: 25 baris per halaman; halaman di luar jumlah → halaman terakhir | Lulus | 1882 ms |
| PR 5 | query katalog | HAL-24: detail model berisi port template dan device yang memakainya | Lulus | 3502 ms |

### `tests/integration/counters.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | counter nomor berurutan (BR-07, BR-15) | BR-07: asset tag berurutan mulai DCM-0001 | Lulus | 1418 ms |
| PR 3 | counter nomor berurutan (BR-07, BR-15) | BR-07: transaksi yang gagal tidak membuat nomor melompat | Lulus | 2331 ms |
| PR 6 | counter nomor berurutan (BR-07, BR-15) | BR-07: beberapa asset tag sekaligus sama dengan berurutan satu per satu | Lulus | 1894 ms |
| PR 3 | counter nomor berurutan (BR-07, BR-15) | BR-15: lima transaksi bersamaan mendapat nomor WO berbeda tanpa celah | Lulus | 2384 ms |
| PR 3 | counter nomor berurutan (BR-07, BR-15) | BR-07, BR-15: counter asset tag dan nomor WO tidak saling memengaruhi | Lulus | 1779 ms |

### `tests/integration/db.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 1 | koneksi database | select 1 | Lulus | 974 ms |
| PR 1 | koneksi database | transaksi interaktif tersedia | Lulus | 711 ms |

### `tests/integration/device-actions.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 6 | server action device › US-AUTH-03 hak akses action device | AC1: semua action device ditolak untuk technician, walau dikirim langsung ke server | Lulus | 1853 ms |
| PR 6 | server action device › US-AUTH-03 hak akses action device | AC1: semua action device ditolak untuk viewer, walau dikirim langsung ke server | Lulus | 1848 ms |
| PR 6 | server action device › US-AUTH-03 hak akses action device | AC1: tanpa sesi → ditolak (unauthenticated) | Lulus | 1 ms |
| PR 6 | server action device › US-DEV-01 mendaftarkan device dari model | AC1: device tersimpan dan port terbentuk dari port template model (BR-20); satu baris audit | Lulus | 4160 ms |
| PR 6 | server action device › US-DEV-01 mendaftarkan device dari model | AC2: asset tag berurutan (DCM-0001, DCM-0002, ...), tanpa lompatan saat gagal | Lulus | 8305 ms |
| PR 6 | server action device › US-DEV-01 mendaftarkan device dari model | AC3: nama yang sudah dipakai ditolak di kolom nama | Lulus | 1844 ms |
| PR 6 | server action device › US-DEV-01 mendaftarkan device dari model | AC3: serial yang sudah dipakai ditolak dengan nama pemiliknya; serial kosong boleh berulang | Lulus | 8343 ms |
| PR 6 | server action device › US-DEV-01 mendaftarkan device dari model | AC4: asset tag tidak dapat diubah lewat ubah device | Lulus | 6237 ms |
| PR 6 | server action device › US-DEV-01 mendaftarkan device dari model | AC5: data pembelian dan garansi boleh kosong; bila diisi tersimpan | Lulus | 6689 ms |
| PR 6 | server action device › US-DEV-01 mendaftarkan device dari model | model tidak dapat diubah: ubah device tetap memakai model lama | Lulus | 6259 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | AC1, AC3: half-depth di U10 depan berhasil, lalu half-depth di U10 belakang juga berhasil | Lulus | 6970 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | AC2: full-depth di U10 → pemasangan di U10 sisi mana pun ditolak dengan nama device-nya | Lulus | 7185 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | AC4: half-depth di U10 belakang → full-depth di U10 ditolak | Lulus | 5372 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | AC5: rack 42U → device 2U di U42 ditolak karena melebihi tinggi rack | Lulus | 2090 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | AC6: model 0U di rack tersimpan tanpa sisi dan posisi U, dan tampil di daftar 0U | Lulus | 3926 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | AC7: device 2U di U5 menempati U5 dan U6 (posisi = U terbawah) | Lulus | 6013 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | AC8: device Aktif tanpa rack tersimpan sebagai device di lantai room | Lulus | 4405 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | AC9: pindah ke posisi yang beririsan dengan posisi lamanya sendiri berhasil; ke device lain ditolak | Lulus | 18599 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | pindah ke rack lain: rack baru diperiksa, posisi lama dikosongkan | Lulus | 8362 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | rack harus di room yang dipilih | Lulus | 1965 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | sisi dan posisi U wajib bila di rack dan model bukan 0U | Lulus | 1724 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | US-RAK-03 AC2: melebihi kapasitas daya rack hanya peringatan, penyimpanan tetap berhasil | Lulus | 6710 ms |
| PR 6 | server action device › US-DEV-03 status device (PRD §11 R3) | AC1, AC2: Stok tanpa penempatan tersimpan; Stok dengan penempatan ditolak | Lulus | 4176 ms |
| PR 6 | server action device › US-DEV-03 status device (PRD §11 R3) | AC4: Maintenance tidak dapat dipilih manual | Lulus | 490 ms |
| PR 6 | server action device › US-DEV-03 status device (PRD §11 R3) | AC3: Pensiunkan → penempatan dikosongkan, cable dilepas, plan nonaktif, WO Terjadwal dibatalkan; audit tiap perubahan | Lulus | 16156 ms |
| PR 6 | server action device › US-DEV-03 status device (PRD §11 R3) | AC3: pindah ke Stok lewat form ubah juga menjalankan dampak yang sama | Lulus | 12257 ms |
| PR 6 | server action device › US-DEV-03 status device (PRD §11 R3) | AC5: ada WO Dikerjakan → perubahan status ditolak dengan nomor WO-nya | Lulus | 6587 ms |
| PR 6 | server action device › US-DEV-03 status device (PRD §11 R3) | BR-11: device dengan WO Dikerjakan tampil Maintenance; penempatan tetap bisa diubah | Lulus | 8225 ms |
| PR 6 | server action device › US-DEV-03 status device (PRD §11 R3) | Pensiun → Aktif boleh (device dipasang ulang) | Lulus | 6050 ms |
| PR 6 | server action device › US-DEV-05 hapus device (BR-14) | AC1: tanpa riwayat WO → device, port, cable, dan maintenance plan terhapus; audit per baris | Lulus | 12785 ms |
| PR 6 | server action device › US-DEV-05 hapus device (BR-14) | AC2: punya riwayat WO (Selesai atau Dibatalkan) → ditolak dengan saran Pensiun | Lulus | 10040 ms |

### `tests/integration/device-queries.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 6 | query device › HAL-08 daftar device | 25 baris per halaman, urut nama; halaman 2 berisi sisanya | Lulus | 1451 ms |
| PR 6 | query device › HAL-08 daftar device | baris berisi asset tag, function, model, lokasi singkat, status, dan garansi | Lulus | 2365 ms |
| PR 6 | query device › HAL-08 daftar device | cari pada nama, asset tag, dan serial (tanpa beda huruf besar kecil) | Lulus | 2128 ms |
| PR 6 | query device › HAL-08 daftar device | filter status Stok, Pensiun, dan Maintenance (dari WO Dikerjakan, T14) | Lulus | 3800 ms |
| PR 6 | query device › HAL-08 daftar device | filter device function, room, rack, dan Tanpa rack | Lulus | 2596 ms |
| PR 6 | query device › HAL-08 daftar device | filter garansi: habis dan segera habis (≤ 30 hari); batas hari ke-30 ikut | Lulus | 2349 ms |
| PR 6 | query device › HAL-08 daftar device | pilihan filter: device function, room, dan rack berurutan nama | Lulus | 942 ms |
| PR 6 | query device › HAL-09 pilihan form | model dengan tinggi, kedalaman, dan daya; rack dengan isinya untuk pratinjau | Lulus | 951 ms |
| PR 6 | query device › HAL-10 detail device | identitas, lokasi lengkap, port dari model, dan isi rack untuk elevation mini | Lulus | 1421 ms |
| PR 6 | query device › HAL-10 detail device | device Stok tanpa penempatan: lokasi kosong, tanpa isi rack | Lulus | 706 ms |
| PR 6 | query device › HAL-10 detail device | id yang tidak ada → null | Lulus | 235 ms |

### `tests/integration/location-actions.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 6 | server action lokasi › US-RAK-02 data demo lokasi | AC1: Gedung A berisi RK-A01 s.d. RK-A04 (42U), Gedung B kosong; RK-A01 4.300 / 5.000 W (device seed PR 6) | Lulus | 1206 ms |
| PR 4 | server action lokasi › US-AUTH-03 hak akses action lokasi | AC1: semua action lokasi ditolak untuk technician, walau dikirim langsung ke server | Lulus | 4423 ms |
| PR 4 | server action lokasi › US-AUTH-03 hak akses action lokasi | AC1: semua action lokasi ditolak untuk viewer, walau dikirim langsung ke server | Lulus | 4447 ms |
| PR 4 | server action lokasi › US-AUTH-03 hak akses action lokasi | AC1: tanpa sesi → ditolak (unauthenticated) | Lulus | 1 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC1: Admin membuat site lalu room di dalamnya; relasi benar dan audit tercatat | Lulus | 4723 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC1: nama kosong ditolak dengan pesan di kolomnya | Lulus | 484 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC4: nama site yang sudah dipakai ditolak | Lulus | 2933 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC4: nama room ganda di site yang sama ditolak; di site lain boleh | Lulus | 8680 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC4: mengganti nama site menjadi nama site lain ditolak | Lulus | 4874 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC5: nama site dan room yang diubah tampil di pohon lokasi dan detail rack | Lulus | 11509 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC6: room dipindah ke site lain, rack dan device ikut tanpa perubahan posisi | Lulus | 12987 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC6: nama room harus unik di site tujuan | Lulus | 8987 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC2: hapus room berisi rack dan device ditolak dengan jumlah keduanya | Lulus | 9409 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC2: hapus room yang hanya berisi device tanpa rack juga ditolak | Lulus | 6383 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC2: room kosong terhapus dan penghapusannya tercatat di audit | Lulus | 6288 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC3: hapus site berisi room ditolak dengan jumlah room; site kosong terhapus | Lulus | 10819 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC1: rack tersimpan dengan nama, room, dan tinggi 42U; audit tercatat | Lulus | 6247 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC1: tinggi di luar 1-60U ditolak | Lulus | 4107 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC2: nama rack ganda di room yang sama ditolak; di room lain boleh | Lulus | 10900 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC3: hapus rack berisi device ditolak; rack kosong terhapus | Lulus | 12033 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC4: tinggi kurang dari U tertinggi terpakai ditolak; tepat sama diterima | Lulus | 10815 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC5: rack dipindah ke room lain, device ikut dengan U dan sisi yang sama, audit per device | Lulus | 13508 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC5: nama rack harus unik di room tujuan | Lulus | 11130 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC1: rack yang sudah dihapus → tidak ditemukan | Lulus | 8705 ms |
| PR 4 | server action lokasi › US-RAK-03 kapasitas daya rack | AC1: kapasitas daya tersimpan dan tampil sebagai persentase; AC3: dapat dikosongkan | Lulus | 9931 ms |

### `tests/integration/location-queries.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 4 | US-RAK-02 query elevation dan pohon lokasi | AC3: U terpakai per sisi dan AC6: estimasi daya dihitung dari device di rack | Lulus | 5859 ms |
| PR 4 | US-RAK-02 query elevation dan pohon lokasi | AC2: device membawa model, full-depth, sisi, dan posisi untuk elevation | Lulus | 3038 ms |
| PR 4 | US-RAK-02 query elevation dan pohon lokasi | AC1: device Aktif dengan WO Dikerjakan tampil berstatus Maintenance (BR-11) | Lulus | 3269 ms |
| PR 4 | US-RAK-02 query elevation dan pohon lokasi | AC1: rack yang tidak ada → null (HAL-30) | Lulus | 695 ms |
| PR 4 | US-RAK-02 query elevation dan pohon lokasi | AC3: pohon lokasi berisi ringkasan rack, device tanpa rack, dan jumlah device room | Lulus | 3971 ms |

### `tests/integration/schema.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | skema database: constraint › lokasi | US-LOC-01 AC4: nama site unik | Lulus | 2200 ms |
| PR 3 | skema database: constraint › lokasi | US-LOC-01 AC4: nama room unik di site yang sama, boleh sama di site lain | Lulus | 4307 ms |
| PR 3 | skema database: constraint › lokasi | US-RAK-01 AC1: tinggi rack bawaan 42U dan harus 1-60 | Lulus | 4332 ms |
| PR 3 | skema database: constraint › lokasi | US-RAK-01 AC2: nama rack unik di room yang sama | Lulus | 3351 ms |
| PR 3 | skema database: constraint › lokasi | kapasitas daya rack, bila diisi, harus lebih dari 0 | Lulus | 3307 ms |
| PR 3 | skema database: constraint › lokasi | BR-14: room yang masih berisi rack tidak bisa dihapus (RESTRICT) | Lulus | 3300 ms |
| PR 3 | skema database: constraint › katalog | tinggi model 0-60 (0 = device 0U) dan daya maksimum tidak negatif | Lulus | 4741 ms |
| PR 3 | skema database: constraint › katalog | BR-22: uplink hanya untuk port template jenis data | Lulus | 3310 ms |
| PR 3 | skema database: constraint › katalog | hapus model ikut menghapus port template-nya | Lulus | 3547 ms |
| PR 3 | skema database: constraint › device (BR-05) | BR-05: device Stok atau Pensiun tidak boleh punya penempatan | Lulus | 4947 ms |
| PR 3 | skema database: constraint › device (BR-05) | BR-05: device Aktif wajib punya room; tanpa rack boleh (berdiri di lantai room) | Lulus | 4284 ms |
| PR 3 | skema database: constraint › device (BR-05) | sisi dan posisi U berpasangan, hanya di dalam rack, dan posisi minimal U1 | Lulus | 5774 ms |
| PR 3 | skema database: constraint › device (BR-05) | asset tag dan nama unik; serial unik bila diisi, boleh kosong di banyak device | Lulus | 6237 ms |
| PR 3 | skema database: constraint › device (BR-05) | BR-14: hapus device ikut menghapus port-nya; rack berisi device tidak bisa dihapus | Lulus | 3814 ms |
| PR 3 | skema database: constraint › port dan cable | BR-22: uplink hanya untuk port jenis data; nama port unik per device | Lulus | 4034 ms |
| PR 3 | skema database: constraint › port dan cable | BR-06: satu port hanya satu cable (di kolom A maupun B) dan ujungnya harus berbeda | Lulus | 5980 ms |
| PR 3 | skema database: constraint › port dan cable | label cable unik dan panjang, bila diisi, lebih dari 0 | Lulus | 5035 ms |
| PR 3 | skema database: constraint › port dan cable | port yang masih tersambung cable tidak bisa dihapus (RESTRICT) | Lulus | 4114 ms |
| PR 3 | skema database: constraint › maintenance | interval maintenance plan harus lebih dari 0 | Lulus | 3352 ms |
| PR 3 | skema database: constraint › maintenance | BR-17: WO preventif wajib punya maintenance plan asal, WO korektif tidak boleh | Lulus | 5022 ms |
| PR 3 | skema database: constraint › maintenance | BR-08: satu maintenance plan hanya boleh punya satu WO terbuka | Lulus | 5738 ms |
| PR 3 | skema database: constraint › maintenance | BR-15: nomor WO unik | Lulus | 4102 ms |
| PR 3 | skema database: constraint › maintenance | NFR-06: notifikasi pengingat tidak bisa ganda; penugasan boleh berulang | Lulus | 5043 ms |

### `tests/integration/seed.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | seed data demo (NFR-08) | NFR-08: mengosongkan semua tabel aplikasi, termasuk tabel PR 3 | Lulus | 2 ms |
| PR 3 | seed data demo (NFR-08) | NFR-08: berisi 4 akun demo, 1 site, 2 room, dan 4 rack | Lulus | 6896 ms |
| PR 3 | seed data demo (NFR-08) | NFR-08: lokasi sesuai PRD Lampiran A (Gedung A berisi RK-A01 s.d. RK-A04, Gedung B kosong) | Lulus | 5996 ms |
| PR 6 | seed data demo (NFR-08) | NFR-08: dijalankan dua kali hasilnya sama, dan counter lanjut dari device seed terakhir | Lulus | 11543 ms |
| PR 6 | seed data demo (NFR-08) | NFR-08: 34 device demo (PRD Lampiran A): 28 di rack, 3 tanpa rack, 2 Stok, 1 Pensiun; asset tag DCM-0001 s.d. DCM-0034 | Lulus | 5204 ms |
| PR 6 | seed data demo (NFR-08) | NFR-08: RK-A01 = 5,5U terpakai (13%), 4.300 / 5.000 W (86%), 2 PDU 0U tanpa data daya (wireframe 02) | Lulus | 5750 ms |
| PR 6 | seed data demo (NFR-08) | NFR-08: garansi demo relatif terhadap hari ini: srv-db-01 habis, 3 device segera habis (30 hari) | Lulus | 5223 ms |
| PR 3 | seed data demo (NFR-08) | NFR-08: tetap berhasil walau audit log mereferensikan akun demo | Lulus | 10761 ms |
| PR 5 | seed data demo (NFR-08) | NFR-08: katalog sesuai PRD Lampiran A (6 manufacturer, 8 device function, 11 model) | Lulus | 5994 ms |
| PR 3 | seed data demo (NFR-08) | seed menolak password pendek | Lulus | 1 ms |

## Unit (Vitest)

### `tests/unit/action-result.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 5 | hasil server action (tech.md §7) | ok dan fail berbentuk { ok } tanpa melempar error | Lulus | 3 ms |
| PR 5 | hasil server action (tech.md §7) | kolom datar memakai nama kolomnya; pesan pertama per kolom yang dipakai | Lulus | 5 ms |
| PR 5 | hasil server action (tech.md §7) | baris dalam daftar memakai path lengkap, sama dengan nama field form (portTemplates.1.name) | Lulus | 2 ms |

### `tests/unit/audit-snapshot.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | auditSnapshot (US-AUD-01 AC1) | menyimpan field bisnis dan membuang waktu sistem | Lulus | 2 ms |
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

### `tests/unit/catalog-messages.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 5 | US-CAT-01 penolakan hapus manufacturer dan device function (BR-14) | AC2: manufacturer yang masih dipakai model menyebut jumlah model | Lulus | 17 ms |
| PR 5 | US-CAT-01 penolakan hapus manufacturer dan device function (BR-14) | AC2: device function yang masih dipakai device menyebut jumlah device | Lulus | 0 ms |
| PR 5 | US-CAT-01 penolakan hapus manufacturer dan device function (BR-14) | AC2: tidak dipakai → boleh dihapus | Lulus | 0 ms |
| PR 5 | US-CAT-01 penolakan hapus manufacturer dan device function (BR-14) | nama ganda manufacturer dan device function | Lulus | 0 ms |
| PR 5 | US-CAT-02 kalimat model | AC5: model yang masih dipakai device menyebut jumlah device | Lulus | 0 ms |
| PR 5 | US-CAT-02 kalimat model | AC5: dialog hapus menyebut port template yang ikut terhapus | Lulus | 0 ms |
| PR 5 | US-CAT-02 kalimat model | nama model ganda menyebut manufacturer-nya | Lulus | 0 ms |
| PR 5 | US-CAT-02 kalimat model | AC4: pemberitahuan port template hanya untuk model yang dipakai device | Lulus | 0 ms |
| PR 5 | US-CAT-02 kalimat model | AC6: keterangan tinggi dan full-depth terkunci | Lulus | 0 ms |
| PR 5 | US-CAT-02 kalimat model | jumlah port template di bawah editor | Lulus | 0 ms |
| PR 5 | US-CAT-03 duplikat model | AC2: pemberitahuan salinan menyebut model asal | Lulus | 0 ms |

### `tests/unit/catalog-rules.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 5 | US-CAT-02 aturan model dan port template | AC3: nama port ganda di model yang sama ditandai di baris berikutnya | Lulus | 2 ms |
| PR 5 | US-CAT-02 aturan model dan port template | AC3: pembandingan setelah di-trim dan peka huruf besar-kecil, sama dengan database | Lulus | 0 ms |
| PR 5 | US-CAT-02 aturan model dan port template | AC1: model 0U selalu disimpan bukan full-depth (Lampiran C) | Lulus | 0 ms |
| PR 5 | US-CAT-02 aturan model dan port template | AC2: uplink hanya untuk port data (BR-22); konektor kosong menjadi null | Lulus | 0 ms |
| PR 5 | US-CAT-02 aturan model dan port template | AC6: tinggi dan full-depth model yang dipakai device terkunci | Lulus | 0 ms |
| PR 5 | US-CAT-02 aturan model dan port template | AC6: model tanpa device bebas diubah | Lulus | 0 ms |
| PR 5 | US-CAT-02 aturan model dan port template | AC6: model 0U yang dipakai tidak dianggap berubah hanya karena isian full-depth | Lulus | 0 ms |
| PR 5 | US-CAT-03 duplikat model | AC2: salinan spesifikasi dan port template, nama diberi akhiran (salinan) | Lulus | 0 ms |
| PR 5 | US-CAT-03 duplikat model | AC2: salinan tidak berbagi objek dengan model asal | Lulus | 0 ms |

### `tests/unit/catalog-schemas.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 5 | US-CAT-01 validasi manufacturer dan device function | nama di-trim; nama kosong ditolak dengan pesan | Lulus | 5 ms |
| PR 5 | US-CAT-01 validasi manufacturer dan device function | AC1: device function wajib memilih kategori IT atau Fasilitas | Lulus | 1 ms |
| PR 5 | US-CAT-02 validasi model | AC1: model dengan manufacturer, nama, tinggi, full-depth, dan daya tersimpan | Lulus | 3 ms |
| PR 5 | US-CAT-02 validasi model | AC1: tinggi 0 sampai 60U, bilangan bulat; 0U disimpan bukan full-depth | Lulus | 2 ms |
| PR 5 | US-CAT-02 validasi model | AC1: daya maksimum opsional dan tidak negatif | Lulus | 1 ms |
| PR 5 | US-CAT-02 validasi model | AC1: manufacturer dan nama wajib | Lulus | 1 ms |
| PR 5 | US-CAT-02 validasi model | AC2: port template berisi nama, jenis, dan konektor opsional | Lulus | 1 ms |
| PR 5 | US-CAT-02 validasi model | AC2: uplink pada port daya diabaikan (BR-22) | Lulus | 0 ms |
| PR 5 | US-CAT-02 validasi model | AC2: model tanpa port template boleh | Lulus | 1 ms |
| PR 5 | US-CAT-02 validasi model | AC3: nama port ganda ditolak di baris yang ganda | Lulus | 1 ms |
| PR 5 | US-CAT-02 validasi model | skema ubah juga memeriksa nama port ganda dan membutuhkan id | Lulus | 1 ms |
| PR 5 | US-CAT-03 pola rentang di skema model | AC1: port[1-48] menjadi 48 port template dengan jenis dan konektor yang sama | Lulus | 1 ms |
| PR 5 | US-CAT-03 pola rentang di skema model | AC1: nama hasil pola yang bentrok dengan baris lain ditolak | Lulus | 0 ms |
| PR 5 | US-CAT-03 pola rentang di skema model | AC1: pola tidak valid dan pola terlalu besar ditolak di barisnya | Lulus | 0 ms |

### `tests/unit/cron-route.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 1 | isAuthorizedCron | menolak bila CRON_SECRET belum diisi, walau header ada | Lulus | 2 ms |
| PR 1 | isAuthorizedCron | menolak tanpa header | Lulus | 0 ms |
| PR 1 | isAuthorizedCron | menolak secret salah atau tanpa awalan Bearer | Lulus | 1 ms |
| PR 1 | isAuthorizedCron | menerima header yang benar | Lulus | 0 ms |
| PR 1 | GET /api/cron/daily | 401 tanpa header Authorization | Lulus | 20 ms |
| PR 1 | GET /api/cron/daily | 401 dengan secret salah | Lulus | 1 ms |
| PR 1 | GET /api/cron/daily | 200 dengan secret benar | Lulus | 1 ms |

### `tests/unit/dates.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 6 | tanggal WIB (T9, BR-13) | BR-13: hari ini dihitung di WIB, bukan UTC (23.30 UTC tanggal 3 = tanggal 4 WIB) | Lulus | 14 ms |
| PR 6 | tanggal WIB (T9, BR-13) | BR-13: pergantian tahun di WIB | Lulus | 0 ms |
| PR 6 | tanggal WIB (T9, BR-13) | isIsoDate menerima YYYY-MM-DD yang ada dan menolak tanggal yang tidak ada | Lulus | 2 ms |
| PR 6 | tanggal WIB (T9, BR-13) | addDays melewati akhir bulan dan tahun; boleh negatif | Lulus | 0 ms |
| PR 6 | tanggal WIB (T9, BR-13) | BR-09: interval hari, minggu, dan bulan | Lulus | 0 ms |
| PR 6 | tanggal WIB (T9, BR-13) | BR-09: 31 Jan + 1 bulan = 28 Feb, atau 29 Feb pada tahun kabisat | Lulus | 0 ms |
| PR 6 | US-DEV-04 penanda garansi (warrantyState) | AC2: akhir garansi kosong → tanpa penanda | Lulus | 0 ms |
| PR 6 | US-DEV-04 penanda garansi (warrantyState) | AC2: sudah lewat (sebelum hari ini) → Garansi habis | Lulus | 0 ms |
| PR 6 | US-DEV-04 penanda garansi (warrantyState) | AC2: hari ini sampai 30 hari lagi → Garansi segera habis | Lulus | 0 ms |
| PR 6 | US-DEV-04 penanda garansi (warrantyState) | AC2: 31 hari lagi atau lebih → tanpa penanda (ok) | Lulus | 0 ms |

### `tests/unit/device-messages.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 6 | pesan posisi di form device (design.md §6.2, KOM-33) | US-DEV-02 AC2: tabrakan menyebut rentang U dan device yang bertabrakan | Lulus | 2 ms |
| PR 6 | pesan posisi di form device (design.md §6.2, KOM-33) | US-DEV-02 AC2: beberapa device disebut semua; 1U ditulis satu nomor | Lulus | 0 ms |
| PR 6 | pesan posisi di form device (design.md §6.2, KOM-33) | US-DEV-02 AC5: melebihi tinggi rack menyebut posisi tertinggi yang masih muat | Lulus | 15 ms |
| PR 6 | pesan posisi di form device (design.md §6.2, KOM-33) | US-DEV-02 AC5: device lebih tinggi dari rack disarankan rack lain | Lulus | 0 ms |
| PR 6 | pesan posisi di form device (design.md §6.2, KOM-33) | BR-02: di bawah U1 | Lulus | 0 ms |
| PR 6 | pesan status, hapus, dan daya device | joinList memakai koma dan 'dan' | Lulus | 0 ms |
| PR 6 | pesan status, hapus, dan daya device | US-DEV-01 AC3: serial ganda menyebut device pemiliknya | Lulus | 0 ms |
| PR 6 | pesan status, hapus, dan daya device | US-DEV-03 AC5: penolakan menyebut nomor WO Dikerjakan | Lulus | 0 ms |
| PR 6 | pesan status, hapus, dan daya device | US-DEV-03 AC3: judul, tombol, toast, dan alasan pembatalan per status tujuan | Lulus | 1 ms |
| PR 6 | pesan status, hapus, dan daya device | US-DEV-03 AC3: dampak pindah status dengan angka nyata (design.md MOD-06) | Lulus | 0 ms |
| PR 6 | pesan status, hapus, dan daya device | US-DEV-03 AC3: bagian bernilai nol tidak ditulis | Lulus | 0 ms |
| PR 6 | pesan status, hapus, dan daya device | US-DEV-05 AC1: dampak hapus menyebut port, cable, dan maintenance plan | Lulus | 0 ms |
| PR 6 | pesan status, hapus, dan daya device | US-RAK-03 AC2: estimasi daya sebelum → sesudah, dan peringatan kapasitas | Lulus | 0 ms |
| PR 6 | kolom sisi di form device (BR-03, keputusan PR 6 P5) | full-depth: sisi berarti arah panel depan, device tetap memakai kedua sisi | Lulus | 1 ms |
| PR 6 | kolom sisi di form device (BR-03, keputusan PR 6 P5) | half-depth: hanya sisi terpilih yang dipakai; tanpa model tanpa keterangan | Lulus | 0 ms |

### `tests/unit/device-rules.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 6 | US-DEV-03 penempatan per status (BR-05) | AC2: Stok dan Pensiun tidak punya penempatan | Lulus | 2 ms |
| PR 6 | US-DEV-03 penempatan per status (BR-05) | Aktif di rack menyimpan room, rack, sisi, dan posisi U | Lulus | 0 ms |
| PR 6 | US-DEV-03 penempatan per status (BR-05) | US-DEV-02 AC6: model 0U di rack disimpan tanpa sisi dan posisi U | Lulus | 0 ms |
| PR 6 | US-DEV-03 penempatan per status (BR-05) | US-DEV-02 AC8: tanpa rack disimpan hanya dengan room (berdiri di lantai room) | Lulus | 0 ms |
| PR 6 | US-DEV-03 penempatan per status (BR-05) | sisi dan posisi U wajib bila di rack dan bukan 0U | Lulus | 0 ms |
| PR 6 | US-DEV-03 perubahan status (BR-16, PRD §11 R3) | AC3: ke Stok atau Pensiun dari status lain mengeluarkan device dari layanan | Lulus | 0 ms |
| PR 6 | US-DEV-03 perubahan status (BR-16, PRD §11 R3) | AC3: status yang tidak berubah, atau ke Aktif, tidak memicu dampak | Lulus | 0 ms |
| PR 6 | US-DEV-03 perubahan status (BR-16, PRD §11 R3) | AC3: konfirmasi MOD-06 hanya bila dari Aktif ke Stok atau Pensiun | Lulus | 0 ms |
| PR 6 | US-DEV-03 perubahan status (BR-16, PRD §11 R3) | AC5: ada WO Dikerjakan → perubahan status ditahan dengan nomor WO-nya | Lulus | 1 ms |
| PR 6 | US-DEV-03 perubahan status (BR-16, PRD §11 R3) | AC5: tanpa WO Dikerjakan, atau status tidak berubah, tidak ditahan | Lulus | 0 ms |
| PR 6 | US-DEV-05 hapus device (BR-14) | AC1: belum pernah punya WO → boleh dihapus | Lulus | 0 ms |
| PR 6 | US-DEV-05 hapus device (BR-14) | AC2: punya riwayat WO → ditolak (diarsipkan lewat Pensiun) | Lulus | 0 ms |
| PR 6 | US-RAK-03 estimasi daya setelah device dipasang (BR-19) | AC2: estimasi sebelum dan sesudah; melebihi kapasitas hanya ditandai | Lulus | 0 ms |
| PR 6 | US-RAK-03 estimasi daya setelah device dipasang (BR-19) | AC2: tepat sama dengan kapasitas tidak dianggap melebihi | Lulus | 0 ms |
| PR 6 | US-RAK-03 estimasi daya setelah device dipasang (BR-19) | AC3: tanpa kapasitas daya → tanpa persentase dan peringatan | Lulus | 0 ms |
| PR 6 | US-RAK-03 estimasi daya setelah device dipasang (BR-19) | BR-19: model tanpa data daya dihitung 0 dan dilaporkan jumlahnya | Lulus | 0 ms |

### `tests/unit/device-schemas.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 6 | US-DEV-01 validasi device (PRD Lampiran C) | AC1: field wajib terisi → lolos; nama di-trim | Lulus | 3 ms |
| PR 6 | US-DEV-01 validasi device (PRD Lampiran C) | AC1: nama, model, dan device function wajib | Lulus | 1 ms |
| PR 6 | US-DEV-01 validasi device (PRD Lampiran C) | AC3, AC5: serial, vendor, dan tanggal opsional; kosong disimpan null | Lulus | 0 ms |
| PR 6 | US-DEV-01 validasi device (PRD Lampiran C) | AC5: tanggal harus YYYY-MM-DD yang ada | Lulus | 2 ms |
| PR 6 | US-DEV-01 validasi device (PRD Lampiran C) | AC4: asset tag tidak diterima skema mana pun (diisi sistem) | Lulus | 1 ms |
| PR 6 | US-DEV-01 validasi device (PRD Lampiran C) | model tidak dapat diubah: skema ubah tidak membawa model | Lulus | 0 ms |
| PR 6 | US-DEV-03 penempatan menurut status (BR-05) | AC1: status hanya Stok, Aktif, atau Pensiun; Maintenance tidak dapat dipilih (AC4) | Lulus | 0 ms |
| PR 6 | US-DEV-03 penempatan menurut status (BR-05) | BR-05: Aktif wajib punya room | Lulus | 0 ms |
| PR 6 | US-DEV-03 penempatan menurut status (BR-05) | US-DEV-02 AC8: Aktif tanpa rack boleh | Lulus | 0 ms |
| PR 6 | US-DEV-03 penempatan menurut status (BR-05) | AC2: Stok atau Pensiun dengan penempatan ditolak | Lulus | 0 ms |
| PR 6 | US-DEV-03 penempatan menurut status (BR-05) | AC2: Stok tanpa penempatan lolos | Lulus | 0 ms |
| PR 6 | US-DEV-03 penempatan menurut status (BR-05) | posisi U bilangan bulat minimal U1 | Lulus | 0 ms |
| PR 6 | US-DEV-03 penempatan menurut status (BR-05) | AC3: pindah status dari detail hanya ke Stok atau Pensiun | Lulus | 0 ms |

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
| PR 3 | indeks dokumen (DOKUMEN.md) | setiap berkas .md di repo tercatat di DOKUMEN.md | Lulus | 8 ms |
| PR 3 | indeks dokumen (DOKUMEN.md) | setiap berkas .md yang disebut DOKUMEN.md benar-benar ada | Lulus | 4 ms |

### `tests/unit/format.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 4 | format angka Indonesia (design.md §6.5) | titik untuk ribuan, koma untuk desimal | Lulus | 2 ms |
| PR 4 | format angka Indonesia (design.md §6.5) | satuan watt, U, dan persen | Lulus | 1 ms |
| PR 4 | format angka Indonesia (design.md §6.5) | nomor U tanpa nol di depan, rentang U12-U13 | Lulus | 0 ms |
| PR 5 | format angka Indonesia (design.md §6.5) | tinggi dan kedalaman model (HAL-23, HAL-24) | Lulus | 0 ms |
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
| PR 6 | lokasi singkat dan tanggal device (design.md §6.5) | lokasi singkat: di rack, 0U, tanpa rack, dan tanpa penempatan | Lulus | 0 ms |
| PR 6 | lokasi singkat dan tanggal device (design.md §6.5) | tanggal: 5 Okt 2026; kosong → — | Lulus | 0 ms |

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
| PR 3 | label enum bahasa Indonesia | status device: setiap nilai punya label, tanpa label berlebih | Lulus | 1 ms |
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

### `tests/unit/list-params.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 5 | parameter halaman daftar (TPL-01, design.md §6.1) | cari di-trim; halaman bukan bilangan bulat positif → 1 | Lulus | 2 ms |
| PR 5 | parameter halaman daftar (TPL-01, design.md §6.1) | 25 baris per halaman; halaman di luar jumlah → halaman terakhir | Lulus | 0 ms |
| PR 5 | parameter halaman daftar (TPL-01, design.md §6.1) | keterangan "Menampilkan 1-25 dari 87 model" | Lulus | 16 ms |
| PR 5 | parameter halaman daftar (TPL-01, design.md §6.1) | URL daftar hanya memuat parameter yang terisi; halaman 1 tidak ditulis | Lulus | 0 ms |
| PR 5 | parameter halaman daftar (TPL-01, design.md §6.1) | % dan _ dari user dibaca sebagai huruf biasa saat mencari | Lulus | 0 ms |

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
| PR 4 | US-LOC-01 validasi site dan room | AC1: nama di-trim | Lulus | 8 ms |
| PR 4 | US-LOC-01 validasi site dan room | AC1: nama kosong ditolak dengan pesan | Lulus | 2 ms |
| PR 4 | US-LOC-01 validasi site dan room | AC1: room wajib punya site | Lulus | 1 ms |
| PR 4 | US-RAK-01 validasi rack | AC1: tinggi bawaan 42U | Lulus | 2 ms |
| PR 4 | US-RAK-01 validasi rack | AC1: tinggi 0 ditolak (1 sampai 60U, bilangan bulat) | Lulus | 1 ms |
| PR 4 | US-RAK-01 validasi rack | AC1: tinggi 61 ditolak (1 sampai 60U, bilangan bulat) | Lulus | 0 ms |
| PR 4 | US-RAK-01 validasi rack | AC1: tinggi 41.5 ditolak (1 sampai 60U, bilangan bulat) | Lulus | 0 ms |
| PR 4 | US-RAK-01 validasi rack | AC1: tinggi 1 diterima | Lulus | 0 ms |
| PR 4 | US-RAK-01 validasi rack | AC1: tinggi 60 diterima | Lulus | 0 ms |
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
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\device-functions\page.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\devices\load.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\devices\new\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\devices\page.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\devices\[id]\edit\page.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\devices\[id]\page.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\layout.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\locations\page.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\manufacturers\page.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\models\load.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\models\new\page.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\models\page.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\models\[id]\edit\page.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\models\[id]\page.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\my-tasks\page.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\racks\[id]\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(auth)\login\login-form.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(auth)\login\page.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\api\auth\[...all]\route.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\api\cron\daily\route.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\dev\components\page.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\forbidden.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\layout.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\not-found.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\page.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\_showcase\catalog-showcase.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\_showcase\interactive-showcase.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\_showcase\showcase.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\bottom-nav.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\catalog-forms.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\catalog-manager.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\confirm-dialog.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\device-actions.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\device-form.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\device-port-table.tsx | Lulus | 2 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\device-status-badge.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\form-dialog.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\location-buttons.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\location-card.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\location-forms.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\location-manager.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\location-tree.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\logo.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\message-page.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\mobile-menu.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\model-form.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\nav-icons.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\nav-list.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\page-header.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\port-template-editor.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\rack-elevation.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\rack-summary.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\sidebar.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\use-action-submit.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\use-unsaved-guard.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\user-menu.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\warranty-badge.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\badge.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\breadcrumb.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\button.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\checkbox.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\collapsible.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\combobox.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\data-table-row.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\data-table.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\date-input.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\dialog.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\dropdown-menu.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\empty-state.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\filter-bar.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\form-field.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\input.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\notice.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\number-input.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\password-input.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\progress.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\segmented-control.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\tabs.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\toast.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\tooltip.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\catalog-messages.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\catalog-rules.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\dates.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\device-messages.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\device-rules.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\device-status.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\enums.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\identifiers.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\location-messages.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\port-pattern.ts | Lulus | 2 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\power-estimate.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\rack-elevation.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\rack-placement.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\roles.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\schemas\catalog.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\schemas\devices.ts | Lulus | 2 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\schemas\locations.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\lib\format.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\lib\function-colors.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\lib\labels.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\lib\list-params.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\lib\use-stored-value.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\lib\utils.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\proxy.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\actions\auth.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\actions\catalog.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\actions\devices.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\actions\locations.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\actions\mutation.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\actions\result.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\audit.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\auth.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\authz-constants.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\authz.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\base-url.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\counters.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\cron\auth.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\client.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\errors.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\auth.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\catalog.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\columns.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\enums.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\index.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\inventory.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\locations.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\maintenance.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\system.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\devices.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\queries\catalog.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\queries\devices.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\queries\locations.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\sign-in.ts | Lulus | 1 ms |

### `tests/unit/port-pattern.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 5 | US-CAT-03 pola rentang nama port template (KOM-39) | AC1: port[1-48] menjadi 48 nama port1 sampai port48 | Lulus | 2 ms |
| PR 5 | US-CAT-03 pola rentang nama port template (KOM-39) | AC1: rentang dari 0 dan teks di belakang pola ikut disalin | Lulus | 1 ms |
| PR 5 | US-CAT-03 pola rentang nama port template (KOM-39) | AC1: angka awal dengan nol di depan menjaga lebar angka | Lulus | 0 ms |
| PR 5 | US-CAT-03 pola rentang nama port template (KOM-39) | AC1: jumlahnya ditampilkan sebelum disimpan | Lulus | 16 ms |
| PR 5 | US-CAT-03 pola rentang nama port template (KOM-39) | nama biasa dikembalikan apa adanya setelah di-trim | Lulus | 0 ms |
| PR 5 | US-CAT-03 pola rentang nama port template (KOM-39) | kurung siku yang tidak sesuai pola ditolak | Lulus | 0 ms |
| PR 5 | US-CAT-03 pola rentang nama port template (KOM-39) | satu pola paling banyak 256 port | Lulus | 0 ms |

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
| PR 4 | US-RAK-02 utilisasi rack dihitung per sisi (BR-04) | AC3: contoh campuran → 8,5U terpakai, 33,5U kosong, 20% | Lulus | 1 ms |
| PR 4 | US-RAK-02 utilisasi rack dihitung per sisi (BR-04) | AC3: rack penuh full-depth → 100% | Lulus | 0 ms |
| PR 4 | US-RAK-02 utilisasi rack dihitung per sisi (BR-04) | BR-04: device 0U tidak dihitung dalam utilisasi | Lulus | 0 ms |
| PR 4 | US-RAK-02 utilisasi rack dihitung per sisi (BR-04) | BR-03: device 4U menutupi dua device 1U di sisi yang sama tidak dihitung ganda | Lulus | 0 ms |
| PR 4 | US-RAK-01 tinggi rack tidak boleh di bawah U tertinggi terpakai | AC4: rack kosong → tidak ada batas (null) | Lulus | 0 ms |
| PR 4 | US-RAK-01 tinggi rack tidak boleh di bawah U tertinggi terpakai | AC4: device 2U di U39 → U tertinggi 40 | Lulus | 0 ms |
| PR 4 | US-RAK-01 tinggi rack tidak boleh di bawah U tertinggi terpakai | AC4: device 0U tidak menentukan tinggi minimal | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | AC1: U10 sisi depan kosong → device half-depth 1U di U10 depan berhasil | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | AC2: full-depth di U10 → device apa pun di U10 sisi mana pun ditolak, menyebut device-nya | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | AC2: full-depth yang dipasang dari sisi belakang juga menahan sisi depan | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | AC3: half-depth di U10 belakang → half-depth di U10 depan berhasil | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | AC3: half-depth di U10 belakang → half-depth lain di U10 belakang ditolak | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | AC4: half-depth di U10 belakang → full-depth di U10 ditolak (dari sisi depan maupun belakang) | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | AC5: rack 42U → device 2U di U42 ditolak karena melebihi tinggi rack | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | AC5: device 2U di U41 (U teratas = U42) masih muat; device 1U di U42 juga muat | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | AC5: device lebih tinggi dari rack ditolak di posisi mana pun | Lulus | 1 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | BR-02: posisi di bawah U1 ditolak; U1 sendiri berhasil | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | AC7: device 2U di U5 menempati U5 dan U6, jadi bertabrakan dengan device di U6 tetapi tidak di U7 atau U4 | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | irisan sebagian dari bawah dan dari atas sama-sama ditolak | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | device 4U yang menutupi dua device 1U menyebut keduanya | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | AC9: device yang dipindah tidak bertabrakan dengan posisi lamanya sendiri (tidak ada di `others`) | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | AC9: aturan AC2-AC5 tetap berlaku saat memindah device | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | AC6, BR-04: device 0U tidak diperiksa posisinya dan tidak menahan device lain | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | batas rack dicek lebih dulu daripada tabrakan | Lulus | 0 ms |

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
| PR 1 | token design system di globals.css | warna fn-patch-fill | Lulus | 0 ms |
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
| PR 1 | token design system di globals.css | ukuran table-head | Lulus | 1 ms |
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
