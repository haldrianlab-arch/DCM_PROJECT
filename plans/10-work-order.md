# PR 10: Work order

Rencana ini ditulis di plan mode dan ikut di-commit setelah disetujui. **Keputusan tim (30 Des 2026): P1-P6 semua A (sesuai rekomendasi).** Pertanyaan tim saat menjawab: notifikasi hanya di dalam aplikasi (lonceng dan HAL-05 di PR 11; email adalah fitur Could); audit centang sekaligus memperlihatkan progres (progres juga tampil langsung di HAL-15 untuk semua peran); WO tidak dapat diubah karena PRD dan design.md tidak punya alur ubah WO, WO preventif adalah salinan plan, checklist sedang dikerjakan teknisi, dan tenggat yang bisa dimundurkan akan menghapus penanda Terlambat (BR-10); teknisi tetap dapat diganti karena diminta US-WO-03 AC3.

| | |
|---|---|
| Branch | `feat/10-work-order` dari `main` (bersih, `53c0675`) |
| Judul PR | `PR 10: Work order (daftar, WO korektif, detail dengan checklist, Tugas saya)` |
| Acuan | tech.md §3, §4.2 (`work_orders`, `work_order_items`, `notifications`), §5.2, §5.3, §5.4, §7, §11, §15 baris 10; PRD US-WO-02 s.d. US-WO-06, US-IMP-02, US-IMP-03, US-DEV-03 AC5, BR-08 s.d. BR-12, BR-15 s.d. BR-17, BR-21, §5 matriks, Lampiran A (Work order), Lampiran C (Work order); design.md HAL-03, HAL-10 (tab Maintenance, tugas aktif HP, Buat WO korektif), HAL-13, HAL-14, HAL-15, HAL-18 (tautan WO), KOM-36 (versi ringkas), KOM-37, KOM-38, KOM-42, KOM-44, MOD-07, MOD-08; wireframe 03 (HAL-13 s.d. HAL-15, MOD-07, MOD-08); naskah demo adegan 4, 5, 7, 8 |

## Konteks dan tujuan

Tabel `work_orders` dan `work_order_items` sudah ada sejak PR 3, beserta pengaman database BR-08 (satu WO terbuka per plan) dan BR-17 (preventif ⇔ punya plan). Beberapa bagian aplikasi sudah membaca tabel ini: status Maintenance device (`effectiveStatus`, T14), penolakan pindah status saat ada WO Dikerjakan (US-DEV-03 AC5), pembatalan WO Terjadwal saat device ke Stok/Pensiun beserta BR-09 (`leaveService`), dan tabel WO di HAL-18. Tetapi belum ada satu pun cara membuat, melihat, atau mengerjakan WO.

PR 10 membuat alur work order dari awal sampai selesai:
1. **Daftar WO (HAL-13)** untuk semua peran: cari nomor/judul/device, filter status, jenis, teknisi, dan terlambat (US-WO-05, US-WO-06 AC4).
2. **Form WO korektif (HAL-14)** untuk Admin, dengan panel dampak dan teknisi tersaring (US-WO-02, US-WO-03, US-IMP-02). Pintu masuk dari HAL-13 dan dari tombol "Buat WO korektif" di HAL-10.
3. **Detail WO (HAL-15)** dengan checklist pengerjaan (KOM-37), Mulai dan Selesaikan untuk teknisi yang ditugaskan dan Admin, Tugaskan/Ganti teknisi (MOD-08) dan Batalkan (MOD-07) untuk Admin, panel dampak ringkas, dan info asal WO (KOM-44). Dioptimalkan untuk HP.
4. **Tugas saya (HAL-03)** untuk Teknisi: kartu WO (KOM-42) dikelompokkan Terlambat, Hari ini, 7 hari ke depan, Nanti (US-WO-05 AC3).
5. **Detail device (HAL-10)**: WO terbuka dan riwayat WO di tab Maintenance, blok tugas aktif di HP, tombol "Buat WO korektif".
6. **Seed 16 WO demo** (PRD Lampiran A) agar daftar, Tugas saya, dan status Maintenance langsung berisi saat preview dan demo.

WO preventif dibuat cron di PR 11. Di PR 10 WO preventif hanya berasal dari seed (dan dari tes), tetapi semua aksinya (mulai, selesai dengan BR-09, batal dengan BR-09) sudah berjalan.

## AC dan aturan yang dicakup

| AC/aturan | Isi singkat |
|---|---|
| US-WO-02 AC1, AC2, AC3; BR-16, BR-17 | WO korektif dengan judul, device, deskripsi masalah, tenggat, teknisi opsional, checklist opsional; jenis Korektif, status Terjadwal; device Stok/Pensiun ditolak (tidak ada di pilihan dan ditolak server) |
| US-WO-03 AC1, AC2, AC3; BR-12 | Teknisi tersaring sesuai kategori device function (form dan MOD-08), dicek ulang di server (`canAssignTechnician` dari PR 9); tugaskan/ganti teknisi untuk WO Terjadwal dan Dikerjakan; notifikasi penugasan (lihat P3) |
| US-WO-04 AC1-AC8; BR-11 | Terjadwal → Dikerjakan → Selesai; Batalkan oleh Admin dengan alasan wajib; tanpa teknisi tidak dapat dimulai; Selesai butuh semua item dicentang dan catatan hasil; dua WO Dikerjakan di satu device; teknisi lain ditolak di server; BR-09 saat WO preventif Selesai atau Dibatalkan; status device mengikuti BR-11 (diturunkan, T14) |
| US-WO-05 AC1, AC2, AC3; BR-10 | Penanda Terlambat dihitung saat ditampilkan di semua tampilan WO; filter HAL-13; HAL-03 Tugas saya |
| US-WO-06 AC1-AC4; BR-15 | Nomor `WO-0001` lewat `server/counters.ts`; asal preventif (plan dapat diklik, "Sistem (jadwal otomatis)"); asal korektif (nama Admin dan waktu); pencarian HAL-13 menerima nomor WO |
| US-IMP-02 AC1, AC2, AC3, AC4 | KOM-36 di HAL-14 setelah device dipilih (tidak menghalangi Simpan) dan versi ringkas di HAL-15, dihitung saat halaman dibuka |
| US-IMP-03, BR-21 | Jalur cadangan yang device-nya sedang Maintenance (lihat P1) |
| US-AUTH-03, PRD §5 | Buat WO, tugaskan/ganti teknisi, batalkan: Admin. Mulai, centang, selesaikan: Admin atau teknisi yang ditugaskan (`canWorkOn`). Viewer hanya membaca. Semua dicek di server |
| US-AUD-01 AC1 | Buat (`create`), tugaskan/ganti teknisi (`update`), mulai (`wo_start`), selesai (`wo_complete`), batal (`wo_cancel`), dan centang checklist (lihat P4) tercatat; BR-09 mencatat `update` maintenance plan; MOD-09 menautkan WO ke HAL-15 |
| NFR-08 | Seed 16 WO demo (P2) |

Tidak dicakup: pembuatan WO preventif oleh cron, pengingat tenggat, notifikasi Admin, lonceng dan HAL-05 (US-WO-01, US-NOTIF-01 s.d. 03, PR 11); dashboard (PR 13); kalender (US-CAL-01, Should); WO lanjutan (US-WO-07, Could).

## Pertanyaan terbuka

**P1. Panel dampak bila jalur cadangan sedang Maintenance (BR-21).** Saat ini panel hanya membaca cable. Contoh: `ups-02` punya WO yang sedang Dikerjakan (status Maintenance), tetapi panel `ups-01` tetap menulis *"18 tetap menyala lewat jalur cadangan"*, padahal jalur cadangan itu (ups-02 → PDU-B) sedang dikerjakan. Admin yang mematikan ups-01 saat itu bisa mematikan 18 device. Catatan penting: status Maintenance artinya ada WO Dikerjakan, belum tentu device-nya mati (cek fisik server tidak mematikan server, ganti baterai UPS biasanya iya).
- **A. Label ketiga "Jalur cadangan sedang Maintenance" (rekomendasi).** `chainImpact` diberi parameter tambahan berisi device yang sedang Maintenance (selain root). Penelusuran dijalankan dua kali: sekali seperti sekarang, sekali dengan device Maintenance dianggap ikut mati. Device yang hasilnya "tetap menyala" pada penelusuran pertama tetapi "ikut mati" pada penelusuran kedua diberi label **"Jalur cadangan sedang Maintenance"** (amber, ikon `triangle-alert`, sama dengan "Ikut mati"), dan device Maintenance penyebabnya disebut di keterangan kelompok: *"Bila ups-01 dimatikan: 5 ikut mati dan 18 jalur cadangannya sedang Maintenance (ups-02, WO-0017)."* Berlaku untuk daya dan data (*"Jalur cadangan sedang Maintenance"* juga untuk data), di semua tempat KOM-36 dipakai (HAL-10, HAL-14, HAL-15, HAL-17) karena semuanya memakai `getImpactPanel`. Kelebihan: tetap jujur (tidak mengklaim device pasti mati), Admin tahu device mana yang berisiko dan sebabnya, label lama tetap benar untuk keadaan normal. Kekurangan: satu label dan satu kalimat baru di design.md (KOM-36) dan catatan di PRD BR-21/US-IMP-03; `getImpactPanel` membaca satu query tambahan (device dengan WO Dikerjakan).
- **B. Device Maintenance dianggap mati.** Satu penelusuran dengan device Maintenance dimasukkan ke himpunan mati sejak awal; 18 device itu langsung berlabel "Ikut mati, tanpa jalur cadangan". Kelebihan: paling sederhana, tanpa label baru. Kekurangan: menyesatkan untuk WO yang tidak mematikan device (WO cek fisik srv-db-01 akan membuat device di hilirnya tampak ikut mati), dan "tanpa jalur cadangan" tidak benar menurut data cable.
- **C. Hanya pemberitahuan di atas panel.** Hitungan tetap; bila ada device Maintenance di rantai yang ditelusuri, panel menambahkan satu kalimat *"ups-02 sedang Maintenance (WO-0017). Jalur cadangan yang melewatinya mungkin tidak tersedia."* Kelebihan: perubahan kecil. Kekurangan: tidak menyebut device mana yang berisiko; angka "18 tetap menyala" tetap tertulis.
- **D. Tunda.** Dicatat sebagai batasan di penjelasan PR dan diangkat lagi setelah Must selesai. Kekurangan: celah yang sudah diketahui tim tetap ada saat demo.

**P2. Data demo work order (PRD Lampiran A: 16 WO, 7 terbuka).** Usulan disusun agar taat aturan yang sama dengan aplikasi: WO preventif terbuka hanya untuk plan dengan tenggat 7 hari lagi atau kurang (BR-18, yang akan dibuat cron PR 11), tenggat WO preventif = tenggat plan, dan tenggat WO tertutup terakhir + interval = tenggat berikutnya plan (BR-09). Tenggat plan PR 9 tidak berubah. Nomor urut menurut waktu pembuatan (WO preventif dibuat 7 hari sebelum tenggat pukul 07.00 WIB oleh Sistem; WO korektif dibuat Andi). Tanggal contoh memakai hari demo 9 Okt 2026.

| No | Jenis | Judul | Device | Tenggat | Teknisi | Status |
|---|---|---|---|---|---|---|
| WO-0001 | Preventif | Cek baterai ups-01 | ups-01 | 11 Apr (-6 bln) | Joko | Selesai |
| WO-0002 | Korektif | RAM error, ganti DIMM B2 | srv-db-01 | 20 Mei | Rina | Selesai (wireframe 03) |
| WO-0003 | Preventif | Cek fisik server srv-db-01 | srv-db-01 | 6 Jul (-3 bln) | Rina | Selesai |
| WO-0004 | Preventif | Cek baterai ups-01 | ups-01 | 11 Jul (-3 bln) | Joko | Selesai |
| WO-0005 | Preventif | Bersihkan filter crac-01 | crac-01 | 12 Agu (-2 bln) | Joko (ditugaskan Admin, plan tanpa teknisi bawaan) | Selesai |
| WO-0006 | Preventif | Bersihkan filter crac-01 | crac-01 | 12 Sep (-1 bln) | Joko | Selesai |
| WO-0007 | Korektif | Air kondensasi menetes dari crac-02 | crac-02 | 10 Sep | Joko | Selesai |
| WO-0008 | Preventif | Bersihkan filter crac-02 | crac-02 | 18 Sep (-1 bln) | Joko | Dibatalkan: *"Filter sudah dibersihkan saat perbaikan WO-0007."* |
| WO-0009 | Korektif | Kipas fw-01 berbunyi keras | fw-01 | 25 Sep | Rina | Selesai |
| WO-0010 | Preventif | Cek fisik server srv-db-01 | srv-db-01 | 6 Okt (-3 hari) | Rina | **Dikerjakan**, 2 dari 4 item, **Terlambat** (srv-db-01 berstatus Maintenance) |
| WO-0011 | Preventif | Cek baterai ups-01 | ups-01 | 11 Okt (+2) | Joko | Terjadwal |
| WO-0012 | Preventif | Bersihkan filter crac-01 | crac-01 | 12 Okt (+3) | **Belum ada teknisi** | Terjadwal |
| WO-0013 | Preventif | Update firmware sw-tor-01 | sw-tor-01 | 14 Okt (+5) | Rina | Terjadwal |
| WO-0014 | Korektif | PSU2 srv-backup-01 belum tersambung | srv-backup-01 | 13 Okt (+4) | Rina | Terjadwal, 4 item (menindaklanjuti temuan panel dampak ups-01, keputusan 50) |
| WO-0015 | Korektif | Disk 7 stor-01 predictive failure | stor-01 | 9 Okt (hari ini) | Rina | Terjadwal, 3 item |
| WO-0016 | Korektif | Alarm kelembapan tinggi crac-02 | crac-02 | 10 Okt (+1) | Joko | Terjadwal, tanpa checklist (US-WO-02 AC2) |

Hasilnya: 7 terbuka (1 Dikerjakan dan Terlambat, 1 preventif tanpa teknisi, 6 bertenggat minggu ini), 9 riwayat (8 Selesai, 1 Dibatalkan); Tugas saya Rina berisi keempat kelompok; WO yang dibuat pada adegan demo 4 (sw-tor-02) menjadi WO-0017. Device: 30 Aktif, 1 Maintenance (srv-db-01), sesuai Lampiran A. Checklist WO preventif disalin dari plan; WO Selesai semua itemnya tercentang dengan `done_by` teknisinya. Audit dan notifikasi tetap kosong setelah seed (seperti PR 9).
- **A. Pakai tabel ini dan tambah maintenance plan "Cek baterai ups-02" (rekomendasi).** Sejak PR 9 `ups-02` ada tetapi tanpa maintenance plan, padahal di ruang server sungguhan kedua UPS sama-sama dicek baterainya. Plan baru: interval 3 bulan, Joko, 5 item sama dengan ups-01, tenggat +47 hari (sengaja tidak berdekatan dengan ups-01, karena kedua jalur daya tidak boleh di-maintenance bersamaan; ini juga contoh nyata P1). Ditaruh paling akhir di seed agar urutan lain tetap. Menjadi 20 plan (19 aktif, 82 item checklist). Kelebihan: data realistis. Kekurangan: hitungan plan di tes seed dan plan-queries ikut diubah, PRD Lampiran A ditulis ulang bagian plan.
- **B. Pakai tabel ini tanpa plan baru.** Kelebihan: tes plan PR 9 tidak berubah. Kekurangan: ups-02 tidak pernah dicek baterainya di data demo.
- **C. Tim mengubah sebagian isi tabel** (sebutkan yang mana).

Catatan: nomor WO di wireframe 03 dan design.md hanya contoh (WO-0010 s.d. WO-0014 di sana tidak sama dengan tabel ini). Wireframe tidak diubah; PRD Lampiran A diberi tabel di atas sebagai rujukan.

**P3. Notifikasi penugasan (US-WO-03 AC3, US-NOTIF-01 AC1).** Tabel `notifications` sudah ada, tetapi lonceng (KOM-30) dan HAL-05 dijadwalkan di PR 11.
- **A. PR 10 menulis baris notifikasi, PR 11 menampilkannya (rekomendasi).** Buat WO dengan teknisi, tugaskan, dan ganti teknisi menyisipkan notifikasi `assigned` untuk teknisi baru di transaksi yang sama dengan WO dan audit. Diuji di tes integrasi (baris tertulis, tidak tertulis bila teknisi sama). PR 11 tinggal membuat lonceng, HAL-05, dan cron. Kelebihan: AC3 lengkap di PR yang mengubah teknisi; PR 11 tidak perlu membuka ulang action WO. Kekurangan: notifikasi belum terlihat di preview PR 10 (hanya di database).
- **B. Seluruh notifikasi di PR 11.** Kelebihan: PR 10 lebih kecil. Kekurangan: PR 11 mengubah action WO lagi beserta tesnya; AC3 baru lulus di PR 11.

**P4. Audit untuk centang checklist.** KOM-37 menyimpan setiap centang langsung. US-AUD-01 AC1 meminta setiap perubahan WO tercatat.
- **A. Setiap centang tercatat sebagai `update` WO (rekomendasi).** Snapshot berisi daftar item beserta status centangnya, sehingga MOD-09 menyorot item yang berubah (*"Checklist"*). Kelebihan: memenuhi AC1 apa adanya; audit menunjukkan siapa mencentang apa dan kapan. Kekurangan: satu WO berisi 5 item menghasilkan sekitar 7 baris audit (mulai, 5 centang, selesai).
- **B. Centang tidak dicatat terpisah.** Status item beserta `done_by` dan `done_at` tetap tersimpan di item, dan snapshot `wo_complete` memuat seluruh checklist. Kelebihan: audit log lebih ringkas. Kekurangan: centang yang dibatalkan di tengah jalan tidak terlihat; tafsiran AC1 menjadi longgar.

**P5. Aturan kecil yang belum diatur PRD dan design.md.**
- **A. Pakai usulan ini (rekomendasi):**
  1. **Tenggat WO korektif tidak boleh sebelum hari ini** (*"Tenggat tidak boleh sebelum hari ini."*), sama dengan P3 PR 9; hari ini sendiri boleh. Alasan: WO yang langsung Terlambat memicu notifikasi Admin di PR 11.
  2. **WO tidak dapat diubah setelah dibuat** (judul, device, tenggat, deskripsi, checklist), karena design.md tidak punya form ubah WO (sitemap §5.1). Yang dapat diubah hanya teknisi (MOD-08). Salah isi: batalkan lalu buat baru.
  3. **MOD-08 tidak dapat mengosongkan teknisi**; Simpan nonaktif sampai teknisi yang dipilih berbeda dari yang sekarang (pola §6.2 mode ubah). Teknisi yang sudah tidak memenuhi BR-12 tidak ditawarkan; teknisi yang sedang ditugaskan tetap tertulis di judul dialog.
  4. **Mulai ditolak bila teknisi yang ditugaskan sudah nonaktif atau keahliannya tidak cocok lagi** (*"Rina tidak lagi memenuhi syarat untuk WO ini. Ganti teknisi terlebih dahulu."*), memakai `canAssignTechnician` yang sama. Mulai juga ditolak bila device tidak lagi Aktif (pengaman; WO Terjadwal device Stok/Pensiun sudah dibatalkan `leaveService`).
  5. **Centang hanya saat Dikerjakan**, boleh dicentang dan dilepas lagi sampai Selesai. Admin yang mencentang tercatat sebagai `done_by` Admin.
  6. **Catatan hasil tersimpan saat Selesaikan**, tidak setiap ketikan; meninggalkan halaman dengan catatan terisi memunculkan "Buang perubahan?" (`useUnsavedGuard`). Batas 2.000 karakter; alasan batal juga 2.000; judul 120; deskripsi masalah 2.000; checklist korektif 0-30 item, teks 1-200 (sama dengan KOM-38 PR 9).
  7. **BR-09 tetap berjalan walau plan sudah nonaktif** (sama dengan `leaveService` PR 6): tenggat berikutnya = tenggat WO + interval.
  8. **Batalkan WO Dikerjakan** menyimpan centang yang sudah ada (riwayat), dan status device kembali Aktif bila tidak ada WO Dikerjakan lain (AC8, otomatis karena T14).
- **B.** Tim mengubah sebagian (sebutkan nomornya).

**P6. Teks dan tampilan yang belum ada di design.md.** Usulan berikut ditulis ke design.md v0.16; koreksi bila tidak setuju.
- **A. Pakai usulan ini (rekomendasi):**
  - **Lencana Terlambat** (KOM-12 pekat, §4.2): latar `status-red`, teks putih, ikon `triangle-alert` (design.md §4; usulan awal `clock-alert` dikoreksi saat Build), teks *"Terlambat"*; tampil di samping lencana status di HAL-13, HAL-15, HAL-03, HAL-10, HAL-18.
  - **HAL-13:** placeholder *"Cari nomor WO, judul, atau device"*; filter Status (empat status), Jenis, Teknisi (teknisi yang pernah ditugaskan, ditambah *"Belum ada teknisi"*), dan pilihan *"Hanya yang terlambat"*; urutan bawaan: WO terbuka dulu (tenggat terdekat, sehingga yang terlambat paling atas), lalu WO tertutup (tenggat terbaru dulu). Kosong: *"Belum ada work order."* (Admin: tombol "Buat WO korektif") / *"Tidak ada work order yang cocok."*
  - **HAL-14 validasi:** *"Isi judul."*, *"Pilih device."*, *"Isi deskripsi masalah."*, *"Isi tenggat."*, *"Tenggat tidak boleh sebelum hari ini."*, *"Isi teks item."*; dari server *"Device berstatus Stok atau Pensiun tidak dapat diberi work order."* dan pesan teknisi BR-12 dari PR 9. Keterangan pilihan tersembunyi sama dengan HAL-17 (*"3 device disembunyikan: berstatus Stok atau Pensiun."*, kategori teknisi). Toast *"WO-0017 tersimpan"*, lalu HAL-15.
  - **HAL-15 dan KOM-37:** keterangan checklist terkunci *"Checklist dapat dicentang setelah pekerjaan dimulai."*; kekurangan di bawah tombol Selesaikan *"2 item belum dicentang; catatan hasil kosong."* (wireframe 03), atau salah satunya; Mulai tanpa teknisi nonaktif dengan *"Tugaskan teknisi terlebih dahulu."*; WO Selesai *"Selesai 19 Mei 2026, 15.20 WIB"* di bawah catatan hasil; WO Dibatalkan *"Alasan pembatalan"* lalu *"Dibatalkan 12 Sep 2026, 09.00 WIB"*. Toast *"Pekerjaan dimulai"*, *"Pekerjaan selesai"*, *"WO dibatalkan"*, *"Teknisi ditugaskan"* / *"Teknisi diganti"*. Panel ringkas: judul KOM-36 dengan tombol *"Lihat daftar"* yang membuka daftar lengkap di tempat (buka-tutup).
  - **MOD-07:** kalimat dampak dari wireframe 03 (preventif: *"Tenggat berikutnya maintenance plan "Update firmware sw-tor-01" dihitung ulang menjadi 14 Apr 2027."*; Dikerjakan: *"Status srv-db-01 kembali Aktif."* bila tidak ada WO Dikerjakan lain); korektif Terjadwal: *"WO ini tidak dapat dikerjakan lagi setelah dibatalkan."*; validasi *"Isi alasan pembatalan."*
  - **MOD-08:** judul *"Tugaskan teknisi untuk WO-0012"* / *"Ganti teknisi WO-0010"*; keterangan kategori seperti HAL-17; bila tidak ada teknisi yang cocok: *"Belum ada teknisi aktif dengan keahlian Fasilitas atau Keduanya. Tambahkan di halaman User."*
  - **HAL-03:** judul kelompok *"Terlambat"*, *"Hari ini"*, *"7 hari ke depan"*, *"Nanti"* dengan jumlahnya; kosong sesuai design.md.
  - **HAL-10 tab Maintenance (bagian PR 10):** urutan WO terbuka (KOM-42, kosong *"Tidak ada WO terbuka."*), maintenance plan aktif (PR 9), riwayat WO (tabel nomor, judul, jenis, teknisi, tenggat, status; kosong *"Belum ada riwayat work order."*). Di HP blok tugas aktif di atas (*"Tidak ada tugas aktif"*). Tombol header "Buat WO korektif" untuk Admin hanya bila device Aktif atau Maintenance.
  - **KOM-36 (bila P1 = A):** label *"Jalur cadangan sedang Maintenance"* dan keterangan kelompok seperti di P1.
- **B.** Tim mengubah sebagian (sebutkan yang mana).

## Keputusan tanpa pertanyaan (ruang yang diberi dokumen; koreksi bila tidak setuju)

- **Aturan murni di `domain/work-order-rules.ts`** (tech.md §5.3): tabel transisi (`scheduled → in_progress`, `in_progress → done`, `scheduled|in_progress → cancelled`), `canStart` (ada teknisi, teknisi memenuhi BR-12, device Aktif), `canComplete` (semua item dicentang, catatan terisi; WO tanpa checklist cukup catatan), `canWorkOn(user, wo)` (Admin, atau Teknisi yang `technician_id`-nya sama), `canToggleItem` (Dikerjakan dan `canWorkOn`), `isOverdue(wo, today)` (BR-10), `nextDueAfterClose(woDue, interval)` (BR-09, memakai `addInterval`), `taskGroup(due, today)` untuk HAL-03, dan `canCreateWo(status)` (BR-16, sama dengan `canHavePlan`). Kalimat di `domain/work-order-messages.ts`.
- **Action di `server/actions/work-orders.ts`:** `createCorrectiveWo`, `assignTechnician`, `cancelWo` lewat `adminMutation`; `startWo`, `toggleWoItem`, `completeWo` lewat `authorize("admin", "technician")` lalu `canWorkOn` pada baris WO yang dikunci, sehingga Teknisi lain ditolak di server (AC6, `forbidden`). Action baca `getWoDeviceImpact(deviceId)` (Admin) untuk panel HAL-14, sama dengan `getPlanDeviceImpact` PR 9.
- **Kunci baris** mengikuti urutan `leaveService` (device → WO → plan) agar tidak deadlock: `createCorrectiveWo` mengunci device `FOR SHARE` (WO tidak lolos dibuat bersamaan dengan device dipindah ke Stok/Pensiun); `startWo` mengunci device `FOR SHARE` lalu WO `FOR UPDATE` (sehingga pindah status dan mulai bergiliran, dan US-DEV-03 AC5 tetap benar); `completeWo` dan `cancelWo` mengunci WO lalu plan `FOR UPDATE` untuk BR-09; `toggleWoItem` dan `assignTechnician` mengunci WO. Dua teknisi yang menekan Mulai bersamaan: yang kedua melihat status sudah Dikerjakan dan ditolak dengan pesan *"WO-0012 sudah dimulai. Muat ulang halaman."*.
- **Nomor WO** hanya lewat `nextWoNumber` di transaksi yang sama (BR-15); rollback mengembalikan nomor.
- **Checklist WO korektif** disalin ke `work_order_items` saat dibuat; tidak ada ganti-semua karena WO tidak dapat diubah (P5 nomor 2).
- **Audit:** entitas `work_order`, label = nomor WO. Snapshot = kolom WO bisnis + `items` (teks dan status centang berurutan); `audit-diff.ts` diberi label field WO (Teknisi, Status, Catatan hasil, Alasan pembatalan, Checklist) dan tautan `/work-orders/[id]`. Aksi `create`, `update` (teknisi, centang bila P4 = A), `wo_start`, `wo_complete`, `wo_cancel`; tanpa nilai enum baru, jadi tanpa migrasi. BR-09 menulis `update` maintenance plan di transaksi yang sama (pola `leaveService`).
- **Daftar (HAL-13):** 25 baris per halaman, parameter URL (`?q=&status=&type=&technician=&overdue=1&page=`); pencarian `ILIKE` per kata pada nomor, judul, dan nama device (pola `searchDevices` PR 8). Filter terlambat memakai `due < today` WIB dan status terbuka di query (BR-10 dihitung, bukan disimpan).
- **Tugas saya (HAL-03):** hanya WO terbuka milik Teknisi yang login; dikelompokkan `taskGroup` dengan `today` WIB; urut tenggat terdekat lalu nomor.
- **Detail (HAL-15):** semua peran boleh membuka; tombol aksi hanya untuk yang berhak. Tombol utama menempel di bawah layar HP di atas bar navigasi. Checklist memakai centang optimistis yang dikembalikan bila server menolak. Panel ringkas memakai `getImpactPanel` yang sama.
- **HAL-14 pintu masuk** `?device=<id>` dari HAL-10; Batal kembali ke HAL-10 tab Maintenance atau HAL-13. Form halaman penuh (TPL-03) dengan `useUnsavedGuard`, KOM-38 dari PR 9 dengan minimal nol item.
- **HAL-18:** nomor WO di tabel menjadi tautan ke HAL-15, ditambah lencana Terlambat.
- **revalidatePath:** `/work-orders`, detail WO, `/my-tasks`, detail device, detail plan (bila preventif), `/devices` dan `/locations` serta `/racks/[id]` saat mulai/selesai/batal (status Maintenance berubah di elevation, naskah demo adegan 7).
- **Tanpa migrasi.** Semua kolom, indeks, dan enum sudah ada sejak PR 3.

## Dependensi baru

Tidak ada. Checkbox, Progress (KOM-15), Dialog, Combobox, DateInput, dan Tabs sudah ada di `components/ui`.

## Rancangan

**Domain (murni, diuji unit)**
- `src/domain/schemas/work-orders.ts`: skema WO korektif (judul, device, deskripsi, tenggat ISO, teknisi opsional, checklist 0-30), tugaskan teknisi, mulai, centang item, selesaikan (catatan), batalkan (alasan).
- `src/domain/work-order-rules.ts`: aturan di atas.
- `src/domain/work-order-messages.ts`: pesan validasi, kalimat MOD-07, MOD-08, kekurangan KOM-37, toast.
- `src/domain/chain-impact.ts` (bila P1 = A): parameter device Maintenance, hasil `backup_maintenance`, dan penyebabnya di `impactPanel`.
- `src/domain/audit-diff.ts`: field WO dan tautan WO.

**Server**
- `src/server/actions/work-orders.ts`: enam action mutasi dan satu action baca.
- `src/server/queries/work-orders.ts`: `listWorkOrders`, `getWoFilterOptions`, `getWorkOrderDetail` (dengan item, plan asal, pembuat, data panel ringkas), `getWoFormOptions` (memakai pilihan form plan PR 9), `getMyTasks`, `getDeviceWorkOrders` (terbuka dan riwayat untuk HAL-10).
- `src/server/queries/cables.ts`: `getImpactPanel` membaca device Maintenance beserta nomor WO-nya (bila P1 = A).
- `src/server/notifications.ts` (bila P3 = A): `notifyAssigned(tx, woId, technicianId)`.

**UI**
- Halaman `src/app/(app)/work-orders/` (`page.tsx`, `new/page.tsx`, `[id]/page.tsx`); form `requireRole('admin')`, daftar dan detail `requireUser()`. `src/app/(app)/my-tasks/page.tsx` diganti isi sebenarnya.
- `src/components/sirama/`: `wo-form.tsx` (HAL-14), `wo-checklist.tsx` (KOM-37), `wo-actions.tsx` (header HAL-15, MOD-07, MOD-08), `wo-card.tsx` (KOM-42), `wo-origin.tsx` (KOM-44), `overdue-badge.tsx`, `device-work-orders.tsx` (tab Maintenance dan tugas aktif HP); `impact-panel.tsx` diberi versi ringkas dan label P1; `wo-status-badge.tsx` tetap.
- `src/app/(app)/devices/[id]/page.tsx`: tombol "Buat WO korektif", WO terbuka, riwayat WO, tugas aktif HP. `src/app/(app)/maintenance-plans/[id]/page.tsx`: tautan nomor WO.

**Seed (P2)**
- `db/seed/work-orders.ts`: 16 WO beserta item, satu insert untuk WO dan satu untuk item; nomor lewat counter (satu upsert sebanyak 16, pola `nextAssetTags`), tanggal relatif `today`, dicek dengan aturan domain yang sama (BR-08, BR-09, BR-12, BR-16, BR-17, BR-18). Tenggat WO tertutup diturunkan dari tenggat plan dengan `addInterval` mundur; bila hari demo membuat tanggal akhir bulan tidak kembali tepat (misalnya 31 Des - 3 bulan = 30 Sep, + 3 bulan = 30 Des), tenggat plan ikut disesuaikan dari riwayatnya agar BR-09 selalu benar, dan tes seed memeriksanya.
- `db/seed/plans.ts`: plan "Cek baterai ups-02" (bila P2 = A).
- `reset.ts` dan ringkasan `pnpm db:seed` ditambah jumlah WO.

## Tes yang ditulis

**Unit (perkiraan 50-65 tes)**
- `work-order-rules.test.ts`: setiap transisi yang sah dan yang ditolak; mulai tanpa teknisi, teknisi nonaktif, device bukan Aktif; selesai dengan item belum dicentang, catatan kosong, tanpa checklist; `canWorkOn` Admin, teknisi yang ditugaskan, teknisi lain, Viewer; centang hanya saat Dikerjakan; `isOverdue` kemarin, hari ini, besok, WO Selesai/Dibatalkan yang lewat tenggat (BR-10); `nextDueAfterClose` hari/minggu/bulan dan 31 Jan + 1 bulan (BR-09); `taskGroup` di batas hari; `canCreateWo` per status (BR-16).
- `work-order-schemas.test.ts`: kolom wajib korektif, batas panjang, checklist 0-30 dan item kosong, tenggat tidak valid, alasan dan catatan kosong.
- `work-order-messages.test.ts`: kalimat MOD-07 (preventif, Dikerjakan, keduanya, korektif), MOD-08, kekurangan KOM-37, pesan teknisi tidak memenuhi syarat.
- `chain-impact.test.ts` (judul baru, bila P1 = A): jalur cadangan lewat device Maintenance (daya: ups-02 Maintenance → server di PDU-A berlabel baru; data: ToR cadangan Maintenance), device Maintenance di luar rantai tidak mengubah apa pun, root Maintenance diabaikan, device yang tetap punya jalur lain tidak terpengaruh, keterangan kelompok menyebut penyebab.
- `audit-diff.test.ts` (judul baru): checklist WO dengan status centang; tautan WO.

**Integrasi (perkiraan 45-60 tes)**
- `work-order-actions.test.ts`: buat korektif → nomor berurutan, jenis Korektif, Terjadwal, item tersalin, satu audit (AC1, AC2); device Stok/Pensiun ditolak (AC3); teknisi IT untuk CRAC ditolak, Keduanya diterima, nonaktif ditolak (US-WO-03 AC1, AC2); tenggat kemarin ditolak; tugaskan dan ganti teknisi (audit, notifikasi bila P3 = A; WO Selesai ditolak); mulai tanpa teknisi ditolak, mulai → device Maintenance (AC2); selesai dengan item belum dicentang atau catatan kosong ditolak (AC4); selesai → device kembali Aktif, `completed_at` tercatat (AC3); dua WO Dikerjakan di satu device (AC5); Teknisi lain ditolak untuk mulai, centang, dan selesai (AC6); BR-09 saat preventif Selesai dan Dibatalkan, dari tenggat WO bukan tanggal selesai (AC7); batal WO Dikerjakan → device Aktif (AC8); batal tanpa alasan ditolak; mulai yang kedua ditolak; semua action ditolak untuk Viewer dan tanpa login, action Admin ditolak untuk Teknisi; `not_found`; audit per action; pindah status device ditolak saat WO Dikerjakan (US-DEV-03 AC5, sudah ada, diperluas dengan WO dari action).
- `work-order-queries.test.ts`: daftar, cari nomor/judul/device (US-WO-06 AC4), filter status, jenis, teknisi, "Belum ada teknisi", terlambat; urutan; detail dengan asal preventif (plan, Sistem) dan korektif (nama Admin); Tugas saya hanya milik teknisi, tanpa WO tertutup, kelompok; WO device terbuka dan riwayat.
- `cable-queries.test.ts` (judul baru, bila P1 = A): panel ups-01 saat ups-02 punya WO Dikerjakan (disisipkan di `withRollback`) → 18 device berlabel jalur cadangan Maintenance; tanpa WO → seperti PR 9.
- `seed.test.ts` (judul baru): 16 WO, 7 terbuka, 1 Dikerjakan, 1 terlambat, 1 tanpa teknisi, srv-db-01 Maintenance; BR-08, BR-09, BR-17, BR-18 terpenuhi untuk setiap plan; jumlah plan (bila P2 = A).
- Tes lama yang bergantung pada data demo disesuaikan: hitungan status device (Maintenance 1), tes pindah status atau hapus device demo yang kini punya WO, hitungan plan, dan tabel WO di HAL-18.

**E2E (desktop + HP)**, `work-orders.spec.ts`, memakai device uji sendiri (`tests/e2e/fixtures/devices.ts`); WO uji diberi judul berisi nama proyek, nomor worker, dan cap waktu; dibersihkan di `afterAll` hanya miliknya sendiri. Tes tidak menghitung jumlah WO demo.
1. Admin: device uji → "Buat WO korektif" → device terisi, panel dampak tampil, teknisi tersaring → checklist → Simpan → toast menyebut nomor → HAL-15; WO tampil di HAL-13 dan tab Maintenance (US-WO-02, US-WO-03, US-IMP-02, US-WO-06).
2. Validasi HAL-14: deskripsi kosong dan tenggat kemarin ditolak; device Stok tidak ditawarkan.
3. Teknisi (Rina) di HP: Tugas saya → WO uji → Mulai → status device Maintenance di HAL-10 → centang semua → Selesaikan nonaktif sampai catatan terisi → Selesai → device kembali Aktif (US-WO-04 AC2-AC4, naskah demo adegan 5, 7, 8).
4. Admin: WO tanpa teknisi → "Tugaskan teknisi" (MOD-08) → Mulai aktif; Batalkan (MOD-07, alasan wajib) → status Dibatalkan dengan alasannya.
5. Teknisi lain (Joko) membuka WO milik Rina: tanpa tombol aksi; Viewer membuka HAL-13 dan HAL-15 tanpa tombol aksi; `/work-orders/new` → "Akses ditolak".
6. Data demo dibaca saja: HAL-13 filter "Hanya yang terlambat" menampilkan WO-0010 dengan lencana Terlambat; Tugas saya Rina berisi kelompok Terlambat dan Hari ini.
7. (Bila P1 = A) panel dampak ups-01 saat WO uji pada ups-02 Dikerjakan (disisipkan langsung, dibersihkan sendiri) menampilkan label jalur cadangan Maintenance. Karena memakai device demo, tes ini dijalankan hanya di satu proyek atau memakai rack uji sendiri; diputuskan saat menulis agar tidak mengganggu tes panel PR 9 yang berjalan paralel.

Semua alur modal dan form memanggil `jeda(page)`; spec baru dijalankan dengan `--repeat-each=2` sebelum push. Selama mengerjakan hanya typecheck, lint, semua unit, dan berkas integrasi/E2E yang terdampak, tidak bersamaan; suite penuh di CI.

## Dokumen yang diperbarui

- PRD v0.16: catatan US-WO-02/03/04 (P5), catatan BR-21/US-IMP-03 (P1), Lampiran A tabel 16 WO dan plan ups-02 (P2), Lampiran B keputusan baru, riwayat revisi.
- design.md v0.16: HAL-03, HAL-10 (bagian PR 10), HAL-13, HAL-14, HAL-15, KOM-36 (label P1, versi ringkas), KOM-37, MOD-07, MOD-08, lencana Terlambat (teks P6); riwayat revisi.
- tech.md v0.13: §3 berkas baru, §5.2 (P1), §5.3 (aturan WO, `canWorkOn`, BR-09 saat selesai/batal), §7 (action WO, kunci, audit, notifikasi), §11 seed WO; riwayat revisi.
- Wireframe 03 bila terdampak (catatan nomor contoh).
- `docs/penjelasan/pr-10-work-order.md`, `docs/penjelasan/README.md`, `DOKUMEN.md`, `README.md` dan `specs/README.md` (versi spec), `docs/devlog.md` (entri sesi PR 10 berisi catatan seed produksi 30 Des 2026 dan baris "Status saat ini"), `docs/demo-script.md` bila nomor WO adegan 4 disebut.

## Risiko

| Risiko | Mitigasi |
|---|---|
| Status device salah saat beberapa WO dimulai, diselesaikan, dan dibatalkan bersamaan (R3, area rawan) | Status Maintenance diturunkan (T14), tidak disimpan; tes AC5 dan AC8; kunci device → WO |
| Mulai WO lolos bersamaan dengan device dipindah ke Stok/Pensiun | `startWo` mengunci device `FOR SHARE`, `leaveService` memakai kunci device yang sama; tes integrasi |
| Teknisi lain memanggil action langsung (AC6) | `canWorkOn` di server pada baris WO yang dikunci; tes setiap action sebagai Joko untuk WO Rina |
| BR-09 salah hitung di akhir bulan atau dari tanggal selesai | Fungsi murni `nextDueAfterClose` dengan unit test; tes integrasi memastikan dihitung dari tenggat WO |
| Terlambat meleset sehari di sekitar tengah malam WIB (T9) | `isOverdue` dan filter memakai `todayWIB`; unit test di batas hari |
| Data demo WO mengubah hitungan tes lain (Maintenance 1, device demo yang kini punya WO) | Disesuaikan bersama di PR ini (CLAUDE.md "Data demo"); E2E memakai device uji sendiri |
| Tes panel dampak P1 di E2E memakai ups-02 demo yang juga dibaca tes PR 9 secara paralel | Dicoba di integrasi lebih dulu; E2E memakai rack uji sendiri atau satu proyek saja |
