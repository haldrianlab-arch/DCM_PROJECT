# Bukti testing SIRAMA

Dibuat otomatis oleh `pnpm test:evidence` (`scripts/test-evidence.mjs`). Jangan diubah manual; jalankan ulang perintahnya.

| | |
|---|---|
| Waktu | 1 Jan 2027, 15.59 WIB |
| Commit | `f63e872` (branch `feat/12-qr`) |
| Node | v22.16.0 |
| Database | Neon branch `dev` (akun demo dari `pnpm db:seed`) |
| E2E | Build produksi (`next start`), Chromium desktop 1280 x 720 dan HP 375 x 812 |

## Ringkasan

| Pemeriksaan | Hasil | Durasi |
|---|---|---|
| Typecheck | Lulus | 4 detik |
| Lint | Lulus | 9 detik |
| Format | Lulus | 3 detik |
| Unit + integrasi (Vitest) | Lulus | 2088 detik |
| Build produksi | Lulus | 9 detik |
| E2E (Playwright) | Lulus | 456 detik |

| Jenis tes | Jumlah | Lulus | Gagal | Dilewati |
|---|---|---|---|---|
| Unit (Vitest) | 986 | 986 | 0 | 0 |
| Integrasi (Vitest + Neon) | 393 | 393 | 0 | 0 |
| E2E (Playwright, desktop + HP) | 190 | 179 | 0 | 11 |

Tes E2E yang "Dilewati" sengaja hanya dijalankan di satu ukuran layar (misalnya sidebar hanya ada di desktop, bar bawah hanya di HP).

## Tes per PR

Kolom **PR** di setiap tabel menunjukkan PR (urutan Build di `specs/tech.md` §15) yang pertama menambahkan tes itu, atau yang terakhir mengganti judulnya. Ditentukan otomatis dari riwayat git: commit di `main` dibaca dari judul squash merge "PR N: ...", commit yang belum di-merge dari nama branch `feat/NN-...`.

| PR | Unit | Integrasi | Skenario E2E |
|---|---|---|---|
| PR 1 | 330 | 2 | 4 |
| PR 2 | 49 | 15 | 23 |
| PR 3 | 32 | 36 | 0 |
| PR 4 | 97 | 29 | 14 |
| PR 5 | 50 | 32 | 9 |
| PR 6 | 73 | 47 | 8 |
| PR 7 | 87 | 33 | 4 |
| PR 8 | 46 | 45 | 10 |
| PR 9 | 50 | 48 | 9 |
| PR 10 | 91 | 66 | 6 |
| PR 11 | 49 | 36 | 3 |
| PR 12 | 32 | 4 | 5 |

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
| 01 | PR 8 | US-AUD-01 audit log (Admin) | AC1, AC2: perubahan user tercatat; filter jenis objek, pelaku, dan tanggal; MOD-09 menyorot field yang berubah | US-AUD-01 AC1, AC2; MOD-09 | Lulus, [video](e2e/01-us-aud-01-audit-log-admin-ac1-ac2-perubahan-user-tercatat-filter-jenis-desktop.webm) | Lulus, [video](e2e/01-us-aud-01-audit-log-admin-ac1-ac2-perubahan-user-tercatat-filter-jenis-hp.webm) |
| 02 | PR 8 | US-AUD-01 audit log (Admin) | AC4: riwayat perubahan di detail device (tab Riwayat desktop, blok Riwayat HP) | US-AUD-01 AC4 | Lulus, [video](e2e/02-us-aud-01-audit-log-admin-ac4-riwayat-perubahan-di-detail-device-tab-r-desktop.webm) | Lulus, [video](e2e/02-us-aud-01-audit-log-admin-ac4-riwayat-perubahan-di-detail-device-tab-r-hp.webm) |
| 03 | PR 2 | US-AUTH-01 login | AC1: andi@kampus.ac.id masuk ke halaman awal perannya (/dashboard) | US-AUTH-01 AC1 | Lulus, [video](e2e/03-us-auth-01-login-ac1-andi-masuk-ke-halaman-awal-perannya-dashboard-desktop.webm) | Lulus, [video](e2e/03-us-auth-01-login-ac1-andi-masuk-ke-halaman-awal-perannya-dashboard-hp.webm) |
| 04 | PR 2 | US-AUTH-01 login | AC1: rina@kampus.ac.id masuk ke halaman awal perannya (/my-tasks) | US-AUTH-01 AC1 | Lulus, [video](e2e/04-us-auth-01-login-ac1-rina-masuk-ke-halaman-awal-perannya-my-tasks-desktop.webm) | Lulus, [video](e2e/04-us-auth-01-login-ac1-rina-masuk-ke-halaman-awal-perannya-my-tasks-hp.webm) |
| 05 | PR 2 | US-AUTH-01 login | AC1: joko@kampus.ac.id masuk ke halaman awal perannya (/my-tasks) | US-AUTH-01 AC1 | Lulus, [video](e2e/05-us-auth-01-login-ac1-joko-masuk-ke-halaman-awal-perannya-my-tasks-desktop.webm) | Lulus, [video](e2e/05-us-auth-01-login-ac1-joko-masuk-ke-halaman-awal-perannya-my-tasks-hp.webm) |
| 06 | PR 2 | US-AUTH-01 login | AC1: sari@kampus.ac.id masuk ke halaman awal perannya (/dashboard) | US-AUTH-01 AC1 | Lulus, [video](e2e/06-us-auth-01-login-ac1-sari-masuk-ke-halaman-awal-perannya-dashboard-desktop.webm) | Lulus, [video](e2e/06-us-auth-01-login-ac1-sari-masuk-ke-halaman-awal-perannya-dashboard-hp.webm) |
| 07 | PR 2 | US-AUTH-01 login | AC2: password salah → pesan umum, tetap di halaman login | US-AUTH-01 AC2 | Lulus, [video](e2e/07-us-auth-01-login-ac2-password-salah-pesan-umum-tetap-di-halaman-login-desktop.webm) | Lulus, [video](e2e/07-us-auth-01-login-ac2-password-salah-pesan-umum-tetap-di-halaman-login-hp.webm) |
| 08 | PR 2 | US-AUTH-01 login | AC2: email tidak terdaftar → pesan yang sama | US-AUTH-01 AC2 | Lulus, [video](e2e/08-us-auth-01-login-ac2-email-tidak-terdaftar-pesan-yang-sama-desktop.webm) | Lulus, [video](e2e/08-us-auth-01-login-ac2-email-tidak-terdaftar-pesan-yang-sama-hp.webm) |
| 09 | PR 2 | US-AUTH-01 login | AC3: akun dinonaktifkan → ditolak dengan pesan yang sama | US-AUTH-01 AC3 | Lulus, [video](e2e/09-us-auth-01-login-ac3-akun-dinonaktifkan-ditolak-dengan-pesan-yang-sama-desktop.webm) | Lulus, [video](e2e/09-us-auth-01-login-ac3-akun-dinonaktifkan-ditolak-dengan-pesan-yang-sama-hp.webm) |
| 10 | PR 2 | US-AUTH-01 login | AC4: belum login → ke halaman login, lalu kembali ke tujuan | US-AUTH-01 AC4 | Lulus, [video](e2e/10-us-auth-01-login-ac4-belum-login-ke-halaman-login-lalu-kembali-ke-tuju-desktop.webm) | Lulus, [video](e2e/10-us-auth-01-login-ac4-belum-login-ke-halaman-login-lalu-kembali-ke-tuju-hp.webm) |
| 11 | PR 2 | US-AUTH-01 login | AC4: halaman yang belum dibuat pun tetap meminta login dulu | US-AUTH-01 AC4 | Lulus, [video](e2e/11-us-auth-01-login-ac4-halaman-yang-belum-dibuat-pun-tetap-meminta-login-desktop.webm) | Lulus, [video](e2e/11-us-auth-01-login-ac4-halaman-yang-belum-dibuat-pun-tetap-meminta-login-hp.webm) |
| 12 | PR 2 | US-AUTH-01 login | AC4: halaman awal / tanpa login → halaman login | US-AUTH-01 AC4 | Lulus, [video](e2e/12-us-auth-01-login-ac4-halaman-awal-tanpa-login-halaman-login-desktop.webm) | Lulus, [video](e2e/12-us-auth-01-login-ac4-halaman-awal-tanpa-login-halaman-login-hp.webm) |
| 13 | PR 2 | US-AUTH-01 login | AC5: tidak ada tautan pendaftaran atau lupa password | US-AUTH-01 AC5 | Lulus, [video](e2e/13-us-auth-01-login-ac5-tidak-ada-tautan-pendaftaran-atau-lupa-password-desktop.webm) | Lulus, [video](e2e/13-us-auth-01-login-ac5-tidak-ada-tautan-pendaftaran-atau-lupa-password-hp.webm) |
| 14 | PR 2 | US-AUTH-01 login | password dapat ditampilkan dan disembunyikan | US-AUTH-01 | Lulus, [video](e2e/14-us-auth-01-login-password-dapat-ditampilkan-dan-disembunyikan-desktop.webm) | Lulus, [video](e2e/14-us-auth-01-login-password-dapat-ditampilkan-dan-disembunyikan-hp.webm) |
| 15 | PR 2 | US-AUTH-03 AC2 menu sesuai peran | desktop: sidebar Admin punya Administrasi, tanpa Tugas saya | US-AUTH-03 AC2 | Lulus, [video](e2e/15-us-auth-03-ac2-menu-sesuai-peran-desktop-sidebar-admin-punya-administr-desktop.webm) | Dilewati |
| 16 | PR 2 | US-AUTH-03 AC2 menu sesuai peran | desktop: sidebar Teknisi punya Tugas saya, tanpa Administrasi | US-AUTH-03 AC2 | Lulus, [video](e2e/16-us-auth-03-ac2-menu-sesuai-peran-desktop-sidebar-teknisi-punya-tugas-s-desktop.webm) | Dilewati |
| 17 | PR 2 | US-AUTH-03 AC2 menu sesuai peran | desktop: sidebar Viewer tanpa Tugas saya dan tanpa Administrasi | US-AUTH-03 AC2 | Lulus, [video](e2e/17-us-auth-03-ac2-menu-sesuai-peran-desktop-sidebar-viewer-tanpa-tugas-sa-desktop.webm) | Dilewati |
| 18 | PR 2 | US-AUTH-03 AC2 menu sesuai peran | HP: bar bawah rina@kampus.ac.id sesuai design.md §5.4 | US-AUTH-03 AC2 | Dilewati | Lulus, [video](e2e/18-us-auth-03-ac2-menu-sesuai-peran-hp-bar-bawah-rina-sesuai-design-md-5-hp.webm) |
| 19 | PR 2 | US-AUTH-03 AC2 menu sesuai peran | HP: bar bawah andi@kampus.ac.id sesuai design.md §5.4 | US-AUTH-03 AC2 | Dilewati | Lulus, [video](e2e/19-us-auth-03-ac2-menu-sesuai-peran-hp-bar-bawah-andi-sesuai-design-md-5-hp.webm) |
| 20 | PR 2 | US-AUTH-03 AC2 menu sesuai peran | HP: bar bawah sari@kampus.ac.id sesuai design.md §5.4 | US-AUTH-03 AC2 | Dilewati | Lulus, [video](e2e/20-us-auth-03-ac2-menu-sesuai-peran-hp-bar-bawah-sari-sesuai-design-md-5-hp.webm) |
| 21 | PR 2 | US-AUTH-03 AC2 menu sesuai peran | HP: menu MOD-10 berisi menu dan tombol Keluar | US-AUTH-03 AC2; MOD-10 | Dilewati | Lulus, [video](e2e/21-us-auth-03-ac2-menu-sesuai-peran-hp-menu-mod-10-berisi-menu-dan-tombol-hp.webm) |
| 22 | PR 2 | keluar dan halaman pesan | Keluar mengakhiri sesi | — | Lulus, [video](e2e/22-keluar-dan-halaman-pesan-keluar-mengakhiri-sesi-desktop.webm) | Dilewati |
| 23 | PR 2 | keluar dan halaman pesan | HAL-30: alamat tidak dikenal → Halaman tidak ditemukan | HAL-30 | Lulus, [video](e2e/23-keluar-dan-halaman-pesan-hal-30-alamat-tidak-dikenal-halaman-tidak-dit-desktop.webm) | Lulus, [video](e2e/23-keluar-dan-halaman-pesan-hal-30-alamat-tidak-dikenal-halaman-tidak-dit-hp.webm) |
| 24 | PR 2 | keluar dan halaman pesan | HAL-29: Admin membuka Tugas saya (khusus Teknisi) → Akses ditolak | HAL-29 | Lulus, [video](e2e/24-keluar-dan-halaman-pesan-hal-29-admin-membuka-tugas-saya-khusus-teknis-desktop.webm) | Lulus, [video](e2e/24-keluar-dan-halaman-pesan-hal-29-admin-membuka-tugas-saya-khusus-teknis-hp.webm) |
| 25 | PR 7 | US-CAB-01 menyambungkan port (Admin) | AC1: Sambungkan dari detail device; Ujung A terisi, port tak cocok disembunyikan; panel dampak terbarui | US-CAB-01 AC1 | Lulus, [video](e2e/25-us-cab-01-menyambungkan-port-admin-ac1-sambungkan-dari-detail-device-u-desktop.webm) | Lulus, [video](e2e/25-us-cab-01-menyambungkan-port-admin-ac1-sambungkan-dari-detail-device-u-hp.webm) |
| 26 | PR 7 | US-CAB-01 menyambungkan port (Admin) | AC6, AC8, T8: tipe terkunci Power untuk port daya; label ganda ditolak; disimpan dengan outlet di Ujung A | US-CAB-01 AC6, AC8 | Lulus, [video](e2e/26-us-cab-01-menyambungkan-port-admin-ac6-ac8-t8-tipe-terkunci-power-untu-desktop.webm) | Lulus, [video](e2e/26-us-cab-01-menyambungkan-port-admin-ac6-ac8-t8-tipe-terkunci-power-untu-hp.webm) |
| 27 | PR 7 | US-CAB-02 mengubah dan melepas cable (Admin) | AC1: ubah warna dan panjang dari daftar; AC2: Lepas cable lewat MOD-06 → port kosong lagi | US-CAB-02 AC1, AC2; MOD-06 | Lulus, [video](e2e/27-us-cab-02-mengubah-dan-melepas-cable-admin-ac1-ubah-warna-dan-panjang-desktop.webm) | Lulus, [video](e2e/27-us-cab-02-mengubah-dan-melepas-cable-admin-ac1-ubah-warna-dan-panjang-hp.webm) |
| 28 | PR 9 | KOM-36 panel dampak data demo (dibaca saja) | US-IMP-03, US-IMP-04: ups-01 (jalur A) → 4 PDU-A ikut mati, device di belakangnya menyala lewat PDU-B kecuali srv-backup-01 | US-IMP-03; US-IMP-04; KOM-36 | Lulus, [video](e2e/28-kom-36-panel-dampak-data-demo-dibaca-saja-us-imp-03-us-imp-04-ups-01-j-desktop.webm) | Lulus, [video](e2e/28-kom-36-panel-dampak-data-demo-dibaca-saja-us-imp-03-us-imp-04-ups-01-j-hp.webm) |
| 29 | PR 7 | US-AUTH-03 Viewer | daftar cable dan panel dampak terbaca tanpa tombol Admin; form → Akses ditolak | US-AUTH-03 | Lulus, [video](e2e/29-us-auth-03-viewer-daftar-cable-dan-panel-dampak-terbaca-tanpa-tombol-a-desktop.webm) | Lulus, [video](e2e/29-us-auth-03-viewer-daftar-cable-dan-panel-dampak-terbaca-tanpa-tombol-a-hp.webm) |
| 30 | PR 5 | US-CAT-01 manufacturer dan device function (Admin) | AC1: device function wajib memilih kategori; tambah, ubah nama, dan hapus | US-CAT-01 AC1 | Lulus, [video](e2e/30-us-cat-01-manufacturer-dan-device-function-admin-ac1-device-function-w-desktop.webm) | Lulus, [video](e2e/30-us-cat-01-manufacturer-dan-device-function-admin-ac1-device-function-w-hp.webm) |
| 31 | PR 5 | US-CAT-01 manufacturer dan device function (Admin) | AC2: manufacturer yang masih dipakai model tidak dapat dihapus; setelah kosong dapat dihapus | US-CAT-01 AC2 | Lulus, [video](e2e/31-us-cat-01-manufacturer-dan-device-function-admin-ac2-manufacturer-yang-desktop.webm) | Lulus, [video](e2e/31-us-cat-01-manufacturer-dan-device-function-admin-ac2-manufacturer-yang-hp.webm) |
| 32 | PR 5 | Model dan port template (Admin) | US-CAT-02 AC1, AC2, AC3 dan US-CAT-03 AC1: tambah model dengan pola rentang; nama port ganda ditolak | US-CAT-02 AC1, AC2, AC3; US-CAT-03 AC1 | Lulus, [video](e2e/32-model-dan-port-template-admin-us-cat-02-ac1-ac2-ac3-dan-us-cat-03-ac1-desktop.webm) | Lulus, [video](e2e/32-model-dan-port-template-admin-us-cat-02-ac1-ac2-ac3-dan-us-cat-03-ac1-hp.webm) |
| 33 | PR 5 | Model dan port template (Admin) | US-CAT-03 AC2: duplikat model berisi salinan spesifikasi dan port template | US-CAT-03 AC2 | Lulus, [video](e2e/33-model-dan-port-template-admin-us-cat-03-ac2-duplikat-model-berisi-sali-desktop.webm) | Lulus, [video](e2e/33-model-dan-port-template-admin-us-cat-03-ac2-duplikat-model-berisi-sali-hp.webm) |
| 34 | PR 5 | Model dan port template (Admin) | US-CAT-02 AC4, AC5, AC6: model yang dipakai device; spesifikasi terkunci dan hapus ditolak | US-CAT-02 AC4, AC5, AC6 | Lulus, [video](e2e/34-model-dan-port-template-admin-us-cat-02-ac4-ac5-ac6-model-yang-dipakai-desktop.webm) | Lulus, [video](e2e/34-model-dan-port-template-admin-us-cat-02-ac4-ac5-ac6-model-yang-dipakai-hp.webm) |
| 35 | PR 5 | Model dan port template (Admin) | US-CAT-02 AC5: model yang tidak dipakai dihapus langsung dari menu baris daftar | US-CAT-02 AC5 | Lulus, [video](e2e/35-model-dan-port-template-admin-us-cat-02-ac5-model-yang-tidak-dipakai-d-desktop.webm) | Lulus, [video](e2e/35-model-dan-port-template-admin-us-cat-02-ac5-model-yang-tidak-dipakai-d-hp.webm) |
| 36 | PR 5 | Model dan port template (Admin) | US-CAT-02, design.md §6.2: meninggalkan form model yang sudah diubah meminta konfirmasi | US-CAT-02 | Lulus, [video](e2e/36-model-dan-port-template-admin-us-cat-02-design-md-6-2-meninggalkan-for-desktop.webm) | Lulus, [video](e2e/36-model-dan-port-template-admin-us-cat-02-design-md-6-2-meninggalkan-for-hp.webm) |
| 37 | PR 5 | US-AUTH-03 AC2 katalog untuk Teknisi dan Viewer | AC2: rina melihat katalog tanpa tombol tambah, ubah, atau hapus | US-AUTH-03 AC2 | Lulus, [video](e2e/37-us-auth-03-ac2-katalog-untuk-teknisi-dan-viewer-ac2-rina-melihat-katal-desktop.webm) | Lulus, [video](e2e/37-us-auth-03-ac2-katalog-untuk-teknisi-dan-viewer-ac2-rina-melihat-katal-hp.webm) |
| 38 | PR 5 | US-AUTH-03 AC2 katalog untuk Teknisi dan Viewer | AC2: sari melihat katalog tanpa tombol tambah, ubah, atau hapus | US-AUTH-03 AC2 | Lulus, [video](e2e/38-us-auth-03-ac2-katalog-untuk-teknisi-dan-viewer-ac2-sari-melihat-katal-desktop.webm) | Lulus, [video](e2e/38-us-auth-03-ac2-katalog-untuk-teknisi-dan-viewer-ac2-sari-melihat-katal-hp.webm) |
| 39 | PR 6 | US-DEV-01, US-DEV-02 tambah device dengan pratinjau posisi (Admin) | AC1-AC2, AC7: dari slot kosong elevation, pratinjau merah saat bertabrakan, simpan, port tersalin | US-DEV-01 AC1, AC2, AC7; US-DEV-02 AC1, AC2, AC7 | Lulus, [video](e2e/39-us-dev-01-us-dev-02-tambah-device-dengan-pratinjau-posisi-admin-ac1-ac-desktop.webm) | Lulus, [video](e2e/39-us-dev-01-us-dev-02-tambah-device-dengan-pratinjau-posisi-admin-ac1-ac-hp.webm) |
| 40 | PR 6 | US-DEV-01, US-DEV-02 tambah device dengan pratinjau posisi (Admin) | AC6, AC8, US-RAK-03 AC2: kapasitas daya hanya peringatan; device 0U dan device tanpa rack | US-DEV-01 AC6, AC8; US-DEV-02 AC6, AC8; US-RAK-03 AC2 | Lulus, [video](e2e/40-us-dev-01-us-dev-02-tambah-device-dengan-pratinjau-posisi-admin-ac6-ac-desktop.webm) | Lulus, [video](e2e/40-us-dev-01-us-dev-02-tambah-device-dengan-pratinjau-posisi-admin-ac6-ac-hp.webm) |
| 41 | PR 6 | US-DEV-01 AC4, US-DEV-02 AC9, US-DEV-03 ubah device dan status (Admin) | AC9: pindah ke posisi yang beririsan dengan posisi lamanya; lalu pindah ke Stok lewat MOD-06 | US-DEV-01 AC4; US-DEV-02 AC9; US-DEV-03 AC9; MOD-06 | Lulus, [video](e2e/41-us-dev-01-ac4-us-dev-02-ac9-us-dev-03-ubah-device-dan-status-admin-ac9-desktop.webm) | Lulus, [video](e2e/41-us-dev-01-ac4-us-dev-02-ac9-us-dev-03-ubah-device-dan-status-admin-ac9-hp.webm) |
| 42 | PR 6 | US-DEV-01 AC4, US-DEV-02 AC9, US-DEV-03 ubah device dan status (Admin) | US-DEV-03 AC3: Pensiunkan dari detail device; MOD-06 menyebut penempatan yang dikosongkan | US-DEV-01 AC4; US-DEV-02 AC9; US-DEV-03 AC3; MOD-06 | Lulus, [video](e2e/42-us-dev-01-ac4-us-dev-02-ac9-us-dev-03-ubah-device-dan-status-admin-us-desktop.webm) | Lulus (ulang), [video](e2e/42-us-dev-01-ac4-us-dev-02-ac9-us-dev-03-ubah-device-dan-status-admin-us-hp.webm) |
| 43 | PR 6 | US-DEV-05 hapus device (Admin) | AC1: tanpa riwayat WO dihapus beserta port-nya; AC2: dengan riwayat WO → varian informasi | US-DEV-05 AC1, AC2 | Lulus, [video](e2e/43-us-dev-05-hapus-device-admin-ac1-tanpa-riwayat-wo-dihapus-beserta-port-desktop.webm) | Lulus (ulang), [video](e2e/43-us-dev-05-hapus-device-admin-ac1-tanpa-riwayat-wo-dihapus-beserta-port-hp.webm) |
| 44 | PR 9 | HAL-08 menu baris (Admin, tinjauan preview PR 9) | Pensiunkan dan Hapus dari menu titik tiga di daftar; dialog sama dengan detail, tetap di daftar | HAL-08 | Lulus, [video](e2e/44-hal-08-menu-baris-admin-tinjauan-preview-pr-9-pensiunkan-dan-hapus-dar-desktop.webm) | Lulus, [video](e2e/44-hal-08-menu-baris-admin-tinjauan-preview-pr-9-pensiunkan-dan-hapus-dar-hp.webm) |
| 45 | PR 6 | HAL-08 daftar device dan hak akses | US-DEV-04 AC2: cari dan filter lewat URL; penanda garansi; Viewer tanpa tombol Admin | US-DEV-04 AC2; HAL-08 | Lulus, [video](e2e/45-hal-08-daftar-device-dan-hak-akses-us-dev-04-ac2-cari-dan-filter-lewat-desktop.webm) | Lulus, [video](e2e/45-hal-08-daftar-device-dan-hak-akses-us-dev-04-ac2-cari-dan-filter-lewat-hp.webm) |
| 46 | PR 6 | HAL-08 daftar device dan hak akses | HAL-09: form yang diubah lalu Batal memunculkan Buang perubahan? | HAL-08; HAL-09 | Lulus, [video](e2e/46-hal-08-daftar-device-dan-hak-akses-hal-09-form-yang-diubah-lalu-batal-desktop.webm) | Lulus, [video](e2e/46-hal-08-daftar-device-dan-hak-akses-hal-09-form-yang-diubah-lalu-batal-hp.webm) |
| 47 | PR 4 | US-LOC-01 dan US-RAK-01 kelola lokasi (Admin) | AC1: tambah site, room, dan rack lewat modal; AC5: nama yang diubah tampil; AC2, AC3: hapus | US-LOC-01 AC1, AC5, AC2, AC3; US-RAK-01 AC1, AC5, AC2, AC3 | Lulus, [video](e2e/47-us-loc-01-dan-us-rak-01-kelola-lokasi-admin-ac1-tambah-site-room-dan-r-desktop.webm) | Lulus (ulang), [video](e2e/47-us-loc-01-dan-us-rak-01-kelola-lokasi-admin-ac1-tambah-site-room-dan-r-hp.webm) |
| 48 | PR 4 | US-LOC-01 dan US-RAK-01 kelola lokasi (Admin) | AC4: nama site yang sudah dipakai ditolak; kolom kosong ditolak | US-LOC-01 AC4; US-RAK-01 AC4 | Lulus, [video](e2e/48-us-loc-01-dan-us-rak-01-kelola-lokasi-admin-ac4-nama-site-yang-sudah-d-desktop.webm) | Lulus, [video](e2e/48-us-loc-01-dan-us-rak-01-kelola-lokasi-admin-ac4-nama-site-yang-sudah-d-hp.webm) |
| 49 | PR 4 | US-LOC-01 dan US-RAK-01 kelola lokasi (Admin) | form yang sudah diubah meminta konfirmasi Buang perubahan? sebelum ditutup | US-LOC-01; US-RAK-01 | Lulus, [video](e2e/49-us-loc-01-dan-us-rak-01-kelola-lokasi-admin-form-yang-sudah-diubah-mem-desktop.webm) | Lulus, [video](e2e/49-us-loc-01-dan-us-rak-01-kelola-lokasi-admin-form-yang-sudah-diubah-mem-hp.webm) |
| 50 | PR 4 | US-AUTH-03 AC2 Lokasi untuk Teknisi dan Viewer | rina@kampus.ac.id: pohon lokasi tampil tanpa tombol tambah dan menu titik tiga | US-AUTH-03 AC2 | Lulus, [video](e2e/50-us-auth-03-ac2-lokasi-untuk-teknisi-dan-viewer-rina-pohon-lokasi-tampi-desktop.webm) | Lulus, [video](e2e/50-us-auth-03-ac2-lokasi-untuk-teknisi-dan-viewer-rina-pohon-lokasi-tampi-hp.webm) |
| 51 | PR 4 | US-AUTH-03 AC2 Lokasi untuk Teknisi dan Viewer | sari@kampus.ac.id: pohon lokasi tampil tanpa tombol tambah dan menu titik tiga | US-AUTH-03 AC2 | Lulus, [video](e2e/51-us-auth-03-ac2-lokasi-untuk-teknisi-dan-viewer-sari-pohon-lokasi-tampi-desktop.webm) | Lulus, [video](e2e/51-us-auth-03-ac2-lokasi-untuk-teknisi-dan-viewer-sari-pohon-lokasi-tampi-hp.webm) |
| 52 | PR 9 | US-MP-01 maintenance plan (Admin) | AC1, AC5, US-IMP-02 AC3: dari tab Maintenance device, panel dampak tampil, teknisi tersaring, checklist disusun, lalu tersimpan | US-MP-01 AC1, AC5; US-IMP-02 AC3 | Lulus, [video](e2e/52-us-mp-01-maintenance-plan-admin-ac1-ac5-us-imp-02-ac3-dari-tab-mainten-desktop.webm) | Lulus (ulang), [video](e2e/52-us-mp-01-maintenance-plan-admin-ac1-ac5-us-imp-02-ac3-dari-tab-mainten-hp.webm) |
| 53 | PR 9 | US-MP-01 maintenance plan (Admin) | Validasi HAL-17: device Stok tidak ditawarkan, checklist kosong dan tenggat kemarin ditolak | US-MP-01; HAL-17 | Lulus, [video](e2e/53-us-mp-01-maintenance-plan-admin-validasi-hal-17-device-stok-tidak-dita-desktop.webm) | Lulus, [video](e2e/53-us-mp-01-maintenance-plan-admin-validasi-hal-17-device-stok-tidak-dita-hp.webm) |
| 54 | PR 9 | US-MP-01 maintenance plan (Admin) | Ubah (P2): Simpan nonaktif sampai berubah, device tetap; tenggat terkunci selama ada WO terbuka | US-MP-01 | Lulus, [video](e2e/54-us-mp-01-maintenance-plan-admin-ubah-p2-simpan-nonaktif-sampai-berubah-desktop.webm) | Lulus, [video](e2e/54-us-mp-01-maintenance-plan-admin-ubah-p2-simpan-nonaktif-sampai-berubah-hp.webm) |
| 55 | PR 9 | US-MP-01 maintenance plan (Admin) | AC3, AC4: Nonaktifkan, Aktifkan, Hapus (MOD-06); plan dengan WO → varian informasi | US-MP-01 AC3, AC4; MOD-06 | Lulus, [video](e2e/55-us-mp-01-maintenance-plan-admin-ac3-ac4-nonaktifkan-aktifkan-hapus-mod-desktop.webm) | Lulus, [video](e2e/55-us-mp-01-maintenance-plan-admin-ac3-ac4-nonaktifkan-aktifkan-hapus-mod-hp.webm) |
| 56 | PR 9 | HAL-16 menu baris (Admin, tinjauan preview PR 9) | AC3, AC4: Nonaktifkan dan Hapus dari menu titik tiga di daftar, tetap di daftar | HAL-16 | Lulus, [video](e2e/56-hal-16-menu-baris-admin-tinjauan-preview-pr-9-ac3-ac4-nonaktifkan-dan-desktop.webm) | Lulus, [video](e2e/56-hal-16-menu-baris-admin-tinjauan-preview-pr-9-ac3-ac4-nonaktifkan-dan-hp.webm) |
| 57 | PR 9 | US-AUTH-03: Viewer dan Teknisi hanya melihat | sari@kampus.ac.id: daftar dan detail tanpa tombol Admin; form → Akses ditolak | US-AUTH-03 | Lulus, [video](e2e/57-us-auth-03-viewer-dan-teknisi-hanya-melihat-sari-daftar-dan-detail-tan-desktop.webm) | Lulus, [video](e2e/57-us-auth-03-viewer-dan-teknisi-hanya-melihat-sari-daftar-dan-detail-tan-hp.webm) |
| 58 | PR 9 | US-AUTH-03: Viewer dan Teknisi hanya melihat | rina@kampus.ac.id: daftar dan detail tanpa tombol Admin; form → Akses ditolak | US-AUTH-03 | Lulus, [video](e2e/58-us-auth-03-viewer-dan-teknisi-hanya-melihat-rina-daftar-dan-detail-tan-desktop.webm) | Lulus, [video](e2e/58-us-auth-03-viewer-dan-teknisi-hanya-melihat-rina-daftar-dan-detail-tan-hp.webm) |
| 59 | PR 11 | US-WO-01, US-NOTIF-02 jadwal otomatis (Admin) | P2: Jalankan jadwal otomatis di HAL-13 membuat WO preventif; notifikasi WO belum punya teknisi membuka MOD-08 lalu teknisi ditugaskan | US-WO-01; US-NOTIF-02; HAL-13; MOD-08 | Lulus, [video](e2e/59-us-wo-01-us-notif-02-jadwal-otomatis-admin-p2-jalankan-jadwal-otomatis-desktop.webm) | Lulus, [video](e2e/59-us-wo-01-us-notif-02-jadwal-otomatis-admin-p2-jalankan-jadwal-otomatis-hp.webm) |
| 60 | PR 11 | US-NOTIF-01, US-NOTIF-03 notifikasi Teknisi | AC1-AC2: lonceng berangka, klik membuka WO dan menandai dibaca, Tandai semua sudah dibaca | US-NOTIF-01 AC1, AC2; US-NOTIF-03 AC1, AC2 | Lulus, [video](e2e/60-us-notif-01-us-notif-03-notifikasi-teknisi-ac1-ac2-lonceng-berangka-kl-desktop.webm) | Lulus, [video](e2e/60-us-notif-01-us-notif-03-notifikasi-teknisi-ac1-ac2-lonceng-berangka-kl-hp.webm) |
| 61 | PR 11 | PRD §5 Viewer | Viewer tidak punya lonceng atau tombol Notifikasi, dan HAL-05 ditolak | HAL-05 | Lulus, [video](e2e/61-prd-5-viewer-viewer-tidak-punya-lonceng-atau-tombol-notifikasi-dan-hal-desktop.webm) | Lulus, [video](e2e/61-prd-5-viewer-viewer-tidak-punya-lonceng-atau-tombol-notifikasi-dan-hal-hp.webm) |
| 62 | PR 12 | US-QR-02 pindai QR | AC2: belum login → login → kembali ke device yang dipindai | US-QR-02 AC2 | Lulus, [video](e2e/62-us-qr-02-pindai-qr-ac2-belum-login-login-kembali-ke-device-yang-dipind-desktop.webm) | Lulus, [video](e2e/62-us-qr-02-pindai-qr-ac2-belum-login-login-kembali-ke-device-yang-dipind-hp.webm) |
| 63 | PR 12 | US-QR-02 pindai QR | AC1: sudah login → pindai → detail device (huruf kecil dari pemindai diterima) | US-QR-02 AC1 | Lulus, [video](e2e/63-us-qr-02-pindai-qr-ac1-sudah-login-pindai-detail-device-huruf-kecil-da-desktop.webm) | Lulus, [video](e2e/63-us-qr-02-pindai-qr-ac1-sudah-login-pindai-detail-device-huruf-kecil-da-hp.webm) |
| 64 | PR 12 | US-QR-02 pindai QR | HAL-30: asset tag tidak terdaftar | US-QR-02; HAL-30 | Lulus, [video](e2e/64-us-qr-02-pindai-qr-hal-30-asset-tag-tidak-terdaftar-desktop.webm) | Lulus, [video](e2e/64-us-qr-02-pindai-qr-hal-30-asset-tag-tidak-terdaftar-hp.webm) |
| 65 | PR 12 | US-QR-02 pindai QR | ?next= ke situs lain diabaikan: setelah login tetap di aplikasi | US-QR-02 | Lulus, [video](e2e/65-us-qr-02-pindai-qr-next-ke-situs-lain-diabaikan-setelah-login-tetap-di-desktop.webm) | Lulus, [video](e2e/65-us-qr-02-pindai-qr-next-ke-situs-lain-diabaikan-setelah-login-tetap-di-hp.webm) |
| 66 | PR 12 | US-QR-01 label QR di detail device | Admin melihat label dan mengunduh label-DCM-0001.svg; Viewer tanpa tombol | US-QR-01 | Lulus, [video](e2e/66-us-qr-01-label-qr-di-detail-device-admin-melihat-label-dan-mengunduh-l-desktop.webm) | Lulus, [video](e2e/66-us-qr-01-label-qr-di-detail-device-admin-melihat-label-dan-mengunduh-l-hp.webm) |
| 67 | PR 6 | US-RAK-02 elevation rack data demo | AC1, AC3: RK-A01 tampil 42 nomor U dari U42 ke U1, ringkasan 5,5U terpakai; US-RAK-03 AC1: 4.300 / 5.000 W (86%) | US-RAK-02 AC1, AC3; US-RAK-03 AC1 | Lulus, [video](e2e/67-us-rak-02-elevation-rack-data-demo-ac1-ac3-rk-a01-tampil-42-nomor-u-da-desktop.webm) | Lulus, [video](e2e/67-us-rak-02-elevation-rack-data-demo-ac1-ac3-rk-a01-tampil-42-nomor-u-da-hp.webm) |
| 68 | PR 4 | US-RAK-02 elevation rack data demo | US-AUTH-03 AC2: Viewer tidak mendapat tombol Ubah, Hapus, maupun slot Pasang di sini | US-RAK-02 AC2; US-AUTH-03 AC2 | Lulus, [video](e2e/68-us-rak-02-elevation-rack-data-demo-us-auth-03-ac2-viewer-tidak-mendapa-desktop.webm) | Lulus, [video](e2e/68-us-rak-02-elevation-rack-data-demo-us-auth-03-ac2-viewer-tidak-mendapa-hp.webm) |
| 69 | PR 4 | US-RAK-02 elevation rack data demo | HAL-30: id rack yang tidak ada → Halaman tidak ditemukan | US-RAK-02; HAL-30 | Lulus, [video](e2e/69-us-rak-02-elevation-rack-data-demo-hal-30-id-rack-yang-tidak-ada-halam-desktop.webm) | Lulus, [video](e2e/69-us-rak-02-elevation-rack-data-demo-hal-30-id-rack-yang-tidak-ada-halam-hp.webm) |
| 70 | PR 4 | US-RAK-02 elevation dengan device uji | AC2: full-depth tampil di dua sisi (sisi lain berarsir), half-depth hanya di sisinya; AC4: device 0U di bawah | US-RAK-02 AC2, AC4 | Lulus, [video](e2e/70-us-rak-02-elevation-dengan-device-uji-ac2-full-depth-tampil-di-dua-sis-desktop.webm) | Lulus, [video](e2e/70-us-rak-02-elevation-dengan-device-uji-ac2-full-depth-tampil-di-dua-sis-hp.webm) |
| 71 | PR 4 | US-RAK-02 elevation dengan device uji | AC3: U terpakai per sisi; AC6: estimasi daya dan jumlah device tanpa data daya; US-RAK-03 AC3: tanpa kapasitas | US-RAK-02 AC3, AC6; US-RAK-03 AC3 | Lulus, [video](e2e/71-us-rak-02-elevation-dengan-device-uji-ac3-u-terpakai-per-sisi-ac6-esti-desktop.webm) | Lulus, [video](e2e/71-us-rak-02-elevation-dengan-device-uji-ac3-u-terpakai-per-sisi-ac6-esti-hp.webm) |
| 72 | PR 4 | US-RAK-02 elevation dengan device uji | AC5: keterangan saat disorot, klik membuka detail device | US-RAK-02 AC5 | Lulus, [video](e2e/72-us-rak-02-elevation-dengan-device-uji-ac5-keterangan-saat-disorot-klik-desktop.webm) | Dilewati |
| 73 | PR 4 | US-RAK-02 elevation dengan device uji | AC5 HP: ketukan pertama menampilkan keterangan, ketukan kedua membuka detail; elevation digeser di kotaknya | US-RAK-02 AC5 | Dilewati | Lulus, [video](e2e/73-us-rak-02-elevation-dengan-device-uji-ac5-hp-ketukan-pertama-menampilk-hp.webm) |
| 74 | PR 4 | US-RAK-02 elevation dengan device uji | Admin: slot kosong membuka form device dengan rack, sisi, dan posisi terisi | US-RAK-02 | Lulus, [video](e2e/74-us-rak-02-elevation-dengan-device-uji-admin-slot-kosong-membuka-form-d-desktop.webm) | Lulus, [video](e2e/74-us-rak-02-elevation-dengan-device-uji-admin-slot-kosong-membuka-form-d-hp.webm) |
| 75 | PR 4 | US-RAK-02 elevation dengan device uji | US-RAK-01 AC3: hapus rack berisi device ditolak dengan jumlah device | US-RAK-02 AC3; US-RAK-01 AC3 | Lulus, [video](e2e/75-us-rak-02-elevation-dengan-device-uji-us-rak-01-ac3-hapus-rack-berisi-desktop.webm) | Lulus, [video](e2e/75-us-rak-02-elevation-dengan-device-uji-us-rak-01-ac3-hapus-rack-berisi-hp.webm) |
| 76 | PR 4 | US-RAK-02 elevation dengan device uji | US-RAK-01 AC4: tinggi di bawah U tertinggi terpakai ditolak di kolom tinggi | US-RAK-02 AC4; US-RAK-01 AC4 | Lulus, [video](e2e/76-us-rak-02-elevation-dengan-device-uji-us-rak-01-ac4-tinggi-di-bawah-u-desktop.webm) | Lulus, [video](e2e/76-us-rak-02-elevation-dengan-device-uji-us-rak-01-ac4-tinggi-di-bawah-u-hp.webm) |
| 77 | PR 8 | US-SRCH-01 pencarian device | AC1 desktop: Ctrl K, ketik sebagian nama → hasil beserta lokasi; Enter membuka HAL-04; pilih hasil membuka device | US-SRCH-01 AC1; HAL-04 | Lulus, [video](e2e/77-us-srch-01-pencarian-device-ac1-desktop-ctrl-k-ketik-sebagian-nama-has-desktop.webm) | Dilewati |
| 78 | PR 8 | US-SRCH-01 pencarian device | AC1 HP dan desktop: halaman Pencarian mencari asset tag dan menampilkan lokasinya | US-SRCH-01 AC1 | Lulus, [video](e2e/78-us-srch-01-pencarian-device-ac1-hp-dan-desktop-halaman-pencarian-menca-desktop.webm) | Lulus, [video](e2e/78-us-srch-01-pencarian-device-ac1-hp-dan-desktop-halaman-pencarian-menca-hp.webm) |
| 79 | PR 2 | smoke halaman | halaman login tampil tanpa error dan tanpa scroll horizontal | — | Lulus, [video](e2e/79-smoke-halaman-halaman-login-tampil-tanpa-error-dan-tanpa-scroll-horizo-desktop.webm) | Lulus, [video](e2e/79-smoke-halaman-halaman-login-tampil-tanpa-error-dan-tanpa-scroll-horizo-hp.webm) |
| 80 | PR 1 | smoke halaman | tombol utama memakai token air dan lebih gelap saat disorot | — | Lulus, [video](e2e/80-smoke-halaman-tombol-utama-memakai-token-air-dan-lebih-gelap-saat-diso-desktop.webm) | Lulus, [video](e2e/80-smoke-halaman-tombol-utama-memakai-token-air-dan-lebih-gelap-saat-diso-hp.webm) |
| 81 | PR 1 | smoke halaman | setiap token warna tersedia sebagai variabel CSS di browser | — | Lulus, [video](e2e/81-smoke-halaman-setiap-token-warna-tersedia-sebagai-variabel-css-di-brow-desktop.webm) | Lulus, [video](e2e/81-smoke-halaman-setiap-token-warna-tersedia-sebagai-variabel-css-di-brow-hp.webm) |
| 82 | PR 1 | smoke route | halaman /dev/components tidak tersedia di build produksi | — | Lulus | Lulus |
| 83 | PR 1 | smoke route | route cron menolak tanpa CRON_SECRET | — | Lulus | Lulus |
| 84 | PR 8 | US-AUTH-02 kelola user (Admin) | AC1, AC2: tambah Teknisi (keahlian muncul setelah memilih Teknisi), email ganda ditolak, user baru bisa login | US-AUTH-02 AC1, AC2 | Lulus, [video](e2e/84-us-auth-02-kelola-user-admin-ac1-ac2-tambah-teknisi-keahlian-muncul-se-desktop.webm) | Lulus, [video](e2e/84-us-auth-02-kelola-user-admin-ac1-ac2-tambah-teknisi-keahlian-muncul-se-hp.webm) |
| 85 | PR 8 | US-AUTH-02 kelola user (Admin) | AC3, AC5: Nonaktifkan (login ditolak), Aktifkan, lalu Atur ulang password (MOD-12) | US-AUTH-02 AC3, AC5; MOD-12 | Lulus, [video](e2e/85-us-auth-02-kelola-user-admin-ac3-ac5-nonaktifkan-login-ditolak-aktifka-desktop.webm) | Lulus, [video](e2e/85-us-auth-02-kelola-user-admin-ac3-ac5-nonaktifkan-login-ditolak-aktifka-hp.webm) |
| 86 | PR 8 | US-AUTH-02 kelola user (Admin) | AC6: akun sendiri tanpa Nonaktifkan, peran terkunci, tanpa Atur ulang password | US-AUTH-02 AC6 | Lulus, [video](e2e/86-us-auth-02-kelola-user-admin-ac6-akun-sendiri-tanpa-nonaktifkan-peran-desktop.webm) | Lulus, [video](e2e/86-us-auth-02-kelola-user-admin-ac6-akun-sendiri-tanpa-nonaktifkan-peran-hp.webm) |
| 87 | PR 8 | US-AUTH-02 akun sendiri (Admin uji) | ubah nama dan email akun sendiri: Simpan aktif setelah diubah, nama di header langsung berganti, sesi tetap | US-AUTH-02 | Lulus, [video](e2e/87-us-auth-02-akun-sendiri-admin-uji-ubah-nama-dan-email-akun-sendiri-sim-desktop.webm) | Lulus, [video](e2e/87-us-auth-02-akun-sendiri-admin-uji-ubah-nama-dan-email-akun-sendiri-sim-hp.webm) |
| 88 | PR 8 | US-AUTH-02 AC4, US-AUTH-03 AC2 hak akses | Teknisi: halaman User dan Audit log → Akses ditolak; menu Administrasi tidak ada | US-AUTH-02 AC4; US-AUTH-03 AC2 | Lulus, [video](e2e/88-us-auth-02-ac4-us-auth-03-ac2-hak-akses-teknisi-halaman-user-dan-audit-desktop.webm) | Lulus, [video](e2e/88-us-auth-02-ac4-us-auth-03-ac2-hak-akses-teknisi-halaman-user-dan-audit-hp.webm) |
| 89 | PR 8 | US-AUTH-02 AC4, US-AUTH-03 AC2 hak akses | Viewer: halaman User dan Audit log → Akses ditolak; menu Administrasi tidak ada | US-AUTH-02 AC4; US-AUTH-03 AC2 | Lulus, [video](e2e/89-us-auth-02-ac4-us-auth-03-ac2-hak-akses-viewer-halaman-user-dan-audit-desktop.webm) | Lulus, [video](e2e/89-us-auth-02-ac4-us-auth-03-ac2-hak-akses-viewer-halaman-user-dan-audit-hp.webm) |
| 90 | PR 10 | US-WO-02, US-WO-03 WO korektif (Admin) | AC1, US-IMP-02 AC1: dari tab Maintenance device, panel dampak tampil, teknisi tersaring, checklist disusun, lalu tersimpan dengan nomor baru | US-WO-02 AC1; US-WO-03 AC1; US-IMP-02 AC1 | Lulus, [video](e2e/90-us-wo-02-us-wo-03-wo-korektif-admin-ac1-us-imp-02-ac1-dari-tab-mainten-desktop.webm) | Lulus, [video](e2e/90-us-wo-02-us-wo-03-wo-korektif-admin-ac1-us-imp-02-ac1-dari-tab-mainten-hp.webm) |
| 91 | PR 10 | US-WO-02, US-WO-03 WO korektif (Admin) | Validasi HAL-14: kolom wajib, tenggat kemarin ditolak, device Stok tidak ditawarkan | US-WO-02; US-WO-03; HAL-14 | Lulus, [video](e2e/91-us-wo-02-us-wo-03-wo-korektif-admin-validasi-hal-14-kolom-wajib-tengga-desktop.webm) | Lulus, [video](e2e/91-us-wo-02-us-wo-03-wo-korektif-admin-validasi-hal-14-kolom-wajib-tengga-hp.webm) |
| 92 | PR 10 | US-WO-04 pengerjaan (Teknisi) | AC2-AC4: Tugas saya → Mulai → device Maintenance → centang → Selesaikan menunggu catatan → Selesai → device Aktif | US-WO-04 AC2, AC4 | Lulus, [video](e2e/92-us-wo-04-pengerjaan-teknisi-ac2-ac4-tugas-saya-mulai-device-maintenanc-desktop.webm) | Lulus, [video](e2e/92-us-wo-04-pengerjaan-teknisi-ac2-ac4-tugas-saya-mulai-device-maintenanc-hp.webm) |
| 93 | PR 10 | US-WO-03, US-WO-04 tugaskan dan batalkan (Admin) | MOD-08: WO tanpa teknisi → Tugaskan teknisi → Mulai aktif; MOD-07: Batalkan dengan alasan wajib | US-WO-03; US-WO-04; MOD-08; MOD-07 | Lulus, [video](e2e/93-us-wo-03-us-wo-04-tugaskan-dan-batalkan-admin-mod-08-wo-tanpa-teknisi-desktop.webm) | Lulus, [video](e2e/93-us-wo-03-us-wo-04-tugaskan-dan-batalkan-admin-mod-08-wo-tanpa-teknisi-hp.webm) |
| 94 | PR 10 | hak akses (US-WO-04 AC6, PRD §5) | Teknisi lain dan Viewer membaca WO tanpa tombol aksi; form WO korektif ditolak | US-WO-04 AC6 | Lulus, [video](e2e/94-hak-akses-us-wo-04-ac6-prd-5-teknisi-lain-dan-viewer-membaca-wo-tanpa-desktop.webm) | Lulus, [video](e2e/94-hak-akses-us-wo-04-ac6-prd-5-teknisi-lain-dan-viewer-membaca-wo-tanpa-hp.webm) |
| 95 | PR 10 | data demo work order (dibaca saja) | US-WO-05 AC1, AC3: filter terlambat menampilkan WO srv-db-01 dengan lencana Terlambat; Tugas saya Rina berkelompok | US-WO-05 AC1, AC3 | Lulus, [video](e2e/95-data-demo-work-order-dibaca-saja-us-wo-05-ac1-ac3-filter-terlambat-men-desktop.webm) | Lulus, [video](e2e/95-data-demo-work-order-dibaca-saja-us-wo-05-ac1-ac3-filter-terlambat-men-hp.webm) |

## Integrasi (Vitest + database Neon)

### `tests/integration/audit-queries.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 8 | query audit log | US-AUD-01 AC1: terbaru dulu; pelaku nama user atau Sistem; jenis dan nama objek | Lulus | 3250 ms |
| PR 8 | query audit log | US-AUD-01 AC2: filter pelaku, termasuk Sistem | Lulus | 3706 ms |
| PR 8 | query audit log | US-AUD-01 AC2: filter jenis objek | Lulus | 2778 ms |
| PR 8 | query audit log | US-AUD-01 AC2: rentang tanggal WIB; 23.59 ikut hari itu, 00.00 milik hari berikutnya | Lulus | 4398 ms |
| PR 8 | query audit log | filter digabung dan halaman 25 baris | Lulus | 3518 ms |
| PR 8 | query audit log | KOM-45: id rack diganti nama; objek yang masih ada punya tautan | Lulus | 2802 ms |
| PR 8 | query audit log | objek dan rack yang sudah dihapus: tanpa tautan, nama tetap dari saat dicatat | Lulus | 1620 ms |
| PR 8 | query audit log | US-AUD-01 AC4: riwayat device hanya catatan device itu, terbaru dulu | Lulus | 2778 ms |

### `tests/integration/audit.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | writeAudit (US-AUD-01) | US-AUD-01 AC1: mencatat waktu, pelaku, aksi, objek, dan data sebelum-sesudah | Lulus | 951 ms |
| PR 3 | writeAudit (US-AUD-01) | US-AUD-01 AC1: pelaku kosong berarti Sistem (cron); aksi Buat tanpa data sebelum | Lulus | 1202 ms |
| PR 3 | writeAudit (US-AUD-01) | US-AUD-01 AC1: perubahan yang gagal tidak meninggalkan catatan audit | Lulus | 1167 ms |
| PR 8 | writeAudit (US-AUD-01) | Ubah tanpa perubahan (selain waktu sistem) tidak dicatat; urutan kunci tidak berpengaruh | Lulus | 697 ms |
| PR 8 | writeAudit (US-AUD-01) | beberapa catatan dalam satu transaksi berurutan sesuai urutan penulisan | Lulus | 1431 ms |
| PR 3 | writeAudit (US-AUD-01) | US-AUD-01 AC3: modul audit hanya menyediakan fungsi tulis, tanpa ubah atau hapus | Lulus | 0 ms |

### `tests/integration/auth.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 2 | login (US-AUTH-01) | AC1: andi@kampus.ac.id login berhasil dengan peran admin | Lulus | 1108 ms |
| PR 2 | login (US-AUTH-01) | AC1: rina@kampus.ac.id login berhasil dengan peran technician | Lulus | 1047 ms |
| PR 2 | login (US-AUTH-01) | AC1: joko@kampus.ac.id login berhasil dengan peran technician | Lulus | 1016 ms |
| PR 2 | login (US-AUTH-01) | AC1: sari@kampus.ac.id login berhasil dengan peran viewer | Lulus | 1034 ms |
| PR 2 | login (US-AUTH-01) | AC1: email tidak peka huruf besar dan spasi | Lulus | 1017 ms |
| PR 2 | login (US-AUTH-01) | AC2: password salah → pesan umum | Lulus | 548 ms |
| PR 2 | login (US-AUTH-01) | AC2: email tidak terdaftar dan isian tidak valid → pesan yang sama | Lulus | 320 ms |
| PR 2 | login (US-AUTH-01) | AC3: akun dinonaktifkan → ditolak dengan pesan yang sama dan sesinya berakhir | Lulus | 5985 ms |
| PR 2 | login (US-AUTH-01) | AC5: pendaftaran mandiri ditolak | Lulus | 246 ms |
| PR 2 | tabel user dan seed | Teknisi wajib punya keahlian (CHECK user_technician_skill) | Lulus | 243 ms |

### `tests/integration/authz.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 2 | authorize (US-AUTH-03) | tanpa sesi → unauthenticated | Lulus | 3 ms |
| PR 2 | authorize (US-AUTH-03) | aksi khusus Admin ditolak untuk technician, walau dikirim langsung ke server | Lulus | 476 ms |
| PR 2 | authorize (US-AUTH-03) | aksi khusus Admin ditolak untuk viewer, walau dikirim langsung ke server | Lulus | 463 ms |
| PR 2 | authorize (US-AUTH-03) | Admin diizinkan dan menerima data user | Lulus | 465 ms |
| PR 2 | authorize (US-AUTH-03) | aksi untuk beberapa peran: Teknisi diizinkan, Viewer tidak | Lulus | 925 ms |

### `tests/integration/cable-actions.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 7 | server action cable › US-AUTH-03 hak akses action cable | AC1: semua action cable ditolak untuk technician, walau dikirim langsung ke server | Lulus | 1454 ms |
| PR 7 | server action cable › US-AUTH-03 hak akses action cable | AC1: semua action cable ditolak untuk viewer, walau dikirim langsung ke server | Lulus | 1434 ms |
| PR 7 | server action cable › US-AUTH-03 hak akses action cable | AC1: tanpa sesi → ditolak (unauthenticated) | Lulus | 1 ms |
| PR 7 | server action cable › US-CAB-01 menyambungkan dua port | AC1: cable data tersimpan dengan atributnya; satu baris audit dengan kedua ujung terbaca | Lulus | 4246 ms |
| PR 7 | server action cable › US-CAB-01 menyambungkan dua port | T8: cable daya yang dipilih dari sisi inlet disimpan dengan port A = outlet | Lulus | 4241 ms |
| PR 7 | server action cable › US-CAB-01 menyambungkan dua port | US-IMP-02 AC4: cable baru langsung tampil di panel dampak | Lulus | 1398 ms |
| PR 7 | server action cable › US-CAB-01 menyambungkan dua port | AC2: port yang sudah tersambung ditolak, di kolom A maupun B cable lain, dengan label cable-nya | Lulus | 6021 ms |
| PR 7 | server action cable › US-CAB-01 menyambungkan dua port | AC3: port data ke port daya ditolak | Lulus | 3017 ms |
| PR 7 | server action cable › US-CAB-01 menyambungkan dua port | AC4: inlet ke inlet dan outlet ke outlet ditolak | Lulus | 6014 ms |
| PR 7 | server action cable › US-CAB-01 menyambungkan dua port | AC5: dua port di device yang sama ditolak | Lulus | 2777 ms |
| PR 7 | server action cable › US-CAB-01 menyambungkan dua port | AC6: label ganda ditolak di kolom label | Lulus | 3239 ms |
| PR 7 | server action cable › US-CAB-01 menyambungkan dua port | AC7: device Stok ditolak; device Maintenance (WO Dikerjakan) boleh | Lulus | 7169 ms |
| PR 7 | server action cable › US-CAB-01 menyambungkan dua port | AC8: tipe harus cocok dengan jenis port | Lulus | 6022 ms |
| PR 7 | server action cable › US-CAB-01 menyambungkan dua port | validasi isian: port sama di kedua ujung, warna di luar daftar, panjang negatif; port tidak ada | Lulus | 3707 ms |
| PR 7 | server action cable › US-CAB-01 menyambungkan dua port | TR5: dua Admin menyambung port yang sama bersamaan → satu tersimpan, satu ditolak | Lulus | 5325 ms |
| PR 7 | server action cable › US-CAB-02 mengubah dan melepas cable | AC1: atribut dan ujung cable dapat diubah; port sendiri tidak dianggap terpakai; audit sebelum dan sesudah | Lulus | 9743 ms |
| PR 7 | server action cable › US-CAB-02 mengubah dan melepas cable | AC1: aturan US-CAB-01 tetap berlaku saat mengubah (port dipakai cable lain, label ganda) | Lulus | 8095 ms |
| PR 7 | server action cable › US-CAB-02 mengubah dan melepas cable | cable yang sudah tidak ada → not_found | Lulus | 1618 ms |
| PR 7 | server action cable › US-CAB-02 mengubah dan melepas cable | AC2: lepas cable → kedua port kosong dan dapat dipakai lagi; audit delete; lepas kedua kali → not_found | Lulus | 8336 ms |

### `tests/integration/cable-queries.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 9 | query cable › HAL-11 daftar cable | 25 baris per halaman urut label; halaman berikutnya lanjut dari label ke-26 (61 cable demo) | Lulus | 1485 ms |
| PR 7 | query cable › HAL-11 daftar cable | cari label atau nama device di ujung A maupun B | Lulus | 1485 ms |
| PR 7 | query cable › HAL-11 daftar cable | filter tipe dan device (ujung mana pun), bisa digabung dengan cari | Lulus | 1963 ms |
| PR 7 | query cable › HAL-11 daftar cable | pilihan filter device: hanya device yang punya cable, urut nama | Lulus | 249 ms |
| PR 7 | query cable › HAL-12 pilihan form cable | hanya device berstatus tersimpan Aktif (US-CAB-01 AC7); port berisi label cable yang memakainya | Lulus | 1370 ms |
| PR 7 | query cable › HAL-12 pilihan form cable | device Maintenance (Aktif dengan WO Dikerjakan) tetap dapat dipilih | Lulus | 1607 ms |
| PR 7 | query cable › HAL-12 pilihan form cable | mode ubah: port milik cable yang diubah tidak dianggap terpakai | Lulus | 923 ms |
| PR 7 | query cable › HAL-12 pilihan form cable | cable untuk diubah: atribut, port, dan device kedua ujung; id tidak ada → null | Lulus | 1163 ms |
| PR 9 | query cable › KOM-36 panel dampak dari data demo (R4) | US-IMP-04: ups-01 (jalur A) → 4 PDU-A ikut mati; device di belakangnya tetap menyala lewat PDU-B, kecuali srv-backup-01 yang PSU2-nya kosong | Lulus | 701 ms |
| PR 9 | query cable › KOM-36 panel dampak dari data demo (R4) | US-IMP-04: ups-02 (jalur B) → 4 PDU-B ikut mati; 18 device tetap menyala lewat PDU-A | Lulus | 492 ms |
| PR 9 | query cable › KOM-36 panel dampak dari data demo (R4) | US-IMP-03: pdu-a01-a → keenam device tetap menyala lewat PDU-B; ups-01 di hulu tanpa label | Lulus | 493 ms |
| PR 9 | query cable › KOM-36 panel dampak dari data demo (R4) | US-IMP-03: pdu-a04-a → srv-backup-01 ikut mati karena hanya PSU1 yang dicolok | Lulus | 476 ms |
| PR 7 | query cable › KOM-36 panel dampak dari data demo (R4) | US-IMP-05: core-sw-01 → 4 switch ToR dan 12 server ikut terputus (arah dari port uplink, BR-22) | Lulus | 702 ms |
| PR 7 | query cable › KOM-36 panel dampak dari data demo (R4) | US-IMP-01: sw-tor-02 → core-sw-01 di hulu, tiga server di hilir ikut terputus | Lulus | 703 ms |
| PR 7 | query cable › KOM-36 panel dampak dari data demo (R4) | US-IMP-01 AC1: srv-db-01 → 3 device di hulu (ToR, dua PDU) dengan pasangan port | Lulus | 495 ms |
| PR 7 | query cable › KOM-36 panel dampak dari data demo (R4) | US-IMP-01 AC2: device tanpa cable → panel kosong | Lulus | 493 ms |
| PR 10 | query cable › KOM-36 panel dampak dari data demo (R4) | P1 PR 10 (BR-21): ups-02 punya WO Dikerjakan → 18 device di belakang ups-01 berlabel jalur cadangan Maintenance | Lulus | 1711 ms |
| PR 10 | query cable › KOM-36 panel dampak dari data demo (R4) | P1 PR 10: WO Dikerjakan demo srv-db-01 tidak mengubah panel karena srv-db-01 tidak menyuplai device lain | Lulus | 719 ms |
| PR 7 | query cable › KOM-36 panel dampak dari data demo (R4) | US-IMP-01 AC3 (R4): hasil sama walau ujung A dan B cable data serta daya dicatat terbalik | Lulus | 6816 ms |
| PR 7 | query cable › KOM-36 panel dampak dari data demo (R4) | US-IMP-02 AC4: panel dihitung dari cable saat ini (cable dilepas → device hilang dari panel) | Lulus | 1438 ms |

### `tests/integration/catalog-actions.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 5 | server action katalog › US-AUTH-03 hak akses action katalog | AC1: semua action katalog ditolak untuk technician, walau dikirim langsung ke server | Lulus | 4437 ms |
| PR 5 | server action katalog › US-AUTH-03 hak akses action katalog | AC1: semua action katalog ditolak untuk viewer, walau dikirim langsung ke server | Lulus | 4387 ms |
| PR 5 | server action katalog › US-AUTH-03 hak akses action katalog | AC1: tanpa sesi → ditolak (unauthenticated) | Lulus | 1 ms |
| PR 5 | server action katalog › US-CAT-01 manufacturer dan device function | manufacturer: tambah, ubah, hapus; setiap perubahan satu baris audit (US-AUD-01 AC1) | Lulus | 6384 ms |
| PR 5 | server action katalog › US-CAT-01 manufacturer dan device function | nama manufacturer ganda ditolak di kolom nama | Lulus | 1217 ms |
| PR 5 | server action katalog › US-CAT-01 manufacturer dan device function | AC1: device function tanpa kategori ditolak; dengan kategori tersimpan | Lulus | 2688 ms |
| PR 5 | server action katalog › US-CAT-01 manufacturer dan device function | nama device function ganda ditolak | Lulus | 1228 ms |
| PR 5 | server action katalog › US-CAT-01 manufacturer dan device function | AC2: manufacturer yang masih dipakai model ditolak dengan jumlah model | Lulus | 1974 ms |
| PR 5 | server action katalog › US-CAT-01 manufacturer dan device function | AC2: device function yang masih dipakai device ditolak dengan jumlah device | Lulus | 9208 ms |
| PR 5 | server action katalog › US-CAT-01 manufacturer dan device function | AC3: nama device function yang diubah tampil di semua device-nya | Lulus | 9055 ms |
| PR 5 | server action katalog › US-CAT-01 manufacturer dan device function | kategori device function yang dipakai device boleh diubah (keputusan PR 5) | Lulus | 9036 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | AC1, AC2: model tersimpan beserta port template sesuai urutan; audit mencatat port template | Lulus | 5589 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | AC1: model 0U disimpan bukan full-depth | Lulus | 4181 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | nama model unik per manufacturer; manufacturer lain boleh memakai nama yang sama | Lulus | 5557 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | AC3: nama port template ganda di model yang sama ditolak di barisnya | Lulus | 466 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | AC4: port template diubah → device yang sudah ada tidak berubah | Lulus | 11706 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | AC5: model yang masih dipakai device ditolak dengan jumlah device | Lulus | 9745 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | AC5: model tanpa device dihapus beserta port template-nya; audit menyimpan port template | Lulus | 6713 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | AC6: tinggi dan full-depth model yang dipakai device tidak dapat diubah | Lulus | 11638 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | AC6: nama, daya maksimum, dan manufacturer model yang dipakai tetap bisa diubah | Lulus | 11604 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | model tanpa device bebas diubah tinggi dan full-depth-nya | Lulus | 8763 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | nama model yang diubah langsung tampil di detail rack (nama model device) | Lulus | 10574 ms |
| PR 5 | server action katalog › US-CAT-03 pola rentang lewat server action | AC1: port[1-48] tersimpan sebagai 48 port template port1 sampai port48 | Lulus | 4422 ms |
| PR 5 | server action katalog › US-CAT-03 pola rentang lewat server action | AC1: pola tidak valid ditolak di barisnya tanpa menyimpan apa pun | Lulus | 2471 ms |

### `tests/integration/catalog-queries.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 5 | query katalog | HAL-20: manufacturer urut nama dengan jumlah model | Lulus | 3136 ms |
| PR 5 | query katalog | HAL-20: cari tidak peka huruf besar-kecil; % dan _ dibaca sebagai huruf biasa | Lulus | 3098 ms |
| PR 5 | query katalog | HAL-21: device function dengan kategori dan jumlah device | Lulus | 2167 ms |
| PR 5 | query katalog | HAL-22: model dengan manufacturer, jumlah port, dan jumlah device; filter manufacturer | Lulus | 2855 ms |
| PR 5 | query katalog | HAL-22: cari pada nama model, manufacturer, atau gabungannya | Lulus | 3116 ms |
| PR 5 | query katalog | design.md §6.1: 25 baris per halaman; halaman di luar jumlah → halaman terakhir | Lulus | 1886 ms |
| PR 5 | query katalog | HAL-24: detail model berisi port template dan device yang memakainya | Lulus | 3548 ms |

### `tests/integration/counters.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | counter nomor berurutan (BR-07, BR-15) | BR-07: asset tag berurutan mulai DCM-0001 | Lulus | 1394 ms |
| PR 3 | counter nomor berurutan (BR-07, BR-15) | BR-07: transaksi yang gagal tidak membuat nomor melompat | Lulus | 2314 ms |
| PR 6 | counter nomor berurutan (BR-07, BR-15) | BR-07: beberapa asset tag sekaligus sama dengan berurutan satu per satu | Lulus | 1850 ms |
| PR 3 | counter nomor berurutan (BR-07, BR-15) | BR-15: lima transaksi bersamaan mendapat nomor WO berbeda tanpa celah | Lulus | 2319 ms |
| PR 3 | counter nomor berurutan (BR-07, BR-15) | BR-07, BR-15: counter asset tag dan nomor WO tidak saling memengaruhi | Lulus | 1621 ms |

### `tests/integration/cron-daily.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 11 | jadwal otomatis harian › data demo (P5) | NFR-06: dijalankan lagi pada hari seed tidak membuat WO atau notifikasi baru | Lulus | 2306 ms |
| PR 11 | jadwal otomatis harian › data demo (P5) | US-WO-01 AC4: hari berikutnya WO preventif crac-02 dibuat bila tenggatnya masuk 7 hari | Lulus | 5305 ms |
| PR 11 | jadwal otomatis harian › US-WO-01: pembuatan WO preventif | AC1: WO Terjadwal dengan judul, checklist, tenggat, dan teknisi bawaan; dibuat Sistem | Lulus | 6729 ms |
| PR 11 | jadwal otomatis harian › US-WO-01: pembuatan WO preventif | BR-18: tenggat 8 hari lagi belum dibuatkan WO | Lulus | 2541 ms |
| PR 11 | jadwal otomatis harian › US-WO-01: pembuatan WO preventif | plan tanpa checklist tetap dibuatkan WO tanpa item | Lulus | 5312 ms |
| PR 11 | jadwal otomatis harian › US-WO-01: pembuatan WO preventif | AC2, NFR-06: dijalankan dua kali di hari yang sama tidak membuat WO atau notifikasi ganda | Lulus | 7392 ms |
| PR 11 | jadwal otomatis harian › US-WO-01: pembuatan WO preventif | AC3, BR-08: plan dengan WO Terjadwal atau Dikerjakan dilewati | Lulus | 11315 ms |
| PR 11 | jadwal otomatis harian › US-WO-01: pembuatan WO preventif | AC3: plan yang WO terakhirnya Selesai atau Dibatalkan dibuatkan WO baru | Lulus | 17537 ms |
| PR 11 | jadwal otomatis harian › US-WO-01: pembuatan WO preventif | AC4: tenggat yang sudah lewat (cron mati) tetap dibuatkan WO dan langsung dilaporkan terlambat | Lulus | 5766 ms |
| PR 11 | jadwal otomatis harian › US-WO-01: pembuatan WO preventif | US-MP-01 AC3: plan nonaktif tidak menghasilkan WO | Lulus | 2534 ms |
| PR 11 | jadwal otomatis harian › US-WO-01: pembuatan WO preventif | BR-16: plan aktif untuk device Stok (data tidak wajar lewat SQL) dilewati | Lulus | 4167 ms |
| PR 11 | jadwal otomatis harian › US-WO-01 AC5, US-NOTIF-02 AC1 (P3): WO belum punya teknisi | WO tanpa teknisi; semua Admin aktif menerima notifikasi, Admin nonaktif tidak | Lulus | 5535 ms |
| PR 11 | jadwal otomatis harian › US-WO-01 AC5, US-NOTIF-02 AC1 (P3): WO belum punya teknisi | P3 = A: WO preventif demo tanpa teknisi (WO-0012) sudah dilaporkan sekali saat seed | Lulus | 2302 ms |
| PR 11 | jadwal otomatis harian › US-WO-01 AC5, US-NOTIF-02 AC1 (P3): WO belum punya teknisi | BR-12: teknisi bawaan nonaktif atau berkeahlian lain tidak dipasang | Lulus | 9447 ms |
| PR 11 | jadwal otomatis harian › US-WO-01 AC5, US-NOTIF-02 AC1 (P3): WO belum punya teknisi | WO korektif tanpa teknisi tidak dilaporkan (dibuat Admin dengan sengaja) | Lulus | 2302 ms |
| PR 11 | jadwal otomatis harian › US-NOTIF-01 AC2 (P4): pengingat tenggat | sekali per WO saat tenggat tinggal 3 hari atau kurang | Lulus | 14773 ms |
| PR 11 | jadwal otomatis harian › US-NOTIF-01 AC2 (P4): pengingat tenggat | teknisi pengganti menerima pengingatnya sendiri | Lulus | 7611 ms |
| PR 11 | jadwal otomatis harian › US-NOTIF-01 AC2 (P4): pengingat tenggat | WO tertutup dan teknisi nonaktif tidak diingatkan | Lulus | 2999 ms |
| PR 11 | jadwal otomatis harian › US-NOTIF-02 AC2: WO terlambat | ke semua Admin aktif sekali per WO; hari tenggat itu sendiri belum | Lulus | 13124 ms |
| PR 11 | jadwal otomatis harian › US-NOTIF-02 AC2: WO terlambat | WO-0010 demo (terlambat) sudah dilaporkan ke Andi saat seed, tidak diulang | Lulus | 2305 ms |
| PR 11 | jadwal otomatis harian › cron_runs (risiko R2) | berhasil: tanggal WIB, waktu mulai dan selesai, ringkasan, pemicu | Lulus | 5545 ms |
| PR 11 | jadwal otomatis harian › cron_runs (risiko R2) | satu plan gagal tidak membatalkan plan lain; kegagalan tercatat dan nomor WO tidak melompat | Lulus | 13846 ms |
| PR 11 | jadwal otomatis harian › cron_runs (risiko R2) | langkah notifikasi yang gagal tidak menghentikan langkah lain | Lulus | 7135 ms |
| PR 11 | jadwal otomatis harian › eksekusi bersamaan (Vercel dan tombol Admin) | AC2, BR-08: dua eksekusi bersamaan membuat tepat satu WO per plan dan notifikasi tanpa ganda | Lulus | 14443 ms |

### `tests/integration/db.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 1 | koneksi database | select 1 | Lulus | 969 ms |
| PR 1 | koneksi database | transaksi interaktif tersedia | Lulus | 702 ms |

### `tests/integration/device-actions.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 6 | server action device › US-AUTH-03 hak akses action device | AC1: semua action device ditolak untuk technician, walau dikirim langsung ke server | Lulus | 2328 ms |
| PR 6 | server action device › US-AUTH-03 hak akses action device | AC1: semua action device ditolak untuk viewer, walau dikirim langsung ke server | Lulus | 2332 ms |
| PR 6 | server action device › US-AUTH-03 hak akses action device | AC1: tanpa sesi → ditolak (unauthenticated) | Lulus | 1 ms |
| PR 6 | server action device › US-DEV-01 mendaftarkan device dari model | AC1: device tersimpan dan port terbentuk dari port template model (BR-20); satu baris audit | Lulus | 4173 ms |
| PR 6 | server action device › US-DEV-01 mendaftarkan device dari model | AC2: asset tag berurutan (DCM-0001, DCM-0002, ...), tanpa lompatan saat gagal | Lulus | 8362 ms |
| PR 6 | server action device › US-DEV-01 mendaftarkan device dari model | AC3: nama yang sudah dipakai ditolak di kolom nama | Lulus | 1843 ms |
| PR 6 | server action device › US-DEV-01 mendaftarkan device dari model | AC3: serial yang sudah dipakai ditolak dengan nama pemiliknya; serial kosong boleh berulang | Lulus | 8323 ms |
| PR 6 | server action device › US-DEV-01 mendaftarkan device dari model | AC4: asset tag tidak dapat diubah lewat ubah device | Lulus | 6001 ms |
| PR 6 | server action device › US-DEV-01 mendaftarkan device dari model | AC5: data pembelian dan garansi boleh kosong; bila diisi tersimpan | Lulus | 6699 ms |
| PR 6 | server action device › US-DEV-01 mendaftarkan device dari model | model tidak dapat diubah: ubah device tetap memakai model lama | Lulus | 6007 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | AC1, AC3: half-depth di U10 depan berhasil, lalu half-depth di U10 belakang juga berhasil | Lulus | 6946 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | AC2: full-depth di U10 → pemasangan di U10 sisi mana pun ditolak dengan nama device-nya | Lulus | 7164 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | AC4: half-depth di U10 belakang → full-depth di U10 ditolak | Lulus | 5312 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | AC5: rack 42U → device 2U di U42 ditolak karena melebihi tinggi rack | Lulus | 2074 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | AC6: model 0U di rack tersimpan tanpa sisi dan posisi U, dan tampil di daftar 0U | Lulus | 3925 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | AC7: device 2U di U5 menempati U5 dan U6 (posisi = U terbawah) | Lulus | 5997 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | AC8: device Aktif tanpa rack tersimpan sebagai device di lantai room | Lulus | 4439 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | AC9: pindah ke posisi yang beririsan dengan posisi lamanya sendiri berhasil; ke device lain ditolak | Lulus | 18132 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | pindah ke rack lain: rack baru diperiksa, posisi lama dikosongkan | Lulus | 8121 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | rack harus di room yang dipilih | Lulus | 1934 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | sisi dan posisi U wajib bila di rack dan model bukan 0U | Lulus | 1663 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | US-RAK-03 AC2: melebihi kapasitas daya rack hanya peringatan, penyimpanan tetap berhasil | Lulus | 6500 ms |
| PR 6 | server action device › US-DEV-03 status device (PRD §11 R3) | AC1, AC2: Stok tanpa penempatan tersimpan; Stok dengan penempatan ditolak | Lulus | 4065 ms |
| PR 6 | server action device › US-DEV-03 status device (PRD §11 R3) | AC4: Maintenance tidak dapat dipilih manual | Lulus | 474 ms |
| PR 8 | server action device › US-DEV-03 status device (PRD §11 R3) | pindah ke stok: di audit log device tampil di atas cable yang dilepas (urutan tetap) | Lulus | 14720 ms |
| PR 6 | server action device › US-DEV-03 status device (PRD §11 R3) | AC3: Pensiunkan → penempatan dikosongkan, cable dilepas, plan nonaktif, WO Terjadwal dibatalkan; audit tiap perubahan | Lulus | 15594 ms |
| PR 6 | server action device › US-DEV-03 status device (PRD §11 R3) | AC3: pindah ke Stok lewat form ubah juga menjalankan dampak yang sama | Lulus | 11903 ms |
| PR 6 | server action device › US-DEV-03 status device (PRD §11 R3) | AC5: ada WO Dikerjakan → perubahan status ditolak dengan nomor WO-nya | Lulus | 6405 ms |
| PR 6 | server action device › US-DEV-03 status device (PRD §11 R3) | BR-11: device dengan WO Dikerjakan tampil Maintenance; penempatan tetap bisa diubah | Lulus | 8243 ms |
| PR 6 | server action device › US-DEV-03 status device (PRD §11 R3) | Pensiun → Aktif boleh (device dipasang ulang) | Lulus | 6090 ms |
| PR 6 | server action device › US-DEV-05 hapus device (BR-14) | AC1: tanpa riwayat WO → device, port, cable, dan maintenance plan terhapus; audit per baris | Lulus | 12839 ms |
| PR 9 | server action device › US-DEV-05 hapus device (BR-14) | menu baris HAL-08: data MOD-06 sama dengan header HAL-10 (port, cable, plan, WO) | Lulus | 10075 ms |
| PR 6 | server action device › US-DEV-05 hapus device (BR-14) | AC2: punya riwayat WO (Selesai atau Dibatalkan) → ditolak dengan saran Pensiun | Lulus | 9692 ms |

### `tests/integration/device-queries.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 6 | query device › HAL-08 daftar device | 25 baris per halaman, urut nama; halaman 2 berisi sisanya | Lulus | 1435 ms |
| PR 6 | query device › HAL-08 daftar device | baris berisi asset tag, function, model, lokasi singkat, status, dan garansi | Lulus | 2322 ms |
| PR 6 | query device › HAL-08 daftar device | cari pada nama, asset tag, dan serial (tanpa beda huruf besar kecil) | Lulus | 2109 ms |
| PR 6 | query device › HAL-08 daftar device | filter status Stok, Pensiun, dan Maintenance (dari WO Dikerjakan, T14) | Lulus | 3746 ms |
| PR 6 | query device › HAL-08 daftar device | filter device function, room, rack, dan Tanpa rack | Lulus | 2546 ms |
| PR 6 | query device › HAL-08 daftar device | filter garansi: habis dan segera habis (≤ 30 hari); batas hari ke-30 ikut | Lulus | 2327 ms |
| PR 6 | query device › HAL-08 daftar device | pilihan filter: device function, room, dan rack berurutan nama | Lulus | 928 ms |
| PR 6 | query device › HAL-09 pilihan form | model dengan tinggi, kedalaman, dan daya; rack dengan isinya untuk pratinjau | Lulus | 928 ms |
| PR 6 | query device › HAL-10 detail device | identitas, lokasi lengkap, port dari model, dan isi rack untuk elevation mini | Lulus | 1407 ms |
| PR 7 | query device › HAL-10 detail device | tab Port & cable: setiap port dengan device · port di ujung lain dan label cable (PR 7) | Lulus | 709 ms |
| PR 6 | query device › HAL-10 detail device | device Stok tanpa penempatan: lokasi kosong, tanpa isi rack | Lulus | 707 ms |
| PR 6 | query device › HAL-10 detail device | id yang tidak ada → null | Lulus | 229 ms |
| PR 12 | query device › tujuan pindai QR: cari lewat asset tag (US-QR-02) | asset tag demo → device yang benar (AC1) | Lulus | 463 ms |
| PR 12 | query device › tujuan pindai QR: cari lewat asset tag (US-QR-02) | asset tag tidak terdaftar → null | Lulus | 231 ms |
| PR 12 | query device › tujuan pindai QR: cari lewat asset tag (US-QR-02) | nama device diubah: QR lama tetap membuka device yang sama (AC3) | Lulus | 1155 ms |
| PR 12 | query device › tujuan pindai QR: cari lewat asset tag (US-QR-02) | device Pensiun tetap ditemukan (stiker masih menempel di barangnya) | Lulus | 464 ms |

### `tests/integration/location-actions.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 6 | server action lokasi › US-RAK-02 data demo lokasi | AC1: Gedung A berisi RK-A01 s.d. RK-A04 (42U), Gedung B kosong; RK-A01 4.300 / 5.000 W (device seed PR 6) | Lulus | 1169 ms |
| PR 4 | server action lokasi › US-AUTH-03 hak akses action lokasi | AC1: semua action lokasi ditolak untuk technician, walau dikirim langsung ke server | Lulus | 4215 ms |
| PR 4 | server action lokasi › US-AUTH-03 hak akses action lokasi | AC1: semua action lokasi ditolak untuk viewer, walau dikirim langsung ke server | Lulus | 4167 ms |
| PR 4 | server action lokasi › US-AUTH-03 hak akses action lokasi | AC1: tanpa sesi → ditolak (unauthenticated) | Lulus | 1 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC1: Admin membuat site lalu room di dalamnya; relasi benar dan audit tercatat | Lulus | 4428 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC1: nama kosong ditolak dengan pesan di kolomnya | Lulus | 465 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC4: nama site yang sudah dipakai ditolak | Lulus | 2765 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC4: nama room ganda di site yang sama ditolak; di site lain boleh | Lulus | 8355 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC4: mengganti nama site menjadi nama site lain ditolak | Lulus | 4628 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC5: nama site dan room yang diubah tampil di pohon lokasi dan detail rack | Lulus | 11094 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC6: room dipindah ke site lain, rack dan device ikut tanpa perubahan posisi | Lulus | 12239 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC6: nama room harus unik di site tujuan | Lulus | 8546 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC2: hapus room berisi rack dan device ditolak dengan jumlah keduanya | Lulus | 9005 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC2: hapus room yang hanya berisi device tanpa rack juga ditolak | Lulus | 6038 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC2: room kosong terhapus dan penghapusannya tercatat di audit | Lulus | 6058 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC3: hapus site berisi room ditolak dengan jumlah room; site kosong terhapus | Lulus | 10475 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC1: rack tersimpan dengan nama, room, dan tinggi 42U; audit tercatat | Lulus | 5842 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC1: tinggi di luar 1-60U ditolak | Lulus | 3948 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC2: nama rack ganda di room yang sama ditolak; di room lain boleh | Lulus | 10399 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC3: hapus rack berisi device ditolak; rack kosong terhapus | Lulus | 11630 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC4: tinggi kurang dari U tertinggi terpakai ditolak; tepat sama diterima | Lulus | 10432 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC5: rack dipindah ke room lain, device ikut dengan U dan sisi yang sama, audit per device | Lulus | 12988 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC5: nama rack harus unik di room tujuan | Lulus | 10697 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC1: rack yang sudah dihapus → tidak ditemukan | Lulus | 8426 ms |
| PR 4 | server action lokasi › US-RAK-03 kapasitas daya rack | AC1: kapasitas daya tersimpan dan tampil sebagai persentase; AC3: dapat dikosongkan | Lulus | 9512 ms |

### `tests/integration/location-queries.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 4 | US-RAK-02 query elevation dan pohon lokasi | AC3: U terpakai per sisi dan AC6: estimasi daya dihitung dari device di rack | Lulus | 5844 ms |
| PR 4 | US-RAK-02 query elevation dan pohon lokasi | AC2: device membawa model, full-depth, sisi, dan posisi untuk elevation | Lulus | 3003 ms |
| PR 4 | US-RAK-02 query elevation dan pohon lokasi | AC1: device Aktif dengan WO Dikerjakan tampil berstatus Maintenance (BR-11) | Lulus | 3237 ms |
| PR 4 | US-RAK-02 query elevation dan pohon lokasi | AC1: rack yang tidak ada → null (HAL-30) | Lulus | 697 ms |
| PR 4 | US-RAK-02 query elevation dan pohon lokasi | AC3: pohon lokasi berisi ringkasan rack, device tanpa rack, dan jumlah device room | Lulus | 3952 ms |

### `tests/integration/notification-actions.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 11 | notifikasi dan jadwal otomatis manual › US-NOTIF-03 AC1, AC3: lonceng dan daftar hanya milik sendiri | Andi: 2 belum dibaca, WO tanpa teknisi dan WO terlambat (P5) | Lulus | 1684 ms |
| PR 11 | notifikasi dan jadwal otomatis manual › US-NOTIF-03 AC1, AC3: lonceng dan daftar hanya milik sendiri | Rina dan Joko masing-masing hanya melihat 2 pengingat miliknya | Lulus | 1450 ms |
| PR 11 | notifikasi dan jadwal otomatis manual › US-NOTIF-03 AC1, AC3: lonceng dan daftar hanya milik sendiri | PRD §5: Viewer dan tanpa login ditolak | Lulus | 495 ms |
| PR 11 | notifikasi dan jadwal otomatis manual › US-NOTIF-03 AC1, AC3: lonceng dan daftar hanya milik sendiri | lonceng paling banyak 5 terbaru; HAL-05 25 per halaman, terbaru di atas | Lulus | 2919 ms |
| PR 11 | notifikasi dan jadwal otomatis manual › US-NOTIF-03 AC2: membuka dan menandai sudah dibaca | membuka notifikasi sendiri menandainya dibaca dan mengarah ke HAL-15 | Lulus | 2931 ms |
| PR 11 | notifikasi dan jadwal otomatis manual › US-NOTIF-03 AC2: membuka dan menandai sudah dibaca | WO tanpa teknisi membuka HAL-15 dengan MOD-08 (?tugaskan=1) | Lulus | 981 ms |
| PR 11 | notifikasi dan jadwal otomatis manual › US-NOTIF-03 AC2: membuka dan menandai sudah dibaca | AC3: notifikasi milik orang lain tidak dapat dibuka dan tidak berubah | Lulus | 1230 ms |
| PR 11 | notifikasi dan jadwal otomatis manual › US-NOTIF-03 AC2: membuka dan menandai sudah dibaca | id tidak sah ditolak validasi; Viewer ditolak | Lulus | 1236 ms |
| PR 11 | notifikasi dan jadwal otomatis manual › US-NOTIF-03 AC2: membuka dan menandai sudah dibaca | Tandai semua sudah dibaca hanya mengubah notifikasi milik sendiri | Lulus | 3179 ms |
| PR 11 | notifikasi dan jadwal otomatis manual › tombol Jalankan jadwal otomatis (P2) | hanya Admin; Teknisi, Viewer, dan tanpa login ditolak tanpa menjalankan cron | Lulus | 1465 ms |
| PR 11 | notifikasi dan jadwal otomatis manual › tombol Jalankan jadwal otomatis (P2) | Admin: WO dibuat Sistem, Andi tercatat di cron_runs, keterangan HAL-13 diperbarui | Lulus | 8617 ms |

### `tests/integration/plan-actions.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 9 | server action maintenance plan › buat (US-MP-01 AC1, AC2, AC5) | US-MP-01 AC1: plan tersimpan aktif dengan checklist berurutan dan satu audit beserta checklist | Lulus | 3114 ms |
| PR 9 | server action maintenance plan › buat (US-MP-01 AC1, AC2, AC5) | US-MP-01 AC2, BR-16: device srv-app-03 (Stok/Pensiun) ditolak | Lulus | 1432 ms |
| PR 9 | server action maintenance plan › buat (US-MP-01 AC1, AC2, AC5) | US-MP-01 AC2, BR-16: device srv-old-01 (Stok/Pensiun) ditolak | Lulus | 1429 ms |
| PR 9 | server action maintenance plan › buat (US-MP-01 AC1, AC2, AC5) | BR-16: device berstatus Maintenance (ada WO Dikerjakan) boleh diberi plan | Lulus | 2396 ms |
| PR 9 | server action maintenance plan › buat (US-MP-01 AC1, AC2, AC5) | US-MP-01 AC5, BR-12: teknisi dengan keahlian tidak cocok ditolak di kolom teknisi | Lulus | 1662 ms |
| PR 9 | server action maintenance plan › buat (US-MP-01 AC1, AC2, AC5) | BR-12: teknisi nonaktif dan user bukan Teknisi ditolak | Lulus | 3307 ms |
| PR 9 | server action maintenance plan › buat (US-MP-01 AC1, AC2, AC5) | BR-12: teknisi Keduanya diterima untuk device IT maupun Fasilitas | Lulus | 4970 ms |
| PR 9 | server action maintenance plan › buat (US-MP-01 AC1, AC2, AC5) | P3: tenggat sebelum hari ini WIB ditolak; tepat hari ini diterima | Lulus | 3290 ms |
| PR 9 | server action maintenance plan › buat (US-MP-01 AC1, AC2, AC5) | checklist kosong ditolak skema yang sama dengan form (PRD Lampiran C) | Lulus | 724 ms |
| PR 9 | server action maintenance plan › buat (US-MP-01 AC1, AC2, AC5) | device yang tidak ada ditolak sebagai tidak ditemukan | Lulus | 1173 ms |
| PR 9 | server action maintenance plan › ubah (keputusan PR 9, P2 dan P3) | judul, interval, teknisi, dan checklist berubah; item diganti dan audit mencatat sebelum-sesudah | Lulus | 6691 ms |
| PR 9 | server action maintenance plan › ubah (keputusan PR 9, P2 dan P3) | Simpan tanpa perubahan tidak menulis audit | Lulus | 5186 ms |
| PR 9 | server action maintenance plan › ubah (keputusan PR 9, P2 dan P3) | P2: device tidak berubah walau device lain ikut dikirim | Lulus | 5702 ms |
| PR 9 | server action maintenance plan › ubah (keputusan PR 9, P2 dan P3) | P2: selama ada WO terbuka tenggat tidak dapat diubah, tetapi kolom lain tetap bisa | Lulus | 8052 ms |
| PR 9 | server action maintenance plan › ubah (keputusan PR 9, P2 dan P3) | P3: plan yang tenggatnya sudah lewat tetap bisa disimpan bila tenggat tidak diubah | Lulus | 7879 ms |
| PR 9 | server action maintenance plan › ubah (keputusan PR 9, P2 dan P3) | BR-12: teknisi bawaan yang diganti ke teknisi tidak cocok ditolak saat ubah | Lulus | 4746 ms |
| PR 9 | server action maintenance plan › nonaktifkan dan aktifkan (US-MP-01 AC3) | US-MP-01 AC3: nonaktifkan; WO terbuka tetap ada dan perubahan tercatat | Lulus | 5199 ms |
| PR 9 | server action maintenance plan › nonaktifkan dan aktifkan (US-MP-01 AC3) | nonaktifkan plan yang sudah nonaktif tidak menulis audit lagi | Lulus | 5742 ms |
| PR 9 | server action maintenance plan › nonaktifkan dan aktifkan (US-MP-01 AC3) | US-MP-01 AC3: aktifkan kembali; tenggat yang belum lewat tetap | Lulus | 6678 ms |
| PR 9 | server action maintenance plan › nonaktifkan dan aktifkan (US-MP-01 AC3) | P4: aktifkan plan yang tenggatnya sudah lewat → dimajukan per interval, tidak sebelum hari ini | Lulus | 4775 ms |
| PR 9 | server action maintenance plan › nonaktifkan dan aktifkan (US-MP-01 AC3) | BR-16: plan device Pensiun tidak dapat diaktifkan (srv-old-01 di data demo) | Lulus | 2334 ms |
| PR 9 | server action maintenance plan › hapus (US-MP-01 AC4, BR-14) | US-MP-01 AC4: plan tanpa WO dihapus permanen beserta checklist; audit menyimpan isinya | Lulus | 4890 ms |
| PR 9 | server action maintenance plan › hapus (US-MP-01 AC4, BR-14) | US-MP-01 AC4, BR-14: plan dengan riwayat WO ditolak dengan saran menonaktifkan | Lulus | 4203 ms |
| PR 9 | server action maintenance plan › hak akses (US-AUTH-03 AC1, PRD §5) | semua action plan ditolak untuk technician | Lulus | 4229 ms |
| PR 9 | server action maintenance plan › hak akses (US-AUTH-03 AC1, PRD §5) | semua action plan ditolak untuk viewer | Lulus | 4218 ms |
| PR 9 | server action maintenance plan › hak akses (US-AUTH-03 AC1, PRD §5) | tanpa login ditolak | Lulus | 0 ms |
| PR 9 | server action maintenance plan › hak akses (US-AUTH-03 AC1, PRD §5) | plan yang tidak ada: ubah, nonaktifkan, aktifkan, dan hapus menjawab tidak ditemukan | Lulus | 5355 ms |
| PR 9 | server action maintenance plan | menu baris HAL-16: data MOD-06 sama dengan header HAL-18 (jumlah item, riwayat WO, WO terbuka, hari ini WIB) | Lulus | 4942 ms |
| PR 9 | server action maintenance plan | US-IMP-02 AC3: panel dampak HAL-17 untuk device terpilih (ups-01 menyuplai 4 PDU-A) | Lulus | 1164 ms |

### `tests/integration/plan-queries.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 9 | query maintenance plan › HAL-16 daftar | aktif dulu, lalu tenggat terdekat; plan nonaktif di akhir | Lulus | 465 ms |
| PR 9 | query maintenance plan › HAL-16 daftar | cari judul atau nama device, beberapa kata sekaligus | Lulus | 2327 ms |
| PR 9 | query maintenance plan › HAL-16 daftar | filter status dan device | Lulus | 1623 ms |
| PR 9 | query maintenance plan › HAL-16 daftar | pilihan filter device: hanya device yang punya plan (srv-lms-02 tidak) | Lulus | 233 ms |
| PR 9 | query maintenance plan › HAL-18 detail | checklist berurutan, teknisi bawaan, kategori device; belum ada WO | Lulus | 1398 ms |
| PR 9 | query maintenance plan › HAL-18 detail | tabel WO terbaru dulu; WO terbuka dikenali (BR-08) | Lulus | 1861 ms |
| PR 9 | query maintenance plan › HAL-18 detail | plan yang tidak ada → null | Lulus | 247 ms |
| PR 9 | query maintenance plan › HAL-17 pilihan form | BR-16: hanya device Aktif/Maintenance; 3 device Stok/Pensiun disembunyikan | Lulus | 953 ms |
| PR 9 | query maintenance plan › HAL-17 pilihan form | mode ubah: device plan tetap dimuat walau Pensiun | Lulus | 472 ms |
| PR 9 | query maintenance plan › HAL-17 pilihan form | BR-12: semua Teknisi beserta keahlian dan statusnya (Admin dan Viewer tidak) | Lulus | 247 ms |
| PR 9 | query maintenance plan | tab Maintenance HAL-10: plan aktif device saja, tenggat terdekat dulu | Lulus | 1469 ms |

### `tests/integration/schema.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | skema database: constraint › lokasi | US-LOC-01 AC4: nama site unik | Lulus | 2169 ms |
| PR 3 | skema database: constraint › lokasi | US-LOC-01 AC4: nama room unik di site yang sama, boleh sama di site lain | Lulus | 4199 ms |
| PR 3 | skema database: constraint › lokasi | US-RAK-01 AC1: tinggi rack bawaan 42U dan harus 1-60 | Lulus | 4195 ms |
| PR 3 | skema database: constraint › lokasi | US-RAK-01 AC2: nama rack unik di room yang sama | Lulus | 3272 ms |
| PR 3 | skema database: constraint › lokasi | kapasitas daya rack, bila diisi, harus lebih dari 0 | Lulus | 3256 ms |
| PR 3 | skema database: constraint › lokasi | BR-14: room yang masih berisi rack tidak bisa dihapus (RESTRICT) | Lulus | 3261 ms |
| PR 3 | skema database: constraint › katalog | tinggi model 0-60 (0 = device 0U) dan daya maksimum tidak negatif | Lulus | 4664 ms |
| PR 3 | skema database: constraint › katalog | BR-22: uplink hanya untuk port template jenis data | Lulus | 3278 ms |
| PR 3 | skema database: constraint › katalog | hapus model ikut menghapus port template-nya | Lulus | 3503 ms |
| PR 3 | skema database: constraint › device (BR-05) | BR-05: device Stok atau Pensiun tidak boleh punya penempatan | Lulus | 4862 ms |
| PR 3 | skema database: constraint › device (BR-05) | BR-05: device Aktif wajib punya room; tanpa rack boleh (berdiri di lantai room) | Lulus | 4194 ms |
| PR 3 | skema database: constraint › device (BR-05) | sisi dan posisi U berpasangan, hanya di dalam rack, dan posisi minimal U1 | Lulus | 5595 ms |
| PR 3 | skema database: constraint › device (BR-05) | asset tag dan nama unik; serial unik bila diisi, boleh kosong di banyak device | Lulus | 6018 ms |
| PR 3 | skema database: constraint › device (BR-05) | BR-14: hapus device ikut menghapus port-nya; rack berisi device tidak bisa dihapus | Lulus | 3704 ms |
| PR 3 | skema database: constraint › port dan cable | BR-22: uplink hanya untuk port jenis data; nama port unik per device | Lulus | 3948 ms |
| PR 3 | skema database: constraint › port dan cable | BR-06: satu port hanya satu cable (di kolom A maupun B) dan ujungnya harus berbeda | Lulus | 5788 ms |
| PR 3 | skema database: constraint › port dan cable | label cable unik dan panjang, bila diisi, lebih dari 0 | Lulus | 4870 ms |
| PR 3 | skema database: constraint › port dan cable | port yang masih tersambung cable tidak bisa dihapus (RESTRICT) | Lulus | 3968 ms |
| PR 3 | skema database: constraint › maintenance | interval maintenance plan harus lebih dari 0 | Lulus | 3253 ms |
| PR 3 | skema database: constraint › maintenance | BR-17: WO preventif wajib punya maintenance plan asal, WO korektif tidak boleh | Lulus | 4862 ms |
| PR 3 | skema database: constraint › maintenance | BR-08: satu maintenance plan hanya boleh punya satu WO terbuka | Lulus | 5604 ms |
| PR 3 | skema database: constraint › maintenance | BR-15: nomor WO unik | Lulus | 3938 ms |
| PR 3 | skema database: constraint › maintenance | NFR-06: notifikasi pengingat tidak bisa ganda; penugasan boleh berulang | Lulus | 4922 ms |

### `tests/integration/search-queries.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 8 | pencarian device | US-SRCH-01 AC1: sebagian nama, tidak peka huruf besar, beserta lokasinya | Lulus | 493 ms |
| PR 8 | pencarian device | US-SRCH-01 AC1: sebagian asset tag | Lulus | 711 ms |
| PR 8 | pencarian device | US-SRCH-01 AC1: sebagian serial number | Lulus | 743 ms |
| PR 8 | pencarian device | beberapa kata: setiap kata harus cocok, urutan kata bebas | Lulus | 741 ms |
| PR 8 | pencarian device | device tanpa penempatan (Stok/Pensiun) tetap ditemukan dengan lokasi — | Lulus | 740 ms |
| PR 8 | pencarian device | status Maintenance diturunkan dari WO Dikerjakan (T14) | Lulus | 1478 ms |
| PR 8 | pencarian device | yang diawali kata kunci tampil lebih dulu, lalu nama A-Z | Lulus | 495 ms |
| PR 8 | pencarian device | batas hasil memotong daftar, total tetap jumlah semua yang cocok | Lulus | 493 ms |
| PR 8 | pencarian device | kata kunci kosong atau spasi saja → tanpa hasil; % dan _ dibaca huruf biasa | Lulus | 494 ms |
| PR 8 | pencarian device | action KOM-31: semua peran boleh mencari, tanpa login ditolak | Lulus | 2087 ms |

### `tests/integration/seed.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | seed data demo (NFR-08) | NFR-08: mengosongkan semua tabel aplikasi, termasuk tabel PR 3 | Lulus | 2 ms |
| PR 3 | seed data demo (NFR-08) | NFR-08: berisi 4 akun demo, 1 site, 2 room, dan 4 rack | Lulus | 11575 ms |
| PR 3 | seed data demo (NFR-08) | NFR-08: lokasi sesuai PRD Lampiran A (Gedung A berisi RK-A01 s.d. RK-A04, Gedung B kosong) | Lulus | 9932 ms |
| PR 6 | seed data demo (NFR-08) | NFR-08: dijalankan dua kali hasilnya sama, dan counter lanjut dari device seed terakhir | Lulus | 19740 ms |
| PR 9 | seed data demo (NFR-08) | NFR-08: 35 device demo (PRD Lampiran A): 28 di rack, 4 tanpa rack, 2 Stok, 1 Pensiun; asset tag DCM-0001 s.d. DCM-0035 | Lulus | 9409 ms |
| PR 6 | seed data demo (NFR-08) | NFR-08: RK-A01 = 5,5U terpakai (13%), 4.300 / 5.000 W (86%), 2 PDU 0U tanpa data daya (wireframe 02) | Lulus | 9907 ms |
| PR 6 | seed data demo (NFR-08) | NFR-08: garansi demo relatif terhadap hari ini: srv-db-01 habis, 3 device segera habis (30 hari) | Lulus | 9420 ms |
| PR 3 | seed data demo (NFR-08) | NFR-08: tetap berhasil walau audit log mereferensikan akun demo | Lulus | 19047 ms |
| PR 5 | seed data demo (NFR-08) | NFR-08: katalog sesuai PRD Lampiran A (6 manufacturer, 8 device function, 11 model) | Lulus | 10177 ms |
| PR 9 | seed data demo (NFR-08) | PR 9: 61 cable demo (Lampiran A, keputusan 46 dan 50); jalur daya A dari ups-01, jalur B dari ups-02; cable daya selalu outlet di port A (T8) | Lulus | 9435 ms |
| PR 10 | seed data demo (NFR-08) | PR 9, PR 10: 20 maintenance plan demo (Lampiran A, keputusan P1 PR 9 dan P2 PR 10): 19 aktif, 1 nonaktif, tenggat relatif hari ini, teknisi lolos BR-12 | Lulus | 9681 ms |
| PR 10 | seed data demo (NFR-08) | PR 10: 16 work order demo (Lampiran A, keputusan P2): 7 terbuka, 1 Dikerjakan dan terlambat, 1 tanpa teknisi, nomor menurut waktu dibuat | Lulus | 10828 ms |
| PR 10 | seed data demo (NFR-08) | PR 10: riwayat setiap maintenance plan memenuhi BR-08, BR-09, dan BR-18 | Lulus | 9644 ms |
| PR 11 | seed data demo (NFR-08) | PR 11 (P5 = A): jadwal otomatis dijalankan sekali di akhir seed; 6 notifikasi belum dibaca, tanpa WO baru | Lulus | 9642 ms |
| PR 3 | seed data demo (NFR-08) | seed menolak password pendek | Lulus | 1 ms |

### `tests/integration/user-actions.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 8 | server action user | US-AUTH-02 AC1: user baru tersimpan dan bisa langsung login sesuai perannya | Lulus | 3182 ms |
| PR 8 | server action user | US-AUD-01 AC1: buat user tercatat satu kali tanpa password atau hash | Lulus | 2156 ms |
| PR 8 | server action user | US-AUTH-02 AC2: email yang sudah terdaftar ditolak, termasuk beda huruf besar | Lulus | 1168 ms |
| PR 8 | server action user | US-AUTH-02 AC2: mengganti email ke email user lain ditolak | Lulus | 3555 ms |
| PR 8 | server action user | Teknisi wajib punya keahlian: tanpa keahlian ditolak di kolom keahlian | Lulus | 462 ms |
| PR 8 | server action user | ubah user: peran dari Teknisi ke Viewer mengosongkan keahlian dan tercatat di audit | Lulus | 4241 ms |
| PR 8 | server action user | US-AUTH-02 AC3: nonaktifkan → sesi aktif berakhir, login ditolak dengan pesan umum | Lulus | 6704 ms |
| PR 8 | server action user | aktifkan kembali → bisa login dengan password yang sama; tercatat user_activate | Lulus | 6638 ms |
| PR 8 | server action user | nonaktifkan user yang sudah nonaktif tidak menulis audit lagi | Lulus | 5168 ms |
| PR 8 | server action user | US-AUTH-02 AC5: atur ulang password → password lama ditolak, sesi berakhir, password baru bisa | Lulus | 7652 ms |
| PR 8 | server action user | atur ulang dengan password yang sedang berlaku ditolak; password dan sesi tidak berubah | Lulus | 4864 ms |
| PR 8 | server action user | Simpan tanpa perubahan tidak menulis audit | Lulus | 4013 ms |
| PR 8 | server action user | password baru kurang dari 8 karakter ditolak | Lulus | 2390 ms |
| PR 8 | server action user | US-AUTH-02 AC6: Admin tidak dapat menonaktifkan, mengubah peran, atau mengatur ulang password akunnya sendiri | Lulus | 4241 ms |
| PR 8 | server action user | US-AUTH-02 AC6: Admin tetap boleh mengubah nama akunnya sendiri | Lulus | 2087 ms |
| PR 8 | server action user | US-AUTH-02 AC4, US-AUTH-03 AC1: Teknisi dan Viewer ditolak di kelima action | Lulus | 4014 ms |
| PR 8 | server action user | tanpa login ditolak (unauthenticated) | Lulus | 0 ms |
| PR 8 | server action user | user yang tidak ada → not_found | Lulus | 2313 ms |

### `tests/integration/user-queries.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 8 | query user | HAL-25: semua user urut nama A-Z dengan peran, keahlian, dan status | Lulus | 478 ms |
| PR 8 | query user | cari nama atau email, tidak peka huruf besar | Lulus | 936 ms |
| PR 8 | query user | filter peran dan status (nonaktif = banned) | Lulus | 2085 ms |
| PR 8 | query user | jumlah WO terbuka milik user (dampak MOD-06 nonaktifkan); WO selesai tidak dihitung | Lulus | 1621 ms |
| PR 8 | query user | HAL-26: satu user untuk form ubah; id tidak ada → null | Lulus | 694 ms |
| PR 8 | query user | pilihan pelaku HAL-27 memuat user nonaktif | Lulus | 925 ms |

### `tests/integration/work-order-actions.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 10 | server action work order › buat WO korektif (US-WO-02, US-WO-03 AC1-AC3) | US-WO-02 AC1, BR-15: nomor berurutan, Korektif, Terjadwal, checklist tersalin, satu audit | Lulus | 5840 ms |
| PR 10 | server action work order › buat WO korektif (US-WO-02, US-WO-03 AC1-AC3) | US-WO-03 AC3, P3: teknisi yang ditugaskan saat dibuat menerima notifikasi | Lulus | 2785 ms |
| PR 10 | server action work order › buat WO korektif (US-WO-02, US-WO-03 AC1-AC3) | US-WO-02 AC2: tanpa checklist dan tanpa teknisi boleh; tidak ada notifikasi | Lulus | 2570 ms |
| PR 10 | server action work order › buat WO korektif (US-WO-02, US-WO-03 AC1-AC3) | BR-16: device Maintenance (ada WO Dikerjakan) boleh diberi WO korektif | Lulus | 4057 ms |
| PR 10 | server action work order › buat WO korektif (US-WO-02, US-WO-03 AC1-AC3) | US-WO-02 AC3, BR-16: device Stok/Pensiun (srv-app-03) ditolak di kolom device tanpa memakai nomor | Lulus | 6734 ms |
| PR 10 | server action work order › buat WO korektif (US-WO-02, US-WO-03 AC1-AC3) | US-WO-02 AC3, BR-16: device Stok/Pensiun (srv-old-01) ditolak di kolom device tanpa memakai nomor | Lulus | 6712 ms |
| PR 10 | server action work order › buat WO korektif (US-WO-02, US-WO-03 AC1-AC3) | US-WO-03 AC1, AC2, BR-12: teknisi IT untuk CRAC ditolak; Fasilitas dan Keduanya diterima | Lulus | 6888 ms |
| PR 10 | server action work order › buat WO korektif (US-WO-02, US-WO-03 AC1-AC3) | BR-12: teknisi nonaktif dan user bukan Teknisi ditolak | Lulus | 3095 ms |
| PR 10 | server action work order › buat WO korektif (US-WO-02, US-WO-03 AC1-AC3) | P5 nomor 1: tenggat sebelum hari ini WIB ditolak; tepat hari ini diterima | Lulus | 3791 ms |
| PR 10 | server action work order › buat WO korektif (US-WO-02, US-WO-03 AC1-AC3) | deskripsi masalah kosong ditolak skema yang sama dengan form | Lulus | 477 ms |
| PR 10 | server action work order › tugaskan dan ganti teknisi (US-WO-03, MOD-08) | US-WO-03 AC3: menugaskan WO tanpa teknisi; audit dan notifikasi untuk teknisi | Lulus | 5741 ms |
| PR 10 | server action work order › tugaskan dan ganti teknisi (US-WO-03, MOD-08) | US-WO-03 AC3: mengganti teknisi WO Dikerjakan; teknisi baru menerima notifikasi | Lulus | 8666 ms |
| PR 10 | server action work order › tugaskan dan ganti teknisi (US-WO-03, MOD-08) | P5 nomor 3: teknisi yang sama ditolak; BR-12 berlaku untuk teknisi baru | Lulus | 6453 ms |
| PR 10 | server action work order › tugaskan dan ganti teknisi (US-WO-03, MOD-08) | WO yang sudah Selesai atau Dibatalkan tidak dapat diganti teknisinya | Lulus | 6163 ms |
| PR 10 | server action work order › mulai pekerjaan (US-WO-04 AC2, BR-11) | US-WO-04 AC2: Dikerjakan, waktu mulai tercatat, device tampil Maintenance, audit wo_start | Lulus | 7694 ms |
| PR 10 | server action work order › mulai pekerjaan (US-WO-04 AC2, BR-11) | WO tanpa teknisi tidak dapat dimulai, juga oleh Admin | Lulus | 3810 ms |
| PR 10 | server action work order › mulai pekerjaan (US-WO-04 AC2, BR-11) | mulai yang kedua ditolak karena WO sudah Dikerjakan | Lulus | 7207 ms |
| PR 10 | server action work order › mulai pekerjaan (US-WO-04 AC2, BR-11) | dua orang menekan Mulai bersamaan: tepat satu berhasil | Lulus | 5650 ms |
| PR 10 | server action work order › mulai pekerjaan (US-WO-04 AC2, BR-11) | P5 nomor 4: teknisi yang sudah dinonaktifkan tidak dapat memulai; Admin harus mengganti teknisi | Lulus | 4847 ms |
| PR 10 | server action work order › mulai pekerjaan (US-WO-04 AC2, BR-11) | US-WO-04 AC6: Teknisi lain ditolak di server; Admin boleh memulai WO teknisi mana pun | Lulus | 6691 ms |
| PR 10 | server action work order › checklist (KOM-37, P4, P5 nomor 5) | centang tersimpan langsung dengan pelaku dan waktunya; setiap centang tercatat di audit | Lulus | 7616 ms |
| PR 10 | server action work order › checklist (KOM-37, P4, P5 nomor 5) | centang yang sama dengan keadaan sekarang tidak menulis audit; lepas centang mengosongkan pelaku | Lulus | 11081 ms |
| PR 10 | server action work order › checklist (KOM-37, P4, P5 nomor 5) | P5 nomor 5: WO Terjadwal belum dapat dicentang | Lulus | 3925 ms |
| PR 10 | server action work order › checklist (KOM-37, P4, P5 nomor 5) | US-WO-04 AC6: Teknisi lain tidak dapat mencentang; item WO lain tidak ditemukan | Lulus | 13165 ms |
| PR 10 | server action work order › checklist (KOM-37, P4, P5 nomor 5) | P5 nomor 5: Admin yang mencentang tercatat sebagai pelaku | Lulus | 7382 ms |
| PR 10 | server action work order › selesaikan pekerjaan (US-WO-04 AC3-AC5, AC7) | US-WO-04 AC4: item belum dicentang ditolak; catatan kosong ditolak | Lulus | 11075 ms |
| PR 10 | server action work order › selesaikan pekerjaan (US-WO-04 AC3-AC5, AC7) | US-WO-04 AC3: Selesai dengan catatan dan waktu selesai; device kembali Aktif; audit wo_complete | Lulus | 13649 ms |
| PR 10 | server action work order › selesaikan pekerjaan (US-WO-04 AC3-AC5, AC7) | US-WO-04 AC5, BR-11: device tetap Maintenance selama masih ada WO Dikerjakan lain | Lulus | 16051 ms |
| PR 10 | server action work order › selesaikan pekerjaan (US-WO-04 AC3-AC5, AC7) | US-WO-02 AC2: WO tanpa checklist selesai cukup dengan catatan hasil | Lulus | 7291 ms |
| PR 10 | server action work order › selesaikan pekerjaan (US-WO-04 AC3-AC5, AC7) | US-WO-04 AC6: Teknisi lain tidak dapat menyelesaikan; WO Terjadwal tidak dapat diselesaikan | Lulus | 9960 ms |
| PR 10 | server action work order › selesaikan pekerjaan (US-WO-04 AC3-AC5, AC7) | US-WO-04 AC7, BR-09: WO preventif Selesai → tenggat plan = tenggat WO + interval, bukan tanggal selesai | Lulus | 9002 ms |
| PR 10 | server action work order › batalkan (US-WO-04 AC1, AC7, AC8; MOD-07) | alasan wajib | Lulus | 3196 ms |
| PR 10 | server action work order › batalkan (US-WO-04 AC1, AC7, AC8; MOD-07) | US-WO-04 AC8: batal WO Dikerjakan → device Aktif lagi; centang yang ada tetap tersimpan | Lulus | 11707 ms |
| PR 10 | server action work order › batalkan (US-WO-04 AC1, AC7, AC8; MOD-07) | US-WO-04 AC7, BR-09: WO preventif Dibatalkan juga memajukan tenggat plan | Lulus | 3872 ms |
| PR 10 | server action work order › batalkan (US-WO-04 AC1, AC7, AC8; MOD-07) | P5 nomor 7: BR-09 tetap berjalan walau plan sudah nonaktif | Lulus | 3886 ms |
| PR 10 | server action work order › batalkan (US-WO-04 AC1, AC7, AC8; MOD-07) | WO yang sudah Selesai tidak dapat dibatalkan | Lulus | 8219 ms |
| PR 10 | server action work order › hak akses (US-AUTH-03 AC1, PRD §5) | Viewer ditolak untuk semua action WO | Lulus | 6332 ms |
| PR 10 | server action work order › hak akses (US-AUTH-03 AC1, PRD §5) | Teknisi ditolak untuk buat, tugaskan, batalkan, dan panel dampak HAL-14 (khusus Admin) | Lulus | 4880 ms |
| PR 10 | server action work order › hak akses (US-AUTH-03 AC1, PRD §5) | tanpa login ditolak | Lulus | 1 ms |
| PR 10 | server action work order › hak akses (US-AUTH-03 AC1, PRD §5) | WO yang tidak ada menjawab tidak ditemukan | Lulus | 7278 ms |
| PR 10 | server action work order | US-IMP-02 AC1: panel dampak HAL-14 untuk device terpilih (ups-01 menyuplai 4 PDU-A) | Lulus | 1910 ms |
| PR 10 | server action work order | US-DEV-03 AC5: device dengan WO Dikerjakan dari action tidak dapat dipindah ke Stok | Lulus | 7115 ms |

### `tests/integration/work-order-queries.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 10 | query work order › HAL-13 daftar (US-WO-05 AC1, AC2; US-WO-06 AC4) | P6: WO terbuka dulu dengan tenggat terdekat (yang terlambat paling atas), lalu WO tertutup terbaru dulu | Lulus | 466 ms |
| PR 10 | query work order › HAL-13 daftar (US-WO-05 AC1, AC2; US-WO-06 AC4) | US-WO-06 AC4: cari nomor WO, judul, atau nama device; setiap kata harus cocok | Lulus | 2549 ms |
| PR 10 | query work order › HAL-13 daftar (US-WO-05 AC1, AC2; US-WO-06 AC4) | filter status, jenis, dan teknisi | Lulus | 3246 ms |
| PR 10 | query work order › HAL-13 daftar (US-WO-05 AC1, AC2; US-WO-06 AC4) | filter Belum ada teknisi: WO preventif crac-01 dari plan tanpa teknisi bawaan | Lulus | 460 ms |
| PR 10 | query work order › HAL-13 daftar (US-WO-05 AC1, AC2; US-WO-06 AC4) | BR-10: filter terlambat memakai tenggat sebelum hari ini WIB dan hanya WO terbuka | Lulus | 926 ms |
| PR 10 | query work order › HAL-13 daftar (US-WO-05 AC1, AC2; US-WO-06 AC4) | pilihan filter teknisi: teknisi yang pernah ditugaskan, urut nama | Lulus | 231 ms |
| PR 10 | query work order › HAL-15 detail (US-WO-06 AC1-AC3) | WO preventif Dikerjakan: plan asal, dibuat Sistem, checklist dengan pelaku centang | Lulus | 1401 ms |
| PR 10 | query work order › HAL-15 detail (US-WO-06 AC1-AC3) | US-WO-06 AC3: WO korektif dibuat Admin, dengan deskripsi masalah dan tanpa plan | Lulus | 696 ms |
| PR 10 | query work order › HAL-15 detail (US-WO-06 AC1-AC3) | WO Dibatalkan menyimpan alasannya; WO Selesai menyimpan catatan dan waktu selesai | Lulus | 1407 ms |
| PR 10 | query work order › HAL-15 detail (US-WO-06 AC1-AC3) | WO tanpa teknisi: teknisi kosong | Lulus | 696 ms |
| PR 10 | query work order › HAL-15 detail (US-WO-06 AC1-AC3) | US-WO-04 AC5: WO Dikerjakan lain untuk device yang sama disebut (MOD-07 tidak menulis device kembali Aktif) | Lulus | 1633 ms |
| PR 10 | query work order › HAL-15 detail (US-WO-06 AC1-AC3) | id yang tidak ada → null | Lulus | 233 ms |
| PR 10 | query work order › HAL-15 detail (US-WO-06 AC1-AC3) | MOD-08: semua Teknisi beserta keahlian dan status aktifnya | Lulus | 244 ms |
| PR 10 | query work order › HAL-03 Tugas saya (US-WO-05 AC3) | Rina: hanya WO terbuka miliknya, tenggat terdekat dulu, mengisi keempat kelompok di data demo | Lulus | 461 ms |
| PR 10 | query work order › HAL-03 Tugas saya (US-WO-05 AC3) | Joko: dua WO terbuka; WO tertutup dan WO milik teknisi lain tidak ikut | Lulus | 467 ms |
| PR 10 | query work order › HAL-03 Tugas saya (US-WO-05 AC3) | Viewer tidak punya tugas | Lulus | 463 ms |
| PR 10 | query work order › HAL-10 tab Maintenance (design.md HAL-10, bagian PR 10) | srv-db-01: WO Dikerjakan sebagai WO terbuka; riwayat WO tertutup tenggat terbaru dulu | Lulus | 462 ms |
| PR 10 | query work order › HAL-10 tab Maintenance (design.md HAL-10, bagian PR 10) | crac-02: WO Dibatalkan ikut riwayat | Lulus | 461 ms |
| PR 10 | query work order › HAL-10 tab Maintenance (design.md HAL-10, bagian PR 10) | device tanpa WO: kedua daftar kosong | Lulus | 465 ms |

## Unit (Vitest)

### `tests/unit/action-result.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 5 | hasil server action (tech.md §7) | ok dan fail berbentuk { ok } tanpa melempar error | Lulus | 2 ms |
| PR 5 | hasil server action (tech.md §7) | kolom datar memakai nama kolomnya; pesan pertama per kolom yang dipakai | Lulus | 5 ms |
| PR 5 | hasil server action (tech.md §7) | baris dalam daftar memakai path lengkap, sama dengan nama field form (portTemplates.1.name) | Lulus | 1 ms |

### `tests/unit/audit-diff.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 8 | auditDiff | aksi Buat: kolom Sebelum kosong, semua field ditandai berubah | Lulus | 3 ms |
| PR 8 | auditDiff | aksi Hapus: kolom Sesudah kosong | Lulus | 1 ms |
| PR 8 | auditDiff | aksi Ubah: field yang berubah di atas, lalu sisanya dalam urutan tetap | Lulus | 1 ms |
| PR 8 | auditDiff | nilai diformat: label enum, tanggal Indonesia, kosong menjadi tanda pisah | Lulus | 1 ms |
| PR 8 | auditDiff | satuan U, W, dan meter memakai format angka Indonesia | Lulus | 1 ms |
| PR 8 | auditDiff | id objek yang sudah dihapus tampil sebagai (sudah dihapus) | Lulus | 0 ms |
| PR 8 | auditDiff | field teknis disembunyikan: id, id port cable, data internal user | Lulus | 0 ms |
| PR 8 | auditDiff | user: peran dan keahlian berlabel; nonaktif tampil sebagai Status Nonaktif | Lulus | 0 ms |
| PR 8 | auditDiff | model: nama manufacturer langsung, id-nya tidak tampil dua kali; port template terbaca | Lulus | 1 ms |
| PR 8 | auditDiff | device: daftar port digabung koma | Lulus | 0 ms |
| PR 8 | auditDiff | work order: status dan tipe memakai label WO, bukan label device dan cable | Lulus | 0 ms |
| PR 8 | auditDiff | field yang belum dikenal tetap tampil dengan nama aslinya | Lulus | 0 ms |
| PR 9 | maintenance plan di audit (keputusan PR 9) | checklist tampil sebagai daftar dan status plan sebagai Aktif/Nonaktif | Lulus | 0 ms |
| PR 10 | work order di audit (keputusan PR 10, P4) | centang checklist tampil sebagai perubahan Checklist dengan tanda [x] | Lulus | 0 ms |
| PR 10 | work order di audit (keputusan PR 10, P4) | status dan jenis WO memakai label WO, bukan label device atau cable | Lulus | 0 ms |
| PR 8 | auditRefIds dan auditEntityHref | mengumpulkan id per jenis objek dari kedua sisi tanpa ganda | Lulus | 0 ms |
| PR 10 | auditRefIds dan auditEntityHref | tautan objek MOD-09 sesuai sitemap; maintenance plan ke HAL-18, WO ke HAL-15 | Lulus | 2 ms |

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

### `tests/unit/cable-messages.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 7 | pesan cable | port terpakai, label ganda, dan status device | Lulus | 2 ms |
| PR 7 | pesan cable | setiap masalah ditampilkan di kolom yang tepat | Lulus | 1 ms |
| PR 7 | pesan cable | pesan per kolom memakai masalah pertama untuk setiap kolom | Lulus | 0 ms |
| PR 7 | pesan cable | keterangan port tersembunyi di KOM-40 | Lulus | 18 ms |
| PR 7 | pesan cable | MOD-06 Lepas cable | Lulus | 0 ms |
| PR 7 | teks panel dampak (KOM-36) | judul, keterangan, via, dan label hasil | Lulus | 1 ms |
| PR 9 | teks panel dampak (KOM-36) | judul menyebut jumlah langsung bila ada device lewat device lain (tinjauan preview PR 9) | Lulus | 0 ms |
| PR 7 | teks panel dampak (KOM-36) | ringkasan kelompok power { down: 5, backup: 18 } | Lulus | 0 ms |
| PR 7 | teks panel dampak (KOM-36) | ringkasan kelompok power { down: 2, backup: 0 } | Lulus | 0 ms |
| PR 7 | teks panel dampak (KOM-36) | ringkasan kelompok data { down: 16, backup: 0 } | Lulus | 0 ms |
| PR 7 | teks panel dampak (KOM-36) | ringkasan kelompok data { down: 1, backup: 2 } | Lulus | 0 ms |
| PR 10 | teks panel dampak (KOM-36) | ringkasan menyebut device Maintenance penyebab jalur cadangan tidak andal (P1 PR 10) | Lulus | 0 ms |

### `tests/unit/cable-rules.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 7 | portKindsMatch (BR-06) | data ↔ data = true | Lulus | 2 ms |
| PR 7 | portKindsMatch (BR-06) | power_inlet ↔ power_outlet = true | Lulus | 0 ms |
| PR 7 | portKindsMatch (BR-06) | power_outlet ↔ power_inlet = true | Lulus | 0 ms |
| PR 7 | portKindsMatch (BR-06) | data ↔ power_inlet = false | Lulus | 0 ms |
| PR 7 | portKindsMatch (BR-06) | power_outlet ↔ data = false | Lulus | 0 ms |
| PR 7 | portKindsMatch (BR-06) | power_inlet ↔ power_inlet = false | Lulus | 0 ms |
| PR 7 | portKindsMatch (BR-06) | power_outlet ↔ power_outlet = false | Lulus | 0 ms |
| PR 7 | checkCableEnds | data ↔ data di dua device Aktif: sah (US-CAB-01 AC1) | Lulus | 1 ms |
| PR 7 | checkCableEnds | power outlet ↔ power inlet bertipe Power: sah, dari urutan mana pun | Lulus | 1 ms |
| PR 7 | checkCableEnds | port yang sudah tersambung ditolak dengan label cable-nya (AC2) | Lulus | 1 ms |
| PR 7 | checkCableEnds | port data ke port daya ditolak (AC3) | Lulus | 0 ms |
| PR 7 | checkCableEnds | inlet ke inlet dan outlet ke outlet ditolak (AC4) | Lulus | 0 ms |
| PR 7 | checkCableEnds | dua port di device yang sama ditolak (AC5) | Lulus | 0 ms |
| PR 7 | checkCableEnds | device Stok atau Pensiun ditolak; Maintenance (tersimpan Aktif) boleh (AC7) | Lulus | 0 ms |
| PR 7 | checkCableEnds | tipe cable harus cocok dengan jenis port (AC8) | Lulus | 0 ms |
| PR 7 | checkCableEnds | beberapa masalah dilaporkan sekaligus, urut Ujung A lalu Ujung B | Lulus | 0 ms |
| PR 7 | status dan tipe | canConnectDevice: hanya status tersimpan Aktif | Lulus | 0 ms |
| PR 7 | status dan tipe | cableTypeAllowed dan forcedCableType | Lulus | 0 ms |
| PR 7 | orientCable (T8) | power_outlet, power_inlet → A = ["power_outlet","power_inlet"] | Lulus | 0 ms |
| PR 7 | orientCable (T8) | power_inlet, power_outlet → A = ["power_outlet","power_inlet"] | Lulus | 0 ms |
| PR 7 | orientCable (T8) | data, data → A = ["data","data"] | Lulus | 0 ms |
| PR 7 | orientCable (T8) | power_inlet, power_inlet → A = ["power_inlet","power_inlet"] | Lulus | 0 ms |
| PR 7 | orientCable (T8) | cable data tidak ditukar walau port A uplink | Lulus | 0 ms |
| PR 7 | nextCableLabel (saran label, keputusan PR 7 P2) | dimulai dari C-0001 bila belum ada cable | Lulus | 0 ms |
| PR 7 | nextCableLabel (saran label, keputusan PR 7 P2) | angka terbesar + 1, celah tidak diisi | Lulus | 0 ms |
| PR 7 | nextCableLabel (saran label, keputusan PR 7 P2) | label di luar pola diabaikan; angka lebih dari empat digit tetap utuh | Lulus | 0 ms |
| PR 7 | compactPortNames (KOM-40) | nomor berurutan digabung menjadi rentang | Lulus | 1 ms |
| PR 7 | compactPortNames (KOM-40) | dua nomor berurutan ditulis keduanya; nama tanpa nomor apa adanya | Lulus | 0 ms |
| PR 7 | compactPortNames (KOM-40) | awalan berbeda tidak digabung; nol di depan tidak dianggap berurutan | Lulus | 0 ms |

### `tests/unit/cable-schemas.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 7 | cableSchema | isian lengkap sah; label dipangkas | Lulus | 4 ms |
| PR 7 | cableSchema | warna dan panjang opsional (null) | Lulus | 0 ms |
| PR 7 | cableSchema | port wajib dipilih dan kedua ujung harus berbeda | Lulus | 2 ms |
| PR 7 | cableSchema | label wajib | Lulus | 1 ms |
| PR 7 | cableSchema | tipe dan warna harus dari daftar | Lulus | 0 ms |
| PR 7 | cableSchema | panjang 0 ditolak | Lulus | 0 ms |
| PR 7 | cableSchema | panjang -1 ditolak | Lulus | 0 ms |
| PR 7 | cableSchema | panjang 10000 ditolak | Lulus | 0 ms |
| PR 7 | cableSchema | panjang 1.255 ditolak | Lulus | 1 ms |
| PR 7 | cableSchema | panjang dua desimal diterima | Lulus | 0 ms |
| PR 7 | skema ubah dan lepas | ubah memerlukan id dan aturan yang sama | Lulus | 1 ms |
| PR 7 | skema ubah dan lepas | lepas hanya memerlukan id | Lulus | 0 ms |

### `tests/unit/catalog-messages.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 5 | US-CAT-01 penolakan hapus manufacturer dan device function (BR-14) | AC2: manufacturer yang masih dipakai model menyebut jumlah model | Lulus | 19 ms |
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
| PR 5 | US-CAT-03 duplikat model | AC2: salinan tidak berbagi objek dengan model asal | Lulus | 1 ms |

### `tests/unit/catalog-schemas.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 5 | US-CAT-01 validasi manufacturer dan device function | nama di-trim; nama kosong ditolak dengan pesan | Lulus | 5 ms |
| PR 5 | US-CAT-01 validasi manufacturer dan device function | AC1: device function wajib memilih kategori IT atau Fasilitas | Lulus | 1 ms |
| PR 5 | US-CAT-02 validasi model | AC1: model dengan manufacturer, nama, tinggi, full-depth, dan daya tersimpan | Lulus | 3 ms |
| PR 5 | US-CAT-02 validasi model | AC1: tinggi 0 sampai 60U, bilangan bulat; 0U disimpan bukan full-depth | Lulus | 1 ms |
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

### `tests/unit/chain-impact.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 7 | cableGroup dan cableEdge (BR-06, BR-22, T8) | cable daya: sisi dari device outlet ke device inlet | Lulus | 2 ms |
| PR 7 | cableGroup dan cableEdge (BR-06, BR-22, T8) | cable daya tersimpan terbalik (inlet di kolom A) menghasilkan arah yang sama (R4) | Lulus | 0 ms |
| PR 7 | cableGroup dan cableEdge (BR-06, BR-22, T8) | cable data dengan uplink di ujung A: hulu = device ujung B | Lulus | 0 ms |
| PR 7 | cableGroup dan cableEdge (BR-06, BR-22, T8) | cable data dengan uplink di ujung B: hulu = device ujung A | Lulus | 0 ms |
| PR 7 | cableGroup dan cableEdge (BR-06, BR-22, T8) | cable data dengan kedua ujung uplink tidak punya arah (BR-22) | Lulus | 0 ms |
| PR 7 | cableGroup dan cableEdge (BR-06, BR-22, T8) | cable data tanpa uplink di kedua ujung tidak punya arah (BR-22) | Lulus | 0 ms |
| PR 7 | cableGroup dan cableEdge (BR-06, BR-22, T8) | jenis port tidak cocok tidak masuk kelompok mana pun | Lulus | 0 ms |
| PR 7 | cableGroup dan cableEdge (BR-06, BR-22, T8) | cable yang kedua ujungnya di device yang sama tidak menjadi sisi | Lulus | 0 ms |
| PR 7 | cableGroup dan cableEdge (BR-06, BR-22, T8) | impactEdges memisahkan sisi daya dan data | Lulus | 1 ms |
| PR 7 | chainImpact (BR-21) | device tanpa cable: tidak ada dampak | Lulus | 0 ms |
| PR 7 | chainImpact (BR-21) | PDU tunggal: server dengan satu PSU ikut mati | Lulus | 0 ms |
| PR 7 | chainImpact (BR-21) | server dua PSU ke PDU-A dan PDU-B: tetap menyala lewat jalur cadangan (US-IMP-03 AC1) | Lulus | 0 ms |
| PR 7 | chainImpact (BR-21) | server dua PSU ke PDU yang sama: ikut mati | Lulus | 0 ms |
| PR 7 | chainImpact (BR-21) | inlet yang tidak tersambung diabaikan (BR-21) | Lulus | 0 ms |
| PR 7 | chainImpact (BR-21) | UPS → dua PDU → server dua PSU: semuanya ikut mati (US-IMP-04 AC1) | Lulus | 0 ms |
| PR 7 | chainImpact (BR-21) | UPS → PDU-A saja: server dengan PSU2 di PDU-B tetap menyala, tidak diteruskan (AC2) | Lulus | 0 ms |
| PR 7 | chainImpact (BR-21) | rantai tiga tingkat: kedalaman dan via mengikuti device mati pertama | Lulus | 1 ms |
| PR 7 | chainImpact (BR-21) | backup berubah menjadi down saat sumber lain ikut mati belakangan, apa pun urutannya | Lulus | 0 ms |
| PR 7 | chainImpact (BR-21) | device yang terdampak dari beberapa jalur hanya muncul sekali (US-IMP-04 AC3) | Lulus | 1 ms |
| PR 7 | chainImpact (BR-21) | device yang menyuplai root (hulu) tidak termasuk dampak | Lulus | 0 ms |
| PR 7 | chainImpact (BR-21) | siklus cable salah catat tidak membuat loop dan root tidak muncul di hasil | Lulus | 0 ms |
| PR 7 | chainImpact (BR-21) | siklus tanpa root: kedua device saling menjadi cadangan | Lulus | 0 ms |
| PR 7 | chainImpact (BR-21) › data lewat port uplink (US-IMP-05) | core → 4 ToR → 12 server: semuanya ikut terputus (US-IMP-05 AC1) | Lulus | 1 ms |
| PR 7 | chainImpact (BR-21) › data lewat port uplink (US-IMP-05) | ToR: hanya server di bawahnya; core (hulu) tidak termasuk | Lulus | 0 ms |
| PR 7 | chainImpact (BR-21) › data lewat port uplink (US-IMP-05) | server dengan dua uplink ke dua ToR berbeda: tetap terhubung lewat jalur cadangan | Lulus | 0 ms |
| PR 7 | chainImpact (BR-21) › data lewat port uplink (US-IMP-05) | cable tanpa arah tidak diteruskan (US-IMP-05 AC3) | Lulus | 0 ms |
| PR 7 | chainImpact (BR-21) › data lewat port uplink (US-IMP-05) | hasil sama dari ujung A atau B (US-IMP-01 AC3) | Lulus | 0 ms |
| PR 7 | chainImpact (BR-21) › data lewat port uplink (US-IMP-05) | cable daya tidak dipakai untuk kelompok data, dan sebaliknya | Lulus | 0 ms |
| PR 7 | impactPanel (KOM-36) | device tanpa cable: total 0 dan tanpa kelompok (US-IMP-01 AC2) | Lulus | 0 ms |
| PR 7 | impactPanel (KOM-36) | server: kelompok Data lalu Daya, hulu tanpa label (wireframe srv-db-01) | Lulus | 11 ms |
| PR 7 | impactPanel (KOM-36) | PDU: setiap server hilir diberi label jalur cadangan atau ikut mati (US-IMP-03) | Lulus | 1 ms |
| PR 7 | impactPanel (KOM-36) | UPS: device tidak langsung tampil di bawah penyuplainya dengan via (US-IMP-04 AC1) | Lulus | 0 ms |
| PR 9 | impactPanel (KOM-36) | ringkasan: jumlah device langsung dan jumlah per label (tinjauan preview PR 9) | Lulus | 0 ms |
| PR 7 | impactPanel (KOM-36) | satu device lewat dua cable tampil sekali dengan dua pasangan port | Lulus | 0 ms |
| PR 7 | impactPanel (KOM-36) | cable data tanpa arah tampil langsung tanpa label (US-IMP-05 AC3) | Lulus | 0 ms |
| PR 7 | impactPanel (KOM-36) | jumlah judul menghitung device unik di kedua kelompok | Lulus | 0 ms |
| PR 7 | impactPanel (KOM-36) | core: ToR langsung dan server di bawahnya lewat ToR (US-IMP-05 AC1) | Lulus | 0 ms |
| PR 10 | jalur cadangan yang device-nya sedang Maintenance (keputusan PR 10, P1) | daya: ups-02 Maintenance → server di belakang PDU-A diberi label baru dengan penyebabnya | Lulus | 0 ms |
| PR 10 | jalur cadangan yang device-nya sedang Maintenance (keputusan PR 10, P1) | device Maintenance di luar jalur cadangan tidak mengubah hasil | Lulus | 0 ms |
| PR 10 | jalur cadangan yang device-nya sedang Maintenance (keputusan PR 10, P1) | root yang sedang Maintenance dan device yang dirinya sendiri Maintenance diabaikan | Lulus | 0 ms |
| PR 10 | jalur cadangan yang device-nya sedang Maintenance (keputusan PR 10, P1) | device dengan jalur lain yang tidak Maintenance tetap menyala | Lulus | 0 ms |
| PR 10 | jalur cadangan yang device-nya sedang Maintenance (keputusan PR 10, P1) | dua device Maintenance yang hanya bersama-sama memutus jalur disebut keduanya | Lulus | 0 ms |
| PR 10 | jalur cadangan yang device-nya sedang Maintenance (keputusan PR 10, P1) | data: uplink cadangan ke ToR yang sedang Maintenance | Lulus | 0 ms |
| PR 10 | jalur cadangan yang device-nya sedang Maintenance (keputusan PR 10, P1) | panel: label, jumlah per label, dan penyebab beserta nomor WO | Lulus | 0 ms |

### `tests/unit/cron-route.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 1 | isAuthorizedCron | menolak bila CRON_SECRET belum diisi, walau header ada | Lulus | 2 ms |
| PR 1 | isAuthorizedCron | menolak tanpa header | Lulus | 0 ms |
| PR 1 | isAuthorizedCron | menolak secret salah atau tanpa awalan Bearer | Lulus | 1 ms |
| PR 1 | isAuthorizedCron | menerima header yang benar | Lulus | 0 ms |
| PR 11 | GET /api/cron/daily | 401 tanpa header Authorization, tanpa menjalankan cron | Lulus | 22 ms |
| PR 11 | GET /api/cron/daily | 401 bila CRON_SECRET belum diisi di server | Lulus | 1 ms |
| PR 1 | GET /api/cron/daily | 401 dengan secret salah | Lulus | 1 ms |
| PR 11 | GET /api/cron/daily | 200 dengan secret benar: cron dijalankan dengan hari ini WIB dan pemicu jadwal | Lulus | 5 ms |
| PR 11 | GET /api/cron/daily | 500 bila ada langkah yang gagal, agar tampil di log Vercel | Lulus | 2 ms |

### `tests/unit/cron-rules.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 11 | BR-18: konstanta jadwal | WO preventif 7 hari sebelum tenggat, pengingat 3 hari | Lulus | 3 ms |
| PR 11 | BR-18: konstanta jadwal | batas melewati akhir bulan dan akhir tahun | Lulus | 1 ms |
| PR 11 | US-WO-01: plan yang dibuatkan WO preventif | tenggat 8 hari: false | Lulus | 0 ms |
| PR 11 | US-WO-01: plan yang dibuatkan WO preventif | tenggat 7 hari: true | Lulus | 0 ms |
| PR 11 | US-WO-01: plan yang dibuatkan WO preventif | tenggat 3 hari: true | Lulus | 0 ms |
| PR 11 | US-WO-01: plan yang dibuatkan WO preventif | tenggat 0 hari: true | Lulus | 0 ms |
| PR 11 | US-WO-01: plan yang dibuatkan WO preventif | tenggat -1 hari: true | Lulus | 0 ms |
| PR 11 | US-WO-01: plan yang dibuatkan WO preventif | tenggat -30 hari: true | Lulus | 0 ms |
| PR 11 | US-WO-01: plan yang dibuatkan WO preventif | AC3, BR-08: plan yang sudah punya WO terbuka dilewati | Lulus | 1 ms |
| PR 11 | US-WO-01: plan yang dibuatkan WO preventif | US-MP-01 AC3: plan nonaktif tidak menghasilkan WO | Lulus | 0 ms |
| PR 11 | US-NOTIF-01 AC2: pengingat tenggat ke teknisi | tenggat 4 hari: false | Lulus | 0 ms |
| PR 11 | US-NOTIF-01 AC2: pengingat tenggat ke teknisi | tenggat 3 hari: true | Lulus | 0 ms |
| PR 11 | US-NOTIF-01 AC2: pengingat tenggat ke teknisi | tenggat 1 hari: true | Lulus | 0 ms |
| PR 11 | US-NOTIF-01 AC2: pengingat tenggat ke teknisi | tenggat 0 hari: true | Lulus | 0 ms |
| PR 11 | US-NOTIF-01 AC2: pengingat tenggat ke teknisi | tenggat -2 hari: true | Lulus | 0 ms |
| PR 11 | US-NOTIF-01 AC2: pengingat tenggat ke teknisi | WO Dikerjakan juga diingatkan; WO Selesai dan Dibatalkan tidak | Lulus | 0 ms |
| PR 11 | US-NOTIF-01 AC2: pengingat tenggat ke teknisi | WO tanpa teknisi tidak punya penerima pengingat | Lulus | 0 ms |
| PR 11 | US-NOTIF-01 AC2: pengingat tenggat ke teknisi | WO korektif juga diingatkan | Lulus | 0 ms |
| PR 11 | US-NOTIF-02 AC2 (BR-10): WO terlambat | hari tenggat itu sendiri belum terlambat; kemarin sudah | Lulus | 0 ms |
| PR 11 | US-NOTIF-02 AC2 (BR-10): WO terlambat | WO tertutup tidak terlambat | Lulus | 0 ms |
| PR 11 | US-NOTIF-02 AC1 (P3 = A): WO belum punya teknisi | WO preventif Terjadwal tanpa teknisi | Lulus | 0 ms |
| PR 11 | US-NOTIF-02 AC1 (P3 = A): WO belum punya teknisi | bukan untuk WO yang sudah punya teknisi, WO korektif, atau WO tertutup | Lulus | 0 ms |
| PR 11 | BR-13: hari ini cron dihitung di WIB | Vercel memicu 00.00-00.59 UTC = 07.00-07.59 WIB tanggal yang sama | Lulus | 1 ms |
| PR 11 | BR-13: hari ini cron dihitung di WIB | tombol ditekan 00.30 WIB (17.30 UTC kemarin) memakai tanggal WIB | Lulus | 0 ms |
| PR 11 | BR-13: hari ini cron dihitung di WIB | pukul 23.59 WIB masih tanggal yang sama | Lulus | 0 ms |
| PR 11 | BR-13: hari ini cron dihitung di WIB | malam tahun baru: 31 Des 17.00 UTC = 1 Jan WIB | Lulus | 0 ms |
| PR 11 | ringkasan eksekusi (cron_runs) | ringkasan kosong menyimpan pemicu dan pelaku | Lulus | 1 ms |
| PR 11 | ringkasan eksekusi (cron_runs) | jumlah semua notifikasi | Lulus | 0 ms |

### `tests/unit/dates.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 6 | tanggal WIB (T9, BR-13) | BR-13: hari ini dihitung di WIB, bukan UTC (23.30 UTC tanggal 3 = tanggal 4 WIB) | Lulus | 25 ms |
| PR 6 | tanggal WIB (T9, BR-13) | BR-13: pergantian tahun di WIB | Lulus | 1 ms |
| PR 6 | tanggal WIB (T9, BR-13) | isIsoDate menerima YYYY-MM-DD yang ada dan menolak tanggal yang tidak ada | Lulus | 2 ms |
| PR 6 | tanggal WIB (T9, BR-13) | addDays melewati akhir bulan dan tahun; boleh negatif | Lulus | 1 ms |
| PR 6 | tanggal WIB (T9, BR-13) | BR-09: interval hari, minggu, dan bulan | Lulus | 1 ms |
| PR 6 | tanggal WIB (T9, BR-13) | BR-09: 31 Jan + 1 bulan = 28 Feb, atau 29 Feb pada tahun kabisat | Lulus | 0 ms |
| PR 6 | US-DEV-04 penanda garansi (warrantyState) | AC2: akhir garansi kosong → tanpa penanda | Lulus | 0 ms |
| PR 6 | US-DEV-04 penanda garansi (warrantyState) | AC2: sudah lewat (sebelum hari ini) → Garansi habis | Lulus | 0 ms |
| PR 6 | US-DEV-04 penanda garansi (warrantyState) | AC2: hari ini sampai 30 hari lagi → Garansi segera habis | Lulus | 1 ms |
| PR 6 | US-DEV-04 penanda garansi (warrantyState) | AC2: 31 hari lagi atau lebih → tanpa penanda (ok) | Lulus | 0 ms |
| PR 8 | rentang tanggal WIB untuk filter audit log (US-AUD-01 AC2, T9) | Dari = 00.00 WIB tanggal itu; Sampai = 00.00 WIB hari berikutnya (eksklusif) | Lulus | 0 ms |
| PR 8 | rentang tanggal WIB untuk filter audit log (US-AUD-01 AC2, T9) | catatan 23.59 WIB tanggal akhir ikut, 00.00 WIB hari berikutnya tidak | Lulus | 0 ms |
| PR 8 | rentang tanggal WIB untuk filter audit log (US-AUD-01 AC2, T9) | Sampai di akhir tahun melewati pergantian tahun; kosong = tanpa batas | Lulus | 1 ms |
| PR 9 | tenggat saat maintenance plan diaktifkan kembali (keputusan PR 9, P4) | tenggat yang belum lewat atau tepat hari ini tidak dimajukan | Lulus | 0 ms |
| PR 9 | tenggat saat maintenance plan diaktifkan kembali (keputusan PR 9, P4) | lewat satu hari dimajukan satu interval (hari, minggu, bulan) | Lulus | 0 ms |
| PR 9 | tenggat saat maintenance plan diaktifkan kembali (keputusan PR 9, P4) | dimajukan berkali-kali sampai tidak sebelum hari ini; boleh jatuh tepat hari ini | Lulus | 3 ms |
| PR 9 | tenggat saat maintenance plan diaktifkan kembali (keputusan PR 9, P4) | kelipatan dari tenggat lama: tanggal 31 tidak bergeser, termasuk tahun kabisat | Lulus | 1 ms |
| PR 9 | tenggat saat maintenance plan diaktifkan kembali (keputusan PR 9, P4) | lewat bertahun-tahun dengan interval harian tetap selesai | Lulus | 45 ms |
| PR 11 | daysBetween (pengingat notifikasi, PR 11) | selisih hari kalender, melewati akhir bulan dan tahun, boleh negatif | Lulus | 1 ms |

### `tests/unit/device-messages.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 6 | pesan posisi di form device (design.md §6.2, KOM-33) | US-DEV-02 AC2: tabrakan menyebut rentang U dan device yang bertabrakan | Lulus | 2 ms |
| PR 6 | pesan posisi di form device (design.md §6.2, KOM-33) | US-DEV-02 AC2: beberapa device disebut semua; 1U ditulis satu nomor | Lulus | 0 ms |
| PR 6 | pesan posisi di form device (design.md §6.2, KOM-33) | US-DEV-02 AC5: melebihi tinggi rack menyebut posisi tertinggi yang masih muat | Lulus | 16 ms |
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
| PR 6 | US-DEV-03 penempatan per status (BR-05) | AC2: Stok dan Pensiun tidak punya penempatan | Lulus | 3 ms |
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
| PR 6 | US-DEV-01 validasi device (PRD Lampiran C) | AC1: field wajib terisi → lolos; nama di-trim | Lulus | 4 ms |
| PR 6 | US-DEV-01 validasi device (PRD Lampiran C) | AC1: nama, model, dan device function wajib | Lulus | 1 ms |
| PR 6 | US-DEV-01 validasi device (PRD Lampiran C) | AC3, AC5: serial, vendor, dan tanggal opsional; kosong disimpan null | Lulus | 0 ms |
| PR 6 | US-DEV-01 validasi device (PRD Lampiran C) | AC5: tanggal harus YYYY-MM-DD yang ada | Lulus | 3 ms |
| PR 6 | US-DEV-01 validasi device (PRD Lampiran C) | AC4: asset tag tidak diterima skema mana pun (diisi sistem) | Lulus | 2 ms |
| PR 6 | US-DEV-01 validasi device (PRD Lampiran C) | model tidak dapat diubah: skema ubah tidak membawa model | Lulus | 0 ms |
| PR 6 | US-DEV-03 penempatan menurut status (BR-05) | AC1: status hanya Stok, Aktif, atau Pensiun; Maintenance tidak dapat dipilih (AC4) | Lulus | 0 ms |
| PR 6 | US-DEV-03 penempatan menurut status (BR-05) | BR-05: Aktif wajib punya room | Lulus | 0 ms |
| PR 6 | US-DEV-03 penempatan menurut status (BR-05) | US-DEV-02 AC8: Aktif tanpa rack boleh | Lulus | 1 ms |
| PR 6 | US-DEV-03 penempatan menurut status (BR-05) | AC2: Stok atau Pensiun dengan penempatan ditolak | Lulus | 1 ms |
| PR 6 | US-DEV-03 penempatan menurut status (BR-05) | AC2: Stok tanpa penempatan lolos | Lulus | 0 ms |
| PR 6 | US-DEV-03 penempatan menurut status (BR-05) | posisi U bilangan bulat minimal U1 | Lulus | 0 ms |
| PR 6 | US-DEV-03 penempatan menurut status (BR-05) | AC3: pindah status dari detail hanya ke Stok atau Pensiun | Lulus | 0 ms |

### `tests/unit/device-status.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 4 | status device yang ditampilkan (BR-11, T14) | BR-11: Aktif dengan WO Dikerjakan → Maintenance | Lulus | 2 ms |
| PR 4 | status device yang ditampilkan (BR-11, T14) | BR-11: Aktif tanpa WO Dikerjakan → Aktif | Lulus | 0 ms |
| PR 4 | status device yang ditampilkan (BR-11, T14) | BR-11: stock tetap, walau ada WO Dikerjakan | Lulus | 0 ms |
| PR 4 | status device yang ditampilkan (BR-11, T14) | BR-11: retired tetap, walau ada WO Dikerjakan | Lulus | 0 ms |

### `tests/unit/document-index.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | indeks dokumen (DOKUMEN.md) | setiap berkas .md di repo tercatat di DOKUMEN.md | Lulus | 13 ms |
| PR 3 | indeks dokumen (DOKUMEN.md) | setiap berkas .md yang disebut DOKUMEN.md benar-benar ada | Lulus | 7 ms |

### `tests/unit/format.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 4 | format angka Indonesia (design.md §6.5) | titik untuk ribuan, koma untuk desimal | Lulus | 2 ms |
| PR 4 | format angka Indonesia (design.md §6.5) | satuan watt, U, dan persen | Lulus | 0 ms |
| PR 4 | format angka Indonesia (design.md §6.5) | nomor U tanpa nol di depan, rentang U12-U13 | Lulus | 0 ms |
| PR 5 | format angka Indonesia (design.md §6.5) | tinggi dan kedalaman model (HAL-23, HAL-24) | Lulus | 0 ms |
| PR 4 | format angka Indonesia (design.md §6.5) | isian angka "5250" → 5250 | Lulus | 0 ms |
| PR 4 | format angka Indonesia (design.md §6.5) | isian angka "5.250" → 5250 | Lulus | 0 ms |
| PR 4 | format angka Indonesia (design.md §6.5) | isian angka "12.500" → 12500 | Lulus | 0 ms |
| PR 4 | format angka Indonesia (design.md §6.5) | isian angka "1,5" → 1.5 | Lulus | 0 ms |
| PR 4 | format angka Indonesia (design.md §6.5) | isian angka "1.5" → 1.5 | Lulus | 1 ms |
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
| PR 8 | waktu kejadian dalam WIB (design.md §6.5, audit log) | timestamptz UTC ditampilkan dalam WIB: 01.12 UTC = 08.12 WIB | Lulus | 0 ms |
| PR 8 | waktu kejadian dalam WIB (design.md §6.5, audit log) | 17.30 UTC sudah berganti tanggal di WIB; jam memakai 00, bukan 24 | Lulus | 0 ms |
| PR 9 | interval maintenance plan (design.md HAL-16) | setiap 3 bulan, setiap 2 minggu, setiap 14 hari | Lulus | 0 ms |
| PR 4 | waktu relatif notifikasi (design.md §6.5) | selisih 0 ms: baru saja | Lulus | 0 ms |
| PR 4 | waktu relatif notifikasi (design.md §6.5) | selisih 59000 ms: baru saja | Lulus | 0 ms |
| PR 4 | waktu relatif notifikasi (design.md §6.5) | selisih 60000 ms: 1 menit lalu | Lulus | 0 ms |
| PR 4 | waktu relatif notifikasi (design.md §6.5) | selisih 3540000 ms: 59 menit lalu | Lulus | 0 ms |
| PR 4 | waktu relatif notifikasi (design.md §6.5) | selisih 3600000 ms: 1 jam lalu | Lulus | 0 ms |
| PR 4 | waktu relatif notifikasi (design.md §6.5) | selisih 11100000 ms: 3 jam lalu | Lulus | 0 ms |
| PR 4 | waktu relatif notifikasi (design.md §6.5) | selisih 86400000 ms: 1 hari lalu | Lulus | 0 ms |
| PR 4 | waktu relatif notifikasi (design.md §6.5) | selisih 518400000 ms: 6 hari lalu | Lulus | 0 ms |
| PR 11 | waktu relatif notifikasi (design.md §6.5) | 7 hari atau lebih menjadi tanggal WIB | Lulus | 0 ms |
| PR 11 | waktu relatif notifikasi (design.md §6.5) | waktu sedikit di depan (jam server berbeda) dianggap baru saja | Lulus | 0 ms |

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
| PR 3 | label enum bahasa Indonesia | warna cable: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | satuan interval: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | jenis WO: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | status WO: setiap nilai punya label, tanpa label berlebih | Lulus | 1 ms |
| PR 3 | label enum bahasa Indonesia | jenis notifikasi: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | aksi audit: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | jenis objek audit: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | teks sesuai design.md dan PRD | Lulus | 0 ms |

### `tests/unit/list-params.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 5 | parameter halaman daftar (TPL-01, design.md §6.1) | cari di-trim; halaman bukan bilangan bulat positif → 1 | Lulus | 3 ms |
| PR 5 | parameter halaman daftar (TPL-01, design.md §6.1) | 25 baris per halaman; halaman di luar jumlah → halaman terakhir | Lulus | 0 ms |
| PR 5 | parameter halaman daftar (TPL-01, design.md §6.1) | keterangan "Menampilkan 1-25 dari 87 model" | Lulus | 20 ms |
| PR 5 | parameter halaman daftar (TPL-01, design.md §6.1) | URL daftar hanya memuat parameter yang terisi; halaman 1 tidak ditulis | Lulus | 1 ms |
| PR 5 | parameter halaman daftar (TPL-01, design.md §6.1) | % dan _ dari user dibaca sebagai huruf biasa saat mencari | Lulus | 0 ms |

### `tests/unit/location-messages.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 4 | kalimat isi lokasi | menggabungkan bagian dengan 'dan' dan membuang bagian nol | Lulus | 19 ms |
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
| PR 4 | US-RAK-01 validasi rack | AC1: tinggi bawaan 42U | Lulus | 3 ms |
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
| PR 4 | US-RAK-03 kapasitas daya rack (opsional) | AC1: kapasitas 12.5 ditolak | Lulus | 1 ms |
| PR 4 | US-RAK-03 kapasitas daya rack (opsional) | AC1: kapasitas NaN ditolak | Lulus | 0 ms |

### `tests/unit/no-raw-colors.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 1 | tidak ada warna atau ukuran di luar token | ada berkas yang diperiksa | Lulus | 2 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\audit-log\page.tsx | Lulus | 3 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\cables\new\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\cables\page.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\cables\[id]\edit\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\dashboard\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\device-functions\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\devices\load.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\devices\new\page.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\devices\page.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\devices\[id]\edit\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\devices\[id]\page.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\layout.tsx | Lulus | 2 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\locations\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\maintenance-plans\load.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\maintenance-plans\new\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\maintenance-plans\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\maintenance-plans\[id]\edit\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\maintenance-plans\[id]\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\manufacturers\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\models\load.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\models\new\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\models\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\models\[id]\edit\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\models\[id]\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\my-tasks\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\notifications\mark-all-button.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\notifications\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\racks\[id]\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\search\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\users\new\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\users\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\users\[id]\edit\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\work-orders\load.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\work-orders\new\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\work-orders\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(app)\work-orders\[id]\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(auth)\login\login-form.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\(auth)\login\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\a\[assetTag]\not-found.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\a\[assetTag]\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\api\auth\[...all]\route.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\api\cron\daily\route.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\api\qr\[assetTag]\route.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\dev\components\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\forbidden.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\layout.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\not-found.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\_showcase\catalog-showcase.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\_showcase\interactive-showcase.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\app\_showcase\showcase.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\audit-compare.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\audit-table.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\bottom-nav.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\cable-actions.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\cable-color.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\cable-form.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\catalog-forms.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\catalog-manager.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\checklist-editor.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\confirm-dialog.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\cron-run-button.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\device-actions.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\device-form.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\device-label.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\device-plans.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\device-port-table.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\device-status-badge.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\device-work-orders.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\form-dialog.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\global-search.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\impact-panel.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\location-buttons.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\location-card.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\location-forms.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\location-manager.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\location-tree.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\logo.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\message-page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\mobile-menu.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\model-form.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\nav-icons.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\nav-list.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\notification-bell.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\notification-context.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\notification-item.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\overdue-badge.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\page-header.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\plan-actions.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\plan-form.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\plan-status.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\port-picker.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\port-template-editor.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\rack-elevation.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\rack-summary.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\reset-password-dialog.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\search-box.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\sidebar.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\use-action-submit.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\use-unsaved-guard.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\user-actions.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\user-form.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\user-menu.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\user-status-badge.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\warranty-badge.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\wo-actions.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\wo-card.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\wo-checklist.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\wo-form.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\wo-origin.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\sirama\wo-status-badge.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\badge.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\breadcrumb.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\button.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\checkbox.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\collapsible.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\combobox.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\data-table-row.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\data-table.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\date-input.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\dialog.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\dropdown-menu.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\empty-state.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\filter-bar.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\form-field.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\input.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\notice.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\number-input.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\password-input.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\progress.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\segmented-control.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\sheet.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\tabs.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\textarea.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\toast.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\components\ui\tooltip.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\audit-diff.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\cable-messages.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\cable-rules.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\catalog-messages.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\catalog-rules.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\chain-impact.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\cron-rules.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\dates.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\device-messages.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\device-rules.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\device-status.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\enums.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\identifiers.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\location-messages.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\notification-messages.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\plan-messages.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\plan-rules.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\port-pattern.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\power-estimate.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\qr-label.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\rack-elevation.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\rack-placement.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\roles.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\schemas\cables.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\schemas\catalog.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\schemas\devices.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\schemas\locations.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\schemas\notifications.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\schemas\plans.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\schemas\users.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\schemas\work-orders.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\search.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\user-messages.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\user-rules.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\work-order-messages.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\domain\work-order-rules.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\lib\format.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\lib\function-colors.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\lib\labels.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\lib\list-params.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\lib\use-stored-value.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\lib\utils.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\proxy.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\actions\auth.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\actions\cables.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\actions\catalog.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\actions\cron.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\actions\devices.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\actions\locations.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\actions\mutation.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\actions\notifications.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\actions\plans.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\actions\result.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\actions\search.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\actions\users.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\actions\work-orders.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\audit.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\auth.ts | Lulus | 4 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\authz-constants.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\authz.ts | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\base-url.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\counters.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\cron\auth.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\cron\daily.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\client.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\errors.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\auth.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\catalog.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\columns.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\enums.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\index.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\inventory.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\locations.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\maintenance.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\db\schema\system.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\devices.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\notifications.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\qr.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\queries\audit.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\queries\cables.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\queries\catalog.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\queries\devices.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\queries\locations.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\queries\notifications.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\queries\plans.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\queries\search.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\queries\users.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\queries\work-orders.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\sign-in.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src\server\work-orders.ts | Lulus | 0 ms |

### `tests/unit/notification-messages.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 11 | HAL-05: kalimat per jenis | penugasan | Lulus | 2 ms |
| PR 11 | HAL-05: kalimat per jenis | WO tanpa teknisi | Lulus | 0 ms |
| PR 11 | HAL-05: kalimat per jenis | terlambat menyebut tenggat | Lulus | 0 ms |
| PR 11 | HAL-05: kalimat per jenis | nomor WO dipisah agar dirender Geist Mono | Lulus | 3 ms |
| PR 11 | HAL-05: pengingat dihitung dari tanggal notifikasi dibuat (P4) | dibuat 2026-10-08T00:00:00Z | Lulus | 0 ms |
| PR 11 | HAL-05: pengingat dihitung dari tanggal notifikasi dibuat (P4) | dibuat 2026-10-10T00:00:00Z | Lulus | 0 ms |
| PR 11 | HAL-05: pengingat dihitung dari tanggal notifikasi dibuat (P4) | dibuat 2026-10-11T00:00:00Z | Lulus | 0 ms |
| PR 11 | HAL-05: pengingat dihitung dari tanggal notifikasi dibuat (P4) | dibuat 2026-10-13T00:00:00Z | Lulus | 0 ms |
| PR 11 | HAL-05: pengingat dihitung dari tanggal notifikasi dibuat (P4) | BR-13: tanggal notifikasi dibaca di WIB (23.30 WIB vs 00.30 WIB) | Lulus | 1 ms |
| PR 11 | US-NOTIF-03 AC2: tujuan klik | HAL-15 WO terkait; WO tanpa teknisi langsung membuka MOD-08 | Lulus | 0 ms |
| PR 11 | US-NOTIF-03 AC1: angka lonceng | angka di atas 99 ditulis 99+ | Lulus | 0 ms |
| PR 11 | US-NOTIF-03 AC1: angka lonceng | keterangan untuk pembaca layar | Lulus | 0 ms |
| PR 11 | HAL-13: jadwal otomatis (P2) | toast menyebut jumlah WO dan notifikasi baru | Lulus | 0 ms |
| PR 11 | HAL-13: jadwal otomatis (P2) | keterangan eksekusi terakhir: belum pernah, berhasil, gagal, sedang berjalan | Lulus | 0 ms |

### `tests/unit/plan-messages.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 9 | MOD-06 maintenance plan | nonaktifkan: WO terbuka disebut bila ada, tidak disebut bila tidak ada (US-MP-01 AC3) | Lulus | 2 ms |
| PR 9 | MOD-06 maintenance plan | aktifkan: menyebut tenggat berikutnya, atau tenggat lama dan baru bila dimajukan (P4) | Lulus | 0 ms |
| PR 9 | MOD-06 maintenance plan | aktifkan ditolak untuk device Pensiun (BR-16): menyebut device dan statusnya | Lulus | 0 ms |
| PR 9 | MOD-06 maintenance plan | hapus: jumlah item checklist; varian informasi BR-14 dengan saran menonaktifkan | Lulus | 0 ms |
| PR 9 | keterangan pilihan HAL-17 (design.md §6.2) | device dan teknisi yang disembunyikan, dan kategori device | Lulus | 0 ms |
| PR 9 | keterangan pilihan HAL-17 (design.md §6.2) | BR-12 ditolak server: menyebut nama teknisi dan solusinya | Lulus | 0 ms |

### `tests/unit/plan-rules.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 9 | BR-12: teknisi bawaan sesuai keahlian (US-MP-01 AC5) | keahlian it untuk device kategori it → true | Lulus | 1 ms |
| PR 9 | BR-12: teknisi bawaan sesuai keahlian (US-MP-01 AC5) | keahlian facility untuk device kategori facility → true | Lulus | 0 ms |
| PR 9 | BR-12: teknisi bawaan sesuai keahlian (US-MP-01 AC5) | keahlian both untuk device kategori it → true | Lulus | 0 ms |
| PR 9 | BR-12: teknisi bawaan sesuai keahlian (US-MP-01 AC5) | keahlian both untuk device kategori facility → true | Lulus | 0 ms |
| PR 9 | BR-12: teknisi bawaan sesuai keahlian (US-MP-01 AC5) | keahlian it untuk device kategori facility → false | Lulus | 0 ms |
| PR 9 | BR-12: teknisi bawaan sesuai keahlian (US-MP-01 AC5) | keahlian facility untuk device kategori it → false | Lulus | 0 ms |
| PR 9 | BR-12: teknisi bawaan sesuai keahlian (US-MP-01 AC5) | BR-12: teknisi nonaktif tidak dapat ditugaskan walau keahliannya cocok | Lulus | 0 ms |
| PR 9 | BR-12: teknisi bawaan sesuai keahlian (US-MP-01 AC5) | BR-12: Admin dan Viewer bukan teknisi, jadi tidak dapat ditugaskan | Lulus | 0 ms |
| PR 9 | BR-12: teknisi bawaan sesuai keahlian (US-MP-01 AC5) | pilihan teknisi: hanya yang memenuhi BR-12; teknisi aktif yang keahliannya tidak cocok dihitung, yang nonaktif tidak | Lulus | 1 ms |
| PR 9 | BR-16: maintenance plan hanya untuk device Aktif atau Maintenance (US-MP-01 AC2) | status tersimpan active → true | Lulus | 0 ms |
| PR 9 | BR-16: maintenance plan hanya untuk device Aktif atau Maintenance (US-MP-01 AC2) | status tersimpan stock → false | Lulus | 0 ms |
| PR 9 | BR-16: maintenance plan hanya untuk device Aktif atau Maintenance (US-MP-01 AC2) | status tersimpan retired → false | Lulus | 0 ms |
| PR 9 | tenggat di HAL-17 (keputusan PR 9, P2 dan P3) | P3: tenggat plan baru sebelum hari ini ditolak | Lulus | 0 ms |
| PR 9 | tenggat di HAL-17 (keputusan PR 9, P2 dan P3) | P3: tenggat tepat hari ini dan sesudahnya diterima (BR-10: hari ini belum terlambat) | Lulus | 0 ms |
| PR 9 | tenggat di HAL-17 (keputusan PR 9, P2 dan P3) | P3: tenggat lama yang sudah lewat tetap boleh disimpan bila tidak diubah | Lulus | 0 ms |
| PR 9 | tenggat di HAL-17 (keputusan PR 9, P2 dan P3) | P3: tenggat yang diubah ke tanggal lewat ditolak | Lulus | 0 ms |
| PR 9 | tenggat di HAL-17 (keputusan PR 9, P2 dan P3) | P2: selama ada WO terbuka tenggat tidak dapat diubah, walau ke tanggal depan | Lulus | 0 ms |
| PR 9 | tenggat di HAL-17 (keputusan PR 9, P2 dan P3) | P2: tenggat yang tidak diubah tetap lolos walau ada WO terbuka | Lulus | 0 ms |
| PR 9 | BR-14: hapus maintenance plan (US-MP-01 AC4) | plan tanpa WO boleh dihapus; dengan WO apa pun ditolak | Lulus | 0 ms |
| PR 9 | aktifkan kembali maintenance plan (US-MP-01 AC3, BR-16, keputusan PR 9 P4) | BR-16: device stock → ditolak | Lulus | 0 ms |
| PR 9 | aktifkan kembali maintenance plan (US-MP-01 AC3, BR-16, keputusan PR 9 P4) | BR-16: device retired → ditolak | Lulus | 0 ms |
| PR 9 | aktifkan kembali maintenance plan (US-MP-01 AC3, BR-16, keputusan PR 9 P4) | P4: tenggat yang belum lewat dipakai apa adanya | Lulus | 0 ms |
| PR 9 | aktifkan kembali maintenance plan (US-MP-01 AC3, BR-16, keputusan PR 9 P4) | P4: tenggat yang sudah lewat dimajukan per interval sampai tidak sebelum hari ini | Lulus | 1 ms |

### `tests/unit/plan-schemas.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 9 | skema maintenance plan (US-MP-01 AC1) | isian lengkap diterima; judul dan item dipangkas | Lulus | 8 ms |
| PR 9 | skema maintenance plan (US-MP-01 AC1) | teknisi bawaan opsional: kosong disimpan sebagai null | Lulus | 1 ms |
| PR 9 | skema maintenance plan (US-MP-01 AC1) | kolom wajib kosong menampilkan pesan per kolom | Lulus | 2 ms |
| PR 9 | skema maintenance plan (US-MP-01 AC1) | interval 0 ditolak (bilangan bulat 1-365) | Lulus | 1 ms |
| PR 9 | skema maintenance plan (US-MP-01 AC1) | interval -1 ditolak (bilangan bulat 1-365) | Lulus | 0 ms |
| PR 9 | skema maintenance plan (US-MP-01 AC1) | interval 1.5 ditolak (bilangan bulat 1-365) | Lulus | 0 ms |
| PR 9 | skema maintenance plan (US-MP-01 AC1) | interval 366 ditolak (bilangan bulat 1-365) | Lulus | 1 ms |
| PR 9 | skema maintenance plan (US-MP-01 AC1) | interval 1 dan 365 diterima | Lulus | 1 ms |
| PR 9 | skema maintenance plan (US-MP-01 AC1) | tanggal yang tidak ada ditolak | Lulus | 1 ms |
| PR 9 | skema maintenance plan (US-MP-01 AC1) | checklist minimal satu item (PRD Lampiran C) | Lulus | 0 ms |
| PR 9 | skema maintenance plan (US-MP-01 AC1) | item kosong ditolak di barisnya; batas 30 item dan 200 karakter | Lulus | 1 ms |
| PR 9 | skema maintenance plan (US-MP-01 AC1) | P2: skema ubah tidak memuat device; device yang ikut terkirim dibuang | Lulus | 2 ms |

### `tests/unit/port-pattern.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 5 | US-CAT-03 pola rentang nama port template (KOM-39) | AC1: port[1-48] menjadi 48 nama port1 sampai port48 | Lulus | 3 ms |
| PR 5 | US-CAT-03 pola rentang nama port template (KOM-39) | AC1: rentang dari 0 dan teks di belakang pola ikut disalin | Lulus | 1 ms |
| PR 5 | US-CAT-03 pola rentang nama port template (KOM-39) | AC1: angka awal dengan nol di depan menjaga lebar angka | Lulus | 0 ms |
| PR 5 | US-CAT-03 pola rentang nama port template (KOM-39) | AC1: jumlahnya ditampilkan sebelum disimpan | Lulus | 17 ms |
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

### `tests/unit/qr-label.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 12 | parseAssetTag (format asset tag dari URL) | menerima DCM- dengan minimal empat angka, termasuk di atas 9999 | Lulus | 2 ms |
| PR 12 | parseAssetTag (format asset tag dari URL) | huruf kecil dan spasi di tepi dari pemindai dirapikan | Lulus | 0 ms |
| PR 12 | parseAssetTag (format asset tag dari URL) | menolak format lain sebelum menyentuh database | Lulus | 1 ms |
| PR 12 | assetUrl (US-QR-01 AC1: QR berisi tautan asset tag, bukan nama) | menjadi https://<domain>/a/<asset tag> | Lulus | 0 ms |
| PR 12 | assetUrl (US-QR-01 AC1: QR berisi tautan asset tag, bukan nama) | garis miring di akhir domain dirapikan | Lulus | 0 ms |
| PR 12 | assetUrl (US-QR-01 AC1: QR berisi tautan asset tag, bukan nama) | isi QR sama persis dengan URL asset tag dan tidak memuat nama device | Lulus | 4 ms |
| PR 12 | buildLabelSvg (KOM-41, US-QR-01 AC2) | berukuran fisik 63,5 × 33,9 mm | Lulus | 0 ms |
| PR 12 | buildLabelSvg (KOM-41, US-QR-01 AC2) | berisi asset tag, nama device, dan wordmark SIRAMA, berurutan dari atas | Lulus | 1 ms |
| PR 12 | buildLabelSvg (KOM-41, US-QR-01 AC2) | asset tag paling besar dan tebal, SIRAMA paling kecil | Lulus | 1 ms |
| PR 12 | buildLabelSvg (KOM-41, US-QR-01 AC2) | hanya hitam dan putih, tanpa skrip atau gambar luar | Lulus | 0 ms |
| PR 12 | buildLabelSvg (KOM-41, US-QR-01 AC2) | pita putih 4 modul di sekeliling QR | Lulus | 1 ms |
| PR 12 | buildLabelSvg (KOM-41, US-QR-01 AC2) | nama dengan karakter HTML di-escape sehingga tidak menjadi elemen | Lulus | 1 ms |
| PR 12 | buildLabelSvg (KOM-41, US-QR-01 AC2) | nama panjang menjadi dua baris di label | Lulus | 2 ms |
| PR 12 | labelNameLines (nama device paling banyak dua baris) | nama pendek tetap satu baris | Lulus | 0 ms |
| PR 12 | labelNameLines (nama device paling banyak dua baris) | dipatahkan setelah tanda hubung atau spasi bila ada | Lulus | 0 ms |
| PR 12 | labelNameLines (nama device paling banyak dua baris) | tanpa tanda pemisah dipotong di batas baris | Lulus | 0 ms |
| PR 12 | labelNameLines (nama device paling banyak dua baris) | baris kedua yang masih terlalu panjang diakhiri … | Lulus | 2 ms |
| PR 12 | escapeXml | mengganti kelima karakter khusus XML | Lulus | 0 ms |
| PR 12 | alamat gambar dan nama berkas label | route gambar, dengan ?unduh=1 untuk berkas unduhan | Lulus | 0 ms |
| PR 12 | alamat gambar dan nama berkas label | berkas bernama label-<asset tag>.svg | Lulus | 0 ms |
| PR 12 | scannedCodeFromPath (kalimat HAL-30 untuk QR tidak terdaftar) | mengambil kode dari /a/<kode> dalam huruf besar | Lulus | 0 ms |
| PR 12 | scannedCodeFromPath (kalimat HAL-30 untuk QR tidak terdaftar) | null untuk path lain, kosong, atau kode rusak | Lulus | 0 ms |
| PR 12 | scannedCodeFromPath (kalimat HAL-30 untuk QR tidak terdaftar) | kode sangat panjang dipotong | Lulus | 0 ms |

### `tests/unit/qr-route.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 12 | GET /api/qr/[assetTag] | tanpa sesi (atau akun nonaktif) → 401 tanpa menyentuh database | Lulus | 7 ms |
| PR 12 | GET /api/qr/[assetTag] | semua peran yang login boleh melihat label (PRD §5 Lihat semua data) | Lulus | 15 ms |
| PR 12 | GET /api/qr/[assetTag] | format asset tag salah → 404 tanpa query | Lulus | 1 ms |
| PR 12 | GET /api/qr/[assetTag] | asset tag tidak terdaftar → 404 | Lulus | 1 ms |
| PR 12 | GET /api/qr/[assetTag] | huruf kecil dicari sebagai huruf besar | Lulus | 1 ms |
| PR 12 | GET /api/qr/[assetTag] | label SVG dengan header keamanan dan tanpa cache bersama | Lulus | 3 ms |
| PR 12 | GET /api/qr/[assetTag] | domain di QR = alamat aplikasi, atau origin permintaan bila tidak diatur | Lulus | 10 ms |
| PR 12 | GET /api/qr/[assetTag] | ?unduh=1 menjadikannya berkas label-DCM-0001.svg (US-QR-01 AC2) | Lulus | 2 ms |

### `tests/unit/rack-elevation.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 4 | US-RAK-02 susunan elevation rack (KOM-32) | AC1: nomor U dari U tertinggi ke U1 | Lulus | 5 ms |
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
| PR 4 | US-RAK-02 utilisasi rack dihitung per sisi (BR-04) | AC3: contoh campuran → 8,5U terpakai, 33,5U kosong, 20% | Lulus | 2 ms |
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
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | irisan sebagian dari bawah dan dari atas sama-sama ditolak | Lulus | 2 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | device 4U yang menutupi dua device 1U menyebut keduanya | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | AC9: device yang dipindah tidak bertabrakan dengan posisi lamanya sendiri (tidak ada di `others`) | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | AC9: aturan AC2-AC5 tetap berlaku saat memindah device | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | AC6, BR-04: device 0U tidak diperiksa posisinya dan tidak menahan device lain | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | batas rack dicek lebih dulu daripada tabrakan | Lulus | 0 ms |

### `tests/unit/roles.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 2 | homePathFor (design.md §5.2, US-AUTH-01 AC1) | Admin dan Viewer ke Dashboard, Teknisi ke Tugas saya | Lulus | 2 ms |
| PR 2 | isRole | hanya menerima tiga peran | Lulus | 1 ms |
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
| PR 12 | isSafeNextPath (cegah pengalihan ke situs lain) | alur pindai QR (PR 12): tujuan /a/<asset tag> diterima, situs lain ditolak | Lulus | 0 ms |
| PR 2 | isSafeNextPath (cegah pengalihan ke situs lain) | menolak bukan string dan path terlalu panjang | Lulus | 0 ms |
| PR 2 | sidebarFor (design.md §5.3, US-AUTH-03 AC2) | grup Administrasi hanya untuk Admin | Lulus | 1 ms |
| PR 2 | sidebarFor (design.md §5.3, US-AUTH-03 AC2) | Tugas saya hanya untuk Teknisi, tepat setelah Dashboard | Lulus | 1 ms |
| PR 2 | sidebarFor (design.md §5.3, US-AUTH-03 AC2) | urutan grup dan isinya sesuai design.md §5.3 | Lulus | 0 ms |
| PR 2 | bottomNavFor (design.md §5.4) | isi bar bawah per peran, kiri ke kanan | Lulus | 0 ms |
| PR 2 | bottomNavFor (design.md §5.4) | Viewer tidak punya Notifikasi (tidak menerima notifikasi, PRD §5) | Lulus | 0 ms |
| PR 2 | menu aktif dan grup terbuka | halaman turunan mengaktifkan menu induknya | Lulus | 0 ms |
| PR 2 | menu aktif dan grup terbuka | detail rack mengaktifkan menu Lokasi (wireframe 00-kerangka) | Lulus | 0 ms |
| PR 2 | menu aktif dan grup terbuka | grup yang berisi halaman aktif terbuka otomatis | Lulus | 0 ms |

### `tests/unit/search.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 8 | kata kunci pencarian | dipangkas dan spasi ganda menjadi satu | Lulus | 2 ms |
| PR 8 | kata kunci pencarian | bukan teks atau kosong → kosong, tanpa kata | Lulus | 1 ms |
| PR 8 | kata kunci pencarian | paling panjang 100 karakter | Lulus | 1 ms |
| PR 8 | kata kunci pencarian | setiap kata dicari terpisah | Lulus | 0 ms |
| PR 8 | kata kunci pencarian | batas hasil: 8 di header (KOM-31), 50 di HAL-04 | Lulus | 0 ms |
| PR 8 | kata kunci pencarian | ringkasan HAL-04: jumlah saja, atau ajakan memperjelas kata kunci bila terpotong | Lulus | 17 ms |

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
| PR 1 | token design system di globals.css | warna fn-power-fill | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna fn-power-edge | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna fn-other-fill | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna fn-other-edge | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna cable-blue | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna cable-yellow | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna cable-green | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna cable-red | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna cable-orange | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna cable-black | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna cable-gray | Lulus | 0 ms |
| PR 1 | token design system di globals.css | warna cable-white | Lulus | 0 ms |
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
| PR 1 | token design system di globals.css | ukuran header-height | Lulus | 2 ms |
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

### `tests/unit/user-messages.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 8 | pesan kelola user | MOD-06 Nonaktifkan: tanpa WO terbuka, bagian WO tidak disebut | Lulus | 2 ms |
| PR 8 | pesan kelola user | MOD-06 Nonaktifkan: WO terbuka disebut dengan jumlahnya | Lulus | 0 ms |
| PR 8 | pesan kelola user | MOD-06 Aktifkan | Lulus | 0 ms |
| PR 8 | pesan kelola user | MOD-12 Atur ulang password dan pesan email ganda (US-AUTH-02 AC2) | Lulus | 0 ms |

### `tests/unit/user-rules.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 8 | aksi terhadap akun sendiri (US-AUTH-02 AC6) | deactivate pada akun sendiri ditolak | Lulus | 2 ms |
| PR 8 | aksi terhadap akun sendiri (US-AUTH-02 AC6) | change_role pada akun sendiri ditolak | Lulus | 0 ms |
| PR 8 | aksi terhadap akun sendiri (US-AUTH-02 AC6) | reset_password pada akun sendiri ditolak | Lulus | 0 ms |
| PR 8 | aksi terhadap akun sendiri (US-AUTH-02 AC6) | deactivate pada akun lain diizinkan | Lulus | 0 ms |
| PR 8 | aksi terhadap akun sendiri (US-AUTH-02 AC6) | change_role pada akun lain diizinkan | Lulus | 0 ms |
| PR 8 | aksi terhadap akun sendiri (US-AUTH-02 AC6) | reset_password pada akun lain diizinkan | Lulus | 0 ms |
| PR 8 | aksi terhadap akun sendiri (US-AUTH-02 AC6) | ubah akun sendiri tanpa mengganti peran diizinkan (nama, email) | Lulus | 0 ms |
| PR 8 | aksi terhadap akun sendiri (US-AUTH-02 AC6) | mengganti peran akun sendiri ditolak; akun lain boleh | Lulus | 0 ms |

### `tests/unit/user-schemas.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 8 | createUserSchema (US-AUTH-02 AC1) | isian lengkap sah; nama dipangkas, email dipangkas dan huruf kecil | Lulus | 4 ms |
| PR 8 | createUserSchema (US-AUTH-02 AC1) | nama dan email kosong ditolak dengan pesan kolomnya | Lulus | 1 ms |
| PR 8 | createUserSchema (US-AUTH-02 AC1) | format email salah ditolak | Lulus | 0 ms |
| PR 8 | createUserSchema (US-AUTH-02 AC1) | password awal minimal 8 karakter | Lulus | 1 ms |
| PR 8 | createUserSchema (US-AUTH-02 AC1) | peran wajib dipilih | Lulus | 0 ms |
| PR 8 | createUserSchema (US-AUTH-02 AC1) | Teknisi wajib punya keahlian (Lampiran C) | Lulus | 0 ms |
| PR 8 | createUserSchema (US-AUTH-02 AC1) | peran admin: keahlian dikosongkan walau terisi | Lulus | 0 ms |
| PR 8 | createUserSchema (US-AUTH-02 AC1) | peran viewer: keahlian dikosongkan walau terisi | Lulus | 0 ms |
| PR 8 | updateUserSchema dan resetPasswordSchema | mode ubah tanpa password; id wajib uuid | Lulus | 1 ms |
| PR 8 | updateUserSchema dan resetPasswordSchema | US-AUTH-02 AC5: password baru minimal 8 karakter | Lulus | 1 ms |

### `tests/unit/work-order-messages.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 10 | MOD-07 Batalkan work order (US-WO-04 AC7, AC8) | judul menyebut nomor WO | Lulus | 2 ms |
| PR 10 | MOD-07 Batalkan work order (US-WO-04 AC7, AC8) | BR-09: WO preventif menyebut tenggat berikutnya maintenance plan | Lulus | 0 ms |
| PR 10 | MOD-07 Batalkan work order (US-WO-04 AC7, AC8) | BR-11: WO Dikerjakan menyebut device kembali Aktif; preventif menyebut keduanya | Lulus | 0 ms |
| PR 10 | MOD-07 Batalkan work order (US-WO-04 AC7, AC8) | WO korektif Terjadwal memakai kalimat umum | Lulus | 0 ms |
| PR 10 | MOD-08 Tugaskan atau ganti teknisi (US-WO-03) | judul berbeda untuk WO tanpa teknisi dan yang sudah punya teknisi | Lulus | 0 ms |
| PR 10 | MOD-08 Tugaskan atau ganti teknisi (US-WO-03) | menyebut keahlian yang dibutuhkan bila tidak ada teknisi yang cocok | Lulus | 0 ms |
| PR 10 | KOM-37 Checklist pengerjaan (US-WO-04) | kemajuan checklist | Lulus | 0 ms |
| PR 10 | KOM-37 Checklist pengerjaan (US-WO-04) | kekurangan sebelum Selesaikan (wireframe 03) | Lulus | 0 ms |
| PR 10 | KOM-37 Checklist pengerjaan (US-WO-04) | waktu selesai dan batal ditulis dalam WIB | Lulus | 1 ms |
| PR 10 | KOM-37 Checklist pengerjaan (US-WO-04) | alasan tombol Mulai belum dapat ditekan (P5 nomor 4) | Lulus | 0 ms |
| PR 10 | KOM-37 Checklist pengerjaan (US-WO-04) | WO yang sudah diubah orang lain meminta muat ulang | Lulus | 0 ms |
| PR 10 | KOM-44 Info asal WO (US-WO-06 AC2, AC3) | WO preventif dibuat Sistem; WO korektif oleh Admin | Lulus | 0 ms |
| PR 10 | teks lain HAL-03, HAL-14 | toast setelah WO korektif disimpan menyebut nomornya | Lulus | 0 ms |
| PR 10 | teks lain HAL-03, HAL-14 | kelompok Tugas saya berurutan sesuai design.md | Lulus | 1 ms |
| PR 10 | teks lain HAL-03, HAL-14 | daftar nomor WO | Lulus | 0 ms |

### `tests/unit/work-order-rules.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 10 | transisi status WO (US-WO-04 AC1) | scheduled → in_progress diizinkan | Lulus | 1 ms |
| PR 10 | transisi status WO (US-WO-04 AC1) | scheduled → cancelled diizinkan | Lulus | 0 ms |
| PR 10 | transisi status WO (US-WO-04 AC1) | in_progress → done diizinkan | Lulus | 0 ms |
| PR 10 | transisi status WO (US-WO-04 AC1) | in_progress → cancelled diizinkan | Lulus | 0 ms |
| PR 10 | transisi status WO (US-WO-04 AC1) | scheduled → done ditolak | Lulus | 0 ms |
| PR 10 | transisi status WO (US-WO-04 AC1) | in_progress → scheduled ditolak | Lulus | 0 ms |
| PR 10 | transisi status WO (US-WO-04 AC1) | done → in_progress ditolak | Lulus | 0 ms |
| PR 10 | transisi status WO (US-WO-04 AC1) | done → cancelled ditolak | Lulus | 0 ms |
| PR 10 | transisi status WO (US-WO-04 AC1) | cancelled → scheduled ditolak | Lulus | 0 ms |
| PR 10 | transisi status WO (US-WO-04 AC1) | cancelled → in_progress ditolak | Lulus | 0 ms |
| PR 10 | transisi status WO (US-WO-04 AC1) | Selesai dan Dibatalkan adalah status akhir; Terjadwal dan Dikerjakan masih terbuka | Lulus | 1 ms |
| PR 10 | transisi status WO (US-WO-04 AC1) | teknisi hanya dapat diganti dan WO dibatalkan selama masih terbuka (US-WO-03 AC3) | Lulus | 0 ms |
| PR 10 | transisi status WO (US-WO-04 AC1) | P5 nomor 5: checklist hanya dapat dicentang selama Dikerjakan | Lulus | 0 ms |
| PR 10 | BR-10: WO terlambat (US-WO-05 AC1) | tenggat 2026-10-08, status scheduled → terlambat true | Lulus | 0 ms |
| PR 10 | BR-10: WO terlambat (US-WO-05 AC1) | tenggat 2026-10-08, status in_progress → terlambat true | Lulus | 0 ms |
| PR 10 | BR-10: WO terlambat (US-WO-05 AC1) | tenggat 2026-10-09, status scheduled → terlambat false | Lulus | 0 ms |
| PR 10 | BR-10: WO terlambat (US-WO-05 AC1) | tenggat 2026-10-10, status scheduled → terlambat false | Lulus | 0 ms |
| PR 10 | BR-10: WO terlambat (US-WO-05 AC1) | tenggat 2026-10-01, status done → terlambat false | Lulus | 0 ms |
| PR 10 | BR-10: WO terlambat (US-WO-05 AC1) | tenggat 2026-10-01, status cancelled → terlambat false | Lulus | 0 ms |
| PR 10 | BR-10: WO terlambat (US-WO-05 AC1) | BR-10: hari tenggat ditentukan tanggal WIB yang diberikan, bukan jam UTC | Lulus | 0 ms |
| PR 10 | hak mengerjakan WO (US-WO-04 AC6, PRD §5) | Admin boleh mengerjakan WO mana pun, termasuk yang belum punya teknisi | Lulus | 0 ms |
| PR 10 | hak mengerjakan WO (US-WO-04 AC6, PRD §5) | Teknisi yang ditugaskan boleh; Teknisi lain ditolak | Lulus | 0 ms |
| PR 10 | hak mengerjakan WO (US-WO-04 AC6, PRD §5) | WO tanpa teknisi tidak dapat dikerjakan Teknisi mana pun | Lulus | 0 ms |
| PR 10 | hak mengerjakan WO (US-WO-04 AC6, PRD §5) | Viewer tidak pernah boleh mengerjakan, walau id-nya sama | Lulus | 0 ms |
| PR 10 | BR-16: WO hanya untuk device Aktif atau Maintenance (US-WO-02 AC3) | device tersimpan active → true | Lulus | 0 ms |
| PR 10 | BR-16: WO hanya untuk device Aktif atau Maintenance (US-WO-02 AC3) | device tersimpan stock → false | Lulus | 0 ms |
| PR 10 | BR-16: WO hanya untuk device Aktif atau Maintenance (US-WO-02 AC3) | device tersimpan retired → false | Lulus | 0 ms |
| PR 10 | mulai pekerjaan (US-WO-04 AC2; P5 nomor 4) | WO Terjadwal dengan teknisi yang memenuhi syarat dan device Aktif boleh dimulai | Lulus | 0 ms |
| PR 10 | mulai pekerjaan (US-WO-04 AC2; P5 nomor 4) | WO tanpa teknisi tidak dapat dimulai | Lulus | 0 ms |
| PR 10 | mulai pekerjaan (US-WO-04 AC2; P5 nomor 4) | BR-12: teknisi yang sudah nonaktif atau keahliannya tidak cocok lagi ditolak | Lulus | 0 ms |
| PR 10 | mulai pekerjaan (US-WO-04 AC2; P5 nomor 4) | BR-16: device yang sudah bukan Aktif ditolak | Lulus | 0 ms |
| PR 10 | mulai pekerjaan (US-WO-04 AC2; P5 nomor 4) | WO berstatus in_progress tidak dapat dimulai lagi | Lulus | 0 ms |
| PR 10 | mulai pekerjaan (US-WO-04 AC2; P5 nomor 4) | WO berstatus done tidak dapat dimulai lagi | Lulus | 0 ms |
| PR 10 | mulai pekerjaan (US-WO-04 AC2; P5 nomor 4) | WO berstatus cancelled tidak dapat dimulai lagi | Lulus | 0 ms |
| PR 10 | selesaikan pekerjaan (US-WO-04 AC3, AC4; KOM-37) | semua item tercentang dan catatan terisi → boleh selesai | Lulus | 0 ms |
| PR 10 | selesaikan pekerjaan (US-WO-04 AC3, AC4; KOM-37) | menghitung item yang belum dicentang dan catatan yang kosong | Lulus | 0 ms |
| PR 10 | selesaikan pekerjaan (US-WO-04 AC3, AC4; KOM-37) | catatan berisi spasi saja dianggap kosong | Lulus | 0 ms |
| PR 10 | selesaikan pekerjaan (US-WO-04 AC3, AC4; KOM-37) | WO korektif tanpa checklist cukup dengan catatan hasil (US-WO-02 AC2) | Lulus | 0 ms |
| PR 10 | BR-09: tenggat berikutnya maintenance plan dari tenggat WO (US-WO-04 AC7) | tenggat WO 2026-10-06 + 3 month → 2027-01-06 | Lulus | 1 ms |
| PR 10 | BR-09: tenggat berikutnya maintenance plan dari tenggat WO (US-WO-04 AC7) | tenggat WO 2026-10-06 + 2 week → 2026-10-20 | Lulus | 0 ms |
| PR 10 | BR-09: tenggat berikutnya maintenance plan dari tenggat WO (US-WO-04 AC7) | tenggat WO 2026-10-06 + 14 day → 2026-10-20 | Lulus | 0 ms |
| PR 10 | BR-09: tenggat berikutnya maintenance plan dari tenggat WO (US-WO-04 AC7) | tenggat WO 2026-01-31 + 1 month → 2026-02-28 | Lulus | 0 ms |
| PR 10 | BR-09: tenggat berikutnya maintenance plan dari tenggat WO (US-WO-04 AC7) | tenggat WO 2027-11-30 + 3 month → 2028-02-29 | Lulus | 0 ms |
| PR 10 | P5 nomor 1: tenggat WO korektif tidak sebelum hari ini | tenggat 2026-10-08 → false | Lulus | 0 ms |
| PR 10 | P5 nomor 1: tenggat WO korektif tidak sebelum hari ini | tenggat 2026-10-09 → true | Lulus | 0 ms |
| PR 10 | P5 nomor 1: tenggat WO korektif tidak sebelum hari ini | tenggat 2026-10-10 → true | Lulus | 0 ms |
| PR 10 | kelompok Tugas saya (US-WO-05 AC3, design.md HAL-03) | tenggat 2026-10-06 → overdue | Lulus | 0 ms |
| PR 10 | kelompok Tugas saya (US-WO-05 AC3, design.md HAL-03) | tenggat 2026-10-08 → overdue | Lulus | 0 ms |
| PR 10 | kelompok Tugas saya (US-WO-05 AC3, design.md HAL-03) | tenggat 2026-10-09 → today | Lulus | 0 ms |
| PR 10 | kelompok Tugas saya (US-WO-05 AC3, design.md HAL-03) | tenggat 2026-10-10 → week | Lulus | 0 ms |
| PR 10 | kelompok Tugas saya (US-WO-05 AC3, design.md HAL-03) | tenggat 2026-10-16 → week | Lulus | 0 ms |
| PR 10 | kelompok Tugas saya (US-WO-05 AC3, design.md HAL-03) | tenggat 2026-10-17 → later | Lulus | 0 ms |
| PR 10 | kelompok Tugas saya (US-WO-05 AC3, design.md HAL-03) | batas 7 hari melewati akhir bulan dan akhir tahun | Lulus | 0 ms |

### `tests/unit/work-order-schemas.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 10 | skema WO korektif (US-WO-02 AC1, AC2) | isian lengkap diterima; teks dipangkas | Lulus | 8 ms |
| PR 10 | skema WO korektif (US-WO-02 AC1, AC2) | teknisi kosong dari form disimpan sebagai null (US-WO-03: teknisi opsional) | Lulus | 1 ms |
| PR 10 | skema WO korektif (US-WO-02 AC1, AC2) | US-WO-02 AC2: checklist boleh kosong | Lulus | 0 ms |
| PR 10 | skema WO korektif (US-WO-02 AC1, AC2) | kolom wajib kosong memberi pesan per kolom | Lulus | 1 ms |
| PR 10 | skema WO korektif (US-WO-02 AC1, AC2) | tenggat harus tanggal yang ada | Lulus | 1 ms |
| PR 10 | skema WO korektif (US-WO-02 AC1, AC2) | batas panjang judul dan deskripsi masalah | Lulus | 1 ms |
| PR 10 | skema WO korektif (US-WO-02 AC1, AC2) | checklist paling banyak 30 item dan setiap item berisi | Lulus | 1 ms |
| PR 10 | skema WO korektif (US-WO-02 AC1, AC2) | teknisi yang bukan id dari daftar ditolak | Lulus | 1 ms |
| PR 10 | skema aksi WO (US-WO-03, US-WO-04) | P5 nomor 3: MOD-08 tidak dapat mengosongkan teknisi | Lulus | 1 ms |
| PR 10 | skema aksi WO (US-WO-03, US-WO-04) | US-WO-04 AC4: catatan hasil wajib dan paling panjang 2.000 karakter | Lulus | 1 ms |
| PR 10 | skema aksi WO (US-WO-03, US-WO-04) | US-WO-04 AC1: alasan pembatalan wajib | Lulus | 0 ms |
| PR 10 | skema aksi WO (US-WO-03, US-WO-04) | centang item butuh id WO, id item, dan nilai ya/tidak | Lulus | 1 ms |

## Cara membuat ulang

```
pnpm test:evidence
```

Butuh `.env.local` berisi `DATABASE_URL` (branch Neon `dev`) dan `SEED_PASSWORD`. Laporan HTML Playwright lengkap ada di `playwright-report/` (tidak di-commit): buka dengan `pnpm exec playwright show-report`. Di CI, laporan yang sama tersedia sebagai artefak `playwright-report` pada setiap run GitHub Actions (disimpan 14 hari).
