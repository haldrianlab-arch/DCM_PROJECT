# PR 13: Dashboard

Rencana ini ditulis di plan mode dan ikut di-commit setelah disetujui. **Keputusan tim (1 Jan 2027): P1 = A, P2 = A, P3 = tanpa seed preview dan tanpa seed produksi; P4 (warna tabel) = B, ikut PR 13.**

| | |
|---|---|
| Branch | `feat/13-dashboard` dari `main` (`a2eb9e1`, PR #26) |
| Judul PR | `PR 13: Dashboard (ringkasan status, peta room, perlu perhatian, garansi)` |
| Acuan | tech.md T14 (status Maintenance diturunkan), §3, §15 baris 13; PRD US-DASH-01 AC1-AC3, BR-04 (utilisasi per sisi), BR-10 (terlambat), BR-19 (estimasi daya), NFR-02 (dashboard dioptimalkan HP), §5 matriks; design.md §5.2, §6.4 (database kosong), HAL-02, KOM-34, HAL-08 (filter), HAL-13 (filter); wireframe `docs/wireframes/01-umum.md` HAL-02 |

## Konteks dan tujuan

PR 13 adalah kebutuhan Must terakhir. Setelah merge, rilis R2 lengkap (tech.md §15). Halaman `/dashboard` saat ini masih berisi teks sementara dari PR 2, padahal menjadi halaman awal Admin dan Viewer (design.md §5.2).

Yang sudah ada dan dipakai ulang:
- `getLocationTree` (PR 4): site → room → rack dengan utilisasi U per sisi (BR-04), estimasi daya (BR-19), dan device tanpa rack per room. Status efektif Maintenance (T14) sudah dihitung di sana.
- Filter daftar lewat URL: HAL-08 `?status=`, `?rack=none`, `?room=`, `?warranty=soon|expired`; HAL-13 `?overdue=1`.
- Warna device function (`lib/function-colors.ts`), lencana status device dan WO, lencana Terlambat, lencana garansi.

Yang dibangun (HAL-02):
1. **Ringkasan device per status**: *Aktif 18 · Maintenance 1 · Stok 2 · Pensiun 1*. Setiap lencana membuka HAL-08 terfilter.
2. **Peta room (KOM-34)**: satu room sekaligus, dengan pemilih site (bila lebih dari satu) dan chip room (bila lebih dari satu). Setiap rack tampil sebagai kolom elevation mini dengan nama, utilisasi, dan estimasi daya (*"21% · 3,4 kW"*); klik membuka HAL-07. Di bawahnya baris "Tanpa rack" (klik membuka HAL-10). Mengganti room tidak memuat ulang halaman dan tinggi dashboard tidak berubah. Room terakhir diingat browser.
3. **Perlu perhatian**: WO terlambat, lalu WO dengan tenggat 7 hari ke depan; maksimal 8 item, "Lihat semua". Setiap item membuka HAL-15.
4. **Garansi**: device dengan garansi habis atau habis dalam 30 hari; maksimal 8 item, "Lihat semua". Setiap item membuka HAL-10.
5. **Database kosong**: langkah awal (site → room → rack → katalog → device) menggantikan seluruh isi (design.md §6.4).
6. **HP 375 px** (NFR-02): urutan Perlu perhatian, ringkasan status, peta room (chip dan rack digeser ke samping), Garansi.

## AC dan aturan yang dicakup

| AC/aturan | Isi singkat | Tes |
|---|---|---|
| US-DASH-01 AC1 | Jumlah device per status; utilisasi dan estimasi daya setiap rack; device tanpa rack per room; WO tenggat 7 hari; WO terlambat; garansi habis atau habis dalam 30 hari | Integrasi terhadap data demo (angka pasti); unit untuk pengelompokan dan batas tanggal |
| US-DASH-01 AC2 | Setiap angka atau item dapat diklik ke daftar atau detail | E2E: lencana status → HAL-08 terfilter; rack → HAL-07; item WO → HAL-15; item garansi → HAL-10; "Lihat semua" (P1) |
| US-DASH-01 AC3 | Peta rack satu room sekaligus; ganti room dan site tanpa meninggalkan dashboard | E2E: chip Gedung B → *"Belum ada rack di room ini."*, URL tetap `/dashboard`; dimuat ulang tetap Gedung B |
| T14, BR-11 | Maintenance dihitung dari WO Dikerjakan, bukan kolom | Integrasi: demo srv-db-01 (WO-0010 Dikerjakan) terhitung Maintenance, bukan Aktif |
| BR-10 | Terlambat = tenggat sebelum hari ini dan WO belum tertutup | Unit: hari tenggat itu sendiri belum terlambat |
| BR-04, BR-19 | Utilisasi per sisi, estimasi daya dari model | Dipakai ulang dari PR 4 (sudah teruji); integrasi memeriksa angka RK-A01 di peta |
| design.md §6.4 | Database kosong → langkah awal | Unit: langkah yang sudah selesai dicentang, langkah berikutnya aktif |
| NFR-02 | Dashboard dioptimalkan untuk HP | E2E proyek HP: urutan bagian, peta dapat digeser |

Status device termasuk **area rawan** PRD §11. PR ini hanya membaca status (tidak mengubahnya), tetapi hitungan Maintenance tetap dites.

## Pertanyaan terbuka

**P1. Tujuan "Lihat semua".** design.md HAL-02 menulis "Lihat semua" ke HAL-13 **terfilter**. Masalahnya, HAL-13 baru punya filter "Hanya yang terlambat", belum ada "tenggat 7 hari ke depan". Filter garansi HAL-08 juga hanya bisa memilih satu: "Segera habis" atau "Habis".
- **A. Tambah satu nilai filter di masing-masing daftar (rekomendasi).**
  - HAL-13, filter Tenggat: *"7 hari ke depan"* (`?due=week`; "Hanya yang terlambat" pindah dari `?overdue=1` ke `?due=overdue` karena keduanya satu filter) = WO terbuka dengan tenggat paling lambat 7 hari lagi, termasuk yang terlambat. Isinya sama persis dengan Perlu perhatian, hanya tanpa batas 8.
  - HAL-08, filter Garansi: *"Habis atau segera habis"* (`?warranty=attention`).
  - Kelebihan: setiap "Lihat semua" membuka daftar yang isinya sama dengan kotaknya (AC2 terpenuhi persis); filter ini juga berguna di luar dashboard. Kekurangan: design.md HAL-08 dan HAL-13 berubah sedikit; dua kasus tes query tambahan.
- **B. Tanpa filter baru.** "Lihat semua" WO membuka HAL-13 tanpa filter (urutan bawaan sudah menaruh WO terlambat dan tenggat terdekat paling atas), dan judul kecil "Terlambat" membuka `?overdue=1`. Garansi diberi dua tautan: "Habis" (`?warranty=expired`) dan "Segera habis" (`?warranty=soon`). Kelebihan: HAL-08 dan HAL-13 tidak berubah. Kekurangan: daftar WO juga berisi WO yang tenggatnya jauh dan WO tertutup, jadi tidak persis "terfilter" seperti tulisan design.md.

**P2. Isi Perlu perhatian untuk Teknisi.** Dashboard untuk semua peran, tetapi Teknisi sudah punya Tugas saya (HAL-03) berisi WO miliknya.
- **A. Sama untuk semua peran: semua WO (rekomendasi).** US-DASH-01 berbunyi "ringkasan kondisi ruang server", jadi dashboard menggambarkan ruang server, bukan tugas pribadi. Teknisi tetap melihat WO miliknya di Tugas saya. Kelebihan: satu query, satu tampilan, mudah dijelaskan. Kekurangan: Teknisi melihat WO teknisi lain (tidak rahasia; matriks PRD §5 mengizinkan semua peran melihat data maintenance).
- **B. Teknisi hanya melihat WO miliknya.** Kelebihan: lebih personal. Kekurangan: dobel dengan Tugas saya; angka dashboard berbeda antarpengguna sehingga membingungkan saat demo.

**P3. Data demo dan seed (CLAUDE.md langkah 2).** PR 13 **tidak mengubah data demo** dan tanpa migrasi. Dashboard hanya membaca data yang sudah ada: 35 device, 4 rack di Gedung A, Gedung B tanpa rack, 16 WO (termasuk WO-0010 terlambat), dan garansi relatif terhadap tanggal seed.
- **Dev:** `resetDemoData` oleh tes seperti biasa.
- **Preview: tidak di-seed (rekomendasi).** Database preview disalin dari produksi (data PR 11 yang di-seed 1 Jan 2027, ditambah apa pun yang dibuat cron produksi sejak itu). Connection string branch preview tidak diminta.
- **Produksi setelah merge: tidak di-seed ulang (rekomendasi).** Seed ulang hanya akan menghapus WO dan notifikasi buatan cron produksi.

Setujui bila setuju: tanpa seed preview dan tanpa seed produksi untuk PR 13.

**P4. Warna tabel (ditanyakan tim saat meninjau rencana).** Tim menilai semua tabel terlalu polos (baris putih saja). Pilihan: A kepala kolom `canvas` saja (token yang belum diterapkan); **B kepala kolom `muted` + baris genap `canvas` (zebra) + baris disorot `muted` (dipilih)**; C seperti B dengan kepala kolom `air-soft` (melanggar aturan satu aksen); D latar halaman `muted`. Karena semua daftar memakai satu DataTable, perubahan cukup di satu tempat (`components/ui/table-styles.ts`) dan berlaku di DataTable, tabel audit log, perbandingan audit, dan tabel rack di pohon lokasi. Deskripsi token `canvas` dan `muted` di `tokens.json` dan design-system README disesuaikan (nilainya tetap).

## Keputusan tanpa pertanyaan (ruang yang diberi dokumen; koreksi bila tidak setuju)

- **Satu query dashboard, satu kali baca.** `getDashboard(db, today)` di `server/queries/dashboard.ts` menjalankan bagian-bagiannya bersamaan (`Promise.all`): jumlah per status efektif, peta semua room (memakai ulang `locatedDevices` dan ringkasan rack PR 4), WO perlu perhatian, dan garansi. Karena query dari laptop ke Neon sekitar 240 ms, semua room dimuat sekaligus (data kampus kecil: puluhan rack), sehingga ganti room seketika tanpa permintaan ke server.
- **Room yang diingat disimpan di cookie** `sirama-room` (di browser, sesuai design.md "diingat di browser"), bukan `localStorage`. Server langsung merender room yang benar, jadi tidak ada kedipan dari room bawaan ke room tersimpan. Cookie tidak valid (room sudah dihapus) → room dengan rack terbanyak (design.md KOM-34); sama banyak → urut nama. Mengganti site memilih room pertama menurut aturan yang sama di site itu.
- **Elevation mini (KOM-34)**: satu kolom sempit per rack, setiap U dibagi dua (kiri = depan, kanan = belakang) dan diwarnai warna device function. Device full-depth mengisi kedua paruh. Tooltip dan teks pembaca layar berisi nama rack, utilisasi, dan estimasi daya; nama device tidak ditulis di kolom karena terlalu sempit. Tinggi satu U sekitar 3 px, sehingga rack 42U sekitar 126 px. Fungsi pembaginya murni di `domain/dashboard.ts` dan dites unit.
- **Estimasi daya di peta ditulis kW satu desimal** (*"3,4 kW"*) sesuai contoh design.md KOM-34 karena kolomnya sempit. Halaman lain tetap W (*"5.250 W"*). Fungsi baru `formatKilowatt` di `lib/format.ts`.
- **Perlu perhatian:** WO Terjadwal atau Dikerjakan dengan tenggat paling lambat hari ini + 7 (WIB, `domain/dates.ts`). Dua judul kecil: **Terlambat** (tenggat sebelum hari ini, BR-10), lalu **Tenggat 7 hari ke depan** (hari ini sampai 7 hari lagi). Urut tenggat terdekat, total paling banyak 8 item. Item berisi nomor WO, judul, lencana status (dan Terlambat), tenggat, dan teknisi (*"Belum ada teknisi"* miring), seperti wireframe. Kosong: *"Tidak ada WO terlambat atau bertenggat 7 hari ke depan."*
- **Garansi:** aturan sama dengan filter HAL-08 (`warrantyState`, 30 hari), semua status device. Habis dulu (paling lama habis di atas), lalu segera habis (paling dekat dulu), paling banyak 8. Item berisi nama device, tanggal akhir garansi, dan lencana. Kosong: *"Tidak ada garansi yang habis atau habis dalam 30 hari."*
- **Ringkasan status:** empat lencana selalu tampil, termasuk yang jumlahnya 0, agar posisinya tetap. Klik → `/devices?status=<status>`.
- **Database kosong** = belum ada device sama sekali. Langkah yang sudah ada datanya dicentang (misalnya site sudah ada). Tombol aksi hanya untuk Admin (design.md §6.4 "hanya untuk peran yang berhak"); Teknisi dan Viewer melihat kalimat *"Data ruang server belum diisi. Admin mulai dari mencatat lokasi dan katalog."* Tombol membuka halaman yang sudah ada: Lokasi (site, room, rack lewat modal), Katalog (manufacturer, device function, model), dan Tambah device.
- **Teks judul bagian:** "Device per status", "Peta room", "Perlu perhatian", "Garansi" (wireframe).
- **Tanpa paket baru**, tanpa migrasi, tanpa environment variable baru.

## Berkas

**Baru**
- `src/domain/dashboard.ts`: pengelompokan Perlu perhatian, urutan garansi, pilihan room bawaan, sel elevation mini, langkah awal. Murni.
- `src/server/queries/dashboard.ts`: `getDashboard(db, today)`.
- `src/components/sirama/room-map.tsx` (KOM-34, komponen klien: pemilih site, chip room, kolom rack, baris Tanpa rack, cookie).
- `src/components/sirama/rack-mini.tsx` (kolom elevation mini).
- `src/components/sirama/dashboard-sections.tsx` (ringkasan status, Perlu perhatian, Garansi, langkah awal).
- Tes: `tests/unit/dashboard.test.ts`, `tests/integration/dashboard-queries.test.ts`, `tests/e2e/dashboard.spec.ts`.

**Diubah**
- `src/app/(app)/dashboard/page.tsx`: isi HAL-02 (desktop dan urutan HP).
- `src/server/queries/locations.ts`: `locatedDevices` dan ringkasan rack diekspor untuk dipakai ulang (perilaku HAL-06 tetap).
- `src/lib/format.ts`: `formatKilowatt`.
- P1 = A: `src/server/queries/work-orders.ts` dan `src/app/(app)/work-orders/page.tsx` (filter `?due=week`), `src/server/queries/devices.ts` dan `src/app/(app)/devices/page.tsx` (filter `?warranty=attention`), beserta tesnya.
- `tests/unit/format.test.ts` (kW).

**Dokumen**
- `specs/design.md` v0.19: HAL-02 bagian PR 13 (teks kosong, isi item, urutan, langkah awal untuk non-Admin), KOM-34 (cookie, pembagian U depan/belakang, kW), dan bila P1 = A filter HAL-08 dan HAL-13.
- `specs/tech.md` v0.16: §3 (`dashboard.ts` domain dan query), catatan query dashboard. PRD tidak berubah.
- `docs/penjelasan/pr-13-dashboard.md`, `docs/penjelasan/README.md`, `specs/README.md`, `DOKUMEN.md`, `docs/devlog.md`, `README.md`.

## Tes

Perkiraan: sekitar 20 unit, 8 integrasi, 4 skenario E2E (8 run desktop + HP). Angka pasti dihitung dari diff saat PR dibuka.

**Unit** (`dashboard.test.ts`, `format.test.ts`)
- Perlu perhatian: terlambat vs 7 hari ke depan (kemarin, hari ini, +7, +8), WO tertutup tidak ikut, urutan, batas 8 dibagi ke dua kelompok, jumlah total untuk "Lihat semua".
- Garansi: habis dulu lalu segera habis, urutan di dalam kelompok, batas 8.
- Room bawaan: cookie valid, cookie room terhapus, tanpa cookie → rack terbanyak, seri → nama; ganti site.
- Sel elevation mini: half-depth depan saja, belakang saja, full-depth kedua paruh, device 0U dan tanpa posisi tidak digambar, rack kosong.
- Langkah awal: semua kosong, sebagian terisi, langkah aktif.
- `formatKilowatt`: 3400 → "3,4 kW", 0 → "0 kW", 12500 → "12,5 kW".

**Integrasi** (`dashboard-queries.test.ts`, terhadap data demo setelah `resetDemoData`)
- Jumlah per status sama dengan HAL-08 per status; srv-db-01 terhitung Maintenance (T14).
- Peta: Kampus Utama, Gedung A 4 rack dengan utilisasi dan daya yang sama dengan HAL-06, device tanpa rack Gedung A (ups, crac), Gedung B tanpa rack.
- Perlu perhatian: WO-0010 di Terlambat; WO tenggat 7 hari ke depan sesuai data demo; WO tertutup tidak ikut.
- Garansi: device demo yang habis dan segera habis.
- P1 = A: filter `?due=week` dan `?warranty=attention` berisi item yang sama dengan kotak dashboard (tanpa batas 8).

**E2E** (`dashboard.spec.ts`, desktop dan HP; data demo hanya dibaca, angka tidak dibandingkan persis karena worker lain menambah device uji bersamaan)
1. AC2: Andi membuka Dashboard; lencana Aktif membuka `/devices?status=active`; rack RK-A01 di peta membuka HAL-07.
2. AC3: chip Gedung B → *"Belum ada rack di room ini."*, URL tetap `/dashboard`; dimuat ulang tetap Gedung B; kembali ke Gedung A.
3. AC2: item WO-0010 di Perlu perhatian membuka HAL-15; "Lihat semua" membuka HAL-13 terfilter; item garansi membuka HAL-10.
4. Viewer (Sari) melihat dashboard yang sama; di HP urutan bagian Perlu perhatian → status → peta → Garansi dan rack dapat digeser.

Langkah awal (database kosong) tidak dites E2E karena database dev dipakai bersama tes lain; dites unit (logika langkah).

## Cara meninjau di preview

1. Masuk sebagai Andi: halaman awal Dashboard. Cocokkan lencana status dengan daftar Device (klik lencana).
2. Peta room: Gedung A menampilkan 4 rack dengan persentase dan kW; klik sebuah rack → detail rack. Klik chip Gedung B → *"Belum ada rack di room ini."*; muat ulang halaman → tetap Gedung B.
3. Perlu perhatian: WO-0010 di Terlambat; klik item → detail WO; "Lihat semua" → daftar WO terfilter.
4. Garansi: klik item → detail device; "Lihat semua" → daftar device terfilter.
5. Buka di HP (atau lebar 375 px): urutan bagian sesuai HAL-02 versi HP; rack digeser ke samping.
6. Masuk sebagai Rina (Teknisi) dan Sari (Viewer): dashboard sama (P2).
