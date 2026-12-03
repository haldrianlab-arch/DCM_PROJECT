# Penjelasan PR 6: Device

Dokumen ini untuk tim (Haldrian, Calvin, Christian) agar bisa memahami dan menjelaskan PR 6 ke dosen. Detail teknis lengkap ada di [`plans/06-device.md`](../../plans/06-device.md), keputusan di [`docs/devlog.md`](../devlog.md) sesi 18, dan bukti testing di [`docs/testing/`](../testing/README.md) (baris bertanda **PR 6**).

---

## 1. Tujuan dalam satu kalimat

Setelah PR 6, **Admin bisa mendaftarkan device dari model katalog, menempatkannya di rack dengan posisi yang diperiksa sebelum disimpan, mengubah statusnya beserta dampaknya, dan menghapus device yang salah input**; semua user bisa membuka daftar dan detail device.

Posisinya di rencana kerja (tech.md §15): lokasi dan rack (PR 4) serta katalog (PR 5) sudah ada, tetapi device baru bisa masuk lewat SQL. **PR 6 mengisi rack dengan device sungguhan.** Tautan yang sudah dipasang PR 4-5 ("+ Pasang di sini" di elevation, nama device di elevation, detail model) kini menuju halaman yang sebenarnya.

Dua area rawan PRD §11 ada di PR ini: **R1 validasi posisi rack** dan **R3 status device**. Keduanya mendapat tes paling lengkap.

---

## 2. Apa yang dibangun

| Bagian | Isi | Kode |
|---|---|---|
| **Daftar device** (HAL-08) | Nama, asset tag, device function, model, lokasi singkat, status, akhir garansi dengan penanda; cari nama/asset tag/serial; filter status (termasuk Maintenance), device function, room, rack (termasuk "Tanpa rack"), garansi; 25 baris per halaman | US-DEV-04 AC2 |
| **Form device** (HAL-09) | Halaman penuh: Identitas, Penempatan (hanya bila Aktif), Pembelian & garansi; tambah dan ubah; isian awal dari slot elevation | US-DEV-01, US-DEV-02 |
| **Pratinjau posisi** (KOM-33 mode pratinjau) | Elevation rack dua sisi ukuran penuh di kolom kanan form, tetap terlihat saat digulir (HP: tombol "Lihat isi rack"). Klik slot kosong mengisi sisi dan posisi; slot sasaran biru bila bebas, bergaris merah bila bertabrakan, beserta kalimat alasan; estimasi daya sebelum → sesudah dan peringatan kapasitas | US-DEV-02, US-RAK-03 AC2 |
| **Detail device** (HAL-10) | Desktop: tab Ringkasan (lokasi + elevation dua sisi ukuran ringkas, identitas, pembelian & garansi) dan Port & cable. HP: kartu lokasi besar (KOM-43) lalu blok buka-tutup | US-DEV-04 AC1 (sebagian) |
| **Pindah status** (MOD-06) | Menu Pindah ke stok dan Pensiunkan, atau lewat form; dialog menyebut dampak nyata; ditolak bila ada WO Dikerjakan | US-DEV-03 |
| **Hapus device** (MOD-06) | Konfirmasi dengan jumlah port, cable, dan maintenance plan yang ikut terhapus; varian informasi bila sudah punya riwayat WO | US-DEV-05 |
| **Komponen dasar baru** | Tab (KOM-20), isian tanggal (KOM-07), penanda garansi, kartu lokasi; elevation rack (KOM-32) kini punya mode pratinjau dan ringkas | Dipakai PR berikutnya |
| **Data demo device** | 34 device dengan 657 port (PRD Lampiran A); RK-A01 = 4.300 / 5.000 W | NFR-08 |

Paket baru: `date-fns` dan `@date-fns/tz` (sudah disebut tech.md §2), untuk tanggal WIB dan penambahan bulan. Alasannya: aturan akhir bulan dan zona waktu mudah salah bila ditulis sendiri, dan fungsi yang sama nanti dipakai cron di PR 11.

---

## 3. Cara kerjanya

### Istilah yang dipakai

| Istilah | Artinya |
|---|---|
| **Device** | Satu perangkat fisik yang tercatat, misalnya srv-web-01. Selalu dibuat dari sebuah model. |
| **Asset tag** | Nomor inventaris DCM-0001, DCM-0002, dst. Diberikan otomatis, berurutan, dan tidak pernah berubah (BR-07). |
| **Posisi U** | Nomor slot terbawah yang ditempati device. Server 2U di U39 menempati U39-U40. |
| **Sisi** | Depan atau belakang rack. Device **full-depth** memakai kedua sisi; **half-depth** hanya satu sisi (BR-02). |
| **0U** | Perangkat yang dipasang di samping rack (misalnya PDU vertikal), tidak memakai slot U. |
| **Status** | Stok, Aktif, Pensiun disimpan. **Maintenance** tidak disimpan: dihitung dari ada tidaknya WO yang sedang Dikerjakan (BR-16). |

### Dari model menjadi device (US-DEV-01)

```mermaid
flowchart LR
    M[Model Dell R650<br/>1U, full-depth, 800 W<br/>port template: eth0, eth1, PSU1, PSU2] -->|dipilih di form| D[Device srv-web-04<br/>asset tag DCM-0035]
    M -. port template disalin .-> P[Port device<br/>eth0, eth1, PSU1, PSU2]
    C[Counter asset tag] -->|nomor berikutnya| D
```

Saat Admin menyimpan, server dalam **satu transaksi**: mengambil nomor asset tag berikutnya dari counter, menyimpan device, lalu menyalin port template model menjadi port device. Bila transaksi gagal (misalnya nama ganda), nomor asset tag ikut dibatalkan, sehingga **tidak ada nomor yang terlewat**. Model tidak bisa diganti setelah device dibuat (Lampiran C), karena port-nya sudah disalin dari model itu.

### Validasi posisi di rack (US-DEV-02, area rawan R1)

Aturannya sama di browser (pratinjau) dan di server (penentu akhir), memakai satu fungsi murni `checkPlacement` di `src/domain/rack-placement.ts`:

1. Posisi tidak boleh di bawah U1, dan device tidak boleh melewati U tertinggi rack (*"Device 2U di U42 melebihi tinggi rack 42U. Pilih posisi U41 atau lebih rendah."*).
2. Device tidak boleh berbagi U dengan device lain **di sisi yang sama**. Device full-depth dianggap ada di kedua sisi, jadi tidak boleh berbagi U dengan device apa pun.
3. Saat device dipindah, posisi lamanya sendiri diabaikan (AC9): srv-web-01 di U10 boleh dipindah ke U11 walau U11 beririsan dengan posisi lamanya.

| Contoh | Hasil |
|---|---|
| Switch half-depth di belakang U42, patch panel half-depth di depan U42 | Boleh (sisi berbeda) |
| Server full-depth di depan U42, padahal switch half-depth sudah di belakang U42 | Ditolak: *"Posisi U42 bertabrakan dengan sw-tor-01. Pilih posisi lain."* |
| Server 2U di U10, padahal U11 sudah terisi | Ditolak: *"Posisi U10-U11 bertabrakan dengan ..."* |

**Kenapa dicek dua kali?** Pratinjau di browser memberi tahu Admin sebelum menekan Simpan. Tetapi dua Admin bisa mengisi slot yang sama bersamaan, jadi server mengunci baris rack (`FOR UPDATE`) lalu memeriksa ulang. Admin kedua yang menyimpan mendapat pesan tabrakan, bukan dua device di slot yang sama. Server juga membaca model dengan `FOR SHARE`, agar tinggi model tidak bisa diubah (PR 5) di tengah pembuatan device.

### Pratinjau posisi di form: elevation dua sisi (keputusan P5-P7)

Begitu rack dipilih, kolom kanan form menampilkan **elevation rack yang sama dengan halaman rack**: kolom Depan dan Belakang, nomor U, nama device di setiap blok. Admin melihat isi rack sebelum memilih posisi, dan cukup **mengklik slot kosong** untuk mengisi sisi dan posisi U. Panelnya tetap terlihat saat form digulir.

Slot yang akan ditempati disorot persis seperti hasil akhirnya nanti:

| Keadaan | Tampilan |
|---|---|
| Device half-depth, slot bebas | Kotak biru di sisi yang dipilih saja |
| Device full-depth, slot bebas | Kotak biru di **kedua** sisi: sisi panel depan berisi nama device, sisi lain berarsir |
| Bertabrakan atau melebihi rack | Hanya garis merah, tanpa isi, agar device penyebabnya tetap terbaca di dalamnya; kalimat alasan di atas elevation |

**Apa gunanya memilih sisi untuk device full-depth?** Device full-depth memang memakai kedua sisi rack, jadi untuk tabrakan sisi tidak berpengaruh (BR-03). Sisi yang dipilih menyatakan **arah panel depan** device. Server biasanya menghadap depan, sedangkan switch sering dipasang terbalik menghadap belakang agar port-nya dekat dengan cable. Elevation menggambar sisi panel depan sebagai blok biasa dan sisi lain berarsir. Karena itu, untuk model full-depth, kolom ini berlabel *"Sisi panel depan"* dengan keterangan *"Device full-depth memakai kedua sisi rack; pilih arah panel depannya."*

Di detail device, elevation yang sama tampil **ringkas**: kedua sisi, slot 12 px, nomor U setiap 5 U, dan device yang dibahas bergaris tepi biru.

### Estimasi daya (US-RAK-03 AC2)

Di atas elevation tampil *"Estimasi daya rack: 4.300 W → 5.100 W"*. Bila melebihi kapasitas rack, muncul peringatan **amber** (bukan merah) dan tombol Simpan tetap aktif: kapasitas daya hanya peringatan, karena estimasi memakai daya maksimum model, bukan pemakaian nyata.

### Status dan dampaknya (US-DEV-03, area rawan R3)

```mermaid
stateDiagram-v2
    Stok --> Aktif
    Aktif --> Stok
    Aktif --> Pensiun
    Pensiun --> Aktif
    Stok --> Pensiun
    Pensiun --> Stok
    Aktif --> Maintenance: WO mulai Dikerjakan
    Maintenance --> Aktif: WO Selesai/Dibatalkan
```

Saat device pindah ke **Stok** atau **Pensiun**, server dalam satu transaksi:

1. Mengosongkan penempatan (room, rack, sisi, posisi), karena device itu tidak lagi terpasang (BR-05).
2. Menghapus cable yang tersambung ke port-nya.
3. Menonaktifkan maintenance plan aktifnya.
4. Membatalkan WO Terjadwal dengan alasan *"Device dipindah ke status Stok/Pensiun"*; tenggat plan tetap dimajukan sesuai BR-09.
5. Mencatat audit untuk setiap perubahan.

Dialog konfirmasi menyebut dampak nyatanya, misalnya *"Penempatan RK-A01 · U11-U12 dikosongkan, 3 cable dilepas, 1 maintenance plan dinonaktifkan."* Bagian yang bernilai 0 tidak disebut.

**Ditolak** bila device punya WO yang sedang Dikerjakan: *"Status tidak dapat diubah karena WO-0012 sedang dikerjakan. Selesaikan atau batalkan WO tersebut terlebih dahulu."* Status Maintenance juga tidak bisa dipilih di form; menu Pindah ke stok dan Pensiunkan nonaktif selama Maintenance.

Halaman cable, maintenance plan, dan WO baru ada di PR 7-10, jadi dampak ini belum bisa dicoba di preview lewat tampilan. Semuanya sudah dibuktikan tes integrasi yang menyisipkan cable, plan, dan WO langsung ke database.

### Hapus atau pensiunkan? (US-DEV-05, BR-14)

| Keadaan device | Yang terjadi |
|---|---|
| Belum punya riwayat WO | Boleh dihapus permanen beserta port, cable, dan maintenance plan-nya: *"Device, 4 port, dan 1 maintenance plan dihapus permanen."* |
| Sudah punya riwayat WO | Ditolak: *"Device ini punya riwayat work order. Ubah statusnya menjadi Pensiun."* Riwayat perawatan tidak boleh hilang. |

### Data demo yang cocok dengan wireframe

Seed membuat 34 device sekaligus (sekitar 9 detik). RK-A01 berisi 6 device di slot U dan 2 PDU 0U, sehingga elevation menampilkan *"42U · 5,5U terpakai · 36,5U kosong · 13%"* dan *"Estimasi daya 4.300 / 5.000 W (86%) (2 device tanpa data daya)"*, angka yang sama dengan PRD Lampiran A dan wireframe 02. U terpakai dihitung per sisi (BR-04): switch half-depth di belakang dihitung setengah. Garansi dibuat relatif terhadap hari ini, sehingga selalu ada satu device dengan garansi habis dan tiga yang segera habis saat demo.

---

## 4. Keputusan yang diambil dan alasannya

Empat pertanyaan (P1-P4) dibahas dengan pilihan ganda di plan mode, dan tiga lagi (P5-P7) saat tim meninjau preview; semuanya memilih rekomendasi, lalu dicatat di PRD v0.11, design.md v0.11, tech.md v0.8, dan devlog.

| Keputusan | Alasan |
|---|---|
| Detail device hanya menampilkan bagian yang datanya sudah ada (P1) | Tab Maintenance, Riwayat, QR, dan tombol Buat WO ditambahkan oleh PR yang membawa datanya. Tidak ada tampilan kosong yang bisa disangka data hilang saat demo. |
| Dampak pindah ke Stok/Pensiun dikerjakan lengkap sekarang (P2) | Aturan satu transaksi tidak terpecah di tiga PR; US-DEV-03 (Must, area rawan) selesai dan teruji di PR yang tepat. |
| Hapus device juga menghapus maintenance plan-nya (P3) | Plan tanpa riwayat WO boleh dihapus permanen (BR-14), dan device yang salah input berarti plan-nya juga salah. Jumlahnya disebut di dialog. PRD US-DEV-05 AC1 diperbarui. |
| Seed mengikuti PRD, wireframe 02 disamakan dengan seed (P4) | PRD prioritas pertama. Dosen yang membandingkan wireframe dan aplikasi kini melihat angka yang sama. |
| Pratinjau posisi dihitung di browser dengan fungsi yang sama dengan server | Admin langsung melihat tabrakan tanpa menunggu server; data rack kecil (20 rack, 500 device). Server tetap memeriksa ulang. |
| Sisi tetap dipilih untuk full-depth, berlabel "Sisi panel depan" (P5, tinjauan preview) | Sesuai PRD Lampiran C dan KOM-32: sisi menyatakan arah panel depan. Menyembunyikannya akan menghilangkan data switch yang dipasang terbalik. |
| Pratinjau memakai elevation besar dua sisi yang bisa diklik (P6, tinjauan preview) | Tim menilai rack mini satu sisi terlalu kecil dan tidak menampilkan device di sisi lain. Kini Admin melihat isi rack saat memilih posisi, memakai ruang kosong di kanan form. |
| Detail device memakai elevation dua sisi ukuran ringkas (P7, tinjauan preview) | Letak device dan kedua sisi terlihat tanpa membuat tab Ringkasan didominasi rack 42U. |
| Status Stok, Aktif, Pensiun boleh saling berpindah | PRD tidak membatasi; Pensiun → Aktif berguna untuk device yang dipasang ulang. |
| Model 0U boleh di rack tanpa sisi dan posisi | PDU vertikal tercatat di rack-nya dan tampil di "Terpasang 0U". |
| Seed device sekaligus, bukan satu per satu | Seed satu per satu butuh lebih dari 30 detik karena latensi ke database; sekaligus sekitar 9 detik. |

---

## 5. Masalah yang ditemukan dan cara mengatasinya

| Masalah | Cara ditemukan | Penyelesaian |
|---|---|---|
| Seed menghasilkan 33 device, bukan 34 | Tes integrasi seed | Satu server di RK-A04 terlewat dari rancangan; srv-lms-02 ditambahkan dan rencana diperbarui (3.630 W, 7U). |
| Tes seed melewati batas waktu 30 detik | Tes integrasi | Seed device satu per satu terlalu lambat; diubah menjadi satu insert sekaligus, dengan `nextAssetTags` untuk memesan 34 nomor sekaligus. |
| 27 tes integrasi gagal dengan "Sesi berakhir. Masuk lagi." | Tes integrasi | Satu tes asset tag mereset database di tengah berkas, sehingga sesi login tes lain ikut terhapus. Tes kini memeriksa nomor berurutan relatif terhadap nomor terakhir. |
| Asset tag seed bentrok setelah tes counter | Tes integrasi | Tes counter mengosongkan tabel counter dan tidak mengembalikannya. Isi counter kini disimpan sebelum tes dan dikembalikan sesudahnya. |
| Rack uji E2E merusak tes lokasi yang menghitung 4 rack di Gedung A | Saat merancang E2E | Setiap tes device memakai site, room, dan rack uji sendiri. |
| Penanda garansi di daftar terpotong | Tangkapan layar sebelum commit | Tanggal dan penanda kini bertumpuk, sehingga lebar kolom mengikuti penanda. |
| Di HP nama device di kolom pertama terpotong di setiap tanda hubung ("srv-/app-/02") | Tangkapan layar sebelum commit | Kolom pertama tabel di HP diberi lebar minimum; berlaku juga untuk tabel katalog. |
| Tes E2E simpan device sesekali gagal menunggu toast "Device tersimpan" | `pnpm test:evidence` (lulus saat diulang) | Simpan device (kunci rack, asset tag, salin port) bisa lebih dari 5 detik saat banyak worker berjalan bersamaan. Tes kini menunggu toast sampai 20 detik setelah Simpan. |

---

## 6. Pengujian

| Jenis | Alat | Jumlah baru di PR 6 | Yang dibuktikan |
|---|---|---|---|
| Unit | Vitest | 73 tes (total 524) | Posisi rack (setiap AC US-DEV-02, batas U1 dan U tertinggi, irisan atas dan bawah, half/full-depth, pindah ke posisi yang beririsan dengan posisi lama), tanggal WIB dan akhir bulan, garansi 30/31 hari, penempatan per status (BR-05), penolakan karena WO Dikerjakan, kalimat pesan, skema form, lokasi singkat |
| Integrasi | Vitest + database Neon | 48 tes (total 162) | Keempat action device: Admin berhasil dengan audit; Teknisi dan Viewer ditolak; port tersalin; asset tag berurutan tanpa lompatan; nama dan serial ganda; tabrakan dan batas rack di server; rack di room lain; dampak lengkap pindah ke Stok/Pensiun (cable, plan, WO, BR-09); ditolak bila WO Dikerjakan; hapus beserta plan dan ditolak dengan riwayat WO; query daftar, filter, dan detail; seed 34 device dan angka RK-A01 |
| E2E | Playwright (desktop + HP 375 px) | 8 skenario (16 run: desktop dan HP) | Tambah dari slot elevation dengan pratinjau tabrakan, kapasitas daya dan device 0U/tanpa rack, ubah dan pindah ke Stok, pensiunkan, hapus dan hapus ditolak, daftar dengan cari dan filter untuk Viewer, "Buang perubahan?", elevation RK-A01 data demo |

Video E2E skenario baru (`us-dev-...`, `hal-08-...`, desktop dan HP) dengan jeda di langkah penting ada di [`docs/testing/e2e/`](../testing/e2e/). Skenario lama ikut direkam ulang; elevation RK-A01 kini memakai data demo hasil seed. Bukti lengkap: [`docs/testing/README.md`](../testing/README.md).

---

## 7. Di mana kodenya

| Bagian | Berkas |
|---|---|
| Aturan murni | `src/domain/rack-placement.ts`, `device-rules.ts`, `device-messages.ts`, `dates.ts` |
| Skema form | `src/domain/schemas/devices.ts` |
| Server action | `src/server/actions/devices.ts`; fungsi bersama action dan seed di `src/server/devices.ts` |
| Nomor asset tag | `src/server/counters.ts` (`nextAssetTag`, `nextAssetTags`) |
| Query halaman | `src/server/queries/devices.ts` |
| Halaman | `src/app/(app)/devices/` (daftar, `new`, `[id]`, `[id]/edit`) |
| Komponen device | `src/components/sirama/device-form.tsx`, `device-actions.tsx`, `device-port-table.tsx`, `rack-elevation.tsx` (mode pratinjau dan ringkas), `location-card.tsx`, `warranty-badge.tsx` |
| Komponen dasar | `src/components/ui/tabs.tsx`, `date-input.tsx` |
| Seed | `db/seed/devices.ts` |
| Tes | `tests/unit/` (rack-placement, device-rules, device-messages, device-schemas, dates), `tests/integration/device-actions.test.ts`, `device-queries.test.ts`, `seed.test.ts`, `tests/e2e/devices.spec.ts`, `tests/e2e/fixtures/devices.ts`, `tests/e2e/rack-detail.spec.ts` |

---

## 8. Kronologi pengerjaan

1. **Rencana** (plan mode): empat pertanyaan diputuskan tim lewat pilihan ganda (lihat §4); rencana di `plans/06-device.md`.
2. **Domain**: posisi rack, tanggal WIB, aturan status, pesan, skema; unit test.
3. **Server**: action dan query device, dampak pindah status; tes integrasi.
4. **Seed** 34 device sekaligus; angka RK-A01 dicocokkan dengan PRD.
5. **Komponen** tab, isian tanggal, kartu lokasi, lalu halaman HAL-08 s.d. HAL-10.
6. **E2E** device dan pembaruan tes elevation ke data demo; tangkapan layar desktop dan HP sebelum commit.
7. **Dokumen**: PRD v0.11, design.md v0.10, tech.md v0.8, wireframe 02, penjelasan ini, bukti testing.
8. **Tinjauan preview** oleh tim: rack mini dinilai terlalu kecil dan satu sisi, dan arti sisi untuk full-depth belum jelas. Diputuskan P5-P7 (lihat §4); elevation dua sisi di form dan detail, design.md v0.11, tes dan bukti testing dijalankan ulang.

---

## 9. Cara mencoba sendiri

1. Buka preview, login sebagai Andi (Admin). Database preview disalin dari produksi, yang belum punya device sampai produksi di-seed ulang setelah merge; di lokal (`pnpm db:seed`) ada 34 device.
2. **Inventaris → Lokasi** → buka sebuah rack → klik "+ Pasang di sini" di slot kosong. Form terbuka dengan room, rack, sisi, dan posisi terisi.
3. Pilih model **Dell PowerEdge R750** (2U, full-depth) dan device function **Server**. Kolom sisi berubah menjadi "Sisi panel depan", dan elevation di kanan menyorot slot di kedua sisi. Klik slot tepat di bawah device lain: sorotan bergaris merah dan pesan menyebut device yang bertabrakan. Klik slot kosong lain sampai biru, lalu simpan.
4. Di detail device, buka tab **Port & cable**: port tersalin dari model.
5. **Ubah** → model tampil sebagai teks tetap; asset tag tidak bisa diubah. Ganti status ke **Stok** lalu simpan: dialog menyebut penempatan yang dikosongkan.
6. Menu titik tiga → **Hapus**: dialog menyebut jumlah port yang ikut terhapus.
7. **Inventaris → Device**: coba cari serial, filter Garansi "Segera habis", atau filter Rack "Tanpa rack".
8. Login sebagai Sari (Viewer): daftar dan detail terbaca tanpa tombol Ubah dan menu, dan `/devices/new` menampilkan "Akses ditolak".

---

## 10. Pertanyaan yang mungkin diajukan dosen

**Bagaimana kalau dua Admin memasang device di slot yang sama bersamaan?** Server mengunci baris rack (`SELECT ... FOR UPDATE`) sebelum memeriksa posisi. Permintaan kedua menunggu sampai yang pertama selesai, lalu memeriksa ulang dan mendapat pesan tabrakan. Pratinjau di browser hanya membantu, penentunya tetap server.

**Kenapa status Maintenance tidak disimpan di tabel device?** Karena Maintenance hanyalah akibat dari WO yang sedang Dikerjakan. Bila disimpan, keduanya bisa tidak sinkron (WO sudah selesai tetapi device masih Maintenance). Dengan dihitung, status selalu benar (BR-16, tech.md §5.3).

**Kenapa device yang punya riwayat WO tidak boleh dihapus?** Riwayat perawatan adalah bukti pekerjaan yang sudah dilakukan. Menghapus device akan menghapus atau memutus riwayat itu. Device tersebut cukup dipensiunkan: tidak lagi menempati rack, tetapi riwayatnya tetap ada.

**Kenapa asset tag tidak bisa diubah?** Asset tag tertempel di label fisik perangkat (QR di PR 12). Bila bisa diubah, label di lapangan tidak lagi cocok dengan data. Server bahkan tidak menerima kolom asset tag pada aksi ubah.

**Bagaimana nomor asset tag tidak melompat bila penyimpanan gagal?** Nomor diambil dari tabel counter di dalam transaksi yang sama dengan penyimpanan device. Bila penyimpanan gagal, transaksi dibatalkan dan penambahan counter ikut dibatalkan, jadi nomor yang sama dipakai lagi oleh penyimpanan berikutnya.

**Kalau device full-depth memakai kedua sisi, kenapa sisinya tetap dipilih?** Sisi menyatakan arah panel depan device. Untuk tabrakan, full-depth selalu dihitung di kedua sisi; sisi hanya menentukan sisi mana yang digambar sebagai muka device dan sisi mana yang berarsir. Ini berguna untuk perangkat yang dipasang terbalik, misalnya switch yang menghadap belakang.

**Kenapa full-depth dan half-depth dibedakan?** Rack punya dua sisi. Switch yang dangkal bisa dipasang di belakang U42 sementara patch panel dangkal di depan U42. Server yang dalam memenuhi kedalaman rack, jadi tidak ada device lain yang bisa masuk di U yang sama, dari sisi mana pun.
