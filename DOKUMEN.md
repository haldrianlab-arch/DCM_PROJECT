# Indeks dokumen SIRAMA

Daftar semua dokumen di repo ini, per folder, beserta isinya, kapan harus diperbarui, dan keadaannya saat ini. Gunanya agar tidak ada dokumen yang terlupa: sebelum presentasi, menyusun laporan, atau menutup sebuah PR, baca kolom **Keadaan** dan cek baris bertanda **Perlu dicek**.

- **Dijaga otomatis.** Tes `tests/unit/document-index.test.ts` gagal bila ada berkas `.md` baru yang belum dicatat di sini, atau bila berkas yang dicatat sudah tidak ada. Jadi setiap dokumen baru wajib ditambahkan ke indeks ini.
- **Tanggal** = perubahan terakhir menurut git saat indeks ini terakhir ditinjau. Untuk tanggal terkini: `git log -1 --format=%as -- <berkas>`.
- **Urutan kebenaran** bila dokumen bertentangan (CLAUDE.md): PRD (perilaku) → design.md (tampilan) → tech.md (implementasi). `tokens.json` mengalahkan angka di design.md §4. Dokumen lain hanya turunan atau catatan.

Terakhir ditinjau: 21 Des 2026 (sesi 21, PR 9).

---

## Root

| Berkas       | Isi                                                                                                             | Diperbarui saat                                                             | Keadaan                                                        |
| ------------ | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `README.md`  | Pintu masuk repo: apa itu SIRAMA, tabel tahap AI-Native SDLC (Plan → Maintain) dan statusnya, struktur folder   | Versi spec berubah, folder baru, setelah merge PR (baris Build)             | 16 Des 2026, terkini (PR 8 selesai)                            |
| `CLAUDE.md`  | Aturan kerja Claude Code: sumber kebenaran, alur 8 langkah per PR, dokumen yang dirawat, aturan kode, perintah  | Ada perintah, aturan, atau pelajaran baru                                   | 4 Des 2026, terkini (tes per berkas, evidence sekali di akhir) |
| `AGENTS.md`  | Pengingat otomatis dari Next.js: baca dokumentasi di `node_modules/next/dist/docs/` sebelum memakai API Next.js | Ditulis ulang otomatis oleh `next dev`; jangan diubah manual                | 10 Nov 2026, otomatis                                          |
| `DOKUMEN.md` | Indeks ini                                                                                                      | Ada dokumen baru, dipindah, atau dihapus; dan saat meninjau keadaan dokumen | 21 Des 2026 (PR 9)                                             |

## `intent/` (tahap Plan)

| Berkas                        | Isi                                                                                                                   | Diperbarui saat                           | Keadaan                                                              |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | -------------------------------------------------------------------- |
| `intent/asset-maintenance.md` | Intent proyek (satu halaman): masalah, hasil yang diinginkan, user, scope, batasan, tolok ukur sukses, keputusan awal | Tidak lagi; detailnya sudah pindah ke PRD | 8 Nov 2026. Arsip; status di dalamnya masih "draft, menunggu review" |

## `specs/` (tahap Design, sumber kebenaran)

| Berkas                          | Isi                                                                                                                                                                                   | Diperbarui saat                                     | Keadaan                                                                                                                                   |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `specs/README.md`               | Indeks spesifikasi: peran PRD, design.md, design system, tech.md beserta versinya                                                                                                     | Versi salah satu spec berubah                       | 21 Des 2026, terkini (PRD v0.14, design v0.14, tech v0.11)                                                                                |
| `specs/PRD.md`                  | **Apa yang dibangun:** user story dan AC, aturan bisnis BR-01 s.d. BR-22, NFR, hak akses, MoSCoW, rencana rilis, Lampiran A (data demo), B (riwayat keputusan), C (field per entitas) | Perilaku diputuskan berubah (tanya tim dulu)        | v0.14, 21 Des 2026 (catatan US-MP-01: aturan ubah, tenggat, aktifkan kembali; rincian 19 maintenance plan demo)                           |
| `specs/design.md`               | **Bagaimana user mengalaminya:** prinsip, identitas visual, sitemap, pola, template TPL, komponen KOM, halaman HAL, modal MOD, teks UI                                                | Tampilan diputuskan berubah (tanya tim dulu)        | v0.14, 21 Des 2026 (maintenance plan HAL-16 s.d. HAL-18, KOM-38, MOD-06, tab Maintenance)                                                 |
| `specs/tech.md`                 | **Bagaimana dibangun:** keputusan teknis T1-T17, stack, struktur kode, skema database, algoritma, auth, pola server action, cron, pengujian, lingkungan, urutan PR, risiko            | Keputusan teknis baru atau berubah (naikkan versi)  | v0.11, 21 Des 2026 (keputusan PR 9: aturan plan, `resumeDue`, kunci device → plan, seed plan)                                             |
| `specs/design-system/README.md` | Salinan aturan design system dari Claude Design: bahasa dan teks, warna, tipografi, ikon, bentuk, keadaan komponen, aksesibilitas, logo                                               | Design system di Claude Design diubah (salin ulang) | 4 Des 2026. Salinan dari Claude Design, ditambah warna cable (PR 7). **Perlu dicek:** token `cable-*` belum ada di artifact Claude Design |

## `plans/` (tahap Build, rencana per PR)

| Berkas                             | Isi                                                                                                                        | Diperbarui saat                                 | Keadaan            |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ------------------ |
| `plans/01-fondasi.md`              | Rencana PR 1: Next.js, token, Drizzle + Neon, tes, CI                                                                      | Hanya di awal PR (plan mode); setelah itu arsip | 10 Nov 2026, arsip |
| `plans/02-auth.md`                 | Rencana PR 2: Better Auth, peran, layout, CI Neon                                                                          | Sama                                            | 24 Nov 2026, arsip |
| `plans/03-skema-seed.md`           | Rencana PR 3: skema lengkap, counter, audit log, seed lokasi                                                               | Sama                                            | 3 Des 2026, arsip  |
| `plans/04-lokasi-rack.md`          | Rencana PR 4: halaman Lokasi dan Detail rack, elevation, server action pertama                                             | Sama                                            | 3 Des 2026, arsip  |
| `plans/05-katalog.md`              | Rencana PR 5: manufacturer, device function, model + port template, seed katalog                                           | Sama                                            | 3 Des 2026, arsip  |
| `plans/06-device.md`               | Rencana PR 6: daftar, form dengan pratinjau posisi, detail, status, hapus device; seed 34 device                           | Sama                                            | 4 Des 2026, arsip  |
| `plans/07-cable.md`                | Rencana PR 7: cable (daftar, form, lepas), panel dampak berantai, seed 46 cable                                            | Sama                                            | 4 Des 2026, arsip  |
| `plans/08-user-pencarian-audit.md` | Rencana PR 8: kelola user, pencarian global (Ctrl K) dan HAL-04, audit log dan riwayat device                              | Sama                                            | 16 Des 2026, arsip |
| `plans/09-maintenance-plan.md`     | Rencana PR 9: daftar, form dengan panel dampak dan checklist, detail, aktif/nonaktif, hapus maintenance plan; seed 19 plan | Sama                                            | 21 Des 2026, arsip |

## `docs/` (catatan proses dan bahan presentasi)

| Berkas                                  | Isi                                                                                                                             | Diperbarui saat               | Keadaan                                                                                                                   |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `docs/devlog.md`                        | Jurnal setiap sesi kerja (terbaru di atas): yang dikerjakan, keputusan, temuan, langkah berikutnya, dan baris "Status saat ini" | Setiap sesi dan setelah merge | 21 Des 2026, sesi 21 (PR 9 dikerjakan)                                                                                    |
| `docs/rangkuman-diskusi-proyek-dcim.md` | Rangkuman diskusi awal: belajar domain data center dan NetBox, pemilihan scope, metode AI-Native SDLC                           | Tidak lagi                    | 4 Okt 2026, arsip (sebelum tahap Plan)                                                                                    |
| `docs/claude-design-brief.md`           | Prompt dan langkah membuat design system dan mockup di Claude Design, serta yang diperiksa di setiap layar                      | Mockup dibuat ulang           | 11 Okt 2026. **Perlu dicek** bila mockup dibuat ulang: belum menyebut impact analysis berantai dan uplink (PRD v0.6-v0.7) |
| `docs/demo-script.md`                   | Naskah demo live sekitar 7 menit: persiapan, adegan per peran, cadangan bila ada kendala                                        | Menjelang demo UTS/UAS        | 8 Okt 2026, draf. **Perlu dicek** menjelang demo: belum menyebut impact analysis berantai, uplink, dan room Gedung B      |

### `docs/penjelasan/` (bahasa presentasi untuk tim)

| Berkas                                          | Isi                                                                                                                                        | Diperbarui saat                    | Keadaan                                               |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------- | ----------------------------------------------------- |
| `docs/penjelasan/README.md`                     | Indeks dokumen penjelasan                                                                                                                  | Ada penjelasan PR baru             | 21 Des 2026, terkini (PR 9)                           |
| `docs/penjelasan/pr-01-fondasi.md`              | Penjelasan PR 1: tujuan, yang dibangun, keputusan, masalah, pengujian, letak kode, pertanyaan dosen                                        | Setiap PR, sebelum dibuka          | 24 Nov 2026                                           |
| `docs/penjelasan/pr-02-auth.md`                 | Penjelasan PR 2: login, peran, empat lapis hak akses, database per preview                                                                 | Sama                               | 3 Des 2026 (letak berkas skema diperbarui)            |
| `docs/penjelasan/pr-03-skema-seed.md`           | Penjelasan PR 3: diagram relasi tabel, aturan penjaga di database, nomor berurutan, audit log, seed                                        | Sama                               | 3 Des 2026                                            |
| `docs/penjelasan/pr-04-lokasi-rack.md`          | Penjelasan PR 4: alur satu server action, elevation, U terpakai per sisi, pindah induk, hapus yang ditolak, pengujian tanpa form device    | Sama                               | 3 Des 2026                                            |
| `docs/penjelasan/pr-05-katalog.md`              | Penjelasan PR 5: katalog sebagai cetakan device, pola rentang port, kunci spesifikasi model, tabel daftar dengan parameter URL, jeda video | Sama                               | 3 Des 2026                                            |
| `docs/penjelasan/pr-06-device.md`               | Penjelasan PR 6: device dari model, pratinjau posisi rack, status beserta dampaknya, hapus vs pensiun, seed 34 device                      | Sama                               | 4 Des 2026                                            |
| `docs/penjelasan/pr-07-cable.md`                | Penjelasan PR 7: aturan sambung cable, arah cable daya, panel dampak berantai dan jalur cadangan, seed 46 cable                            | Sama                               | 4 Des 2026                                            |
| `docs/penjelasan/pr-08-user-pencarian-audit.md` | Penjelasan PR 8: kelola user dalam satu transaksi bersama audit, aturan akun sendiri, pencarian Ctrl K, audit log dan rentang tanggal WIB  | Sama                               | 16 Des 2026                                           |
| `docs/penjelasan/pr-09-maintenance-plan.md`     | Penjelasan PR 9: teknisi bawaan BR-12, aturan ubah dan tenggat, aktifkan kembali dengan tenggat dimajukan, hapus ditolak bila punya WO     | Sama                               | 21 Des 2026                                           |
| `docs/penjelasan/environment-variable.md`       | Setiap environment variable: tempat penyimpanan (laptop, Vercel, GitHub), asal nilainya, nilai mana yang harus sama, penanganan bila salah | Ada variabel env baru atau berubah | 4 Des 2026, terkini (CI gagal 422: kuota branch Neon) |

### `docs/testing/` (bukti testing, dibuat otomatis)

| Berkas                   | Isi                                                                                                                                     | Diperbarui saat                                              | Keadaan                                  |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ---------------------------------------- |
| `docs/testing/README.md` | Hasil semua pemeriksaan, tabel setiap tes unit, integrasi, dan E2E beserta AC dan PR asalnya, daftar video. Bahan tabel blackbox Bab IV | `pnpm test:evidence` sebelum PR dibuka; jangan diubah manual | 16 Des 2026 (PR 8, dibuat setelah merge) |

Video E2E ada di `docs/testing/e2e/` (`.webm`, satu per skenario per ukuran layar), ikut ditulis ulang oleh `pnpm test:evidence`.

### `docs/diagrams/` (deliverable perancangan)

| Berkas                       | Isi                                                                                                                                                            | Diperbarui saat     | Keadaan                                                                                                                                             |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/diagrams/README.md`    | Diagram use case (gambar) dan cara merender ulang `use-case.puml`                                                                                              | Use case berubah    | 5 Okt 2026                                                                                                                                          |
| `docs/diagrams/flowchart.md` | Flowchart sistem (Mermaid), enam alur: F1 login, F2 memasang device ke rack, F3 menyambung cable, F4 jadwal otomatis harian, F5 mengerjakan WO, F6 memindai QR | Alur di PRD berubah | 11 Okt 2026, diturunkan dari PRD v0.4. **Perlu dicek** sebelum dipakai di laporan: belum memuat impact analysis berantai dan uplink (PRD v0.6-v0.7) |

Berkas pendukung: `use-case.puml` (sumber), `use-case.png` (hasil render).

### `docs/wireframes/` (sketsa ASCII, internal tim, bukan sumber kebenaran)

| Berkas                                | Isi                                                                                                      | Diperbarui saat            | Keadaan                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `docs/wireframes/README.md`           | Aturan memakai wireframe (bukan sumber kebenaran, jangan dilampirkan ke Claude Design) dan daftar berkas | Jarang                     | 11 Okt 2026, diturunkan dari design.md v0.4                                                                                                                                                                                                                                                                                                                                                                              |
| `docs/wireframes/00-kerangka.md`      | Kerangka desktop dan HP, pola umum, HAL-29, HAL-30                                                       | Bila tim ingin sketsa baru | 11 Okt 2026                                                                                                                                                                                                                                                                                                                                                                                                              |
| `docs/wireframes/01-umum.md`          | HAL-01 login s.d. HAL-05 notifikasi, termasuk dashboard dan Tugas saya                                   | Sama                       | 11 Okt 2026                                                                                                                                                                                                                                                                                                                                                                                                              |
| `docs/wireframes/02-inventaris.md`    | Lokasi, rack dan elevation, device, cable (HAL-06 s.d. HAL-12)                                           | Sama                       | 4 Des 2026: angka RK-A01 s.d. RK-A04, posisi elevation, daftar device, dan contoh form disamakan dengan seed PR 6 (4.300 / 5.000 W, 5,5U per sisi). Tab Port & cable, panel dampak (berantai, ups-01), HAL-11, dan HAL-12 disamakan dengan seed cable PR 7. Pratinjau HAL-09 dan lokasi HAL-10 masih elevation mini satu sisi (design.md v0.11: dua sisi). 16 Des 2026: catatan tab dan blok Riwayat khusus Admin (PR 8) |
| `docs/wireframes/03-maintenance.md`   | Work order, maintenance plan, kalender (HAL-13 s.d. HAL-19, MOD-07, MOD-08)                              | Sama                       | 4 Des 2026: panel dampak sw-tor-02 dan ups-01 disamakan dengan seed cable PR 7 (berantai). 21 Des 2026: catatan mode ubah HAL-17 (PR 9). Urutan baris HAL-16 di wireframe belum mengikuti urutan aplikasi (aktif dulu, tenggat terdekat)                                                                                                                                                                                 |
| `docs/wireframes/04-katalog-admin.md` | Katalog, user, akun saya, audit log, cetak label (HAL-20 s.d. HAL-28, HAL-31)                            | Sama                       | 11 Okt 2026. Editor port template belum punya kolom Uplink (design.md v0.6). **Perlu dicek:** daftar manufacturer menyebut HPE, sedangkan katalog demo (PRD Lampiran A v0.10) tidak memakai HPE                                                                                                                                                                                                                          |
| `docs/wireframes/05-dialog.md`        | Semua varian dialog konfirmasi MOD-06                                                                    | Sama                       | 11 Okt 2026. 21 Des 2026: catatan teks dialog maintenance plan (PR 9)                                                                                                                                                                                                                                                                                                                                                    |

Selisih wireframe dengan design.md tidak perlu diperbaiki: yang berlaku selalu design.md.

### `docs/laporan/` (laporan mata kuliah)

| Berkas                                     | Isi                                                                                                                | Diperbarui saat       | Keadaan                                                                          |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ | --------------------- | -------------------------------------------------------------------------------- |
| `docs/laporan/laporan-bab1-bab2.md`        | Laporan Bab I (pendahuluan) dan Bab II (landasan teori, standar, metode, studi terkait)                            | Saat menyusun laporan | 10 Nov 2026. Bab III dan IV belum ada                                            |
| `docs/laporan/review-laporan-bab1-bab2.md` | Hasil review Bab I-II dari beberapa sudut pandang (dosen, praktisi, pengelola TI) dan daftar revisi yang diusulkan | Saat merevisi laporan | 8 Nov 2026. **Perlu dicek:** apakah usulan revisinya sudah diterapkan ke laporan |

Berkas pendukung: `Laporan_SIRAMA_Bab1-2.docx` (versi Word untuk dikumpulkan).

---

## Berkas non-markdown yang juga dokumen

| Berkas                                        | Isi                                                                                                  |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `specs/design-system/tokens.json`             | Token warna, huruf, dan ukuran; sumber variabel CSS di `globals.css`                                 |
| `docs/diagrams/use-case.puml`, `use-case.png` | Diagram use case                                                                                     |
| `docs/laporan/Laporan_SIRAMA_Bab1-2.docx`     | Laporan Bab I-II versi Word                                                                          |
| `.env.example`                                | Daftar environment variable tanpa nilai (penjelasannya di `docs/penjelasan/environment-variable.md`) |
| `db/migrations/*.sql`                         | Riwayat perubahan struktur database, ikut ditinjau di setiap PR                                      |

## Daftar yang perlu dicek

Ringkasan baris bertanda **Perlu dicek** di atas, agar mudah dikerjakan:

1. `docs/diagrams/flowchart.md`: perbarui ke PRD v0.8 sebelum dipakai di laporan.
2. `docs/demo-script.md`: perbarui menjelang demo (impact analysis berantai, uplink, Gedung B).
3. `docs/claude-design-brief.md`: perbarui hanya bila mockup dibuat ulang.
4. `docs/laporan/review-laporan-bab1-bab2.md`: pastikan usulan revisi sudah masuk ke laporan.
5. `docs/wireframes/04-katalog-admin.md`: HPE di daftar manufacturer tidak ada di katalog demo (PRD Lampiran A menang; cukup dicatat bila wireframe dipakai di laporan).
6. `specs/design-system/`: 8 token `cable-*` (PR 7) ditambahkan di repo; salin juga ke artifact design system di Claude Design bila mockup akan dibuat ulang, agar salinan dan sumbernya sama.
