# Rencana PR 14: foto bukti saat menyelesaikan work order

Status: disetujui (1 Jan 2027). Keputusan tim: P1 = A (Vercel Blob private; store `sirama-foto` dibuat tim dan terhubung ke Production dan Preview), P2 = A (foto opsional), P3 = A (paling banyak 3 foto, dikecilkan ke 1.600 px), P4 = A (semua user yang bisa membuka WO melihat foto; hanya teknisi WO itu dan Admin yang menambah atau menghapus). Tanpa seed.

## Tujuan

Teknisi (atau Admin yang mengerjakan WO) dapat melampirkan foto bukti pada WO yang sedang Dikerjakan. Foto itu ikut tersimpan saat WO Selesai dan dapat dilihat di detail WO.

Fitur ini untuk UAS Pemrograman Web (keputusan tim 1 Jan 2027, K2): unggah berkas, penyimpanan di layanan luar, dan hak akses di server.

## User story dan AC

US-PHOTO-01 (Could) di PRD belum punya AC. Usulan AC (PRD naik ke v0.18 setelah disetujui):

- **AC1:** Given WO Dikerjakan yang ditugaskan kepada saya (atau saya Admin), When saya menambah foto, Then foto tampil di bagian "Foto bukti" detail WO dan tercatat di audit log.
- **AC2:** Foto yang dikirim harus berformat JPEG, PNG, atau WebP. Foto dikecilkan di browser sebelum dikirim (sisi terpanjang 1.600 px). Satu WO paling banyak 3 foto. Di luar aturan itu ditolak dengan pesan.
- **AC3:** Selama WO Dikerjakan, foto dapat dihapus. Setelah Selesai atau Dibatalkan, foto tidak dapat ditambah atau dihapus (bukti tidak berubah).
- **AC4:** Teknisi lain dan Viewer dapat melihat foto, tetapi tidak dapat menambah atau menghapus, termasuk lewat permintaan langsung ke server. Foto hanya dapat dibuka oleh user yang sudah login.
- **AC5:** Foto tidak wajib: WO tetap dapat Selesai tanpa foto (pilihan P2).

## Perbandingan penyedia (P1)

| | **A. Vercel Blob, store private (rekomendasi)** | B. Cloudinary |
|---|---|---|
| Akun | Tidak perlu akun baru: store dibuat di dashboard Vercel project `dcm_project`, dan environment variable-nya dipasang otomatis untuk Production dan Preview | Akun Cloudinary terpisah; tiga secret (`CLOUDINARY_CLOUD_NAME`, `API_KEY`, `API_SECRET`) diisi manual di Vercel dan `.env.local` |
| Hak akses | Private: foto tidak punya URL publik. Setiap foto dibuka lewat route kita (`/api/wo-photos/[id]`) yang mengecek login dulu, sesuai aturan "hak akses selalu dicek di server" | URL bawaannya publik. Agar private perlu signed URL atau delivery terautentikasi, yang lebih rumit |
| Fitur gambar | Hanya menyimpan. Ukuran dikecilkan di browser sebelum dikirim | Bisa resize dan crop otomatis lewat URL (kelebihan utama Cloudinary) |
| Paket | `@vercel/blob` 3.0.1 (rilis 21 Des 2026) | `cloudinary` 2.12.1 (rilis 24 Des 2026) |
| Biaya | Termasuk kuota gratis paket Hobby Vercel. Foto kecil (sekitar 300 KB) dan jumlahnya sedikit | Paket gratis Cloudinary cukup untuk demo |
| Untuk presentasi | Satu platform (Vercel) untuk aplikasi, database, dan file, jadi mudah dijelaskan | Menunjukkan integrasi layanan pihak ketiga |

Rekomendasinya A. Alasannya: foto bukti bersifat internal kampus sehingga harus private, tidak ada akun dan secret tambahan yang perlu dirawat, dan hak aksesnya mengikuti pola yang sudah ada. Kelebihan Cloudinary (transformasi gambar) tidak dibutuhkan karena foto sudah dikecilkan di browser. PRD menyebut "(Cloudinary)" sejak v0.1; bila A dipilih, kata itu diganti "Vercel Blob".

## Cara kerja (pilihan A)

1. Di HAL-15, selama WO Dikerjakan, bagian baru **"Foto bukti"** tampil di antara checklist dan catatan hasil. Tombol "Tambah foto" membuka kamera atau galeri di HP.
2. Browser mengecilkan foto (canvas, sisi terpanjang 1.600 px, JPEG kualitas 0,8, biasanya 200-500 KB), lalu mengirimnya ke server action `uploadWoPhoto` (FormData). *Perubahan saat implementasi:* semula direncanakan route handler `POST /api/wo-photos` karena batas body server action bawaan 1 MB; diganti server action dengan batas dinaikkan ke 3 MB (`next.config.ts`), agar pola hak akses, audit, `revalidatePath`, dan tes integrasinya sama dengan action WO lain. Hapus foto juga server action (`deleteWoPhoto`).
3. Server menjalankan `canWorkOn` dan memeriksa status Dikerjakan, jumlah foto (3 atau kurang), jenis berkas, dan ukuran (2 MB atau kurang setelah dikecilkan, dengan jenis dicek dari isi berkas, bukan hanya nama). Lalu server menyimpan foto ke Blob private dan mencatat baris `work_order_photos` beserta audit dalam satu transaksi.
4. Thumbnail dan foto penuh dibuka lewat `GET /api/wo-photos/[id]`. Route ini mengecek login, lalu mengalirkan isi dari Blob dengan `Cache-Control: private` dan `nosniff`.
5. Penyimpanan dibungkus `server/photo-storage.ts`: Vercel Blob bila environment variable Blob ada, selain itu folder lokal `.data/photos/` (diabaikan git). Dengan begitu `pnpm dev`, tes integrasi, CI, dan workflow Bukti testing tidak butuh akses Blob. Setiap foto disimpan dengan awalan per lingkungan (`production/`, `preview/`) agar foto preview dan produksi tidak tercampur.

## Berkas

| Berkas | Isi |
|---|---|
| `src/server/db/schema/maintenance.ts` + migrasi | Tabel `work_order_photos`: id, work_order_id, pathname, content_type, size_bytes, uploaded_by, created_at |
| `src/domain/wo-photos.ts` | Aturan murni: jenis dan ukuran berkas, batas 3 foto, status yang boleh diubah, pesan |
| `src/domain/schemas/work-orders.ts` | Skema Zod unggah dan hapus foto |
| `src/server/photo-storage.ts` | Pembungkus Vercel Blob dan folder lokal |
| `src/server/actions/work-orders.ts` | Server action `uploadWoPhoto` dan `deleteWoPhoto` |
| `src/app/api/wo-photos/[id]/route.ts` | Lihat foto (GET, wajib login) |
| `next.config.ts` | Batas body server action 3 MB |
| `src/domain/audit-diff.ts` | Label field `photos` di audit log |
| `src/server/queries/work-orders.ts` | Foto ikut di detail WO |
| `src/components/sirama/wo-photos.tsx` | Bagian "Foto bukti": thumbnail, tambah, hapus (MOD-06), buka ukuran penuh |
| `src/lib/resize-image.ts` | Mengecilkan foto di browser (tanpa paket) |
| `db/seed/reset.ts` | Tidak diubah: daftar tabel yang dikosongkan diambil otomatis dari skema |
| `.env.example`, `docs/penjelasan/environment-variable.md` | Variabel Blob |
| `specs/PRD.md` v0.18, `specs/design.md` v0.20, `specs/tech.md` v0.18 | AC US-PHOTO-01; bagian Foto bukti HAL-15; tabel baru, penyimpanan, §15 baris PR 14 dan PR 15 |
| `docs/penjelasan/pr-14-foto-bukti-wo.md`, `DOKUMEN.md`, `README.md`, devlog | Seperti biasa |

Paket baru: `@vercel/blob` (pilihan A), untuk menyimpan dan membaca file di Vercel Blob. Tidak ada paket lain; pengecilan foto memakai canvas bawaan browser.

## Tes (perkiraan)

- **Unit:** aturan jenis, ukuran, batas 3, status, dan pesan; `canWorkOn` untuk foto.
- **Integrasi** (memakai folder lokal): unggah oleh teknisi yang ditugaskan dan Admin; ditolak untuk teknisi lain, Viewer, WO Terjadwal/Selesai/Dibatalkan, foto ke-4, jenis palsu (`.jpg` berisi teks); hapus; audit; Selesai tanpa foto tetap bisa.
- **E2E:** Rina memulai WO, menambah foto (berkas contoh di `tests/e2e/fixtures/`), menghapus satu, lalu menyelesaikan WO; Sari membuka WO itu dan melihat fotonya tanpa tombol; akses route foto tanpa login ditolak.

## Seed

Tanpa seed preview dan tanpa seed produksi: data demo tidak berisi foto, jadi WO demo yang sudah Selesai tampil tanpa foto. Migrasi produksi (tabel baru) berjalan otomatis saat build Vercel, seperti PR sebelumnya.

## Langkah dari tim (sekali, bila A dipilih)

Di dashboard Vercel: project `dcm_project` → Storage → Create Database → Blob → nama `sirama-foto`, akses **Private** → hubungkan ke Production dan Preview. Vercel CLI tidak terpasang di laptop, jadi langkah ini lewat dashboard. Setelah itu saya cek dari build preview.

## Pertanyaan untuk tim (sudah diputuskan, lihat Status)

- **P1 Penyedia:** A Vercel Blob private (rekomendasi) atau B Cloudinary.
- **P2 Wajib?** A foto opsional (rekomendasi: WO demo, tes lama, dan teknisi tanpa kamera tetap bisa Selesai) atau B minimal 1 foto sebelum Selesai.
- **P3 Batas:** A 3 foto, dikecilkan ke 1.600 px (rekomendasi) atau B 1 foto saja.
- **P4 Yang melihat:** A semua user yang bisa membuka WO, termasuk Viewer (rekomendasi, sama dengan isi WO lainnya) atau B hanya Admin dan teknisi WO itu.
