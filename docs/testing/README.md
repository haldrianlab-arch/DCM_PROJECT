# Bukti testing SIRAMA

Dibuat otomatis oleh `pnpm test:evidence` (`scripts/test-evidence.mjs`). Jangan diubah manual; jalankan ulang perintahnya.

| | |
|---|---|
| Waktu | 3 Jan 2027, 02.18 WIB |
| Commit | `65a784a` (branch `feat/17-mode-gelap`) |
| Dijalankan di | GitHub Actions (workflow Bukti testing) |
| Node | v22.24.0 |
| Database | Neon branch sementara dari produksi, dimigrasi dan diisi `pnpm db:seed`, dihapus setelah run |
| E2E | Build produksi (`next start`), Chromium desktop 1280 x 720 dan HP 375 x 812 |

## Ringkasan

| Pemeriksaan | Hasil | Durasi |
|---|---|---|
| Typecheck | Lulus | 9 detik |
| Lint | Lulus | 10 detik |
| Format | Lulus | 5 detik |
| Unit + integrasi (Vitest) | Lulus | 382 detik |
| Build produksi | Lulus | 19 detik |
| E2E (Playwright) | Lulus | 571 detik |

| Jenis tes | Jumlah | Lulus | Gagal | Dilewati |
|---|---|---|---|---|
| Unit (Vitest) | 1188 | 1188 | 0 | 0 |
| Integrasi (Vitest + Neon) | 427 | 427 | 0 | 0 |
| E2E (Playwright, desktop + HP) | 224 | 213 | 0 | 11 |

Tes E2E yang "Dilewati" sengaja hanya dijalankan di satu ukuran layar (misalnya sidebar hanya ada di desktop, bar bawah hanya di HP).

## Tes per PR

Kolom **PR** di setiap tabel menunjukkan PR (urutan Build di `specs/tech.md` §15) yang pertama menambahkan tes itu, atau yang terakhir mengganti judulnya. Ditentukan otomatis dari riwayat git: commit di `main` dibaca dari judul squash merge "PR N: ...", commit yang belum di-merge dari nama branch `feat/NN-...`.

| PR | Unit | Integrasi | Skenario E2E |
|---|---|---|---|
| PR 1 | 363 | 2 | 4 |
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
| PR 13 | 19 | 10 | 4 |
| PR 14 | 21 | 11 | 2 |
| PR 15 | 19 | 7 | 2 |
| PR 16 | 17 | 6 | 6 |
| PR 17 | 93 | 0 | 3 |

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
| 01 | PR 16 | US-AUTH-04 ganti password sendiri | AC1, AC2: user membuka Akun saya dari menu, salah password lama ditolak, lalu berhasil | US-AUTH-04 AC1, AC2 | Lulus, [video](e2e/01-us-auth-04-ganti-password-sendiri-ac1-ac2-user-membuka-akun-saya-dari-desktop.webm) | Lulus, [video](e2e/01-us-auth-04-ganti-password-sendiri-ac1-ac2-user-membuka-akun-saya-dari-hp.webm) |
| 02 | PR 8 | US-AUD-01 audit log (Admin) | AC1, AC2: perubahan user tercatat; filter jenis objek, pelaku, dan tanggal; MOD-09 menyorot field yang berubah | US-AUD-01 AC1, AC2; MOD-09 | Lulus, [video](e2e/02-us-aud-01-audit-log-admin-ac1-ac2-perubahan-user-tercatat-filter-jenis-desktop.webm) | Lulus, [video](e2e/02-us-aud-01-audit-log-admin-ac1-ac2-perubahan-user-tercatat-filter-jenis-hp.webm) |
| 03 | PR 8 | US-AUD-01 audit log (Admin) | AC4: riwayat perubahan di detail device (tab Riwayat desktop, blok Riwayat HP) | US-AUD-01 AC4 | Lulus, [video](e2e/03-us-aud-01-audit-log-admin-ac4-riwayat-perubahan-di-detail-device-tab-r-desktop.webm) | Lulus, [video](e2e/03-us-aud-01-audit-log-admin-ac4-riwayat-perubahan-di-detail-device-tab-r-hp.webm) |
| 04 | PR 2 | US-AUTH-01 login | AC1: andi@kampus.ac.id masuk ke halaman awal perannya (/dashboard) | US-AUTH-01 AC1 | Lulus, [video](e2e/04-us-auth-01-login-ac1-andi-masuk-ke-halaman-awal-perannya-dashboard-desktop.webm) | Lulus, [video](e2e/04-us-auth-01-login-ac1-andi-masuk-ke-halaman-awal-perannya-dashboard-hp.webm) |
| 05 | PR 2 | US-AUTH-01 login | AC1: rina@kampus.ac.id masuk ke halaman awal perannya (/my-tasks) | US-AUTH-01 AC1 | Lulus, [video](e2e/05-us-auth-01-login-ac1-rina-masuk-ke-halaman-awal-perannya-my-tasks-desktop.webm) | Lulus, [video](e2e/05-us-auth-01-login-ac1-rina-masuk-ke-halaman-awal-perannya-my-tasks-hp.webm) |
| 06 | PR 2 | US-AUTH-01 login | AC1: joko@kampus.ac.id masuk ke halaman awal perannya (/my-tasks) | US-AUTH-01 AC1 | Lulus, [video](e2e/06-us-auth-01-login-ac1-joko-masuk-ke-halaman-awal-perannya-my-tasks-desktop.webm) | Lulus, [video](e2e/06-us-auth-01-login-ac1-joko-masuk-ke-halaman-awal-perannya-my-tasks-hp.webm) |
| 07 | PR 2 | US-AUTH-01 login | AC1: sari@kampus.ac.id masuk ke halaman awal perannya (/dashboard) | US-AUTH-01 AC1 | Lulus, [video](e2e/07-us-auth-01-login-ac1-sari-masuk-ke-halaman-awal-perannya-dashboard-desktop.webm) | Lulus, [video](e2e/07-us-auth-01-login-ac1-sari-masuk-ke-halaman-awal-perannya-dashboard-hp.webm) |
| 08 | PR 2 | US-AUTH-01 login | AC2: password salah → pesan umum, tetap di halaman login | US-AUTH-01 AC2 | Lulus, [video](e2e/08-us-auth-01-login-ac2-password-salah-pesan-umum-tetap-di-halaman-login-desktop.webm) | Lulus, [video](e2e/08-us-auth-01-login-ac2-password-salah-pesan-umum-tetap-di-halaman-login-hp.webm) |
| 09 | PR 2 | US-AUTH-01 login | AC2: email tidak terdaftar → pesan yang sama | US-AUTH-01 AC2 | Lulus, [video](e2e/09-us-auth-01-login-ac2-email-tidak-terdaftar-pesan-yang-sama-desktop.webm) | Lulus, [video](e2e/09-us-auth-01-login-ac2-email-tidak-terdaftar-pesan-yang-sama-hp.webm) |
| 10 | PR 2 | US-AUTH-01 login | AC3: akun dinonaktifkan → ditolak dengan pesan yang sama | US-AUTH-01 AC3 | Lulus, [video](e2e/10-us-auth-01-login-ac3-akun-dinonaktifkan-ditolak-dengan-pesan-yang-sama-desktop.webm) | Lulus, [video](e2e/10-us-auth-01-login-ac3-akun-dinonaktifkan-ditolak-dengan-pesan-yang-sama-hp.webm) |
| 11 | PR 2 | US-AUTH-01 login | AC4: belum login → ke halaman login, lalu kembali ke tujuan | US-AUTH-01 AC4 | Lulus, [video](e2e/11-us-auth-01-login-ac4-belum-login-ke-halaman-login-lalu-kembali-ke-tuju-desktop.webm) | Lulus, [video](e2e/11-us-auth-01-login-ac4-belum-login-ke-halaman-login-lalu-kembali-ke-tuju-hp.webm) |
| 12 | PR 2 | US-AUTH-01 login | AC4: halaman yang belum dibuat pun tetap meminta login dulu | US-AUTH-01 AC4 | Lulus, [video](e2e/12-us-auth-01-login-ac4-halaman-yang-belum-dibuat-pun-tetap-meminta-login-desktop.webm) | Lulus, [video](e2e/12-us-auth-01-login-ac4-halaman-yang-belum-dibuat-pun-tetap-meminta-login-hp.webm) |
| 13 | PR 2 | US-AUTH-01 login | AC4: halaman awal / tanpa login → halaman login | US-AUTH-01 AC4 | Lulus, [video](e2e/13-us-auth-01-login-ac4-halaman-awal-tanpa-login-halaman-login-desktop.webm) | Lulus, [video](e2e/13-us-auth-01-login-ac4-halaman-awal-tanpa-login-halaman-login-hp.webm) |
| 14 | PR 2 | US-AUTH-01 login | AC5: tidak ada tautan pendaftaran atau lupa password | US-AUTH-01 AC5 | Lulus, [video](e2e/14-us-auth-01-login-ac5-tidak-ada-tautan-pendaftaran-atau-lupa-password-desktop.webm) | Lulus, [video](e2e/14-us-auth-01-login-ac5-tidak-ada-tautan-pendaftaran-atau-lupa-password-hp.webm) |
| 15 | PR 2 | US-AUTH-01 login | password dapat ditampilkan dan disembunyikan | US-AUTH-01 | Lulus, [video](e2e/15-us-auth-01-login-password-dapat-ditampilkan-dan-disembunyikan-desktop.webm) | Lulus, [video](e2e/15-us-auth-01-login-password-dapat-ditampilkan-dan-disembunyikan-hp.webm) |
| 16 | PR 2 | US-AUTH-03 AC2 menu sesuai peran | desktop: sidebar Admin punya Administrasi, tanpa Tugas saya | US-AUTH-03 AC2 | Lulus, [video](e2e/16-us-auth-03-ac2-menu-sesuai-peran-desktop-sidebar-admin-punya-administr-desktop.webm) | Dilewati |
| 17 | PR 2 | US-AUTH-03 AC2 menu sesuai peran | desktop: sidebar Teknisi punya Tugas saya, tanpa Administrasi | US-AUTH-03 AC2 | Lulus, [video](e2e/17-us-auth-03-ac2-menu-sesuai-peran-desktop-sidebar-teknisi-punya-tugas-s-desktop.webm) | Dilewati |
| 18 | PR 2 | US-AUTH-03 AC2 menu sesuai peran | desktop: sidebar Viewer tanpa Tugas saya dan tanpa Administrasi | US-AUTH-03 AC2 | Lulus, [video](e2e/18-us-auth-03-ac2-menu-sesuai-peran-desktop-sidebar-viewer-tanpa-tugas-sa-desktop.webm) | Dilewati |
| 19 | PR 2 | US-AUTH-03 AC2 menu sesuai peran | HP: bar bawah rina@kampus.ac.id sesuai design.md §5.4 | US-AUTH-03 AC2 | Dilewati | Lulus, [video](e2e/19-us-auth-03-ac2-menu-sesuai-peran-hp-bar-bawah-rina-sesuai-design-md-5-hp.webm) |
| 20 | PR 2 | US-AUTH-03 AC2 menu sesuai peran | HP: bar bawah andi@kampus.ac.id sesuai design.md §5.4 | US-AUTH-03 AC2 | Dilewati | Lulus, [video](e2e/20-us-auth-03-ac2-menu-sesuai-peran-hp-bar-bawah-andi-sesuai-design-md-5-hp.webm) |
| 21 | PR 2 | US-AUTH-03 AC2 menu sesuai peran | HP: bar bawah sari@kampus.ac.id sesuai design.md §5.4 | US-AUTH-03 AC2 | Dilewati | Lulus, [video](e2e/21-us-auth-03-ac2-menu-sesuai-peran-hp-bar-bawah-sari-sesuai-design-md-5-hp.webm) |
| 22 | PR 2 | US-AUTH-03 AC2 menu sesuai peran | HP: menu MOD-10 berisi menu dan tombol Keluar | US-AUTH-03 AC2; MOD-10 | Dilewati | Lulus, [video](e2e/22-us-auth-03-ac2-menu-sesuai-peran-hp-menu-mod-10-berisi-menu-dan-tombol-hp.webm) |
| 23 | PR 2 | keluar dan halaman pesan | Keluar mengakhiri sesi | — | Lulus, [video](e2e/23-keluar-dan-halaman-pesan-keluar-mengakhiri-sesi-desktop.webm) | Dilewati |
| 24 | PR 2 | keluar dan halaman pesan | HAL-30: alamat tidak dikenal → Halaman tidak ditemukan | HAL-30 | Lulus, [video](e2e/24-keluar-dan-halaman-pesan-hal-30-alamat-tidak-dikenal-halaman-tidak-dit-desktop.webm) | Lulus, [video](e2e/24-keluar-dan-halaman-pesan-hal-30-alamat-tidak-dikenal-halaman-tidak-dit-hp.webm) |
| 25 | PR 2 | keluar dan halaman pesan | HAL-29: Admin membuka Tugas saya (khusus Teknisi) → Akses ditolak | HAL-29 | Lulus, [video](e2e/25-keluar-dan-halaman-pesan-hal-29-admin-membuka-tugas-saya-khusus-teknis-desktop.webm) | Lulus, [video](e2e/25-keluar-dan-halaman-pesan-hal-29-admin-membuka-tugas-saya-khusus-teknis-hp.webm) |
| 26 | PR 7 | US-CAB-01 menyambungkan port (Admin) | AC1: Sambungkan dari detail device; Ujung A terisi, port tak cocok disembunyikan; panel dampak terbarui | US-CAB-01 AC1 | Lulus, [video](e2e/26-us-cab-01-menyambungkan-port-admin-ac1-sambungkan-dari-detail-device-u-desktop.webm) | Lulus, [video](e2e/26-us-cab-01-menyambungkan-port-admin-ac1-sambungkan-dari-detail-device-u-hp.webm) |
| 27 | PR 7 | US-CAB-01 menyambungkan port (Admin) | AC6, AC8, T8: tipe terkunci Power untuk port daya; label ganda ditolak; disimpan dengan outlet di Ujung A | US-CAB-01 AC6, AC8 | Lulus, [video](e2e/27-us-cab-01-menyambungkan-port-admin-ac6-ac8-t8-tipe-terkunci-power-untu-desktop.webm) | Lulus, [video](e2e/27-us-cab-01-menyambungkan-port-admin-ac6-ac8-t8-tipe-terkunci-power-untu-hp.webm) |
| 28 | PR 7 | US-CAB-02 mengubah dan melepas cable (Admin) | AC1: ubah warna dan panjang dari daftar; AC2: Lepas cable lewat MOD-06 → port kosong lagi | US-CAB-02 AC1, AC2; MOD-06 | Lulus, [video](e2e/28-us-cab-02-mengubah-dan-melepas-cable-admin-ac1-ubah-warna-dan-panjang-desktop.webm) | Lulus, [video](e2e/28-us-cab-02-mengubah-dan-melepas-cable-admin-ac1-ubah-warna-dan-panjang-hp.webm) |
| 29 | PR 9 | KOM-36 panel dampak data demo (dibaca saja) | US-IMP-03, US-IMP-04: ups-01 (jalur A) → 4 PDU-A ikut mati, device di belakangnya menyala lewat PDU-B kecuali srv-backup-01 | US-IMP-03; US-IMP-04; KOM-36 | Lulus, [video](e2e/29-kom-36-panel-dampak-data-demo-dibaca-saja-us-imp-03-us-imp-04-ups-01-j-desktop.webm) | Lulus, [video](e2e/29-kom-36-panel-dampak-data-demo-dibaca-saja-us-imp-03-us-imp-04-ups-01-j-hp.webm) |
| 30 | PR 7 | US-AUTH-03 Viewer | daftar cable dan panel dampak terbaca tanpa tombol Admin; form → Akses ditolak | US-AUTH-03 | Lulus, [video](e2e/30-us-auth-03-viewer-daftar-cable-dan-panel-dampak-terbaca-tanpa-tombol-a-desktop.webm) | Lulus, [video](e2e/30-us-auth-03-viewer-daftar-cable-dan-panel-dampak-terbaca-tanpa-tombol-a-hp.webm) |
| 31 | PR 16 | US-CAL-01 kalender maintenance | AC1, AC2: Sari melihat WO berwarna status dan tenggat plan terjadwal otomatis | US-CAL-01 AC1, AC2 | Lulus, [video](e2e/31-us-cal-01-kalender-maintenance-ac1-ac2-sari-melihat-wo-berwarna-status-desktop.webm) | Lulus, [video](e2e/31-us-cal-01-kalender-maintenance-ac1-ac2-sari-melihat-wo-berwarna-status-hp.webm) |
| 32 | PR 16 | US-CAL-01 kalender maintenance | navigasi bulan dan filter Jenis Korektif menyembunyikan tenggat plan | US-CAL-01 | Lulus, [video](e2e/32-us-cal-01-kalender-maintenance-navigasi-bulan-dan-filter-jenis-korekti-desktop.webm) | Lulus, [video](e2e/32-us-cal-01-kalender-maintenance-navigasi-bulan-dan-filter-jenis-korekti-hp.webm) |
| 33 | PR 5 | US-CAT-01 manufacturer dan device function (Admin) | AC1: device function wajib memilih kategori; tambah, ubah nama, dan hapus | US-CAT-01 AC1 | Lulus, [video](e2e/33-us-cat-01-manufacturer-dan-device-function-admin-ac1-device-function-w-desktop.webm) | Lulus, [video](e2e/33-us-cat-01-manufacturer-dan-device-function-admin-ac1-device-function-w-hp.webm) |
| 34 | PR 5 | US-CAT-01 manufacturer dan device function (Admin) | AC2: manufacturer yang masih dipakai model tidak dapat dihapus; setelah kosong dapat dihapus | US-CAT-01 AC2 | Lulus, [video](e2e/34-us-cat-01-manufacturer-dan-device-function-admin-ac2-manufacturer-yang-desktop.webm) | Lulus, [video](e2e/34-us-cat-01-manufacturer-dan-device-function-admin-ac2-manufacturer-yang-hp.webm) |
| 35 | PR 5 | Model dan port template (Admin) | US-CAT-02 AC1, AC2, AC3 dan US-CAT-03 AC1: tambah model dengan pola rentang; nama port ganda ditolak | US-CAT-02 AC1, AC2, AC3; US-CAT-03 AC1 | Lulus, [video](e2e/35-model-dan-port-template-admin-us-cat-02-ac1-ac2-ac3-dan-us-cat-03-ac1-desktop.webm) | Lulus, [video](e2e/35-model-dan-port-template-admin-us-cat-02-ac1-ac2-ac3-dan-us-cat-03-ac1-hp.webm) |
| 36 | PR 5 | Model dan port template (Admin) | US-CAT-03 AC2: duplikat model berisi salinan spesifikasi dan port template | US-CAT-03 AC2 | Lulus, [video](e2e/36-model-dan-port-template-admin-us-cat-03-ac2-duplikat-model-berisi-sali-desktop.webm) | Lulus, [video](e2e/36-model-dan-port-template-admin-us-cat-03-ac2-duplikat-model-berisi-sali-hp.webm) |
| 37 | PR 5 | Model dan port template (Admin) | US-CAT-02 AC4, AC5, AC6: model yang dipakai device; spesifikasi terkunci dan hapus ditolak | US-CAT-02 AC4, AC5, AC6 | Lulus, [video](e2e/37-model-dan-port-template-admin-us-cat-02-ac4-ac5-ac6-model-yang-dipakai-desktop.webm) | Lulus, [video](e2e/37-model-dan-port-template-admin-us-cat-02-ac4-ac5-ac6-model-yang-dipakai-hp.webm) |
| 38 | PR 5 | Model dan port template (Admin) | US-CAT-02 AC5: model yang tidak dipakai dihapus langsung dari menu baris daftar | US-CAT-02 AC5 | Lulus, [video](e2e/38-model-dan-port-template-admin-us-cat-02-ac5-model-yang-tidak-dipakai-d-desktop.webm) | Lulus, [video](e2e/38-model-dan-port-template-admin-us-cat-02-ac5-model-yang-tidak-dipakai-d-hp.webm) |
| 39 | PR 5 | Model dan port template (Admin) | US-CAT-02, design.md §6.2: meninggalkan form model yang sudah diubah meminta konfirmasi | US-CAT-02 | Lulus, [video](e2e/39-model-dan-port-template-admin-us-cat-02-design-md-6-2-meninggalkan-for-desktop.webm) | Lulus, [video](e2e/39-model-dan-port-template-admin-us-cat-02-design-md-6-2-meninggalkan-for-hp.webm) |
| 40 | PR 5 | US-AUTH-03 AC2 katalog untuk Teknisi dan Viewer | AC2: rina melihat katalog tanpa tombol tambah, ubah, atau hapus | US-AUTH-03 AC2 | Lulus, [video](e2e/40-us-auth-03-ac2-katalog-untuk-teknisi-dan-viewer-ac2-rina-melihat-katal-desktop.webm) | Lulus, [video](e2e/40-us-auth-03-ac2-katalog-untuk-teknisi-dan-viewer-ac2-rina-melihat-katal-hp.webm) |
| 41 | PR 5 | US-AUTH-03 AC2 katalog untuk Teknisi dan Viewer | AC2: sari melihat katalog tanpa tombol tambah, ubah, atau hapus | US-AUTH-03 AC2 | Lulus, [video](e2e/41-us-auth-03-ac2-katalog-untuk-teknisi-dan-viewer-ac2-sari-melihat-katal-desktop.webm) | Lulus, [video](e2e/41-us-auth-03-ac2-katalog-untuk-teknisi-dan-viewer-ac2-sari-melihat-katal-hp.webm) |
| 42 | PR 13 | US-DASH-01 dashboard | AC1, AC2: lencana status membuka daftar device terfilter; rack di peta membuka detail rack | US-DASH-01 AC1, AC2 | Lulus, [video](e2e/42-us-dash-01-dashboard-ac1-ac2-lencana-status-membuka-daftar-device-terf-desktop.webm) | Lulus, [video](e2e/42-us-dash-01-dashboard-ac1-ac2-lencana-status-membuka-daftar-device-terf-hp.webm) |
| 43 | PR 13 | US-DASH-01 dashboard | AC3: ganti room tanpa meninggalkan dashboard; pilihan room diingat setelah dimuat ulang | US-DASH-01 AC3 | Lulus, [video](e2e/43-us-dash-01-dashboard-ac3-ganti-room-tanpa-meninggalkan-dashboard-pilih-desktop.webm) | Lulus, [video](e2e/43-us-dash-01-dashboard-ac3-ganti-room-tanpa-meninggalkan-dashboard-pilih-hp.webm) |
| 44 | PR 13 | US-DASH-01 dashboard | AC1, AC2: Perlu perhatian dan Garansi membuka detail; Lihat semua membuka daftar terfilter | US-DASH-01 AC1, AC2 | Lulus, [video](e2e/44-us-dash-01-dashboard-ac1-ac2-perlu-perhatian-dan-garansi-membuka-detai-desktop.webm) | Lulus, [video](e2e/44-us-dash-01-dashboard-ac1-ac2-perlu-perhatian-dan-garansi-membuka-detai-hp.webm) |
| 45 | PR 13 | US-DASH-01 dashboard | P2, NFR-02: Viewer melihat dashboard yang sama; urutan bagian mengikuti desktop atau HP | US-DASH-01; NFR-02 | Lulus, [video](e2e/45-us-dash-01-dashboard-p2-nfr-02-viewer-melihat-dashboard-yang-sama-urut-desktop.webm) | Lulus, [video](e2e/45-us-dash-01-dashboard-p2-nfr-02-viewer-melihat-dashboard-yang-sama-urut-hp.webm) |
| 46 | PR 6 | US-DEV-01, US-DEV-02 tambah device dengan pratinjau posisi (Admin) | AC1-AC2, AC7: dari slot kosong elevation, pratinjau merah saat bertabrakan, simpan, port tersalin | US-DEV-01 AC1, AC2, AC7; US-DEV-02 AC1, AC2, AC7 | Lulus, [video](e2e/46-us-dev-01-us-dev-02-tambah-device-dengan-pratinjau-posisi-admin-ac1-ac-desktop.webm) | Lulus, [video](e2e/46-us-dev-01-us-dev-02-tambah-device-dengan-pratinjau-posisi-admin-ac1-ac-hp.webm) |
| 47 | PR 6 | US-DEV-01, US-DEV-02 tambah device dengan pratinjau posisi (Admin) | AC6, AC8, US-RAK-03 AC2: kapasitas daya hanya peringatan; device 0U dan device tanpa rack | US-DEV-01 AC6, AC8; US-DEV-02 AC6, AC8; US-RAK-03 AC2 | Lulus, [video](e2e/47-us-dev-01-us-dev-02-tambah-device-dengan-pratinjau-posisi-admin-ac6-ac-desktop.webm) | Lulus, [video](e2e/47-us-dev-01-us-dev-02-tambah-device-dengan-pratinjau-posisi-admin-ac6-ac-hp.webm) |
| 48 | PR 6 | US-DEV-01 AC4, US-DEV-02 AC9, US-DEV-03 ubah device dan status (Admin) | AC9: pindah ke posisi yang beririsan dengan posisi lamanya; lalu pindah ke Stok lewat MOD-06 | US-DEV-01 AC4; US-DEV-02 AC9; US-DEV-03 AC9; MOD-06 | Lulus, [video](e2e/48-us-dev-01-ac4-us-dev-02-ac9-us-dev-03-ubah-device-dan-status-admin-ac9-desktop.webm) | Lulus, [video](e2e/48-us-dev-01-ac4-us-dev-02-ac9-us-dev-03-ubah-device-dan-status-admin-ac9-hp.webm) |
| 49 | PR 6 | US-DEV-01 AC4, US-DEV-02 AC9, US-DEV-03 ubah device dan status (Admin) | US-DEV-03 AC3: Pensiunkan dari detail device; MOD-06 menyebut penempatan yang dikosongkan | US-DEV-01 AC4; US-DEV-02 AC9; US-DEV-03 AC3; MOD-06 | Lulus, [video](e2e/49-us-dev-01-ac4-us-dev-02-ac9-us-dev-03-ubah-device-dan-status-admin-us-desktop.webm) | Lulus, [video](e2e/49-us-dev-01-ac4-us-dev-02-ac9-us-dev-03-ubah-device-dan-status-admin-us-hp.webm) |
| 50 | PR 6 | US-DEV-05 hapus device (Admin) | AC1: tanpa riwayat WO dihapus beserta port-nya; AC2: dengan riwayat WO → varian informasi | US-DEV-05 AC1, AC2 | Lulus, [video](e2e/50-us-dev-05-hapus-device-admin-ac1-tanpa-riwayat-wo-dihapus-beserta-port-desktop.webm) | Lulus, [video](e2e/50-us-dev-05-hapus-device-admin-ac1-tanpa-riwayat-wo-dihapus-beserta-port-hp.webm) |
| 51 | PR 9 | HAL-08 menu baris (Admin, tinjauan preview PR 9) | Pensiunkan dan Hapus dari menu titik tiga di daftar; dialog sama dengan detail, tetap di daftar | HAL-08 | Lulus, [video](e2e/51-hal-08-menu-baris-admin-tinjauan-preview-pr-9-pensiunkan-dan-hapus-dar-desktop.webm) | Lulus, [video](e2e/51-hal-08-menu-baris-admin-tinjauan-preview-pr-9-pensiunkan-dan-hapus-dar-hp.webm) |
| 52 | PR 6 | HAL-08 daftar device dan hak akses | US-DEV-04 AC2: cari dan filter lewat URL; penanda garansi; Viewer tanpa tombol Admin | US-DEV-04 AC2; HAL-08 | Lulus, [video](e2e/52-hal-08-daftar-device-dan-hak-akses-us-dev-04-ac2-cari-dan-filter-lewat-desktop.webm) | Lulus, [video](e2e/52-hal-08-daftar-device-dan-hak-akses-us-dev-04-ac2-cari-dan-filter-lewat-hp.webm) |
| 53 | PR 6 | HAL-08 daftar device dan hak akses | HAL-09: form yang diubah lalu Batal memunculkan Buang perubahan? | HAL-08; HAL-09 | Lulus, [video](e2e/53-hal-08-daftar-device-dan-hak-akses-hal-09-form-yang-diubah-lalu-batal-desktop.webm) | Lulus, [video](e2e/53-hal-08-daftar-device-dan-hak-akses-hal-09-form-yang-diubah-lalu-batal-hp.webm) |
| 54 | PR 16 | US-QR-03 cetak label massal | AC1: Andi mencentang dua device di daftar lalu Cetak label: dua label di lembar A4 | US-QR-03 AC1 | Lulus, [video](e2e/54-us-qr-03-cetak-label-massal-ac1-andi-mencentang-dua-device-di-daftar-l-desktop.webm) | Lulus, [video](e2e/54-us-qr-03-cetak-label-massal-ac1-andi-mencentang-dua-device-di-daftar-l-hp.webm) |
| 55 | PR 16 | US-QR-03 cetak label massal | AC1: dari detail rack, Cetak label semua device berisi semua device di rack | US-QR-03 AC1 | Lulus, [video](e2e/55-us-qr-03-cetak-label-massal-ac1-dari-detail-rack-cetak-label-semua-dev-desktop.webm) | Lulus, [video](e2e/55-us-qr-03-cetak-label-massal-ac1-dari-detail-rack-cetak-label-semua-dev-hp.webm) |
| 56 | PR 16 | US-QR-03 cetak label massal | Viewer tidak melihat kotak centang dan halaman cetak ditolak | US-QR-03 | Lulus, [video](e2e/56-us-qr-03-cetak-label-massal-viewer-tidak-melihat-kotak-centang-dan-hal-desktop.webm) | Lulus, [video](e2e/56-us-qr-03-cetak-label-massal-viewer-tidak-melihat-kotak-centang-dan-hal-hp.webm) |
| 57 | PR 4 | US-LOC-01 dan US-RAK-01 kelola lokasi (Admin) | AC1: tambah site, room, dan rack lewat modal; AC5: nama yang diubah tampil; AC2, AC3: hapus | US-LOC-01 AC1, AC5, AC2, AC3; US-RAK-01 AC1, AC5, AC2, AC3 | Lulus, [video](e2e/57-us-loc-01-dan-us-rak-01-kelola-lokasi-admin-ac1-tambah-site-room-dan-r-desktop.webm) | Lulus, [video](e2e/57-us-loc-01-dan-us-rak-01-kelola-lokasi-admin-ac1-tambah-site-room-dan-r-hp.webm) |
| 58 | PR 4 | US-LOC-01 dan US-RAK-01 kelola lokasi (Admin) | AC4: nama site yang sudah dipakai ditolak; kolom kosong ditolak | US-LOC-01 AC4; US-RAK-01 AC4 | Lulus, [video](e2e/58-us-loc-01-dan-us-rak-01-kelola-lokasi-admin-ac4-nama-site-yang-sudah-d-desktop.webm) | Lulus, [video](e2e/58-us-loc-01-dan-us-rak-01-kelola-lokasi-admin-ac4-nama-site-yang-sudah-d-hp.webm) |
| 59 | PR 4 | US-LOC-01 dan US-RAK-01 kelola lokasi (Admin) | form yang sudah diubah meminta konfirmasi Buang perubahan? sebelum ditutup | US-LOC-01; US-RAK-01 | Lulus, [video](e2e/59-us-loc-01-dan-us-rak-01-kelola-lokasi-admin-form-yang-sudah-diubah-mem-desktop.webm) | Lulus, [video](e2e/59-us-loc-01-dan-us-rak-01-kelola-lokasi-admin-form-yang-sudah-diubah-mem-hp.webm) |
| 60 | PR 4 | US-AUTH-03 AC2 Lokasi untuk Teknisi dan Viewer | rina@kampus.ac.id: pohon lokasi tampil tanpa tombol tambah dan menu titik tiga | US-AUTH-03 AC2 | Lulus, [video](e2e/60-us-auth-03-ac2-lokasi-untuk-teknisi-dan-viewer-rina-pohon-lokasi-tampi-desktop.webm) | Lulus, [video](e2e/60-us-auth-03-ac2-lokasi-untuk-teknisi-dan-viewer-rina-pohon-lokasi-tampi-hp.webm) |
| 61 | PR 4 | US-AUTH-03 AC2 Lokasi untuk Teknisi dan Viewer | sari@kampus.ac.id: pohon lokasi tampil tanpa tombol tambah dan menu titik tiga | US-AUTH-03 AC2 | Lulus, [video](e2e/61-us-auth-03-ac2-lokasi-untuk-teknisi-dan-viewer-sari-pohon-lokasi-tampi-desktop.webm) | Lulus, [video](e2e/61-us-auth-03-ac2-lokasi-untuk-teknisi-dan-viewer-sari-pohon-lokasi-tampi-hp.webm) |
| 62 | PR 9 | US-MP-01 maintenance plan (Admin) | AC1, AC5, US-IMP-02 AC3: dari tab Maintenance device, panel dampak tampil, teknisi tersaring, checklist disusun, lalu tersimpan | US-MP-01 AC1, AC5; US-IMP-02 AC3 | Lulus, [video](e2e/62-us-mp-01-maintenance-plan-admin-ac1-ac5-us-imp-02-ac3-dari-tab-mainten-desktop.webm) | Lulus, [video](e2e/62-us-mp-01-maintenance-plan-admin-ac1-ac5-us-imp-02-ac3-dari-tab-mainten-hp.webm) |
| 63 | PR 9 | US-MP-01 maintenance plan (Admin) | Validasi HAL-17: device Stok tidak ditawarkan, checklist kosong dan tenggat kemarin ditolak | US-MP-01; HAL-17 | Lulus, [video](e2e/63-us-mp-01-maintenance-plan-admin-validasi-hal-17-device-stok-tidak-dita-desktop.webm) | Lulus, [video](e2e/63-us-mp-01-maintenance-plan-admin-validasi-hal-17-device-stok-tidak-dita-hp.webm) |
| 64 | PR 9 | US-MP-01 maintenance plan (Admin) | Ubah (P2): Simpan nonaktif sampai berubah, device tetap; tenggat terkunci selama ada WO terbuka | US-MP-01 | Lulus, [video](e2e/64-us-mp-01-maintenance-plan-admin-ubah-p2-simpan-nonaktif-sampai-berubah-desktop.webm) | Lulus, [video](e2e/64-us-mp-01-maintenance-plan-admin-ubah-p2-simpan-nonaktif-sampai-berubah-hp.webm) |
| 65 | PR 9 | US-MP-01 maintenance plan (Admin) | AC3, AC4: Nonaktifkan, Aktifkan, Hapus (MOD-06); plan dengan WO → varian informasi | US-MP-01 AC3, AC4; MOD-06 | Lulus, [video](e2e/65-us-mp-01-maintenance-plan-admin-ac3-ac4-nonaktifkan-aktifkan-hapus-mod-desktop.webm) | Lulus, [video](e2e/65-us-mp-01-maintenance-plan-admin-ac3-ac4-nonaktifkan-aktifkan-hapus-mod-hp.webm) |
| 66 | PR 9 | HAL-16 menu baris (Admin, tinjauan preview PR 9) | AC3, AC4: Nonaktifkan dan Hapus dari menu titik tiga di daftar, tetap di daftar | HAL-16 | Lulus, [video](e2e/66-hal-16-menu-baris-admin-tinjauan-preview-pr-9-ac3-ac4-nonaktifkan-dan-desktop.webm) | Lulus, [video](e2e/66-hal-16-menu-baris-admin-tinjauan-preview-pr-9-ac3-ac4-nonaktifkan-dan-hp.webm) |
| 67 | PR 9 | US-AUTH-03: Viewer dan Teknisi hanya melihat | sari@kampus.ac.id: daftar dan detail tanpa tombol Admin; form → Akses ditolak | US-AUTH-03 | Lulus, [video](e2e/67-us-auth-03-viewer-dan-teknisi-hanya-melihat-sari-daftar-dan-detail-tan-desktop.webm) | Lulus, [video](e2e/67-us-auth-03-viewer-dan-teknisi-hanya-melihat-sari-daftar-dan-detail-tan-hp.webm) |
| 68 | PR 9 | US-AUTH-03: Viewer dan Teknisi hanya melihat | rina@kampus.ac.id: daftar dan detail tanpa tombol Admin; form → Akses ditolak | US-AUTH-03 | Lulus, [video](e2e/68-us-auth-03-viewer-dan-teknisi-hanya-melihat-rina-daftar-dan-detail-tan-desktop.webm) | Lulus, [video](e2e/68-us-auth-03-viewer-dan-teknisi-hanya-melihat-rina-daftar-dan-detail-tan-hp.webm) |
| 69 | PR 11 | US-WO-01, US-NOTIF-02 jadwal otomatis (Admin) | P2: Jalankan jadwal otomatis di HAL-13 membuat WO preventif; notifikasi WO belum punya teknisi membuka MOD-08 lalu teknisi ditugaskan | US-WO-01; US-NOTIF-02; HAL-13; MOD-08 | Lulus, [video](e2e/69-us-wo-01-us-notif-02-jadwal-otomatis-admin-p2-jalankan-jadwal-otomatis-desktop.webm) | Lulus, [video](e2e/69-us-wo-01-us-notif-02-jadwal-otomatis-admin-p2-jalankan-jadwal-otomatis-hp.webm) |
| 70 | PR 11 | US-NOTIF-01, US-NOTIF-03 notifikasi Teknisi | AC1-AC2: lonceng berangka, klik membuka WO dan menandai dibaca, Tandai semua sudah dibaca | US-NOTIF-01 AC1, AC2; US-NOTIF-03 AC1, AC2 | Lulus, [video](e2e/70-us-notif-01-us-notif-03-notifikasi-teknisi-ac1-ac2-lonceng-berangka-kl-desktop.webm) | Lulus, [video](e2e/70-us-notif-01-us-notif-03-notifikasi-teknisi-ac1-ac2-lonceng-berangka-kl-hp.webm) |
| 71 | PR 11 | PRD §5 Viewer | Viewer tidak punya lonceng atau tombol Notifikasi, dan HAL-05 ditolak | HAL-05 | Lulus, [video](e2e/71-prd-5-viewer-viewer-tidak-punya-lonceng-atau-tombol-notifikasi-dan-hal-desktop.webm) | Lulus, [video](e2e/71-prd-5-viewer-viewer-tidak-punya-lonceng-atau-tombol-notifikasi-dan-hal-hp.webm) |
| 72 | PR 12 | US-QR-02 pindai QR | AC2: belum login → login → kembali ke device yang dipindai | US-QR-02 AC2 | Lulus, [video](e2e/72-us-qr-02-pindai-qr-ac2-belum-login-login-kembali-ke-device-yang-dipind-desktop.webm) | Lulus, [video](e2e/72-us-qr-02-pindai-qr-ac2-belum-login-login-kembali-ke-device-yang-dipind-hp.webm) |
| 73 | PR 12 | US-QR-02 pindai QR | AC1: sudah login → pindai → detail device (huruf kecil dari pemindai diterima) | US-QR-02 AC1 | Lulus, [video](e2e/73-us-qr-02-pindai-qr-ac1-sudah-login-pindai-detail-device-huruf-kecil-da-desktop.webm) | Lulus, [video](e2e/73-us-qr-02-pindai-qr-ac1-sudah-login-pindai-detail-device-huruf-kecil-da-hp.webm) |
| 74 | PR 12 | US-QR-02 pindai QR | HAL-30: asset tag tidak terdaftar | US-QR-02; HAL-30 | Lulus, [video](e2e/74-us-qr-02-pindai-qr-hal-30-asset-tag-tidak-terdaftar-desktop.webm) | Lulus, [video](e2e/74-us-qr-02-pindai-qr-hal-30-asset-tag-tidak-terdaftar-hp.webm) |
| 75 | PR 12 | US-QR-02 pindai QR | ?next= ke situs lain diabaikan: setelah login tetap di aplikasi | US-QR-02 | Lulus, [video](e2e/75-us-qr-02-pindai-qr-next-ke-situs-lain-diabaikan-setelah-login-tetap-di-desktop.webm) | Lulus, [video](e2e/75-us-qr-02-pindai-qr-next-ke-situs-lain-diabaikan-setelah-login-tetap-di-hp.webm) |
| 76 | PR 12 | US-QR-01 label QR di detail device | Admin melihat label dan mengunduh label-DCM-0001.svg; Viewer tanpa tombol | US-QR-01 | Lulus, [video](e2e/76-us-qr-01-label-qr-di-detail-device-admin-melihat-label-dan-mengunduh-l-desktop.webm) | Lulus, [video](e2e/76-us-qr-01-label-qr-di-detail-device-admin-melihat-label-dan-mengunduh-l-hp.webm) |
| 77 | PR 6 | US-RAK-02 elevation rack data demo | AC1, AC3: RK-A01 tampil 42 nomor U dari U42 ke U1, ringkasan 5,5U terpakai; US-RAK-03 AC1: 4.300 / 5.000 W (86%) | US-RAK-02 AC1, AC3; US-RAK-03 AC1 | Lulus, [video](e2e/77-us-rak-02-elevation-rack-data-demo-ac1-ac3-rk-a01-tampil-42-nomor-u-da-desktop.webm) | Lulus, [video](e2e/77-us-rak-02-elevation-rack-data-demo-ac1-ac3-rk-a01-tampil-42-nomor-u-da-hp.webm) |
| 78 | PR 4 | US-RAK-02 elevation rack data demo | US-AUTH-03 AC2: Viewer tidak mendapat tombol Ubah, Hapus, maupun slot Pasang di sini | US-RAK-02 AC2; US-AUTH-03 AC2 | Lulus, [video](e2e/78-us-rak-02-elevation-rack-data-demo-us-auth-03-ac2-viewer-tidak-mendapa-desktop.webm) | Lulus, [video](e2e/78-us-rak-02-elevation-rack-data-demo-us-auth-03-ac2-viewer-tidak-mendapa-hp.webm) |
| 79 | PR 4 | US-RAK-02 elevation rack data demo | HAL-30: id rack yang tidak ada → Halaman tidak ditemukan | US-RAK-02; HAL-30 | Lulus, [video](e2e/79-us-rak-02-elevation-rack-data-demo-hal-30-id-rack-yang-tidak-ada-halam-desktop.webm) | Lulus, [video](e2e/79-us-rak-02-elevation-rack-data-demo-hal-30-id-rack-yang-tidak-ada-halam-hp.webm) |
| 80 | PR 4 | US-RAK-02 elevation dengan device uji | AC2: full-depth tampil di dua sisi (sisi lain berarsir), half-depth hanya di sisinya; AC4: device 0U di bawah | US-RAK-02 AC2, AC4 | Lulus, [video](e2e/80-us-rak-02-elevation-dengan-device-uji-ac2-full-depth-tampil-di-dua-sis-desktop.webm) | Lulus, [video](e2e/80-us-rak-02-elevation-dengan-device-uji-ac2-full-depth-tampil-di-dua-sis-hp.webm) |
| 81 | PR 4 | US-RAK-02 elevation dengan device uji | AC3: U terpakai per sisi; AC6: estimasi daya dan jumlah device tanpa data daya; US-RAK-03 AC3: tanpa kapasitas | US-RAK-02 AC3, AC6; US-RAK-03 AC3 | Lulus, [video](e2e/81-us-rak-02-elevation-dengan-device-uji-ac3-u-terpakai-per-sisi-ac6-esti-desktop.webm) | Lulus, [video](e2e/81-us-rak-02-elevation-dengan-device-uji-ac3-u-terpakai-per-sisi-ac6-esti-hp.webm) |
| 82 | PR 4 | US-RAK-02 elevation dengan device uji | AC5: keterangan saat disorot, klik membuka detail device | US-RAK-02 AC5 | Lulus, [video](e2e/82-us-rak-02-elevation-dengan-device-uji-ac5-keterangan-saat-disorot-klik-desktop.webm) | Dilewati |
| 83 | PR 4 | US-RAK-02 elevation dengan device uji | AC5 HP: ketukan pertama menampilkan keterangan, ketukan kedua membuka detail; elevation digeser di kotaknya | US-RAK-02 AC5 | Dilewati | Lulus, [video](e2e/83-us-rak-02-elevation-dengan-device-uji-ac5-hp-ketukan-pertama-menampilk-hp.webm) |
| 84 | PR 4 | US-RAK-02 elevation dengan device uji | Admin: slot kosong membuka form device dengan rack, sisi, dan posisi terisi | US-RAK-02 | Lulus, [video](e2e/84-us-rak-02-elevation-dengan-device-uji-admin-slot-kosong-membuka-form-d-desktop.webm) | Lulus, [video](e2e/84-us-rak-02-elevation-dengan-device-uji-admin-slot-kosong-membuka-form-d-hp.webm) |
| 85 | PR 4 | US-RAK-02 elevation dengan device uji | US-RAK-01 AC3: hapus rack berisi device ditolak dengan jumlah device | US-RAK-02 AC3; US-RAK-01 AC3 | Lulus, [video](e2e/85-us-rak-02-elevation-dengan-device-uji-us-rak-01-ac3-hapus-rack-berisi-desktop.webm) | Lulus, [video](e2e/85-us-rak-02-elevation-dengan-device-uji-us-rak-01-ac3-hapus-rack-berisi-hp.webm) |
| 86 | PR 4 | US-RAK-02 elevation dengan device uji | US-RAK-01 AC4: tinggi di bawah U tertinggi terpakai ditolak di kolom tinggi | US-RAK-02 AC4; US-RAK-01 AC4 | Lulus, [video](e2e/86-us-rak-02-elevation-dengan-device-uji-us-rak-01-ac4-tinggi-di-bawah-u-desktop.webm) | Lulus, [video](e2e/86-us-rak-02-elevation-dengan-device-uji-us-rak-01-ac4-tinggi-di-bawah-u-hp.webm) |
| 87 | PR 8 | US-SRCH-01 pencarian device | AC1 desktop: Ctrl K, ketik sebagian nama → hasil beserta lokasi; Enter membuka HAL-04; pilih hasil membuka device | US-SRCH-01 AC1; HAL-04 | Lulus, [video](e2e/87-us-srch-01-pencarian-device-ac1-desktop-ctrl-k-ketik-sebagian-nama-has-desktop.webm) | Dilewati |
| 88 | PR 8 | US-SRCH-01 pencarian device | AC1 HP dan desktop: halaman Pencarian mencari asset tag dan menampilkan lokasinya | US-SRCH-01 AC1 | Lulus, [video](e2e/88-us-srch-01-pencarian-device-ac1-hp-dan-desktop-halaman-pencarian-menca-desktop.webm) | Lulus, [video](e2e/88-us-srch-01-pencarian-device-ac1-hp-dan-desktop-halaman-pencarian-menca-hp.webm) |
| 89 | PR 2 | smoke halaman | halaman login tampil tanpa error dan tanpa scroll horizontal | — | Lulus, [video](e2e/89-smoke-halaman-halaman-login-tampil-tanpa-error-dan-tanpa-scroll-horizo-desktop.webm) | Lulus, [video](e2e/89-smoke-halaman-halaman-login-tampil-tanpa-error-dan-tanpa-scroll-horizo-hp.webm) |
| 90 | PR 1 | smoke halaman | tombol utama memakai token air dan lebih gelap saat disorot | — | Lulus, [video](e2e/90-smoke-halaman-tombol-utama-memakai-token-air-dan-lebih-gelap-saat-diso-desktop.webm) | Lulus, [video](e2e/90-smoke-halaman-tombol-utama-memakai-token-air-dan-lebih-gelap-saat-diso-hp.webm) |
| 91 | PR 1 | smoke halaman | setiap token warna tersedia sebagai variabel CSS di browser | — | Lulus, [video](e2e/91-smoke-halaman-setiap-token-warna-tersedia-sebagai-variabel-css-di-brow-desktop.webm) | Lulus, [video](e2e/91-smoke-halaman-setiap-token-warna-tersedia-sebagai-variabel-css-di-brow-hp.webm) |
| 92 | PR 1 | smoke route | halaman /dev/components tidak tersedia di build produksi | — | Lulus | Lulus |
| 93 | PR 1 | smoke route | route cron menolak tanpa CRON_SECRET | — | Lulus | Lulus |
| 94 | PR 17 | US-AUTH-05 pilihan tema | AC1, AC3: Sari mulai Terang, memilih Gelap dari menu, tetap Gelap setelah dimuat ulang | US-AUTH-05 AC1, AC3 | Lulus, [video](e2e/94-us-auth-05-pilihan-tema-ac1-ac3-sari-mulai-terang-memilih-gelap-dari-m-desktop.webm) | Lulus, [video](e2e/94-us-auth-05-pilihan-tema-ac1-ac3-sari-mulai-terang-memilih-gelap-dari-m-hp.webm) |
| 95 | PR 17 | US-AUTH-05 pilihan tema | AC2: Ikuti sistem mengikuti pengaturan gelap atau terang sistem operasi | US-AUTH-05 AC2 | Lulus, [video](e2e/95-us-auth-05-pilihan-tema-ac2-ikuti-sistem-mengikuti-pengaturan-gelap-at-desktop.webm) | Lulus, [video](e2e/95-us-auth-05-pilihan-tema-ac2-ikuti-sistem-mengikuti-pengaturan-gelap-at-hp.webm) |
| 96 | PR 17 | US-AUTH-05 pilihan tema | AC4: dengan tema Gelap, lembar label tetap putih dan hasil cetak terang | US-AUTH-05 AC4 | Lulus, [video](e2e/96-us-auth-05-pilihan-tema-ac4-dengan-tema-gelap-lembar-label-tetap-putih-desktop.webm) | Lulus, [video](e2e/96-us-auth-05-pilihan-tema-ac4-dengan-tema-gelap-lembar-label-tetap-putih-hp.webm) |
| 97 | PR 8 | US-AUTH-02 kelola user (Admin) | AC1, AC2: tambah Teknisi (keahlian muncul setelah memilih Teknisi), email ganda ditolak, user baru bisa login | US-AUTH-02 AC1, AC2 | Lulus, [video](e2e/97-us-auth-02-kelola-user-admin-ac1-ac2-tambah-teknisi-keahlian-muncul-se-desktop.webm) | Lulus, [video](e2e/97-us-auth-02-kelola-user-admin-ac1-ac2-tambah-teknisi-keahlian-muncul-se-hp.webm) |
| 98 | PR 8 | US-AUTH-02 kelola user (Admin) | AC3, AC5: Nonaktifkan (login ditolak), Aktifkan, lalu Atur ulang password (MOD-12) | US-AUTH-02 AC3, AC5; MOD-12 | Lulus, [video](e2e/98-us-auth-02-kelola-user-admin-ac3-ac5-nonaktifkan-login-ditolak-aktifka-desktop.webm) | Lulus, [video](e2e/98-us-auth-02-kelola-user-admin-ac3-ac5-nonaktifkan-login-ditolak-aktifka-hp.webm) |
| 99 | PR 8 | US-AUTH-02 kelola user (Admin) | AC6: akun sendiri tanpa Nonaktifkan, peran terkunci, tanpa Atur ulang password | US-AUTH-02 AC6 | Lulus, [video](e2e/99-us-auth-02-kelola-user-admin-ac6-akun-sendiri-tanpa-nonaktifkan-peran-desktop.webm) | Lulus, [video](e2e/99-us-auth-02-kelola-user-admin-ac6-akun-sendiri-tanpa-nonaktifkan-peran-hp.webm) |
| 100 | PR 8 | US-AUTH-02 akun sendiri (Admin uji) | ubah nama dan email akun sendiri: Simpan aktif setelah diubah, nama di header langsung berganti, sesi tetap | US-AUTH-02 | Lulus, [video](e2e/100-us-auth-02-akun-sendiri-admin-uji-ubah-nama-dan-email-akun-sendiri-sim-desktop.webm) | Lulus, [video](e2e/100-us-auth-02-akun-sendiri-admin-uji-ubah-nama-dan-email-akun-sendiri-sim-hp.webm) |
| 101 | PR 8 | US-AUTH-02 AC4, US-AUTH-03 AC2 hak akses | Teknisi: halaman User dan Audit log → Akses ditolak; menu Administrasi tidak ada | US-AUTH-02 AC4; US-AUTH-03 AC2 | Lulus, [video](e2e/101-us-auth-02-ac4-us-auth-03-ac2-hak-akses-teknisi-halaman-user-dan-audit-desktop.webm) | Lulus, [video](e2e/101-us-auth-02-ac4-us-auth-03-ac2-hak-akses-teknisi-halaman-user-dan-audit-hp.webm) |
| 102 | PR 8 | US-AUTH-02 AC4, US-AUTH-03 AC2 hak akses | Viewer: halaman User dan Audit log → Akses ditolak; menu Administrasi tidak ada | US-AUTH-02 AC4; US-AUTH-03 AC2 | Lulus, [video](e2e/102-us-auth-02-ac4-us-auth-03-ac2-hak-akses-viewer-halaman-user-dan-audit-desktop.webm) | Lulus, [video](e2e/102-us-auth-02-ac4-us-auth-03-ac2-hak-akses-viewer-halaman-user-dan-audit-hp.webm) |
| 103 | PR 15 | US-WO-08 ekspor Excel rekap work order | AC1, AC2, AC4: Sari menyaring periode tenggat lalu mengunduh rekap yang sama dengan daftar | US-WO-08 AC1, AC2, AC4 | Lulus, [video](e2e/103-us-wo-08-ekspor-excel-rekap-work-order-ac1-ac2-ac4-sari-menyaring-peri-desktop.webm) | Lulus, [video](e2e/103-us-wo-08-ekspor-excel-rekap-work-order-ac1-ac2-ac4-sari-menyaring-peri-hp.webm) |
| 104 | PR 15 | US-WO-08 ekspor Excel rekap work order | AC3: periode terbalik menampilkan pesan dan tombol ekspor nonaktif | US-WO-08 AC3 | Lulus, [video](e2e/104-us-wo-08-ekspor-excel-rekap-work-order-ac3-periode-terbalik-menampilka-desktop.webm) | Lulus, [video](e2e/104-us-wo-08-ekspor-excel-rekap-work-order-ac3-periode-terbalik-menampilka-hp.webm) |
| 105 | PR 14 | US-PHOTO-01 foto bukti work order | AC1-AC3, AC5: Rina menambah dua foto, menghapus satu, lalu menyelesaikan WO; foto tetap tampil tanpa tombol | US-PHOTO-01 AC1, AC3, AC5 | Lulus, [video](e2e/105-us-photo-01-foto-bukti-work-order-ac1-ac3-ac5-rina-menambah-dua-foto-m-desktop.webm) | Lulus, [video](e2e/105-us-photo-01-foto-bukti-work-order-ac1-ac3-ac5-rina-menambah-dua-foto-m-hp.webm) |
| 106 | PR 14 | US-PHOTO-01 foto bukti work order | AC4: Sari melihat foto tanpa tombol; foto tidak dapat dibuka tanpa login | US-PHOTO-01 AC4 | Lulus, [video](e2e/106-us-photo-01-foto-bukti-work-order-ac4-sari-melihat-foto-tanpa-tombol-f-desktop.webm) | Lulus, [video](e2e/106-us-photo-01-foto-bukti-work-order-ac4-sari-melihat-foto-tanpa-tombol-f-hp.webm) |
| 107 | PR 10 | US-WO-02, US-WO-03 WO korektif (Admin) | AC1, US-IMP-02 AC1: dari tab Maintenance device, panel dampak tampil, teknisi tersaring, checklist disusun, lalu tersimpan dengan nomor baru | US-WO-02 AC1; US-WO-03 AC1; US-IMP-02 AC1 | Lulus, [video](e2e/107-us-wo-02-us-wo-03-wo-korektif-admin-ac1-us-imp-02-ac1-dari-tab-mainten-desktop.webm) | Lulus, [video](e2e/107-us-wo-02-us-wo-03-wo-korektif-admin-ac1-us-imp-02-ac1-dari-tab-mainten-hp.webm) |
| 108 | PR 10 | US-WO-02, US-WO-03 WO korektif (Admin) | Validasi HAL-14: kolom wajib, tenggat kemarin ditolak, device Stok tidak ditawarkan | US-WO-02; US-WO-03; HAL-14 | Lulus, [video](e2e/108-us-wo-02-us-wo-03-wo-korektif-admin-validasi-hal-14-kolom-wajib-tengga-desktop.webm) | Lulus, [video](e2e/108-us-wo-02-us-wo-03-wo-korektif-admin-validasi-hal-14-kolom-wajib-tengga-hp.webm) |
| 109 | PR 10 | US-WO-04 pengerjaan (Teknisi) | AC2-AC4: Tugas saya → Mulai → device Maintenance → centang → Selesaikan menunggu catatan → Selesai → device Aktif | US-WO-04 AC2, AC4 | Lulus, [video](e2e/109-us-wo-04-pengerjaan-teknisi-ac2-ac4-tugas-saya-mulai-device-maintenanc-desktop.webm) | Lulus, [video](e2e/109-us-wo-04-pengerjaan-teknisi-ac2-ac4-tugas-saya-mulai-device-maintenanc-hp.webm) |
| 110 | PR 10 | US-WO-03, US-WO-04 tugaskan dan batalkan (Admin) | MOD-08: WO tanpa teknisi → Tugaskan teknisi → Mulai aktif; MOD-07: Batalkan dengan alasan wajib | US-WO-03; US-WO-04; MOD-08; MOD-07 | Lulus, [video](e2e/110-us-wo-03-us-wo-04-tugaskan-dan-batalkan-admin-mod-08-wo-tanpa-teknisi-desktop.webm) | Lulus, [video](e2e/110-us-wo-03-us-wo-04-tugaskan-dan-batalkan-admin-mod-08-wo-tanpa-teknisi-hp.webm) |
| 111 | PR 10 | hak akses (US-WO-04 AC6, PRD §5) | Teknisi lain dan Viewer membaca WO tanpa tombol aksi; form WO korektif ditolak | US-WO-04 AC6 | Lulus, [video](e2e/111-hak-akses-us-wo-04-ac6-prd-5-teknisi-lain-dan-viewer-membaca-wo-tanpa-desktop.webm) | Lulus, [video](e2e/111-hak-akses-us-wo-04-ac6-prd-5-teknisi-lain-dan-viewer-membaca-wo-tanpa-hp.webm) |
| 112 | PR 10 | data demo work order (dibaca saja) | US-WO-05 AC1, AC3: filter terlambat menampilkan WO srv-db-01 dengan lencana Terlambat; Tugas saya Rina berkelompok | US-WO-05 AC1, AC3 | Lulus, [video](e2e/112-data-demo-work-order-dibaca-saja-us-wo-05-ac1-ac3-filter-terlambat-men-desktop.webm) | Lulus, [video](e2e/112-data-demo-work-order-dibaca-saja-us-wo-05-ac1-ac3-filter-terlambat-men-hp.webm) |

## Integrasi (Vitest + database Neon)

### `tests/integration/account-actions.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 16 | server action ganti password sendiri | tanpa login ditolak | Lulus | 17 ms |
| PR 16 | server action ganti password sendiri | AC2: password lama salah atau isian baru berbeda ditolak, password tidak berubah | Lulus | 1915 ms |
| PR 16 | server action ganti password sendiri | AC1: password berganti; sesi lain berakhir, sesi yang dipakai tetap; audit tanpa hash | Lulus | 2222 ms |

### `tests/integration/audit-queries.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 8 | query audit log | US-AUD-01 AC1: terbaru dulu; pelaku nama user atau Sistem; jenis dan nama objek | Lulus | 588 ms |
| PR 8 | query audit log | US-AUD-01 AC2: filter pelaku, termasuk Sistem | Lulus | 674 ms |
| PR 8 | query audit log | US-AUD-01 AC2: filter jenis objek | Lulus | 502 ms |
| PR 8 | query audit log | US-AUD-01 AC2: rentang tanggal WIB; 23.59 ikut hari itu, 00.00 milik hari berikutnya | Lulus | 796 ms |
| PR 8 | query audit log | filter digabung dan halaman 25 baris | Lulus | 643 ms |
| PR 8 | query audit log | KOM-45: id rack diganti nama; objek yang masih ada punya tautan | Lulus | 505 ms |
| PR 8 | query audit log | objek dan rack yang sudah dihapus: tanpa tautan, nama tetap dari saat dicatat | Lulus | 295 ms |
| PR 8 | query audit log | US-AUD-01 AC4: riwayat device hanya catatan device itu, terbaru dulu | Lulus | 502 ms |

### `tests/integration/audit.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | writeAudit (US-AUD-01) | US-AUD-01 AC1: mencatat waktu, pelaku, aksi, objek, dan data sebelum-sesudah | Lulus | 116 ms |
| PR 3 | writeAudit (US-AUD-01) | US-AUD-01 AC1: pelaku kosong berarti Sistem (cron); aksi Buat tanpa data sebelum | Lulus | 140 ms |
| PR 3 | writeAudit (US-AUD-01) | US-AUD-01 AC1: perubahan yang gagal tidak meninggalkan catatan audit | Lulus | 142 ms |
| PR 8 | writeAudit (US-AUD-01) | Ubah tanpa perubahan (selain waktu sistem) tidak dicatat; urutan kunci tidak berpengaruh | Lulus | 84 ms |
| PR 8 | writeAudit (US-AUD-01) | beberapa catatan dalam satu transaksi berurutan sesuai urutan penulisan | Lulus | 169 ms |
| PR 3 | writeAudit (US-AUD-01) | US-AUD-01 AC3: modul audit hanya menyediakan fungsi tulis, tanpa ubah atau hapus | Lulus | 0 ms |

### `tests/integration/auth.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 2 | login (US-AUTH-01) | AC1: andi@kampus.ac.id login berhasil dengan peran admin | Lulus | 250 ms |
| PR 2 | login (US-AUTH-01) | AC1: rina@kampus.ac.id login berhasil dengan peran technician | Lulus | 224 ms |
| PR 2 | login (US-AUTH-01) | AC1: joko@kampus.ac.id login berhasil dengan peran technician | Lulus | 224 ms |
| PR 2 | login (US-AUTH-01) | AC1: sari@kampus.ac.id login berhasil dengan peran viewer | Lulus | 224 ms |
| PR 2 | login (US-AUTH-01) | AC1: email tidak peka huruf besar dan spasi | Lulus | 224 ms |
| PR 2 | login (US-AUTH-01) | AC2: password salah → pesan umum | Lulus | 142 ms |
| PR 2 | login (US-AUTH-01) | AC2: email tidak terdaftar dan isian tidak valid → pesan yang sama | Lulus | 99 ms |
| PR 2 | login (US-AUTH-01) | AC3: akun dinonaktifkan → ditolak dengan pesan yang sama dan sesinya berakhir | Lulus | 1240 ms |
| PR 2 | login (US-AUTH-01) | AC5: pendaftaran mandiri ditolak | Lulus | 48 ms |
| PR 2 | tabel user dan seed | Teknisi wajib punya keahlian (CHECK user_technician_skill) | Lulus | 41 ms |

### `tests/integration/authz.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 2 | authorize (US-AUTH-03) | tanpa sesi → unauthenticated | Lulus | 3 ms |
| PR 2 | authorize (US-AUTH-03) | aksi khusus Admin ditolak untuk technician, walau dikirim langsung ke server | Lulus | 84 ms |
| PR 2 | authorize (US-AUTH-03) | aksi khusus Admin ditolak untuk viewer, walau dikirim langsung ke server | Lulus | 83 ms |
| PR 2 | authorize (US-AUTH-03) | Admin diizinkan dan menerima data user | Lulus | 82 ms |
| PR 2 | authorize (US-AUTH-03) | aksi untuk beberapa peran: Teknisi diizinkan, Viewer tidak | Lulus | 166 ms |

### `tests/integration/cable-actions.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 7 | server action cable › US-AUTH-03 hak akses action cable | AC1: semua action cable ditolak untuk technician, walau dikirim langsung ke server | Lulus | 238 ms |
| PR 7 | server action cable › US-AUTH-03 hak akses action cable | AC1: semua action cable ditolak untuk viewer, walau dikirim langsung ke server | Lulus | 239 ms |
| PR 7 | server action cable › US-AUTH-03 hak akses action cable | AC1: tanpa sesi → ditolak (unauthenticated) | Lulus | 1 ms |
| PR 7 | server action cable › US-CAB-01 menyambungkan dua port | AC1: cable data tersimpan dengan atributnya; satu baris audit dengan kedua ujung terbaca | Lulus | 702 ms |
| PR 7 | server action cable › US-CAB-01 menyambungkan dua port | T8: cable daya yang dipilih dari sisi inlet disimpan dengan port A = outlet | Lulus | 696 ms |
| PR 7 | server action cable › US-CAB-01 menyambungkan dua port | US-IMP-02 AC4: cable baru langsung tampil di panel dampak | Lulus | 194 ms |
| PR 7 | server action cable › US-CAB-01 menyambungkan dua port | AC2: port yang sudah tersambung ditolak, di kolom A maupun B cable lain, dengan label cable-nya | Lulus | 769 ms |
| PR 7 | server action cable › US-CAB-01 menyambungkan dua port | AC3: port data ke port daya ditolak | Lulus | 383 ms |
| PR 7 | server action cable › US-CAB-01 menyambungkan dua port | AC4: inlet ke inlet dan outlet ke outlet ditolak | Lulus | 764 ms |
| PR 7 | server action cable › US-CAB-01 menyambungkan dua port | AC5: dua port di device yang sama ditolak | Lulus | 353 ms |
| PR 7 | server action cable › US-CAB-01 menyambungkan dua port | AC6: label ganda ditolak di kolom label | Lulus | 413 ms |
| PR 7 | server action cable › US-CAB-01 menyambungkan dua port | AC7: device Stok ditolak; device Maintenance (WO Dikerjakan) boleh | Lulus | 914 ms |
| PR 7 | server action cable › US-CAB-01 menyambungkan dua port | AC8: tipe harus cocok dengan jenis port | Lulus | 766 ms |
| PR 7 | server action cable › US-CAB-01 menyambungkan dua port | validasi isian: port sama di kedua ujung, warna di luar daftar, panjang negatif; port tidak ada | Lulus | 475 ms |
| PR 7 | server action cable › US-CAB-01 menyambungkan dua port | TR5: dua Admin menyambung port yang sama bersamaan → satu tersimpan, satu ditolak | Lulus | 757 ms |
| PR 7 | server action cable › US-CAB-02 mengubah dan melepas cable | AC1: atribut dan ujung cable dapat diubah; port sendiri tidak dianggap terpakai; audit sebelum dan sesudah | Lulus | 1631 ms |
| PR 7 | server action cable › US-CAB-02 mengubah dan melepas cable | AC1: aturan US-CAB-01 tetap berlaku saat mengubah (port dipakai cable lain, label ganda) | Lulus | 1356 ms |
| PR 7 | server action cable › US-CAB-02 mengubah dan melepas cable | cable yang sudah tidak ada → not_found | Lulus | 272 ms |
| PR 7 | server action cable › US-CAB-02 mengubah dan melepas cable | AC2: lepas cable → kedua port kosong dan dapat dipakai lagi; audit delete; lepas kedua kali → not_found | Lulus | 1387 ms |

### `tests/integration/cable-queries.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 9 | query cable › HAL-11 daftar cable | 25 baris per halaman urut label; halaman berikutnya lanjut dari label ke-26 (61 cable demo) | Lulus | 240 ms |
| PR 7 | query cable › HAL-11 daftar cable | cari label atau nama device di ujung A maupun B | Lulus | 240 ms |
| PR 7 | query cable › HAL-11 daftar cable | filter tipe dan device (ujung mana pun), bisa digabung dengan cari | Lulus | 311 ms |
| PR 7 | query cable › HAL-11 daftar cable | pilihan filter device: hanya device yang punya cable, urut nama | Lulus | 41 ms |
| PR 7 | query cable › HAL-12 pilihan form cable | hanya device berstatus tersimpan Aktif (US-CAB-01 AC7); port berisi label cable yang memakainya | Lulus | 221 ms |
| PR 7 | query cable › HAL-12 pilihan form cable | device Maintenance (Aktif dengan WO Dikerjakan) tetap dapat dipilih | Lulus | 198 ms |
| PR 7 | query cable › HAL-12 pilihan form cable | mode ubah: port milik cable yang diubah tidak dianggap terpakai | Lulus | 143 ms |
| PR 7 | query cable › HAL-12 pilihan form cable | cable untuk diubah: atribut, port, dan device kedua ujung; id tidak ada → null | Lulus | 195 ms |
| PR 9 | query cable › KOM-36 panel dampak dari data demo (R4) | US-IMP-04: ups-01 (jalur A) → 4 PDU-A ikut mati; device di belakangnya tetap menyala lewat PDU-B, kecuali srv-backup-01 yang PSU2-nya kosong | Lulus | 80 ms |
| PR 9 | query cable › KOM-36 panel dampak dari data demo (R4) | US-IMP-04: ups-02 (jalur B) → 4 PDU-B ikut mati; 18 device tetap menyala lewat PDU-A | Lulus | 81 ms |
| PR 9 | query cable › KOM-36 panel dampak dari data demo (R4) | US-IMP-03: pdu-a01-a → keenam device tetap menyala lewat PDU-B; ups-01 di hulu tanpa label | Lulus | 80 ms |
| PR 9 | query cable › KOM-36 panel dampak dari data demo (R4) | US-IMP-03: pdu-a04-a → srv-backup-01 ikut mati karena hanya PSU1 yang dicolok | Lulus | 78 ms |
| PR 7 | query cable › KOM-36 panel dampak dari data demo (R4) | US-IMP-05: core-sw-01 → 4 switch ToR dan 12 server ikut terputus (arah dari port uplink, BR-22) | Lulus | 79 ms |
| PR 7 | query cable › KOM-36 panel dampak dari data demo (R4) | US-IMP-01: sw-tor-02 → core-sw-01 di hulu, tiga server di hilir ikut terputus | Lulus | 79 ms |
| PR 7 | query cable › KOM-36 panel dampak dari data demo (R4) | US-IMP-01 AC1: srv-db-01 → 3 device di hulu (ToR, dua PDU) dengan pasangan port | Lulus | 78 ms |
| PR 7 | query cable › KOM-36 panel dampak dari data demo (R4) | US-IMP-01 AC2: device tanpa cable → panel kosong | Lulus | 78 ms |
| PR 10 | query cable › KOM-36 panel dampak dari data demo (R4) | P1 PR 10 (BR-21): ups-02 punya WO Dikerjakan → 18 device di belakang ups-01 berlabel jalur cadangan Maintenance | Lulus | 271 ms |
| PR 10 | query cable › KOM-36 panel dampak dari data demo (R4) | P1 PR 10: WO Dikerjakan demo srv-db-01 tidak mengubah panel karena srv-db-01 tidak menyuplai device lain | Lulus | 80 ms |
| PR 7 | query cable › KOM-36 panel dampak dari data demo (R4) | US-IMP-01 AC3 (R4): hasil sama walau ujung A dan B cable data serta daya dicatat terbalik | Lulus | 1036 ms |
| PR 7 | query cable › KOM-36 panel dampak dari data demo (R4) | US-IMP-02 AC4: panel dihitung dari cable saat ini (cable dilepas → device hilang dari panel) | Lulus | 231 ms |

### `tests/integration/calendar-label-queries.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 16 | query kalender dan cetak label | US-CAL-01 AC1: semua WO bertenggat di rentang tampil; filter Jenis Korektif tanpa plan | Lulus | 423 ms |
| PR 16 | query kalender dan cetak label | US-CAL-01 AC2: tenggat plan tanpa WO tampil; setelah ada WO terbuka mulai interval berikutnya | Lulus | 464 ms |
| PR 16 | query kalender dan cetak label | US-QR-03 AC1: device terpilih urut asset tag; semua device satu rack urut posisi dari atas | Lulus | 711 ms |

### `tests/integration/catalog-actions.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 5 | server action katalog › US-AUTH-03 hak akses action katalog | AC1: semua action katalog ditolak untuk technician, walau dikirim langsung ke server | Lulus | 577 ms |
| PR 5 | server action katalog › US-AUTH-03 hak akses action katalog | AC1: semua action katalog ditolak untuk viewer, walau dikirim langsung ke server | Lulus | 565 ms |
| PR 5 | server action katalog › US-AUTH-03 hak akses action katalog | AC1: tanpa sesi → ditolak (unauthenticated) | Lulus | 1 ms |
| PR 5 | server action katalog › US-CAT-01 manufacturer dan device function | manufacturer: tambah, ubah, hapus; setiap perubahan satu baris audit (US-AUD-01 AC1) | Lulus | 814 ms |
| PR 5 | server action katalog › US-CAT-01 manufacturer dan device function | nama manufacturer ganda ditolak di kolom nama | Lulus | 156 ms |
| PR 5 | server action katalog › US-CAT-01 manufacturer dan device function | AC1: device function tanpa kategori ditolak; dengan kategori tersimpan | Lulus | 342 ms |
| PR 5 | server action katalog › US-CAT-01 manufacturer dan device function | nama device function ganda ditolak | Lulus | 153 ms |
| PR 5 | server action katalog › US-CAT-01 manufacturer dan device function | AC2: manufacturer yang masih dipakai model ditolak dengan jumlah model | Lulus | 248 ms |
| PR 5 | server action katalog › US-CAT-01 manufacturer dan device function | AC2: device function yang masih dipakai device ditolak dengan jumlah device | Lulus | 1188 ms |
| PR 5 | server action katalog › US-CAT-01 manufacturer dan device function | AC3: nama device function yang diubah tampil di semua device-nya | Lulus | 1150 ms |
| PR 5 | server action katalog › US-CAT-01 manufacturer dan device function | kategori device function yang dipakai device boleh diubah (keputusan PR 5) | Lulus | 1146 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | AC1, AC2: model tersimpan beserta port template sesuai urutan; audit mencatat port template | Lulus | 725 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | AC1: model 0U disimpan bukan full-depth | Lulus | 552 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | nama model unik per manufacturer; manufacturer lain boleh memakai nama yang sama | Lulus | 742 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | AC3: nama port template ganda di model yang sama ditolak di barisnya | Lulus | 63 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | AC4: port template diubah → device yang sudah ada tidak berubah | Lulus | 1451 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | AC5: model yang masih dipakai device ditolak dengan jumlah device | Lulus | 1297 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | AC5: model tanpa device dihapus beserta port template-nya; audit menyimpan port template | Lulus | 894 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | AC6: tinggi dan full-depth model yang dipakai device tidak dapat diubah | Lulus | 1455 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | AC6: nama, daya maksimum, dan manufacturer model yang dipakai tetap bisa diubah | Lulus | 1541 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | model tanpa device bebas diubah tinggi dan full-depth-nya | Lulus | 1047 ms |
| PR 5 | server action katalog › US-CAT-02 model dan port template | nama model yang diubah langsung tampil di detail rack (nama model device) | Lulus | 1331 ms |
| PR 5 | server action katalog › US-CAT-03 pola rentang lewat server action | AC1: port[1-48] tersimpan sebagai 48 port template port1 sampai port48 | Lulus | 556 ms |
| PR 5 | server action katalog › US-CAT-03 pola rentang lewat server action | AC1: pola tidak valid ditolak di barisnya tanpa menyimpan apa pun | Lulus | 311 ms |

### `tests/integration/catalog-queries.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 5 | query katalog | HAL-20: manufacturer urut nama dengan jumlah model | Lulus | 428 ms |
| PR 5 | query katalog | HAL-20: cari tidak peka huruf besar-kecil; % dan _ dibaca sebagai huruf biasa | Lulus | 361 ms |
| PR 5 | query katalog | HAL-21: device function dengan kategori dan jumlah device | Lulus | 257 ms |
| PR 5 | query katalog | HAL-22: model dengan manufacturer, jumlah port, dan jumlah device; filter manufacturer | Lulus | 336 ms |
| PR 5 | query katalog | HAL-22: cari pada nama model, manufacturer, atau gabungannya | Lulus | 360 ms |
| PR 5 | query katalog | design.md §6.1: 25 baris per halaman; halaman di luar jumlah → halaman terakhir | Lulus | 214 ms |
| PR 5 | query katalog | HAL-24: detail model berisi port template dan device yang memakainya | Lulus | 401 ms |

### `tests/integration/counters.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | counter nomor berurutan (BR-07, BR-15) | BR-07: asset tag berurutan mulai DCM-0001 | Lulus | 173 ms |
| PR 3 | counter nomor berurutan (BR-07, BR-15) | BR-07: transaksi yang gagal tidak membuat nomor melompat | Lulus | 289 ms |
| PR 6 | counter nomor berurutan (BR-07, BR-15) | BR-07: beberapa asset tag sekaligus sama dengan berurutan satu per satu | Lulus | 228 ms |
| PR 3 | counter nomor berurutan (BR-07, BR-15) | BR-15: lima transaksi bersamaan mendapat nomor WO berbeda tanpa celah | Lulus | 315 ms |
| PR 3 | counter nomor berurutan (BR-07, BR-15) | BR-07, BR-15: counter asset tag dan nomor WO tidak saling memengaruhi | Lulus | 293 ms |

### `tests/integration/cron-daily.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 11 | jadwal otomatis harian › data demo (P5) | NFR-06: dijalankan lagi pada hari seed tidak membuat WO atau notifikasi baru | Lulus | 306 ms |
| PR 11 | jadwal otomatis harian › data demo (P5) | US-WO-01 AC4: hari berikutnya WO preventif crac-02 dibuat bila tenggatnya masuk 7 hari | Lulus | 709 ms |
| PR 11 | jadwal otomatis harian › US-WO-01: pembuatan WO preventif | AC1: WO Terjadwal dengan judul, checklist, tenggat, dan teknisi bawaan; dibuat Sistem | Lulus | 879 ms |
| PR 11 | jadwal otomatis harian › US-WO-01: pembuatan WO preventif | BR-18: tenggat 8 hari lagi belum dibuatkan WO | Lulus | 333 ms |
| PR 11 | jadwal otomatis harian › US-WO-01: pembuatan WO preventif | plan tanpa checklist tetap dibuatkan WO tanpa item | Lulus | 692 ms |
| PR 11 | jadwal otomatis harian › US-WO-01: pembuatan WO preventif | AC2, NFR-06: dijalankan dua kali di hari yang sama tidak membuat WO atau notifikasi ganda | Lulus | 966 ms |
| PR 11 | jadwal otomatis harian › US-WO-01: pembuatan WO preventif | AC3, BR-08: plan dengan WO Terjadwal atau Dikerjakan dilewati | Lulus | 1480 ms |
| PR 11 | jadwal otomatis harian › US-WO-01: pembuatan WO preventif | AC3: plan yang WO terakhirnya Selesai atau Dibatalkan dibuatkan WO baru | Lulus | 2307 ms |
| PR 11 | jadwal otomatis harian › US-WO-01: pembuatan WO preventif | AC4: tenggat yang sudah lewat (cron mati) tetap dibuatkan WO dan langsung dilaporkan terlambat | Lulus | 759 ms |
| PR 11 | jadwal otomatis harian › US-WO-01: pembuatan WO preventif | US-MP-01 AC3: plan nonaktif tidak menghasilkan WO | Lulus | 334 ms |
| PR 11 | jadwal otomatis harian › US-WO-01: pembuatan WO preventif | BR-16: plan aktif untuk device Stok (data tidak wajar lewat SQL) dilewati | Lulus | 545 ms |
| PR 11 | jadwal otomatis harian › US-WO-01 AC5, US-NOTIF-02 AC1 (P3): WO belum punya teknisi | WO tanpa teknisi; semua Admin aktif menerima notifikasi, Admin nonaktif tidak | Lulus | 727 ms |
| PR 11 | jadwal otomatis harian › US-WO-01 AC5, US-NOTIF-02 AC1 (P3): WO belum punya teknisi | P3 = A: WO preventif demo tanpa teknisi (WO-0012) sudah dilaporkan sekali saat seed | Lulus | 301 ms |
| PR 11 | jadwal otomatis harian › US-WO-01 AC5, US-NOTIF-02 AC1 (P3): WO belum punya teknisi | BR-12: teknisi bawaan nonaktif atau berkeahlian lain tidak dipasang | Lulus | 1244 ms |
| PR 11 | jadwal otomatis harian › US-WO-01 AC5, US-NOTIF-02 AC1 (P3): WO belum punya teknisi | WO korektif tanpa teknisi tidak dilaporkan (dibuat Admin dengan sengaja) | Lulus | 303 ms |
| PR 11 | jadwal otomatis harian › US-NOTIF-01 AC2 (P4): pengingat tenggat | sekali per WO saat tenggat tinggal 3 hari atau kurang | Lulus | 1935 ms |
| PR 11 | jadwal otomatis harian › US-NOTIF-01 AC2 (P4): pengingat tenggat | teknisi pengganti menerima pengingatnya sendiri | Lulus | 1000 ms |
| PR 11 | jadwal otomatis harian › US-NOTIF-01 AC2 (P4): pengingat tenggat | WO tertutup dan teknisi nonaktif tidak diingatkan | Lulus | 394 ms |
| PR 11 | jadwal otomatis harian › US-NOTIF-02 AC2: WO terlambat | ke semua Admin aktif sekali per WO; hari tenggat itu sendiri belum | Lulus | 1726 ms |
| PR 11 | jadwal otomatis harian › US-NOTIF-02 AC2: WO terlambat | WO-0010 demo (terlambat) sudah dilaporkan ke Andi saat seed, tidak diulang | Lulus | 304 ms |
| PR 11 | jadwal otomatis harian › cron_runs (risiko R2) | berhasil: tanggal WIB, waktu mulai dan selesai, ringkasan, pemicu | Lulus | 726 ms |
| PR 11 | jadwal otomatis harian › cron_runs (risiko R2) | satu plan gagal tidak membatalkan plan lain; kegagalan tercatat dan nomor WO tidak melompat | Lulus | 1816 ms |
| PR 11 | jadwal otomatis harian › cron_runs (risiko R2) | langkah notifikasi yang gagal tidak menghentikan langkah lain | Lulus | 935 ms |
| PR 11 | jadwal otomatis harian › eksekusi bersamaan (Vercel dan tombol Admin) | AC2, BR-08: dua eksekusi bersamaan membuat tepat satu WO per plan dan notifikasi tanpa ganda | Lulus | 1883 ms |

### `tests/integration/dashboard-queries.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 13 | query dashboard | AC1, T14: jumlah device per status sama dengan HAL-08 per status; srv-db-01 terhitung Maintenance | Lulus | 549 ms |
| PR 13 | query dashboard | AC1, AC3: peta room berisi site, room beserta jumlah rack, dan device tanpa rack per room | Lulus | 42 ms |
| PR 13 | query dashboard | BR-04, BR-19: utilisasi dan estimasi daya setiap rack sama dengan pohon lokasi (HAL-06) | Lulus | 175 ms |
| PR 13 | query dashboard | KOM-34: elevation mini menggambar device ber-U (bukan PDU 0U) dengan warna device function | Lulus | 42 ms |
| PR 13 | query dashboard | AC1, BR-10: Perlu perhatian berisi WO terlambat lalu WO bertenggat 7 hari ke depan, sama dengan filter HAL-13 7 hari ke depan | Lulus | 128 ms |
| PR 13 | query dashboard | AC1: WO bertenggat 8 hari lagi dan WO tertutup tidak masuk Perlu perhatian | Lulus | 753 ms |
| PR 13 | query dashboard | AC1: Garansi berisi device habis lalu yang paling dekat habis, sama dengan filter HAL-08 Habis atau segera habis | Lulus | 128 ms |
| PR 13 | query dashboard | §6.4: tanpa device sama sekali, dashboard berisi hitungan langkah awal | Lulus | 671 ms |

### `tests/integration/db.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 1 | koneksi database | select 1 | Lulus | 170 ms |
| PR 1 | koneksi database | transaksi interaktif tersedia | Lulus | 99 ms |

### `tests/integration/device-actions.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 6 | server action device › US-AUTH-03 hak akses action device | AC1: semua action device ditolak untuk technician, walau dikirim langsung ke server | Lulus | 330 ms |
| PR 6 | server action device › US-AUTH-03 hak akses action device | AC1: semua action device ditolak untuk viewer, walau dikirim langsung ke server | Lulus | 324 ms |
| PR 6 | server action device › US-AUTH-03 hak akses action device | AC1: tanpa sesi → ditolak (unauthenticated) | Lulus | 1 ms |
| PR 6 | server action device › US-DEV-01 mendaftarkan device dari model | AC1: device tersimpan dan port terbentuk dari port template model (BR-20); satu baris audit | Lulus | 578 ms |
| PR 6 | server action device › US-DEV-01 mendaftarkan device dari model | AC2: asset tag berurutan (DCM-0001, DCM-0002, ...), tanpa lompatan saat gagal | Lulus | 1147 ms |
| PR 6 | server action device › US-DEV-01 mendaftarkan device dari model | AC3: nama yang sudah dipakai ditolak di kolom nama | Lulus | 264 ms |
| PR 6 | server action device › US-DEV-01 mendaftarkan device dari model | AC3: serial yang sudah dipakai ditolak dengan nama pemiliknya; serial kosong boleh berulang | Lulus | 1146 ms |
| PR 6 | server action device › US-DEV-01 mendaftarkan device dari model | AC4: asset tag tidak dapat diubah lewat ubah device | Lulus | 832 ms |
| PR 6 | server action device › US-DEV-01 mendaftarkan device dari model | AC5: data pembelian dan garansi boleh kosong; bila diisi tersimpan | Lulus | 925 ms |
| PR 6 | server action device › US-DEV-01 mendaftarkan device dari model | model tidak dapat diubah: ubah device tetap memakai model lama | Lulus | 831 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | AC1, AC3: half-depth di U10 depan berhasil, lalu half-depth di U10 belakang juga berhasil | Lulus | 963 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | AC2: full-depth di U10 → pemasangan di U10 sisi mana pun ditolak dengan nama device-nya | Lulus | 992 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | AC4: half-depth di U10 belakang → full-depth di U10 ditolak | Lulus | 734 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | AC5: rack 42U → device 2U di U42 ditolak karena melebihi tinggi rack | Lulus | 285 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | AC6: model 0U di rack tersimpan tanpa sisi dan posisi U, dan tampil di daftar 0U | Lulus | 541 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | AC7: device 2U di U5 menempati U5 dan U6 (posisi = U terbawah) | Lulus | 825 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | AC8: device Aktif tanpa rack tersimpan sebagai device di lantai room | Lulus | 648 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | AC9: pindah ke posisi yang beririsan dengan posisi lamanya sendiri berhasil; ke device lain ditolak | Lulus | 2915 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | pindah ke rack lain: rack baru diperiksa, posisi lama dikosongkan | Lulus | 1297 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | rack harus di room yang dipilih | Lulus | 307 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | sisi dan posisi U wajib bila di rack dan model bukan 0U | Lulus | 267 ms |
| PR 6 | server action device › US-DEV-02 validasi posisi di server (PRD §11 R1) | US-RAK-03 AC2: melebihi kapasitas daya rack hanya peringatan, penyimpanan tetap berhasil | Lulus | 1039 ms |
| PR 6 | server action device › US-DEV-03 status device (PRD §11 R3) | AC1, AC2: Stok tanpa penempatan tersimpan; Stok dengan penempatan ditolak | Lulus | 660 ms |
| PR 6 | server action device › US-DEV-03 status device (PRD §11 R3) | AC4: Maintenance tidak dapat dipilih manual | Lulus | 80 ms |
| PR 8 | server action device › US-DEV-03 status device (PRD §11 R3) | pindah ke stok: di audit log device tampil di atas cable yang dilepas (urutan tetap) | Lulus | 2376 ms |
| PR 6 | server action device › US-DEV-03 status device (PRD §11 R3) | AC3: Pensiunkan → penempatan dikosongkan, cable dilepas, plan nonaktif, WO Terjadwal dibatalkan; audit tiap perubahan | Lulus | 2528 ms |
| PR 6 | server action device › US-DEV-03 status device (PRD §11 R3) | AC3: pindah ke Stok lewat form ubah juga menjalankan dampak yang sama | Lulus | 1913 ms |
| PR 6 | server action device › US-DEV-03 status device (PRD §11 R3) | AC5: ada WO Dikerjakan → perubahan status ditolak dengan nomor WO-nya | Lulus | 1037 ms |
| PR 6 | server action device › US-DEV-03 status device (PRD §11 R3) | BR-11: device dengan WO Dikerjakan tampil Maintenance; penempatan tetap bisa diubah | Lulus | 1325 ms |
| PR 6 | server action device › US-DEV-03 status device (PRD §11 R3) | Pensiun → Aktif boleh (device dipasang ulang) | Lulus | 963 ms |
| PR 6 | server action device › US-DEV-05 hapus device (BR-14) | AC1: tanpa riwayat WO → device, port, cable, dan maintenance plan terhapus; audit per baris | Lulus | 2039 ms |
| PR 9 | server action device › US-DEV-05 hapus device (BR-14) | menu baris HAL-08: data MOD-06 sama dengan header HAL-10 (port, cable, plan, WO) | Lulus | 1505 ms |
| PR 6 | server action device › US-DEV-05 hapus device (BR-14) | AC2: punya riwayat WO (Selesai atau Dibatalkan) → ditolak dengan saran Pensiun | Lulus | 1609 ms |

### `tests/integration/device-queries.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 6 | query device › HAL-08 daftar device | 25 baris per halaman, urut nama; halaman 2 berisi sisanya | Lulus | 238 ms |
| PR 6 | query device › HAL-08 daftar device | baris berisi asset tag, function, model, lokasi singkat, status, dan garansi | Lulus | 391 ms |
| PR 6 | query device › HAL-08 daftar device | cari pada nama, asset tag, dan serial (tanpa beda huruf besar kecil) | Lulus | 353 ms |
| PR 6 | query device › HAL-08 daftar device | filter status Stok, Pensiun, dan Maintenance (dari WO Dikerjakan, T14) | Lulus | 632 ms |
| PR 6 | query device › HAL-08 daftar device | filter device function, room, rack, dan Tanpa rack | Lulus | 428 ms |
| PR 6 | query device › HAL-08 daftar device | filter garansi: habis dan segera habis (≤ 30 hari); batas hari ke-30 ikut | Lulus | 392 ms |
| PR 13 | query device › HAL-08 daftar device | P1 PR 13: filter habis atau segera habis menggabungkan keduanya (isi Lihat semua Garansi) | Lulus | 234 ms |
| PR 6 | query device › HAL-08 daftar device | pilihan filter: device function, room, dan rack berurutan nama | Lulus | 135 ms |
| PR 6 | query device › HAL-09 pilihan form | model dengan tinggi, kedalaman, dan daya; rack dengan isinya untuk pratinjau | Lulus | 124 ms |
| PR 6 | query device › HAL-10 detail device | identitas, lokasi lengkap, port dari model, dan isi rack untuk elevation mini | Lulus | 191 ms |
| PR 7 | query device › HAL-10 detail device | tab Port & cable: setiap port dengan device · port di ujung lain dan label cable (PR 7) | Lulus | 102 ms |
| PR 6 | query device › HAL-10 detail device | device Stok tanpa penempatan: lokasi kosong, tanpa isi rack | Lulus | 116 ms |
| PR 6 | query device › HAL-10 detail device | id yang tidak ada → null | Lulus | 40 ms |
| PR 12 | query device › tujuan pindai QR: cari lewat asset tag (US-QR-02) | asset tag demo → device yang benar (AC1) | Lulus | 76 ms |
| PR 12 | query device › tujuan pindai QR: cari lewat asset tag (US-QR-02) | asset tag tidak terdaftar → null | Lulus | 38 ms |
| PR 12 | query device › tujuan pindai QR: cari lewat asset tag (US-QR-02) | nama device diubah: QR lama tetap membuka device yang sama (AC3) | Lulus | 191 ms |
| PR 12 | query device › tujuan pindai QR: cari lewat asset tag (US-QR-02) | device Pensiun tetap ditemukan (stiker masih menempel di barangnya) | Lulus | 77 ms |

### `tests/integration/location-actions.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 6 | server action lokasi › US-RAK-02 data demo lokasi | AC1: Gedung A berisi RK-A01 s.d. RK-A04 (42U), Gedung B kosong; RK-A01 4.300 / 5.000 W (device seed PR 6) | Lulus | 201 ms |
| PR 4 | server action lokasi › US-AUTH-03 hak akses action lokasi | AC1: semua action lokasi ditolak untuk technician, walau dikirim langsung ke server | Lulus | 704 ms |
| PR 4 | server action lokasi › US-AUTH-03 hak akses action lokasi | AC1: semua action lokasi ditolak untuk viewer, walau dikirim langsung ke server | Lulus | 696 ms |
| PR 4 | server action lokasi › US-AUTH-03 hak akses action lokasi | AC1: tanpa sesi → ditolak (unauthenticated) | Lulus | 1 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC1: Admin membuat site lalu room di dalamnya; relasi benar dan audit tercatat | Lulus | 730 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC1: nama kosong ditolak dengan pesan di kolomnya | Lulus | 79 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC4: nama site yang sudah dipakai ditolak | Lulus | 459 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC4: nama room ganda di site yang sama ditolak; di site lain boleh | Lulus | 1369 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC4: mengganti nama site menjadi nama site lain ditolak | Lulus | 761 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC5: nama site dan room yang diubah tampil di pohon lokasi dan detail rack | Lulus | 1684 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC6: room dipindah ke site lain, rack dan device ikut tanpa perubahan posisi | Lulus | 1917 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC6: nama room harus unik di site tujuan | Lulus | 1415 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC2: hapus room berisi rack dan device ditolak dengan jumlah keduanya | Lulus | 1495 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC2: hapus room yang hanya berisi device tanpa rack juga ditolak | Lulus | 997 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC2: room kosong terhapus dan penghapusannya tercatat di audit | Lulus | 997 ms |
| PR 4 | server action lokasi › US-LOC-01 site dan room | AC3: hapus site berisi room ditolak dengan jumlah room; site kosong terhapus | Lulus | 1723 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC1: rack tersimpan dengan nama, room, dan tinggi 42U; audit tercatat | Lulus | 959 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC1: tinggi di luar 1-60U ditolak | Lulus | 653 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC2: nama rack ganda di room yang sama ditolak; di room lain boleh | Lulus | 1721 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC3: hapus rack berisi device ditolak; rack kosong terhapus | Lulus | 1919 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC4: tinggi kurang dari U tertinggi terpakai ditolak; tepat sama diterima | Lulus | 1725 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC5: rack dipindah ke room lain, device ikut dengan U dan sisi yang sama, audit per device | Lulus | 2150 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC5: nama rack harus unik di room tujuan | Lulus | 1760 ms |
| PR 4 | server action lokasi › US-RAK-01 rack | AC1: rack yang sudah dihapus → tidak ditemukan | Lulus | 1378 ms |
| PR 4 | server action lokasi › US-RAK-03 kapasitas daya rack | AC1: kapasitas daya tersimpan dan tampil sebagai persentase; AC3: dapat dikosongkan | Lulus | 1571 ms |

### `tests/integration/location-queries.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 4 | US-RAK-02 query elevation dan pohon lokasi | AC3: U terpakai per sisi dan AC6: estimasi daya dihitung dari device di rack | Lulus | 994 ms |
| PR 4 | US-RAK-02 query elevation dan pohon lokasi | AC2: device membawa model, full-depth, sisi, dan posisi untuk elevation | Lulus | 494 ms |
| PR 4 | US-RAK-02 query elevation dan pohon lokasi | AC1: device Aktif dengan WO Dikerjakan tampil berstatus Maintenance (BR-11) | Lulus | 532 ms |
| PR 4 | US-RAK-02 query elevation dan pohon lokasi | AC1: rack yang tidak ada → null (HAL-30) | Lulus | 114 ms |
| PR 4 | US-RAK-02 query elevation dan pohon lokasi | AC3: pohon lokasi berisi ringkasan rack, device tanpa rack, dan jumlah device room | Lulus | 654 ms |

### `tests/integration/notification-actions.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 11 | notifikasi dan jadwal otomatis manual › US-NOTIF-03 AC1, AC3: lonceng dan daftar hanya milik sendiri | Andi: 2 belum dibaca, WO tanpa teknisi dan WO terlambat (P5) | Lulus | 189 ms |
| PR 11 | notifikasi dan jadwal otomatis manual › US-NOTIF-03 AC1, AC3: lonceng dan daftar hanya milik sendiri | Rina dan Joko masing-masing hanya melihat 2 pengingat miliknya | Lulus | 180 ms |
| PR 11 | notifikasi dan jadwal otomatis manual › US-NOTIF-03 AC1, AC3: lonceng dan daftar hanya milik sendiri | PRD §5: Viewer dan tanpa login ditolak | Lulus | 61 ms |
| PR 11 | notifikasi dan jadwal otomatis manual › US-NOTIF-03 AC1, AC3: lonceng dan daftar hanya milik sendiri | lonceng paling banyak 5 terbaru; HAL-05 25 per halaman, terbaru di atas | Lulus | 354 ms |
| PR 11 | notifikasi dan jadwal otomatis manual › US-NOTIF-03 AC2: membuka dan menandai sudah dibaca | membuka notifikasi sendiri menandainya dibaca dan mengarah ke HAL-15 | Lulus | 359 ms |
| PR 11 | notifikasi dan jadwal otomatis manual › US-NOTIF-03 AC2: membuka dan menandai sudah dibaca | WO tanpa teknisi membuka HAL-15 dengan MOD-08 (?tugaskan=1) | Lulus | 118 ms |
| PR 11 | notifikasi dan jadwal otomatis manual › US-NOTIF-03 AC2: membuka dan menandai sudah dibaca | AC3: notifikasi milik orang lain tidak dapat dibuka dan tidak berubah | Lulus | 149 ms |
| PR 11 | notifikasi dan jadwal otomatis manual › US-NOTIF-03 AC2: membuka dan menandai sudah dibaca | id tidak sah ditolak validasi; Viewer ditolak | Lulus | 150 ms |
| PR 11 | notifikasi dan jadwal otomatis manual › US-NOTIF-03 AC2: membuka dan menandai sudah dibaca | Tandai semua sudah dibaca hanya mengubah notifikasi milik sendiri | Lulus | 388 ms |
| PR 11 | notifikasi dan jadwal otomatis manual › tombol Jalankan jadwal otomatis (P2) | hanya Admin; Teknisi, Viewer, dan tanpa login ditolak tanpa menjalankan cron | Lulus | 178 ms |
| PR 11 | notifikasi dan jadwal otomatis manual › tombol Jalankan jadwal otomatis (P2) | Admin: WO dibuat Sistem, Andi tercatat di cron_runs, keterangan HAL-13 diperbarui | Lulus | 1038 ms |

### `tests/integration/plan-actions.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 9 | server action maintenance plan › buat (US-MP-01 AC1, AC2, AC5) | US-MP-01 AC1: plan tersimpan aktif dengan checklist berurutan dan satu audit beserta checklist | Lulus | 407 ms |
| PR 9 | server action maintenance plan › buat (US-MP-01 AC1, AC2, AC5) | US-MP-01 AC2, BR-16: device srv-app-03 (Stok/Pensiun) ditolak | Lulus | 186 ms |
| PR 9 | server action maintenance plan › buat (US-MP-01 AC1, AC2, AC5) | US-MP-01 AC2, BR-16: device srv-old-01 (Stok/Pensiun) ditolak | Lulus | 185 ms |
| PR 9 | server action maintenance plan › buat (US-MP-01 AC1, AC2, AC5) | BR-16: device berstatus Maintenance (ada WO Dikerjakan) boleh diberi plan | Lulus | 308 ms |
| PR 9 | server action maintenance plan › buat (US-MP-01 AC1, AC2, AC5) | US-MP-01 AC5, BR-12: teknisi dengan keahlian tidak cocok ditolak di kolom teknisi | Lulus | 215 ms |
| PR 9 | server action maintenance plan › buat (US-MP-01 AC1, AC2, AC5) | BR-12: teknisi nonaktif dan user bukan Teknisi ditolak | Lulus | 431 ms |
| PR 9 | server action maintenance plan › buat (US-MP-01 AC1, AC2, AC5) | BR-12: teknisi Keduanya diterima untuk device IT maupun Fasilitas | Lulus | 644 ms |
| PR 9 | server action maintenance plan › buat (US-MP-01 AC1, AC2, AC5) | P3: tenggat sebelum hari ini WIB ditolak; tepat hari ini diterima | Lulus | 430 ms |
| PR 9 | server action maintenance plan › buat (US-MP-01 AC1, AC2, AC5) | checklist kosong ditolak skema yang sama dengan form (PRD Lampiran C) | Lulus | 94 ms |
| PR 9 | server action maintenance plan › buat (US-MP-01 AC1, AC2, AC5) | device yang tidak ada ditolak sebagai tidak ditemukan | Lulus | 154 ms |
| PR 9 | server action maintenance plan › ubah (keputusan PR 9, P2 dan P3) | judul, interval, teknisi, dan checklist berubah; item diganti dan audit mencatat sebelum-sesudah | Lulus | 858 ms |
| PR 9 | server action maintenance plan › ubah (keputusan PR 9, P2 dan P3) | Simpan tanpa perubahan tidak menulis audit | Lulus | 677 ms |
| PR 9 | server action maintenance plan › ubah (keputusan PR 9, P2 dan P3) | P2: device tidak berubah walau device lain ikut dikirim | Lulus | 734 ms |
| PR 9 | server action maintenance plan › ubah (keputusan PR 9, P2 dan P3) | P2: selama ada WO terbuka tenggat tidak dapat diubah, tetapi kolom lain tetap bisa | Lulus | 1038 ms |
| PR 9 | server action maintenance plan › ubah (keputusan PR 9, P2 dan P3) | P3: plan yang tenggatnya sudah lewat tetap bisa disimpan bila tenggat tidak diubah | Lulus | 1012 ms |
| PR 9 | server action maintenance plan › ubah (keputusan PR 9, P2 dan P3) | BR-12: teknisi bawaan yang diganti ke teknisi tidak cocok ditolak saat ubah | Lulus | 612 ms |
| PR 9 | server action maintenance plan › nonaktifkan dan aktifkan (US-MP-01 AC3) | US-MP-01 AC3: nonaktifkan; WO terbuka tetap ada dan perubahan tercatat | Lulus | 668 ms |
| PR 9 | server action maintenance plan › nonaktifkan dan aktifkan (US-MP-01 AC3) | nonaktifkan plan yang sudah nonaktif tidak menulis audit lagi | Lulus | 734 ms |
| PR 9 | server action maintenance plan › nonaktifkan dan aktifkan (US-MP-01 AC3) | US-MP-01 AC3: aktifkan kembali; tenggat yang belum lewat tetap | Lulus | 863 ms |
| PR 9 | server action maintenance plan › nonaktifkan dan aktifkan (US-MP-01 AC3) | P4: aktifkan plan yang tenggatnya sudah lewat → dimajukan per interval, tidak sebelum hari ini | Lulus | 613 ms |
| PR 9 | server action maintenance plan › nonaktifkan dan aktifkan (US-MP-01 AC3) | BR-16: plan device Pensiun tidak dapat diaktifkan (srv-old-01 di data demo) | Lulus | 304 ms |
| PR 9 | server action maintenance plan › hapus (US-MP-01 AC4, BR-14) | US-MP-01 AC4: plan tanpa WO dihapus permanen beserta checklist; audit menyimpan isinya | Lulus | 644 ms |
| PR 9 | server action maintenance plan › hapus (US-MP-01 AC4, BR-14) | US-MP-01 AC4, BR-14: plan dengan riwayat WO ditolak dengan saran menonaktifkan | Lulus | 553 ms |
| PR 9 | server action maintenance plan › hak akses (US-AUTH-03 AC1, PRD §5) | semua action plan ditolak untuk technician | Lulus | 561 ms |
| PR 9 | server action maintenance plan › hak akses (US-AUTH-03 AC1, PRD §5) | semua action plan ditolak untuk viewer | Lulus | 553 ms |
| PR 9 | server action maintenance plan › hak akses (US-AUTH-03 AC1, PRD §5) | tanpa login ditolak | Lulus | 1 ms |
| PR 9 | server action maintenance plan › hak akses (US-AUTH-03 AC1, PRD §5) | plan yang tidak ada: ubah, nonaktifkan, aktifkan, dan hapus menjawab tidak ditemukan | Lulus | 703 ms |
| PR 9 | server action maintenance plan | menu baris HAL-16: data MOD-06 sama dengan header HAL-18 (jumlah item, riwayat WO, WO terbuka, hari ini WIB) | Lulus | 656 ms |
| PR 9 | server action maintenance plan | US-IMP-02 AC3: panel dampak HAL-17 untuk device terpilih (ups-01 menyuplai 4 PDU-A) | Lulus | 130 ms |

### `tests/integration/plan-queries.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 9 | query maintenance plan › HAL-16 daftar | aktif dulu, lalu tenggat terdekat; plan nonaktif di akhir | Lulus | 81 ms |
| PR 9 | query maintenance plan › HAL-16 daftar | cari judul atau nama device, beberapa kata sekaligus | Lulus | 388 ms |
| PR 9 | query maintenance plan › HAL-16 daftar | filter status dan device | Lulus | 269 ms |
| PR 9 | query maintenance plan › HAL-16 daftar | pilihan filter device: hanya device yang punya plan (srv-lms-02 tidak) | Lulus | 41 ms |
| PR 9 | query maintenance plan › HAL-18 detail | checklist berurutan, teknisi bawaan, kategori device; belum ada WO | Lulus | 239 ms |
| PR 9 | query maintenance plan › HAL-18 detail | tabel WO terbaru dulu; WO terbuka dikenali (BR-08) | Lulus | 306 ms |
| PR 9 | query maintenance plan › HAL-18 detail | plan yang tidak ada → null | Lulus | 39 ms |
| PR 9 | query maintenance plan › HAL-17 pilihan form | BR-16: hanya device Aktif/Maintenance; 3 device Stok/Pensiun disembunyikan | Lulus | 135 ms |
| PR 9 | query maintenance plan › HAL-17 pilihan form | mode ubah: device plan tetap dimuat walau Pensiun | Lulus | 70 ms |
| PR 9 | query maintenance plan › HAL-17 pilihan form | BR-12: semua Teknisi beserta keahlian dan statusnya (Admin dan Viewer tidak) | Lulus | 40 ms |
| PR 9 | query maintenance plan | tab Maintenance HAL-10: plan aktif device saja, tenggat terdekat dulu | Lulus | 232 ms |

### `tests/integration/schema.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | skema database: constraint › lokasi | US-LOC-01 AC4: nama site unik | Lulus | 299 ms |
| PR 3 | skema database: constraint › lokasi | US-LOC-01 AC4: nama room unik di site yang sama, boleh sama di site lain | Lulus | 529 ms |
| PR 3 | skema database: constraint › lokasi | US-RAK-01 AC1: tinggi rack bawaan 42U dan harus 1-60 | Lulus | 527 ms |
| PR 3 | skema database: constraint › lokasi | US-RAK-01 AC2: nama rack unik di room yang sama | Lulus | 407 ms |
| PR 3 | skema database: constraint › lokasi | kapasitas daya rack, bila diisi, harus lebih dari 0 | Lulus | 411 ms |
| PR 3 | skema database: constraint › lokasi | BR-14: room yang masih berisi rack tidak bisa dihapus (RESTRICT) | Lulus | 412 ms |
| PR 3 | skema database: constraint › katalog | tinggi model 0-60 (0 = device 0U) dan daya maksimum tidak negatif | Lulus | 585 ms |
| PR 3 | skema database: constraint › katalog | BR-22: uplink hanya untuk port template jenis data | Lulus | 409 ms |
| PR 3 | skema database: constraint › katalog | hapus model ikut menghapus port template-nya | Lulus | 440 ms |
| PR 3 | skema database: constraint › device (BR-05) | BR-05: device Stok atau Pensiun tidak boleh punya penempatan | Lulus | 611 ms |
| PR 3 | skema database: constraint › device (BR-05) | BR-05: device Aktif wajib punya room; tanpa rack boleh (berdiri di lantai room) | Lulus | 540 ms |
| PR 3 | skema database: constraint › device (BR-05) | sisi dan posisi U berpasangan, hanya di dalam rack, dan posisi minimal U1 | Lulus | 701 ms |
| PR 3 | skema database: constraint › device (BR-05) | asset tag dan nama unik; serial unik bila diisi, boleh kosong di banyak device | Lulus | 761 ms |
| PR 3 | skema database: constraint › device (BR-05) | BR-14: hapus device ikut menghapus port-nya; rack berisi device tidak bisa dihapus | Lulus | 468 ms |
| PR 3 | skema database: constraint › port dan cable | BR-22: uplink hanya untuk port jenis data; nama port unik per device | Lulus | 494 ms |
| PR 3 | skema database: constraint › port dan cable | BR-06: satu port hanya satu cable (di kolom A maupun B) dan ujungnya harus berbeda | Lulus | 732 ms |
| PR 3 | skema database: constraint › port dan cable | label cable unik dan panjang, bila diisi, lebih dari 0 | Lulus | 616 ms |
| PR 3 | skema database: constraint › port dan cable | port yang masih tersambung cable tidak bisa dihapus (RESTRICT) | Lulus | 497 ms |
| PR 3 | skema database: constraint › maintenance | interval maintenance plan harus lebih dari 0 | Lulus | 408 ms |
| PR 3 | skema database: constraint › maintenance | BR-17: WO preventif wajib punya maintenance plan asal, WO korektif tidak boleh | Lulus | 624 ms |
| PR 3 | skema database: constraint › maintenance | BR-08: satu maintenance plan hanya boleh punya satu WO terbuka | Lulus | 701 ms |
| PR 3 | skema database: constraint › maintenance | BR-15: nomor WO unik | Lulus | 499 ms |
| PR 3 | skema database: constraint › maintenance | NFR-06: notifikasi pengingat tidak bisa ganda; penugasan boleh berulang | Lulus | 621 ms |

### `tests/integration/search-queries.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 8 | pencarian device | US-SRCH-01 AC1: sebagian nama, tidak peka huruf besar, beserta lokasinya | Lulus | 88 ms |
| PR 8 | pencarian device | US-SRCH-01 AC1: sebagian asset tag | Lulus | 128 ms |
| PR 8 | pencarian device | US-SRCH-01 AC1: sebagian serial number | Lulus | 128 ms |
| PR 8 | pencarian device | beberapa kata: setiap kata harus cocok, urutan kata bebas | Lulus | 127 ms |
| PR 8 | pencarian device | device tanpa penempatan (Stok/Pensiun) tetap ditemukan dengan lokasi — | Lulus | 127 ms |
| PR 8 | pencarian device | status Maintenance diturunkan dari WO Dikerjakan (T14) | Lulus | 254 ms |
| PR 8 | pencarian device | yang diawali kata kunci tampil lebih dulu, lalu nama A-Z | Lulus | 85 ms |
| PR 8 | pencarian device | batas hasil memotong daftar, total tetap jumlah semua yang cocok | Lulus | 87 ms |
| PR 8 | pencarian device | kata kunci kosong atau spasi saja → tanpa hasil; % dan _ dibaca huruf biasa | Lulus | 85 ms |
| PR 8 | pencarian device | action KOM-31: semua peran boleh mencari, tanpa login ditolak | Lulus | 422 ms |

### `tests/integration/seed.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | seed data demo (NFR-08) | NFR-08: mengosongkan semua tabel aplikasi, termasuk tabel PR 3 | Lulus | 2 ms |
| PR 3 | seed data demo (NFR-08) | NFR-08: berisi 4 akun demo, 1 site, 2 room, dan 4 rack | Lulus | 1733 ms |
| PR 3 | seed data demo (NFR-08) | NFR-08: lokasi sesuai PRD Lampiran A (Gedung A berisi RK-A01 s.d. RK-A04, Gedung B kosong) | Lulus | 1482 ms |
| PR 6 | seed data demo (NFR-08) | NFR-08: dijalankan dua kali hasilnya sama, dan counter lanjut dari device seed terakhir | Lulus | 2941 ms |
| PR 9 | seed data demo (NFR-08) | NFR-08: 35 device demo (PRD Lampiran A): 28 di rack, 4 tanpa rack, 2 Stok, 1 Pensiun; asset tag DCM-0001 s.d. DCM-0035 | Lulus | 1406 ms |
| PR 6 | seed data demo (NFR-08) | NFR-08: RK-A01 = 5,5U terpakai (13%), 4.300 / 5.000 W (86%), 2 PDU 0U tanpa data daya (wireframe 02) | Lulus | 1471 ms |
| PR 6 | seed data demo (NFR-08) | NFR-08: garansi demo relatif terhadap hari ini: srv-db-01 habis, 3 device segera habis (30 hari) | Lulus | 1410 ms |
| PR 3 | seed data demo (NFR-08) | NFR-08: tetap berhasil walau audit log mereferensikan akun demo | Lulus | 2855 ms |
| PR 5 | seed data demo (NFR-08) | NFR-08: katalog sesuai PRD Lampiran A (6 manufacturer, 8 device function, 11 model) | Lulus | 1502 ms |
| PR 9 | seed data demo (NFR-08) | PR 9: 61 cable demo (Lampiran A, keputusan 46 dan 50); jalur daya A dari ups-01, jalur B dari ups-02; cable daya selalu outlet di port A (T8) | Lulus | 1407 ms |
| PR 10 | seed data demo (NFR-08) | PR 9, PR 10: 20 maintenance plan demo (Lampiran A, keputusan P1 PR 9 dan P2 PR 10): 19 aktif, 1 nonaktif, tenggat relatif hari ini, teknisi lolos BR-12 | Lulus | 1443 ms |
| PR 10 | seed data demo (NFR-08) | PR 10: 16 work order demo (Lampiran A, keputusan P2): 7 terbuka, 1 Dikerjakan dan terlambat, 1 tanpa teknisi, nomor menurut waktu dibuat | Lulus | 1598 ms |
| PR 10 | seed data demo (NFR-08) | PR 10: riwayat setiap maintenance plan memenuhi BR-08, BR-09, dan BR-18 | Lulus | 1442 ms |
| PR 11 | seed data demo (NFR-08) | PR 11 (P5 = A): jadwal otomatis dijalankan sekali di akhir seed; 6 notifikasi belum dibaca, tanpa WO baru | Lulus | 1460 ms |
| PR 3 | seed data demo (NFR-08) | seed menolak password pendek | Lulus | 1 ms |

### `tests/integration/user-actions.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 8 | server action user | US-AUTH-02 AC1: user baru tersimpan dan bisa langsung login sesuai perannya | Lulus | 486 ms |
| PR 8 | server action user | US-AUD-01 AC1: buat user tercatat satu kali tanpa password atau hash | Lulus | 314 ms |
| PR 8 | server action user | US-AUTH-02 AC2: email yang sudah terdaftar ditolak, termasuk beda huruf besar | Lulus | 141 ms |
| PR 8 | server action user | US-AUTH-02 AC2: mengganti email ke email user lain ditolak | Lulus | 482 ms |
| PR 8 | server action user | Teknisi wajib punya keahlian: tanpa keahlian ditolak di kolom keahlian | Lulus | 58 ms |
| PR 8 | server action user | ubah user: peran dari Teknisi ke Viewer mengosongkan keahlian dan tercatat di audit | Lulus | 564 ms |
| PR 8 | server action user | US-AUTH-02 AC3: nonaktifkan → sesi aktif berakhir, login ditolak dengan pesan umum | Lulus | 971 ms |
| PR 8 | server action user | aktifkan kembali → bisa login dengan password yang sama; tercatat user_activate | Lulus | 908 ms |
| PR 8 | server action user | nonaktifkan user yang sudah nonaktif tidak menulis audit lagi | Lulus | 684 ms |
| PR 8 | server action user | US-AUTH-02 AC5: atur ulang password → password lama ditolak, sesi berakhir, password baru bisa | Lulus | 1242 ms |
| PR 8 | server action user | atur ulang dengan password yang sedang berlaku ditolak; password dan sesi tidak berubah | Lulus | 753 ms |
| PR 8 | server action user | Simpan tanpa perubahan tidak menulis audit | Lulus | 542 ms |
| PR 8 | server action user | password baru kurang dari 8 karakter ditolak | Lulus | 342 ms |
| PR 8 | server action user | US-AUTH-02 AC6: Admin tidak dapat menonaktifkan, mengubah peran, atau mengatur ulang password akunnya sendiri | Lulus | 569 ms |
| PR 8 | server action user | US-AUTH-02 AC6: Admin tetap boleh mengubah nama akunnya sendiri | Lulus | 252 ms |
| PR 8 | server action user | US-AUTH-02 AC4, US-AUTH-03 AC1: Teknisi dan Viewer ditolak di kelima action | Lulus | 641 ms |
| PR 8 | server action user | tanpa login ditolak (unauthenticated) | Lulus | 1 ms |
| PR 8 | server action user | user yang tidak ada → not_found | Lulus | 383 ms |

### `tests/integration/user-queries.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 8 | query user | HAL-25: semua user urut nama A-Z dengan peran, keahlian, dan status | Lulus | 58 ms |
| PR 8 | query user | cari nama atau email, tidak peka huruf besar | Lulus | 112 ms |
| PR 8 | query user | filter peran dan status (nonaktif = banned) | Lulus | 249 ms |
| PR 8 | query user | jumlah WO terbuka milik user (dampak MOD-06 nonaktifkan); WO selesai tidak dihitung | Lulus | 195 ms |
| PR 8 | query user | HAL-26: satu user untuk form ubah; id tidak ada → null | Lulus | 86 ms |
| PR 8 | query user | pilihan pelaku HAL-27 memuat user nonaktif | Lulus | 110 ms |

### `tests/integration/wo-export.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 15 | ekspor Excel rekap work order (US-WO-08) | AC4: tanpa login ditolak 401 | Lulus | 5 ms |
| PR 15 | ekspor Excel rekap work order (US-WO-08) | AC1, AC2, AC4: Viewer mengunduh semua WO demo dalam dua sheet, urutan sama dengan daftar | Lulus | 246 ms |
| PR 15 | ekspor Excel rekap work order (US-WO-08) | AC2: tenggat terbaca sebagai tanggal Excel dan kolom lain sesuai data | Lulus | 199 ms |
| PR 15 | ekspor Excel rekap work order (US-WO-08) | AC1: periode dan filter lain sama dengan daftar; Ringkasan menulis filternya | Lulus | 222 ms |
| PR 15 | ekspor Excel rekap work order (US-WO-08) | AC1: lebih dari 25 WO (satu halaman daftar) semuanya ikut terekspor | Lulus | 377 ms |
| PR 15 | ekspor Excel rekap work order (US-WO-08) | AC3: periode terbalik ditolak 400 | Lulus | 89 ms |
| PR 15 | ekspor Excel rekap work order (US-WO-08) | AC5: tidak ada WO yang cocok: Ringkasan bernilai 0 dan sheet Work order hanya judul kolom | Lulus | 164 ms |

### `tests/integration/wo-photo-actions.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 14 | foto bukti work order (US-PHOTO-01) | penyimpanan memakai folder lokal di tes (tanpa BLOB_STORE_ID) | Lulus | 1 ms |
| PR 14 | foto bukti work order (US-PHOTO-01) | AC1: teknisi yang ditugaskan menambah foto; tersimpan, tampil di detail, dan tercatat di audit | Lulus | 1113 ms |
| PR 14 | foto bukti work order (US-PHOTO-01) | AC1: Admin juga boleh menambah foto di WO teknisi lain | Lulus | 1178 ms |
| PR 14 | foto bukti work order (US-PHOTO-01) | AC4: teknisi lain dan Viewer ditolak walau memanggil server langsung; tidak ada yang tersimpan | Lulus | 1099 ms |
| PR 14 | foto bukti work order (US-PHOTO-01) | AC2: isi bukan gambar ditolak walau bernama .jpg; tidak ada berkas tertinggal | Lulus | 1058 ms |
| PR 14 | foto bukti work order (US-PHOTO-01) | AC2: lebih dari 2 MB ditolak | Lulus | 1067 ms |
| PR 14 | foto bukti work order (US-PHOTO-01) | AC2: foto ke-4 ditolak (paling banyak 3) | Lulus | 2095 ms |
| PR 14 | foto bukti work order (US-PHOTO-01) | AC3: WO Terjadwal belum dapat diberi foto | Lulus | 608 ms |
| PR 14 | foto bukti work order (US-PHOTO-01) | AC3: foto dihapus selama Dikerjakan; berkas ikut terhapus dan audit mencatat daftar baru | Lulus | 2383 ms |
| PR 14 | foto bukti work order (US-PHOTO-01) | AC3, AC5: WO Selesai tanpa foto; setelah Selesai foto tidak dapat ditambah atau dihapus | Lulus | 3238 ms |
| PR 14 | foto bukti work order (US-PHOTO-01) | AC4: route foto menolak tanpa login, melayani semua peran, dan 404 untuk id tidak dikenal | Lulus | 1504 ms |

### `tests/integration/work-order-actions.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 10 | server action work order › buat WO korektif (US-WO-02, US-WO-03 AC1-AC3) | US-WO-02 AC1, BR-15: nomor berurutan, Korektif, Terjadwal, checklist tersalin, satu audit | Lulus | 785 ms |
| PR 10 | server action work order › buat WO korektif (US-WO-02, US-WO-03 AC1-AC3) | US-WO-03 AC3, P3: teknisi yang ditugaskan saat dibuat menerima notifikasi | Lulus | 370 ms |
| PR 10 | server action work order › buat WO korektif (US-WO-02, US-WO-03 AC1-AC3) | US-WO-02 AC2: tanpa checklist dan tanpa teknisi boleh; tidak ada notifikasi | Lulus | 337 ms |
| PR 10 | server action work order › buat WO korektif (US-WO-02, US-WO-03 AC1-AC3) | BR-16: device Maintenance (ada WO Dikerjakan) boleh diberi WO korektif | Lulus | 694 ms |
| PR 10 | server action work order › buat WO korektif (US-WO-02, US-WO-03 AC1-AC3) | US-WO-02 AC3, BR-16: device Stok/Pensiun (srv-app-03) ditolak di kolom device tanpa memakai nomor | Lulus | 1156 ms |
| PR 10 | server action work order › buat WO korektif (US-WO-02, US-WO-03 AC1-AC3) | US-WO-02 AC3, BR-16: device Stok/Pensiun (srv-old-01) ditolak di kolom device tanpa memakai nomor | Lulus | 1171 ms |
| PR 10 | server action work order › buat WO korektif (US-WO-02, US-WO-03 AC1-AC3) | US-WO-03 AC1, AC2, BR-12: teknisi IT untuk CRAC ditolak; Fasilitas dan Keduanya diterima | Lulus | 1208 ms |
| PR 10 | server action work order › buat WO korektif (US-WO-02, US-WO-03 AC1-AC3) | BR-12: teknisi nonaktif dan user bukan Teknisi ditolak | Lulus | 552 ms |
| PR 10 | server action work order › buat WO korektif (US-WO-02, US-WO-03 AC1-AC3) | P5 nomor 1: tenggat sebelum hari ini WIB ditolak; tepat hari ini diterima | Lulus | 665 ms |
| PR 10 | server action work order › buat WO korektif (US-WO-02, US-WO-03 AC1-AC3) | deskripsi masalah kosong ditolak skema yang sama dengan form | Lulus | 85 ms |
| PR 10 | server action work order › tugaskan dan ganti teknisi (US-WO-03, MOD-08) | US-WO-03 AC3: menugaskan WO tanpa teknisi; audit dan notifikasi untuk teknisi | Lulus | 1001 ms |
| PR 10 | server action work order › tugaskan dan ganti teknisi (US-WO-03, MOD-08) | US-WO-03 AC3: mengganti teknisi WO Dikerjakan; teknisi baru menerima notifikasi | Lulus | 1495 ms |
| PR 10 | server action work order › tugaskan dan ganti teknisi (US-WO-03, MOD-08) | P5 nomor 3: teknisi yang sama ditolak; BR-12 berlaku untuk teknisi baru | Lulus | 1119 ms |
| PR 10 | server action work order › tugaskan dan ganti teknisi (US-WO-03, MOD-08) | WO yang sudah Selesai atau Dibatalkan tidak dapat diganti teknisinya | Lulus | 1083 ms |
| PR 10 | server action work order › mulai pekerjaan (US-WO-04 AC2, BR-11) | US-WO-04 AC2: Dikerjakan, waktu mulai tercatat, device tampil Maintenance, audit wo_start | Lulus | 1261 ms |
| PR 10 | server action work order › mulai pekerjaan (US-WO-04 AC2, BR-11) | WO tanpa teknisi tidak dapat dimulai, juga oleh Admin | Lulus | 662 ms |
| PR 10 | server action work order › mulai pekerjaan (US-WO-04 AC2, BR-11) | mulai yang kedua ditolak karena WO sudah Dikerjakan | Lulus | 1497 ms |
| PR 10 | server action work order › mulai pekerjaan (US-WO-04 AC2, BR-11) | dua orang menekan Mulai bersamaan: tepat satu berhasil | Lulus | 981 ms |
| PR 10 | server action work order › mulai pekerjaan (US-WO-04 AC2, BR-11) | P5 nomor 4: teknisi yang sudah dinonaktifkan tidak dapat memulai; Admin harus mengganti teknisi | Lulus | 875 ms |
| PR 10 | server action work order › mulai pekerjaan (US-WO-04 AC2, BR-11) | US-WO-04 AC6: Teknisi lain ditolak di server; Admin boleh memulai WO teknisi mana pun | Lulus | 1216 ms |
| PR 10 | server action work order › checklist (KOM-37, P4, P5 nomor 5) | centang tersimpan langsung dengan pelaku dan waktunya; setiap centang tercatat di audit | Lulus | 1381 ms |
| PR 10 | server action work order › checklist (KOM-37, P4, P5 nomor 5) | centang yang sama dengan keadaan sekarang tidak menulis audit; lepas centang mengosongkan pelaku | Lulus | 2002 ms |
| PR 10 | server action work order › checklist (KOM-37, P4, P5 nomor 5) | P5 nomor 5: WO Terjadwal belum dapat dicentang | Lulus | 713 ms |
| PR 10 | server action work order › checklist (KOM-37, P4, P5 nomor 5) | US-WO-04 AC6: Teknisi lain tidak dapat mencentang; item WO lain tidak ditemukan | Lulus | 2375 ms |
| PR 10 | server action work order › checklist (KOM-37, P4, P5 nomor 5) | P5 nomor 5: Admin yang mencentang tercatat sebagai pelaku | Lulus | 1326 ms |
| PR 10 | server action work order › selesaikan pekerjaan (US-WO-04 AC3-AC5, AC7) | US-WO-04 AC4: item belum dicentang ditolak; catatan kosong ditolak | Lulus | 1996 ms |
| PR 10 | server action work order › selesaikan pekerjaan (US-WO-04 AC3-AC5, AC7) | US-WO-04 AC3: Selesai dengan catatan dan waktu selesai; device kembali Aktif; audit wo_complete | Lulus | 2290 ms |
| PR 10 | server action work order › selesaikan pekerjaan (US-WO-04 AC3-AC5, AC7) | US-WO-04 AC5, BR-11: device tetap Maintenance selama masih ada WO Dikerjakan lain | Lulus | 2471 ms |
| PR 10 | server action work order › selesaikan pekerjaan (US-WO-04 AC3-AC5, AC7) | US-WO-02 AC2: WO tanpa checklist selesai cukup dengan catatan hasil | Lulus | 1251 ms |
| PR 10 | server action work order › selesaikan pekerjaan (US-WO-04 AC3-AC5, AC7) | US-WO-04 AC6: Teknisi lain tidak dapat menyelesaikan; WO Terjadwal tidak dapat diselesaikan | Lulus | 1695 ms |
| PR 10 | server action work order › selesaikan pekerjaan (US-WO-04 AC3-AC5, AC7) | US-WO-04 AC7, BR-09: WO preventif Selesai → tenggat plan = tenggat WO + interval, bukan tanggal selesai | Lulus | 1540 ms |
| PR 10 | server action work order › batalkan (US-WO-04 AC1, AC7, AC8; MOD-07) | alasan wajib | Lulus | 538 ms |
| PR 10 | server action work order › batalkan (US-WO-04 AC1, AC7, AC8; MOD-07) | US-WO-04 AC8: batal WO Dikerjakan → device Aktif lagi; centang yang ada tetap tersimpan | Lulus | 1868 ms |
| PR 10 | server action work order › batalkan (US-WO-04 AC1, AC7, AC8; MOD-07) | US-WO-04 AC7, BR-09: WO preventif Dibatalkan juga memajukan tenggat plan | Lulus | 672 ms |
| PR 10 | server action work order › batalkan (US-WO-04 AC1, AC7, AC8; MOD-07) | P5 nomor 7: BR-09 tetap berjalan walau plan sudah nonaktif | Lulus | 660 ms |
| PR 10 | server action work order › batalkan (US-WO-04 AC1, AC7, AC8; MOD-07) | WO yang sudah Selesai tidak dapat dibatalkan | Lulus | 1406 ms |
| PR 10 | server action work order › hak akses (US-AUTH-03 AC1, PRD §5) | Viewer ditolak untuk semua action WO | Lulus | 1078 ms |
| PR 10 | server action work order › hak akses (US-AUTH-03 AC1, PRD §5) | Teknisi ditolak untuk buat, tugaskan, batalkan, dan panel dampak HAL-14 (khusus Admin) | Lulus | 831 ms |
| PR 10 | server action work order › hak akses (US-AUTH-03 AC1, PRD §5) | tanpa login ditolak | Lulus | 1 ms |
| PR 10 | server action work order › hak akses (US-AUTH-03 AC1, PRD §5) | WO yang tidak ada menjawab tidak ditemukan | Lulus | 1254 ms |
| PR 10 | server action work order | US-IMP-02 AC1: panel dampak HAL-14 untuk device terpilih (ups-01 menyuplai 4 PDU-A) | Lulus | 204 ms |
| PR 10 | server action work order | US-DEV-03 AC5: device dengan WO Dikerjakan dari action tidak dapat dipindah ke Stok | Lulus | 1167 ms |

### `tests/integration/work-order-queries.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 10 | query work order › HAL-13 daftar (US-WO-05 AC1, AC2; US-WO-06 AC4) | P6: WO terbuka dulu dengan tenggat terdekat (yang terlambat paling atas), lalu WO tertutup terbaru dulu | Lulus | 68 ms |
| PR 10 | query work order › HAL-13 daftar (US-WO-05 AC1, AC2; US-WO-06 AC4) | US-WO-06 AC4: cari nomor WO, judul, atau nama device; setiap kata harus cocok | Lulus | 352 ms |
| PR 10 | query work order › HAL-13 daftar (US-WO-05 AC1, AC2; US-WO-06 AC4) | filter status, jenis, dan teknisi | Lulus | 446 ms |
| PR 10 | query work order › HAL-13 daftar (US-WO-05 AC1, AC2; US-WO-06 AC4) | filter Belum ada teknisi: WO preventif crac-01 dari plan tanpa teknisi bawaan | Lulus | 65 ms |
| PR 10 | query work order › HAL-13 daftar (US-WO-05 AC1, AC2; US-WO-06 AC4) | BR-10: filter terlambat memakai tenggat sebelum hari ini WIB dan hanya WO terbuka | Lulus | 128 ms |
| PR 13 | query work order › HAL-13 daftar (US-WO-05 AC1, AC2; US-WO-06 AC4) | P1 PR 13: filter 7 hari ke depan berisi WO terbuka bertenggat paling lambat 7 hari lagi, termasuk yang terlambat | Lulus | 128 ms |
| PR 10 | query work order › HAL-13 daftar (US-WO-05 AC1, AC2; US-WO-06 AC4) | pilihan filter teknisi: teknisi yang pernah ditugaskan, urut nama | Lulus | 32 ms |
| PR 10 | query work order › HAL-15 detail (US-WO-06 AC1-AC3) | WO preventif Dikerjakan: plan asal, dibuat Sistem, checklist dengan pelaku centang | Lulus | 196 ms |
| PR 10 | query work order › HAL-15 detail (US-WO-06 AC1-AC3) | US-WO-06 AC3: WO korektif dibuat Admin, dengan deskripsi masalah dan tanpa plan | Lulus | 92 ms |
| PR 10 | query work order › HAL-15 detail (US-WO-06 AC1-AC3) | WO Dibatalkan menyimpan alasannya; WO Selesai menyimpan catatan dan waktu selesai | Lulus | 194 ms |
| PR 10 | query work order › HAL-15 detail (US-WO-06 AC1-AC3) | WO tanpa teknisi: teknisi kosong | Lulus | 97 ms |
| PR 10 | query work order › HAL-15 detail (US-WO-06 AC1-AC3) | US-WO-04 AC5: WO Dikerjakan lain untuk device yang sama disebut (MOD-07 tidak menulis device kembali Aktif) | Lulus | 254 ms |
| PR 10 | query work order › HAL-15 detail (US-WO-06 AC1-AC3) | id yang tidak ada → null | Lulus | 41 ms |
| PR 10 | query work order › HAL-15 detail (US-WO-06 AC1-AC3) | MOD-08: semua Teknisi beserta keahlian dan status aktifnya | Lulus | 32 ms |
| PR 10 | query work order › HAL-03 Tugas saya (US-WO-05 AC3) | Rina: hanya WO terbuka miliknya, tenggat terdekat dulu, mengisi keempat kelompok di data demo | Lulus | 65 ms |
| PR 10 | query work order › HAL-03 Tugas saya (US-WO-05 AC3) | Joko: dua WO terbuka; WO tertutup dan WO milik teknisi lain tidak ikut | Lulus | 64 ms |
| PR 10 | query work order › HAL-03 Tugas saya (US-WO-05 AC3) | Viewer tidak punya tugas | Lulus | 63 ms |
| PR 10 | query work order › HAL-10 tab Maintenance (design.md HAL-10, bagian PR 10) | srv-db-01: WO Dikerjakan sebagai WO terbuka; riwayat WO tertutup tenggat terbaru dulu | Lulus | 63 ms |
| PR 10 | query work order › HAL-10 tab Maintenance (design.md HAL-10, bagian PR 10) | crac-02: WO Dibatalkan ikut riwayat | Lulus | 63 ms |
| PR 10 | query work order › HAL-10 tab Maintenance (design.md HAL-10, bagian PR 10) | device tanpa WO: kedua daftar kosong | Lulus | 64 ms |

## Unit (Vitest)

### `tests/unit/account-schema.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 16 | US-AUTH-04: skema ganti password | AC1: password lama terisi dan password baru sama dua kali: lolos | Lulus | 2 ms |
| PR 16 | US-AUTH-04: skema ganti password | AC2: dua isian password baru berbeda ditolak di kolom ulangi | Lulus | 1 ms |
| PR 16 | US-AUTH-04: skema ganti password | kolom kosong dan password baru kurang dari 8 karakter ditolak dengan pesan per kolom | Lulus | 0 ms |

### `tests/unit/action-result.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 5 | hasil server action (tech.md §7) | ok dan fail berbentuk { ok } tanpa melempar error | Lulus | 3 ms |
| PR 5 | hasil server action (tech.md §7) | kolom datar memakai nama kolomnya; pesan pertama per kolom yang dipakai | Lulus | 6 ms |
| PR 5 | hasil server action (tech.md §7) | baris dalam daftar memakai path lengkap, sama dengan nama field form (portTemplates.1.name) | Lulus | 2 ms |

### `tests/unit/audit-diff.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 8 | auditDiff | aksi Buat: kolom Sebelum kosong, semua field ditandai berubah | Lulus | 2 ms |
| PR 8 | auditDiff | aksi Hapus: kolom Sesudah kosong | Lulus | 1 ms |
| PR 8 | auditDiff | aksi Ubah: field yang berubah di atas, lalu sisanya dalam urutan tetap | Lulus | 1 ms |
| PR 8 | auditDiff | nilai diformat: label enum, tanggal Indonesia, kosong menjadi tanda pisah | Lulus | 1 ms |
| PR 8 | auditDiff | satuan U, W, dan meter memakai format angka Indonesia | Lulus | 0 ms |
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
| PR 10 | auditRefIds dan auditEntityHref | tautan objek MOD-09 sesuai sitemap; maintenance plan ke HAL-18, WO ke HAL-15 | Lulus | 0 ms |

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
| PR 2 | normalizeOrigin | "localhost:3100" → http://localhost:3100 | Lulus | 0 ms |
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
| PR 7 | pesan cable | keterangan port tersembunyi di KOM-40 | Lulus | 10 ms |
| PR 7 | pesan cable | MOD-06 Lepas cable | Lulus | 0 ms |
| PR 7 | teks panel dampak (KOM-36) | judul, keterangan, via, dan label hasil | Lulus | 0 ms |
| PR 9 | teks panel dampak (KOM-36) | judul menyebut jumlah langsung bila ada device lewat device lain (tinjauan preview PR 9) | Lulus | 0 ms |
| PR 7 | teks panel dampak (KOM-36) | ringkasan kelompok power { down: 5, backup: 18 } | Lulus | 0 ms |
| PR 7 | teks panel dampak (KOM-36) | ringkasan kelompok power { down: 2, backup: 0 } | Lulus | 0 ms |
| PR 7 | teks panel dampak (KOM-36) | ringkasan kelompok data { down: 16, backup: 0 } | Lulus | 0 ms |
| PR 7 | teks panel dampak (KOM-36) | ringkasan kelompok data { down: 1, backup: 2 } | Lulus | 0 ms |
| PR 10 | teks panel dampak (KOM-36) | ringkasan menyebut device Maintenance penyebab jalur cadangan tidak andal (P1 PR 10) | Lulus | 0 ms |

### `tests/unit/cable-rules.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 7 | portKindsMatch (BR-06) | data ↔ data = true | Lulus | 1 ms |
| PR 7 | portKindsMatch (BR-06) | power_inlet ↔ power_outlet = true | Lulus | 0 ms |
| PR 7 | portKindsMatch (BR-06) | power_outlet ↔ power_inlet = true | Lulus | 0 ms |
| PR 7 | portKindsMatch (BR-06) | data ↔ power_inlet = false | Lulus | 0 ms |
| PR 7 | portKindsMatch (BR-06) | power_outlet ↔ data = false | Lulus | 0 ms |
| PR 7 | portKindsMatch (BR-06) | power_inlet ↔ power_inlet = false | Lulus | 0 ms |
| PR 7 | portKindsMatch (BR-06) | power_outlet ↔ power_outlet = false | Lulus | 0 ms |
| PR 7 | checkCableEnds | data ↔ data di dua device Aktif: sah (US-CAB-01 AC1) | Lulus | 0 ms |
| PR 7 | checkCableEnds | power outlet ↔ power inlet bertipe Power: sah, dari urutan mana pun | Lulus | 0 ms |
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
| PR 7 | compactPortNames (KOM-40) | nomor berurutan digabung menjadi rentang | Lulus | 0 ms |
| PR 7 | compactPortNames (KOM-40) | dua nomor berurutan ditulis keduanya; nama tanpa nomor apa adanya | Lulus | 0 ms |
| PR 7 | compactPortNames (KOM-40) | awalan berbeda tidak digabung; nol di depan tidak dianggap berurutan | Lulus | 0 ms |

### `tests/unit/cable-schemas.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 7 | cableSchema | isian lengkap sah; label dipangkas | Lulus | 3 ms |
| PR 7 | cableSchema | warna dan panjang opsional (null) | Lulus | 0 ms |
| PR 7 | cableSchema | port wajib dipilih dan kedua ujung harus berbeda | Lulus | 1 ms |
| PR 7 | cableSchema | label wajib | Lulus | 4 ms |
| PR 7 | cableSchema | tipe dan warna harus dari daftar | Lulus | 0 ms |
| PR 7 | cableSchema | panjang 0 ditolak | Lulus | 0 ms |
| PR 7 | cableSchema | panjang -1 ditolak | Lulus | 0 ms |
| PR 7 | cableSchema | panjang 10000 ditolak | Lulus | 0 ms |
| PR 7 | cableSchema | panjang 1.255 ditolak | Lulus | 0 ms |
| PR 7 | cableSchema | panjang dua desimal diterima | Lulus | 0 ms |
| PR 7 | skema ubah dan lepas | ubah memerlukan id dan aturan yang sama | Lulus | 1 ms |
| PR 7 | skema ubah dan lepas | lepas hanya memerlukan id | Lulus | 1 ms |

### `tests/unit/calendar.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 16 | bulan yang ditampilkan | parameter month yang sah dipakai; kosong atau salah = bulan hari ini | Lulus | 2 ms |
| PR 16 | bulan yang ditampilkan | pindah bulan melewati pergantian tahun dan judul bahasa Indonesia | Lulus | 1 ms |
| PR 16 | bulan yang ditampilkan | grid dimulai Senin dan mencakup seluruh bulan | Lulus | 3 ms |
| PR 16 | US-CAL-01 AC2: tenggat maintenance plan yang belum menjadi WO | tanpa WO terbuka: tenggat berikutnya (nextDue) tampil | Lulus | 1 ms |
| PR 16 | US-CAL-01 AC2: tenggat maintenance plan yang belum menjadi WO | dengan WO terbuka: nextDue sudah menjadi WO, jadi mulai dari interval berikutnya | Lulus | 0 ms |
| PR 16 | US-CAL-01 AC2: tenggat maintenance plan yang belum menjadi WO | interval mingguan berulang di rentang, tidak melewati 6 bulan ke depan | Lulus | 1 ms |
| PR 16 | US-CAL-01 AC2: tenggat maintenance plan yang belum menjadi WO | tanggal 31 tidak bergeser dan plan nonaktif tidak tampil | Lulus | 0 ms |
| PR 16 | US-CAL-01 AC2: tenggat maintenance plan yang belum menjadi WO | tenggat yang sudah lewat tanpa WO (cron belum berjalan) tetap tampil di tanggalnya | Lulus | 0 ms |
| PR 16 | KOM-46: label per tanggal | WO dulu urut nomor, lalu plan urut judul; lebih dari 3 menjadi +n lainnya | Lulus | 8 ms |

### `tests/unit/catalog-messages.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 5 | US-CAT-01 penolakan hapus manufacturer dan device function (BR-14) | AC2: manufacturer yang masih dipakai model menyebut jumlah model | Lulus | 15 ms |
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
| PR 5 | US-CAT-01 validasi manufacturer dan device function | nama di-trim; nama kosong ditolak dengan pesan | Lulus | 3 ms |
| PR 5 | US-CAT-01 validasi manufacturer dan device function | AC1: device function wajib memilih kategori IT atau Fasilitas | Lulus | 0 ms |
| PR 5 | US-CAT-02 validasi model | AC1: model dengan manufacturer, nama, tinggi, full-depth, dan daya tersimpan | Lulus | 2 ms |
| PR 5 | US-CAT-02 validasi model | AC1: tinggi 0 sampai 60U, bilangan bulat; 0U disimpan bukan full-depth | Lulus | 1 ms |
| PR 5 | US-CAT-02 validasi model | AC1: daya maksimum opsional dan tidak negatif | Lulus | 0 ms |
| PR 5 | US-CAT-02 validasi model | AC1: manufacturer dan nama wajib | Lulus | 0 ms |
| PR 5 | US-CAT-02 validasi model | AC2: port template berisi nama, jenis, dan konektor opsional | Lulus | 0 ms |
| PR 5 | US-CAT-02 validasi model | AC2: uplink pada port daya diabaikan (BR-22) | Lulus | 0 ms |
| PR 5 | US-CAT-02 validasi model | AC2: model tanpa port template boleh | Lulus | 0 ms |
| PR 5 | US-CAT-02 validasi model | AC3: nama port ganda ditolak di baris yang ganda | Lulus | 0 ms |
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
| PR 7 | chainImpact (BR-21) | backup berubah menjadi down saat sumber lain ikut mati belakangan, apa pun urutannya | Lulus | 1 ms |
| PR 7 | chainImpact (BR-21) | device yang terdampak dari beberapa jalur hanya muncul sekali (US-IMP-04 AC3) | Lulus | 1 ms |
| PR 7 | chainImpact (BR-21) | device yang menyuplai root (hulu) tidak termasuk dampak | Lulus | 0 ms |
| PR 7 | chainImpact (BR-21) | siklus cable salah catat tidak membuat loop dan root tidak muncul di hasil | Lulus | 0 ms |
| PR 7 | chainImpact (BR-21) | siklus tanpa root: kedua device saling menjadi cadangan | Lulus | 0 ms |
| PR 7 | chainImpact (BR-21) › data lewat port uplink (US-IMP-05) | core → 4 ToR → 12 server: semuanya ikut terputus (US-IMP-05 AC1) | Lulus | 0 ms |
| PR 7 | chainImpact (BR-21) › data lewat port uplink (US-IMP-05) | ToR: hanya server di bawahnya; core (hulu) tidak termasuk | Lulus | 0 ms |
| PR 7 | chainImpact (BR-21) › data lewat port uplink (US-IMP-05) | server dengan dua uplink ke dua ToR berbeda: tetap terhubung lewat jalur cadangan | Lulus | 0 ms |
| PR 7 | chainImpact (BR-21) › data lewat port uplink (US-IMP-05) | cable tanpa arah tidak diteruskan (US-IMP-05 AC3) | Lulus | 0 ms |
| PR 7 | chainImpact (BR-21) › data lewat port uplink (US-IMP-05) | hasil sama dari ujung A atau B (US-IMP-01 AC3) | Lulus | 0 ms |
| PR 7 | chainImpact (BR-21) › data lewat port uplink (US-IMP-05) | cable daya tidak dipakai untuk kelompok data, dan sebaliknya | Lulus | 0 ms |
| PR 7 | impactPanel (KOM-36) | device tanpa cable: total 0 dan tanpa kelompok (US-IMP-01 AC2) | Lulus | 0 ms |
| PR 7 | impactPanel (KOM-36) | server: kelompok Data lalu Daya, hulu tanpa label (wireframe srv-db-01) | Lulus | 7 ms |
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
| PR 10 | jalur cadangan yang device-nya sedang Maintenance (keputusan PR 10, P1) | panel: label, jumlah per label, dan penyebab beserta nomor WO | Lulus | 1 ms |

### `tests/unit/cron-route.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 1 | isAuthorizedCron | menolak bila CRON_SECRET belum diisi, walau header ada | Lulus | 1 ms |
| PR 1 | isAuthorizedCron | menolak tanpa header | Lulus | 0 ms |
| PR 1 | isAuthorizedCron | menolak secret salah atau tanpa awalan Bearer | Lulus | 1 ms |
| PR 1 | isAuthorizedCron | menerima header yang benar | Lulus | 0 ms |
| PR 11 | GET /api/cron/daily | 401 tanpa header Authorization, tanpa menjalankan cron | Lulus | 21 ms |
| PR 11 | GET /api/cron/daily | 401 bila CRON_SECRET belum diisi di server | Lulus | 1 ms |
| PR 1 | GET /api/cron/daily | 401 dengan secret salah | Lulus | 1 ms |
| PR 11 | GET /api/cron/daily | 200 dengan secret benar: cron dijalankan dengan hari ini WIB dan pemicu jadwal | Lulus | 4 ms |
| PR 11 | GET /api/cron/daily | 500 bila ada langkah yang gagal, agar tampil di log Vercel | Lulus | 1 ms |

### `tests/unit/cron-rules.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 11 | BR-18: konstanta jadwal | WO preventif 7 hari sebelum tenggat, pengingat 3 hari | Lulus | 2 ms |
| PR 11 | BR-18: konstanta jadwal | batas melewati akhir bulan dan akhir tahun | Lulus | 0 ms |
| PR 11 | US-WO-01: plan yang dibuatkan WO preventif | tenggat 8 hari: false | Lulus | 0 ms |
| PR 11 | US-WO-01: plan yang dibuatkan WO preventif | tenggat 7 hari: true | Lulus | 0 ms |
| PR 11 | US-WO-01: plan yang dibuatkan WO preventif | tenggat 3 hari: true | Lulus | 0 ms |
| PR 11 | US-WO-01: plan yang dibuatkan WO preventif | tenggat 0 hari: true | Lulus | 0 ms |
| PR 11 | US-WO-01: plan yang dibuatkan WO preventif | tenggat -1 hari: true | Lulus | 0 ms |
| PR 11 | US-WO-01: plan yang dibuatkan WO preventif | tenggat -30 hari: true | Lulus | 0 ms |
| PR 11 | US-WO-01: plan yang dibuatkan WO preventif | AC3, BR-08: plan yang sudah punya WO terbuka dilewati | Lulus | 0 ms |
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

### `tests/unit/dashboard.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 13 | Perlu perhatian (US-DASH-01 AC1, BR-10) | batas: kemarin (terlambat), hari ini, dan +7 ikut; +8 tidak | Lulus | 4 ms |
| PR 13 | Perlu perhatian (US-DASH-01 AC1, BR-10) | hanya WO terbuka: Selesai dan Dibatalkan tidak ikut walau tenggatnya lewat | Lulus | 1 ms |
| PR 13 | Perlu perhatian (US-DASH-01 AC1, BR-10) | tenggat hari ini belum terlambat: masuk Tenggat 7 hari ke depan | Lulus | 2 ms |
| PR 13 | Perlu perhatian (US-DASH-01 AC1, BR-10) | urut tenggat terdekat, lalu nomor WO; WO di luar syarat dibuang | Lulus | 1 ms |
| PR 13 | Perlu perhatian (US-DASH-01 AC1, BR-10) | paling banyak 8 item secara keseluruhan; Terlambat terisi lebih dulu; total untuk Lihat semua | Lulus | 1 ms |
| PR 13 | Garansi (US-DASH-01 AC1) | habis dan habis dalam 30 hari ikut; hari ke-31 dan tanpa garansi tidak | Lulus | 1 ms |
| PR 13 | Garansi (US-DASH-01 AC1) | yang paling lama habis di atas, lalu yang paling dekat habis; tanggal sama urut nama | Lulus | 0 ms |
| PR 13 | Garansi (US-DASH-01 AC1) | paling banyak 8 item, total tetap semua | Lulus | 1 ms |
| PR 13 | room bawaan peta room (KOM-34, US-DASH-01 AC3) | pilihan terakhir yang masih ada dipakai, beserta site-nya | Lulus | 1 ms |
| PR 13 | room bawaan peta room (KOM-34, US-DASH-01 AC3) | tanpa pilihan, atau room pilihan sudah dihapus: room dengan rack terbanyak; seri: yang lebih dulu | Lulus | 0 ms |
| PR 13 | room bawaan peta room (KOM-34, US-DASH-01 AC3) | site tanpa room: site pertama tanpa room; tanpa site: null | Lulus | 0 ms |
| PR 13 | room bawaan peta room (KOM-34, US-DASH-01 AC3) | ganti site memilih room dengan rack terbanyak di site itu | Lulus | 0 ms |
| PR 13 | elevation mini (KOM-34, BR-03) | half-depth mengisi satu paruh: depan kiri, belakang kanan; full-depth keduanya | Lulus | 0 ms |
| PR 13 | elevation mini (KOM-34, BR-03) | device 0U dan device tanpa posisi tidak digambar; rack kosong tanpa blok | Lulus | 0 ms |
| PR 13 | elevation mini (KOM-34, BR-03) | blok dibatasi tinggi rack dan diurutkan dari U tertinggi | Lulus | 0 ms |
| PR 13 | langkah awal saat database kosong (design.md §6.4) | dashboard diganti langkah awal selama belum ada device | Lulus | 0 ms |
| PR 13 | langkah awal saat database kosong (design.md §6.4) | database kosong: tidak ada yang selesai, langkah aktif Tambah site | Lulus | 0 ms |
| PR 13 | langkah awal saat database kosong (design.md §6.4) | katalog selesai hanya bila manufacturer, device function, dan model masing-masing ada | Lulus | 0 ms |

### `tests/unit/dates.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 6 | tanggal WIB (T9, BR-13) | BR-13: hari ini dihitung di WIB, bukan UTC (23.30 UTC tanggal 3 = tanggal 4 WIB) | Lulus | 18 ms |
| PR 6 | tanggal WIB (T9, BR-13) | BR-13: pergantian tahun di WIB | Lulus | 1 ms |
| PR 6 | tanggal WIB (T9, BR-13) | isIsoDate menerima YYYY-MM-DD yang ada dan menolak tanggal yang tidak ada | Lulus | 2 ms |
| PR 6 | tanggal WIB (T9, BR-13) | addDays melewati akhir bulan dan tahun; boleh negatif | Lulus | 1 ms |
| PR 6 | tanggal WIB (T9, BR-13) | BR-09: interval hari, minggu, dan bulan | Lulus | 0 ms |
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
| PR 9 | tenggat saat maintenance plan diaktifkan kembali (keputusan PR 9, P4) | dimajukan berkali-kali sampai tidak sebelum hari ini; boleh jatuh tepat hari ini | Lulus | 0 ms |
| PR 9 | tenggat saat maintenance plan diaktifkan kembali (keputusan PR 9, P4) | kelipatan dari tenggat lama: tanggal 31 tidak bergeser, termasuk tahun kabisat | Lulus | 0 ms |
| PR 9 | tenggat saat maintenance plan diaktifkan kembali (keputusan PR 9, P4) | lewat bertahun-tahun dengan interval harian tetap selesai | Lulus | 45 ms |
| PR 11 | daysBetween (pengingat notifikasi, PR 11) | selisih hari kalender, melewati akhir bulan dan tahun, boleh negatif | Lulus | 1 ms |

### `tests/unit/device-messages.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 6 | pesan posisi di form device (design.md §6.2, KOM-33) | US-DEV-02 AC2: tabrakan menyebut rentang U dan device yang bertabrakan | Lulus | 2 ms |
| PR 6 | pesan posisi di form device (design.md §6.2, KOM-33) | US-DEV-02 AC2: beberapa device disebut semua; 1U ditulis satu nomor | Lulus | 0 ms |
| PR 6 | pesan posisi di form device (design.md §6.2, KOM-33) | US-DEV-02 AC5: melebihi tinggi rack menyebut posisi tertinggi yang masih muat | Lulus | 12 ms |
| PR 6 | pesan posisi di form device (design.md §6.2, KOM-33) | US-DEV-02 AC5: device lebih tinggi dari rack disarankan rack lain | Lulus | 0 ms |
| PR 6 | pesan posisi di form device (design.md §6.2, KOM-33) | BR-02: di bawah U1 | Lulus | 0 ms |
| PR 6 | pesan status, hapus, dan daya device | joinList memakai koma dan 'dan' | Lulus | 2 ms |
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
| PR 6 | US-DEV-03 perubahan status (BR-16, PRD §11 R3) | AC5: ada WO Dikerjakan → perubahan status ditahan dengan nomor WO-nya | Lulus | 0 ms |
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
| PR 3 | indeks dokumen (DOKUMEN.md) | setiap berkas .md yang disebut DOKUMEN.md benar-benar ada | Lulus | 1 ms |

### `tests/unit/format.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 4 | format angka Indonesia (design.md §6.5) | titik untuk ribuan, koma untuk desimal | Lulus | 2 ms |
| PR 4 | format angka Indonesia (design.md §6.5) | satuan watt, U, dan persen | Lulus | 0 ms |
| PR 13 | format angka Indonesia (design.md §6.5) | kilowatt ringkas satu desimal untuk peta room (KOM-34) | Lulus | 0 ms |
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
| PR 3 | format asset tag (BR-07) | BR-07: 1 → DCM-0001 | Lulus | 1 ms |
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

### `tests/unit/label-sheet.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 16 | US-QR-03 AC1: lembar A4 berisi grid label | 24 label per lembar; lebih dari 24 menambah lembar | Lulus | 2 ms |
| PR 16 | US-QR-03 AC1: lembar A4 berisi grid label | ukuran grid pas di kertas A4 (210 × 297 mm) | Lulus | 0 ms |
| PR 16 | US-QR-03 AC1: lembar A4 berisi grid label | teks tombol menyebut jumlah yang dipilih | Lulus | 0 ms |
| PR 16 | pilihan device dari URL | device berulang tanpa duplikat; nilai bukan UUID diabaikan | Lulus | 0 ms |
| PR 16 | pilihan device dari URL | rack didahulukan; tanpa pilihan sah = null; paling banyak 240 label | Lulus | 0 ms |

### `tests/unit/labels.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 3 | label enum bahasa Indonesia | kategori device function: setiap nilai punya label, tanpa label berlebih | Lulus | 2 ms |
| PR 3 | label enum bahasa Indonesia | status device: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | sisi rack: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | jenis port: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | tipe cable: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | warna cable: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | satuan interval: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | jenis WO: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | status WO: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | jenis notifikasi: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | aksi audit: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | jenis objek audit: setiap nilai punya label, tanpa label berlebih | Lulus | 0 ms |
| PR 3 | label enum bahasa Indonesia | teks sesuai design.md dan PRD | Lulus | 0 ms |

### `tests/unit/list-params.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 5 | parameter halaman daftar (TPL-01, design.md §6.1) | cari di-trim; halaman bukan bilangan bulat positif → 1 | Lulus | 2 ms |
| PR 5 | parameter halaman daftar (TPL-01, design.md §6.1) | 25 baris per halaman; halaman di luar jumlah → halaman terakhir | Lulus | 0 ms |
| PR 5 | parameter halaman daftar (TPL-01, design.md §6.1) | keterangan "Menampilkan 1-25 dari 87 model" | Lulus | 13 ms |
| PR 5 | parameter halaman daftar (TPL-01, design.md §6.1) | URL daftar hanya memuat parameter yang terisi; halaman 1 tidak ditulis | Lulus | 1 ms |
| PR 5 | parameter halaman daftar (TPL-01, design.md §6.1) | % dan _ dari user dibaca sebagai huruf biasa saat mencari | Lulus | 1 ms |

### `tests/unit/location-messages.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 4 | kalimat isi lokasi | menggabungkan bagian dengan 'dan' dan membuang bagian nol | Lulus | 18 ms |
| PR 4 | kalimat isi lokasi | angka ribuan memakai format Indonesia | Lulus | 0 ms |
| PR 4 | US-LOC-01 penolakan hapus site dan room (BR-14) | AC2: room berisi rack dan device → menyebut jumlah keduanya | Lulus | 0 ms |
| PR 4 | US-LOC-01 penolakan hapus site dan room (BR-14) | AC2: room hanya berisi device tanpa rack → hanya jumlah device | Lulus | 0 ms |
| PR 4 | US-LOC-01 penolakan hapus site dan room (BR-14) | AC2: room kosong → boleh dihapus (null) | Lulus | 0 ms |
| PR 4 | US-LOC-01 penolakan hapus site dan room (BR-14) | AC3: site berisi room → menyebut jumlah room | Lulus | 0 ms |
| PR 4 | US-LOC-01 penolakan hapus site dan room (BR-14) | AC2: judul varian informasi menyebut nama objek | Lulus | 0 ms |
| PR 4 | US-LOC-01 penolakan hapus site dan room (BR-14) | AC6: keterangan isi yang ikut pindah | Lulus | 0 ms |
| PR 4 | US-LOC-01 penolakan hapus site dan room (BR-14) | AC4: nama ganda | Lulus | 0 ms |
| PR 4 | US-RAK-01 kalimat rack | AC3: rack berisi device → menyebut jumlah device | Lulus | 0 ms |
| PR 4 | US-RAK-01 kalimat rack | AC2: nama rack ganda menyebut room-nya | Lulus | 0 ms |
| PR 4 | US-RAK-01 kalimat rack | AC4: tinggi di bawah U tertinggi terpakai (teks design.md MOD-03) | Lulus | 0 ms |
| PR 4 | US-RAK-01 kalimat rack | AC5: keterangan device yang ikut pindah | Lulus | 0 ms |

### `tests/unit/location-schemas.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 4 | US-LOC-01 validasi site dan room | AC1: nama di-trim | Lulus | 3 ms |
| PR 4 | US-LOC-01 validasi site dan room | AC1: nama kosong ditolak dengan pesan | Lulus | 1 ms |
| PR 4 | US-LOC-01 validasi site dan room | AC1: room wajib punya site | Lulus | 1 ms |
| PR 4 | US-RAK-01 validasi rack | AC1: tinggi bawaan 42U | Lulus | 1 ms |
| PR 4 | US-RAK-01 validasi rack | AC1: tinggi 0 ditolak (1 sampai 60U, bilangan bulat) | Lulus | 0 ms |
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
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/account/page.tsx | Lulus | 2 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/audit-log/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/cables/[id]/edit/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/cables/new/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/cables/page.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/calendar/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/dashboard/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/device-functions/page.tsx | Lulus | 3 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/devices/[id]/edit/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/devices/[id]/page.tsx | Lulus | 1 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/devices/load.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/devices/new/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/devices/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/labels/print/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/layout.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/locations/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/maintenance-plans/[id]/edit/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/maintenance-plans/[id]/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/maintenance-plans/load.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/maintenance-plans/new/page.tsx | Lulus | 3 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/maintenance-plans/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/manufacturers/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/models/[id]/edit/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/models/[id]/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/models/load.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/models/new/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/models/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/my-tasks/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/notifications/mark-all-button.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/notifications/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/racks/[id]/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/search/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/users/[id]/edit/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/users/new/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/users/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/work-orders/[id]/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/work-orders/load.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/work-orders/new/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(app)/work-orders/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(auth)/login/login-form.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/(auth)/login/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/_showcase/catalog-showcase.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/_showcase/interactive-showcase.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/_showcase/showcase.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/a/[assetTag]/not-found.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/a/[assetTag]/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/api/auth/[...all]/route.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/api/cron/daily/route.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/api/qr/[assetTag]/route.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/api/wo-photos/[id]/route.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/api/work-orders/export/route.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/dev/components/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/forbidden.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/layout.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/not-found.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/app/page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/audit-compare.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/audit-table.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/bottom-nav.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/cable-actions.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/cable-color.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/cable-form.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/calendar-chip.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/calendar-day-dialog.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/calendar-view.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/catalog-forms.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/catalog-manager.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/change-password-form.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/checklist-editor.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/confirm-dialog.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/cron-run-button.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/dashboard-sections.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/device-actions.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/device-form.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/device-label.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/device-plans.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/device-port-table.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/device-status-badge.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/device-work-orders.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/form-dialog.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/global-search.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/impact-panel.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/label-print-controls.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/location-buttons.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/location-card.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/location-forms.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/location-manager.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/location-tree.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/logo.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/message-page.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/mobile-menu.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/model-form.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/nav-icons.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/nav-list.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/notification-bell.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/notification-context.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/notification-item.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/overdue-badge.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/page-header.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/plan-actions.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/plan-form.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/plan-status.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/port-picker.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/port-template-editor.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/rack-elevation.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/rack-mini.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/rack-summary.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/reset-password-dialog.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/room-map.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/search-box.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/sidebar.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/theme-switcher.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/use-action-submit.ts | Lulus | 2 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/use-unsaved-guard.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/user-actions.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/user-form.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/user-menu.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/user-status-badge.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/warranty-badge.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/wo-actions.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/wo-card.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/wo-checklist.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/wo-form.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/wo-origin.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/wo-photos.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/sirama/wo-status-badge.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/badge.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/breadcrumb.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/button.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/checkbox.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/collapsible.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/combobox.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/data-table-row.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/data-table.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/date-input.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/dialog.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/dropdown-menu.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/empty-state.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/filter-bar.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/form-field.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/input.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/notice.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/number-input.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/password-input.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/progress.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/segmented-control.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/sheet.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/table-styles.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/tabs.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/textarea.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/toast.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/components/ui/tooltip.tsx | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/audit-diff.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/cable-messages.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/cable-rules.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/calendar.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/catalog-messages.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/catalog-rules.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/chain-impact.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/cron-rules.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/dashboard.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/dates.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/device-messages.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/device-rules.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/device-status.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/enums.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/identifiers.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/label-sheet.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/location-messages.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/notification-messages.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/plan-messages.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/plan-rules.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/port-pattern.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/power-estimate.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/qr-label.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/rack-elevation.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/rack-placement.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/roles.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/schemas/account.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/schemas/cables.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/schemas/catalog.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/schemas/devices.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/schemas/locations.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/schemas/notifications.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/schemas/plans.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/schemas/users.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/schemas/work-orders.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/search.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/theme.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/user-messages.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/user-rules.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/wo-export.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/wo-photos.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/work-order-messages.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/domain/work-order-rules.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/lib/format.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/lib/function-colors.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/lib/labels.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/lib/list-params.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/lib/resize-image.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/lib/room-map-cookie.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/lib/use-stored-value.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/lib/use-theme.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/lib/utils.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/proxy.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/actions/account.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/actions/auth.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/actions/cables.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/actions/catalog.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/actions/cron.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/actions/devices.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/actions/locations.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/actions/mutation.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/actions/notifications.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/actions/plans.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/actions/result.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/actions/search.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/actions/users.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/actions/work-orders.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/audit.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/auth.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/authz-constants.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/authz.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/base-url.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/counters.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/cron/auth.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/cron/daily.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/db/client.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/db/errors.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/db/schema/auth.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/db/schema/catalog.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/db/schema/columns.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/db/schema/enums.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/db/schema/index.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/db/schema/inventory.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/db/schema/locations.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/db/schema/maintenance.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/db/schema/system.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/devices.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/notifications.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/photo-storage.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/qr.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/queries/audit.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/queries/cables.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/queries/calendar.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/queries/catalog.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/queries/dashboard.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/queries/devices.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/queries/labels.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/queries/locations.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/queries/notifications.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/queries/plans.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/queries/search.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/queries/users.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/queries/work-orders.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/sign-in.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/wo-export-file.ts | Lulus | 0 ms |
| PR 1 | tidak ada warna atau ukuran di luar token | src/server/work-orders.ts | Lulus | 0 ms |

### `tests/unit/notification-messages.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 11 | HAL-05: kalimat per jenis | penugasan | Lulus | 1 ms |
| PR 11 | HAL-05: kalimat per jenis | WO tanpa teknisi | Lulus | 0 ms |
| PR 11 | HAL-05: kalimat per jenis | terlambat menyebut tenggat | Lulus | 0 ms |
| PR 11 | HAL-05: kalimat per jenis | nomor WO dipisah agar dirender Geist Mono | Lulus | 3 ms |
| PR 11 | HAL-05: pengingat dihitung dari tanggal notifikasi dibuat (P4) | dibuat 2026-10-08T00:00:00Z | Lulus | 1 ms |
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
| PR 9 | MOD-06 maintenance plan | nonaktifkan: WO terbuka disebut bila ada, tidak disebut bila tidak ada (US-MP-01 AC3) | Lulus | 1 ms |
| PR 9 | MOD-06 maintenance plan | aktifkan: menyebut tenggat berikutnya, atau tenggat lama dan baru bila dimajukan (P4) | Lulus | 0 ms |
| PR 9 | MOD-06 maintenance plan | aktifkan ditolak untuk device Pensiun (BR-16): menyebut device dan statusnya | Lulus | 0 ms |
| PR 9 | MOD-06 maintenance plan | hapus: jumlah item checklist; varian informasi BR-14 dengan saran menonaktifkan | Lulus | 1 ms |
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
| PR 9 | aktifkan kembali maintenance plan (US-MP-01 AC3, BR-16, keputusan PR 9 P4) | P4: tenggat yang sudah lewat dimajukan per interval sampai tidak sebelum hari ini | Lulus | 2 ms |

### `tests/unit/plan-schemas.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 9 | skema maintenance plan (US-MP-01 AC1) | isian lengkap diterima; judul dan item dipangkas | Lulus | 4 ms |
| PR 9 | skema maintenance plan (US-MP-01 AC1) | teknisi bawaan opsional: kosong disimpan sebagai null | Lulus | 1 ms |
| PR 9 | skema maintenance plan (US-MP-01 AC1) | kolom wajib kosong menampilkan pesan per kolom | Lulus | 1 ms |
| PR 9 | skema maintenance plan (US-MP-01 AC1) | interval 0 ditolak (bilangan bulat 1-365) | Lulus | 0 ms |
| PR 9 | skema maintenance plan (US-MP-01 AC1) | interval -1 ditolak (bilangan bulat 1-365) | Lulus | 0 ms |
| PR 9 | skema maintenance plan (US-MP-01 AC1) | interval 1.5 ditolak (bilangan bulat 1-365) | Lulus | 0 ms |
| PR 9 | skema maintenance plan (US-MP-01 AC1) | interval 366 ditolak (bilangan bulat 1-365) | Lulus | 0 ms |
| PR 9 | skema maintenance plan (US-MP-01 AC1) | interval 1 dan 365 diterima | Lulus | 0 ms |
| PR 9 | skema maintenance plan (US-MP-01 AC1) | tanggal yang tidak ada ditolak | Lulus | 0 ms |
| PR 9 | skema maintenance plan (US-MP-01 AC1) | checklist minimal satu item (PRD Lampiran C) | Lulus | 0 ms |
| PR 9 | skema maintenance plan (US-MP-01 AC1) | item kosong ditolak di barisnya; batas 30 item dan 200 karakter | Lulus | 1 ms |
| PR 9 | skema maintenance plan (US-MP-01 AC1) | P2: skema ubah tidak memuat device; device yang ikut terkirim dibuang | Lulus | 1 ms |

### `tests/unit/port-pattern.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 5 | US-CAT-03 pola rentang nama port template (KOM-39) | AC1: port[1-48] menjadi 48 nama port1 sampai port48 | Lulus | 2 ms |
| PR 5 | US-CAT-03 pola rentang nama port template (KOM-39) | AC1: rentang dari 0 dan teks di belakang pola ikut disalin | Lulus | 1 ms |
| PR 5 | US-CAT-03 pola rentang nama port template (KOM-39) | AC1: angka awal dengan nol di depan menjaga lebar angka | Lulus | 0 ms |
| PR 5 | US-CAT-03 pola rentang nama port template (KOM-39) | AC1: jumlahnya ditampilkan sebelum disimpan | Lulus | 14 ms |
| PR 5 | US-CAT-03 pola rentang nama port template (KOM-39) | nama biasa dikembalikan apa adanya setelah di-trim | Lulus | 0 ms |
| PR 5 | US-CAT-03 pola rentang nama port template (KOM-39) | kurung siku yang tidak sesuai pola ditolak | Lulus | 0 ms |
| PR 5 | US-CAT-03 pola rentang nama port template (KOM-39) | satu pola paling banyak 256 port | Lulus | 1 ms |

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
| PR 12 | parseAssetTag (format asset tag dari URL) | menolak format lain sebelum menyentuh database | Lulus | 0 ms |
| PR 12 | assetUrl (US-QR-01 AC1: QR berisi tautan asset tag, bukan nama) | menjadi https://<domain>/a/<asset tag> | Lulus | 0 ms |
| PR 12 | assetUrl (US-QR-01 AC1: QR berisi tautan asset tag, bukan nama) | garis miring di akhir domain dirapikan | Lulus | 0 ms |
| PR 12 | assetUrl (US-QR-01 AC1: QR berisi tautan asset tag, bukan nama) | isi QR sama persis dengan URL asset tag dan tidak memuat nama device | Lulus | 7 ms |
| PR 12 | buildLabelSvg (KOM-41, US-QR-01 AC2) | berukuran fisik 63,5 × 33,9 mm | Lulus | 0 ms |
| PR 12 | buildLabelSvg (KOM-41, US-QR-01 AC2) | berisi asset tag, nama device, dan wordmark SIRAMA, berurutan dari atas | Lulus | 1 ms |
| PR 12 | buildLabelSvg (KOM-41, US-QR-01 AC2) | asset tag paling besar dan tebal, SIRAMA paling kecil | Lulus | 1 ms |
| PR 12 | buildLabelSvg (KOM-41, US-QR-01 AC2) | hanya hitam dan putih, tanpa skrip atau gambar luar | Lulus | 2 ms |
| PR 12 | buildLabelSvg (KOM-41, US-QR-01 AC2) | pita putih 4 modul di sekeliling QR | Lulus | 3 ms |
| PR 12 | buildLabelSvg (KOM-41, US-QR-01 AC2) | nama dengan karakter HTML di-escape sehingga tidak menjadi elemen | Lulus | 0 ms |
| PR 12 | buildLabelSvg (KOM-41, US-QR-01 AC2) | nama panjang menjadi dua baris di label | Lulus | 3 ms |
| PR 12 | labelNameLines (nama device paling banyak dua baris) | nama pendek tetap satu baris | Lulus | 0 ms |
| PR 12 | labelNameLines (nama device paling banyak dua baris) | dipatahkan setelah tanda hubung atau spasi bila ada | Lulus | 0 ms |
| PR 12 | labelNameLines (nama device paling banyak dua baris) | tanpa tanda pemisah dipotong di batas baris | Lulus | 0 ms |
| PR 12 | labelNameLines (nama device paling banyak dua baris) | baris kedua yang masih terlalu panjang diakhiri … | Lulus | 0 ms |
| PR 12 | escapeXml | mengganti kelima karakter khusus XML | Lulus | 0 ms |
| PR 12 | alamat gambar dan nama berkas label | route gambar, dengan ?unduh=1 untuk berkas unduhan | Lulus | 0 ms |
| PR 12 | alamat gambar dan nama berkas label | berkas bernama label-<asset tag>.svg | Lulus | 0 ms |
| PR 12 | scannedCodeFromPath (kalimat HAL-30 untuk QR tidak terdaftar) | mengambil kode dari /a/<kode> dalam huruf besar | Lulus | 0 ms |
| PR 12 | scannedCodeFromPath (kalimat HAL-30 untuk QR tidak terdaftar) | null untuk path lain, kosong, atau kode rusak | Lulus | 0 ms |
| PR 12 | scannedCodeFromPath (kalimat HAL-30 untuk QR tidak terdaftar) | kode sangat panjang dipotong | Lulus | 0 ms |

### `tests/unit/qr-route.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 12 | GET /api/qr/[assetTag] | tanpa sesi (atau akun nonaktif) → 401 tanpa menyentuh database | Lulus | 6 ms |
| PR 12 | GET /api/qr/[assetTag] | semua peran yang login boleh melihat label (PRD §5 Lihat semua data) | Lulus | 19 ms |
| PR 12 | GET /api/qr/[assetTag] | format asset tag salah → 404 tanpa query | Lulus | 1 ms |
| PR 12 | GET /api/qr/[assetTag] | asset tag tidak terdaftar → 404 | Lulus | 1 ms |
| PR 12 | GET /api/qr/[assetTag] | huruf kecil dicari sebagai huruf besar | Lulus | 2 ms |
| PR 12 | GET /api/qr/[assetTag] | label SVG dengan header keamanan dan tanpa cache bersama | Lulus | 5 ms |
| PR 12 | GET /api/qr/[assetTag] | domain di QR = alamat aplikasi, atau origin permintaan bila tidak diatur | Lulus | 21 ms |
| PR 12 | GET /api/qr/[assetTag] | ?unduh=1 menjadikannya berkas label-DCM-0001.svg (US-QR-01 AC2) | Lulus | 2 ms |

### `tests/unit/rack-elevation.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 4 | US-RAK-02 susunan elevation rack (KOM-32) | AC1: nomor U dari U tertinggi ke U1 | Lulus | 2 ms |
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
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | AC1: U10 sisi depan kosong → device half-depth 1U di U10 depan berhasil | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | AC2: full-depth di U10 → device apa pun di U10 sisi mana pun ditolak, menyebut device-nya | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | AC2: full-depth yang dipasang dari sisi belakang juga menahan sisi depan | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | AC3: half-depth di U10 belakang → half-depth di U10 depan berhasil | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | AC3: half-depth di U10 belakang → half-depth lain di U10 belakang ditolak | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | AC4: half-depth di U10 belakang → full-depth di U10 ditolak (dari sisi depan maupun belakang) | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | AC5: rack 42U → device 2U di U42 ditolak karena melebihi tinggi rack | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | AC5: device 2U di U41 (U teratas = U42) masih muat; device 1U di U42 juga muat | Lulus | 0 ms |
| PR 6 | US-DEV-02 validasi posisi di rack (checkPlacement, BR-01 s.d. BR-03, PRD §11 R1) | AC5: device lebih tinggi dari rack ditolak di posisi mana pun | Lulus | 0 ms |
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
| PR 2 | homePathFor (design.md §5.2, US-AUTH-01 AC1) | Admin dan Viewer ke Dashboard, Teknisi ke Tugas saya | Lulus | 1 ms |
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
| PR 12 | isSafeNextPath (cegah pengalihan ke situs lain) | alur pindai QR (PR 12): tujuan /a/<asset tag> diterima, situs lain ditolak | Lulus | 0 ms |
| PR 2 | isSafeNextPath (cegah pengalihan ke situs lain) | menolak bukan string dan path terlalu panjang | Lulus | 0 ms |
| PR 2 | sidebarFor (design.md §5.3, US-AUTH-03 AC2) | grup Administrasi hanya untuk Admin | Lulus | 1 ms |
| PR 2 | sidebarFor (design.md §5.3, US-AUTH-03 AC2) | Tugas saya hanya untuk Teknisi, tepat setelah Dashboard | Lulus | 0 ms |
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
| PR 8 | kata kunci pencarian | ringkasan HAL-04: jumlah saja, atau ajakan memperjelas kata kunci bila terpotong | Lulus | 14 ms |

### `tests/unit/theme-contrast.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 17 | kontras tema light | ink di atas surface minimal 4.5:1 | Lulus | 2 ms |
| PR 17 | kontras tema light | ink di atas canvas minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | ink di atas muted minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | ink-muted di atas surface minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | ink-muted di atas canvas minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | ink-muted di atas muted minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | air di atas surface minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | air di atas canvas minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | air di atas air-soft minimal 4.5:1 | Lulus | 1 ms |
| PR 17 | kontras tema light | ink di atas air-soft minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | ink-muted di atas air-soft minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | on-fill di atas air minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | on-fill di atas ink minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | on-fill di atas status-red minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | status-green-text di atas status-green-soft minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | status-green-text di atas surface minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | status-green di atas surface minimal 3:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | status-amber-text di atas status-amber-soft minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | status-amber-text di atas surface minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | status-amber di atas surface minimal 3:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | status-indigo-text di atas status-indigo-soft minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | status-indigo-text di atas surface minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | status-indigo di atas surface minimal 3:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | status-gray-text di atas status-gray-soft minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | status-gray-text di atas surface minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | status-gray di atas surface minimal 3:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | status-gray-dark-text di atas status-gray-dark-soft minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | status-gray-dark-text di atas surface minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | status-gray-dark di atas surface minimal 3:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | status-red-text di atas status-red-soft minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | status-red-text di atas surface minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | status-red di atas surface minimal 3:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | ink di atas fn-server-fill minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | fn-server-edge di atas fn-server-fill minimal 3:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | ink di atas fn-network-fill minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | fn-network-edge di atas fn-network-fill minimal 3:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | ink di atas fn-storage-fill minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | fn-storage-edge di atas fn-storage-fill minimal 3:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | ink di atas fn-patch-fill minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | fn-patch-edge di atas fn-patch-fill minimal 3:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | ink di atas fn-power-fill minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | fn-power-edge di atas fn-power-fill minimal 3:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | ink di atas fn-other-fill minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema light | fn-other-edge di atas fn-other-fill minimal 3:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | ink di atas surface minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | ink di atas canvas minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | ink di atas muted minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | ink-muted di atas surface minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | ink-muted di atas canvas minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | ink-muted di atas muted minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | air di atas surface minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | air di atas canvas minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | air di atas air-soft minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | ink di atas air-soft minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | ink-muted di atas air-soft minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | on-fill di atas air minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | on-fill di atas ink minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | on-fill di atas status-red minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | status-green-text di atas status-green-soft minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | status-green-text di atas surface minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | status-green di atas surface minimal 3:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | status-amber-text di atas status-amber-soft minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | status-amber-text di atas surface minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | status-amber di atas surface minimal 3:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | status-indigo-text di atas status-indigo-soft minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | status-indigo-text di atas surface minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | status-indigo di atas surface minimal 3:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | status-gray-text di atas status-gray-soft minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | status-gray-text di atas surface minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | status-gray di atas surface minimal 3:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | status-gray-dark-text di atas status-gray-dark-soft minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | status-gray-dark-text di atas surface minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | status-gray-dark di atas surface minimal 3:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | status-red-text di atas status-red-soft minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | status-red-text di atas surface minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | status-red di atas surface minimal 3:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | ink di atas fn-server-fill minimal 4.5:1 | Lulus | 2 ms |
| PR 17 | kontras tema dark | fn-server-edge di atas fn-server-fill minimal 3:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | ink di atas fn-network-fill minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | fn-network-edge di atas fn-network-fill minimal 3:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | ink di atas fn-storage-fill minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | fn-storage-edge di atas fn-storage-fill minimal 3:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | ink di atas fn-patch-fill minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | fn-patch-edge di atas fn-patch-fill minimal 3:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | ink di atas fn-power-fill minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | fn-power-edge di atas fn-power-fill minimal 3:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | ink di atas fn-other-fill minimal 4.5:1 | Lulus | 0 ms |
| PR 17 | kontras tema dark | fn-other-edge di atas fn-other-fill minimal 3:1 | Lulus | 0 ms |
| PR 17 | token tema gelap | tokens.json punya tema Terang dan Gelap | Lulus | 1 ms |
| PR 17 | token tema gelap | warna cable dan kertas sama di kedua tema karena mewakili benda fisik | Lulus | 0 ms |

### `tests/unit/theme.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 17 | tema dari cookie | AC3: belum pernah memilih atau isi tidak dikenal = Terang | Lulus | 2 ms |
| PR 17 | tema dari cookie | AC1, AC2: Terang, Gelap, dan Ikuti sistem dibaca apa adanya | Lulus | 0 ms |
| PR 17 | tema dari cookie | AC1: cookie berlaku di seluruh aplikasi selama setahun | Lulus | 0 ms |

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
| PR 1 | token design system di globals.css | warna paper | Lulus | 0 ms |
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
| PR 1 | token design system di globals.css | sudut radius-modal | Lulus | 1 ms |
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
| PR 8 | aksi terhadap akun sendiri (US-AUTH-02 AC6) | deactivate pada akun sendiri ditolak | Lulus | 1 ms |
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

### `tests/unit/wo-export.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 15 | tanggal untuk sel Excel | tanggal bisnis menjadi tengah malam UTC di hari yang sama | Lulus | 2 ms |
| PR 15 | tanggal untuk sel Excel | waktu kejadian digeser ke jam dinding WIB | Lulus | 0 ms |
| PR 15 | selesai tepat waktu (dihitung dari tanggal WIB) | selesai di hari tenggat tepat waktu; sehari sesudahnya tidak | Lulus | 2 ms |
| PR 15 | selesai tepat waktu (dihitung dari tanggal WIB) | WO yang belum Selesai tidak dihitung | Lulus | 0 ms |
| PR 15 | US-WO-08 AC2: ringkasan | jumlah per status dan jenis, terlambat hanya WO terbuka yang lewat tenggat (BR-10) | Lulus | 2 ms |
| PR 15 | US-WO-08 AC2: ringkasan | persen tepat waktu dari WO Selesai; tanpa WO Selesai bernilai null | Lulus | 1 ms |
| PR 15 | US-WO-08 AC2: ringkasan | per teknisi urut nama, WO tanpa teknisi di baris terakhir | Lulus | 0 ms |
| PR 15 | US-WO-08 AC2: ringkasan | sheet Ringkasan memuat periode, filter, pengunduh, dan angka | Lulus | 1 ms |
| PR 15 | US-WO-08 AC2: ringkasan | tabel rincian untuk hal yang sedang disaring tidak ditampilkan; tabel lain bergaya | Lulus | 1 ms |
| PR 15 | US-WO-08 AC2: ringkasan | AC5: tanpa WO, ringkasan tetap dibuat dengan angka nol dan tepat waktu '-' | Lulus | 0 ms |
| PR 15 | US-WO-08 AC2: baris sheet Work order | kolom sesuai judul, tanggal sebagai tanggal Excel, Terlambat dihitung | Lulus | 1 ms |
| PR 15 | US-WO-08 AC2: baris sheet Work order | tanpa teknisi, tanpa checklist, dibuat Sistem; WO Dibatalkan menulis alasannya | Lulus | 0 ms |
| PR 15 | US-WO-08 AC2: baris sheet Work order | AC5: sheet tanpa WO berisi judul kolom saja | Lulus | 0 ms |
| PR 15 | teks filter dan nama berkas | periode terbuka di salah satu sisi | Lulus | 0 ms |
| PR 15 | teks filter dan nama berkas | semua filter ditulis berurutan | Lulus | 0 ms |
| PR 15 | teks filter dan nama berkas | periode 2026-12-01 sampai 2026-12-31: rekap-wo-2026-12-01-sd-2026-12-31.xlsx | Lulus | 0 ms |
| PR 15 | teks filter dan nama berkas | periode 2026-12-01 sampai undefined: rekap-wo-mulai-2026-12-01.xlsx | Lulus | 0 ms |
| PR 15 | teks filter dan nama berkas | periode undefined sampai 2026-12-31: rekap-wo-sampai-2026-12-31.xlsx | Lulus | 0 ms |
| PR 15 | teks filter dan nama berkas | periode undefined sampai undefined: rekap-wo-semua-2027-01-02.xlsx | Lulus | 0 ms |

### `tests/unit/wo-photos.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 14 | US-PHOTO-01 AC2: jenis dibaca dari isi berkas | JPEG dikenali | Lulus | 1 ms |
| PR 14 | US-PHOTO-01 AC2: jenis dibaca dari isi berkas | PNG dikenali | Lulus | 0 ms |
| PR 14 | US-PHOTO-01 AC2: jenis dibaca dari isi berkas | WebP dikenali | Lulus | 0 ms |
| PR 14 | US-PHOTO-01 AC2: jenis dibaca dari isi berkas | teks bernama .jpg ditolak | Lulus | 0 ms |
| PR 14 | US-PHOTO-01 AC2: jenis dibaca dari isi berkas | GIF ditolak | Lulus | 0 ms |
| PR 14 | US-PHOTO-01 AC2: jenis dibaca dari isi berkas | berkas kosong ditolak | Lulus | 0 ms |
| PR 14 | US-PHOTO-01 AC2: jenis dibaca dari isi berkas | RIFF tanpa WEBP (misalnya WAV) ditolak | Lulus | 0 ms |
| PR 14 | US-PHOTO-01 AC2, AC3: foto baru boleh atau ditolak | WO Dikerjakan dengan foto JPEG kecil dan kurang dari 3 foto: boleh | Lulus | 0 ms |
| PR 14 | US-PHOTO-01 AC2, AC3: foto baru boleh atau ditolak | WO scheduled: ditolak karena status | Lulus | 1 ms |
| PR 14 | US-PHOTO-01 AC2, AC3: foto baru boleh atau ditolak | WO done: ditolak karena status | Lulus | 0 ms |
| PR 14 | US-PHOTO-01 AC2, AC3: foto baru boleh atau ditolak | WO cancelled: ditolak karena status | Lulus | 0 ms |
| PR 14 | US-PHOTO-01 AC2, AC3: foto baru boleh atau ditolak | foto ke-4 ditolak (P3 = A: paling banyak 3) | Lulus | 0 ms |
| PR 14 | US-PHOTO-01 AC2, AC3: foto baru boleh atau ditolak | isi bukan gambar ditolak walau status dan jumlah boleh | Lulus | 0 ms |
| PR 14 | US-PHOTO-01 AC2, AC3: foto baru boleh atau ditolak | lebih dari 2 MB ditolak; tepat 2 MB diterima | Lulus | 0 ms |
| PR 14 | US-PHOTO-01 AC2, AC3: foto baru boleh atau ditolak | hanya WO Dikerjakan yang fotonya dapat diubah | Lulus | 0 ms |
| PR 14 | pesan penolakan foto | status: sebelum dimulai, dan setelah Selesai atau Dibatalkan | Lulus | 0 ms |
| PR 14 | pesan penolakan foto | jumlah, jenis, dan ukuran | Lulus | 0 ms |
| PR 14 | nama, letak, dan teks foto | nama berkas: tanpa folder dan karakter aneh, ekstensi mengikuti jenis sebenarnya | Lulus | 0 ms |
| PR 14 | nama, letak, dan teks foto | letak di penyimpanan dipisah per lingkungan dan per WO | Lulus | 0 ms |
| PR 14 | nama, letak, dan teks foto | jumlah dan teks alternatif | Lulus | 0 ms |
| PR 14 | nama, letak, dan teks foto | audit: field photos tampil sebagai Foto bukti dan foto yang ditambah disorot | Lulus | 0 ms |

### `tests/unit/work-order-messages.test.ts`

| PR | Kelompok | Tes | Hasil | Durasi |
|---|---|---|---|---|
| PR 10 | MOD-07 Batalkan work order (US-WO-04 AC7, AC8) | judul menyebut nomor WO | Lulus | 1 ms |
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
| PR 10 | transisi status WO (US-WO-04 AC1) | Selesai dan Dibatalkan adalah status akhir; Terjadwal dan Dikerjakan masih terbuka | Lulus | 0 ms |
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
| PR 10 | skema WO korektif (US-WO-02 AC1, AC2) | isian lengkap diterima; teks dipangkas | Lulus | 6 ms |
| PR 10 | skema WO korektif (US-WO-02 AC1, AC2) | teknisi kosong dari form disimpan sebagai null (US-WO-03: teknisi opsional) | Lulus | 1 ms |
| PR 10 | skema WO korektif (US-WO-02 AC1, AC2) | US-WO-02 AC2: checklist boleh kosong | Lulus | 0 ms |
| PR 10 | skema WO korektif (US-WO-02 AC1, AC2) | kolom wajib kosong memberi pesan per kolom | Lulus | 1 ms |
| PR 10 | skema WO korektif (US-WO-02 AC1, AC2) | tenggat harus tanggal yang ada | Lulus | 1 ms |
| PR 10 | skema WO korektif (US-WO-02 AC1, AC2) | batas panjang judul dan deskripsi masalah | Lulus | 1 ms |
| PR 10 | skema WO korektif (US-WO-02 AC1, AC2) | checklist paling banyak 30 item dan setiap item berisi | Lulus | 1 ms |
| PR 10 | skema WO korektif (US-WO-02 AC1, AC2) | teknisi yang bukan id dari daftar ditolak | Lulus | 0 ms |
| PR 10 | skema aksi WO (US-WO-03, US-WO-04) | P5 nomor 3: MOD-08 tidak dapat mengosongkan teknisi | Lulus | 1 ms |
| PR 10 | skema aksi WO (US-WO-03, US-WO-04) | US-WO-04 AC4: catatan hasil wajib dan paling panjang 2.000 karakter | Lulus | 1 ms |
| PR 10 | skema aksi WO (US-WO-03, US-WO-04) | US-WO-04 AC1: alasan pembatalan wajib | Lulus | 0 ms |
| PR 10 | skema aksi WO (US-WO-03, US-WO-04) | centang item butuh id WO, id item, dan nilai ya/tidak | Lulus | 1 ms |

## Cara membuat ulang

Cara utama: beri label `evidence` pada PR. Workflow **Bukti testing** (`.github/workflows/evidence.yml`) menjalankan perintah di bawah di GitHub Actions dan mengunggah folder ini sebagai artefak `bukti-testing`; unduh dengan `gh run download <id-run> -n bukti-testing -D docs/testing`.

```
pnpm test:evidence
```

Cadangan di laptop: butuh `.env.local` berisi `DATABASE_URL` (branch Neon `dev`) dan `SEED_PASSWORD` (sekitar 50 menit karena latensi ke Neon). Laporan HTML Playwright lengkap ada di `playwright-report/` (tidak di-commit): buka dengan `pnpm exec playwright show-report`. Di CI, laporan yang sama tersedia sebagai artefak `playwright-report` pada setiap run GitHub Actions (disimpan 14 hari).
