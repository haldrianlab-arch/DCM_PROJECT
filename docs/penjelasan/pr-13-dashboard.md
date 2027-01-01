# Penjelasan PR 13: Dashboard

Dokumen ini untuk tim (Haldrian, Calvin, Christian) agar bisa memahami dan menjelaskan PR 13 ke dosen. Detail teknis lengkap ada di [`plans/13-dashboard.md`](../../plans/13-dashboard.md), keputusan di [`docs/devlog.md`](../devlog.md) sesi 28, dan bukti testing di [`docs/testing/`](../testing/README.md) (baris bertanda **PR 13**).

---

## 1. Tujuan dalam satu kalimat

Setelah PR 13, **halaman Dashboard menampilkan kondisi ruang server dalam satu layar: jumlah device per status, peta isi rack satu room, work order yang perlu segera dikerjakan, dan garansi yang habis, dan setiap angka atau item bisa diklik menuju daftar atau detailnya**.

Posisinya di rencana kerja (tech.md §15): PR 13 adalah kebutuhan **Must terakhir**. Setelah PR ini, rilis R2 (Maintenance) lengkap. Dashboard menjadi halaman awal Admin dan Viewer (design.md §5.2), jadi halaman inilah yang pertama dilihat dosen saat demo.

Di PR yang sama tim juga meminta **tabel diberi warna** agar tidak polos putih (bagian 3, "Warna tabel").

---

## 2. Apa yang dibangun

| Bagian | Isi | Kebutuhan |
|---|---|---|
| **Device per status** | Empat lencana: *Aktif 31 · Maintenance 1 · Stok 2 · Pensiun 1*. Klik lencana membuka daftar Device yang sudah tersaring status itu | US-DASH-01 AC1, AC2 |
| **Peta room** (KOM-34) | Isi rack **satu room sekaligus**. Setiap rack digambar sebagai kolom mini berwarna device function, dengan nama rack dan *"13% · 4,3 kW"* di bawahnya. Klik kolom membuka detail rack. Di bawahnya baris "Tanpa rack" (ups, crac) | US-DASH-01 AC1, AC3 |
| **Chip room** | *"Ruang Server Gedung A · 4 rack"*, *"Ruang Server Gedung B · 0 rack"*. Klik chip mengganti isi peta tanpa memuat ulang halaman; pilihan diingat browser | US-DASH-01 AC3 |
| **Perlu perhatian** | WO **Terlambat**, lalu WO **Tenggat 7 hari ke depan**, paling banyak 8 item. Klik item membuka detail WO; "Lihat semua" membuka daftar WO tersaring "7 hari ke depan" | US-DASH-01 AC1, AC2 |
| **Garansi** | Device yang garansinya sudah habis atau habis dalam 30 hari, paling banyak 8. Klik item membuka detail device; "Lihat semua" membuka daftar Device tersaring "Habis atau segera habis" | US-DASH-01 AC1, AC2 |
| **Langkah awal** | Bila belum ada device sama sekali, dashboard diganti daftar langkah: site → room → rack → katalog → device | design.md §6.4 |
| **Tampilan HP** | Urutan: Perlu perhatian, status, peta room, Garansi. Rack di peta digeser ke samping | NFR-02 |
| **Filter baru** | Daftar WO: Tenggat *"7 hari ke depan"*. Daftar Device: Garansi *"Habis atau segera habis"* | Keputusan P1 |
| **Warna tabel** | Kepala kolom abu-abu, baris selang-seling (zebra) | Keputusan P4 |

---

## 3. Cara kerjanya

### Istilah yang dipakai

| Istilah | Arti |
|---|---|
| **Utilisasi rack** | Persentase U yang terpakai. Dihitung per sisi (depan dan belakang), sehingga device half-depth 1U dihitung 0,5U (BR-04, sejak PR 4) |
| **Estimasi daya** | Jumlah daya maksimal model semua device di rack (BR-19). Di peta ditulis kW satu desimal karena kolomnya sempit; halaman lain tetap W |
| **Status efektif** | Status yang ditampilkan. *Maintenance* tidak disimpan di database, tetapi dihitung: device Aktif yang punya WO Dikerjakan (tech.md T14) |
| **Cookie** | Catatan kecil yang disimpan browser dan ikut terkirim ke server setiap membuka halaman |
| **Zebra** | Baris tabel berselang-seling warna agar mata mudah mengikuti satu baris |

### Satu kali baca, semua room sekaligus

Semua isi dashboard dibaca oleh satu fungsi, `getDashboard(db, today)`. Fungsi ini menjalankan empat pertanyaan ke database **bersamaan**: jumlah per status, peta room, WO perlu perhatian, dan garansi. Karena satu pertanyaan dari server ke database Neon butuh waktu, menjalankannya bersamaan membuat halaman hanya menunggu sekali.

Peta room memuat **semua room sekaligus**, walaupun yang tampil hanya satu. Data ruang server kampus kecil (puluhan rack), jadi ukurannya ringan, dan ganti room terasa seketika tanpa bertanya lagi ke server. Itulah yang diminta AC3: ganti room tanpa meninggalkan dashboard.

### Room yang diingat

design.md meminta room terakhir diingat di browser. SIRAMA menyimpannya di **cookie** `sirama-room`, bukan di penyimpanan lokal browser (localStorage). Karena cookie ikut terkirim ke server, server langsung menggambar room yang benar. Dengan localStorage, halaman akan menampilkan room bawaan dulu lalu berganti, sehingga terlihat berkedip.

Bila cookie kosong atau room-nya sudah dihapus, room bawaan = room dengan rack terbanyak (Gedung A).

### Kolom rack mini

Setiap rack digambar sebagai kolom sempit, satu U setinggi 4 px (rack 42U = 168 px). Setiap U dibagi dua: **kiri sisi depan, kanan sisi belakang**. Device full-depth (server) mengisi keduanya, device half-depth (patch panel) hanya satu paruh. Warnanya sama dengan elevation di detail rack (biru server, cokelat jaringan, hijau storage). Perhitungannya fungsi murni `miniRackBlocks` yang dites unit.

### Perlu perhatian

WO masuk Perlu perhatian bila masih terbuka (Terjadwal atau Dikerjakan) dan tenggatnya paling lambat 7 hari lagi. Yang tenggatnya sebelum hari ini masuk **Terlambat** (BR-10). Tenggat **hari ini** belum terlambat, jadi masuk kelompok 7 hari ke depan. Diurutkan dari tenggat terdekat, dibatasi 8 item, dan "Lihat semua" membuka daftar WO dengan filter yang isinya sama persis, hanya tanpa batas 8.

Isinya **sama untuk semua peran** (keputusan P2): dashboard menggambarkan kondisi ruang server, sedangkan tugas pribadi Teknisi sudah ada di Tugas saya.

### Warna tabel

Tim menilai tabel terlalu polos. Dipilih warna abu-abu netral yang sudah ada di token, tanpa warna baru:

- kepala kolom berlatar `muted` (#f4f4f5),
- baris genap berlatar `canvas` (#fafafa), yaitu zebra,
- baris yang disorot mouse berlatar `muted`.

Warna biru merek sengaja tidak dipakai untuk kepala kolom: di SIRAMA biru hanya untuk yang bisa diklik atau sedang aktif, jadi kepala kolom biru akan terlihat seperti tombol. Karena semua daftar memakai satu komponen tabel, perubahan cukup di satu berkas (`components/ui/table-styles.ts`) dan langsung berlaku di Device, Cable, Work order, Maintenance plan, Katalog, User, Audit log, dan tabel rack di Lokasi.

---

## 4. Keputusan yang diambil dan alasannya

| No | Keputusan | Pilihan lain | Alasan |
|---|---|---|---|
| P1 | **Tambah filter** *"7 hari ke depan"* (daftar WO, `?due=week`) dan *"Habis atau segera habis"* (daftar Device, `?warranty=attention`) | "Lihat semua" ke daftar tanpa filter | Isi halaman yang dibuka sama persis dengan kotaknya (AC2). Filter "Hanya yang terlambat" ikut pindah ke `?due=overdue` karena keduanya satu filter Tenggat |
| P2 | Perlu perhatian **sama untuk semua peran** | Teknisi hanya melihat WO miliknya | Dashboard = kondisi ruang server; tugas pribadi sudah di Tugas saya; angka tidak berbeda antar-user saat demo |
| P3 | **Tanpa seed** preview dan produksi | Seed ulang | Data demo tidak berubah; seed ulang produksi hanya menghapus WO dan notifikasi buatan cron |
| P4 | Tabel: kepala kolom `muted`, zebra `canvas`, disorot `muted` | Kepala kolom saja; kepala kolom biru; latar halaman lebih gelap | Lebih mudah dibaca tanpa bersaing dengan lencana status yang berwarna; biru dilarang untuk yang tidak bisa diklik |
| — | Pilihan room di cookie | localStorage | Tidak berkedip saat halaman dibuka |
| — | Semua room dimuat sekaligus | Muat room saat chip diklik | Ganti room seketika; datanya kecil |
| — | Daya di peta dalam kW | W seperti halaman lain | Kolom sempit; contoh di design.md KOM-34 memakai kW |
| — | Garansi untuk semua status device | Hanya Aktif | Sama dengan filter garansi daftar Device, sehingga "Lihat semua" cocok |
| — | Tanpa paket baru, migrasi, atau environment variable baru | — | Semua bahan sudah ada dari PR sebelumnya |

---

## 5. Masalah yang ditemukan dan cara mengatasinya

| Masalah | Cara ditemukan | Penyelesaian |
|---|---|---|
| design.md meminta "Lihat semua" ke daftar **terfilter**, padahal filter yang cocok belum ada | Membaca HAL-02 dan HAL-13 saat menyusun rencana | Ditanyakan ke tim (P1), filter ditambah; design.md v0.19 |
| Kepala kolom tabel di kode berlatar putih, padahal token menulis `canvas` | Memeriksa token saat tim bertanya soal warna tabel | Diganti sekaligus dengan keputusan P4 |
| Blok device di kolom rack mini terlalu tipis (3 px per U) dan pucat | Tangkapan layar lokal | Satu U dinaikkan menjadi 4 px |
| Nomor WO terpotong menjadi dua baris di HP (*"WO-"* / *"0014"*) | Tangkapan layar HP 375 px | Nomor WO tidak boleh terpotong (`shrink-0`) |
| Saat dijalankan bersamaan, beberapa tes login lama gagal karena server dev masih mengompilasi halaman | Menjalankan `auth.spec.ts` bersama spec lain | Dijalankan ulang tanpa perubahan kode: 36 dari 36 lulus. Bukan masalah kode |

---

## 6. Pengujian

| Jenis | Alat | Jumlah baru di PR 13 | Yang dibuktikan |
|---|---|---|---|
| Unit | Vitest | 19 tes | Perlu perhatian: batas kemarin/hari ini/+7/+8, WO tertutup tidak ikut, tenggat hari ini belum terlambat, urutan, batas 8 dan total; Garansi: batas 30 hari, urutan, batas 8; room bawaan: pilihan tersimpan, room terhapus, rack terbanyak, seri, site tanpa room, ganti site; elevation mini: depan, belakang, full-depth, 0U, tanpa posisi, batas tinggi rack; langkah awal; format kW |
| Integrasi | Vitest + database Neon | 10 tes | Jumlah per status sama dengan daftar Device per status, srv-db-01 terhitung Maintenance (T14); peta room Kampus Utama, Gedung A 4 rack, Gedung B kosong, device tanpa rack; utilisasi dan daya sama dengan halaman Lokasi; elevation mini tanpa PDU 0U, warna benar; Perlu perhatian sesuai data demo dan sama dengan filter "7 hari ke depan"; WO +8 hari tidak ikut; Garansi sama dengan filter "Habis atau segera habis"; database tanpa device → langkah awal; filter baru di daftar WO dan Device |
| E2E | Playwright (desktop + HP 375 px) | 4 skenario (8 run) | Lencana Maintenance → daftar Device terfilter, rack RK-A01 → detail rack (AC1, AC2); chip Gedung B → *"Belum ada rack di room ini."*, URL tetap `/dashboard`, dimuat ulang tetap Gedung B (AC3); item WO dan garansi → detail, "Lihat semua" → daftar terfilter (AC2); Viewer melihat dashboard yang sama, urutan bagian desktop dan HP (NFR-02) |

Video E2E skenario baru (`us-dash-01-...`, desktop dan HP) ada di [`docs/testing/e2e/`](../testing/e2e/). Bukti lengkap: [`docs/testing/README.md`](../testing/README.md).

---

## 7. Di mana kodenya

| Bagian | Berkas |
|---|---|
| Aturan murni | `src/domain/dashboard.ts` (Perlu perhatian, Garansi, room bawaan, elevation mini, langkah awal) |
| Query | `src/server/queries/dashboard.ts` (`getDashboard`); `locations.ts` (`getLocationTreeWithDevices`) |
| Halaman | `src/app/(app)/dashboard/page.tsx` |
| Tampilan | `src/components/sirama/room-map.tsx` (KOM-34), `rack-mini.tsx`, `dashboard-sections.tsx` |
| Cookie room | `src/lib/room-map-cookie.ts` |
| Filter baru | `src/server/queries/work-orders.ts` + `src/app/(app)/work-orders/page.tsx`; `src/server/queries/devices.ts` + `src/app/(app)/devices/page.tsx` |
| Warna tabel | `src/components/ui/table-styles.ts`, dipakai `data-table.tsx`, `audit-table.tsx`, `audit-compare.tsx`, `location-tree.tsx` |
| Tes | `tests/unit/dashboard.test.ts`, `format.test.ts`; `tests/integration/dashboard-queries.test.ts`, `work-order-queries.test.ts`, `device-queries.test.ts`; `tests/e2e/dashboard.spec.ts` |

---

## 8. Kronologi pengerjaan

1. **Rencana** (plan mode): tiga pertanyaan (P1-P3), dijelaskan ulang dengan sketsa dashboard karena istilah "Perlu perhatian" dan "Lihat semua" belum jelas; semua sesuai rekomendasi. Tim menambah P4 (warna tabel).
2. **Domain**: aturan Perlu perhatian, Garansi, room bawaan, elevation mini, langkah awal; unit test.
3. **Query**: `getDashboard` dan filter baru di daftar WO dan Device.
4. **Tampilan**: ringkasan status, peta room, dua kotak, langkah awal, urutan HP; diperiksa lewat tangkapan layar desktop dan HP.
5. **Warna tabel** di satu berkas gaya bersama.
6. **Tes integrasi dan E2E.**
7. **Dokumen**: design.md v0.19, tech.md v0.16, design-system README dan deskripsi token, penjelasan ini.

---

## 9. Cara mencoba sendiri

1. Login sebagai Andi (Admin): halaman awal Dashboard. Klik lencana **Maintenance** → daftar Device berisi srv-db-01.
2. Peta room: Gedung A menampilkan 4 rack dengan persentase dan kW. Arahkan mouse ke blok: nama device muncul. Klik RK-A01 → detail rack.
3. Klik chip **Gedung B** → *"Belum ada rack di room ini."* Muat ulang halaman: tetap Gedung B. Klik Gedung A lagi.
4. Perlu perhatian: WO srv-db-01 di kelompok Terlambat. Klik → detail WO. "Lihat semua" → daftar WO dengan filter "7 hari ke depan".
5. Garansi: klik srv-db-01 → detail device. "Lihat semua" → daftar Device dengan filter "Habis atau segera habis".
6. Buka di HP: Perlu perhatian paling atas, rack di peta digeser ke samping.
7. Buka daftar Device atau Work order: kepala kolom abu-abu dan baris selang-seling.

---

## 10. Pertanyaan yang mungkin diajukan dosen

**Kenapa peta hanya menampilkan satu room?** Agar tinggi dashboard tidak bertambah seiring jumlah room (US-DASH-01 AC3). Melihat semua lokasi sekaligus ada di halaman Lokasi.

**Bagaimana angka Maintenance dihitung, padahal tidak ada status Maintenance di database?** Status Maintenance diturunkan: device Aktif yang sedang punya WO Dikerjakan (tech.md T14). Satu fungsi yang sama dipakai di daftar Device dan dashboard, sehingga angkanya selalu cocok; tes integrasi membandingkan keduanya.

**Kenapa dashboard tidak lambat walau membaca banyak data?** Empat pertanyaan ke database dijalankan bersamaan, bukan bergantian, dan semua room dimuat sekali sehingga ganti room tidak bertanya lagi ke server.

**Apakah Viewer boleh melihat WO?** Boleh. Matriks hak akses PRD §5 mengizinkan semua peran melihat data maintenance; yang dibatasi adalah mengubahnya.

**Kenapa tenggat hari ini belum disebut terlambat?** BR-10: terlambat bila tenggat sudah lewat. Hari ini masih bisa dikerjakan, jadi masuk "Tenggat 7 hari ke depan".

**Apa yang terjadi bila aplikasi baru dipasang dan database kosong?** Dashboard menampilkan langkah awal: tambah site, room, rack, isi katalog, lalu tambah device. Tombol hanya untuk Admin; peran lain mendapat kalimat bahwa Admin yang mengisi data.
