# Devlog: Server Room Asset & Maintenance Management System

Jurnal proses pengembangan. Satu entri per sesi kerja, entri terbaru di atas.
Tujuannya agar seluruh anggota tim memahami apa yang dikerjakan, keputusan yang
diambil beserta alasannya, dan langkah berikutnya.

**Alur AI-Native SDLC:** Plan → Design → Build → Test → Deploy → Maintain (berulang).

**Status saat ini:** Tahap Build. PR 1 sampai PR 16 di-merge ke `main` (PR 16 Kalender, Akun saya, dan cetak label massal, PR #31, 3 Jan 2027; migrasi `0003_password_change_audit` berjalan otomatis di build produksi, tanpa seed ulang). R1 dan R2 lengkap (semua Must), dan semua Should selesai (US-DEV-06 Won't, keputusan 57). Produksi https://dcmproject.vercel.app berisi data demo PR 11 yang di-seed 1 Jan 2027 (35 device, 664 port, 61 cable dengan kelistrikan jalur A/B, 20 maintenance plan, 16 work order, 6 notifikasi); cron harian Vercel (`0 0 * * *`, sekitar 07.00 WIB) menjalankan jadwal otomatis. Halaman Dashboard, Lokasi, Detail rack (dengan cetak label semua device), Katalog, Device (dengan cetak label massal), Cable, User, Pencarian (Ctrl K), Audit log, Maintenance plan, Work order (foto bukti di Vercel Blob `sirama-foto`, ekspor Excel), Kalender, Tugas saya, Notifikasi, Akun saya (ganti password), dan QR berjalan. Bukti testing dibuat di GitHub Actions lewat label `evidence`. Sedang dikerjakan: PR 17 mode gelap (US-AUTH-05, Could; branch `feat/17-mode-gelap`).

---

## Sesi 33: merge PR 16, PR 17 mode gelap (Tahap Build)

**Dikerjakan**
- Bukti testing PR 16 diulang setelah tes WO-0010 diperbaiki (run 53335433622): unit 1.091, integrasi 427, E2E 207 lulus + 11 dilewati; "Tes per PR" PR 16 = 17 unit, 6 integrasi, 6 skenario, cocok. CI sempat gagal 422 di "Buat branch Neon sementara" karena berjalan bersamaan dengan bukti testing (kuota branch penuh); run berikutnya lulus. Disarankan menghapus branch preview Neon PR lama (kecuali `main`, `dev`, dan branch PR terbuka). PR #31 di-merge 3 Jan 2027; deploy produksi berhasil (migrasi `0003_password_change_audit` di build).
- Saat meninjau PR 16, tim meminta tema bisa diganti. Pilihan A untuk semua pertanyaan: PR 17 sendiri, Terang (bawaan), Gelap, Ikuti sistem, tombol di menu user, menu HP, dan Akun saya, disimpan di cookie per browser (PRD keputusan 60, US-AUTH-05 Could).
- Rencana `plans/17-mode-gelap.md`. Kode di branch `feat/17-mode-gelap` (dibuat di atas PR 16, lalu di-rebase ke `main` setelah merge):
  - `tokens.json` v6: tema `dark` dan kolom `dark` di 48 token warna; warna cable tetap; token baru `paper` (selalu putih); `ring-focus` memakai `var(--color-air)`.
  - `globals.css`: token ditulis `light-dark(terang, gelap)`, `color-scheme` dari `html[data-theme]` (`system` = `light dark`), cetak dipaksa terang.
  - `domain/theme.ts` (daftar tema, bawaan, cookie `sirama-theme`), `lib/use-theme.ts` (ganti atribut dan cookie di browser tanpa server action), `theme-switcher.tsx`, root layout membaca cookie.
- Temuan: Chrome menghitung `light-dark()` di variabel CSS pada `:root`, sehingga `scheme-light` di satu elemen tidak berpengaruh; lembar label HAL-28 memakai token `paper`. Label "Ikuti sistem" terpotong di menu HP 240 px, diganti "Sistem" di menu HP.
- Tes baru: 93 unit (tema dari cookie; kontras WCAG 44 pasangan di kedua tema), 3 skenario E2E (6 run). Dijalankan terhadap dev: unit 1.188 lulus, `theme.spec` dan `account.spec` 8/8.
- Dokumen: PRD v0.21, design.md v0.23 (§4.9), tech.md v0.21 (T5, §10, §15), design-system README (tema gelap), `docs/penjelasan/pr-17-mode-gelap.md`, `DOKUMEN.md`, README.

**Keputusan**
- Tema adalah preferensi tampilan per browser: tidak disimpan di akun dan tidak diaudit. Bawaan tetap Terang agar tangkapan layar laporan dan demo sama.

**Berikutnya**
- Tim meninjau preview PR 17 (ganti tema di desktop dan HP, Ikuti sistem, cetak label dengan tema Gelap). Setelah oke: label `evidence`, cocokkan "Tes per PR" (PR 17 = 93 unit, 0 integrasi, 3 skenario), commit `docs/testing/` terakhir.
- Salin tema gelap dan token `paper` ke design system di Claude Design bila mockup dibuat ulang (DOKUMEN.md "Perlu dicek" no. 6).

---

## Sesi 32: merge PR 15, PR 16 Kalender, Akun saya, dan cetak label massal (Tahap Build)

**Dikerjakan**
- Tinjauan preview PR 15 selesai (tabel rincian disembunyikan saat filternya aktif, garis tepi `ink-muted`, garis bantu Excel tetap ada). Bukti testing di GitHub Actions (run 53286292720): unit 1.060, integrasi 421, E2E 195 lulus + 11 dilewati; "Tes per PR" PR 15 = 19 unit, 7 integrasi, 2 skenario, cocok. PR #30 di-merge 2 Jan 2027 (tanpa migrasi dan seed).
- Tim bertanya sisa PR: Kalender, Akun saya, cetak label massal. Tim meminta ketiganya digabung menjadi satu PR dan langsung diselesaikan.
- Rencana `plans/16-kalender-akun-label.md` (US-CAL-01, US-AUTH-04, US-QR-03), P1-P6 = rekomendasi (PRD keputusan 59).
- Kode di branch `feat/16-kalender-akun-label`:
  - Kalender HAL-19: `domain/calendar.ts` (bulan dari URL, grid Senin-Minggu, tenggat plan sebagai kelipatan interval sampai 6 bulan, dimulai satu interval setelah WO terbuka), `server/queries/calendar.ts`, label WO berwarna status dan label plan bergaris putus-putus dua baris, dialog "+n lainnya", agenda per tanggal di HP.
  - Akun saya HAL-31: `changeOwnPassword` (cek password lama, hash baru, hapus sesi lain kecuali sesi sekarang, audit `password_change` di transaksi yang sama), migrasi `0003_password_change_audit` (dijalankan di dev, ep-green-mountain; produksi otomatis di build Vercel), "Akun saya" di menu user dan menu HP.
  - Cetak label HAL-28: `domain/label-sheet.ts` (A4 isi 24, 63,5 × 33,9 mm, paling banyak 240), kolom centang Admin di HAL-08 (`DataTable` opsi `selection`), tombol "Cetak label semua device" di HAL-07, `/labels/print` dengan SVG KOM-41 dan CSS cetak (`@page label-sheet`, sidebar dan header `print:hidden`).
- Tes baru: 17 unit, 6 integrasi, 6 skenario E2E (12 run). Dijalankan terhadap dev: unit 1.090 lulus (selain indeks dokumen sebelum DOKUMEN.md diperbarui), integrasi baru 6/6 dan audit/skema 37/37, E2E baru 12/12; `devices.spec` disesuaikan karena nama baris Admin sekarang diawali kotak centang.
- Temuan: di desktop label plan satu baris hanya menampilkan "terjadwal otomatis" (judul terpotong), diperbaiki menjadi dua baris. `auth.spec` US-AUTH-01 AC1 gagal lokal karena batas tunggu 5 detik ke Neon dari laptop; tidak terkait PR ini (cek di CI).
- Bukti testing pertama (run 53330742944, mulai 00.17 WIB 3 Jan) gagal di 3 tes integrasi lama (`seed.test` notifikasi, `work-order-queries` detail WO-0010 dan Tugas saya Rina): tes mengharapkan WO-0010 tepat hari ini - 3, padahal seed sengaja memajukannya bila tanggal itu tidak tercapai dari kelipatan 3 bulan (31 Des dari 30 Sep menjadi 30 Des, `planHistoryDues` shift `early`). Tes kini memakai fungsi seed yang sama; tidak ada perubahan perilaku aplikasi.
- Dokumen: PRD v0.20, design.md v0.22, tech.md v0.20, `docs/penjelasan/pr-16-kalender-akun-label.md`, `DOKUMEN.md`, README.

**Keputusan**
- Tiga PR Should digabung menjadi PR 16 (keputusan tim 2 Jan 2027). Kalender di HP berupa agenda; ganti password mengakhiri sesi lain; aksi audit baru `password_change`; cetak label lewat centang per halaman atau satu rack.

**Berikutnya**
- Tim meninjau preview PR 16 (kalender desktop dan HP, ganti password dengan akun uji, cetak label lalu "Simpan sebagai PDF"). Setelah oke: label `evidence`, cocokkan "Tes per PR" (PR 16 = 17 unit, 6 integrasi, 6 skenario), commit `docs/testing/` terakhir.

---

## Sesi 31: merge PR 14, PR 15 ekspor Excel rekap WO (Tahap Build)

**Dikerjakan**
- Tim menyetujui preview PR 14. Bukti testing di GitHub Actions (run 53214364554): unit 1.038, integrasi 414, E2E 191 lulus + 11 dilewati; "Tes per PR" PR 14 = 21 unit, 11 integrasi, 2 skenario, cocok. PR #29 di-merge; deploy produksi berhasil (migrasi tabel foto di build), route foto produksi menjawab 401 tanpa login. Tanpa seed.
- Tim bertanya apa saja yang belum dikerjakan. Sisa Should: Kalender (menu ada, halaman belum), Akun saya/ganti password sendiri, cetak label massal, port per device. US-CAT-03 dan US-RAK-03 ternyata sudah selesai (PR 4, 5, 6).
- Rencana `plans/15-ekspor-excel-wo.md` (US-WO-08). Tim bertanya nilai bisnis ekspor Excel; dijelaskan: laporan bulanan ke atasan, bukti audit/akreditasi, diolah lagi (device yang sering rusak, beban teknisi), arsip. Tim menyerahkan pilihan: P1-P5 = A, ditambah jumlah per teknisi di Ringkasan.
- Kode di branch `feat/15-ekspor-excel-wo` (di-rebase ke `main` setelah PR 14): `domain/wo-export.ts` (isi sheet Ringkasan dan Work order, tanggal Excel WIB, tepat waktu, nama berkas), `woListFiltersOf` dipakai bersama halaman dan route, filter periode tenggat `?from=`/`?to=` di `listWhere`, `listWorkOrdersForExport`, `countWorkOrders`, `server/wo-export-file.ts`, route `GET /api/work-orders/export`, tombol "Ekspor Excel" dan filter "Periode tenggat" di HAL-13. Paket `write-excel-file` 4.1.24 dan dev `read-excel-file` 9.3.35.
- Temuan: `autoFilter: true` di `write-excel-file` butuh data berbentuk objek; untuk data baris rentang sel ditulis sendiri.
- Tinjauan preview (Haldrian): tabel Jenis tetap muncul saat filter Jenis aktif (baris lain pasti 0), dan berkas kurang rapi (tanpa garis tepi). Diperbaiki: tabel rincian untuk hal yang disaring (status, jenis, teknisi) tidak ditampilkan; semua tabel bergaris tepi dengan judul kolom berlatar `muted` dari token, kolom angka sempit dan rata kanan, isi baris keterangan digabung tiga kolom dengan tinggi baris diperkirakan. Diperiksa dengan membuka contoh berkas di Excel dan menyimpannya sebagai PDF.
- Tinjauan kedua: garis tepi tetap tidak terlihat di layar. Penyebab: warna `line-strong` hampir sama dengan garis bantu Excel (di PDF terlihat karena garis bantu tidak tercetak). Diperbaiki: garis tepi memakai `ink-muted` yang lebih gelap; garis bantu Excel sempat disembunyikan, lalu dikembalikan atas permintaan tim (sheet tidak polos putih); kolom Terlambat, Asset tag, Checklist, Foto bukti, Dibuat oleh dilebarkan agar judulnya tidak tertutup tombol filter. Diperiksa dengan gambar tampilan layar Excel (CopyPicture), bukan PDF.
- Tes baru: 19 unit, 7 integrasi, 2 skenario E2E (4 run). Dijalankan terhadap dev: `wo-export.test.ts` unit 19/19, integrasi 7/7, `work-order-queries` 20/20, `wo-export.spec` + `work-orders.spec` 16/16.
- Dokumen: PRD v0.19 (US-WO-08, US-DEV-06 Won't, keputusan 57-58), design.md v0.21 (HAL-13, MOD-11 Won't), tech.md v0.19 (T4, §2, §9.2, §15), `docs/penjelasan/pr-15-ekspor-excel-wo.md`, `DOKUMEN.md`, README.

**Keputusan**
- US-DEV-06 (ubah port per device) menjadi Won't: perangkat khusus dicatat sebagai model baru (keputusan tim 2 Jan 2027).
- Urutan berikutnya: PR 16 Kalender, PR 17 Akun saya, PR 18 cetak label massal.

**Berikutnya**
- Tim meninjau preview PR 15 (filter periode, unduh dan buka berkas di Excel). Setelah oke: label `evidence`, cocokkan "Tes per PR" (PR 15 = 18 unit, 7 integrasi, 2 skenario), commit `docs/testing/` terakhir.

---

## Sesi 30: PR 14 foto bukti work order (Tahap Build)

**Dikerjakan**
- Rencana `plans/14-foto-bukti-wo.md`: perbandingan Cloudinary dan Vercel Blob, usulan AC1-AC5 US-PHOTO-01. Keputusan tim P1-P4 = A: Vercel Blob private, foto opsional, paling banyak 3 foto dikecilkan ke 1.600 px, semua peran melihat; hanya teknisi WO dan Admin yang menambah atau menghapus. Tanpa seed.
- Tim membuat store Vercel Blob `sirama-foto` (Private) dari halaman project, otomatis terhubung ke Production dan Preview (`BLOB_STORE_ID`, kredensial OIDC; tanpa token rahasia).
- Kode di branch `feat/14-foto-bukti-wo`: tabel `work_order_photos` + migrasi `0002_work_order_photos` (dijalankan di dev, ep-green-mountain), `domain/wo-photos.ts` (batas, magic number, pesan), `server/photo-storage.ts` (Blob atau folder `.data/photos/`), server action `uploadWoPhoto` dan `deleteWoPhoto`, route `GET /api/wo-photos/[id]` (wajib login, `nosniff`, CSP), `lib/resize-image.ts`, komponen `wo-photos.tsx` di HAL-15 antara checklist dan catatan hasil, label audit `photos`, paket `@vercel/blob` 3.0.1 (rilis 21 Des 2026).
- Perubahan dari rencana: unggah memakai server action (batas body dinaikkan ke 3 MB di `next.config.ts`), bukan route handler `POST`, agar pola hak akses, audit, dan tesnya sama dengan action WO lain. Pemeriksaan ukuran dipindah dari Zod ke `photoUploadProblem` setelah tes integrasi menunjukkan pesan ukuran tertutup pesan validasi umum.
- Tes baru: 21 unit, 11 integrasi, 2 skenario E2E (4 run). Dijalankan terhadap dev: `wo-photos.test.ts` 21/21, `wo-photo-actions.test.ts` 11/11, `wo-photos.spec.ts` + `work-orders.spec.ts` 16/16 (desktop dan HP). Tampilan diperiksa lewat tangkapan layar desktop dan HP 375 px.
- Dokumen: PRD v0.18 (AC US-PHOTO-01, Cloudinary diganti Vercel Blob, Lampiran C, keputusan 56), design.md v0.20 (HAL-15 Foto bukti), tech.md v0.18 (T18, §9.1, tabel, env, §15 PR 14 dan PR 15), `.env.example`, `environment-variable.md`, `docs/penjelasan/pr-14-foto-bukti-wo.md`, `DOKUMEN.md`, README.

**Keputusan**
- Foto dibaca lewat route sendiri (bukan URL Blob) agar foto private tetap bisa dibuka semua peran yang login; `next/image` tidak dipakai karena pengoptimalnya tidak membawa cookie sesi.
- Letak berkas diawali `VERCEL_ENV` (`production/`, `preview/`, `local/`) karena satu store dipakai Production dan Preview.

**Berikutnya**
- Tim meninjau preview PR 14 (tambah, hapus, Selesai, Viewer). Setelah oke: label `evidence`, unduh artefak, cocokkan "Tes per PR" (PR 14 = 21 unit, 11 integrasi, 2 skenario E2E), commit `docs/testing/` terakhir.
- Setelah merge: migrasi produksi berjalan otomatis di build Vercel; tanpa seed. Lalu PR 15 ekspor Excel rekap WO.

---

## Sesi 29: merge PR 13 dan bukti testing di GitHub Actions (Tahap Build)

**Dikerjakan**
- Tim menyetujui preview PR 13. `pnpm test:evidence` di laptop (dev, ep-green-mountain) dua kali gagal di E2E karena batas tunggu 5 detik habis, tanpa satu pun nilai yang salah. Run pertama: 3 gagal (termasuk `dashboard.spec` desktop di kedua percobaannya, menunggu URL setelah klik tautan), 8 lulus setelah diulang. Batas tunggu navigasi `dashboard.spec` dinaikkan ke 15 detik. Run kedua: keempat skenario dashboard lulus; 1 gagal (`locations.spec` desktop, menunggu modal tertutup setelah Simpan site, yang juga gagal di PR 10 dan PR 12), 8 lulus setelah diulang. Batas tunggu simpan dan hapus `locations.spec` dinaikkan ke 15 detik. Judul tes tidak berubah. Hasil yang gagal tidak di-commit.
- Penyebabnya latensi laptop ke Neon us-east-2 (sekitar 240 ms per query): tes integrasi saja 36 menit untuk 1.415 tes, dan evidence total sekitar 50 menit. E2E di evidence sudah memakai build produksi (`CI=1`), jadi bukan karena server dev. Dashboard membaca semua bagian sekaligus (`Promise.all`), jadi tidak ikut memperlambat spec lain. CI di GitHub hijau untuk setiap commit (sekitar 11 menit).
- Run ketiga dihentikan. Data demo dev di-seed ulang karena run berhenti di tengah tes integrasi. PR #27 di-merge tanpa bukti testing; deskripsi PR mencatat bahwa bukti testing menyusul.
- Rencana `plans/13b-evidence-ci.md` dan branch `chore/evidence-ci`: workflow baru `.github/workflows/evidence.yml` (label `evidence` pada PR → branch Neon sementara → `pnpm test:evidence` → artefak `bukti-testing`), `scripts/test-evidence.mjs` membaca nama branch dari `GITHUB_HEAD_REF` dan mencatat tempat run, CLAUDE.md langkah 7, tech.md v0.17. PR ini sekaligus pembaruan setelah merge PR 13 (status, README baris Build, DOKUMEN.md) dan bukti testing PR 13.

**Keputusan**
- Tim ingin cara yang paling cepat dan menyerahkan pilihannya ke rekomendasi: bukti testing dibuat di GitHub Actions; hasilnya diunduh lalu di-commit oleh Claude (commit dari workflow tidak memicu CI biasa, sehingga commit terakhir tidak punya centang hijau); PR ini menggantikan PR `docs/status-pr-13`. Evidence di laptop tetap ada sebagai cadangan.
- PR 13 tanpa seed produksi (data demo tidak berubah).

**Berikutnya**
- Buka PR rencana 13b, beri label `evidence`, unduh artefak, cocokkan "Tes per PR" (PR 13 = 19 unit, 10 integrasi, 4 skenario E2E), commit `docs/testing/` terakhir, lalu merge.
- PR 14 upload foto bukti WO (US-PHOTO-01; Cloudinary atau Vercel Blob dibandingkan di rencana).

---

## Sesi 28: PR 13 Dashboard, rencana dan kode (Tahap Build)

**Dikerjakan**
- SIRAMA juga dipakai untuk UAS Pemrograman Web (disetujui dosen). Keputusan tim 1 Jan 2027: PR 13 tetap Dashboard (Must terakhir), lalu PR 14 upload foto bukti saat Teknisi menyelesaikan WO (US-PHOTO-01; Cloudinary atau Vercel Blob dibandingkan di rencana PR 14) dan PR 15 ekspor Excel rekap WO per periode mengikuti filter HAL-13. Dokumen laporan Pemrograman Web dikerjakan belakangan.
- Rencana `plans/13-dashboard.md`. Istilah "Perlu perhatian" dan "Lihat semua" dijelaskan ulang dengan sketsa wireframe sebelum tim memutuskan. Keputusan: P1 = A (filter baru HAL-13 Tenggat *"7 hari ke depan"* `?due=week`, "Hanya yang terlambat" pindah ke `?due=overdue`; HAL-08 Garansi *"Habis atau segera habis"* `?warranty=attention`), P2 = A (Perlu perhatian sama untuk semua peran), P3 = tanpa seed preview dan produksi (data demo tidak berubah; connection string preview tidak diminta). Tim menambah P4 warna tabel: B (kepala kolom `muted`, zebra `canvas`, disorot `muted`), ikut PR 13.
- Kode di branch `feat/13-dashboard`: `domain/dashboard.ts`, `queries/dashboard.ts` (`getDashboard`, empat bagian bersamaan), `getLocationTreeWithDevices`, komponen `room-map.tsx` (KOM-34), `rack-mini.tsx`, `dashboard-sections.tsx`, cookie `sirama-room`, `formatKilowatt`, filter baru WO dan Device, gaya tabel bersama `components/ui/table-styles.ts`.
- Tampilan diperiksa dengan tangkapan layar lokal desktop dan HP: satu U elevation mini dinaikkan dari 3 px ke 4 px (blok terlalu tipis), nomor WO di HP tidak boleh terpotong.
- Tes baru: 19 unit, 10 integrasi, 4 skenario E2E (8 run). Dijalankan terhadap dev (ep-green-mountain): unit 1.012 lulus, `dashboard-queries` 8/8, `work-order-queries` + `device-queries` + `location-queries` 42/42, `dashboard.spec` 8/8 (lulus percobaan pertama), `auth.spec` 36/36 (percobaan pertama bersama spec lain gagal di enam tes login karena server dev masih mengompilasi; diulang tanpa perubahan kode, lulus semua).
- Dokumen: design.md v0.19, tech.md v0.16 (PRD tidak berubah), design-system README dan deskripsi token `canvas`/`muted` di `tokens.json` (nilai tetap), `docs/penjelasan/pr-13-dashboard.md`, `DOKUMEN.md`, `specs/README.md`, README (versi spec).

**Keputusan**
- Semua room dimuat sekaligus (data kampus kecil), pilihan room di cookie agar server merender room tersimpan tanpa kedipan.
- Daya di peta room ditulis kW satu desimal (contoh design.md KOM-34); halaman lain tetap W.
- Garansi di dashboard untuk semua status device, sama dengan filter HAL-08.

**Berikutnya**
- Buka PR 13, CI, tinjau preview (tanpa seed). Setelah preview oke: `pnpm test:evidence`, commit `docs/testing/` terakhir, lalu merge.
- Setelah merge: status devlog, README baris Build (R2 selesai), lalu PR 14 upload foto bukti WO.

---

## Sesi 27: PR 12 QR, rencana, kode, dan merge (Tahap Build)

**Dikerjakan**
- Rencana `plans/12-qr.md`. Keputusan tim 1 Jan 2027: P1-P4 semua A (label SVG berukuran fisik; satu route `/api/qr/[assetTag]` menghasilkan label KOM-41 utuh untuk pratinjau dan unduhan; `/a/[assetTag]` sebagai halaman dengan HAL-30 *"Asset tag [kode] tidak terdaftar."*; tanpa seed preview dan tanpa seed ulang produksi karena data demo tidak berubah). Connection string preview tidak diminta.
- Paket `qrcode` 1.5.4 (5 Agu 2024) dan `@types/qrcode` 1.5.6 (24 Okt 2025, devDependency karena `qrcode` tanpa tipe sendiri).
- Kode di branch `feat/12-qr`: `domain/qr-label.ts` (format asset tag, URL QR, tata letak label dalam mm, escape XML, kalimat HAL-30), `server/qr.ts`, route label dengan CSP dan `nosniff`, halaman `/a/[assetTag]` dan `not-found.tsx`, `findDeviceByAssetTag`, `userFromHeaders` (dipisah dari `getCurrentUser`), seksi Label QR di HAL-10 dan tombol "Unduh label" (Admin).
- `?next=` tidak diubah: `isSafeNextPath` (PR 2) sudah menolak semua variasi yang dicoba; PR 12 menambah tes unit alur QR dan E2E login dengan `next` ke situs lain.
- Tes baru: 32 unit, 4 integrasi, 5 skenario E2E (10 run). Dijalankan per berkas terhadap dev (ep-green-mountain): `qr-label` 23/23, `qr-route` 8/8, `roles`, `no-raw-colors`, `device-queries` 16/16, `qr.spec` 10/10 (lulus percobaan pertama). Tampilan label diperiksa dengan tangkapan layar SVG (nama pendek dan nama panjang dua baris).
- Dokumen: tech.md v0.15, design.md v0.18 (PRD tidak berubah), `environment-variable.md` (domain QR), `docs/penjelasan/pr-12-qr.md`, `DOKUMEN.md`, `specs/README.md`, README (versi spec).
- PR #25 dibuka, CI hijau (sekitar 11 menit), preview ter-deploy tanpa seed. Tim meninjau preview dan menyatakan oke (1 Jan 2027); langkah 4 (`/a/DCM-9999`) dan 6 (`?next=` ke situs lain) dijelaskan cara dan tujuannya lebih dulu.
- `pnpm test:evidence` pertama gagal di satu spec lama: `locations.spec.ts` desktop (PR 4), dua percobaan gagal di langkah berbeda (Tambah rack, lalu Tambah room) karena modal belum tertutup dalam 5 detik; tangkapan layar menunjukkan tombol Simpan masih menunggu Neon. Latensi, bukan kode; spec yang sama lulus di HP dan di CI. Hasil itu tidak di-commit. Dijalankan ulang tanpa perubahan kode: semua pemeriksaan lulus, 1.379 tes Vitest lulus (integrasi sekitar 35 menit), E2E 179 lulus, 11 dilewati, 4 lulus setelah diulang (spec lama `devices.spec` dua tes HP, `locations.spec` HP, `maintenance-plans.spec` HP; kelima skenario QR lulus pada percobaan pertama). Tabel "Tes per PR" cocok dengan hitungan diff: PR 12 = 32 unit, 4 integrasi, 5 skenario E2E.

**Keputusan**
- Domain di QR = `resolveBaseUrl()` (sama dengan Better Auth): produksi selalu `dcmproject.vercel.app`; label dari preview menunjuk preview.
- Label tampil untuk semua peran (PRD §5 lihat data), tombol Unduh label hanya Admin (design.md); route label tanpa sesi 401.
- Tes `?next=` baru ditulis dalam satu `it(` berjudul tetap agar label PR di bukti testing tidak keliru (DOKUMEN.md no. 9).

**Berikutnya**
- `docs/testing/` di-commit sebagai commit terakhir, CI hijau, dan tim me-merge PR #25 pada 1 Jan 2027 (`6f08b14`). Produksi tidak di-seed (P4). Branch `docs/status-pr-12`: status devlog, README baris Build, `DOKUMEN.md`.
- Uji pindai label dari produksi dengan HP (unduh label dari `dcmproject.vercel.app` agar QR menunjuk domain utama).
- PR 13 Dashboard (US-DASH-01 dengan peta room KOM-34; tech.md §15), lalu rilis R2.

---

## Sesi 26: PR 11 di-merge, seed produksi, bukti testing setelah merge (Tahap Build)

**Dikerjakan**
- CI PR 11 gagal sekali setelah push pertama (dua tes E2E HP): nama tombol Notifikasi di bar bawah terbaca "Notifikasi , 2 belum dibaca" dan tes lama mengharapkan teks "Notifikasi" saja (diperbaiki dengan `aria-label` dari `bellLabel`, tes memeriksa nama aksesibel); tes notifikasi HP menekan Notifikasi sebelum pencarian (jeda 300 ms) selesai mengganti alamat (tes menunggu `q=` di URL). CI ulang hijau. Dicatat di `docs/penjelasan/pr-11-cron-notifikasi.md` bagian 5.
- Preview di-seed 31 Des 2026 (host ep-delicate-tooth; isi sebelum seed sama dengan produksi sesi 24). Tim meninjau preview dan menyatakan oke.
- PR #23 ter-merge 1 Jan 2027 sebelum `pnpm test:evidence` (tidak sengaja), sehingga bukti testing dibuat di branch `docs/status-pr-11` (pola PR 7 dan PR 8).
- Seed ulang produksi 1 Jan 2027 (disetujui di rencana PR 11, P6). Host `.env.production.local` diperiksa: ep-steep-hall (bukan ep-green-mountain). Sebelum (baca saja, cocok dengan sesi 24): 4 akun, 1 site, 2 room, 4 rack, 6 manufacturer, 8 device function, 11 model, 221 port template, 35 device, 664 port, 61 cable, 20 plan (19 aktif), 16 WO; audit, notifikasi, dan `cron_runs` kosong; migrasi 2 dari 2 (PR 11 tanpa migrasi baru); cron produksi belum berjalan dengan kode baru. Sesudah: sama ditambah 6 notifikasi (Andi: WO-0010 terlambat, WO-0012 belum punya teknisi; Joko: pengingat WO-0011 dan WO-0016; Rina: pengingat WO-0010 dan WO-0015) dan satu `cron_runs` (ok, pemicu seed, 1 Jan 2027). Sesi login produksi ikut terhapus.
- `pnpm test:evidence` di `docs/status-pr-11` terhadap dev (ep-green-mountain): semua pemeriksaan lulus; 1.337 tes Vitest lulus (integrasi sekitar 35 menit karena latensi Neon); E2E 167 lulus, 11 dilewati, 2 lulus setelah diulang (spec lama `catalog.spec.ts` desktop dan `devices.spec.ts` HP; skenario PR 11 lulus pada percobaan pertama). Tabel "Tes per PR": PR 11 = 49 unit, 36 integrasi, 3 skenario E2E.
- Dokumen: status devlog, README baris Build, `DOKUMEN.md`, indeks `docs/penjelasan/README.md` (penjelasan PR 11 belum tercantum), catatan jumlah unit di penjelasan PR 11.

**Keputusan**
- Jumlah unit PR 11 di tabel bukti testing (49) lebih kecil dari hitungan diff (57). Selisih 8 adalah `it.each` waktu relatif di `tests/unit/format.test.ts` yang berlabel PR 4: `scripts/test-evidence.mjs` tidak menemukan judul `it.each` yang berisi nilai di riwayat git, lalu memakai PR pembuat berkas. Tim memilih (1 Jan 2027) membiarkan skrip dan mencatat selisihnya; perbaikan skrip masuk "Perlu dicek" `DOKUMEN.md` no. 9.

**Berikutnya**
- Pantau eksekusi cron produksi pertama (2 Jan 2027 sekitar 07.00 WIB) lewat keterangan "Eksekusi terakhir" di HAL-13.
- PR 12 QR (US-QR-01, US-QR-02; tech.md §15).

---

## Sesi 25: PR 11 Cron dan notifikasi, rencana dan kode (Tahap Build)

**Dikerjakan**
- Rencana `plans/11-cron-notifikasi.md`. Keputusan tim 31 Des 2026: P1-P5 = A, tetap Vercel Cron Jobs (Schedules masih beta), tombol "Jalankan jadwal otomatis" di HAL-13, notifikasi untuk setiap WO preventif tanpa teknisi, pengingat juga untuk tenggat yang sudah lewat, seed menjalankan cron sekali. P6 diubah tim: preview juga di-seed setelah push pertama (connection string branch `preview/feat/11-cron-notifikasi` di `.env.preview.local`), produksi di-seed ulang setelah merge. Batas 7 hari (BR-18) tetap, tidak diatur user.
- Pertanyaan tim yang dijawab sebelum memutuskan: arti P3, P5, P6 dalam bahasa sederhana; tombol "Jalankan jadwal otomatis" adalah satu tombol yang menjalankan program yang sama dengan cron pagi; alasan batas 7 hari tidak dibuat bisa diatur.
- Kode di branch `feat/11-cron-notifikasi`: `runDailyCron` (satu fungsi untuk route Vercel, tombol Admin, seed, dan tes; transaksi per plan dengan kunci device → plan; tiga langkah notifikasi `INSERT ... SELECT ... ON CONFLICT DO NOTHING`; `cron_runs`), action dan query notifikasi, lonceng KOM-30, angka di bar bawah HP, HAL-05, tombol dan keterangan di HAL-13, MOD-08 terbuka dari `?tugaskan=1`, seed 6 notifikasi.
- Tes baru: 57 unit, 36 integrasi, 3 skenario E2E (6 run). Dijalankan per berkas terhadap dev (ep-green-mountain): `cron-daily` 24/24, `notification-actions` 11/11, `seed` 15/15, `notifications.spec` 6/6; spec E2E terdampak (`work-orders`, `users`, `maintenance-plans`) lulus, satu tes `users.spec` gagal sekali saat dijalankan bersamaan dan lulus 12/12 saat diulang sendiri (kompilasi pertama server dev).
- Dokumen: PRD v0.17 (catatan US-WO-01 dan US-NOTIF-03, Lampiran A notifikasi demo, keputusan 54-55), design.md v0.17, tech.md v0.14, `environment-variable.md` §8 (menjalankan cron sendiri), `docs/penjelasan/pr-11-cron-notifikasi.md`, `DOKUMEN.md`.

**Keputusan**
- Waktu relatif ditulis sendiri ("3 jam lalu"), bukan `Intl.RelativeTimeFormat` yang menulis "3 jam yang lalu" (design.md §6.5).
- Eksekusi terakhir yang gagal ditampilkan dengan Notice peringatan (KOM Notice tidak punya varian merah).
- Teknisi bawaan yang tidak lagi memenuhi BR-12 tidak dipasang; WO dibuat tanpa teknisi dan Admin diberi tahu. Audit WO buatan cron berpelaku Sistem walau dipicu tombol; penekan tombol dicatat di `cron_runs`.
- Pembersihan user uji E2E menghapus notifikasinya lebih dulu, karena cron memberi notifikasi ke semua Admin aktif termasuk Admin uji.

**Berikutnya**
- Push, buka PR 11, seed preview setelah connection string diberikan, tinjauan preview oleh tim. Setelah preview disetujui: `pnpm test:evidence`, commit `docs/testing/` sebagai commit terakhir, baru merge. Setelah merge: seed ulang produksi, status devlog, README.

---

## Sesi 24: PR 10 di-merge, seed produksi, aturan persetujuan seed (Tahap Build)

**Dikerjakan**
- Tim menyetujui preview PR 10 pada 31 Des 2026 tanpa seed preview. `pnpm test:evidence` dijalankan: 1.232 tes Vitest lulus; E2E 160 lulus, 11 dilewati, 3 lulus setelah diulang (spec lama `locations.spec.ts` desktop dan HP, `devices.spec.ts` pindah posisi di HP; skenario WO baru lulus pada percobaan pertama). Tabel "Tes per PR" cocok (PR 10: 91 unit, 66 integrasi, 6 skenario E2E). `docs/testing/` di-commit sebagai commit terakhir, CI hijau, dan tim me-merge PR #21.
- Seed ulang produksi 31 Des 2026 (disetujui Haldrian). Host `.env.production.local` diperiksa: ep-steep-hall (bukan ep-green-mountain); `.env.local` yang ikut dimuat `db/seed/index.ts` tidak menimpa `DATABASE_URL` produksi. Sebelum (baca saja, cocok dengan sesi 23): 4 akun, 1 site, 2 room, 4 rack, 6 manufacturer, 8 device function, 221 port template, 35 device, 664 port, 61 cable, 19 plan (18 aktif), WO, audit, dan notifikasi kosong, migrasi 2 dari 2 (PR 10 tanpa migrasi baru). Sesudah: 35 device, 664 port, 61 cable, 20 plan (19 aktif), 16 work order; audit dan notifikasi kosong.
- Branch `docs/status-pr-10`: status di devlog, README, `DOKUMEN.md`, dan `environment-variable.md` §3 (pengaman pertama mengikuti aturan baru).

**Keputusan**
- Persetujuan seed preview dan produksi diminta di rencana PR (awal), bukan di akhir; setelah rencana disetujui, seed dijalankan tanpa bertanya lagi (`CLAUDE.md` langkah 2). Pengecekan host dan pencocokan isi database sebelum seed tetap dilakukan. Perintah lain dengan `.env.production.local` tetap ditanyakan dulu.
- Penjelasan untuk tim (pertanyaan saat tinjauan): "Mulai pekerjaan" boleh ditekan kapan saja setelah WO dibuat (tenggat hanya batas paling lambat); WO tanpa teknisi tidak dapat dimulai, termasuk oleh Admin, karena riwayat WO harus mencatat penanggung jawabnya (US-WO-04 AC2, BR-12). WO tanpa teknisi dicari Admin lewat filter "Belum ada teknisi"; notifikasi otomatisnya datang dari cron di PR 11.

**Berikutnya**
- PR 11 cron dan notifikasi (US-WO-01, US-NOTIF-01 s.d. 03; tech.md §15). Rencana PR 11 menyebut seed preview/produksi yang dibutuhkan agar disetujui sekaligus.

---

## Sesi 23: PR 10 Work order, rencana dan kode (Tahap Build)

**Produksi di-seed ulang dengan data demo PR 9 (30 Des 2026, disetujui tim)**
- Pemeriksaan baca saja sebelum seed: host `ep-steep-hall` (bukan host branch `dev`); isi sama dengan catatan devlog: 4 akun, 1 site, 2 room, 4 rack, 6 manufacturer, 8 device function, 11 model, 221 port template, 34 device, 657 port, 46 cable; maintenance plan, WO, dan audit kosong; migrasi 2 dari 2.
- Hasil seed: 35 device (`ups-02` = DCM-0035), 664 port, 61 cable, 19 maintenance plan (18 aktif, 77 item checklist); WO dan audit kosong.

**Dikerjakan**
- Rencana `plans/10-work-order.md`; tim memilih A untuk P1 sampai P6 (30 Des 2026).
- Pertanyaan tim yang dijawab di rencana: notifikasi hanya di dalam aplikasi (lonceng dan HAL-05 di PR 11; email masih Could); progres checklist terlihat di HAL-15 untuk semua peran dan tercatat di audit; WO tidak dapat diubah setelah dibuat kecuali teknisinya (tidak ada story dan halaman ubah WO, WO preventif adalah salinan plan, tenggat yang bisa dimundurkan menyembunyikan Terlambat; salah isi: batalkan lalu buat baru).
- Kode di branch `feat/10-work-order`: aturan dan pesan WO di `domain/`, panel dampak dengan jalur cadangan Maintenance (P1), action dan query WO, notifikasi penugasan (P3), halaman HAL-13, HAL-14, HAL-15, HAL-03, tab Maintenance HAL-10, tautan WO di HAL-18, seed 16 WO dan plan `ups-02` (P2), tes unit, integrasi, dan E2E.

**Keputusan**
- Seed WO: nomor diberikan menurut waktu dibuat; tenggat riwayat plan dirantai maju dengan BR-09, sehingga di akhir bulan tenggat plan bisa bergeser paling banyak 3 hari (srv-db-01 ke arah lebih awal agar WO-0010 tetap Terlambat).
- KOM-37: centang dikirim berurutan dan tombol Selesaikan menunggu semua centang tersimpan.

- Tes baru: 91 unit, 66 integrasi, 6 skenario E2E (12 run, lulus dua kali berturut-turut). Tes lama yang menghitung data demo diperbarui (device-queries, plan-queries, search-queries, user-queries, search.spec). Suite integrasi penuh lokal: 292 tes.
- Dokumen: PRD v0.16 (keputusan 51-53), design.md v0.16, tech.md v0.13, `docs/penjelasan/pr-10-work-order.md`.
- Ikon lencana Terlambat memakai `triangle-alert` sesuai design.md §4 (satu makna satu ikon); usulan `clock-alert` di rencana dikoreksi.

**Berikutnya**
- Tim menyetujui preview PR 10 pada 31 Des 2026 (tanpa seed preview).
- Keputusan tim 31 Des 2026: persetujuan seed preview dan produksi diminta di rencana PR (awal), bukan di akhir; setelah disetujui, seed dijalankan tanpa bertanya lagi (CLAUDE.md langkah 2). Untuk PR 10 Haldrian langsung menyetujui seed produksi setelah merge.
- Setelah `pnpm test:evidence` dan commit `docs/testing/` terakhir, tim merge; lalu seed produksi (cek host bukan ep-green-mountain, cocokkan isi dengan catatan di atas).

---

## Sesi 22: PR 9 di-merge, pelajaran kelistrikan data center (Tahap Build)

**Dikerjakan**
- Tim menyetujui preview pada 30 Des 2026. `pnpm test:evidence` dijalankan (lihat sesi 21), `docs/testing/` di-commit sebagai commit terakhir, dan tim me-merge PR #19.
- Branch `docs/status-pr-09`: status di devlog, README, `DOKUMEN.md`, dan catatan data demo di `CLAUDE.md` agar sesi berikutnya tahu isi data demo dan alasannya.

**Pelajaran: konsep dasar kelistrikan data center**

Saat meninjau preview, tim bingung membaca panel dampak ups-01. Hitungan aplikasi benar, tetapi data demonya tidak seperti ruang server sungguhan. Tim lalu mempelajari konsep dasarnya lewat diagram (dibuat di halaman artifact Claude milik Haldrian):

```
PLN / genset → panel listrik gedung → UPS-A → PDU-A (di rack) → PSU1 setiap device
                                    → UPS-B → PDU-B (di rack) → PSU2 setiap device
```

- **UPS** menyimpan daya di baterai agar device tetap hidup beberapa menit saat listrik PLN padam, sampai genset menyala. **PDU** adalah stop kontak besar di dalam rack yang membagi daya dari UPS ke device. **PSU** adalah power supply di dalam device; server dan switch biasanya punya dua.
- **Redundansi jalur A/B**: dua PSU dicolok ke dua jalur yang berbeda sampai ke UPS-nya. Gunanya untuk maintenance: UPS-A bisa dimatikan untuk ganti baterai dan semua device tetap hidup lewat jalur B. Device yang hanya tersambung ke satu jalur adalah risiko yang dicari impact analysis.
- **Yang salah di data lama** (PR 7): `ups-01` menyuplai PDU-A dan PDU-B sekaligus di RK-A01 dan RK-A02 (dua jalur bersumber satu UPS, jadi bukan redundansi sungguhan), PDU-B RK-A03 dan RK-A04 tidak punya sumber, dan hanya server yang punya cable daya (switch, firewall, storage seolah tanpa listrik).
- **Data sekarang** (PRD Lampiran A, keputusan 50): `ups-01` → 4 PDU-A, `ups-02` → 4 PDU-B; server, switch ToR, core switch, firewall, dan storage dicolok ke kedua PDU di rack-nya; PSU2 `srv-backup-01` sengaja kosong. Total 35 device (`ups-02` = DCM-0035), 664 port, 61 cable (C-0001..0012 data, C-0013..0035 daya server, C-0036..0039 fiber core → ToR, C-0040..0043 ups-01 → PDU-A, C-0044..0047 ups-02 → PDU-B, C-0048..0061 daya device lain), dan 19 maintenance plan.
- **Cara membaca panel**: ups-01 menampilkan *"23 device terhubung ke ups-01: 4 langsung, 19 lewat device lain"* dan *"Bila ups-01 dimatikan: 5 ikut mati dan 18 tetap menyala lewat jalur cadangan."* Yang ikut mati adalah 4 PDU-A dan `srv-backup-01`.

**Keputusan**
- Catatan data demo masuk `CLAUDE.md` (bagian "Data demo"), bukan hanya devlog, karena dibaca otomatis setiap sesi: data demo harus realistis, device baru ditaruh di akhir seed, dan perubahan data demo selalu bersama tesnya.
- Diagram topologi otomatis di aplikasi tetap fitur Could ("visual graf topologi"), ditunda sampai semua Must selesai.

**Berikutnya**
- Seed ulang produksi agar berisi data demo PR 9 (menunggu persetujuan tim; cek host `.env.production.local` bukan branch `dev` dan cocokkan isi produksi dengan status di atas, perintah baca saja).
- Tim menghapus branch Neon `preview/feat/09-maintenance-plan`; berkas `.env.preview.local` di laptop Haldrian boleh dihapus.
- PR 10 (work order). Pertanyaan terbuka untuk rencananya: BR-21 belum memperhitungkan jalur cadangan yang device-nya sedang Maintenance (status Maintenance baru muncul saat WO dikerjakan).

---

## Sesi 21: PR 9 Maintenance plan (Tahap Build, PR dibuka, tinjauan preview)

**Dikerjakan**
- PR #18 sudah di-merge dan `main` ditarik; branch `feat/09-maintenance-plan` dibuat dari `main`.
- Rencana `plans/09-maintenance-plan.md` disetujui di plan mode (lima pertanyaan dengan pilihan ganda, dijelaskan ulang dengan contoh atas permintaan tim; semuanya memilih rekomendasi).
- Domain: skema `domain/schemas/plans.ts`, `plan-rules.ts` (BR-12, BR-14, BR-16, P2-P4), `plan-messages.ts`, `resumeDue` di `dates.ts`, `formatInterval` di `lib/format.ts`, checklist dan status plan di `audit-diff.ts`.
- Server: `server/actions/plans.ts` (buat, ubah, nonaktifkan, aktifkan, hapus; action baca panel dampak), `server/queries/plans.ts`.
- UI: HAL-16, HAL-17 (panel dampak, teknisi tersaring, KOM-38), HAL-18 (menu aksi, MOD-06, tabel WO), tab dan blok Maintenance di HAL-10.
- Seed 19 maintenance plan (`db/seed/plans.ts`).
- Tes: 49 unit, 40 integrasi, 6 skenario E2E (12 run). Tanpa migrasi, tanpa paket baru.
- Dokumen: PRD v0.14, design.md v0.14, tech.md v0.11, wireframe 03 dan 05, `docs/penjelasan/pr-09-maintenance-plan.md`, `DOKUMEN.md`. PR dibuka tanpa `docs/testing/`.

**Keputusan**
- P1: seed 19 plan sekarang; `srv-lms-02` tanpa plan untuk demo, `crac-01` tanpa teknisi bawaan (PRD Lampiran A, keputusan 48).
- P2: device plan tidak dapat diganti; tenggat terkunci selama ada WO terbuka (BR-09 akan menimpanya).
- P3: tenggat baru atau yang diubah tidak boleh sebelum hari ini WIB; tenggat lama yang tidak diubah tetap boleh disimpan.
- P4: aktifkan kembali memajukan tenggat yang sudah lewat per interval (dari tanggal asal) sampai tidak sebelum hari ini; plan device Stok/Pensiun tidak dapat diaktifkan (keputusan 49).
- P5: status plan sebagai teks dengan ikon, teks dialog, pesan, keterangan pilihan tersembunyi (design.md v0.14).

**Temuan saat build**
- Kolom tenggat yang dinonaktifkan tidak terkirim oleh react-hook-form, sehingga tenggat terkunci ditampilkan sebagai teks.
- Tes integrasi `device-queries` diperbarui: ups-01 kini punya 1 maintenance plan aktif.
- Contoh di rencana P4 salah hitung (1 Mar + kelipatan 3 bulan tidak jatuh di 1 Jan); dikoreksi menjadi 1 Mar tahun berikutnya di rencana, design.md, dan tes kalimat.
- Saat `devices.spec.ts`, `cables.spec.ts`, dan `audit-log.spec.ts` dijalankan bersama di lokal, dua tes lama (device 0U di desktop, sambung cable di HP) sekali melewati batas 5 detik; diulang 8 dari 8 lulus. Bukan akibat PR 9, dipantau di CI.

**Tinjauan preview (22 Des 2026)**
- Tim bingung membaca panel dampak ups-01. Hitungannya benar, tetapi data demo kelistrikan tidak realistis: ups-01 menyuplai PDU-A dan PDU-B sekaligus di RK-A01/RK-A02, PDU-B RK-A03/RK-A04 tanpa sumber, hanya server yang punya cable daya. Dijelaskan dengan diagram (halaman artifact Claude) mulai dari konsep PLN → panel → UPS → PDU → PSU jalur A dan B.
- Keputusan 50 (PRD v0.15): `ups-02` baru (DCM-0035, paling akhir agar asset tag lain tetap); ups-01 → 4 PDU-A, ups-02 → 4 PDU-B; switch ToR, core switch, firewall, storage ikut dicolok ke kedua PDU; PSU2 `srv-backup-01` sengaja kosong. 35 device, 664 port, 61 cable.
- Panel dampak (design.md v0.15 KOM-36): judul *"23 device terhubung ke ups-01: 4 langsung, 19 lewat device lain"*, keterangan kelompok *"Bila ups-01 dimatikan: 5 ikut mati dan 18 tetap menyala lewat jalur cadangan."* Kata "terhubung" dipertahankan karena untuk server panel juga berisi device di hulu yang tidak terdampak.
- Menu titik tiga di HAL-08 dan HAL-16 agar seragam; isi sama dengan header detail. Angka MOD-06 dibaca saat item dipilih (`getDeviceActionData`, `getPlanActionData`, Admin). `ClickableRow` mengabaikan klik dari dialog (portal).
- Diagram topologi otomatis di aplikasi ditanyakan tim: tetap fitur Could ("visual graf topologi"), ditunda sampai Must selesai.
- Ditemukan saat E2E: hydration mismatch di editor checklist (id input dari `field.id` acak); diganti `useId`.
- Tes PR 9 setelah tinjauan: 51 unit, 49 integrasi, 9 skenario E2E (18 run), cocok dengan tabel "Tes per PR". Empat kasus kalimat ringkasan panel (`it.each` dengan judul berformat `%o`) tercatat di PR 7 karena judul hasil format tidak tertulis di git, dan 16 kasus pemeriksaan token untuk berkas baru tercatat di PR 1. Tes lama yang bergantung pada label cable dan jumlah device disesuaikan (cable-actions memakai port yang masih kosong).

**Berikutnya**
- Database preview (branch Neon `preview/feat/09-maintenance-plan`, host `ep-flat-sound`) di-seed atas persetujuan tim pada 30 Des 2026 agar data PR 9 terlihat (35 device, 61 cable, 19 plan); produksi tidak tersentuh. Tim menyatakan preview oke pada 30 Des 2026. Catatan: buka preview lewat tautan di PR GitHub, bukan tautan dari Neon console, karena tautan Neon bisa menunjuk deployment lama.
- Setelah preview oke: `pnpm test:evidence` (sekitar 20 menit), commit `docs/testing/` sebagai commit terakhir, baru merge.
- `pnpm test:evidence` pertama (30 Des) gagal di satu tes lama daftar device: filter "Tanpa rack" melewati batas 5 detik karena URL baru berubah setelah server selesai merender, dan setiap query dari laptop ke Neon sekitar 240 ms. Klik menu diulang bila jatuh sebelum hidrasi dan batas tunggu URL filter dan pencarian dinaikkan ke 10 detik. Run kedua lulus semua: 771 unit, 288 integrasi, 151 E2E (11 dilewati); baris PR 9 di "Tes per PR" = 51 unit, 49 integrasi, 9 skenario E2E.
- Pertanyaan terbuka untuk rencana PR 10 (ditemukan tim saat tinjauan): BR-21 hanya melihat cable, sehingga panel dampak ups-01 tetap menulis "Tetap menyala lewat jalur cadangan" walaupun `ups-02` sedang Maintenance. Status Maintenance baru bisa terjadi setelah WO dikerjakan (PR 10), jadi diputuskan dan diuji di sana (pilihan: jalur cadangan yang sedang Maintenance dihitung ikut mati, atau diberi peringatan).
- Setelah merge: produksi perlu di-seed ulang agar berisi 35 device, 61 cable, dan 19 maintenance plan (menunggu persetujuan tim; cek host `.env.production.local` bukan branch `dev`).

---

## Sesi 20: PR 8 User, pencarian, dan audit log (Tahap Build, PR dibuka)

**Dikerjakan**
- Rencana `plans/08-user-pencarian-audit.md` disetujui di plan mode (lima pertanyaan dengan pilihan ganda; semuanya memilih rekomendasi).
- Domain: skema `domain/schemas/users.ts`, `user-rules.ts` (aksi terlarang pada akun sendiri), `user-messages.ts`, `search.ts`, `audit-diff.ts` (terjemahan snapshot untuk KOM-45), `wibDayRange` di `dates.ts`, `formatDateTime` di `lib/format.ts`.
- Server: `server/actions/users.ts` (tambah, ubah, nonaktifkan, aktifkan, atur ulang password; langsung ke tabel Better Auth dalam satu transaksi bersama audit), `server/actions/search.ts` (action baca KOM-31), query `users.ts`, `search.ts`, `audit.ts`.
- UI: HAL-25, HAL-26, MOD-06 user, MOD-12, KOM-31 di header (Ctrl K), HAL-04, HAL-27 dengan filter tanggal Dari/Sampai, MOD-09 di panel samping KOM-24 (`ui/sheet.tsx`), tab dan blok Riwayat di HAL-10.
- Tes awal: 47 unit, 40 integrasi, 9 skenario E2E (17 run; Ctrl K hanya desktop). Tanpa migrasi, tanpa paket baru.
- Dokumen: PRD v0.13, design.md v0.13, tech.md v0.10, wireframe 02, `docs/penjelasan/pr-08-user-pencarian-audit.md`, `DOKUMEN.md`. PR dibuka tanpa `docs/testing/`.

**Keputusan**
- P1: kelola user ditulis langsung ke tabel Better Auth (user, account, session) dalam transaksi bersama audit; hash dari `better-auth/crypto`.
- P2: Admin tidak dapat menonaktifkan, mengubah peran, atau mengatur ulang password akunnya sendiri (PRD US-AUTH-02 AC6).
- P3: dropdown KOM-31 8 hasil (jeda 200 ms), HAL-04 50 hasil dengan `?q=`; setiap kata harus cocok; yang diawali kata kunci tampil dulu.
- P4: snapshot audit diterjemahkan saat ditampilkan (label, format, nama objek terkait, "(sudah dihapus)").
- P5: lencana Aktif hijau / Nonaktif abu, toast, teks aktifkan, teks kosong, filter tanggal inklusif WIB.
- Tab Riwayat HAL-10 hanya untuk Admin: design.md menyebut semua peran, matriks PRD §5 hanya Admin; PRD diutamakan, design.md dan wireframe diberi catatan.

**Temuan saat build**
- Jumlah WO terbuka per user selalu 0: di query satu tabel Drizzle menulis kolom tanpa nama tabel, sehingga `"id"` di subquery terbaca sebagai id WO. Nama tabel kini ditulis lengkap (ditemukan tes integrasi).
- Dialog atur ulang password dirender di luar `<form>` user agar Enter di dialog tidak ikut mengirim form user.

**Tinjauan preview (16 Des 2026)**
- Tim menemukan lima hal; semuanya diputuskan sesuai rekomendasi: (1) sesama Admin boleh saling mengelola, dicatat di PRD US-AUTH-02 (catatan); (2) atur ulang password dengan password yang sama ditolak; (3) tombol Simpan mode ubah nonaktif sampai ada perubahan di semua form, dan `writeAudit` melewati Ubah tanpa perubahan; (4) ubah akun sendiri memuat ulang layout agar nama di header berganti, ganti email tidak mengeluarkan user (toast keterangan); (5) audit pindah ke stok memang satu catatan per cable, urutannya kini tetap (device di atas) lewat `clock_timestamp()`.
- CI sempat gagal di E2E riwayat (tab dicek saat halaman dimuat ulang) dan karena nama user uji bentrok antar worker; keduanya diperbaiki di tes.
- Tes PR 8 menjadi 47 unit, 45 integrasi, 10 skenario E2E (19 run).

**Setelah merge PR #17 (16 Des 2026)**
- PR #17 di-merge sebelum `pnpm test:evidence` dijalankan (sama seperti PR 7). Bukti testing dibuat di PR dokumen setelah merge (branch `docs/status-pr-08`); tes PR 8 tetap tertandai **PR 8** karena skrip membaca judul squash merge "PR 8: ..." di `main`.
- `pnpm test:evidence` pertama gagal di dua tes lama: kolom cari daftar device diisi sebelum halaman selesai hidrasi (halaman kini sedikit lebih berat karena pencarian global di header), dan halaman ubah model melewati batas tunggu 5 detik. Tes dibuat mengulang pengisian kolom cari sampai URL berubah (juga helper cari katalog) dan batas tunggu navigasi dinaikkan. Run kedua lulus semua: 701 unit, 244 integrasi, 135 E2E (11 dilewati); baris PR 8 di "Tes per PR" = 47 unit, 45 integrasi, 10 skenario E2E.
- Produksi tidak di-seed ulang: PR 8 tanpa migrasi dan tanpa data demo baru. Audit log produksi mulai terisi dari perubahan yang dibuat lewat aplikasi (seed tidak menulis audit).

**Berikutnya**
- Hapus branch Neon `preview/feat/08-user-pencarian-audit` (Neon console) agar kuota tidak penuh.
- PR 9: maintenance plan (US-MP-01, HAL-16 s.d. HAL-18) di sesi baru.

---

## Sesi 19: PR 7 Cable dan impact analysis (Tahap Build, PR dibuka)

**Dikerjakan**
- Rencana `plans/07-cable.md` disetujui di plan mode (empat pertanyaan dengan pilihan ganda; semuanya memilih rekomendasi).
- Domain: `chain-impact.ts` (sisi dari jenis port, BR-21 sampai tidak berubah, isi panel KOM-36), `cable-rules.ts` (`checkCableEnds` US-CAB-01 AC2-AC8, `orientCable` T8, saran label), `cable-messages.ts`, skema `domain/schemas/cables.ts`.
- Server: `server/queries/cables.ts` (daftar, pilihan form, sambungan per port, `getImpactPanel`), `server/actions/cables.ts` (tambah, ubah, lepas; kunci device → port → cable; audit kedua ujung).
- UI: HAL-11 daftar cable, HAL-12 form dengan KOM-40, MOD-06 Lepas cable, tab Port & cable HAL-10 dengan Sambungkan dan panel dampak KOM-36; token warna `cable-*` (tokens.json v5).
- Seed 46 cable (`db/seed/cables.ts`); `dev` sudah di-seed ulang.
- Tes: 83 unit (ditambah 1 kasus baru di `it.each` lama `labels.test.ts`, tercatat di PR asal judulnya), 37 integrasi, 5 skenario E2E (desktop + HP); cocok dengan tabel "Tes per PR".
- Dokumen: PRD v0.12, design.md v0.12, tech.md v0.9, wireframe 02 dan 03, `docs/penjelasan/pr-07-cable.md`, `DOKUMEN.md`. PR #15 dibuka tanpa `docs/testing/`.

**Keputusan**
- P1: 46 cable = 40 dari rincian PRD + 6 cable `ups-01` ke empat PDU-A serta PDU-B RK-A01 dan RK-A02 (PRD Lampiran A, keputusan 46).
- P2: label disarankan `C-xxxx` berikutnya, boleh diubah (tanpa counter).
- P3: warna dari daftar tetap 8 warna dengan token baru (design.md §4.8).
- P4: US-CAB-01 AC7 (hanya device Aktif/Maintenance) dan AC8 (tipe cocok dengan jenis port) ditambahkan (keputusan 47).
- Tanpa pertanyaan: cable daya disimpan outlet di port A; label hasil hanya untuk device di hilir dan keterangan "Bila ... dimatikan:" hanya bila ada device di hilir; jumlah di judul panel = device unik termasuk tidak langsung; `via` stabil menurut label cable.

**Temuan saat build**
- `via` di panel berganti-ganti bila server punya dua PDU yang sama-sama mati (urutan baris dari database); cable kini diurutkan menurut label sebelum ditelusuri.
- Deadlock saat E2E lokal: tes integrasi yang berjalan bersamaan me-`TRUNCATE` semua tabel. Tes integrasi dan E2E lokal dijalankan bergantian.
- Pembersihan data uji E2E kini menghapus cable sebelum device (FK restrict cable → port).
- Tes Viewer yang memeriksa "46 cable" gagal di HP karena worker lain sedang menambah cable uji; diganti memeriksa baris C-0001.

**Setelah merge PR #15 (16 Des 2026)**
- PR #15 di-merge sebelum `pnpm test:evidence` dijalankan, sehingga `docs/testing/` belum memuat PR 7. Bukti testing dibuat di PR dokumen setelah merge (branch `docs/status-pr-07`): tes PR 7 tetap tertandai **PR 7** karena skrip membaca judul squash merge "PR 7: ..." di `main`.
- Seed produksi dijalankan atas persetujuan tim. Sebelumnya dicek (perintah baca saja, urutan pemuatan env sama dengan seed): host `ep-steep-hall` (bukan branch `dev`), isi cocok dengan produksi setelah PR 6 (4 akun, 1 site, 2 room, 4 rack, 6 manufacturer, 8 device function, 11 model, 221 port template, 34 device, 657 port; cable, plan, WO, dan audit kosong; counter 1), migrasi 2 dari 2 (PR 7 tanpa migrasi). Hasil: data yang sama ditambah 46 cable. `/cables` tanpa login dialihkan ke login.

**Berikutnya**
- Hapus branch Neon `preview/feat/07-cable` (Neon console) agar kuota tidak penuh.
- PR 8: user, pencarian, audit log (US-AUTH-02, US-SRCH-01, US-AUD-01).

---

## Sesi 18: PR 6 Device (Tahap Build)

**Dikerjakan**
- Rencana `plans/06-device.md` disetujui di plan mode (empat pertanyaan dibahas dengan pilihan ganda; semuanya memilih rekomendasi).
- Domain: `rack-placement.ts` (`checkPlacement`, area rawan R1), `dates.ts` (WIB, garansi, `addInterval`), `device-rules.ts` (penempatan per status BR-05, penolakan WO Dikerjakan, dampak, daya), `device-messages.ts`, skema `domain/schemas/devices.ts`. Paket `date-fns` dan `@date-fns/tz` (tech.md §2).
- Server: `server/devices.ts` (`insertDeviceWithPorts`, `leaveService`, kunci rack `FOR UPDATE` berurutan id, model `FOR SHARE`), empat action device dengan audit, `server/queries/devices.ts`, `nextAssetTags`.
- UI: HAL-08 daftar, HAL-09 form dengan pratinjau posisi dan daya (KOM-33), HAL-10 detail (tab Ringkasan dan Port & cable; KOM-43 di HP), MOD-06 pindah status dan hapus; komponen Tab (KOM-20) dan isian tanggal (KOM-07).
- Seed 34 device dan 657 port sekaligus; RK-A01 = 4.300 / 5.000 W (86%), 5,5U; `dev` sudah di-seed ulang.
- Tes: 73 unit (total 524), 48 integrasi (total 162), 8 skenario E2E baru (desktop + HP); `rack-detail.spec.ts` kini memakai RK-A01 hasil seed.
- Dokumen: PRD v0.11, design.md v0.10, tech.md v0.8, wireframe 02 disamakan dengan seed, `docs/penjelasan/pr-06-device.md`, `CLAUDE.md`.

**Keputusan**
- P1: detail device hanya menampilkan bagian yang datanya sudah ada; tab Maintenance, Riwayat, QR, dan tombol WO menyusul di PR pembawanya.
- P2: dampak pindah ke Stok/Pensiun lengkap sekarang (penempatan, cable, plan, WO Terjadwal, BR-09), diuji integrasi dengan data sisipan.
- P3: hapus device ikut menghapus maintenance plan-nya dan menyebut jumlahnya (PRD US-DEV-05 AC1 v0.11).
- P4: seed mengikuti PRD Lampiran A; wireframe 02 diperbarui mengikuti seed ("Perlu dicek" dihapus).
- Tanpa pertanyaan (tech.md v0.8): transisi Stok/Aktif/Pensiun bebas; model 0U di rack tanpa sisi dan posisi; pratinjau posisi di browser memakai fungsi yang sama dengan server.

**Temuan saat build**
- Tes yang memanggil `resetDemoData` di tengah berkas menghapus sesi login tes lain (27 tes gagal "Sesi berakhir"); dicatat di `CLAUDE.md`.
- Seed device satu per satu melewati batas waktu tes (lebih dari 30 detik karena latensi Neon); kini satu insert sekaligus (sekitar 9 detik).
- Tes counter mengosongkan tabel counter tanpa mengembalikannya, sehingga asset tag seed bentrok; isinya kini disimpan dan dikembalikan.
- Rack uji E2E di Gedung A merusak hitungan 4 rack di tes lokasi; tes device memakai site, room, dan rack uji sendiri.
- `pnpm test:evidence` pertama: satu tes E2E simpan device flaky (toast tidak muncul dalam 5 detik saat banyak worker berjalan); tes kini menunggu toast sampai 20 detik setelah Simpan.
- Tangkapan layar sebelum commit: penanda garansi di daftar terpotong, dan nama device di kolom pertama tabel HP terpotong di setiap tanda hubung; keduanya diperbaiki.

**Setelah tinjauan preview (sebelum merge)**
- Tim menilai pratinjau posisi di form terlalu kecil dan hanya satu sisi, dan mempertanyakan arti sisi untuk model full-depth. Keputusan P5-P8 (semuanya rekomendasi, `plans/06-device.md`): sisi tetap dipilih untuk full-depth dengan label "Sisi panel depan"; form memakai elevation dua sisi ukuran penuh di kolom kanan yang bisa diklik (HP: "Lihat isi rack"); detail device memakai elevation dua sisi ringkas; dikerjakan di PR 6.
- design.md v0.11 (KOM-33, HAL-09, HAL-10); `rack-mini.tsx` dihapus; tes dan bukti testing dijalankan ulang.

**Setelah merge PR #12**
- Seed produksi dijalankan atas persetujuan tim. Sebelumnya dicek: host `ep-steep-hall` (bukan branch `dev`), isi cocok dengan produksi setelah PR 5 (4 akun, 1 site, 2 room, 4 rack, 6 manufacturer, 8 device function, 11 model, 221 port template; device, cable, plan, WO, audit, dan counter kosong). PR 6 tidak punya migrasi. Hasil: data yang sama ditambah 34 device dan 657 port; counter asset tag 34 (device berikutnya DCM-0035); RK-A01 berisi 8 device. `/devices` tanpa login dialihkan ke login.
- Pembaruan dokumen setelah merge memakai PR dokumen terpisah seperti PR 5 (#11): tanpa `pnpm test:evidence` karena tidak ada kode atau tes yang berubah (bukti testing tetap dari commit terakhir PR 6); lokal cukup `pnpm format:check` dan tes indeks dokumen, CI tetap berjalan otomatis.

**Keputusan setelah PR 6: alur tes lokal lebih cepat**
- Masalah: `pnpm test:evidence` di laptop sekitar 20 menit. Vitest sekitar 14,5 menit (unit hanya sekitar 1,5 detik; sisanya 162 tes integrasi berurutan ke Neon us-east-2), E2E dengan video sekitar 3 menit, typecheck/lint/format/build sekitar 30 detik. CI hanya sekitar 6 menit karena server GitHub dekat dengan Neon. Di PR 6 evidence dijalankan tiga kali (salah hitung integrasi 47 seharusnya 48 plus satu tes flaky, lalu perubahan elevation dari tinjauan preview).
- Dua run disengaja: lokal membuat bukti testing untuk laporan Bab IV (`docs/testing/`), CI menjaga sebelum merge di lingkungan bersih.
- Keputusan tim (usulan pertama, dibahas di diskusi sampingan): selama mengerjakan PR hanya typecheck, lint, dan berkas tes yang terdampak; suite penuh tetap berjalan di CI setiap push. Jumlah tes per jenis dihitung dari diff branch. PR dokumen saja tidak menjalankan evidence.
- Waktu evidence (pilihan B dari dua pilihan): PR dibuka tanpa `docs/testing/`; `pnpm test:evidence` dijalankan sekali **setelah tim menyatakan preview oke**, lalu `docs/testing/` di-commit dan tim merge setelah CI hijau. Alasannya, di PR 5 dan PR 6 tinjauan preview meminta perubahan sehingga evidence 20 menit harus diulang. Pilihan A (evidence sebelum PR dibuka) ditolak karena biaya pengulangan itu. Konsekuensinya ada satu langkah tunggu sebelum merge (evidence sekitar 20 menit, lalu CI sekitar 6 menit).
- Dicatat di `CLAUDE.md` (langkah 5, langkah 7, tabel dokumen yang dirawat, Perintah). `scripts/test-evidence.mjs` dan CI tidak diubah.
- Bila masih lambat, dibahas dulu dengan pilihan ganda: project Neon terpisah khusus dev lokal di Singapura (region berlaku per project, jadi CI dan produksi tetap di us-east-2), opsi evidence melewati Vitest atau mengambil hasil CI, mengurangi reset database per berkas tes integrasi (`withRollback`), atau bukti testing dibuat di CI lalu di-commit otomatis.

**Berikutnya**
- Branch Neon `preview/feat/06-device` sudah dihapus tim; tersisa `main` dan `dev`.
- PR 7: cable dan port (US-CBL), memakai port device dari PR 6.

---

## Sesi 17: PR 5 Katalog (Tahap Build)

**Dikerjakan**
- Rencana `plans/05-katalog.md` disetujui di plan mode (lima pertanyaan dibahas dengan pilihan ganda).
- Domain: `port-pattern.ts` (pola rentang `port[1-48]`, batas 256, nol di depan), `catalog-rules.ts` (kunci spesifikasi, nama port ganda, duplikat model), `catalog-messages.ts`, skema Zod `domain/schemas/catalog.ts`.
- Server: `server/actions/mutation.ts` (`adminMutation`, dipakai lokasi dan katalog), sembilan action katalog dengan audit (port template ganti-semua, kunci baris model), `server/queries/catalog.ts` (cari, filter, 25 baris per halaman di database), kunci `fieldErrors` bertingkat.
- UI: tabel data (KOM-19), bar cari dan filter (KOM-18), kotak centang (KOM-08), pilihan tersegmen (KOM-09), pemberitahuan, `useUnsavedGuard`; HAL-20 s.d. HAL-24, MOD-04, MOD-05, editor port template (KOM-39).
- Seed katalog: 6 manufacturer, 8 device function, 11 model (`db/seed/catalog.ts`); `dev` sudah di-seed ulang.
- Tes: 50 unit (total 432), 32 integrasi (total 116), 9 skenario E2E baru (18 run, desktop + HP). Video baru `catalog` (desktop dan HP) dengan jeda di langkah penting.
- Dokumen: PRD v0.10, design.md v0.9, tech.md v0.6, `CLAUDE.md`, `docs/penjelasan/pr-05-katalog.md`, `environment-variable.md` (`E2E_JEDA`).

**Keputusan**
- US-CAT-03 (Should) ikut PR 5: pola rentang dan duplikat model.
- Seed katalog di PR 5; seed produksi setelah merge menunggu persetujuan tim.
- Tinggi dan full-depth model terkunci bila model dipakai device (PRD US-CAT-02 AC6); nama, manufacturer, daya, dan port template tetap bisa diubah.
- Kategori device function boleh diubah walau dipakai device; berlaku untuk penugasan berikutnya.
- Video E2E: `jeda(page)` sekitar 1 detik di langkah penting, hanya saat `pnpm test:evidence` (`E2E_JEDA=1`).
- Catatan untuk PR 6: pembuatan device membaca model dengan `FOR SHARE` (tech.md §7).
- Setelah meninjau preview: menu baris HAL-22 juga berisi Hapus (design.md v0.9), sama seperti tabel manufacturer dan device function.

**Temuan saat build**
- Subquery jumlah (model per manufacturer, device per model) memakai kolom tanpa nama tabel, sehingga selalu 0; nama tabel kini ditulis lengkap.
- Cari "dell r650" tidak menemukan model; cari kini per kata.
- `Button asChild` (tautan berbentuk tombol) gagal karena ikon memuat menjadi anak kedua Slot; mode tautan kini tanpa ikon memuat.
- Di HP, kolom pertama tabel yang menempel menutupi menu baris bila namanya sangat panjang; isinya kini dibatasi lebarnya dan boleh turun baris.
- CI PR 5 pertama gagal 422 di "Buat branch Neon sementara": kuota branch Neon penuh oleh branch preview PR 2-4 yang tidak terhapus otomatis setelah merge. Tim menghapusnya, lalu job dijalankan ulang dan hijau.
- Langkah "Instal browser Playwright" di CI sekali memakan 12,5 menit (biasanya 16-18 detik) karena mirror paket Ubuntu lambat saat mengunduh dependensi sistem (`--with-deps`); bukan masalah kode.
- Pembersihan E2E per nama proyek menghapus data worker lain dari proyek yang sama; awalan data uji kini memuat nomor worker (`CLAUDE.md`).
- Bukti testing mencatat semua AC untuk setiap user story di judul tes; kolom "Mencakup" kini memasangkan AC ke user story terdekat sebelumnya (`scripts/test-evidence.mjs`).
- `docs/wireframes/04-katalog-admin.md` menyebut HPE, tidak ada di katalog demo (masuk "Perlu dicek" `DOKUMEN.md`).

**Setelah merge PR #10**
- Tim meninjau preview dan meminta Hapus di menu baris daftar model; ditambahkan sebelum merge (design.md HAL-22).
- Seed produksi dijalankan atas persetujuan tim. Sebelumnya dicek: host `ep-steep-hall` (bukan branch `dev`), isi cocok dengan produksi (4 akun, 1 site, 2 room, 4 rack, katalog kosong, audit kosong). Hasil: data yang sama ditambah 6 manufacturer, 8 device function, 11 model, 221 port template. `/models` tanpa login dialihkan ke login.
- Alasan seed sekarang: database preview disalin dari produksi, jadi preview PR 6 langsung punya katalog untuk membuat device.
- Kasus kuota branch Neon dicatat di `environment-variable.md` §7; tech.md v0.7 mengoreksi §13 (branch preview tidak terhapus otomatis).

**Berikutnya**
- PR 6: device (US-DEV), memakai model dan device function dari katalog; baca model dengan `FOR SHARE` (tech.md §7).
- Setelah setiap merge, hapus branch Neon `preview/...` milik PR itu agar kuota tidak penuh.
- Daftar "Perlu dicek" di `DOKUMEN.md` (wireframe 02 saat seed device PR 6; HPE di wireframe 04).

---

## Sesi 16: PR 4 Lokasi dan rack (Tahap Build)

**Dikerjakan**
- Rencana `plans/04-lokasi-rack.md` disetujui di plan mode (tujuh celah dibahas dengan pilihan ganda).
- Paket baru: `react-hook-form` 7.92.0, `@hookform/resolvers` 7.0.10, `cmdk` 1.1.1.
- Domain: `rack-placement.ts` (rentang U, sisi, U terpakai per sisi, U tertinggi terpakai), `rack-elevation.ts`, `power-estimate.ts`, `device-status.ts`, `location-messages.ts`, skema Zod di `domain/schemas/`; `lib/format.ts` dan `lib/function-colors.ts`.
- Server: `server/actions/result.ts` (`ActionResult`), `server/db/errors.ts` (23505/23503 ke pesan yang sama), `server/queries/locations.ts` (menerima `db`), sembilan action lokasi dengan audit.
- UI: komponen dasar (dialog, menu titik tiga, combobox, input angka, toast, breadcrumb, tooltip, progress, collapsible, keadaan kosong), `FormDialog` dengan "Buang perubahan?", halaman Lokasi (HAL-06) dan Detail rack (HAL-07) dengan elevation (KOM-32).
- Tes: 89 unit, 30 integrasi, 15 skenario E2E baru (desktop + HP) dengan device uji yang disisipkan langsung ke database. Video baru `locations` dan `rack-detail` di `docs/testing/e2e/`.
- Dokumen: PRD v0.9, design.md v0.8, tech.md v0.5, `CLAUDE.md`, `docs/penjelasan/pr-04-lokasi-rack.md`.

**Keputusan**
- U terpakai dihitung per sisi: (slot depan terisi + slot belakang terisi) / 2; half-depth 1U = 0,5U (PRD BR-04 v0.9).
- Rack pindah room memperbarui room setiap device di dalamnya, dengan audit untuk rack dan setiap device.
- Jumlah device di pesan hapus room = semua device di room (di rack maupun tanpa rack).
- US-RAK-03 AC1 dan AC3 di PR 4; AC2 (peringatan saat memasang device) di PR 6.
- Tautan ke halaman device (klik blok, "+ Pasang di sini") dipasang sekarang; sementara HAL-30 sampai PR 6.
- Teks UI baru di design.md v0.8 disetujui tim saat meninjau preview ("Buang perubahan?", toast "{Kind} dihapus", pesan isi room).
- `.env.production.local` disimpan di laptop Haldrian dengan dua pengaman: Claude Code selalu bertanya dulu, dan host serta isi database dicocokkan sebelum seed atau migrasi (`environment-variable.md` §3, `CLAUDE.md`).

**Temuan saat build**
- Di HP, teks pembaca layar di kepala tabel membuat halaman melebar ke samping; kotak geser diberi `relative`.
- Ketukan pertama pada blok elevation di HP langsung membuka detail; diperbaiki dengan penanda `touchstart` dan keterangan di atas blok.
- E2E desktop dan HP berbagi database: nama data uji memuat nama proyek, dan setiap worker hanya membersihkan datanya sendiri (dicatat di `CLAUDE.md`).
- Jumlah tes unit naik 123, tetapi 34 di antaranya pemeriksaan token PR 1 yang otomatis bertambah per berkas sumber baru; bukti testing mencatat 89 untuk PR 4.
- Di video alur tambah site, room, dan rack, setiap modal hanya tampak sekitar 2 detik karena Playwright mengisi form seketika.

**Setelah merge PR #8**
- Tim meninjau preview: semua berjalan sesuai harapan.
- Seed produksi dijalankan atas persetujuan tim. Sebelumnya dicek: host bukan branch `dev`, isi cocok dengan produksi (4 akun, 0 site, 0 rack, audit kosong). Hasil: 4 akun demo, 1 site, 2 room, 4 rack. `/locations` tanpa login dialihkan ke login.

**Berikutnya**
- PR 5: katalog (manufacturer, device function, model + port template).
- Daftar "Perlu dicek" di `DOKUMEN.md` (wireframe 02: estimasi daya dan U terpakai RK-A01 dicocokkan saat seed device di PR 6).

---

## Sesi 15: PR 3 Skema + seed awal (Tahap Build)

**Dikerjakan**
- Rencana `plans/03-skema-seed.md` disetujui di plan mode (tiga celah dibahas dengan pilihan ganda).
- Skema dipecah ke `src/server/db/schema/` (enums, auth, locations, catalog, inventory, maintenance, system); 18 tabel dan 11 enum baru dalam satu migrasi `0001_inventory_maintenance.sql` (hanya `CREATE`, tabel auth tidak tersentuh).
- `src/domain/enums.ts` (satu sumber nilai enum), `src/domain/identifiers.ts` (format `DCM-0001`, `WO-0001`), label Indonesia semua enum di `lib/labels.ts`.
- `src/server/counters.ts` (`nextAssetTag`, `nextWoNumber`, satu upsert di transaksi pemanggil) dan `src/server/audit.ts` (`writeAudit`, `auditSnapshot`).
- Seed menjadi reset penuh `resetDemoData` (satu `TRUNCATE` semua tabel yang dibaca dari skema, lalu akun demo + lokasi, satu transaksi). Tes auth memakai fungsi yang sama.
- Tes: unit (format nomor, snapshot audit, label), integrasi (setiap constraint lewat transaksi rollback, counter termasuk 5 transaksi bersamaan, audit ikut batal, seed). Lokal: 283 tes Vitest lulus.

**Keputusan**
- Seed lokasi menambah room kosong "Ruang Server Gedung B" (mengikuti wireframe dan design.md); PRD v0.8 Lampiran A dan keputusan 45.
- Enum `audit_action` lengkap dengan aksi bermakna (`wo_start`, `wo_complete`, `wo_cancel`, `user_deactivate`, `user_activate`, `password_reset`); design.md v0.7 HAL-27.
- CHECK tambahan di luar tech.md (angka tidak negatif, posisi U dan sisi berpasangan, posisi hanya di rack, U minimal 1, panjang cable > 0).
- Tanpa pertanyaan (ruang yang diberi tech.md): enum `audit_entity` 11 jenis, skema per kelompok, counter upsert, port template `CASCADE` bersama model (celah tech.md §4.3: tanpa ini model tanpa device tidak bisa dihapus). Semua dicatat di tech.md v0.4.

**Temuan saat build**
- Seed lama (hapus tabel auth saja) akan ditolak FK RESTRICT begitu audit log/WO menunjuk user; diganti reset penuh dan diberi tes khusus.
- Tes integrasi lokal sekitar 3 menit karena latensi ke Neon us-east-2 (sekitar 0,2 detik per perintah); seed diubah ke sisip massal. CI di AS jauh lebih cepat.
- Lampiran A hanya ringkasan; estimasi daya RK-A01 di PRD 4.300 W, di wireframe 3.450 W. Dicocokkan saat seed device (PR 5-6).

**Dokumentasi untuk tim (atas permintaan tim)**
- `DOKUMEN.md`: indeks semua dokumen per folder (isi, kapan diperbarui, keadaan) dengan daftar "Perlu dicek" (flowchart, naskah demo, brief Claude Design, wireframe, review laporan). Dijaga `tests/unit/document-index.test.ts`: gagal bila ada `.md` yang belum dicatat.
- CLAUDE.md: status video E2E wajib disebut di PR dan ringkasan akhir (tim sempat bertanya kenapa tidak ada video baru: PR 3 tanpa tampilan, video hanya rekaman ulang); `test:evidence` setelah semua commit; `DOKUMEN.md` diperbarui setiap PR; hati-hati `git mv` saat commit.

**Setelah merge PR #6**
- Deploy produksi berhasil (migrasi 0001 dijalankan build Vercel). Diuji: `/login` 200, `/dashboard` tanpa login dialihkan ke login, login salah 401.
- Seed produksi ditunda sampai PR 4 (keputusan tim): data lokasi baru terlihat setelah halaman Lokasi ada, dan seed mengosongkan semua tabel produksi.

**Berikutnya**
- PR 4: lokasi dan rack (HAL-06, HAL-07, elevation KOM-32). Setelah merge PR 4, tanyakan tim lalu seed produksi.
- Daftar "Perlu dicek" di `DOKUMEN.md`.

---

## Sesi 14: PR 2 Auth (Tahap Build)

**Dikerjakan**
- Rencana `plans/02-auth.md` disetujui di plan mode (dua celah urutan PR dan dua temuan dibahas dengan pilihan ganda).
- Better Auth 1.7.25: login email + password tanpa pendaftaran mandiri, plugin admin (peran admin, technician, viewer), sesi di database, ID uuid.
- Tabel auth (`user`, `session`, `account`, `verification`) + migrasi pertama; CHECK keahlian wajib untuk Teknisi. `pnpm db:seed` membuat 4 akun demo (andi, rina, joko, sari `@kampus.ac.id`).
- Login HAL-01 (pesan tunggal "Email atau password salah." untuk semua kegagalan), proxy ke `/login?next=`, `requireUser`/`requireRole`/`authorize`, HAL-29 (403) dan HAL-30 (404).
- Layout: sidebar (KOM-26, grup dan ciut diingat browser), header dengan menu user (KOM-27), bar bawah (KOM-28) dan menu HP (MOD-10). Halaman sementara `/dashboard` dan `/my-tasks`; halaman token pindah ke `/dev/components`.
- Tes: unit peran/navigasi/`isSafeNextPath`; integrasi login, akun nonaktif, pendaftaran ditolak, `authorize`, seed; E2E semua AC US-AUTH-01 dan US-AUTH-03 AC2 di desktop dan HP (direkam video). Lokal: 183 tes Vitest dan 46 tes E2E lulus.
- CI memakai branch Neon sementara (dibuat, dimigrasi, di-seed, dihapus); build Vercel menjalankan migrasi.

**Keputusan**
- Tabel auth dan seed akun demo dibawa PR 2 (hash password hanya lewat Better Auth); PR 3 menambah sisa skema.
- Branch Neon di CI dimajukan ke PR 2 agar AC login terbukti otomatis di setiap PR.
- `DATABASE_URL` preview ternyata sama dengan produksi. Diputuskan: preview branching Neon + migrasi saat build Vercel (tech.md T17, §4.4 diperbarui).
- Cache Components dimatikan (tech.md T16): halaman bersesi tidak perlu `<Suspense>`; lebih mudah dijelaskan.
- Header hanya menu user (pencarian di PR 8, lonceng di PR 11). Menu yang halamannya belum ada tetap tampil dan mengarah ke HAL-30.
- Login memakai `useActionState` (tanpa react-hook-form; dipasang di PR 4). `forbidden()` memakai `experimental.authInterrupts` (status 403).
- Email akun demo mengikuti wireframe HAL-01 (`andi@kampus.ac.id`).

**Temuan saat build**
- Ikon `history` (Audit log) bernama `RotateCcwClock` di lucide-react 1.70.
- Tombol Keluar di menu dropdown tidak terkirim karena menu Radix menutup dan melepas form sebelum submit; diperbaiki dengan memanggil server action dari `onSelect`. Tertangkap tes E2E.
- Matcher proxy salah tulis (`\.` menjadi `.`), sehingga proxy tidak berjalan di halaman mana pun; tertangkap tes E2E AC4 dan diperbaiki.
- Tes integrasi yang berbagi satu database harus berjalan berurutan (Vitest dibagi proyek unit dan integrasi).

**Penyiapan lingkungan (setelah kode selesai)**
- GitHub Secrets `NEON_API_KEY` dan `NEON_PROJECT_ID` diisi; CI pertama dengan branch Neon sementara hijau.
- Preview pertama PR #3 ternyata masih memakai database produksi (preview branching belum aktif), sehingga migrasi auth sempat masuk ke produksi. Dampaknya hanya 4 tabel auth kosong yang memang akan ditambahkan saat merge.
- Produksi di-seed akun demo sebelum merge (disetujui tim), agar login bisa ditinjau di preview.
- Preview branching diaktifkan lewat Claude desktop (Computer use): Vercel > Storage > `neon-cinnabar-globe` > Projects > `dcm_project` > Update Project Connection > Create Database Branch For Deployment: Preview. Hasil: branch `preview/feat/02-auth` muncul di Neon. Bukti isolasi: user uji yang dibuat lewat preview tidak ada di produksi.
- Ditemukan `dev` lokal berada di project Neon terpisah (Singapura), sedangkan produksi dan CI di project us-east-2. `dev` dipindah menjadi branch di project produksi (sesuai tech.md §13); project Singapura tidak dipakai lagi dan boleh dihapus. Tes lokal ke us-east-2: Vitest 40 detik, E2E 23 detik.
- `engines.node` dikunci `22.x` agar Vercel (sebelumnya Node 26) memakai versi yang sama dengan lokal dan CI.

**Dokumentasi untuk tim (atas permintaan tim)**
- `pnpm test:evidence` (`scripts/test-evidence.mjs`): menjalankan semua pemeriksaan lalu menulis `docs/testing/` (README ringkasan, tabel setiap tes dengan AC dan PR asalnya, 42 video E2E bernama jelas). Diputuskan: bukti di-commit ke repo agar bisa dibuka di GitHub dan dipakai untuk Bab IV.
- PR asal setiap tes ditentukan otomatis dari git (judul squash merge "PR N: ..." atau nama branch `feat/NN-`), sehingga judul PR wajib diawali "PR N:".
- `docs/penjelasan/`: penjelasan PR 1, PR 2, dan setiap environment variable dengan bahasa presentasi.
- CLAUDE.md: alur PR ditambah langkah `test:evidence`, dokumen penjelasan, judul PR, dan pembaruan README; tabel "Dokumen yang dirawat selama Build".

**Setelah merge PR #3**
- Deploy produksi gagal: `TypeError: Invalid URL` saat build `/dashboard`. Penyebab: `BETTER_AUTH_URL` (hanya di Production) tidak berbentuk URL lengkap, dan kode langsung memanggil `new URL(...)`. Preview tidak kena karena tidak memakai variabel itu. Produksi tetap menayangkan deploy sebelumnya.
- Perbaikan di branch `feat/02-auth-base-url`: `src/server/base-url.ts` merapikan nilai env dan kembali ke domain produksi Vercel bila nilainya rusak; 23 tes unit baru. Nilai di Vercel juga diminta dibetulkan menjadi `https://dcmproject.vercel.app`.
- PR #4 di-merge; nilai `BETTER_AUTH_URL` di Vercel dibetulkan. Deploy produksi berhasil. Diuji di produksi: `/` tanpa login dialihkan ke login, login salah 401, login Andi berhasil ke Dashboard, `/my-tasks` sebagai Admin 403, cron tanpa kunci 401, `/dev/components` 404.

**Berikutnya**
- Tim meninjau PR #3 di preview (akun demo, password = `SEED_PASSWORD`), lalu merge.
- Hapus project Neon Singapura bila belum.
- PR 3: sisa skema dan seed lokasi.

---

## Sesi 13: PR 1 Fondasi (Tahap Build)

**Dikerjakan**
- Rencana `plans/01-fondasi.md` dibuat di plan mode dan disetujui.
- Next.js 16 + TypeScript strict + pnpm; token `tokens.json` dipasang di Tailwind v4 (`globals.css`), font Geist dari paket resmi `geist`, komponen shadcn Button dan Badge, logo dan favicon.
- Halaman `/` sementara untuk meninjau token; `/dev/components` hanya aktif di development.
- Koneksi Drizzle ke Neon (`neon-serverless`, `getDb()`), `drizzle.config.ts`, skema masih kosong.
- `vercel.json` dengan cron harian + route `/api/cron/daily` yang hanya memeriksa `CRON_SECRET`.
- Vitest (tes token, larangan warna di luar token, cron, koneksi database) dan Playwright (smoke desktop + HP 375 px).
- ESLint + Prettier; aturan impor menjaga `src/domain/` tetap murni. CI GitHub Actions.

**Keputusan**
- CI bertahap: tanpa database di PR 1; branch Neon + migrasi + tes integrasi ditambah di PR 3.
- Halaman token sementara di `/` agar token bisa ditinjau di preview; diganti redirect per peran di PR 2.
- Route cron stub dengan `CRON_SECRET` sejak PR 1, agar mekanisme keamanan cron teruji sejak awal.
- Versi dikunci persis: Next.js 16.4.5, React 19.3.1, Tailwind 4.3.5, Drizzle ORM 0.45.4, drizzle-kit 0.31.11, @neondatabase/serverless 1.2.0, Vitest 5.1.0, Playwright 1.65.0, lucide-react 1.70.0. TypeScript 6.0.3 (bukan 7) dan ESLint 9.39.5 (bukan 10) karena `eslint-config-next` belum mendukung versi terbaru itu.
- Next.js 16.4.5, bukan 16.4.6: CI pertama gagal karena pnpm 12 menolak paket yang dirilis kurang dari 24 jam (`minimumReleaseAge`), dan 16.4.6 baru dirilis 1,5 jam sebelum dipasang. Aturan keamanan dipertahankan; naik ke 16.4.6 menyusul di PR terpisah (TR4).
- Next.js 16.4 bawaan memakai Cache Components; dipertahankan karena itu default template resmi. PR 2 perlu mengikuti panduan `authentication-with-cache-components` di dokumentasi Next.
- Tailwind `@theme static` agar semua token warna selalu tersedia sebagai variabel CSS (ditemukan saat meninjau screenshot: kotak warna yang tidak dipakai kelas tampil putih).
- `vercel.json` menetapkan `"framework": "nextjs"`: project Vercel diimpor saat repo belum berisi aplikasi sehingga preset terdeteksi sebagai situs statis, dan preview pertama gagal. Pengaturan disimpan di repo, bukan hanya di dashboard.
- Preview Vercel dilindungi Vercel Authentication (bawaan). Diuji dengan `vercel curl`: `/` 200, cron tanpa secret 401, cron dengan secret 200, `/dev/components` 404. Koneksi Neon branch `dev` dari lokal teruji (112 tes lulus).
- Video tes Playwright selalu direkam (keputusan tim): setiap tes yang membuka halaman menghasilkan `.webm` (desktop 1280 x 720, HP 375 x 812), dilampirkan di laporan HTML, dan diunggah CI sebagai artefak `playwright-report` (14 hari). Bahan dokumentasi Bab IV dan presentasi.
- Koneksi database lewat `getDb()` (dibuat saat pertama dipakai) agar build tidak gagal tanpa `DATABASE_URL`.

**Berikutnya**
- PR 1 di-merge (squash) ke `main` pada 10 Nov 2026; produksi Vercel dan CI di `main` berhasil.
- Siapkan `BETTER_AUTH_SECRET` dan `BETTER_AUTH_URL` untuk PR 2; `SEED_PASSWORD`, `NEON_API_KEY`, `NEON_PROJECT_ID` untuk PR 3.
- Aktifkan proteksi branch `main` (wajib PR + CI hijau) setelah CI pertama jalan.

---

## Sesi 12: Technical Spec (Tahap Design)

**Dikerjakan**
- Brainstorm keputusan teknis lewat tiga ronde pilihan ganda, lalu `specs/tech.md` v0.1 ditulis: stack, struktur proyek, skema database, logika inti, auth, pola server action, cron, QR, seed, pengujian, lingkungan, dan urutan 13 PR.

**Keputusan** (rinci di tech.md §1 dan §14)
- Better Auth (plugin admin) untuk login dan manajemen user.
- Server Actions untuk mutasi; Route Handler hanya untuk cron, QR, dan simulator.
- shadcn/ui + Tailwind v4 dengan token SIRAMA.
- Impact analysis daya dihitung di TypeScript sebagai fungsi murni.
- Audit log ditulis di kode aplikasi dalam transaksi yang sama; setiap action punya tes yang memastikan audit tertulis.
- Cable `port_a`/`port_b`; cable daya selalu outlet di A, inlet di B.
- Tenggat dan garansi bertipe `date` WIB; waktu kejadian `timestamptz`.
- Neon branch untuk dev, CI, dan preview; PR per fitur dengan CI dan preview Vercel.
- Tes: setiap aturan BR wajib unit test, setiap action punya tes integrasi, satu E2E per alur Must.
- Kode ditulis sebagian besar lewat AI; tim meninjau PR dan preview.
- Target UAS: R1 + R2.
- Diputuskan saat menulis spec (bisa ditinjau ulang): status Maintenance tidak disimpan tetapi diturunkan dari WO Dikerjakan, agar BR-11 tidak butuh kode sinkronisasi; nomor asset tag dan WO dari tabel `counters` agar tidak ada nomor terlewat; driver `neon-serverless` karena `neon-http` tidak mendukung transaksi.

- Setelah review, tech.md disetujui dengan satu perubahan: **impact analysis jalur data ikut berantai** lewat penanda port uplink (PRD v0.7: US-IMP-05, BR-22; design.md v0.6; tech.md v0.2). Alasannya, pada data demo maintenance core switch dengan satu lompatan hanya menampilkan switch ToR, padahal server di belakangnya ikut terputus. Daya dan data memakai satu fungsi `chainImpact`. Penelusuran fisik menembus patch panel tetap Could.
- Kerja dibagi: coding di Claude Code (lokal), diskusi, review, dan laporan di sesi chat. `CLAUDE.md` dibuat sebagai konteks tetap untuk setiap sesi Claude Code; rencana per PR disimpan di `plans/`.

**Berikutnya**
- PR 1 (fondasi) di Claude Code, dimulai di plan mode.
- Laporan Bab I-II sudah disesuaikan dengan impact analysis data berantai (1.1, 1.2, 1.3, 1.4, 2.1.6, 2.4) dan .docx dibuat ulang.
- Mockup KOM-36 perlu diperbarui untuk baris tidak langsung pada kedua kelompok.

---

## Sesi 11: Mockup, laporan Bab I-II, dan penjadwal (Tahap Design)

**Dikerjakan**
- Mockup lengkap dibuat di Claude Design dengan 4 prompt per kelompok: 31 halaman dan 12 modal dalam 80 artboard. Semua artboard dirender dan diperiksa. Data antarlayar konsisten (kapasitas rack, aturan WO H-7, pengingat H-3, nomor cable, riwayat).
- PRD naik ke v0.5: Lampiran A (data demo) disamakan dengan mockup, yaitu 34 device, 46 cable, 19 maintenance plan, dan 16 WO, dengan tanggal relatif terhadap hari demo.
- Laporan Bab I dan Bab II ditulis di `docs/laporan/laporan-bab1-bab2.md` dengan 25 referensi IEEE yang semuanya diperiksa langsung.

**Keputusan**
- **Penjadwal memakai Vercel Cron Jobs** (stabil). Sempat dipilih Vercel Schedules, tetapi dibatalkan karena Schedules masih beta publik dan status itu tidak cukup disampaikan saat keputusan diambil. Cron Jobs ditandai legacy oleh Vercel dan hanya mengenal UTC: `0 0 * * *` berjalan antara 07.00 dan 07.59 WIB di paket Hobby, dan itu cukup karena aturan WO dihitung per hari.
- **Impact analysis jalur daya berantai** (PRD keputusan 43, US-IMP-04, BR-21). Satu lompatan tidak menangani maintenance UPS: hanya PDU yang tampil, padahal server di belakangnya ikut mati. Cable daya punya arah (outlet → inlet), jadi penelusuran berantai jelas; indikator jalur cadangan naik ke Must karena dibutuhkan untuk menghentikan penelusuran. Jalur data tetap satu lompatan. KOM-36 di design.md diperbarui; mockup panel dampak perlu menyusul (baris tidak langsung dengan keterangan "lewat [device]").
- **Laporan direview** dengan panel lima sudut pandang (hasil di `docs/laporan/review-laporan-bab1-bab2.md`) lalu direvisi: latar belakang ditulis jujur sebagai skenario, posisi terhadap NetBox (dengan plugin maintenance) dan GLPI diakui, sumber Uptime diganti ke siaran pers resmi, batasan jaringan ditambah, cara ukur tujuan ditambah. Referensi menjadi 27.
- **Referensi hanya yang metadatanya lengkap dan bisa diperiksa.** Sumber yang volume atau halamannya tidak bisa dipastikan dibuang dan diganti sumber lain.

**Berikutnya**
- Technical Spec (`specs/tech.md`): skema data, struktur proyek Next.js, Vercel Cron Jobs, autentikasi, query impact analysis berantai, dan strategi pengujian.
- Perbarui mockup KOM-36 untuk baris dampak tidak langsung.

---

## Sesi 10: Design system SIRAMA di Claude Design (Tahap Design)

**Dikerjakan**
- Membuat design system SIRAMA di Claude Design (artifact Design System) dari design.md v0.4: token warna, huruf, ukuran, dan 31 komponen dasar (KOM-01 s.d. KOM-31) lengkap dengan README tiap komponen.
- Memeriksa setiap versi dengan cara me-render semua pratinjau komponen di browser, menghitung kontras warna dari `tokens.json`, dan memeriksa gaya yang benar-benar dipakai browser (bukan hanya membaca README).
- Merevisi empat kali, lalu menyinkronkan design.md menjadi v0.5 dan menyalin token ke `specs/design-system/`.

**Keputusan**
- **Arah visual diganti** dari abu kebiruan dengan lencana pekat menjadi gaya modern ala shadcn/ui dan Linear: netral zinc, satu aksen `air`, garis tipis, bayangan nyaris tak terlihat. Versi pertama terasa generik ("AI slop") dan kurang modern.
- **Lencana status lembut**, hanya Terlambat yang pekat, agar WO yang lewat tenggat paling menonjol.
- **Huruf Geist**, dengan Geist Mono hanya untuk asset tag, nomor WO, dan serial number.
- **Nol bergaris hanya untuk pengenal** (nama device, rack, lokasi, nomor U). Di Geist, angka 0 mirip huruf O ("RK-A01" terbaca "RK-AO1"). Percobaan pertama memasang nol bergaris di semua teks, tetapi tanggal dan jumlah jadi terlihat terlalu teknis.
- **Font tidak boleh dimodifikasi.** Claude Design sempat menambal file font agar nol bergaris tetap muncul bersama angka tabular. Ditolak, karena aplikasi nanti memuat Geist dari paket resmi, sehingga mockup dan aplikasi akan berbeda. Solusinya: angka tabular hanya untuk kolom angka.
- **Format angka Indonesia** (5.250 W, 1,5 m). Contoh "1.5 m" sempat lolos, padahal dalam format Indonesia bisa terbaca seribu lima ratus.
- **Logo** diganti dari tetesan air (bermakna bocor di ruang server), lalu dari kotak tiga garis (mirip tombol menu, padahal berdiri tepat di sebelah tombol menu di header HP), menjadi simbol lemari rack bergaris tepi.
- **Warna navigasi:** `air` untuk navigasi utama (sidebar, bar bawah), `ink` untuk tab dan pilihan tersegmen.
- **design.md tetap sumber kebenaran untuk aturan**, sedangkan `tokens.json` sumber kebenaran untuk angka. Salinannya disimpan di repo agar tahap Build tidak bergantung pada akses ke Claude Design.

**Pelajaran**
- Memeriksa hasil AI harus dengan melihat hasilnya, bukan hanya membaca laporannya. Beberapa masalah (bug nol bergaris di kolom isian, contoh notifikasi di luar spec) hanya terlihat setelah di-render, padahal README-nya sudah benar.
- Rekomendasi juga bisa salah setelah dilihat wujudnya. Saran "nol bergaris di semua teks" dan "logo tiga garis" sama-sama direvisi setelah dirender.
- Nama ikon atau bentuk yang terdengar masuk akal di teks bisa tertukar makna di layar (logo tiga garis = ikon menu).

**Berikutnya**
- Mockup di Claude Design mengikuti [`claude-design-brief.md`](claude-design-brief.md): proyek Design baru, pilih design system SIRAMA, satu atau dua layar per prompt dimulai dari HAL-07 Detail rack.
- Setelah mockup: Technical Spec (`specs/tech.md`), dengan shadcn/ui + Tailwind sebagai kandidat kuat karena design system sudah mengikuti gayanya.

---

## Sesi 9: Review PRD v0.3 menjadi v0.4 (Tahap Design)

**Dikerjakan**
- Membahas 14 komentar review (P1-P14), lalu menerapkannya ke PRD v0.4, design.md v0.4, flowchart F4, diagram use case, dan wireframe.
- Membandingkan tiga opsi tata letak dashboard untuk banyak room dengan wireframe ASCII sebelum memutuskan.

**Keputusan**
- **Panel dampak** dihitung langsung dari data cable (tidak disimpan), dan kini juga tampil di form maintenance plan dan detail semua WO, karena WO preventif dibuat otomatis tanpa form sehingga sebelumnya dampaknya tidak pernah dilihat siapa pun.
- **Label jalur daya** diubah menjadi kalimat hipotesis ("Bila pdu-a01-a dimatikan: tetap menyala lewat jalur cadangan / ikut mati, tanpa jalur cadangan") dengan warna peringatan, karena maintenance preventif bukan kerusakan.
- **WO preventif dibuat 7 hari sebelum tenggat, pengingat 3 hari.** Sebelumnya satu angka (3 hari) dipakai untuk dua hal, sehingga daftar "7 hari ke depan" di dashboard tidak pernah berisi WO preventif.
- **Daya:** estimasi daya per rack (Must) dari daya maksimum model; kapasitas daya rack dengan peringatan, bukan penolakan (Should).
- **Port:** port template tetap dibuat di dalam model, dibantu pola rentang `port[1-48]` dan duplikat model (Should); port device bisa ditambah, diubah, dihapus per device (Should).
- **Password:** Admin bisa mengatur ulang password (Must, celah yang sebelumnya tidak ada); user mengganti password sendiri lewat halaman Akun saya (Should).
- **Dashboard:** peta room menampilkan satu room sekaligus dengan pemilih room dan site, sehingga tinggi dashboard tetap berapa pun jumlah room; rack banyak turun ke baris berikutnya di desktop dan digeser di HP.
- Tetap: WO per device (rack/room = Could), login dengan email, "Terlambat" dihitung (alasannya kini ditulis di BR-10).

**Pelajaran**
- Satu angka yang dipakai untuk dua tujuan berbeda (waktu pembuatan WO dan waktu pengingat) adalah sumber inkonsistensi yang sulit terlihat.
- Untuk keputusan tata letak, menggambar opsi lebih cepat dipahami daripada menjelaskannya dengan kata-kata.

**Berikutnya**
- Review akhir PRD v0.4 dan design.md v0.4, lalu mockup di Claude Design, lalu Technical Spec.

---

## Sesi 8: Wireframe ASCII untuk tim

**Dikerjakan**
- Membuat `docs/wireframes/`: wireframe ASCII seluruh 30 halaman dan 10 modal di design.md v0.3, termasuk versi HP untuk halaman yang dioptimalkan, beberapa kondisi (kosong, error, bentrok, terkunci), dan semua varian dialog konfirmasi.

**Keputusan**
- Disimpan di `docs/`, bukan `specs/`, karena wireframe hanya ilustrasi untuk tim; sumber kebenaran tetap `specs/design.md`.
- Tidak dilampirkan ke Claude Design, agar mockup tidak terpaku pada tata letak kasar ASCII (alasan yang sama dengan penghapusan sketsa dari design.md).
- Memakai data contoh yang konsisten di semua file (rack RK-A01 s.d. RK-A04, WO-0010 s.d. WO-0014, user Andi/Rina/Joko/Sari).

**Berikutnya**
- Tim membaca wireframe untuk membayangkan aplikasi; review PRD v0.3 dan design.md v0.3; lalu mockup di Claude Design.

---

## Sesi 7: PRD v0.3 dan Design Spec v0.3 (Tahap Design)

**Dikerjakan**
- Brainstorming 17 keputusan (K1-K17) dari review design.md v0.2, lalu revisi PRD, design.md, flowchart, dan diagram use case.
- PRD: konvensi penamaan, Lampiran C (daftar field per entitas, satu-satunya acuan field), nomor WO, notifikasi Admin, device tanpa rack, dan aturan BR-15 s.d. BR-17.
- design.md ditulis ulang: konvensi rujukan (§, TPL, KOM, HAL, MOD), inventaris 6 template, 46 komponen, 30 halaman, dan 10 modal. Semua sketsa ASCII dihapus; komponen khusus dijelaskan dengan bagian "Wajib" dan "Bebas" agar Claude Design boleh berkreasi tanpa melanggar aturan domain.
- Flowchart F2 dibuat ulang (satu langkah "Isi atau perbaiki form", satu aturan per belah ketupat, pemeriksaan di pratinjau dan saat simpan); F4 ditambah notifikasi Admin. Use case ditambah "Melihat notifikasi" dan "Membatalkan work order".

**Keputusan**
- **Penamaan:** nama entitas bahasa Inggris (Site, Room, Rack, Device, Device function, Cable, Maintenance plan, Work order, User); selebihnya bahasa Indonesia. URL juga bahasa Inggris.
- **Rencana vs work order:** maintenance plan adalah aturan berulang yang *menghasilkan* WO preventif; WO korektif dibuat manual. Keduanya ada di satu daftar WO, dibedakan oleh jenis (mengikuti standar EN 13306: satu WO satu jenis).
- **Tenggat** = tanggal paling lambat WO selesai. WO preventif dibuat cron saat tenggat tinggal 3 hari atau kurang.
- **Nomor WO** (`WO-0001`) untuk rujukan; **judul** WO korektif diisi Admin.
- **Data pembelian** tetap ada sebagai atribut aset (tanggal beli, vendor, garansi), semuanya opsional. Yang dibuang sebelumnya adalah proses pengadaan.
- **WO hanya untuk device Aktif/Maintenance;** memindah device ke Stok/Pensiun membatalkan WO Terjadwal-nya (menutup celah logika status device).
- **Notifikasi Admin:** WO preventif tanpa teknisi dan WO terlambat.
- **Lokasi:** tetap tiga tingkat, satu halaman pohon; tambah room/rack dari baris induknya dengan induk terisi otomatis.
- **Ikon:** Lucide, tanpa emoji. **Sidebar:** semua grup tertutup, grup halaman aktif terbuka otomatis.
- IP management per device dipindah ke Could (penulisan lama di baris Won't ambigu).

**Pelajaran**
- Kebingungan pembaca adalah tanda dokumen yang ambigu, bukan pembaca yang kurang paham. Contoh: "rencana vs work order", "jatuh tempo vs tanggal target", dan kurung IP management di baris Won't.
- Membuat daftar field per entitas (Lampiran C) memperlihatkan celah yang tidak terlihat dari user story, misalnya WO korektif yang tidak punya judul.

**Berikutnya**
- Review PRD v0.3 dan design.md v0.3, lalu membuat mockup di Claude Design dengan prompt di `docs/claude-design-brief.md`.
- Menulis Technical Spec.

---

## Sesi 6: Revisi Design Spec menjadi v0.2 (Tahap Design)

**Dikerjakan**
- Memisahkan isi yang bukan Design Spec ke file sendiri: flowchart dan use case ke `docs/diagrams/`, naskah demo ke `docs/demo-script.md`, prompt Claude Design ke `docs/claude-design-brief.md`.
- Menambahkan deskripsi tertulis yang detail untuk setiap sketsa ASCII, karena AI (dan manusia) lebih mudah memahami aturan yang ditulis dengan kata-kata. Bila sketsa dan deskripsi berbeda, deskripsi yang berlaku.
- Pemeriksaan silang design.md terhadap PRD.

**Temuan pemeriksaan silang (sudah diperbaiki)**
- Tiga warna status ternyata tidak memenuhi kontras 4.5:1 yang diklaim dokumen. Setelah dihitung, warnanya diganti dan rasio kontras dicantumkan.
- "Tugas saya" dan notifikasi sempat tersedia untuk Admin, padahal PRD hanya menugaskan WO dan mengirim notifikasi ke Teknisi.
- Menu "profil" muncul padahal tidak ada di PRD (dihapus).
- Sitemap belum lengkap (halaman ubah, form model dan pengguna, pencarian).
- Form device belum mengatur status Maintenance, perangkat 0U, dan perangkat di ruangan tanpa rak.
- Label "(uplink)" di panel dampak tidak ada di model data (dihapus).

**Pertanyaan terbuka**
- Apakah Admin perlu notifikasi (WO terlambat/selesai)? Bila ya, PRD perlu user story baru.
- Perangkat di ruangan tanpa rak (UPS, CRAC) perlu ditegaskan di PRD US-DEV-02.

**Pelajaran**
- Dokumen buatan AI tetap harus diperiksa silang: klaim seperti "kontras sudah memenuhi standar" perlu dibuktikan, bukan dipercaya.

**Berikutnya**
- Menjawab dua pertanyaan terbuka, lalu membuat mockup di Claude Design.

---

## Sesi 5: Design Spec (Tahap Design)

**Dikerjakan**
- Membahas 16 keputusan desain dan menulis `specs/design.md` v0.1: identitas visual, sitemap, navigasi, pola antarmuka, isi setiap halaman, komponen kunci, 6 flowchart (Mermaid), diagram use case (PlantUML), naskah demo, dan prompt untuk Claude Design.
- Membuat `specs/README.md` sebagai indeks yang menjelaskan bahwa prd + design + tech bersama-sama adalah `spec.md` versi kita.
- Memeriksa bahwa semua diagram valid secara sintaks dan diagram use case bisa dirender.

**Keputusan**
- Nama aplikasi: **SIRAMA** (Sistem Informasi Rak, Aset & Maintenance).
- Warna merek biru-teal tua ("air") hanya untuk elemen yang bisa diklik atau aktif. Status WO Terjadwal memakai ungu-indigo agar tidak tertukar dengan warna merek.
- Navigasi: sidebar di desktop, bar bawah di HP (Dasbor, Tugas, Cari, Notif).
- Teknisi langsung mendarat di "Tugas saya"; Admin dan Viewer di Dashboard.
- Elevation rak menjadi elemen paling khas: blok warna per fungsi perangkat, lencana status, slot kosong bisa diklik untuk memasang device.
- Pola "cegah di tampilan, tolak di server": pilihan yang tidak sah tidak ditampilkan di form.
- Pindai QR memakai kamera bawaan HP.
- Diagram laporan: Mermaid untuk flowchart, PlantUML untuk use case (notasi UML yang benar).
- Naskah demo 7 menit disusun sekarang agar data seed dan halaman prioritas mengikutinya.

**Kaitan dengan playbook**
- Playbook menyebut mockup frontend dibuat di Claude Design dari intent, diiterasi, lalu diekspor ke Claude Code. Mockup yang disetujui menjadi acuan perbandingan screenshot di tahap Test.

**Berikutnya**
- Review design.md, lalu membuat mockup di Claude Design dengan prompt di bagian 11.
- Menulis Technical Spec.

---

## Sesi 4: Review PRD menjadi v0.2 (Tahap Design)

**Dikerjakan**
- Review PRD v0.1 oleh Product Owner; 12 revisi diterapkan menjadi v0.2 (lihat bagian "Riwayat revisi" di PRD).

**Keputusan**
- "Role" perangkat diganti menjadi **Fungsi Perangkat** agar tidak tertukar dengan peran pengguna (Admin/Teknisi/Viewer).
- Status device disederhanakan: Stok, Aktif, Maintenance, Pensiun. "Dipesan" dihapus karena pengadaan di luar scope.
- Kebijakan hapus: device dan rencana yang punya riwayat WO diarsipkan, bukan dihapus; master data hanya bisa dihapus jika tidak dipakai.
- Admin dapat memproses WO mana pun; Teknisi hanya WO miliknya.
- Dashboard ikut dioptimalkan untuk HP karena Viewer sering memantau dari HP.
- Metrik SUS tidak dipakai; ditambah metrik waktu penyelesaian WO dari HP.
- Fitur bonus baru: simulasi "agen pembaca perangkat" yang mendeteksi ketidaksesuaian kabel (Could).

**Yang dipelajari**
- Metrik sukses mengukur hasil bagi pengguna; kebutuhan non-fungsional mengukur kualitas sistem.
- Persona = tokoh fiktif untuk membantu merancang; peran pengguna = hak akses teknis.
- Desain jaringan Top-of-Rack vs End-of-Row, dan kenapa ToR tidak butuh trace patch panel.
- Hak akses wajib diperiksa di server, bukan hanya dengan menyembunyikan tombol.

**Berikutnya**
- Menulis Design Spec: sitemap, alur pengguna, wireframe, diagram use case, flowchart.

---

## Sesi 3: Brainstorming dan penulisan PRD (Tahap Design)

**Dikerjakan**
- Membahas 17 keputusan yang membentuk isi PRD, masing-masing dengan pilihan, trade-off, dan rekomendasi.
- Menulis `specs/prd.md` v0.1: glosarium, persona dan matriks hak akses, prioritas MoSCoW, user stories dengan acceptance criteria Given/When/Then, aturan bisnis, kebutuhan non-fungsional, risiko, rencana rilis, dan skenario data demo.

**Keputusan penting**
- Posisi rak memakai U + sisi depan/belakang + full-depth, karena realistis dan validasinya menunjukkan pemahaman domain.
- Model perangkat memakai template (Device Type) agar port terbentuk otomatis.
- Kabel port ke port langsung (desain Top-of-Rack); kabel daya ikut dicatat agar impact analysis bisa menjawab "PDU ini mati, server mana yang terdampak?".
- QR berisi asset tag permanen (bukan nama) agar label fisik tidak perlu dicetak ulang.
- Maintenance: rencana berulang → cron harian membuat work order preventif; work order korektif dibuat manual (termasuk penggantian unit).
- Status "Terlambat" dihitung saat ditampilkan, tidak disimpan, agar selalu akurat.
- Penugasan teknisi difilter berdasarkan kategori role device (IT/Fasilitas) dan keahlian teknisi.
- Foto bukti (Cloudinary), vendor eksternal, persetujuan WO, dan graf topologi menjadi fitur bonus (Could).

**Istilah baru yang dipelajari:** patch panel, trace, cron, MoSCoW, work order, asset tag. Lihat glosarium di PRD.

**Berikutnya**
- Review PRD, lalu menulis Design Spec (sitemap, alur pengguna, wireframe, use case, flowchart).

---

## Sesi 2: Mengunci intent.md (Tahap Plan)

**Dikerjakan**
- Menulis `intent/asset-maintenance.md`: masalah, hasil yang diharapkan, pengguna, scope, batasan, metrik sukses.

**Keputusan**
- Skenario: data center kampus/instansi. Alasan: realistis, bisa diobservasi langsung, tanpa kompleksitas penyewa seperti colocation.
- Pengembangan dikerjakan satu orang bersama AI; anggota lain mengikuti lewat devlog ini. Pembagian peran saat presentasi.
- Impact analysis MVP: satu lompatan (perangkat yang terhubung langsung lewat kabel).
- Pengingat maintenance MVP: notifikasi di aplikasi; email menyusul.
- Metode: AI-Native SDLC, dijelaskan secara profesional di laporan.

**Berikutnya**
- Menulis PRD: user stories dan acceptance criteria (dasar test case blackbox).

---

## Sesi 1: Riset domain dan perumusan arah (sebelum Tahap Plan)

**Dikerjakan**
- Mempelajari dasar data center: rak dan satuan U, perangkat, jalur listrik/jaringan/pendingin, standar (Tier, TIA-942, TIA-606).
- Mempelajari NetBox sebagai referensi: Site/Location, Rack, Device Type, Device, Interface, Cable, IPAM.
- Membandingkan NetBox dengan syarat topik: rak, server, dan kabel tercakup; **jadwal maintenance tidak ada** → menjadi pembeda proyek.

**Keputusan**
- Membangun web sendiri yang terinspirasi NetBox, ditambah modul maintenance, siklus hidup aset, dashboard, role, dan audit log.
- Nilai tambah: QR code label aset dan impact analysis.
- Stack: Next.js, Drizzle ORM, Neon Postgres, Vercel (Vercel Cron untuk pengingat).
- Testing: Vitest (unit), React Testing Library (komponen), PGlite/Neon branch (integrasi), Playwright (E2E = blackbox testing otomatis).

**Referensi**
- [`rangkuman-diskusi-proyek-dcim.md`](rangkuman-diskusi-proyek-dcim.md) untuk penjelasan lengkap.