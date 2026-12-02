# Penjelasan PR 3: Skema database lengkap dan seed lokasi

Dokumen ini untuk tim (Haldrian, Calvin, Christian) agar bisa memahami dan menjelaskan PR 3 ke dosen. Detail teknis lengkap ada di [`plans/03-skema-seed.md`](../../plans/03-skema-seed.md), keputusan di [`docs/devlog.md`](../devlog.md) sesi 15, dan bukti testing di [`docs/testing/`](../testing/README.md) (baris bertanda **PR 3**).

---

## 1. Tujuan dalam satu kalimat

Setelah PR 3, **seluruh tabel yang dibutuhkan SIRAMA sudah ada di database** beserta aturan penjaganya, dan data demo sudah berisi lokasi (site, room, rack), sehingga PR berikutnya tinggal membuat halaman dan aksi di atas tabel ini.

Posisinya di rencana kerja (tech.md §15): PR 1 kerangka, PR 2 pintu dan kunci (login), **PR 3 "denah dan lemari arsip" (struktur data)**, PR 4 dan seterusnya mengisi fitur (lokasi dan rack, katalog, device, cable, maintenance).

PR ini tidak menambah halaman. Yang berubah ada di dalam database dan di fungsi bersama yang akan dipakai semua fitur.

---

## 2. Apa yang dibangun

| Bagian | Isi | Dipakai nanti oleh |
|---|---|---|
| **18 tabel baru** | Lokasi, katalog, device/port/cable, maintenance plan dan WO, notifikasi, audit log, counter, riwayat cron | Semua PR berikutnya |
| **11 enum** | Nilai tetap seperti status device (Stok, Aktif, Pensiun), status WO, jenis port, aksi audit | Form, validasi, label tampilan |
| **Penghitung nomor** (`counters.ts`) | Membuat asset tag `DCM-0001` dan nomor WO `WO-0001` berurutan tanpa lompat | PR 6 (device), PR 10-11 (WO) |
| **Pencatat audit** (`audit.ts`) | Menulis "siapa mengubah apa, sebelum dan sesudahnya" dalam transaksi yang sama dengan perubahannya | Semua aksi yang mengubah data |
| **Seed lokasi** | Kampus Utama → Ruang Server Gedung A (RK-A01 s.d. RK-A04) dan Ruang Server Gedung B (kosong) | Demo, tes, PR 4 |
| **Label Indonesia** | Teks tampilan setiap nilai enum (Terjadwal, Dikerjakan, Power inlet, ...) | Semua halaman |

### Hubungan antartabel (disederhanakan)

```mermaid
erDiagram
    sites ||--o{ rooms : berisi
    rooms ||--o{ racks : berisi
    rooms ||--o{ devices : "tempat (wajib bila Aktif)"
    racks ||--o{ devices : "terpasang di (opsional)"
    manufacturers ||--o{ models : membuat
    models ||--o{ port_templates : "punya port bawaan"
    models ||--o{ devices : "jenis dari"
    device_functions ||--o{ devices : "kegunaan"
    devices ||--o{ ports : "punya port (salinan port template)"
    ports ||--o| cables : "ujung A"
    ports ||--o| cables : "ujung B"
    devices ||--o{ maintenance_plans : "dijadwalkan"
    maintenance_plans ||--o{ work_orders : "menghasilkan WO preventif"
    devices ||--o{ work_orders : "dikerjakan pada"
    work_orders ||--o{ work_order_items : checklist
    user ||--o{ work_orders : "teknisi"
    user ||--o{ notifications : menerima
    user ||--o{ audit_logs : pelaku
```

---

## 3. Cara kerjanya

### Istilah yang dipakai

| Istilah | Artinya |
|---|---|
| **Skema** | Rancangan tabel: nama tabel, kolom, tipe data, dan aturannya. Ditulis di kode TypeScript (`src/server/db/schema/`), lalu diubah menjadi SQL. |
| **Enum** | Kolom yang hanya boleh berisi nilai dari daftar tetap, misalnya status device hanya `stock`, `active`, `retired`. |
| **Constraint** | Aturan yang dijaga langsung oleh database. Bila dilanggar, database menolak menyimpan. Contoh: nama rack tidak boleh sama di room yang sama. |
| **CHECK** | Jenis constraint berupa syarat, misalnya "tinggi rack antara 1 dan 60 U". |
| **Foreign key (FK)** | Kolom yang menunjuk baris di tabel lain, misalnya `racks.room_id` menunjuk room. `RESTRICT` = baris induk tidak bisa dihapus selama masih dipakai; `CASCADE` = anak ikut terhapus. |
| **Indeks unik parsial** | Aturan "tidak boleh ganda" yang hanya berlaku untuk sebagian baris, misalnya hanya untuk WO yang masih terbuka. |
| **Transaksi** | Sekelompok perubahan yang berhasil semua atau batal semua. Tidak ada keadaan setengah jadi. |
| **Rollback** | Membatalkan seluruh isi transaksi. |
| **Migrasi** | Berkas SQL yang membuat tabel. PR 3 menambah `db/migrations/0001_inventory_maintenance.sql`. |

### Dua lapis penjaga aturan

Aturan bisnis dijaga di dua tempat:

1. **Server action** (PR 4 dan seterusnya): memeriksa lebih dulu dan memberi pesan yang jelas bagi user, misalnya "Nama rack sudah dipakai di room ini."
2. **Database** (PR 3): pengaman terakhir. Walaupun ada bug di kode atau data dimasukkan lewat seed, data yang melanggar aturan tetap ditolak.

Aturan yang dijaga database di PR 3:

| Aturan | Contoh yang ditolak | Kode |
|---|---|---|
| Nama site unik; nama room unik di site yang sama; nama rack unik di room yang sama | Dua rack "RK-A01" di Gedung A | US-LOC-01 AC4, US-RAK-01 AC2 |
| Tinggi rack 1-60 U, bawaan 42 U | Rack 0 U atau 61 U | US-RAK-01 AC1 |
| Device Stok/Pensiun tidak punya penempatan; device Aktif wajib punya room | Device Stok yang masih tercatat di RK-A01 | BR-05 |
| Sisi rack dan posisi U selalu berpasangan, hanya di dalam rack, posisi minimal U1 | Device di U0, atau punya posisi U tanpa rack | CHECK tambahan |
| Uplink hanya untuk port data | Power inlet ditandai uplink | BR-22 |
| Satu port hanya untuk satu cable; kedua ujung cable berbeda | Port eth0 dipakai dua cable | BR-06 |
| WO preventif wajib punya maintenance plan asal, korektif tidak | WO korektif yang menunjuk maintenance plan | BR-17 |
| Satu maintenance plan hanya punya satu WO terbuka | Cron membuat WO kedua untuk plan yang sama | BR-08 |
| Notifikasi pengingat tidak ganda | Cron dijalankan dua kali sehari | NFR-06 |
| Room berisi rack, rack berisi device, dan port yang tersambung cable tidak bisa dihapus | Menghapus Gedung A | BR-14 |

### Nomor berurutan tanpa lompat (BR-07, BR-15)

Asset tag dan nomor WO diambil dari tabel `counters` dengan satu perintah: "naikkan nilai counter satu, lalu beri tahu nilainya". Perintah itu dijalankan **di dalam transaksi yang sama** dengan penyimpanan device atau WO:

- Dua Admin menyimpan bersamaan: baris counter terkunci sampai transaksi pertama selesai, jadi keduanya mendapat nomor berbeda.
- Penyimpanan gagal: kenaikan counter ikut dibatalkan, jadi nomor berikutnya tidak melompat.

Ini alasan tidak memakai fitur `sequence` bawaan PostgreSQL: sequence tetap melompati nomor saat transaksi gagal (tech.md T15).

### Audit log dalam transaksi yang sama (US-AUD-01)

`writeAudit` dipanggil di dalam transaksi perubahan data. Bila perubahan gagal, catatan audit ikut batal; bila catatan audit gagal ditulis, perubahan juga batal. Jadi tidak mungkin ada perubahan tanpa jejak, atau jejak tanpa perubahan. Data sebelum dan sesudah disimpan tanpa kolom waktu sistem dan tanpa password atau token. Modul audit sengaja hanya punya fungsi tulis (US-AUD-01 AC3).

### Seed: reset penuh dalam satu langkah

`pnpm db:seed` sekarang mengosongkan **semua** tabel dengan satu perintah `TRUNCATE`, lalu mengisi akun demo dan lokasi, semuanya dalam satu transaksi. Daftar tabel dibaca otomatis dari skema, jadi tabel baru di PR berikutnya ikut dikosongkan tanpa perlu diingat. Ini wajib berubah: setelah PR 3, tabel lain (audit log, WO, notifikasi) menunjuk ke tabel `user`, sehingga cara lama (hanya menghapus tabel login) akan ditolak database.

---

## 4. Keputusan yang diambil dan alasannya

Setiap keputusan dibahas dengan pilihan ganda di plan mode, lalu dicatat di tech.md v0.4, PRD v0.8, design.md v0.7, dan devlog.

| Keputusan | Alasan |
|---|---|
| Data demo punya room kedua yang kosong ("Ruang Server Gedung B") | Wireframe dan design.md memakai room kedua untuk pemilih room di dashboard dan contoh hapus room. Dengan room ini keduanya bisa didemokan tanpa menyiapkan data manual. PRD Lampiran A diperbarui. |
| Audit log mencatat aksi bermakna (Mulai WO, Selesaikan WO, Batalkan WO, Nonaktifkan/Aktifkan user, Atur ulang password), bukan hanya Buat/Ubah/Hapus | Lebih mudah dibaca: "Rina memulai WO-0012" lebih jelas daripada "Rina mengubah WO-0012". design.md HAL-27 diperbarui. |
| Database diberi CHECK tambahan di luar tech.md | Murah dan menangkap data rusak dari seed atau bug, misalnya device di U0. Setiap CHECK punya tes. |
| Jenis objek audit sebagai enum (11 jenis dari US-AUD-01 AC1) | Nilainya tetap dan dipakai sebagai filter audit log. |
| Skema dipecah per kelompok tabel | Satu berkas akan terlalu panjang untuk dibaca dan dijelaskan (tech.md §3 sudah mengizinkan). |
| Port template ikut terhapus bersama modelnya | Port template adalah bagian dari model. Tanpa ini, model yang tidak dipakai device mana pun tetap tidak bisa dihapus. |

---

## 5. Masalah yang ditemukan dan cara mengatasinya

| Masalah | Cara ditemukan | Penyelesaian |
|---|---|---|
| Seed lama hanya mengosongkan tabel login; setelah ada audit log yang menunjuk user, seed akan ditolak database | Analisis saat menyusun rencana | Seed diganti reset penuh dengan satu `TRUNCATE`; ada tes khusus "seed tetap berhasil walau audit log menunjuk akun demo" |
| Tes integrasi lokal menjadi sekitar 3 menit | Waktu tes per berkas | Penyebabnya latensi dari Indonesia ke server Neon di Amerika (sekitar 0,2 detik per perintah). Seed diubah memakai sisip massal (lebih sedikit perintah). Di CI (server GitHub di Amerika) tes jauh lebih cepat. |

---

## 6. Pengujian

| Jenis | Alat | Jumlah baru di PR 3 | Yang dibuktikan |
|---|---|---|---|
| Unit | Vitest | 29 tes (total 229) | Format asset tag dan nomor WO (BR-07, BR-15), salinan data untuk audit (tanpa password, tanggal sebagai teks), setiap nilai enum punya label Indonesia |
| Integrasi | Vitest + database Neon | 37 tes (total 54; 2 tes seed lama dipindah ke `seed.test.ts`) | Setiap constraint di tabel §3 (data uji dibuat di transaksi yang di-rollback sehingga tidak mengotori database); counter berurutan, tidak melompat saat gagal, aman bila bersamaan; audit log tertulis dan ikut batal; seed berisi data yang benar dan bisa diulang |
| E2E | Playwright | Tidak ada yang baru | Semua skenario login PR 2 tetap lulus di atas skema baru |

Bukti lengkap (tabel setiap tes, hasil, dan video): [`docs/testing/README.md`](../testing/README.md).

---

## 7. Di mana kodenya

| Bagian | Berkas |
|---|---|
| Skema per kelompok | `src/server/db/schema/` (`enums.ts`, `auth.ts`, `locations.ts`, `catalog.ts`, `inventory.ts`, `maintenance.ts`, `system.ts`) |
| Migrasi | `db/migrations/0001_inventory_maintenance.sql` |
| Daftar nilai enum (tanpa database) | `src/domain/enums.ts` |
| Format asset tag dan nomor WO | `src/domain/identifiers.ts` |
| Penghitung nomor | `src/server/counters.ts` |
| Pencatat audit | `src/server/audit.ts` |
| Label bahasa Indonesia | `src/lib/labels.ts` |
| Seed | `db/seed/reset.ts`, `db/seed/users.ts`, `db/seed/locations.ts` |
| Tes | `tests/unit/identifiers.test.ts`, `tests/unit/audit-snapshot.test.ts`, `tests/unit/labels.test.ts`, `tests/integration/schema.test.ts`, `counters.test.ts`, `audit.test.ts`, `seed.test.ts`, `db-helpers.ts` |

---

## 8. Kronologi pengerjaan

1. **Rencana** (plan mode): membaca tech.md §4, §11, §15, PRD Lampiran A dan C, design.md HAL-27; menemukan tiga celah (room kedua di wireframe, aksi audit, constraint tambahan) yang diputuskan tim lewat pilihan ganda; rencana ditulis di `plans/03-skema-seed.md` dan disetujui.
2. **Domain**: daftar enum, format nomor, label Indonesia, unit test.
3. **Skema dan migrasi**: tabel dipecah per kelompok, migrasi dibuat dan ditinjau (hanya `CREATE`, tabel login tidak tersentuh), diterapkan ke branch `dev`.
4. **Fungsi bersama**: counter dan audit log.
5. **Seed**: reset penuh, akun demo, lokasi.
6. **Pengujian**: tes constraint, counter, audit, seed; tes login PR 2 disesuaikan dengan seed baru.
7. **Dokumen**: tech.md v0.4, PRD v0.8, design.md v0.7, CLAUDE.md, penjelasan ini, bukti testing.

---

## 9. Cara mencoba sendiri

PR ini tidak punya halaman baru. Yang bisa dicek:

1. Di PR GitHub, buka berkas `db/migrations/0001_inventory_maintenance.sql` dan cocokkan tabel serta aturannya dengan tech.md §4.
2. Pastikan CI hijau (migrasi berjalan dari nol di branch database sementara dan semua tes lulus).
3. Buka preview dan login seperti biasa: bukti migrasi juga berjalan di database preview.
4. Lokal: `pnpm db:seed`, lalu `pnpm db:studio` untuk melihat isi tabel `sites`, `rooms`, dan `racks`.

---

## 10. Pertanyaan yang mungkin diajukan dosen

**Kenapa aturan dicek dua kali, di aplikasi dan di database?** Aplikasi memberi pesan yang ramah bagi user; database adalah pengaman terakhir bila ada bug atau data masuk lewat jalur lain. Contoh BR-08: dua cron yang berjalan bersamaan tidak bisa membuat WO ganda karena database menolaknya.

**Bagaimana menjamin nomor asset tag tidak ada yang terlewat?** Nomor diambil di dalam transaksi yang sama dengan penyimpanan device. Bila penyimpanan gagal, kenaikan nomor ikut dibatalkan. Diuji: transaksi gagal tidak membuat nomor melompat, dan lima transaksi bersamaan mendapat nomor 1 sampai 5 tanpa ganda.

**Kenapa status Maintenance tidak ada di database?** Status Maintenance diturunkan dari "ada WO yang sedang Dikerjakan" (tech.md T14). Dengan begitu status device tidak mungkin tidak sinkron dengan WO-nya.

**Apakah audit log bisa diubah?** Aplikasi tidak punya fungsi untuk mengubah atau menghapus audit log; diuji di `audit.test.ts`. Seed demo mengosongkannya hanya sebagai bagian dari reset data demo.

**Bagaimana tes tidak mengotori database?** Tes constraint membuat datanya di dalam transaksi yang selalu dibatalkan di akhir. Tes lain mereset database ke data demo sebelum berjalan.
