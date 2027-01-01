# Penjelasan PR 14: Foto bukti work order

Dokumen ini untuk tim (Haldrian, Calvin, Christian) agar bisa memahami dan menjelaskan PR 14 ke dosen. Detail teknis lengkap ada di [`plans/14-foto-bukti-wo.md`](../../plans/14-foto-bukti-wo.md), keputusan di PRD keputusan 56, tampilan di design.md HAL-15, dan alur teknis di tech.md §9.1.

---

## 1. Tujuan dalam satu kalimat

Setelah PR 14, **teknisi yang mengerjakan work order dapat menambahkan sampai 3 foto sebagai bukti pekerjaan**, misalnya foto PSU yang sudah diganti, dan siapa pun yang membuka WO itu dapat melihat fotonya.

Posisinya di rencana kerja (tech.md §15): R1 dan R2 (semua Must) sudah selesai di PR 13. PR 14 dan PR 15 ditambahkan karena SIRAMA juga dipakai sebagai proyek UAS **Pemrograman Web**, yang meminta fitur unggah berkas (PR 14) dan ekspor laporan (PR 15). Foto bukti sudah lama tercatat di PRD sebagai US-PHOTO-01 (Could); sekarang AC-nya ditulis dan dikerjakan.

---

## 2. Apa yang dibangun

| Bagian | Isi | Kebutuhan |
|---|---|---|
| **Bagian "Foto bukti"** di detail WO | Judul *"Foto bukti · 2 dari 3"*, kotak foto persegi, klik membuka foto ukuran penuh di tab baru | US-PHOTO-01 AC1 |
| **Tambah foto** | Tombol "Tambah foto" (ikon kamera). Di HP langsung menawarkan kamera atau galeri. Foto dikecilkan di browser sebelum dikirim | AC1, AC2 |
| **Hapus foto** | Ikon tempat sampah di pojok foto → konfirmasi *"Hapus foto ini?"* | AC3 |
| **Batas** | JPEG, PNG, atau WebP; paling besar 2 MB setelah dikecilkan; paling banyak 3 foto per WO | AC2 |
| **Kapan boleh diubah** | Hanya selama WO **Dikerjakan**. Setelah Selesai atau Dibatalkan, foto terkunci tetapi tetap tampil | AC3 |
| **Siapa** | Tambah dan hapus: teknisi yang ditugaskan dan Admin. Melihat: semua peran yang sudah login | AC4 |
| **Opsional** | WO tetap dapat Selesai tanpa foto | AC5 |
| **Audit log** | Setiap tambah atau hapus tercatat, dengan daftar nama foto sebelum dan sesudah | AC1 |

---

## 3. Cara kerjanya

### Istilah yang dipakai

| Istilah | Arti |
|---|---|
| **Vercel Blob** | Layanan penyimpanan berkas dari Vercel (tempat aplikasi kita di-deploy). Mirip Google Drive untuk aplikasi: berkas disimpan di sana, database hanya mencatat letaknya |
| **Store private** | Berkas di store ini **tidak punya alamat publik**. Tidak ada yang bisa membukanya lewat tautan langsung; hanya server kita yang bisa membacanya |
| **OIDC** | Cara Vercel memberi "kartu akses" sementara ke server kita secara otomatis, sehingga tidak ada password atau token rahasia yang perlu disimpan |
| **Magic number** | Beberapa byte pertama berkas yang menandai jenisnya. JPEG selalu diawali `FF D8 FF`, PNG diawali `89 50 4E 47`. Dipakai untuk memeriksa jenis berkas dari isinya, bukan dari namanya |

### Alur menambah foto

1. Rina membuka WO yang sedang Dikerjakan, menekan **Tambah foto**, lalu memotret atau memilih foto.
2. **Browser mengecilkan foto** ke sisi terpanjang 1.600 px (JPEG). Foto HP 4-8 MB menjadi sekitar 200-500 KB, sehingga unggah cepat walau sinyal di ruang server lemah. Pengecilan memakai canvas bawaan browser, tanpa paket tambahan.
3. Foto dikirim ke server lewat **server action** `uploadWoPhoto`, pola yang sama dengan semua aksi WO lain.
4. **Server memeriksa ulang semuanya**, karena browser bisa dimanipulasi: sudah login, teknisi WO itu atau Admin, WO Dikerjakan, belum 3 foto, ukuran 2 MB atau kurang, dan jenisnya benar menurut magic number. Berkas teks yang diberi nama `foto.jpg` tetap ditolak.
5. Server menyimpan foto ke Vercel Blob, lalu mencatat baris di tabel `work_order_photos` dan audit log **dalam satu transaksi**. Bila pencatatan gagal, foto yang terlanjur tersimpan dihapus lagi.
6. Halaman diperbarui dan toast *"Foto ditambahkan"* muncul.

### Alur melihat foto

Gambar di halaman tidak menunjuk ke Vercel Blob langsung, tetapi ke alamat aplikasi sendiri: `/api/wo-photos/<id>`. Route ini memeriksa login (tanpa login: 401), mencari letak foto di database (tidak ada: 404), lalu mengalirkan isinya dari Blob. Karena itu foto tidak bisa dibuka orang luar walau alamatnya tersebar.

### Di mana foto disimpan

| Tempat aplikasi berjalan | Penyimpanan |
|---|---|
| Produksi dan preview Vercel | Vercel Blob store `sirama-foto` (private). Letak berkas diawali `production/` atau `preview/` agar tidak saling menimpa |
| Laptop (`pnpm dev`), CI, workflow Bukti testing | Folder `.data/photos/` di proyek (tidak di-commit). Tes tidak butuh akses ke Vercel |

Pemilihan ini otomatis di `src/server/photo-storage.ts`: bila Vercel mengisi `BLOB_STORE_ID`, Blob dipakai; bila tidak, folder.

---

## 4. Keputusan yang diambil dan alasannya

| No | Pertanyaan | Pilihan | Alasan |
|---|---|---|---|
| P1 | Simpan foto di mana? | **A: Vercel Blob private** (bukan Cloudinary seperti tertulis di PRD lama) | Sudah satu tempat dengan hosting, tanpa akun dan secret tambahan, foto tidak punya URL publik. Cloudinary butuh akun baru dan foto publik secara bawaan |
| P2 | Foto wajib untuk menyelesaikan WO? | **A: Opsional** | Tidak semua pekerjaan perlu foto (misalnya cek suhu), dan WO demo yang sudah Selesai tidak punya foto |
| P3 | Berapa banyak dan seberapa besar? | **A: paling banyak 3, dikecilkan ke 1.600 px** | Cukup untuk bukti sebelum-sesudah, hemat kuota Blob gratis, unggah cepat di HP |
| P4 | Siapa boleh melihat? | **A: semua user yang bisa membuka WO** | Sama dengan matriks hak akses PRD §5: semua peran melihat data maintenance, yang dibatasi adalah mengubah |
| (implementasi) | Unggah lewat route handler atau server action? | **Server action**, batas body dinaikkan ke 3 MB | Rencana awal memakai route handler karena batas bawaan 1 MB. Server action dipilih agar hak akses, audit, dan tesnya sama dengan aksi WO lain; foto yang sudah dikecilkan jauh di bawah 3 MB |

---

## 5. Masalah yang ditemukan dan cara mengatasinya

| Masalah | Cara ditemukan | Penyelesaian |
|---|---|---|
| Foto 2,1 MB ditolak dengan pesan umum *"Periksa kembali isian yang ditandai."*, bukan pesan ukuran | Tes integrasi | Pemeriksaan ukuran dipindah dari skema Zod ke `photoUploadProblem`, sehingga pesan *"Ukuran foto paling besar 2 MB."* sampai ke user |
| `next/image` tidak dapat menampilkan foto private | Membaca cara kerja pengoptimal gambar Next.js | Pengoptimal mengambil gambar tanpa cookie login, jadi route foto menolaknya. Dipakai `<img>` biasa; foto sudah kecil karena dikecilkan saat unggah |
| Berkas bisa tertinggal di Blob bila transaksi gagal | Meninjau urutan simpan | Berkas dihapus lagi bila transaksi gagal; saat hapus foto, berkas dihapus setelah transaksi selesai |

---

## 6. Pengujian

| Jenis | Alat | Jumlah baru di PR 14 | Yang dibuktikan |
|---|---|---|---|
| Unit | Vitest | 21 tes | JPEG, PNG, WebP dikenali dari isi; teks bernama .jpg, GIF, berkas kosong, dan RIFF bukan WebP ditolak; WO Terjadwal/Selesai/Dibatalkan ditolak; foto ke-4 ditolak; batas tepat 2 MB; pesan; nama berkas dibersihkan; letak per lingkungan; label audit |
| Integrasi | Vitest + database Neon | 11 tes | Rina dan Admin menambah foto (baris, berkas, detail WO, audit); Joko, Sari, dan tanpa login ditolak; isi palsu, lebih dari 2 MB, foto ke-4, WO Terjadwal ditolak; hapus menghapus berkas; WO Selesai tanpa foto; setelah Selesai foto terkunci; route foto 401/200/404 |
| E2E | Playwright (desktop + HP 375 px) | 2 skenario (4 run) | Rina memulai WO, menambah dua foto, menghapus satu, menyelesaikan WO, foto tetap tampil tanpa tombol; Sari melihat foto tanpa tombol dan route foto menolak permintaan tanpa login |

Video E2E skenario baru (`us-photo-01-...`, desktop dan HP) ada di [`docs/testing/e2e/`](../testing/e2e/). Bukti lengkap: [`docs/testing/README.md`](../testing/README.md).

---

## 7. Di mana kodenya

| Bagian | Berkas |
|---|---|
| Aturan murni | `src/domain/wo-photos.ts` (batas, magic number, pesan, nama dan letak berkas) |
| Skema Zod | `src/domain/schemas/work-orders.ts` (`uploadWoPhotoSchema`, `deleteWoPhotoSchema`) |
| Tabel | `src/server/db/schema/maintenance.ts` (`workOrderPhotos`), migrasi `db/migrations/0002_work_order_photos.sql` |
| Server action | `src/server/actions/work-orders.ts` (`uploadWoPhoto`, `deleteWoPhoto`) |
| Penyimpanan | `src/server/photo-storage.ts` (Vercel Blob atau folder lokal) |
| Route lihat foto | `src/app/api/wo-photos/[id]/route.ts` |
| Query | `src/server/queries/work-orders.ts` (`getWoPhotos`, `findWoPhoto`, foto di `getWorkOrderDetail`) |
| Tampilan | `src/components/sirama/wo-photos.tsx`, dipasang di `wo-checklist.tsx` dan `src/app/(app)/work-orders/[id]/page.tsx` |
| Pengecil foto | `src/lib/resize-image.ts` |
| Konfigurasi | `next.config.ts` (batas body 3 MB), `.gitignore` (`.data/`) |
| Tes | `tests/unit/wo-photos.test.ts`, `tests/integration/wo-photo-actions.test.ts`, `tests/e2e/wo-photos.spec.ts` (berkas contoh `tests/e2e/fixtures/foto-bukti.png`) |

---

## 8. Kronologi pengerjaan

1. **Rencana** (plan mode): perbandingan Cloudinary dan Vercel Blob, usulan AC1-AC5, empat pertanyaan (P1-P4); semua sesuai rekomendasi.
2. **Tim membuat store** `sirama-foto` (Private) di Vercel > Storage dan menghubungkannya ke Production dan Preview.
3. **Skema dan migrasi** tabel `work_order_photos`.
4. **Domain**: aturan foto dan unit test.
5. **Server**: penyimpanan, server action, route lihat foto, query.
6. **Tampilan**: bagian Foto bukti di detail WO; diperiksa lewat tangkapan layar desktop dan HP.
7. **Tes integrasi dan E2E.**
8. **Dokumen**: PRD v0.18, design.md v0.20, tech.md v0.18, environment variable, penjelasan ini.

---

## 9. Cara mencoba sendiri

1. Login sebagai Andi, buka **Work order**, buat WO korektif untuk device mana pun dengan teknisi Rina.
2. Logout, login sebagai Rina. Buka WO itu: bagian Foto bukti belum ada. Tekan **Mulai pekerjaan**.
3. Bagian *"Foto bukti · 0 dari 3"* muncul. Tekan **Tambah foto**, pilih foto. Toast *"Foto ditambahkan"*.
4. Tambah sampai 3 foto: tombol nonaktif dan tertulis *"Sudah 3 foto..."*. Klik foto: terbuka ukuran penuh di tab baru.
5. Hapus satu foto lewat ikon tempat sampah.
6. Coba pilih berkas PDF atau teks: ditolak dengan pesan.
7. Isi catatan hasil, **Selesaikan pekerjaan**: foto tetap tampil tanpa tombol.
8. Login sebagai Sari (Viewer): foto terlihat, tanpa tombol. Buka **Audit log**: tercatat perubahan Foto bukti.
9. Salin alamat foto, buka di jendela penyamaran (belum login): *"Masuk dulu untuk melihat foto."*

---

## 10. Pertanyaan yang mungkin diajukan dosen

**Kenapa foto tidak disimpan di database saja?** Database cocok untuk data kecil terstruktur. Foto berukuran ratusan KB akan membuat database cepat penuh (kuota Neon gratis terbatas) dan lambat dicadangkan. Praktik umum: berkas di object storage, database hanya mencatat letak, nama, jenis, ukuran, dan pengunggah.

**Bagaimana mencegah orang mengunggah berkas berbahaya yang diberi nama .jpg?** Server membaca magic number isi berkas, bukan nama atau jenis yang dikirim browser. Saat dikirim balik, route menambah `X-Content-Type-Options: nosniff` dan CSP `default-src 'none'`, sehingga browser tidak akan menjalankan isinya sebagai skrip.

**Kenapa foto dikecilkan di browser, bukan di server?** Agar yang dikirim lewat jaringan sudah kecil (hemat kuota data teknisi dan cepat), dan server tidak perlu pustaka pengolah gambar. Server tetap memeriksa batas ukuran, jadi browser yang dimanipulasi tetap ditolak.

**Apa yang mencegah dua kiriman bersamaan membuat 4 foto?** WO dikunci (`SELECT ... FOR UPDATE`) sebelum jumlah foto dihitung, sehingga kiriman kedua menunggu yang pertama selesai lalu melihat jumlah terbaru.

**Kenapa Teknisi lain tidak boleh menambah foto?** Sama dengan aturan mengerjakan WO (PRD keputusan 53): hanya teknisi yang ditugaskan dan Admin yang mengubah WO. Aturan dicek di server; tombol yang disembunyikan hanya pelengkap.

**Apakah foto ikut terhapus bila WO dihapus?** WO tidak dapat dihapus di SIRAMA (hanya dibatalkan). Di database, baris foto memang ikut terhapus bila WO-nya terhapus (cascade), misalnya saat data demo di-reset.
