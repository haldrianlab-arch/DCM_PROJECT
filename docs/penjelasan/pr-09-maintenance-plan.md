# Penjelasan PR 9: Maintenance plan

Dokumen ini untuk tim (Haldrian, Calvin, Christian) agar bisa memahami dan menjelaskan PR 9 ke dosen. Detail teknis lengkap ada di [`plans/09-maintenance-plan.md`](../../plans/09-maintenance-plan.md), keputusan di [`docs/devlog.md`](../devlog.md) sesi 21, dan bukti testing di [`docs/testing/`](../testing/README.md) (baris bertanda **PR 9**).

---

## 1. Tujuan dalam satu kalimat

Setelah PR 9, **Admin bisa membuat jadwal maintenance berulang untuk sebuah device (misalnya "Cek baterai ups-01 setiap 3 bulan") lengkap dengan checklist dan teknisi bawaan, melihat dampaknya sebelum menyimpan, serta menonaktifkan, mengaktifkan, dan menghapusnya**; semua peran bisa melihat daftar dan detailnya.

Posisinya di rencana kerja (tech.md §15): tabel maintenance plan sudah ada sejak PR 3, dan PR 6 sudah menonaktifkan plan saat device dipindah ke Stok/Pensiun, tetapi belum ada halaman untuk mengelolanya. **PR 9 membuka rilis R2 (maintenance).** Plan belum menghasilkan work order: WO dan halamannya dibangun di PR 10, dan cron yang membuat WO preventif otomatis dari plan di PR 11.

---

## 2. Apa yang dibangun

| Bagian | Isi | Kode |
|---|---|---|
| **Daftar maintenance plan** (HAL-16) | Judul, device, interval (*setiap 3 bulan*), tenggat berikutnya, teknisi bawaan, status Aktif/Nonaktif; cari judul atau device; filter status dan device; plan aktif dengan tenggat terdekat di atas | US-MP-01 |
| **Form maintenance plan** (HAL-17) | Judul, device, interval (angka + Hari/Minggu/Bulan), tenggat, teknisi bawaan (opsional), checklist | US-MP-01 AC1, AC2, AC5 |
| **Panel dampak di form** (KOM-36) | Begitu device dipilih, muncul daftar device yang ikut terdampak bila device itu dimatikan | US-IMP-02 AC3 |
| **Editor checklist** (KOM-38) | Tambah item, naikkan, turunkan, hapus; minimal satu item | US-MP-01 AC1 |
| **Detail maintenance plan** (HAL-18) | Status, device, interval, tenggat, teknisi, checklist bernomor, tabel work order yang dihasilkan | US-MP-01 |
| **Nonaktifkan / aktifkan** (MOD-06) | Dialog menyebut WO terbuka yang tetap ada; saat diaktifkan, tenggat yang sudah lewat dimajukan | US-MP-01 AC3 |
| **Hapus** (MOD-06) | Hapus permanen beserta checklist; ditolak bila plan sudah punya riwayat WO | US-MP-01 AC4, BR-14 |
| **Tab Maintenance** (HAL-10) | Di detail device: plan aktif device itu dan tombol "Tambah maintenance plan" (device sudah terisi) | US-MP-01 |
| **Data demo** | 19 maintenance plan (18 aktif, 1 nonaktif) | PRD Lampiran A |
| **Data demo kelistrikan** (tinjauan preview) | `ups-02` baru; jalur daya A (`ups-01` → PDU-A) dan B (`ups-02` → PDU-B) dipisah; switch, firewall, storage ikut diberi cable daya; 35 device, 61 cable | PRD Lampiran A, keputusan 50 |
| **Panel dampak lebih jelas** (tinjauan preview) | Judul menyebut berapa yang tersambung langsung; di bawah judul kelompok ada ringkasan "5 ikut mati dan 18 tetap menyala" | KOM-36 |
| **Menu titik tiga di daftar** (tinjauan preview) | Daftar device dan daftar maintenance plan punya menu per baris, sama dengan tabel lain; isinya sama dengan menu di halaman detail | HAL-08, HAL-16 |

---

## 3. Cara kerjanya

### Istilah yang dipakai

| Istilah | Artinya |
|---|---|
| **Maintenance plan** | Aturan jadwal, bukan pekerjaan. "Cek baterai ups-01 setiap 3 bulan, tenggat berikutnya 11 Okt" adalah plan. Pekerjaannya nanti berupa **work order (WO) preventif** yang dibuat otomatis 7 hari sebelum tenggat (PR 11). |
| **Tenggat berikutnya** | Tanggal maintenance berikutnya harus selesai. Diisi Admin saat membuat plan; setelah itu dimajukan sistem setiap kali WO-nya ditutup (BR-09, PR 10). |
| **WO terbuka** | WO yang belum Selesai atau Dibatalkan (Terjadwal atau Dikerjakan). |
| **Teknisi bawaan** | Teknisi yang otomatis ditugaskan ke setiap WO dari plan ini. Boleh kosong. |
| **Kategori device** | IT atau Fasilitas, dari device function (Server = IT, UPS = Fasilitas). |

### Siapa yang boleh menjadi teknisi bawaan (BR-12)

Teknisi IT tidak dikirim mengecek baterai UPS, dan teknisi fasilitas tidak dikirim memperbarui firmware switch. Fungsi murni `canAssignTechnician` (`src/domain/plan-rules.ts`) memeriksa tiga hal:

| Syarat | Contoh di data demo |
|---|---|
| Perannya Teknisi | Andi (Admin) dan Sari (Viewer) tidak bisa dipilih |
| Tidak nonaktif | Teknisi yang dinonaktifkan hilang dari pilihan |
| Keahlian sama dengan kategori device, atau Keduanya | ups-01 (Fasilitas): Joko ya, Rina tidak. srv-web-01 (IT): Rina ya, Joko tidak |

Di form, kolom teknisi baru aktif setelah device dipilih, dan hanya berisi teknisi yang lolos; di bawahnya tertulis *"Device kategori IT: menampilkan teknisi IT dan Keduanya."* **Server memeriksa lagi** setiap kali Simpan, jadi permintaan yang dikirim langsung tetap ditolak. Fungsi yang sama nanti dipakai penugasan WO (PR 10) dan cron (PR 11).

### Kenapa panel dampak muncul di form plan

WO korektif dibuat Admin lewat form, jadi Admin melihat dampaknya saat mengisi. WO preventif dibuat **otomatis tanpa form** (PR 11). Satu-satunya kesempatan Admin melihat "kalau ups-01 dimatikan untuk dicek, device mana yang ikut mati" adalah saat membuat plan-nya (US-IMP-02 AC3). Panel memakai fungsi yang sama dengan tab Port & cable di detail device (PR 7).

### Kelistrikan data demo dan cara membaca panel dampak (tinjauan preview)

Saat meninjau preview, panel dampak `ups-01` membingungkan. Hitungannya benar, tetapi data demonya tidak seperti ruang server sungguhan. Di ruang server, listrik mengalir seperti ini:

```
PLN / genset → panel listrik gedung → UPS-A → PDU-A (di rack) → PSU1 setiap device
                                    → UPS-B → PDU-B (di rack) → PSU2 setiap device
```

Setiap server dan switch punya **dua power supply** (PSU1 dan PSU2) yang dicolok ke dua jalur berbeda. Gunanya untuk maintenance: UPS-A bisa dimatikan untuk ganti baterai, dan device tetap hidup lewat jalur B. SIRAMA hanya mencatat mulai dari UPS; PLN, genset, dan panel adalah instalasi gedung.

Data lama mencampur kedua jalur: `ups-01` menyuplai PDU-A **dan** PDU-B di RK-A01 dan RK-A02, PDU-B RK-A03 dan RK-A04 tidak punya sumber sama sekali, dan hanya server yang punya cable daya. Data baru (PRD keputusan 50) memisahkannya: `ups-01` → keempat PDU-A, `ups-02` → keempat PDU-B, dan semua device yang butuh listrik dicolok ke keduanya. Satu device sengaja salah pasang: PSU2 `srv-backup-01` belum dicolok.

Hasilnya bisa ditebak tanpa menghitung. Bila `ups-01` dibuka, panel menulis:

- *"23 device terhubung ke ups-01: 4 langsung, 19 lewat device lain"*: 4 PDU-A tersambung cable langsung ke ups-01, 19 device lain ada di belakang PDU-A.
- *"Bila ups-01 dimatikan: 5 ikut mati dan 18 tetap menyala lewat jalur cadangan."*: 4 PDU-A dan `srv-backup-01` mati, yang lain tetap hidup lewat PDU-B.

`srv-backup-01` adalah contoh temuan yang memang dicari impact analysis: server yang kelihatannya redundan ternyata hanya punya satu jalur.

### Menu titik tiga di daftar (tinjauan preview)

Tabel cable, katalog, dan user sudah punya menu titik tiga per baris; daftar device dan maintenance plan belum, karena aksinya ada di halaman detail. Tim meminta agar seragam. Isi menu sama dengan halaman detail, dan dialog konfirmasinya komponen yang sama. Bedanya hanya kapan angka di dialog (jumlah port, cable, WO, item checklist) dibaca: di halaman detail angkanya sudah dimuat, sedangkan di daftar angka dibaca dari server saat item menu dipilih, agar daftar 25 baris tidak menghitung dampak setiap baris.

### Aturan ubah plan (keputusan P2)

| Kolom | Boleh diubah? | Alasan |
|---|---|---|
| Judul, interval, teknisi bawaan, checklist | Selalu | Berlaku untuk WO berikutnya; WO yang sudah ada menyimpan salinannya sendiri |
| Device | Tidak pernah | Riwayat WO harus tetap milik device asalnya. Untuk device lain, buat plan baru |
| Tenggat berikutnya | Tidak, selama ada WO terbuka | Saat WO itu ditutup, sistem menghitung ulang tenggat (BR-09) dan menimpa perubahan Admin tanpa pemberitahuan |

Contoh: plan ups-01 punya WO-0012 Terjadwal dengan tenggat 11 Okt. Bila Admin mengubah tenggat plan menjadi 20 Okt, lalu WO-0012 diselesaikan, BR-09 menulis tenggat = 11 Okt + 3 bulan = 11 Jan. Angka 20 Okt hilang begitu saja. Karena itu di form tenggat tampil sebagai teks dengan keterangan *"Tenggat berikutnya dihitung ulang saat WO-0012 selesai atau dibatalkan."*

### Tenggat tidak boleh sebelum hari ini (keputusan P3)

Cron PR 11 membuat WO untuk plan yang tenggatnya tinggal 7 hari atau kurang. Bila Admin tidak sengaja mengisi tenggat kemarin, besok paginya langsung muncul WO yang **sudah terlambat**, dan dashboard serta notifikasi Admin menandainya merah. Karena itu:

| Keadaan | Hasil |
|---|---|
| Plan baru, tenggat kemarin | Ditolak: *"Tenggat tidak boleh sebelum hari ini."* |
| Plan baru, tenggat hari ini | Diterima (hari ini belum terlambat, BR-10) |
| Plan lama yang tenggatnya sudah lewat, Admin hanya mengganti judul | Diterima: tenggat tidak diubah, jadi tidak diperiksa |
| Plan lama, tenggat diubah ke tanggal lewat | Ditolak |

"Hari ini" selalu dihitung dalam WIB (`todayWIB`), di form maupun di server.

### Mengaktifkan kembali plan yang tenggatnya sudah lewat (keputusan P4)

Contoh: plan nonaktif dengan tenggat 1 Mar 2026. Bila diaktifkan apa adanya pada 21 Des 2026, cron langsung membuat WO yang terlambat sembilan bulan. Fungsi `resumeDue` (`src/domain/dates.ts`) memajukan tenggat **per interval** sampai tidak lagi sebelum hari ini, sehingga irama jadwalnya tetap:

| Tenggat lama | Interval | Hari ini | Tenggat baru |
|---|---|---|---|
| 1 Mar 2026 | 3 bulan | 21 Des 2026 | 1 Mar → 1 Jun → 1 Sep → 1 Des → **1 Mar 2027** |
| 31 Jan 2027 | 1 bulan | 1 Apr 2027 | 31 Jan → 28 Feb → 31 Mar → **30 Apr 2027** (bukan 28 Apr: selalu dihitung dari tanggal asal, bukan dari 28 Feb) |
| 30 Des 2026 | 3 bulan | 21 Des 2026 | Tidak dimajukan (belum lewat) |

Dialog aktifkan menyebutnya: *"Tenggat berikutnya dimajukan dari 1 Mar 2026 menjadi 1 Mar 2027."* Plan untuk device Stok atau Pensiun tidak dapat diaktifkan sama sekali (BR-16): device yang tidak dipakai tidak perlu dirawat. Karena `srv-old-01` berstatus Pensiun, di data demo Aktifkan memunculkan varian informasi *"Device srv-old-01 berstatus Pensiun. Ubah status device menjadi Aktif terlebih dahulu."*

### Kenapa plan dengan riwayat WO tidak boleh dihapus (BR-14)

Setiap WO preventif menyimpan `plan_id`, yaitu plan asalnya. Bila plan dihapus, WO-WO lama kehilangan asal-usulnya: tidak ada lagi jejak "WO-0005 dibuat dari jadwal cek baterai setiap 3 bulan". Database juga menolaknya (foreign key `RESTRICT`), tetapi aplikasi memeriksa lebih dulu agar pesannya jelas: *"Maintenance plan ini punya 3 work order. Nonaktifkan maintenance plan ini agar tidak membuat WO baru."* Menonaktifkan sudah cukup untuk menghentikan WO baru, dan riwayatnya tetap utuh.

### Server action: pola yang sama, ditambah kunci baris

```
Admin? → validasi Zod → transaksi {
    kunci device (FOR SHARE) → kunci plan (FOR UPDATE)
    → cek aturan (BR-12, BR-14, BR-16, P2-P4)
    → simpan plan dan checklist → tulis audit
} → muat ulang halaman plan dan detail device
```

Kunci device mencegah satu kejadian langka: Admin A membuat plan untuk srv-web-01 tepat saat Admin B memindahkan srv-web-01 ke Stok. Tanpa kunci, keduanya bisa lolos dan plan aktif tertinggal di device Stok. Urutan kunci (device dulu, lalu plan) sama dengan aksi pindah status device, agar dua transaksi tidak saling menunggu selamanya (deadlock).

Audit plan menyimpan isi checklist sebagai daftar teks, sehingga di Audit log (MOD-09) perubahan checklist tampil berdampingan Sebelum/Sesudah, dan objeknya bertautan ke halaman detail plan.

---

## 4. Keputusan yang diambil dan alasannya

Lima pertanyaan terbuka diputuskan tim lewat pilihan ganda; semuanya memilih rekomendasi.

| Keputusan | Alasan |
|---|---|
| Seed 19 maintenance plan di PR 9 (P1) | Daftar, detail, dan tab Maintenance langsung berisi saat preview dan demo. `srv-lms-02` sengaja tanpa plan agar "Tambah maintenance plan" bisa didemokan. PRD Lampiran A v0.14 berisi rinciannya |
| Device tetap; tenggat terkunci selama ada WO terbuka (P2) | Riwayat WO selalu milik device plan-nya; perubahan tenggat tidak diam-diam ditimpa BR-09 |
| Tenggat sebelum hari ini ditolak (P3) | Mencegah WO terlambat yang tidak disengaja |
| Aktifkan kembali memajukan tenggat per interval (P4) | Tidak ada WO terlambat palsu, irama jadwal tetap, cukup satu klik |
| Teks dan tampilan baru (P5) | Status sebagai teks dengan ikon (bukan lencana, agar tidak tertukar dengan status device), teks dialog, pesan, dan keterangan; ditulis di design.md v0.14 |
| Checklist disimpan ganti-semua | Sama dengan port template (PR 5). Aman karena checklist WO adalah salinan, bukan rujukan ke item plan |
| Data demo kelistrikan dua jalur (tinjauan preview, PRD keputusan 50) | Data lama membuat panel dampak ups-01 membingungkan. `ups-02` ditaruh paling akhir di seed agar asset tag device lain tidak bergeser. Produksi di-seed ulang sekali setelah merge, bersamaan dengan 19 plan |
| Judul dan ringkasan panel dampak (tinjauan preview) | Judul "terhubung" tetap dipakai, bukan "terdampak", karena untuk server panel juga berisi PDU dan switch di hulu yang tidak terdampak |
| Menu titik tiga di daftar device dan plan (tinjauan preview) | Seragam dengan tabel lain. Angka dialog dibaca saat item dipilih, bukan untuk setiap baris |
| Diagram topologi otomatis ditunda | Sudah tercatat sebagai fitur Could ("visual graf topologi"); PRD R5 mendahulukan Must (WO dan cron) |
| Tanpa migrasi dan tanpa dependensi baru | Tabel, CHECK interval, dan foreign key sudah dibuat di PR 3; daftar checklist memakai `useFieldArray` dari react-hook-form yang sudah terpasang |

---

## 5. Masalah yang ditemukan dan cara mengatasinya

| Masalah | Cara ditemukan | Penyelesaian |
|---|---|---|
| Tenggat kosong menampilkan "Tanggal tidak valid." alih-alih "Isi tenggat." | Unit test skema | Pemeriksaan "wajib diisi" dihentikan lebih dulu (`abort`) sebelum pemeriksaan format tanggal. |
| Kolom tenggat yang dinonaktifkan (P2) terkirim kosong | Pembacaan ulang kode: react-hook-form tidak mengirim nilai kolom `disabled` | Tenggat terkunci ditampilkan sebagai teks, bukan kolom yang dinonaktifkan; nilainya tetap dari data plan. |
| Detail device ups-01 di tes lama mengharapkan 0 maintenance plan | Tes integrasi `device-queries` | Data demo kini punya plan; angka di tes diperbarui (1 plan aktif). |
| Tes E2E Viewer dan Teknisi gagal di desktop: judul detail plan belum tampil dalam 5 detik | Menjalankan spec baru | Server dev lokal mengompilasi halaman detail saat pertama dibuka; batas tunggu dinaikkan ke 30 detik, sama dengan pola login. |
| Panel dampak ups-01 sulit dipahami saat preview ditinjau | Tinjauan preview oleh tim | Diagram kelistrikan dibuat untuk menjelaskan; data demo dipisah menjadi jalur A dan B, judul dan ringkasan panel diperjelas. |
| Klik di dalam dialog menu baris bisa ikut membuka halaman detail | Pembacaan kode saat menambah menu baris: event dari dialog (portal) ikut naik ke baris tabel di React | `ClickableRow` mengabaikan klik dari elemen yang tidak berada di dalam barisnya. |
| Dua tes E2E lama (device 0U, sambung cable di HP) sesekali melewati batas 5 detik saat banyak worker berjalan | Menjalankan spec lama yang menyentuh detail device | Lulus 8 dari 8 saat diulang; bukan akibat PR 9, dicatat di devlog untuk dipantau di CI. |

---

## 6. Pengujian

| Jenis | Alat | Jumlah baru di PR 9 | Yang dibuktikan |
|---|---|---|---|
| Unit | Vitest | 51 tes | BR-12 untuk setiap kombinasi keahlian dan kategori, teknisi nonaktif, Admin/Viewer; BR-16 per status; tenggat P2 dan P3 (baru, diubah, tidak diubah, tepat hari ini, WO terbuka); hapus BR-14; aktivasi P4; `resumeDue` (hari, minggu, bulan, tanggal 31, kabisat, lewat bertahun-tahun); skema form (kolom wajib, interval 1-365, checklist 1-30 item, teknisi kosong); kalimat MOD-06; `formatInterval`; checklist di audit; tinjauan preview: judul dan ringkasan panel dampak (jumlah langsung, jumlah per label). Di luar 51 itu, 4 kasus kalimat ringkasan panel tercatat di PR 7 dan 16 kasus pemeriksaan token untuk berkas baru tercatat di PR 1 (bukti testing mencatat tes di PR asal judulnya) |
| Integrasi | Vitest + database Neon | 49 tes | Kelima action plan: buat (satu audit beserta checklist), device Stok/Pensiun ditolak, device Maintenance diterima, BR-12 (tidak cocok, nonaktif, bukan Teknisi, Keduanya), tenggat lewat; ubah (item diganti, audit sebelum-sesudah, tanpa perubahan tanpa audit, device tetap, tenggat terkunci saat WO terbuka); nonaktifkan (WO terbuka tetap), aktifkan (tenggat dimajukan, device Pensiun ditolak); hapus (dengan dan tanpa WO); Teknisi, Viewer, dan tanpa login ditolak; panel dampak. Query daftar, cari, filter, urutan, detail, pilihan form, tab Maintenance; seed 19 plan; tinjauan preview: seed 35 device dan 61 cable dengan jalur A/B, panel dampak ups-01, ups-02, pdu-a01-a, pdu-a04-a, data menu baris device dan plan beserta hak aksesnya |
| E2E | Playwright (desktop + HP 375 px) | 9 skenario (18 run) | Dari tab Maintenance device: panel dampak, teknisi tersaring, checklist disusun, simpan, tampil di daftar dan tab; validasi form (device Stok tidak ditawarkan, checklist kosong, tenggat kemarin); ubah (Simpan nonaktif sebelum diubah, device tetap, tenggat terkunci); nonaktifkan, aktifkan, hapus, dan hapus ditolak untuk plan dengan WO; Viewer dan Teknisi hanya melihat; tinjauan preview: panel dampak ups-01 dengan data baru, menu baris di daftar device dan daftar plan, Viewer tanpa menu baris |

Video E2E skenario baru (`us-mp-01-...`, desktop dan HP) ada di [`docs/testing/e2e/`](../testing/e2e/). Bukti lengkap: [`docs/testing/README.md`](../testing/README.md).

---

## 7. Di mana kodenya

| Bagian | Berkas |
|---|---|
| Aturan murni | `src/domain/plan-rules.ts`, `plan-messages.ts`; `resumeDue` di `dates.ts`; checklist di `audit-diff.ts` |
| Skema form | `src/domain/schemas/plans.ts` |
| Server action | `src/server/actions/plans.ts` |
| Query | `src/server/queries/plans.ts` |
| Halaman | `src/app/(app)/maintenance-plans/` (daftar, `new`, `[id]`, `[id]/edit`, `load.ts`); `src/app/(app)/devices/[id]/page.tsx` (tab Maintenance) |
| Komponen | `src/components/sirama/plan-form.tsx`, `checklist-editor.tsx`, `plan-actions.tsx` (menu header dan baris), `plan-status.tsx`, `device-plans.tsx`, `wo-status-badge.tsx`; `device-actions.tsx` (menu header dan baris device); `impact-panel.tsx` dan `src/domain/chain-impact.ts`, `cable-messages.ts` (judul dan ringkasan panel); `src/components/ui/data-table-row.tsx` |
| Format | `formatInterval` di `src/lib/format.ts` |
| Data demo | `db/seed/plans.ts`; `db/seed/devices.ts` dan `cables.ts` (kelistrikan dua jalur) |
| Tes | `tests/unit/` (plan-rules, plan-messages, plan-schemas, dates, format, audit-diff), `tests/integration/plan-actions.test.ts`, `plan-queries.test.ts`, `seed.test.ts`, `tests/e2e/maintenance-plans.spec.ts`, `tests/e2e/fixtures/plans.ts` |

---

## 8. Kronologi pengerjaan

1. **Rencana** (plan mode): lima pertanyaan terbuka (P1-P5) dijelaskan ulang dengan contoh atas permintaan tim, lalu diputuskan lewat pilihan ganda; rencana di `plans/09-maintenance-plan.md`.
2. **Domain**: skema plan, aturan teknisi, tenggat, hapus, aktivasi, `resumeDue`, kalimat pesan; unit test.
3. **Server**: query daftar, detail, pilihan form, tab Maintenance; lima action plan dan action baca panel dampak.
4. **Komponen dan halaman**: editor checklist, form, detail dengan menu aksi, daftar, tab Maintenance di detail device.
5. **Data demo**: 19 plan dengan aturan yang sama dengan aplikasi.
6. **Tes integrasi dan E2E**, termasuk menjalankan ulang tes lama yang menyentuh detail device.
7. **Dokumen**: PRD v0.14, design.md v0.14, tech.md v0.11, wireframe 03 dan 05, penjelasan ini.
8. **Tinjauan preview**: panel dampak ups-01 membingungkan dan daftar device serta plan belum punya menu titik tiga. Kelistrikan data demo dipisah menjadi jalur A dan B, judul dan ringkasan panel diperjelas, menu baris ditambahkan (PRD v0.15, design.md v0.15, tech.md v0.12).

---

## 9. Cara mencoba sendiri

1. Buka aplikasi yang sudah berisi data demo PR 9 (lokal setelah `pnpm db:seed`, atau produksi setelah di-seed ulang), login sebagai Andi (Admin). Database preview disalin dari produksi sebelum seed ulang, jadi di preview daftar plan awalnya kosong dan kelistrikan masih data lama (langkah 9 hanya terlihat setelah seed).
2. **Maintenance → Maintenance plan**: 19 plan. "Cek fisik server srv-db-01" paling atas karena tenggatnya sudah lewat; plan `srv-old-01` (Nonaktif) paling bawah. Coba cari `tor-03` dan filter Nonaktif.
3. Buka **Inventaris → Device → srv-lms-02 → tab Maintenance**: masih kosong. Klik **Tambah maintenance plan**: device sudah terisi, panel dampak tampil.
4. Buka pilihan **Teknisi bawaan**: hanya Rina (device IT). Isi tenggat kemarin lalu Simpan: ditolak. Ganti tenggat, tambah dua item checklist, naikkan item terakhir, lalu Simpan: halaman detail plan terbuka.
5. Klik **Ubah**: device tampil sebagai teks tetap dan tombol Simpan nonaktif sampai ada perubahan.
6. Menu titik tiga → **Nonaktifkan**, lalu **Aktifkan**. Lalu **Hapus**: plan hilang dari daftar.
7. Buka plan **Cek fisik server srv-old-01** → Aktifkan: ditolak karena device berstatus Pensiun.
8. **Administrasi → Audit log**, Jenis objek **Maintenance plan**: semua perubahan tercatat; detailnya menampilkan checklist Sebelum/Sesudah.
9. **Inventaris → Device → ups-01 → tab Port & cable**: judul panel *"23 device terhubung ke ups-01: 4 langsung, 19 lewat device lain"*, ringkasan *"5 ikut mati dan 18 tetap menyala"*; `srv-backup-01` satu-satunya server yang ikut mati. Bandingkan dengan `ups-02`.
10. Di **daftar device** dan **daftar maintenance plan**, buka menu titik tiga di ujung baris: isinya sama dengan menu di halaman detail, dan setelah aksi tetap di daftar.
11. Login sebagai Rina (Teknisi) atau Sari (Viewer): daftar dan detail terbuka tanpa tombol Tambah, Ubah, atau menu titik tiga; `/maintenance-plans/new` menampilkan "Akses ditolak".

---

## 10. Pertanyaan yang mungkin diajukan dosen

**Apa bedanya maintenance plan dan work order?** Plan adalah aturan jadwal ("setiap 3 bulan"), WO adalah pekerjaan nyata pada satu tanggal ("cek baterai 11 Okt, dikerjakan Joko"). Satu plan menghasilkan banyak WO seiring waktu. Pemisahan ini mengikuti standar maintenance EN 13306 (preventif terjadwal).

**Kenapa WO belum muncul setelah plan dibuat?** Pembuatan WO otomatis adalah tugas cron harian di PR 11, dan halaman WO dibangun di PR 10. PR 9 menyiapkan aturan jadwalnya. Tabel "Work order yang dihasilkan" di detail plan sudah membaca tabel WO, sehingga langsung terisi setelah PR 10-11.

**Kenapa device plan tidak bisa diganti?** Setiap WO yang dihasilkan menunjuk device dan plan asalnya. Bila device plan diganti, riwayat WO lama tampak seolah dari device baru. Membuat plan baru untuk device lain menjaga riwayat tetap jujur.

**Bagaimana bila teknisi bawaan kemudian dinonaktifkan?** Plan tetap tersimpan. Saat Admin membuka form ubah, teknisi itu tampil dengan keterangan *"(tidak memenuhi syarat)"* dan Simpan ditolak sampai diganti atau dikosongkan. Cron PR 11 juga memeriksa ulang sebelum menugaskan.

**Apakah tanggal bisa meleset karena zona waktu?** Tenggat disimpan sebagai tanggal tanpa jam (`date`), dan "hari ini" selalu dihitung dalam WIB lewat satu fungsi (`todayWIB`). Unit test memeriksa batas hari, tanggal 31, dan tahun kabisat.

**Kenapa server di RK-A01 tetap menyala bila ups-01 dimatikan?** Setiap server punya dua power supply: PSU1 dari PDU-A (jalur ups-01) dan PSU2 dari PDU-B (jalur ups-02). Bila ups-01 mati, PSU2 masih mendapat listrik. Hanya `srv-backup-01` yang ikut mati karena PSU2-nya belum dicolok; inilah jenis temuan yang dicari impact analysis sebelum maintenance.

**Apakah aplikasi bisa menggambar diagram kelistrikan otomatis?** Bisa, datanya sudah ada (rantai yang sama dengan panel dampak). Fitur ini tercatat sebagai Could ("visual graf topologi") dan ditunda sampai semua Must selesai (PRD R5).

**Apa yang terjadi bila dua Admin mengubah plan yang sama bersamaan?** Baris plan dikunci selama transaksi; Admin kedua menunggu sampai yang pertama selesai, lalu aturannya diperiksa ulang dengan data terbaru. Setiap perubahan tercatat di audit log.
