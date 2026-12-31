# Penjelasan PR 10: Work order

Dokumen ini untuk tim (Haldrian, Calvin, Christian) agar bisa memahami dan menjelaskan PR 10 ke dosen. Detail teknis lengkap ada di [`plans/10-work-order.md`](../../plans/10-work-order.md), keputusan di [`docs/devlog.md`](../devlog.md) sesi 23, dan bukti testing di [`docs/testing/`](../testing/README.md) (baris bertanda **PR 10**).

---

## 1. Tujuan dalam satu kalimat

Setelah PR 10, **Admin bisa membuat work order (WO) korektif saat ada kerusakan, menugaskan teknisi yang keahliannya cocok, dan membatalkannya; teknisi bisa memulai, mencentang checklist, lalu menyelesaikan WO miliknya dari HP**, sementara semua peran melihat daftar WO, penanda Terlambat, dan detailnya.

Posisinya di rencana kerja (tech.md §15): PR 9 membuat maintenance plan (aturan jadwal), PR 10 membuat pekerjaan nyatanya (WO). WO preventif otomatis dari plan dibuat cron di PR 11, bersama lonceng notifikasi. Data demo PR 10 sudah berisi WO preventif "seolah-olah dibuat cron" agar semua tampilan langsung berisi.

---

## 2. Apa yang dibangun

| Bagian | Isi | Kode |
|---|---|---|
| **Daftar work order** (HAL-13) | Nomor, judul, device, jenis, teknisi, tenggat, status dengan lencana Terlambat; cari nomor/judul/device; filter status, jenis, teknisi (termasuk "Belum ada teknisi"), dan "Hanya yang terlambat"; WO terbuka paling atas | US-WO-05 AC1-AC2, US-WO-06 AC4 |
| **Form WO korektif** (HAL-14) | Judul, device, panel dampak, deskripsi masalah, tenggat, teknisi (opsional, tersaring keahlian), checklist (opsional); nomor WO otomatis | US-WO-02, US-WO-03 AC1-AC2, US-IMP-02 AC1-AC2 |
| **Detail work order** (HAL-15) | Status dan Terlambat, info device/lokasi/teknisi/tenggat, pemberitahuan belum ada teknisi, panel dampak ringkas, checklist pengerjaan, info asal WO | US-WO-04, US-WO-06, US-IMP-02 AC3 |
| **Checklist pengerjaan** (KOM-37) | Mulai pekerjaan → centang (tersimpan langsung) → catatan hasil → Selesaikan; tombol menempel di bawah layar HP | US-WO-04 AC2-AC4 |
| **Tugaskan atau ganti teknisi** (MOD-08) | Hanya teknisi aktif dengan keahlian cocok; teknisi baru menerima notifikasi di aplikasi | US-WO-03, US-NOTIF-01 AC1 (pencatatan) |
| **Batalkan WO** (MOD-07) | Alasan wajib; kalimat dampak (tenggat plan dihitung ulang, device kembali Aktif) | US-WO-04 AC1, AC7, AC8 |
| **Tugas saya** (HAL-03) | Kartu WO milik teknisi yang login: Terlambat, Hari ini, 7 hari ke depan, Nanti | US-WO-05 AC3 |
| **Tab Maintenance device** (HAL-10) | WO terbuka, plan aktif, riwayat WO, tombol "Buat WO korektif"; di HP blok "Tugas aktif" | US-WO-02 |
| **Tautan WO di detail plan** (HAL-18) | Nomor WO di tabel plan menjadi tautan ke HAL-15, dengan lencana Terlambat | US-WO-06 AC2 |
| **Panel dampak: jalur cadangan sedang Maintenance** (KOM-36) | Label ketiga bila jalur cadangan device melewati device yang sedang dikerjakan | US-IMP-03 (keputusan P1) |
| **Audit WO** | Buat, mulai, centang, selesai, batal, ganti teknisi tercatat; detail audit memperlihatkan progres checklist | US-AUD-01 (keputusan P4) |
| **Data demo** | 16 WO (7 terbuka, 9 riwayat) dan plan "Cek baterai ups-02" (20 plan) | PRD Lampiran A, keputusan 52 |

---

## 3. Cara kerjanya

### Istilah yang dipakai

| Istilah | Arti |
|---|---|
| **WO preventif** | Pekerjaan terjadwal dari maintenance plan (misalnya cek baterai UPS setiap 3 bulan). Dibuat Sistem, bukan Admin |
| **WO korektif** | Pekerjaan perbaikan saat ada kerusakan (misalnya disk storage mau rusak). Dibuat Admin lewat form |
| **Status WO** | Terjadwal → Dikerjakan → Selesai. Terjadwal atau Dikerjakan bisa Dibatalkan oleh Admin |
| **Terlambat** | Bukan status, melainkan penanda: tenggat sudah lewat dan WO belum Selesai/Dibatalkan (BR-10) |
| **WO terbuka** | Terjadwal atau Dikerjakan |

### Alur status dan siapa yang boleh

```
             Mulai pekerjaan                Selesaikan pekerjaan
Terjadwal ───────────────────► Dikerjakan ───────────────────────► Selesai
   │      (ada teknisi, teknisi    │      (semua item dicentang
   │       masih memenuhi BR-12,   │       dan catatan hasil terisi)
   │       device Aktif)           │
   └──────────── Batalkan (Admin, alasan wajib) ──────────────────► Dibatalkan
```

- **Admin** membuat, menugaskan, membatalkan, dan boleh mengerjakan WO mana pun (misalnya saat teknisi berhalangan).
- **Teknisi** hanya boleh memulai, mencentang, dan menyelesaikan WO yang ditugaskan kepadanya. Teknisi lain membuka halaman yang sama tanpa tombol.
- **Viewer** hanya melihat.

Pengecekan hak akses dilakukan **di server**, pada baris WO yang sedang dikunci. Menyembunyikan tombol hanya pelengkap: Teknisi yang memanggil action langsung (misalnya lewat alat developer browser) tetap ditolak (US-WO-04 AC6, ada tes integrasinya).

### Status device Maintenance tidak disimpan

Device tampil "Maintenance" selama ada WO Dikerjakan untuknya (BR-11). Status ini **dihitung**, tidak disimpan (keputusan T14 sejak PR 3). Akibatnya:

- Mulai WO cukup mengubah status WO; device otomatis tampil Maintenance di semua halaman.
- Device dengan dua WO Dikerjakan tetap Maintenance sampai keduanya selesai (US-WO-04 AC5), tanpa kode tambahan.
- Selama device Maintenance, statusnya tidak bisa dipindah ke Stok/Pensiun (US-DEV-03 AC5). Ada tes yang memulai WO lalu mencoba memindahkan device-nya.

### Tenggat plan dihitung ulang saat WO preventif ditutup (BR-09)

Saat WO preventif Selesai **atau Dibatalkan**, tenggat berikutnya plan = **tenggat WO + interval**, bukan tanggal selesai. Contoh: WO cek baterai ups-01 bertenggat 11 Okt, dikerjakan terlambat 14 Okt; tenggat berikutnya tetap 11 Jan, sehingga irama jadwal tidak bergeser. Perubahan plan ini ikut tercatat di audit dengan pelaku yang menutup WO.

### Terlambat dihitung saat ditampilkan (BR-10)

Tidak ada program yang mengubah status menjadi "Terlambat" setiap tengah malam. Setiap halaman membandingkan tenggat dengan tanggal hari ini (WIB) saat dibuka. Karena itu WO bisa Dikerjakan **sekaligus** Terlambat (contohnya WO-0010 srv-db-01 di data demo), dan hasilnya selalu benar.

### Panel dampak: jalur cadangan yang sedang Maintenance (keputusan P1)

Sejak PR 9 panel dampak ups-01 menulis *"5 ikut mati dan 18 tetap menyala lewat jalur cadangan"*, karena setiap device punya PSU2 dari jalur ups-02. Tetapi bagaimana bila ups-02 sendiri sedang dikerjakan (ada WO Dikerjakan)? Panel lama tetap menulis "tetap menyala", padahal jalur cadangannya sedang dalam perbaikan.

PR 10 menambah label ketiga **"Jalur cadangan sedang Maintenance"**:

```
Bila ups-01 dimatikan: 5 ikut mati dan 18 jalur cadangannya sedang Maintenance (ups-02, WO-0017).
```

Cara kerjanya: penelusuran dijalankan dua kali, sekali seperti biasa, sekali dengan device yang sedang Maintenance dianggap ikut mati. Device yang "tetap menyala" di penelusuran pertama tetapi "ikut mati" di penelusuran kedua diberi label baru, beserta device dan nomor WO penyebabnya. Device Maintenance **tidak** langsung dianggap mati, karena tidak semua pekerjaan mematikan device (cek fisik server srv-db-01 tidak mematikan server). Di data demo hanya srv-db-01 yang Maintenance, dan ia tidak menjadi jalur cadangan siapa pun, jadi panel demo tidak berubah; tes integrasi membuat WO Dikerjakan pada ups-02 untuk membuktikan labelnya.

### Centang checklist dikirim berurutan

Setiap centang langsung tersimpan ke server (design.md KOM-37). Supaya centang cepat beruntun tidak tertukar urutannya, browser mengirimnya satu per satu, dan tombol Selesaikan menunggu sampai semua centang tersimpan. Bila server menolak (misalnya WO baru saja dibatalkan Admin), centang itu kembali ke keadaan semula dengan pesan.

### Server action: pola yang sama, ditambah kunci baris

```
Admin atau Teknisi? → validasi Zod → transaksi {
    kunci device (FOR SHARE) → kunci WO (FOR UPDATE) → kunci plan (FOR UPDATE, bila BR-09)
    → cek hak mengerjakan (canWorkOn) dan aturan (BR-12, BR-16, transisi)
    → simpan → notifikasi (bila menugaskan) → tulis audit
} → muat ulang halaman WO, Tugas saya, device, rack, dan plan
```

Kunci WO membuat dua orang yang menekan Mulai bersamaan bergiliran; yang kedua melihat WO sudah Dikerjakan dan ditolak. Urutan kunci (device → WO → plan) sama dengan pindah status device, agar dua transaksi tidak saling menunggu selamanya (deadlock).

---

## 4. Keputusan yang diambil dan alasannya

Enam pertanyaan terbuka diputuskan tim lewat pilihan ganda; semuanya memilih rekomendasi (A).

| Keputusan | Alasan |
|---|---|
| Label "Jalur cadangan sedang Maintenance" (P1, PRD keputusan 51) | Jujur: tidak mengklaim device pasti mati, tetapi Admin tahu device mana yang berisiko dan sebabnya |
| 16 WO demo dan plan `ups-02` (P2, PRD keputusan 52) | Semua tampilan WO langsung berisi saat demo; riwayat setiap plan memenuhi BR-08, BR-09, dan BR-18 seperti buatan cron sungguhan. Kedua UPS sama-sama dicek baterainya, dengan tenggat berjauhan karena kedua jalur daya tidak boleh di-maintenance bersamaan |
| Notifikasi penugasan dicatat sekarang (P3) | US-WO-03 AC3 Must. Hanya di dalam aplikasi (lonceng dan halaman Notifikasi di PR 11); email masih fitur Could |
| Audit untuk setiap centang (P4) | Riwayat pengerjaan lengkap; detail audit memperlihatkan progres checklist `[x]`/`[ ]` |
| Aturan kecil WO (P5, PRD keputusan 53) | Tenggat korektif tidak sebelum hari ini; WO tidak dapat diubah kecuali teknisinya (lihat di bawah); teknisi tidak dapat dikosongkan; Mulai memeriksa ulang BR-12 dan status device; centang hanya saat Dikerjakan |
| Teks dan tampilan baru (P6) | Ditulis di design.md v0.16: teks HAL-13, HAL-14, HAL-15, HAL-03, MOD-07, MOD-08, lencana Terlambat |
| Ikon lencana Terlambat `triangle-alert` | design.md §4 sudah menetapkan satu makna satu ikon; usulan `clock-alert` di rencana dikoreksi saat Build |
| Tanpa migrasi dan tanpa paket baru | Tabel WO, checklist, notifikasi, counter nomor WO, indeks unik BR-08, dan CHECK BR-17 sudah dibuat di PR 3; Textarea dibuat dari pola komponen yang ada |

**Kenapa WO tidak dapat diubah setelah dibuat?** Tidak ada user story dan halaman ubah WO di PRD dan design.md. WO preventif adalah salinan maintenance plan, checklist mungkin sedang dicentang teknisi, dan tenggat yang bisa dimundurkan akan menyembunyikan penanda Terlambat (BR-10). Yang boleh diubah hanya teknisi (diminta US-WO-03 AC3). Bila ada salah isi: batalkan dengan alasan, lalu buat WO baru.

---

## 5. Masalah yang ditemukan dan cara mengatasinya

| Masalah | Cara ditemukan | Penyelesaian |
|---|---|---|
| Lint menolak `setState` di dalam `useEffect` pada checklist | `pnpm lint` | Centang optimistis disimpan sebagai daftar "perubahan yang belum terbaca ulang" di atas data server, tanpa effect. |
| "Selesaikan" bisa terkirim sebelum centang terakhir tersimpan | Pembacaan ulang kode checklist | Centang dikirim berurutan dan tombol Selesaikan menunggu semua centang tersimpan. |
| Tenggat plan PR 9 tidak bisa dicapai tepat dengan BR-09 di akhir bulan (31 Mei - 3 bulan = 28 Feb, + 3 bulan = 28 Mei) | Menyusun riwayat WO demo | Riwayat dihitung maju dari tenggat WO tertua; tenggat plan boleh bergeser paling banyak 3 hari (srv-db-01 ke arah lebih awal agar WO-0010 tetap Terlambat). Tes seed memeriksa toleransinya. |
| Tes lama yang menghitung data demo berubah (Maintenance, WO terbuka, jumlah plan) | Suite integrasi penuh | Angka di tes diperbarui bersama data demo, sesuai aturan CLAUDE.md. |
| Judul kelompok Tugas saya belum menyebut jumlahnya (rencana P6) | Menjalankan spec E2E baru | Judul menjadi *"Hari ini (1)"*; E2E memeriksanya. |
| Tes lama E2E pencarian mengharapkan srv-db-01 Aktif | Membaca tes yang menyebut srv-db-01 | srv-db-01 kini Maintenance (WO-0010 demo); tes diperbarui. |
| Pembersihan data uji E2E gagal bila WO uji punya notifikasi | Membaca foreign key `notifications.work_order_id` (RESTRICT) | `removeDeviceTestData` menghapus notifikasi WO uji lebih dulu. |

---

## 6. Pengujian

| Jenis | Alat | Jumlah baru di PR 10 | Yang dibuktikan |
|---|---|---|---|
| Unit | Vitest | 91 tes | Tabel transisi; `canWorkOn` per peran; Mulai ditolak (tanpa teknisi, teknisi nonaktif, keahlian tidak cocok, device Stok/Pensiun); kekurangan Selesai; BR-09 (hari, minggu, bulan, tanggal 31); BR-10 tepat di hari tenggat; kelompok Tugas saya; skema form (kolom wajib, tenggat kemarin, checklist kosong boleh, batas); kalimat MOD-07, MOD-08, toast; label jalur cadangan Maintenance di panel dampak; WO di audit |
| Integrasi | Vitest + database Neon | 66 tes | Buat WO (nomor berurutan, satu audit, notifikasi), BR-12, BR-16; tugaskan dan ganti teknisi; Mulai (device Maintenance, dua orang bersamaan); centang; Selesai dan BR-09; batal dan BR-09 walau plan nonaktif; Teknisi lain, Viewer, tanpa login ditolak (AC6); dua WO Dikerjakan (AC5); pindah status device ditolak saat Dikerjakan; query daftar, filter, Terlambat, detail, Tugas saya, tab device; seed 16 WO; panel dampak dengan ups-02 Maintenance |
| E2E | Playwright (desktop + HP 375 px) | 6 skenario (12 run) | Buat WO korektif dari tab device dengan panel dampak dan teknisi tersaring; validasi form; Rina dari Tugas saya: Mulai, device Maintenance, centang, Selesaikan menunggu catatan, device kembali Aktif; Admin menugaskan teknisi lalu membatalkan; Joko dan Sari tanpa tombol; filter terlambat dan kelompok Tugas saya dari data demo |

Video E2E skenario baru (`us-wo-...`, desktop dan HP) ada di [`docs/testing/e2e/`](../testing/e2e/). Bukti lengkap: [`docs/testing/README.md`](../testing/README.md).

---

## 7. Di mana kodenya

| Bagian | Berkas |
|---|---|
| Aturan murni | `src/domain/work-order-rules.ts`, `work-order-messages.ts`; `chain-impact.ts` dan `cable-messages.ts` (label P1); `audit-diff.ts` (tautan WO) |
| Skema form | `src/domain/schemas/work-orders.ts` |
| Server action | `src/server/actions/work-orders.ts`; `src/server/notifications.ts`; `nextWoNumbers` di `src/server/counters.ts` |
| Query | `src/server/queries/work-orders.ts`; `cables.ts` (device Maintenance untuk panel dampak); `audit.ts` (nama WO) |
| Halaman | `src/app/(app)/work-orders/` (daftar, `new`, `[id]`, `load.ts`); `my-tasks/page.tsx`; `devices/[id]/page.tsx` (tab Maintenance, tugas aktif HP); `maintenance-plans/[id]/page.tsx` (tautan WO) |
| Komponen | `src/components/sirama/wo-form.tsx`, `wo-checklist.tsx`, `wo-actions.tsx` (MOD-07, MOD-08), `wo-card.tsx`, `wo-origin.tsx`, `overdue-badge.tsx`, `device-work-orders.tsx`, `impact-panel.tsx` (versi ringkas); `src/components/ui/textarea.tsx`; `form-dialog.tsx` (label tombol batal) |
| Data demo | `db/seed/work-orders.ts`; `db/seed/plans.ts` (plan ups-02) |
| Tes | `tests/unit/` (work-order-rules, work-order-messages, work-order-schemas, chain-impact, cable-messages, audit-diff), `tests/integration/work-order-actions.test.ts`, `work-order-queries.test.ts`, `seed.test.ts`, `cable-queries.test.ts`, `tests/e2e/work-orders.spec.ts`, `tests/e2e/fixtures/work-orders.ts` |

---

## 8. Kronologi pengerjaan

1. **Rencana** (plan mode): enam pertanyaan (P1-P6) diputuskan lewat pilihan ganda; tim bertanya tentang tujuan notifikasi, progres checklist, dan alasan WO tidak dapat diubah; jawabannya dicatat di rencana.
2. **Domain**: aturan WO, kalimat pesan, skema form, label jalur cadangan Maintenance; unit test.
3. **Server**: query daftar, detail, Tugas saya, tab device; action buat, tugaskan, mulai, centang, selesai, batal; notifikasi penugasan.
4. **Komponen dan halaman**: HAL-13, HAL-14, HAL-15 dengan KOM-37, MOD-07, MOD-08, HAL-03, tab Maintenance HAL-10, tautan WO di HAL-18.
5. **Data demo**: 16 WO dan plan ups-02 dengan aturan yang sama dengan aplikasi.
6. **Tes integrasi dan E2E**, termasuk memperbarui tes lama yang menghitung data demo.
7. **Dokumen**: PRD v0.16, design.md v0.16, tech.md v0.13, penjelasan ini.

---

## 9. Cara mencoba sendiri

1. Buka aplikasi yang sudah berisi data demo PR 10 (lokal setelah `pnpm db:seed`). Database preview disalin dari produksi (data demo PR 9, tanpa WO), jadi di preview daftar WO awalnya kosong sampai preview di-seed.
2. Login sebagai Andi (Admin). **Maintenance → Work order**: 16 WO. WO-0010 (srv-db-01) paling atas, Dikerjakan dan Terlambat. Coba filter **Hanya yang terlambat** dan **Teknisi: Belum ada teknisi** (WO-0012 crac-01).
3. Buka **Inventaris → Device → srv-lms-02 → tab Maintenance** → **Buat WO korektif**: device terisi, panel dampak tampil. Buka pilihan Teknisi: hanya Rina (device IT). Tambah dua item checklist, Simpan: toast *"WO-0017 tersimpan"*, halaman detail terbuka.
4. Buka WO-0012: pemberitahuan belum ada teknisi, tombol Mulai nonaktif. **Tugaskan teknisi** → hanya Joko (CRAC kategori Fasilitas).
5. Logout, login sebagai Rina (Teknisi): **Tugas saya** berkelompok Terlambat, Hari ini, 7 hari ke depan. Buka WO-0017 → **Mulai pekerjaan** → srv-lms-02 tampil Maintenance. Centang semua item: Selesaikan masih nonaktif sampai catatan hasil diisi. Selesaikan: device kembali Aktif.
6. Login sebagai Joko: buka WO milik Rina, tanpa tombol Mulai. Login sebagai Sari (Viewer): daftar dan detail terbuka tanpa tombol; `/work-orders/new` menampilkan "Akses ditolak".
7. Kembali sebagai Andi: buka WO-0013 (preventif sw-tor-01) → **Batalkan**: kalimat dampak menyebut tenggat berikutnya plan. Isi alasan, Batalkan WO; buka plan "Update firmware sw-tor-01": tenggat berikutnya bergeser 6 bulan.
8. **Administrasi → Audit log**, Jenis objek **Work order**: buat, mulai, centang, selesai, batal tercatat; detailnya memperlihatkan checklist `[x]`/`[ ]` Sebelum/Sesudah.

---

## 10. Pertanyaan yang mungkin diajukan dosen

**Kenapa "Terlambat" bukan status?** Terlambat bukan tahap kerja: WO bisa sedang Dikerjakan sekaligus Terlambat. Dihitung dari tenggat dan tanggal hari ini saat halaman dibuka, sehingga selalu akurat tanpa program yang mengubah status setiap tengah malam (BR-10).

**Bagaimana aplikasi mencegah teknisi mengerjakan WO orang lain?** Tombolnya disembunyikan, tetapi yang menentukan adalah server: setiap action Mulai, centang, dan Selesai mengunci baris WO lalu memeriksa apakah teknisi yang login sama dengan teknisi WO. Tes integrasi memanggil action langsung sebagai Joko untuk WO Rina dan memastikan ditolak.

**Kenapa status device Maintenance tidak disimpan di tabel device?** Bila disimpan, setiap Mulai, Selesai, dan Batal harus ikut mengubah device, dan dua WO Dikerjakan pada device yang sama mudah membuat data tidak sinkron. Dengan dihitung dari WO Dikerjakan, aturan BR-11 selalu benar.

**Kenapa tenggat berikutnya dari tenggat WO, bukan tanggal selesai?** Agar jadwal tidak terus mundur. Bila setiap pekerjaan terlambat 3 hari dan jadwal dihitung dari tanggal selesai, dalam setahun jadwal bergeser hampir dua minggu (BR-09, US-WO-04 AC7).

**Bagaimana bila dua orang menekan Mulai bersamaan?** Baris WO dikunci selama transaksi. Yang kedua menunggu, lalu melihat WO sudah Dikerjakan dan ditolak dengan pesan. Nomor WO juga dibuat dari counter di dalam transaksi, jadi tidak pernah ganda (BR-15).

**Notifikasinya dikirim ke mana?** Ke dalam aplikasi saja: tercatat di tabel notifikasi saat WO ditugaskan, dan tampil di lonceng serta halaman Notifikasi yang dibangun di PR 11. Email adalah fitur Could.

**Kenapa WO tidak bisa diubah?** Lihat bagian 4: WO adalah catatan pekerjaan; mengubah tenggat atau checklist setelah dikerjakan akan mengaburkan riwayat dan penanda Terlambat. Salah isi diselesaikan dengan membatalkan (alasan tercatat) lalu membuat WO baru.
