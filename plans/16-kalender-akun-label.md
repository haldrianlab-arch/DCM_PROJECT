# Rencana PR 16: Kalender, Akun saya, dan cetak label massal

Status: disetujui (2 Jan 2027). Tim meminta sisa tiga PR Should (rencana awal PR 16 Kalender, PR 17 Akun saya, PR 18 cetak label massal) digabung menjadi satu PR dan langsung dikerjakan; pilihan terbuka memakai rekomendasi di bawah (P1-P6 = A). PR ini juga membawa catatan setelah merge PR 15 (devlog, baris Build README). Tanpa seed.

## Tujuan

Menyelesaikan semua kebutuhan Should yang tersisa (US-DEV-06 sudah Won't, keputusan 57):

1. **HAL-19 Kalender** (US-CAL-01): menu Kalender di sidebar sudah ada sejak PR 2, tetapi `/calendar` belum dibuat.
2. **HAL-31 Akun saya** (US-AUTH-04): user mengganti password sendiri. Sekarang hanya ada atur ulang oleh Admin untuk user lain (MOD-12), dan menu user hanya berisi "Keluar".
3. **HAL-28 Cetak label** (US-QR-03): banyak label QR sekaligus di kertas A4. Sekarang label hanya bisa diunduh satu per satu dari HAL-10.

## User story dan AC

- **US-CAL-01 AC1:** setiap WO tampil pada tanggal tenggatnya dengan warna statusnya.
- **US-CAL-01 AC2:** tenggat maintenance plan aktif yang belum menjadi WO tampil sebagai "terjadwal otomatis" sampai 6 bulan ke depan (berdasarkan interval).
- **US-AUTH-04 AC1:** password lama benar dan password baru diisi dua kali yang sama: password berganti.
- **US-AUTH-04 AC2:** password lama salah atau dua isian password baru berbeda: ditolak.
- **US-QR-03 AC1:** pilih beberapa device (atau semua device dalam satu rack) lalu "Cetak label": halaman siap cetak berisi label dalam grid A4.

## Cara kerja

### Kalender (HAL-19, KOM-46)

- URL `/calendar?month=2027-01`; tanpa `month` = bulan ini (WIB). Tombol "Bulan sebelumnya", "Bulan berikutnya", "Hari ini". Minggu dimulai Senin.
- Filter KOM-18: **Teknisi** (termasuk "Belum ada teknisi") dan **Jenis**, nilai sama dengan HAL-13.
- **WO**: semua WO bertenggat di grid yang tampil (termasuk hari dari bulan sebelah), label kecil berisi nomor WO dengan warna lencana status (Terjadwal indigo, Dikerjakan amber, Selesai hijau, Dibatalkan abu), klik membuka HAL-15.
- **Tenggat plan** (AC2), fungsi murni `domain/calendar.ts`: plan aktif; tenggat pertama yang belum menjadi WO adalah `nextDue`, atau `nextDue` + 1 interval bila plan sedang punya WO terbuka (WO terbuka itu bertenggat `nextDue`, BR-09). Tenggat berikutnya dihitung kelipatan interval dari tenggat itu (seperti `resumeDue`, agar tanggal 31 tidak bergeser) sampai hari ini + 6 bulan. Label bergaris putus-putus tanpa isian, judul plan dan "terjadwal otomatis", klik membuka HAL-18. Filter teknisi memakai teknisi default plan; filter Jenis Korektif menyembunyikannya.
- Lebih dari 3 label di satu tanggal: 3 label pertama (WO dulu, lalu plan) dan tombol "+n lainnya" yang membuka dialog berisi semua label tanggal itu.
- Keterangan kedua gaya label di bawah kalender.
- **HP (375 px):** grid 7 kolom terlalu sempit untuk nomor WO, jadi di HP tampil daftar agenda per tanggal untuk bulan itu (hanya tanggal yang punya label), dengan navigasi dan filter yang sama.

### Akun saya (HAL-31)

- URL `/account`, semua peran. Pintu masuk: "Akun saya" di menu user header (desktop) dan MOD-10 (HP).
- Seksi data akun (hanya dibaca): nama, email, peran, keahlian (Teknisi).
- Seksi **Ganti password**: "Password lama", "Password baru", "Ulangi password baru", tombol "Simpan password". Pesan di kolom: *"Password lama salah."*, *"Password baru tidak sama."*, panjang 8-128 (sama dengan MOD-12), dan *"Password baru harus berbeda dari password saat ini."* (pesan yang sudah ada).
- Server action `changeOwnPassword`: `authorize()` semua peran → Zod → transaksi: cek hash password lama (`better-auth/crypto`, sama dengan MOD-12) → simpan hash baru → **hapus sesi lain** user itu (sesi yang sedang dipakai tetap) → `writeAudit` aksi baru `password_change` tanpa password atau hash. Setelah berhasil: toast *"Password diganti"* dan form dikosongkan.
- Aksi audit baru = nilai enum baru `password_change` (**migrasi** `ALTER TYPE audit_action ADD VALUE`), label *"Ganti password"*. Migrasi berjalan otomatis di build Vercel seperti PR 14.

### Cetak label (HAL-28)

- URL `/labels/print?device=<id>&device=<id>` atau `/labels/print?rack=<id>`. **Admin saja** (design.md); peran lain HAL-29.
- **HAL-08 Daftar device (Admin):** kolom kotak centang di kiri, kotak "Pilih semua di halaman ini" di kepala kolom, dan tombol "Cetak label (n)" di atas tabel yang nonaktif bila belum ada yang dipilih. Pilihan berlaku untuk halaman yang tampil (25 device); untuk banyak device sekaligus tersedia tombol di rack. Centang memakai form GET biasa (`form="label-print"`), jadi tabel tetap Server Component.
- **HAL-07 Detail rack (Admin):** tombol "Cetak label semua device" (device di rack itu, urut posisi dari atas).
- Halaman cetak: judul *"Cetak label"*, keterangan *"12 label, 1 lembar A4"*, tombol "Cetak" (dialog cetak browser) dan "Kembali". Pratinjau lembar A4 berisi label KOM-41 yang sama dengan HAL-10 (SVG dari `domain/qr-label.ts`, disisipkan langsung agar siap cetak tanpa menunggu gambar), grid 3 × 8 = 24 label per lembar dengan margin kertas label A4 isi 24 (atas 12,9 mm, kiri 7,2 mm, jarak kolom 2,5 mm). Lebih dari 24 device menambah lembar. Tampilan cetak (`@page A4`, margin 0) menyembunyikan sidebar, header, bar bawah, dan tombol.
- Batas 240 label (10 lembar) per cetak; id yang tidak dikenal diabaikan; tanpa device valid: pesan *"Pilih device yang akan dicetak labelnya."* dengan tautan ke daftar device.

## Keputusan yang diambil (rekomendasi)

| No | Pertanyaan | Pilihan | Alasan |
|---|---|---|---|
| P1 | Tiga PR atau satu? | **Satu PR 16** | Permintaan tim; ketiganya kecil dan tidak saling bergantung |
| P2 | Kalender di HP | **Daftar agenda per tanggal** | Grid 7 kolom di 375 px tidak muat nomor WO; agenda tetap memuat data yang sama (US-QR-02 AC4 jadi acuan kenyamanan HP) |
| P3 | "+n lainnya" membuka apa? | **Dialog berisi semua label tanggal itu** | Daftar WO (HAL-13) tidak memuat tenggat plan, jadi dialog lebih lengkap |
| P4 | Sesi lain setelah ganti password | **Diakhiri, sesi yang dipakai tetap** | Praktik umum: bila password bocor, penyusup di perangkat lain ikut keluar; user tidak perlu login ulang |
| P5 | Ganti password diaudit? | **Ya, aksi baru `password_change`** (migrasi) | Perubahan keamanan perlu jejak; hanya nama user, tanpa password atau hash |
| P6 | Memilih device untuk label | **Centang per halaman + tombol per rack** | Tanpa state rumit; satu rack (sampai 42 device) cukup untuk cetak massal |

## Berkas

Baru:
- `src/domain/calendar.ts` (bulan, grid minggu, tenggat plan, kelompok per tanggal), `src/domain/schemas/account.ts` (skema ganti password), `src/domain/label-sheet.ts` (ukuran kertas, pembagian lembar, parameter URL)
- `src/server/queries/calendar.ts`, `src/server/actions/account.ts`, `src/server/queries/labels.ts`
- `src/app/(app)/calendar/page.tsx`, `src/components/sirama/calendar-view.tsx` (KOM-46), `src/app/(app)/account/page.tsx`, `src/components/sirama/change-password-form.tsx`, `src/app/(app)/labels/print/page.tsx`, `src/components/sirama/label-print-controls.tsx`
- Migrasi `drizzle/00xx_...sql` (nilai enum `password_change`)

Diubah:
- `src/domain/enums.ts`, `src/lib/labels.ts` (aksi audit), `src/components/sirama/user-menu.tsx`, `mobile-menu.tsx` (Akun saya), `src/app/(app)/layout.tsx` (sembunyikan shell saat cetak), `src/app/(app)/devices/page.tsx`, `src/components/ui/data-table.tsx` (kolom centang opsional), `src/app/(app)/racks/[id]/page.tsx`
- Dokumen: PRD v0.20, design.md v0.22, tech.md v0.20, penjelasan PR 16, devlog, DOKUMEN.md, README

## Tes

- **Unit:** `calendar.test.ts` (parameter bulan, grid Senin-Minggu, tenggat plan: tanpa WO terbuka, dengan WO terbuka, batas 6 bulan, tanggal 31, plan nonaktif; kelompok dan "+n"), `account-schema.test.ts` (tidak sama, panjang), `label-sheet.test.ts` (24 per lembar, batas 240, parameter `device`/`rack`).
- **Integrasi:** `account-actions.test.ts` (password lama salah, berbeda, sama dengan lama, berhasil: hash berganti, sesi lain dihapus, sesi sendiri tetap, audit tanpa hash; tanpa login ditolak), `calendar-queries.test.ts` (WO sesuai rentang dan filter; plan dengan WO terbuka mulai dari interval berikutnya), `label-queries.test.ts` (urutan per id dan per rack).
- **E2E:** `calendar.spec.ts` (Sari melihat WO demo di kalender, pindah bulan, tenggat plan bergaris putus-putus membuka HAL-18; HP agenda), `account.spec.ts` (user uji sendiri, bukan akun demo: salah password lama, berhasil ganti lalu login dengan password baru), `labels.spec.ts` (Andi mencentang dua device lalu Cetak label: dua label; dari rack: jumlah label = device di rack; Viewer ditolak).

## Pertanyaan terbuka

Tidak ada; P1-P6 memakai rekomendasi.
