# Penjelasan PR 16: Kalender, Akun saya, dan cetak label massal

Dokumen ini untuk tim (Haldrian, Calvin, Christian) agar bisa memahami dan menjelaskan PR 16 ke dosen. Detail teknis lengkap ada di [`plans/16-kalender-akun-label.md`](../../plans/16-kalender-akun-label.md), keputusan di PRD keputusan 59, tampilan di design.md HAL-19, HAL-28, HAL-31, dan urutan di tech.md §15.

---

## 1. Tujuan dalam satu kalimat

Setelah PR 16, **semua kebutuhan Should SIRAMA selesai**: jadwal maintenance terlihat di kalender bulanan, setiap user bisa mengganti password sendiri, dan Admin bisa mencetak banyak label QR sekaligus di kertas label A4.

Semula direncanakan sebagai tiga PR (16 Kalender, 17 Akun saya, 18 cetak label). Tim memutuskan menggabungkannya agar cepat selesai, karena ketiganya kecil dan tidak saling bergantung. Satu-satunya Should lain, US-DEV-06 (ubah port per device), sudah diputuskan Won't di PR 15.

---

## 2. Untuk apa? (nilai bisnis)

| Fitur | Masalah sebelumnya | Sesudah PR 16 |
|---|---|---|
| **Kalender** | Jadwal maintenance tersebar di daftar WO dan daftar maintenance plan; sulit melihat "minggu depan ada pekerjaan apa saja" | Satu layar bulanan: WO dengan warna status dan jadwal otomatis 6 bulan ke depan. Pengelola bisa melihat hari yang padat dan menggeser tenggat bila perlu |
| **Akun saya** | Password hanya bisa diganti Admin. Bila teknisi curiga password-nya diketahui orang lain, ia harus menghubungi Admin | User mengganti sendiri, dan sesi di perangkat lain langsung berakhir |
| **Cetak label massal** | Label QR diunduh satu per satu dari halaman device. Untuk satu rack berisi 12 device berarti 12 kali unduh dan mengatur cetak sendiri | Pilih device (atau semua device satu rack), lalu satu kali cetak di kertas label A4 isi 24 yang dijual umum |

---

## 3. Apa yang dibangun

| Bagian | Isi | Kebutuhan |
|---|---|---|
| **HAL-19 Kalender** (`/calendar`) | Grid bulan Senin-Minggu, tombol bulan sebelumnya, berikutnya, dan Hari ini; filter Teknisi dan Jenis | US-CAL-01 |
| Label WO | Nomor dan judul dengan warna status (Terjadwal indigo, Dikerjakan amber, Selesai hijau, Dibatalkan abu); klik membuka detail WO | US-CAL-01 AC1 |
| Label jadwal otomatis | Bergaris putus-putus, berisi judul plan dan "terjadwal otomatis", sampai 6 bulan ke depan; klik membuka maintenance plan | US-CAL-01 AC2 |
| Tanggal padat | Lebih dari 3 label: "+n lainnya" membuka dialog berisi semua label tanggal itu | KOM-46 |
| Kalender di HP | Agenda per tanggal, karena 7 kolom di layar 375 px terlalu sempit | Keputusan P2 |
| **HAL-31 Akun saya** (`/account`) | Data akun (hanya dibaca) dan form Ganti password: password lama, password baru, ulangi password baru | US-AUTH-04 |
| Pintu masuk | "Akun saya" di menu user header (desktop) dan menu HP | design.md §5.3, MOD-10 |
| **HAL-28 Cetak label** (`/labels/print`) | Lembar A4 berisi 24 label (3 × 8), lebih dari 24 menambah lembar; tombol Cetak | US-QR-03 AC1 |
| Memilih device | Kotak centang di daftar device (Admin) dan tombol "Cetak label (n)"; tombol "Cetak label semua device" di detail rack | US-QR-03 AC1 |

---

## 4. Cara kerjanya

### Istilah

| Istilah | Arti |
|---|---|
| **Tenggat berikutnya (`nextDue`)** | Tanggal jatuh tempo maintenance plan berikutnya. Saat jadwal otomatis sudah membuat WO, tanggal ini sama dengan tenggat WO itu, dan baru maju satu interval setelah WO ditutup (BR-09) |
| **Sesi** | Tanda "sudah login" di satu browser. Login di laptop dan HP berarti dua sesi |
| **Hash password** | Password yang sudah diacak satu arah. Database hanya menyimpan hash, jadi password asli tidak bisa dibaca siapa pun |
| **`@page`** | Aturan CSS untuk ukuran kertas dan margin saat halaman dicetak |

### Kalender: menghitung jadwal otomatis yang belum menjadi WO

Contoh plan "Cek UPS" setiap 1 bulan dengan tenggat berikutnya 10 Januari:

1. **Belum ada WO** (jadwal otomatis baru membuat WO 7 hari sebelum tenggat): 10 Januari tampil sebagai label bergaris putus-putus, lalu 10 Februari, 10 Maret, dan seterusnya sampai 6 bulan ke depan.
2. **Sudah ada WO terbuka** untuk 10 Januari: tanggal itu tampil sebagai label WO berwarna. Jadwal otomatis dimulai dari 10 Februari agar tidak tampil dua kali.

Tanggal berikutnya dihitung sebagai kelipatan interval dari tanggal pertama (10 Jan + 1 bulan, 10 Jan + 2 bulan, ...), bukan ditambah satu per satu. Dengan begitu plan tanggal 31 tidak bergeser menjadi tanggal 28 setelah melewati Februari. Aturan ini ada di fungsi murni `domain/calendar.ts` dan diuji tanpa database.

### Akun saya: ganti password

1. User mengisi password lama, password baru, dan ulangi password baru.
2. Server memeriksa login (semua peran boleh, tetapi hanya untuk akunnya sendiri), lalu memeriksa isian dengan skema yang sama dengan form.
3. Di dalam satu transaksi database:
   - hash password lama dicocokkan,
   - hash baru disimpan,
   - sesi lain user itu dihapus (sesi yang sedang dipakai tetap),
   - audit log mencatat *"Ganti password"* tanpa password maupun hash.
4. Form dikosongkan dan muncul toast *"Password diganti. Sesi di perangkat lain sudah diakhiri."*

Caranya sama dengan atur ulang password oleh Admin di PR 8: langsung ke tabel Better Auth di transaksi yang sama dengan audit, agar keduanya pasti berhasil atau batal bersama.

### Cetak label

1. Admin mencentang device di daftar device. Kotak centang adalah isian form biasa, jadi menekan "Cetak label (3)" membuka `/labels/print?device=...&device=...`. Dari detail rack, tombolnya membuka `/labels/print?rack=...`.
2. Server memeriksa peran Admin, membaca device yang dipilih, lalu membuat SVG label yang sama persis dengan label di halaman device (PR 12).
3. Label disusun 3 kolom × 8 baris dengan ukuran kertas label A4 isi 24 (label 63,5 × 33,9 mm, margin atas 12,9 mm, kiri 7,2 mm).
4. Saat dicetak, CSS menyembunyikan sidebar, header, dan tombol, dan `@page` menghapus margin printer sehingga label pas dengan kotak di kertas.

---

## 5. Keputusan yang diambil dan alasannya

Tim meminta ketiga PR digabung dan langsung dikerjakan. Pilihan lain memakai rekomendasi:

| No | Pertanyaan | Pilihan | Alasan |
|---|---|---|---|
| P1 | Tiga PR atau satu? | **Satu PR 16** | Permintaan tim; ketiganya kecil dan terpisah |
| P2 | Kalender di HP | **Agenda per tanggal** | Grid 7 kolom di 375 px tidak muat nomor WO |
| P3 | "+n lainnya" membuka apa? | **Dialog semua label tanggal itu** | Daftar WO tidak memuat jadwal otomatis, jadi dialog lebih lengkap |
| P4 | Sesi lain setelah ganti password | **Diakhiri, sesi sendiri tetap** | Bila password bocor, penyusup di perangkat lain ikut keluar; user tidak perlu login ulang |
| P5 | Ganti password diaudit? | **Ya, aksi baru "Ganti password"** | Perubahan keamanan perlu jejak; butuh migrasi kecil (menambah nilai enum) |
| P6 | Cara memilih device | **Centang per halaman + tombol per rack** | Sederhana; satu rack (sampai 42 device) cukup untuk cetak massal |

---

## 6. Masalah yang ditemukan dan cara mengatasinya

| Masalah | Cara ditemukan | Penyelesaian |
|---|---|---|
| Judul plan di label kalender hilang di desktop; hanya "terjadwal otomatis" yang terlihat | Tangkapan layar | Label plan dibuat dua baris: judul di atas, keterangan di bawah |
| Pesan "Password baru tidak sama" muncul bersamaan dengan "Ulangi password baru" saat kolom kosong | Tes unit | Pemeriksaan "sama" dilewati bila kolom ulangi masih kosong |
| Tes lama daftar device mencari baris yang namanya diawali nama device | E2E | Nama baris Admin sekarang diawali kotak centang "Pilih ... untuk cetak label"; tes disesuaikan |
| Tiga tes lama gagal saat bukti testing berjalan tanggal 3 Jan: WO-0010 bertenggat 30 Des, bukan 31 Des (hari ini - 3) | Bukti testing di GitHub Actions | Seed memang memajukan tenggat bila tanggal sasaran tidak bisa dicapai dari kelipatan 3 bulan (31 Des dari 30 Sep). Tes diubah memakai fungsi seed yang sama (`planHistoryDues`), bukan mengasumsikan tepat 3 hari |

---

## 7. Pengujian

| Jenis | Alat | Jumlah baru di PR 16 | Yang dibuktikan |
|---|---|---|---|
| Unit | Vitest | 17 tes | Bulan dari URL, pindah bulan, grid Senin-Minggu; jadwal otomatis tanpa dan dengan WO terbuka, batas 6 bulan, tanggal 31, plan nonaktif, tenggat lewat; urutan label dan "+n"; 24 label per lembar, ukuran pas A4, batas 240, pilihan dari URL; skema ganti password |
| Integrasi | Vitest + database Neon | 6 tes | Ganti password: tanpa login ditolak, password lama salah, tidak sama, sama dengan lama; berhasil (password lama tidak berlaku, sesi lain dihapus, sesi sendiri tetap, audit tanpa password). Query kalender (WO di rentang, filter Korektif, jadwal plan setelah ada WO) dan query label (urutan asset tag dan posisi rack) |
| E2E | Playwright (desktop + HP 375 px) | 6 skenario (12 run) | Sari melihat WO dan jadwal otomatis lalu membuka plan; navigasi bulan dan filter Korektif; user uji mengganti password lalu login dengan password baru; Andi mencentang dua device lalu mencetak; cetak semua device satu rack; Viewer ditolak |

Video E2E skenario baru ada di [`docs/testing/e2e/`](../testing/e2e/). Bukti lengkap: [`docs/testing/README.md`](../testing/README.md).

---

## 8. Di mana kodenya

| Bagian | Berkas |
|---|---|
| Aturan kalender | `src/domain/calendar.ts` |
| Query kalender | `src/server/queries/calendar.ts` |
| Halaman dan komponen kalender | `src/app/(app)/calendar/page.tsx`, `src/components/sirama/calendar-view.tsx`, `calendar-chip.tsx`, `calendar-day-dialog.tsx` |
| Skema dan aksi ganti password | `src/domain/schemas/account.ts`, `src/server/actions/account.ts` |
| Halaman Akun saya | `src/app/(app)/account/page.tsx`, `src/components/sirama/change-password-form.tsx` |
| Aturan lembar label | `src/domain/label-sheet.ts` |
| Query dan halaman cetak | `src/server/queries/labels.ts`, `src/app/(app)/labels/print/page.tsx`, `src/components/sirama/label-print-controls.tsx` |
| Migrasi aksi audit | `db/migrations/0003_password_change_audit.sql` |
| Tes | `tests/unit/calendar.test.ts`, `label-sheet.test.ts`, `account-schema.test.ts`; `tests/integration/account-actions.test.ts`, `calendar-label-queries.test.ts`; `tests/e2e/calendar.spec.ts`, `account.spec.ts`, `labels.spec.ts` |

---

## 9. Cara mencoba sendiri

1. **Kalender:** login sebagai Sari, buka Maintenance > Kalender. WO bulan ini tampil berwarna. Tekan "Bulan berikutnya" untuk melihat jadwal otomatis bergaris putus-putus. Klik salah satunya untuk membuka maintenance plan. Pilih filter Jenis: Korektif, maka jadwal otomatis hilang. Di HP, kalender tampil sebagai agenda.
2. **Akun saya:** klik nama di kanan atas, pilih "Akun saya". Coba password lama yang salah, lalu isian baru yang tidak sama, lalu yang benar. Untuk demo, pakai akun uji yang dibuat Admin, bukan akun demo, supaya password demo tidak berubah.
3. **Cetak label:** login sebagai Andi, buka Device, centang tiga device, tekan "Cetak label (3)". Tekan "Cetak" dan pilih "Simpan sebagai PDF" untuk melihat hasilnya. Dari detail rack RK-A01, tekan "Cetak label semua device".

---

## 10. Pertanyaan yang mungkin diajukan dosen

**Kenapa jadwal otomatis tidak disimpan di database saja?** Jadwal itu bisa dihitung dari tenggat berikutnya dan interval. Bila disimpan, setiap perubahan plan harus memperbarui ratusan baris. Dengan dihitung saat halaman dibuka, kalender selalu sesuai data plan terbaru.

**Bagaimana mencegah orang lain mengganti password saya?** Server hanya mengubah password milik user yang sedang login, dan password lama wajib benar. Hak akses dicek di server, bukan hanya di tampilan.

**Kenapa sesi lain diakhiri?** Bila password sempat diketahui orang lain dan ia sudah login di perangkatnya, mengganti password saja tidak cukup. Sesinya juga harus berakhir.

**Kenapa label berupa SVG, bukan gambar PNG?** SVG adalah gambar vektor, jadi QR tetap tajam di printer apa pun, dan ukurannya bisa ditulis dalam milimeter sesuai kotak kertas label.

**Kenapa hanya Admin yang bisa mencetak label?** Sesuai design.md HAL-28: label ditempel saat inventaris dicatat, dan itu tugas Admin. Semua peran tetap bisa melihat dan mengunduh label satu device di halaman device.
