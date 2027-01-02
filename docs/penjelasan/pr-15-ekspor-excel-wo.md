# Penjelasan PR 15: Ekspor Excel rekap work order

Dokumen ini untuk tim (Haldrian, Calvin, Christian) agar bisa memahami dan menjelaskan PR 15 ke dosen. Detail teknis lengkap ada di [`plans/15-ekspor-excel-wo.md`](../../plans/15-ekspor-excel-wo.md), keputusan di PRD keputusan 57-58, tampilan di design.md HAL-13, dan alur teknis di tech.md §9.2.

---

## 1. Tujuan dalam satu kalimat

Setelah PR 15, **semua user dapat mengunduh rekap work order per periode sebagai berkas Excel**, berisi WO yang sama persis dengan yang tampil di daftar Work order setelah disaring.

Posisinya di rencana kerja (tech.md §15): PR 15 adalah fitur kedua untuk UAS **Pemrograman Web** (syarat "ekspor PDF/Excel"), setelah foto bukti di PR 14. Di PRD dicatat sebagai US-WO-08 (Could).

---

## 2. Untuk apa? (nilai bisnis)

SIRAMA mencatat pekerjaan sehari-hari, dan ekspor Excel menjembatani data itu ke kebutuhan di luar aplikasi yang di kampus masih memakai dokumen:

| Kebutuhan | Contoh |
|---|---|
| **Laporan ke atasan** | Setiap akhir bulan pengelola ruang server melapor ke kepala bagian TI, yang tidak punya akun SIRAMA: *"Desember: 16 WO, 13 selesai, 2 terlambat, 88% tepat waktu."* Sheet Ringkasan langsung dilampirkan atau dicetak |
| **Bukti audit** | Saat akreditasi atau audit TI, auditor meminta bukti perangkat dirawat teratur. Rekap per periode menjadi lampiran |
| **Diolah lagi** | Di Excel, pengelola bisa membuat pivot: device mana yang paling sering rusak (bahan usulan anggaran penggantian), beban kerja per teknisi, grafik tren tahunan. Aplikasi tidak perlu membangun semua laporan itu |
| **Arsip** | Rekap tetap tersimpan walau aplikasi berganti |

Aplikasi DCIM lain, misalnya NetBox, juga menyediakan ekspor di setiap daftar.

---

## 3. Apa yang dibangun

| Bagian | Isi | Kebutuhan |
|---|---|---|
| **Filter "Periode tenggat"** | Dua pemilih tanggal *Dari* dan *Sampai* di bar filter daftar Work order; chip *"Periode tenggat: 1 Des 2026 - 31 Des 2026"* | US-WO-08 AC1 |
| **Tombol "Ekspor Excel"** | Di header daftar Work order, untuk semua peran. Mengunduh semua WO yang cocok dengan filter (bukan hanya 25 baris di layar) | AC1, AC4 |
| **Sheet Ringkasan** | Periode, filter, waktu unduh dan pengunduh, jumlah total, terlambat, persen selesai tepat waktu, lalu tabel per status, per jenis, dan per teknisi. Tabel untuk hal yang sedang disaring tidak ditampilkan: saat filter Jenis: Preventif, tabel Jenis hanya akan berisi Preventif = total dan Korektif = 0 | AC2 |
| **Sheet Work order** | Satu baris per WO: nomor, judul, jenis, status, terlambat, device, asset tag, lokasi, teknisi, tenggat, dimulai, selesai, checklist, jumlah foto, catatan hasil, pembuat. Judul kolom tetap terlihat saat digulir dan sudah diberi filter Excel | AC2 |
| **Tampilan berkas** | Setiap tabel bergaris tepi, judul kolom tebal berlatar abu-abu (warna dari token desain yang sama dengan aplikasi), kolom angka rata kanan | AC2 |
| **Periode salah** | Tanggal akhir sebelum tanggal awal: pesan tampil, tombol ekspor nonaktif | AC3 |
| **Tidak ada hasil** | Berkas tetap terunduh dengan angka 0 dan judul kolom saja | AC5 |
| **Keputusan lain** | US-DEV-06 (ubah port per device) dipindah ke Won't | Keputusan 57 |

---

## 4. Cara kerjanya

### Istilah

| Istilah | Arti |
|---|---|
| **`.xlsx`** | Format berkas Excel modern. Sebenarnya berkas ZIP berisi beberapa berkas XML (satu per sheet) |
| **Route handler** | Alamat di server yang menjawab dengan data mentah (di sini berkas), bukan halaman. Dipakai juga untuk label QR dan foto bukti |
| **Fungsi murni** | Fungsi yang hanya mengolah data masukan menjadi keluaran, tanpa database atau layar, sehingga mudah diuji |

### Alur

1. Sari membuka daftar Work order, mengisi periode tenggat 1-31 Desember. Alamat halaman menjadi `/work-orders?from=2026-12-01&to=2026-12-31` dan daftar tersaring.
2. Sari menekan **Ekspor Excel**. Tombol ini tautan ke `/api/work-orders/export?from=2026-12-01&to=2026-12-31`, jadi filter yang sama ikut terbawa.
3. Server memeriksa login, lalu membaca filter dengan **fungsi yang sama dengan halaman daftar** (`woListFiltersOf`). Karena itu isi berkas dijamin sama dengan yang dilihat.
4. Server mengambil semua WO yang cocok (tanpa dibagi per halaman), lalu fungsi murni `domain/wo-export.ts` menyusun isi kedua sheet.
5. Paket `write-excel-file` mengubahnya menjadi berkas `.xlsx`, dan browser mengunduhnya sebagai `rekap-wo-2026-12-01-sd-2026-12-31.xlsx`.

### Soal tanggal

Excel tidak mengenal zona waktu. Tenggat ditulis sebagai tanggal biasa, sedangkan waktu mulai dan selesai ditulis dalam jam WIB, supaya yang terbaca di Excel sama dengan di aplikasi. Kolom tanggal berformat tanggal Excel (bukan teks), sehingga bisa diurutkan dan disaring.

---

## 5. Keputusan yang diambil dan alasannya

Tim menyerahkan pilihan ke rekomendasi (P1-P5 = A):

| No | Pertanyaan | Pilihan | Alasan |
|---|---|---|---|
| P1 | Periode dihitung dari tanggal apa? | **Tenggat** | Setiap WO punya tenggat, termasuk yang belum dikerjakan, jadi rekap menunjukkan yang selesai, terlambat, dan masih terbuka |
| P2 | Di mana periode dipilih? | **Filter di daftar Work order** | Yang diekspor selalu sama dengan yang dilihat; mudah dijelaskan dan diuji |
| P3 | Siapa boleh mengekspor? | **Semua peran** | Semua peran boleh melihat WO (PRD §5); Viewer seperti kepala lab justru yang butuh laporan |
| P4 | Isi berkas? | **Dua sheet** (+ jumlah per teknisi) | Ringkasan siap dipakai di laporan; daftar lengkap untuk diolah |
| P5 | Paket? | **`write-excel-file`** | Kecil (2 dependensi), aktif dirawat, format `.xlsx` asli. `exceljs` dependensinya lama; `xlsx` (SheetJS) versi npm punya celah keamanan yang tidak diperbaiki; CSV bukan berkas Excel asli |
| 57 | Ubah port per device? | **Won't** | Perangkat dengan konfigurasi khusus biasanya dibeli beberapa unit, jadi lebih rapi dicatat sebagai model baru |

---

## 6. Masalah yang ditemukan dan cara mengatasinya

| Masalah | Cara ditemukan | Penyelesaian |
|---|---|---|
| Berkas gagal dibuat: *"Column count unknown"* | Tes integrasi | Filter Excel otomatis di `write-excel-file` hanya untuk data berbentuk objek; rentang sel ditulis sendiri (baris 1 sampai baris terakhir, semua kolom) |
| Lokasi device 1U ditulis *"U38"*, bukan rentang | Tes integrasi | Tes disesuaikan; format lokasi mengikuti aturan yang sudah ada di aplikasi |
| Tabel Jenis tetap muncul saat disaring Jenis: Preventif (baris lain pasti 0), dan berkas tanpa garis tepi | Tinjauan preview oleh tim | Tabel rincian yang sedang disaring tidak ditampilkan. Gaya sel ditulis sebagai peran (judul, kepala kolom, isi, jumlah) lalu diterjemahkan ke warna token dan garis tepi. Diperiksa dengan membuka berkas contoh di Excel |
| Garis tepi tetap tidak terlihat di layar Excel | Tinjauan preview kedua | Garis abu-abu muda hampir sama dengan garis bantu Excel. Garis tepi memakai abu-abu yang lebih gelap (token `ink-muted`) sehingga tabel terbedakan dari garis bantu Excel, yang tetap tampil atas permintaan tim; diperiksa dengan gambar tampilan layar Excel, bukan PDF (PDF tidak mencetak garis bantu sehingga menyesatkan) |
| Teks filter panjang di sel gabungan terpotong | Pemeriksaan di Excel | Excel tidak menambah tinggi baris sel gabungan otomatis; tinggi baris diperkirakan dari jumlah kata yang muat per baris |

---

## 7. Pengujian

| Jenis | Alat | Jumlah baru di PR 15 | Yang dibuktikan |
|---|---|---|---|
| Unit | Vitest | 19 tes | Tanggal Excel dan jam WIB; tepat waktu dihitung dari tanggal WIB; jumlah per status, jenis, teknisi, terlambat (BR-10), persen tepat waktu; isi sheet Ringkasan; tabel rincian yang disaring tidak ditampilkan dan gaya sel tabel; kolom sheet Work order (tanpa teknisi, tanpa checklist, dibuat Sistem, alasan batal); sheet kosong; teks filter; nama berkas |
| Integrasi | Vitest + database Neon | 7 tes | Tanpa login 401; Viewer mengunduh dua sheet dengan urutan sama dengan daftar; tanggal terbaca sebagai tanggal Excel; periode dan filter sama dengan daftar; lebih dari 25 WO ikut semua; periode terbalik 400; tanpa hasil |
| E2E | Playwright (desktop + HP 375 px) | 2 skenario (4 run) | Sari mengisi periode, daftar tersaring, berkas terunduh dengan nama dan isi yang sama dengan daftar; periode terbalik menampilkan pesan dan tombol nonaktif |

Berkas hasil unduhan dibaca ulang dengan paket `read-excel-file` (hanya untuk tes), jadi tes memeriksa isi berkas, bukan hanya ukurannya. Video E2E skenario baru (`us-wo-08-...`) ada di [`docs/testing/e2e/`](../testing/e2e/). Bukti lengkap: [`docs/testing/README.md`](../testing/README.md).

---

## 8. Di mana kodenya

| Bagian | Berkas |
|---|---|
| Aturan murni | `src/domain/wo-export.ts` |
| Filter dan query | `src/server/queries/work-orders.ts` (`woListFiltersOf`, filter periode di `listWhere`, `listWorkOrdersForExport`, `countWorkOrders`) |
| Pembuat berkas | `src/server/wo-export-file.ts` |
| Route ekspor | `src/app/api/work-orders/export/route.ts` |
| Halaman | `src/app/(app)/work-orders/page.tsx` (filter periode, tombol Ekspor Excel) |
| Tes | `tests/unit/wo-export.test.ts`, `tests/integration/wo-export.test.ts`, `tests/e2e/wo-export.spec.ts` |

---

## 9. Cara mencoba sendiri

1. Login sebagai Sari (Viewer), buka **Work order**.
2. Isi **Periode tenggat**: Dari 1 bulan lalu, Sampai minggu depan. Daftar tersaring dan chip periode muncul.
3. Tekan **Ekspor Excel**. Buka berkasnya di Excel:
   - Sheet Ringkasan: periode, *"Diunduh ... oleh Sari (Viewer)"*, jumlah per status, persen tepat waktu, tabel per teknisi.
   - Sheet Work order: baris sama dengan daftar; coba urutkan kolom Tenggat dan saring kolom Status.
4. Tambah filter Jenis: Preventif, ekspor lagi: Ringkasan menulis *"Filter lain: Jenis: Preventif"* dan tabel Jenis tidak ditampilkan.
5. Isi tanggal Sampai sebelum Dari: pesan muncul dan tombol Ekspor Excel nonaktif.

---

## 10. Pertanyaan yang mungkin diajukan dosen

**Kenapa dibuat di server, bukan di browser?** Server sudah memegang semua data dan aturan hak akses. Bila dibuat di browser, semua WO harus dikirim dulu ke browser; di server cukup satu berkas jadi.

**Bagaimana menjamin isi berkas sama dengan yang tampil?** Halaman daftar dan route ekspor memakai satu fungsi pembaca filter dan satu kondisi query yang sama. Tes integrasi dan E2E membandingkan nomor WO di berkas dengan daftar.

**Bagaimana kalau datanya sangat banyak?** Dibatasi 5.000 WO per unduhan; lebih dari itu ditolak dengan saran mempersempit periode. Untuk ruang server kampus, satu tahun biasanya hanya ratusan WO.

**Kenapa ekspor tidak dicatat di audit log?** Audit log mencatat perubahan data (PRD US-AUD-01). Ekspor hanya membaca.

**Kenapa tidak PDF?** Syarat mata kuliah memperbolehkan PDF atau Excel. Excel dipilih karena datanya bisa diolah lagi; PDF hanya bisa dibaca. Bila perlu dicetak, Excel juga bisa dicetak atau disimpan sebagai PDF.
