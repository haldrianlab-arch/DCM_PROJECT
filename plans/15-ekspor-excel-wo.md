# Rencana PR 15: Ekspor Excel rekap work order

Status: disetujui (2 Jan 2027). Tim menyerahkan pilihan ke rekomendasi: P1-P5 = A (periode dari tenggat, filter di HAL-13, semua peran, dua sheet, `write-excel-file`), ditambah jumlah WO per teknisi di Ringkasan. Tanpa seed. PR ini juga membawa catatan setelah merge PR 14 (devlog, README).

## Tujuan

Admin, Teknisi, dan Viewer dapat mengunduh **rekap work order per periode** sebagai berkas Excel (`.xlsx`), berisi work order yang sama dengan yang tampil di daftar Work order (HAL-13) setelah disaring. Fitur ini memenuhi syarat UAS Pemrograman Web "ekspor PDF/Excel" dan berguna untuk laporan bulanan pengelola ruang server.

## User story dan AC (usulan, masuk PRD v0.19)

**US-WO-08 (Could, dikerjakan PR 15)** Sebagai user, saya ingin mengunduh rekap work order per periode dalam format Excel untuk laporan.

- **AC1:** Given daftar Work order dengan filter periode tenggat (dari-sampai) dan filter lain (status, jenis, teknisi, tenggat, pencarian), When saya menekan "Ekspor Excel", Then terunduh berkas `.xlsx` berisi **semua** WO yang cocok (bukan hanya 25 baris halaman itu), dengan urutan yang sama.
- **AC2:** Berkas berisi dua sheet: **Ringkasan** (periode, filter yang dipakai, waktu unduh, pengunduh, jumlah per status, jumlah per jenis, jumlah terlambat, persentase selesai tepat waktu, jumlah per teknisi) dan **Work order** (satu baris per WO, kolom di bawah). Tanggal berformat tanggal Excel sehingga bisa diurutkan dan disaring di Excel. Tabel rincian untuk hal yang sedang disaring (status, jenis, atau teknisi) tidak ditampilkan karena isinya hanya satu baris yang sama dengan jumlah total. Revisi tinjauan preview: tabel bergaris tepi, judul kolom berlatar abu-abu.
- **AC3:** Periode tidak valid (tanggal akhir sebelum tanggal awal, atau lebih dari 366 hari) ditolak dengan pesan; daftar dan ekspor tidak dijalankan.
- **AC4:** Ekspor wajib login; semua peran boleh (sama dengan hak melihat WO, PRD §5). Tanpa login ditolak.
- **AC5:** Tidak ada WO yang cocok: tombol tetap dapat ditekan dan berkas berisi Ringkasan dengan jumlah 0 dan sheet Work order berisi judul kolom saja.

Kolom sheet Work order: Nomor, Judul, Jenis, Status, Terlambat (Ya/Tidak), Device, Asset tag, Lokasi (room · rack), Teknisi, Tenggat, Dimulai, Selesai, Checklist (misalnya "3 dari 5"), Foto bukti (jumlah), Catatan hasil atau alasan pembatalan, Dibuat oleh.

## Cara kerja

1. **Filter periode baru di HAL-13:** dua kolom tanggal "Tenggat dari" dan "sampai" (`?from=2026-12-01&to=2026-12-31`), memakai `DateInput` yang sudah ada. Filter ini ikut menyaring daftar di layar, jadi yang diekspor selalu sama dengan yang dilihat.
2. **Tombol sekunder "Ekspor Excel"** (ikon `file-spreadsheet`) di header HAL-13, untuk semua peran. Tombol berupa tautan ke `GET /api/work-orders/export?` + parameter filter yang sedang aktif.
3. **Route handler ekspor** (bukan server action, karena hasilnya berkas unduhan; sama seperti label QR): sesi dari `userFromHeaders` (tanpa sesi 401) → parameter dibaca dengan parser yang sama dengan daftar (`woStatusOf`, `woTypeOf`, `woDueFilterOf`, skema periode Zod) → query tanpa paginasi (batas 5.000 baris) → baris dan ringkasan disusun fungsi murni `domain/wo-export.ts` → berkas dibuat `write-excel-file` → `Content-Disposition: attachment; filename="rekap-wo-2026-12-01-sd-2026-12-31.xlsx"`.
4. Tanpa periode, nama berkas `rekap-wo-semua-<tanggal unduh>.xlsx`.
5. Tanpa audit log: ekspor hanya membaca data (audit log mencatat perubahan, PRD US-AUD-01).

## Perbandingan paket (P5)

| | A. `write-excel-file` 4.1.24 (rekomendasi) | B. `exceljs` 4.4.0 | C. CSV tanpa paket |
|---|---|---|---|
| Format | `.xlsx` asli, lebar kolom, huruf tebal, format tanggal | `.xlsx`, fitur paling lengkap | `.csv`, dibuka Excel tetapi bukan berkas Excel |
| Ukuran dan dependensi | Kecil, 2 dependensi (`fflate`, `archiver-node`), MIT | 9 dependensi lama (`uuid` 8, `archiver` 5), rilis terakhir Des 2024 | Nol |
| Perawatan | Aktif (rilis 28 Des 2026, lebih dari 24 jam) | Jarang dirilis | - |
| Risiko | API sederhana, cukup untuk rekap | Peringatan paket usang saat install | Tanggal dan angka sering salah tampil di Excel berbahasa Indonesia; syarat "Excel" bisa dipertanyakan |

Paket `xlsx` (SheetJS) di npm tidak dipakai: versi npm terakhir 0.18.5 (2022) punya celah keamanan yang diketahui dan tidak diperbarui di npm.

Dev dependency untuk tes: `read-excel-file` 9.3.35 (pembuat yang sama, rilis 31 Des 2026) agar tes integrasi dan E2E membaca ulang isi berkas, bukan hanya memeriksa ukurannya.

## Berkas

| Berkas | Isi |
|---|---|
| `src/domain/wo-export.ts` | Murni: susunan kolom, baris per WO, ringkasan (jumlah per status dan jenis, terlambat, persen tepat waktu), nama berkas, teks filter |
| `src/domain/schemas/work-orders.ts` | Skema periode (`from`, `to`, urutan, batas 366 hari) |
| `src/server/queries/work-orders.ts` | Filter periode di `listWhere`; `listWorkOrdersForExport` (tanpa paginasi, kolom tambahan) |
| `src/app/api/work-orders/export/route.ts` | Route ekspor |
| `src/app/(app)/work-orders/page.tsx` | Filter periode dan tombol "Ekspor Excel" |
| `src/lib/list-params.ts` (bila perlu) | Parameter `from`/`to` ikut dibawa saat ganti halaman |
| `specs/PRD.md` v0.19 | US-WO-08; keputusan US-DEV-06 dipindah ke Won't (lihat bawah) |
| `specs/design.md` v0.21 | HAL-13 filter periode dan tombol ekspor, isi berkas |
| `specs/tech.md` v0.19 | T4 (route ekspor), paket, §15 |
| `docs/penjelasan/pr-15-ekspor-excel-wo.md`, `DOKUMEN.md`, README, devlog | Seperti biasa |

Tanpa migrasi, tanpa environment variable baru.

## Tes (perkiraan)

- **Unit:** baris per WO (Terlambat, checklist, lokasi tanpa rack, teknisi kosong, catatan vs alasan batal), ringkasan (persen tepat waktu, nol WO), nama berkas, skema periode (urutan, 366 hari, format).
- **Integrasi:** filter periode di daftar dan ekspor sama hasilnya; ekspor mengambil semua baris (lebih dari 25); route 401 tanpa sesi, 200 untuk Viewer, 400 untuk periode salah; isi berkas dibaca ulang (dua sheet, judul kolom, jumlah baris, tanggal).
- **E2E:** Sari (Viewer) mengisi periode, daftar tersaring, menekan "Ekspor Excel", berkas terunduh dengan nama yang benar dan isi yang cocok dengan daftar; periode terbalik menampilkan pesan.

## Seed

Tanpa seed preview dan tanpa seed produksi. 16 WO demo sudah cukup untuk contoh rekap.

## Keputusan yang ikut dicatat di PR ini

- **US-DEV-06 (ubah port per device) dipindah dari Should ke Won't** (keputusan tim 2 Jan 2027): perangkat dengan konfigurasi khusus biasanya dibeli beberapa unit, jadi dibuat sebagai model baru. Dicatat di PRD MoSCoW dan keputusan 57.

## Pertanyaan untuk tim

- **P1. Periode dihitung dari tanggal apa?**
  - **A. Tenggat (rekomendasi).** Setiap WO punya tenggat, termasuk yang belum dikerjakan, sehingga rekap "Desember" menunjukkan berapa yang selesai, terlambat, atau masih terbuka. Sama dengan filter Tenggat yang sudah ada.
  - B. Tanggal selesai. Hanya WO Selesai yang punya tanggal ini, jadi rekap berisi pekerjaan yang sudah beres saja.
  - C. Tanggal dibuat. Kurang berguna untuk WO preventif yang dibuat otomatis 7 hari sebelum tenggat.
- **P2. Di mana periode dipilih?**
  - **A. Filter di daftar HAL-13, tombol mengekspor yang sedang tampil (rekomendasi).** Yang diekspor selalu sama dengan yang dilihat; mudah dijelaskan dan diuji.
  - B. Modal "Ekspor" dengan pilihan periode sendiri. Daftar tidak berubah, tetapi filter ditulis dua kali.
- **P3. Siapa yang boleh mengekspor?**
  - **A. Semua peran (rekomendasi).** Semua peran boleh melihat WO (PRD §5); Viewer seperti kepala lab justru yang biasanya butuh laporan.
  - B. Admin saja.
- **P4. Isi berkas?**
  - **A. Dua sheet: Ringkasan dan Work order (rekomendasi).** Ringkasan langsung bisa dipakai di laporan dan terlihat bagus saat demo.
  - B. Satu sheet daftar WO saja. Lebih cepat dikerjakan sedikit.
- **P5. Paket:** **A. `write-excel-file` (rekomendasi)**, B. `exceljs`, C. CSV tanpa paket (lihat tabel).
