# PR 6: Device

Rencana ini ditulis di plan mode dan ikut di-commit setelah disetujui. Empat pertanyaan terbuka sudah dijawab tim (4 Des 2026); semuanya memilih rekomendasi.

| | |
|---|---|
| Branch | `feat/06-device` dari `main` (bersih, `5593741`) |
| Judul PR | `PR 6: Device (daftar, form dengan pratinjau posisi, detail, status, hapus)` |
| Acuan | tech.md §3, §4.2, §5.1, §5.3, §5.4, §5.5, §7, §11, §15 baris 6; PRD E4 (US-DEV-01 s.d. US-DEV-05), US-RAK-03 AC2, BR-01 s.d. BR-07, BR-09, BR-14, BR-16, BR-19, BR-20, §5 matriks, §11 R1 dan R3, Lampiran A, C; design.md §4.2, §6.1-§6.5, TPL-01 s.d. TPL-03, TPL-05, HAL-08, HAL-09, HAL-10, MOD-06, KOM-07, KOM-20, KOM-33, KOM-43; wireframe 02 |

## Konteks dan tujuan

Lokasi dan rack (PR 4) serta katalog (PR 5) sudah ada, tetapi device baru bisa masuk lewat SQL. PR 6 membuat Admin bisa **mendaftarkan device dari model** (port tersalin otomatis, asset tag berurutan), **menempatkannya** di room atau rack dengan validasi posisi yang terlihat sebelum disimpan (KOM-33 mode pratinjau), **mengubah status** sesuai siklus hidup, dan **menghapus** device yang salah input. Semua user bisa membuka daftar dan detail device. Tautan yang sudah dipasang PR 4-5 ("+ Pasang di sini" di elevation, nama device di elevation, pohon lokasi, dan detail model) kini menuju halaman sungguhan, bukan HAL-30.

Dua area rawan PRD §11 ada di PR ini: **R1 validasi posisi rack** dan **R3 status device** (US-DEV-03 AC3, AC5). Keduanya mendapat tes paling lengkap.

## AC dan aturan yang dicakup

| AC/aturan | Isi singkat |
|---|---|
| US-DEV-01 AC1-AC5 | Buat device, port tersalin dari port template, asset tag berurutan, nama dan serial unik, asset tag tetap, data pembelian opsional |
| US-DEV-02 AC1-AC9 | Validasi posisi: half/full-depth, sisi, batas rack, 0U, posisi = U terbawah, tanpa rack, pindah mengabaikan posisi lama |
| US-DEV-03 AC1-AC5 | Status Stok/Aktif/Pensiun, Stok/Pensiun tanpa penempatan, pindah ke Stok/Pensiun beserta dampaknya, Maintenance tidak bisa dipilih, ditolak bila ada WO Dikerjakan |
| US-DEV-04 AC1 (sebagian, lihat P1), AC2 | Detail device, penanda garansi |
| US-DEV-05 AC1, AC2 | Hapus device tanpa riwayat WO; ditolak bila ada riwayat |
| US-RAK-03 AC2 (Should, keputusan PR 4) | Peringatan kapasitas daya saat memilih rack dan posisi |
| US-RAK-02 AC5 | Klik device di elevation membuka detail (tautan PR 4, kini halamannya ada) |
| BR-01 s.d. BR-05, BR-07, BR-16 (bagian status), BR-19, BR-20 | Unit test + integrasi |
| BR-09 | Saat WO preventif Terjadwal dibatalkan otomatis (lihat keputusan tanpa pertanyaan) |
| BR-14 (device) | Hapus vs arsip |
| US-AUTH-03 AC1/AC2, US-AUD-01 AC1 | Setiap action ditolak untuk Teknisi dan Viewer; audit setiap perubahan; tombol Admin tersembunyi |

Tidak dicakup (sesuai tech.md §15 dan PRD R5): **US-DEV-06** port per device (Should; AC2-AC3 bergantung pada cable PR 7) dikerjakan setelah semua Must lulus. Tampilan **Maintenance** di HAL-02 dashboard (US-DEV-02 AC8 menyebut dashboard) dikerjakan di PR 13; halaman lokasi sudah menampilkan device tanpa rack sejak PR 4.

## Keputusan sesi ini (sudah dijawab tim)

Jawaban: **P1 = A, P2 = A, P3 = A, P4 = A.** Pilihan lain tetap ditulis sebagai jejak alasan.

**P1. Isi detail device (HAL-10) di PR 6.** US-DEV-04 AC1 menyebut port beserta sambungannya, device terhubung, maintenance plan, riwayat WO, QR, dan tab Riwayat (audit). Datanya baru ada di PR 7 (cable, dampak), PR 8 (audit), PR 9-10 (maintenance), dan PR 12 (QR).
- **A. Hanya bagian yang datanya sudah ada (rekomendasi).** Tab Ringkasan (lokasi lengkap + KOM-33, identitas, model, device function, pembelian, garansi) dan tab Port & cable (tabel port; kolom "Tersambung ke" dan "Cable" berisi "—"). Tab dan tombol lain (Maintenance, Riwayat, QR, Unduh label, Buat WO korektif, tugas aktif di HP) ditambahkan oleh PR yang membawa datanya. Kelebihan: tidak ada tampilan kosong yang menyesatkan saat ditinjau; setiap PR menambah bagiannya sendiri. Kekurangan: AC1 baru lengkap setelah PR 12.
- **B. Semua tab tampil sekarang dengan keadaan kosong** ("Belum ada maintenance plan", dsb.). Kelebihan: kerangka halaman sudah final. Kekurangan: tombol Unduh label dan Buat WO korektif belum bisa berfungsi; tab Riwayat butuh MOD-09 (PR 8); teks kosong bisa disangka data hilang saat demo.

**P2. Dampak pindah ke Stok/Pensiun (US-DEV-03 AC3, AC5).** Tabel cable, maintenance plan, dan WO sudah ada sejak PR 3, tetapi halaman untuk mengisinya baru ada di PR 7-10.
- **A. Lengkap sekarang (rekomendasi).** Satu transaksi: kosongkan penempatan, hapus cable, nonaktifkan maintenance plan aktif, batalkan WO Terjadwal dengan alasan *"Device dipindah ke status Stok/Pensiun"*, tolak bila ada WO Dikerjakan (sebut nomornya), audit untuk setiap perubahan. Tes integrasi menyisipkan cable, plan, dan WO langsung ke database. Kelebihan: US-DEV-03 (Must, area rawan R3) selesai dan teruji di PR yang tepat; PR 7-10 tinggal memakainya. Kekurangan: belum bisa dicoba di preview lewat UI (hanya lewat tes) sampai PR 7-10.
- **B. Sebagian:** sekarang hanya penempatan; cable, plan, dan WO ditambahkan di PR 7, 9, 10. Kelebihan: PR 6 lebih kecil. Kekurangan: aturan satu transaksi terpecah di tiga PR, mudah ada yang terlewat.

**P3. Hapus device yang belum punya WO tetapi punya maintenance plan.** US-DEV-05 AC1 hanya menyebut port dan cable; maintenance plan menunjuk device dengan FK RESTRICT, jadi device tidak bisa dihapus tanpa memutuskan nasib plan-nya.
- **A. Maintenance plan (beserta checklist) ikut terhapus (rekomendasi)**, disebut di dialog: *"Device, 4 port, 3 cable, dan 1 maintenance plan dihapus permanen."* Alasan: plan tanpa riwayat WO memang boleh dihapus permanen (BR-14), dan device yang salah input berarti plan-nya juga salah. Butuh catatan kecil di PRD US-DEV-05 AC1.
- **B. Ditolak** dengan varian informasi *"Device ini masih punya 1 maintenance plan. Hapus maintenance plan-nya terlebih dahulu."* Kelebihan: tidak ada data ikut hilang diam-diam. Kekurangan: Admin harus membuka halaman lain dulu; pesan baru di design.md.

**P4. Seed device demo dan wireframe 02 ("Perlu dicek" di `DOKUMEN.md`).** PRD Lampiran A (prioritas 1) menetapkan 3 server R650 1U di RK-A01 dan estimasi 4.300 W, sedangkan wireframe 02 menggambar server 2U (srv-web-01 di U39-U40), core switch half-depth, 9U terpakai, dan 3.450 W. Angka keduanya tidak bisa sama sekaligus.
- **A. Seed mengikuti PRD, wireframe 02 diperbarui mengikuti seed (rekomendasi).** RK-A01 menjadi *"42U · 5,5U terpakai · 36,5U kosong · 13%"* dan *"4.300 / 5.000 W (86%) (2 device tanpa data daya)"*; posisi device tetap seperti wireframe (sw-tor-01 belakang U42, srv-web-01 U40, srv-db-01 U38, core-sw-01 U35, fw-01 U34, srv-web-02 U31). Baris "Perlu dicek" wireframe 02 untuk angka ini dihapus.
- **B. Seed mengikuti PRD, wireframe dibiarkan** sebagai gambar lama dengan catatan. Kekurangan: dosen yang membandingkan wireframe dan aplikasi melihat angka berbeda.
- **C. PRD diubah agar sama dengan wireframe** (server RK-A01 diganti R750 2U). Kekurangan: estimasi menjadi 5.200 W, melebihi kapasitas 5.000 W, sehingga demo persentase 86% hilang; PRD v0.10 baru disetujui di PR 5.

Rancangan seed lengkap ada di bagian "Seed" di bawah. Status Maintenance srv-db-01 (Lampiran A: 1 device Maintenance) baru terjadi setelah WO Dikerjakan di-seed (PR 10); di PR 6 srv-db-01 masih Aktif.

## Keputusan tanpa pertanyaan (ruang yang diberi dokumen; dicatat di tech.md v0.8)

- **Transisi status:** Stok, Aktif, Pensiun boleh saling berpindah (PRD tidak membatasi; Pensiun → Aktif berguna untuk device yang dipasang ulang). Dampak AC3 berlaku setiap kali status tujuan Stok atau Pensiun. MOD-06 varian pindah status hanya muncul bila dari Aktif (design.md HAL-09).
- **BR-09 saat pembatalan otomatis:** WO preventif Terjadwal yang dibatalkan karena device pindah status tetap memajukan `next_due` maintenance plan-nya (tenggat WO + interval), sesuai bunyi BR-09 ("Selesai atau Dibatalkan"). Plan-nya sekaligus dinonaktifkan, sehingga bila nanti diaktifkan lagi tenggatnya tidak tertinggal.
- **Kunci baris:** buat dan ubah device mengunci baris rack tujuan (`FOR UPDATE`, tech.md §5.1) dan membaca model dengan `FOR SHARE` (tech.md §7), lalu memanggil `checkPlacement` dengan device lain di rack itu. Pindah rack mengunci rack lama dan baru dengan urutan id agar tidak saling menunggu (deadlock).
- **Room rack = room device** dicek di server (tech.md §4.2). Form hanya menampilkan rack di room terpilih.
- **Pratinjau posisi di browser:** halaman form memuat semua rack beserta device penghuninya (data kecil: Asumsi 2 = 20 rack, 500 device), lalu KOM-33 memanggil `checkPlacement` yang sama dengan server setiap kali rack, sisi, posisi, atau model berubah. Server tetap memeriksa ulang.
- **Model 0U di rack:** `rack_id` terisi, sisi dan posisi kosong; masuk daftar "Terpasang 0U". Model 0U tanpa rack = berdiri di lantai room.
- **Device tanpa rack dengan model setinggi rack** (CRAC 42U): diizinkan; tidak masuk perhitungan U.
- **Ubah device:** model terkunci (Lampiran C). Asset tag tidak ada di skema ubah, sehingga tidak bisa diubah lewat action apa pun (AC4). Penempatan boleh diubah walau device Maintenance; hanya status yang terkunci (BR-16).
- **Pindah status dari HAL-10** (menu Pindah ke stok, Pensiunkan) dan dari HAL-09 memakai fungsi server yang sama. Jumlah dampak di MOD-06 dibaca dari server saat dialog dibuka, sehingga angkanya data nyata (design.md §6.3).
- **Hapus:** cable device dihapus dulu (FK RESTRICT), lalu device (port ikut terhapus, CASCADE). Audit: satu baris device (`delete`, port dicatat di `before`) dan satu baris per cable.
- **Pembuatan port:** port template model disalin urut `position`, termasuk konektor dan uplink, `is_manual = false` (BR-20). Fungsi yang sama dipakai seed (tech.md §11).
- **Daftar device (HAL-08):** parameter URL `?q=&status=&function=&room=&rack=&warranty=&page=` (pola PR 5); cari pada nama, asset tag, serial; rack berisi pilihan "Tanpa rack"; status termasuk Maintenance (subquery `EXISTS`, T14); garansi dihitung dengan `today` WIB. Kotak centang dan "Cetak label" (Should, US-QR-03) ditunda ke PR 12. Baris tanpa menu titik tiga (design.md HAL-08 tidak menyebut aksi baris).
- **Tanggal (KOM-07):** `<input type="date">` bawaan browser (di HP membuka pemilih tanggal bawaan, tanpa paket kalender), dengan tanggal terformat (*5 Okt 2026*) di detail dan daftar.
- **Tab (KOM-20)** memakai `radix-ui` Tabs yang sudah terpasang; di HP berganti blok buka-tutup (KOM-21, sudah ada).

## Dependensi baru

- `date-fns` 4.4.0 (rilis 29 Mei 2026) dan `@date-fns/tz` 1.5.0 (rilis 21 Mei 2026), sesuai tech.md §2. Dipakai `domain/dates.ts`: `todayWIB` (zona Asia/Jakarta), `warrantyState` (+30 hari, US-DEV-04 AC2), `addInterval` (BR-09; bulan memakai `addMonths`, 31 Jan + 1 bulan = 28/29 Feb). Alasan memakai paket daripada menulis sendiri: aturan akhir bulan dan zona waktu mudah salah (area rawan R2), dan fungsi yang sama dipakai cron di PR 11.

## Rancangan

**Domain murni (`src/domain/`)**
- `rack-placement.ts`: `checkPlacement(rackHeight, candidate, others)` → `{ ok: true } | { ok: false; reason: 'below_1' | 'over_height' | 'collision'; withDeviceIds }` (tech.md §5.1). `others` tanpa device itu sendiri (AC9).
- `dates.ts`: `todayWIB(now)`, `addDays`, `addInterval(date, value, unit)`, `warrantyState(end, today)` → `expired | soon | ok | null`.
- `device-rules.ts`: `placementFields(status, input, modelHeight)` (BR-05: Stok/Pensiun → semua kosong; 0U atau tanpa rack → sisi/posisi kosong), `statusChangeBlock(inProgressWoNumbers)` (AC5), `leavesService(from, to)` (AC3 berlaku?), `deviceDeleteBlocked(woCount)` (US-DEV-05 AC2), `powerAfterPlacement(rackDevices, model, capacity)` (US-RAK-03 AC2), `shortLocation(...)` (design.md §6.5: *RK-A01 · U39-U40*, *RK-A01 · 0U*, *Ruang Server Gedung A · tanpa rack*, *—*).
- `device-messages.ts`: kalimat tabrakan, melebihi tinggi, nama/serial ganda, WO Dikerjakan, dampak pindah status, dampak hapus, hapus ditolak.
- `schemas/devices.ts`: Zod tambah/ubah device (field Lampiran C, kolom bersyarat), pindah status, hapus.

**Server**
- `server/devices.ts` (bukan action): `insertDeviceWithPorts(tx, data, user)` (asset tag lewat `server/counters.ts`, salin port template), `leaveService(tx, device, toStatus, user)` (dampak AC3 + audit), dipakai action dan seed.
- `server/actions/devices.ts`: `createDevice`, `updateDevice`, `changeDeviceStatus`, `deleteDevice` lewat `adminMutation`; revalidasi `/devices`, `/devices/[id]`, `/locations`, `/racks/[id]`, `/models/[id]`, `/models`, `/device-functions`. Error 23505 (nama, serial, asset tag) dipetakan ke pesan yang sama.
- `server/queries/devices.ts` (menerima `db`): `listDevices(db, params, today)`, `getDeviceDetail(db, id)` (lokasi lengkap, port, rack mini), `getDeviceForEdit`, `getDeviceFormOptions(db)` (model dengan tinggi/full-depth/daya, device function, room, rack + penghuni + estimasi daya), `getStatusChangeImpact(db, id)`, `getDeleteImpact(db, id)`, `getDeviceFilterOptions`.

**UI (`components/ui`)**: `tabs.tsx` (KOM-20), `date-input.tsx` (KOM-07).

**UI (`components/sirama`)**
- `device-form.tsx` (HAL-09, TPL-03): Identitas, Penempatan (tampil bila Aktif/Maintenance), Pembelian & garansi; `useUnsavedGuard`; isian awal dari `?rack=&face=&u=` (room diambil dari rack).
- `rack-mini.tsx` (KOM-33): mode tampil (HAL-10, device disorot `air`) dan mode pratinjau (slot sasaran `air` atau merah + kalimat alasan; estimasi daya sebelum → sesudah dan peringatan amber).
- `device-header-actions.tsx`: Ubah, menu titik tiga (Pindah ke stok, Pensiunkan, Hapus) dengan MOD-06 konfirmasi/informasi; aksi pindah status nonaktif bila Maintenance.
- `location-card.tsx` (KOM-43, HAL-10 HP), `warranty-badge.tsx`, `device-port-table.tsx`.

**Halaman (`src/app/(app)/devices/`)**: `page.tsx` (HAL-08), `new/page.tsx`, `[id]/page.tsx` (HAL-10), `[id]/edit/page.tsx`. Form `requireRole("admin")` (peran lain HAL-29); daftar dan detail semua peran, tombol hanya Admin. Breadcrumb *Inventaris > Device > srv-db-01*.

**Seed (`db/seed/devices.ts`)**, dipanggil `resetDemoData` setelah katalog lewat `insertDeviceWithPorts` yang sama. Tanggal relatif terhadap `todayWIB()`.

| Tempat | Device (model, posisi) |
|---|---|
| RK-A01 (kapasitas 5.000 W) | sw-tor-01 (C9300, belakang U42), srv-web-01 (R650, U40), srv-db-01 (R650, U38), core-sw-01 (Nexus, U35), fw-01 (FortiGate, U34), srv-web-02 (R650, U31), pdu-a01-a dan pdu-a01-b (AP8941, 0U). **4.300 W, 2 tanpa data daya, 5,5U, 13%** |
| RK-A02 | sw-tor-02 (belakang U42), srv-app-01 (R750, U39-U40), srv-app-02 (R650, U37), srv-db-02 (R750, U34-U35), pdu-a02-a/b. 3.350 W, 5,5U |
| RK-A03 | sw-tor-03 (belakang U42), srv-web-03 (R650, U40), srv-mail-01 (R650, U38), srv-file-01 (R750, U35-U36), pdu-a03-a/b. 3.050 W, 4,5U |
| RK-A04 | sw-tor-04 (belakang U42), pp-a04-01 (CP48BLY, depan U42, half-depth: contoh AC3), stor-01 (ME5024, U38-U39), srv-backup-01 (R750, U35-U36), srv-lms-01 (R650, U33), srv-lms-02 (R650, U31), pdu-a04-a/b. 3.630 W, 3 tanpa data daya, 7U |
| Tanpa rack, Ruang Server Gedung A | ups-01 (SRT10K), crac-01, crac-02 (Liebert CRV) |
| Tanpa penempatan | srv-app-03 (R640, Stok), sw-spare-01 (C9300, Stok), srv-old-01 (R640, Pensiun) |

Jumlah: 28 di rack, 3 tanpa rack, 3 tanpa penempatan = 34 (Lampiran A). Device function sesuai jenisnya; semua device di rack sisi depan kecuali switch ToR. Garansi: srv-db-01 habis (`today - 7`); segera habis: sw-tor-03 (`+19`), srv-app-02 (`+25`), srv-mail-01 (`+28`) (wireframe 01); PDU tanpa data pembelian (AC5); lainnya habis 1-3 tahun lagi dengan vendor *PT Mitra Solusi* atau *PT Data Prima*. Asset tag DCM-0001 s.d. DCM-0034 sesuai urutan seed. Data uji E2E yang PR 4 sisipkan langsung tetap memakai `fixtures/rack-devices.ts`.

## Teks UI baru (design.md v0.10; ditinjau ulang di preview)

| Tempat | Teks |
|---|---|
| HAL-09 validasi | *"Isi nama device."*, *"Pilih model."*, *"Pilih device function."*, *"Pilih room."*, *"Pilih sisi."*, *"Pilih posisi U."*; ganda *"Nama device sudah dipakai. Pakai nama lain."*, *"Serial number sudah dipakai srv-web-01."* |
| HAL-09 posisi | tabrakan *"Posisi U10-U11 bertabrakan dengan sw-tor-01. Pilih posisi lain."* (design.md §6.2); lebih dari satu *"... bertabrakan dengan srv-a dan srv-b. ..."*; melebihi *"Device 2U di U42 melebihi tinggi rack 42U. Pilih posisi U41 atau lebih rendah."* |
| HAL-09 server | rack di room lain *"Rack tidak berada di room terpilih."*; Stok/Pensiun dengan penempatan (AC2, permintaan tanpa form) *"Device berstatus Stok atau Pensiun tidak punya penempatan."* |
| HAL-09 / MOD-06 AC5 | *"Status tidak dapat diubah karena WO-0012 sedang dikerjakan. Selesaikan atau batalkan WO tersebut terlebih dahulu."* |
| KOM-33 pratinjau | *"Estimasi daya rack: 2.100 W → 2.900 W"* (wireframe 02), tanpa kapasitas *"(tanpa kapasitas daya)"* |
| MOD-06 pindah status | *"Pensiunkan srv-web-01?"* / *"Pindahkan srv-web-01 ke stok?"*: *"Penempatan RK-A01 · U40 dikosongkan, 3 cable dilepas, 1 maintenance plan dinonaktifkan, dan 1 WO Terjadwal dibatalkan (WO-0013)."* Bagian bernilai 0 tidak disebut. Toast *"Device dipensiunkan"*, *"Device dipindahkan ke stok"* |
| MOD-06 hapus | *"Hapus srv-web-01?"* / *"Device, 4 port, dan 3 cable dihapus permanen."* (+ maintenance plan bila P3 = A); toast *"Device dihapus"*; ditolak *"srv-web-01 tidak dapat dihapus"* / *"Device ini punya riwayat work order. Ubah statusnya menjadi Pensiun."* |
| HAL-08 | *"Menampilkan 1-25 dari 34 device"*; kosong *"Belum ada device tercatat."* [Tambah device]; cari kosong *"Tidak ada device yang cocok."* |
| HAL-10 | lokasi Stok/Pensiun *"Tidak ditempatkan (status Stok)"*; port kosong *"Device ini tidak punya port."*; toast *"Device tersimpan"* |

## Tes yang ditulis

- **Unit (area rawan R1, paling lengkap):** `rack-placement.test.ts` diperluas: setiap AC US-DEV-02 (AC1-AC5, AC7, AC9), U1, U tertinggi, `P < 1`, irisan sebagian atas dan bawah, 4U menutupi dua 1U, half-depth depan vs belakang, full-depth vs half di sisi mana pun, pindah ke posisi yang beririsan dengan posisi lamanya sendiri, banyak device bertabrakan sekaligus. `dates.test.ts` (WIB di sekitar tengah malam, 31 Jan + 1 bulan, garansi hari ini/30/31 hari). `device-rules.test.ts` (BR-05 penempatan per status dan 0U, AC5, dampak, hapus, daya sesudah pemasangan, lokasi singkat). `device-messages.test.ts`, `device-schemas.test.ts`.
- **Integrasi (`device-actions.test.ts`, `device-queries.test.ts`, `seed.test.ts`):** buat device + port tersalin + asset tag berurutan dan tanpa lompatan saat gagal; nama/serial ganda; asset tag tidak berubah lewat ubah; tabrakan dan batas rack ditolak di server; rack di room lain ditolak; 0U dan tanpa rack; pindah posisi (AC9); Stok dengan penempatan ditolak (AC2); **pindah ke Stok/Pensiun** (penempatan kosong, cable terhapus, plan nonaktif dan `next_due` maju, WO Terjadwal dibatalkan dengan alasan, WO Selesai tidak berubah, audit per perubahan); **ditolak bila WO Dikerjakan** dengan nomornya; status Maintenance dari WO Dikerjakan; hapus tanpa WO (port, cable, plan sesuai P3) dan ditolak dengan riwayat WO; Teknisi dan Viewer ditolak untuk keempat action; satu baris audit per action; query daftar (cari, setiap filter, Maintenance, garansi, halaman) dan detail; seed 34 device, 4.300 W dan 5,5U di RK-A01.
- **E2E `tests/e2e/devices.spec.ts`** (desktop + HP, nama data memuat proyek dan worker, `jeda()` saat evidence):
  1. Tambah device dari slot kosong elevation: isian awal terisi, pratinjau merah saat bertabrakan dengan pesan device-nya, ganti posisi menjadi `air`, simpan, port tersalin di detail, kembali ke elevation (US-DEV-01 AC1-AC2, US-DEV-02 AC1-AC2, AC7).
  2. Device 0U dan device tanpa rack (AC6, AC8); peringatan kapasitas daya amber tetap bisa disimpan (US-RAK-03 AC2).
  3. Ubah device: pindah posisi yang beririsan dengan posisi lamanya berhasil (AC9); model terkunci; asset tag teks tetap (AC4).
  4. Pensiunkan dari detail: MOD-06 menyebut dampak, lokasi menjadi "—" (US-DEV-03 AC3).
  5. Hapus device: konfirmasi dengan jumlah port; device dengan riwayat WO (disisipkan) menampilkan varian informasi (US-DEV-05).
  6. Daftar: cari dan filter (status, rack "Tanpa rack", garansi) lewat URL; penanda garansi (US-DEV-04 AC2).
  7. Viewer: daftar dan detail terbaca tanpa tombol Admin; `/devices/new` HAL-29.
  8. Form device yang diubah lalu Batal memunculkan "Buang perubahan?".
- **E2E lama diperbarui:** `rack-detail.spec.ts` kini memakai RK-A01 hasil seed (5,5U, 4.300 / 5.000 W 86%) dan rack uji untuk skenario lain; `fixtures/rack-devices.ts` tetap untuk device uji yang disisipkan langsung.

## Tinjauan preview (4 Des 2026, sebelum merge)

Tim meninjau preview dan menilai pratinjau posisi kurang: rack mini hanya satu sisi, slot 6 px tanpa nomor U selain U42 dan U1, dan arti sisi untuk model full-depth tidak jelas. Device di sisi lain (misalnya switch half-depth di belakang) tidak terlihat walau menjadi penyebab tabrakan. Empat pertanyaan dibahas dengan pilihan ganda; jawaban **P5 = A, P6 = A, P7 = A, P8 = A**.

- **P5. Sisi untuk model full-depth:** tetap dipilih (PRD Lampiran C, KOM-32: sisi = arah panel depan), berlabel *"Sisi panel depan"* dengan keterangan *"Device full-depth memakai kedua sisi rack; pilih arah panel depannya."* Half-depth: *"Sisi"*, *"Device half-depth hanya memakai sisi ini."* Pilihan lain (disembunyikan, otomatis Depan) ditolak karena mengubah PRD dan menghilangkan data device yang dipasang terbalik.
- **P6. Pratinjau di form:** elevation KOM-32 ukuran penuh dua sisi di kolom kanan form, sticky; klik slot kosong mengisi sisi dan posisi; full-depth disorot di kedua sisi; tabrakan hanya bergaris merah agar device penyebabnya terbaca. HP: di bawah kolom posisi, dibuka tombol "Lihat isi rack".
- **P7. Detail device:** elevation dua sisi ukuran ringkas (slot 12 px, nomor U setiap 5 U), device yang dibahas bergaris tepi `air`.
- **P8.** Dikerjakan di PR 6 sebelum merge.

Berkas: `rack-elevation.tsx` (mode `onSelectSlot`, `preview`, `highlightId`, `size="compact"`), `device-form.tsx` (tata letak dua kolom), `devices/[id]/page.tsx`, `device-messages.ts` (`faceFieldText`), query isi rack membawa asset tag, status, dan model; `rack-mini.tsx` dihapus. design.md v0.11 (KOM-33, HAL-09, HAL-10). Tes: unit `faceFieldText`, ekspektasi query, langkah E2E klik slot dan sorotan dua sisi di skenario tambah device.

## Dokumen yang diperbarui

- `specs/PRD.md` v0.11 (bila P3 = A: catatan maintenance plan di US-DEV-05 AC1).
- `specs/design.md` v0.10: teks di atas, KOM-33 pratinjau daya, HAL-10 bagian per PR (bila P1 = A).
- `specs/tech.md` v0.8: §3 berkas baru, §2 paket tanggal, keputusan di atas (kunci, transisi, BR-09 saat pembatalan otomatis, pratinjau di browser), §11 seed device.
- `docs/wireframes/02-inventaris.md` (bila P4 = A), `docs/penjelasan/pr-06-device.md`, `DOKUMEN.md`, `specs/README.md`, `docs/testing/` (`pnpm test:evidence`).
- Setelah merge: `docs/devlog.md` (sesi 18, "Status saat ini"), baris Build `README.md`. Seed produksi menunggu persetujuan tim.

## Risiko

- E2E PR 4 yang menganggap RK-A01 kosong akan gagal setelah seed device; diperbarui di PR ini.
- Paket baru tanggal: versi dirilis lebih dari 24 jam (cek `minimumReleaseAge`).
- CI 422 di "Buat branch Neon sementara" = kuota branch penuh; hapus branch `preview/...` lama (environment-variable.md §7).
