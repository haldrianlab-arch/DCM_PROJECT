# Penjelasan PR 11: Cron dan notifikasi

Dokumen ini untuk tim (Haldrian, Calvin, Christian) agar bisa memahami dan menjelaskan PR 11 ke dosen. Detail teknis lengkap ada di [`plans/11-cron-notifikasi.md`](../../plans/11-cron-notifikasi.md), keputusan di [`docs/devlog.md`](../devlog.md) sesi 25, dan bukti testing di [`docs/testing/`](../testing/README.md) (baris bertanda **PR 11**).

---

## 1. Tujuan dalam satu kalimat

Setelah PR 11, **aplikasi membuat WO preventif sendiri setiap pagi dari maintenance plan, mengingatkan teknisi saat tenggat dekat, memberi tahu Admin tentang WO tanpa teknisi dan WO terlambat, dan menampilkan semuanya di lonceng dan halaman Notifikasi**. Dengan PR ini rilis R2 (maintenance) lengkap.

Posisinya di rencana kerja (tech.md §15): PR 9 membuat maintenance plan (aturan jadwal), PR 10 membuat WO dan mencatat notifikasi penugasan, PR 11 menjalankan jadwalnya secara otomatis dan menampilkan notifikasi.

---

## 2. Apa yang dibangun

| Bagian | Isi | Kode |
|---|---|---|
| **Jadwal otomatis harian** (cron) | Setiap pagi 07.00-07.59 WIB: WO preventif untuk plan yang tenggatnya 7 hari lagi atau kurang, lalu tiga jenis notifikasi; hasilnya dicatat di `cron_runs` | US-WO-01 AC1-AC5, BR-18, NFR-06 |
| **Tombol "Jalankan jadwal otomatis"** (HAL-13, Admin) | Menjalankan aturan yang sama saat itu juga; toast ringkasan; keterangan eksekusi terakhir di bawah judul, peringatan bila gagal | keputusan P2 |
| **Pengingat tenggat** | Ke teknisi WO saat tenggat tinggal 3 hari atau kurang, termasuk yang sudah lewat | US-NOTIF-01 AC2 (P4) |
| **Notifikasi Admin** | "WO-xxxx belum punya teknisi" untuk setiap WO preventif Terjadwal tanpa teknisi; "WO-xxxx terlambat sejak ..." | US-NOTIF-02 AC1-AC2 (P3) |
| **Lonceng** (KOM-30, desktop) | Angka belum dibaca, 5 notifikasi terbaru, "Lihat semua" | US-NOTIF-03 AC1 |
| **Angka di bar bawah HP** (KOM-28) | Angka yang sama di tombol Notifikasi | US-NOTIF-03 AC1 |
| **Halaman Notifikasi** (HAL-05) | Daftar 25 per halaman, belum dibaca ditandai titik dan teks tebal, waktu relatif, "Tandai semua sudah dibaca" | US-NOTIF-03 AC2 |
| **Klik notifikasi** | Membuka WO dan menandai sudah dibaca; notifikasi "belum punya teknisi" langsung membuka MOD-08 | US-NOTIF-03 AC2 |
| **Hak akses** | Setiap user hanya membaca dan menandai notifikasinya sendiri; Viewer tanpa lonceng dan halaman ditolak | US-NOTIF-03 AC3, PRD §5 |
| **Data demo** | Seed menjalankan jadwal otomatis sekali: 6 notifikasi belum dibaca untuk Andi, Joko, dan Rina | PRD Lampiran A, keputusan 55 |

---

## 3. Cara kerjanya

### Istilah yang dipakai

| Istilah | Arti |
|---|---|
| **Cron** | Program yang dijalankan otomatis menurut jadwal. Di aplikasi disebut "Jadwal otomatis" (design.md §6.6) |
| **Vercel Cron Jobs** | Fitur Vercel yang memanggil alamat `/api/cron/daily` setiap hari pukul 00.00 UTC (07.00 WIB). Hanya berjalan di produksi |
| **Idempoten** | Dijalankan berkali-kali hasilnya sama dengan sekali: tidak ada WO atau notifikasi ganda |
| **`cron_runs`** | Tabel riwayat setiap eksekusi: kapan mulai dan selesai, berhasil atau tidak, jumlah WO dan notifikasi, siapa pemicunya |

### Satu fungsi untuk empat pemicu

Semua aturan ada di satu fungsi, `runDailyCron` (`src/server/cron/daily.ts`). Fungsi ini dipanggil dari empat tempat:

| Pemicu | Dari | Kapan |
|---|---|---|
| `schedule` | Vercel Cron Jobs lewat route `/api/cron/daily` | Setiap pagi di produksi |
| `manual` | Tombol "Jalankan jadwal otomatis" (Admin) | Saat demo, di preview, atau bila jadwal pagi terlambat |
| `seed` | `pnpm db:seed` | Sekali di akhir seed, agar data demo punya notifikasi |
| `test` | Tes integrasi | Dengan tanggal tetap |

Karena fungsinya sama, apa yang diuji di tes dan dicoba lewat tombol sama dengan yang berjalan di produksi. "Hari ini" dihitung pemanggil dalam WIB (`todayWIB`), lalu diberikan ke fungsi sebagai parameter (BR-13), sehingga tes bisa memakai tanggal apa pun.

### Lima langkah setiap eksekusi

1. **Catat mulai** di `cron_runs`.
2. **Buat WO preventif.** Cari plan aktif dengan tenggat berikutnya 7 hari lagi atau kurang dan tanpa WO terbuka. Untuk setiap plan, dalam satu transaksi: kunci device dan plan, periksa ulang syaratnya, lalu buat WO (nomor dari counter, judul dan checklist disalin dari plan, tenggat = tenggat plan, teknisi bawaan bila masih memenuhi BR-12). Audit ditulis dengan pelaku "Sistem". Teknisi bawaan langsung menerima notifikasi penugasan.
3. **WO tanpa teknisi:** setiap WO preventif Terjadwal yang belum punya teknisi → notifikasi ke semua Admin aktif.
4. **Pengingat:** setiap WO terbuka dengan tenggat 3 hari lagi atau kurang → notifikasi ke teknisinya.
5. **Terlambat:** setiap WO terbuka yang tenggatnya sudah lewat → notifikasi ke semua Admin aktif.

Terakhir, baris `cron_runs` diperbarui dengan waktu selesai, berhasil atau tidak, dan ringkasan jumlah.

### Kenapa "7 hari atau kurang", bukan "tepat 7 hari"

Bila aturan berbunyi "tepat 7 hari", hari ketika cron gagal berjalan (misalnya Vercel sedang gangguan) membuat plan itu terlewat selamanya. Dengan "7 hari atau kurang", eksekusi keesokan harinya tetap menemukan plan itu dan membuat WO-nya (US-WO-01 AC4). Agar tidak ganda, plan yang sudah punya WO terbuka dilewati (BR-08, AC3).

### Kenapa tidak ada WO atau notifikasi ganda

Ada tiga lapis pengaman:

| Lapis | Cara kerja |
|---|---|
| Pemeriksaan di awal | Plan yang sudah punya WO terbuka tidak masuk daftar |
| Kunci baris | Bila Vercel dan tombol Admin berjalan bersamaan, keduanya bergiliran pada kunci plan. Yang kedua memeriksa ulang di dalam kunci, melihat WO sudah ada, lalu melewati plan itu |
| Indeks unik di database | `work_orders_one_open_per_plan` menolak WO terbuka kedua untuk plan yang sama; `notifications_once_per_wo` menolak notifikasi jenis yang sama dua kali untuk WO dan penerima yang sama. Notifikasi ditulis dengan `ON CONFLICT DO NOTHING`, jadi yang sudah ada dilewati tanpa galat |

Penugasan dikecualikan dari indeks unik karena teknisi bisa ditugaskan lagi ke WO yang sama setelah diganti.

### Kegagalan tidak diam-diam

Satu plan yang gagal (misalnya device-nya dihapus di tengah jalan) tidak membatalkan plan lain. Pesannya masuk ringkasan, `ok` bernilai `false`, route menjawab 500 (tampil merah di log Vercel), dan HAL-13 menampilkan peringatan *"Jadwal otomatis terakhir gagal ... Jalankan lagi; WO dan notifikasi tidak akan ganda."* Karena idempoten, menjalankan ulang aman.

### Notifikasi hanya menyimpan jenis dan WO

Tabel `notifications` tidak menyimpan kalimat. Kalimat dibentuk saat ditampilkan dari data WO (`notificationText` di `src/domain/notification-messages.ts`). Jumlah hari di pengingat dihitung dari tanggal notifikasi dibuat, bukan dari hari ini, agar kalimat lama tidak berubah sendiri. Contoh: notifikasi yang dibuat tiga hari sebelum tenggat tetap berbunyi "tinggal 3 hari".

| Jenis | Penerima | Kalimat |
|---|---|---|
| Penugasan | Teknisi | *"WO-0017 ditugaskan kepada Anda: Cek fisik server srv-lms-02"* |
| Pengingat | Teknisi | *"Tenggat WO-0011 tinggal 2 hari (11 Okt 2026)"*, *"... hari ini (...)"*, *"... sudah lewat (...)"* |
| WO tanpa teknisi | Semua Admin aktif | *"WO-0012 belum punya teknisi: Bersihkan filter crac-01"* |
| WO terlambat | Semua Admin aktif | *"WO-0010 terlambat sejak 6 Okt 2026"* |

### Lonceng dan angka belum dibaca

Angka awal diambil di server saat layout dirender. Layout Next.js tidak dirender ulang saat pindah halaman, jadi angka diambil ulang setiap halaman berganti dan saat lonceng dibuka, tanpa polling berkala. Satu context dipakai bersama oleh lonceng (desktop) dan bar bawah (HP), sehingga keduanya selalu sama.

Saat notifikasi diklik, server menandai `read_at` hanya bila notifikasi itu milik user yang login (`WHERE id = ? AND user_id = saya`). Id notifikasi orang lain yang dikirim langsung ke server menjawab "tidak ditemukan" (AC3).

---

## 4. Keputusan yang diambil dan alasannya

Enam pertanyaan terbuka diputuskan tim; P1-P5 memilih rekomendasi (A), P6 diubah tim agar preview juga di-seed.

| Keputusan | Alasan |
|---|---|
| Tetap Vercel Cron Jobs, bukan Vercel Schedules (P1) | Schedules masih beta publik; Cron Jobs stabil dan sudah terdaftar sejak PR 1. Pindah ke Schedules setelah GA cukup mengubah `vercel.json` |
| Tombol di HAL-13 Work order (P2) | WO baru langsung tampil di tabel yang sama; satu tempat untuk demo dan untuk mengecek apakah jadwal pagi sudah berjalan. Tanpa dialog konfirmasi karena idempoten |
| Notifikasi untuk setiap WO preventif tanpa teknisi (P3, PRD keputusan 54) | WO-0012 demo dan WO yang teknisi bawaannya tidak lagi memenuhi BR-12 ikut terlapor; tetap sekali per WO per Admin |
| Pengingat juga untuk tenggat yang sudah lewat (P4) | Teknisi selalu diingatkan paling sedikit sekali, termasuk saat baru ditugaskan setelah tenggat lewat atau cron sempat mati |
| Seed menjalankan cron sekali (P5, PRD keputusan 55) | Data demo notifikasi dihasilkan aturan yang sama dengan produksi, tanpa logika seed kedua |
| Seed dev, preview, dan produksi (P6) | Preview di-seed agar berisi data demo baru dengan tanggal segar; produksi di-seed ulang setelah merge |
| Batas 7 dan 3 hari tetap, tidak diatur user | BR-18 sudah diputuskan di PRD; pengaturan per plan butuh halaman tambahan di luar kebutuhan Must. Angkanya ditulis sekali (`PREVENTIVE_LEAD_DAYS`, `REMINDER_DAYS`) |
| Teknisi bawaan yang tidak memenuhi BR-12 tidak dipasang | WO tidak boleh ditugaskan ke teknisi nonaktif atau berkeahlian lain; WO dibuat tanpa teknisi sehingga Admin diberi tahu |
| Pelaku audit "Sistem" walau dipicu tombol | Yang membuat WO adalah aturan jadwal (US-WO-06 AC2 "Dibuat oleh: Sistem"); siapa yang menekan tombol dicatat di `cron_runs` |
| Membaca notifikasi tidak diaudit | Notifikasi bukan entitas di audit log (US-AUD-01) |
| Tanpa migrasi dan tanpa paket baru | Tabel `notifications`, `cron_runs`, indeks unik, dan enum sudah ada sejak PR 3 |

**Batasan yang disadari:** notifikasi lama tidak dihapus otomatis (jumlahnya kecil untuk satu ruang server kampus). Angka lonceng tidak bertambah sendiri saat halaman dibiarkan terbuka; bertambah saat pindah halaman atau lonceng dibuka.

---

## 5. Masalah yang ditemukan dan cara mengatasinya

| Masalah | Cara ditemukan | Penyelesaian |
|---|---|---|
| `Intl.RelativeTimeFormat("id")` menulis *"3 jam yang lalu"*, sedangkan design.md §6.5 *"3 jam lalu"* | Unit test `formatRelative` | Kalimat ditulis sendiri di `lib/format.ts` (baru saja, menit, jam, hari, lalu tanggal) |
| Rencana menyebut Notice merah untuk eksekusi gagal, padahal KOM Notice hanya punya varian info dan peringatan | Membangun HAL-13 | Memakai varian peringatan; design.md v0.17 diperbarui |
| Ikon tambahan di tombol (calendar-clock, check-check) melanggar "satu makna satu ikon" (design.md §4.5) | Membaca ulang daftar ikon | Kedua tombol tanpa ikon |
| Tes seed lama mengharapkan notifikasi kosong | Menjalankan `seed.test.ts` | Ringkasan seed kini berisi 6 notifikasi; tes baru memeriksa keenamnya dan satu baris `cron_runs` |
| Pembersihan user uji E2E gagal: cron memberi notifikasi ke semua Admin, termasuk Admin uji, dan foreign key notifikasi menahan user | Membaca foreign key `notifications.user_id` (RESTRICT) | `removeUserTestData` menghapus notifikasi user uji lebih dulu |
| Tes E2E desktop dan HP berjalan bersamaan dan sama-sama menekan tombol jadwal otomatis | Menjalankan spec E2E baru | Setiap worker memakai Admin, Teknisi, device, dan plan uji sendiri; tes tidak mengandalkan jumlah WO di toast karena worker lain bisa lebih dulu membuat WO yang sama (tetap satu WO) |
| Nama dropdown lonceng di pembaca layar tertimpa label tombolnya | E2E mencari menu "Notifikasi terbaru" tidak menemukannya | Label tambahan dihapus; menu memakai nama dari tombol ("Notifikasi, 2 belum dibaca") |
| Tes lama bar bawah HP (`auth.spec`) gagal di CI: tombol Notifikasi kini berisi angka belum dibaca, dan nama untuk pembaca layar terbaca *"Notifikasi , 2 belum dibaca"* (spasi sebelum koma) | CI push pertama | Tautan Notifikasi diberi `aria-label` yang sama dengan lonceng (*"Notifikasi, 2 belum dibaca"*); tes membandingkan nama aksesibel, bukan teks mentah |
| E2E HP: menekan Notifikasi tepat setelah mengetik di kolom cari kembali ke daftar WO | CI push pertama | Pencarian mengubah URL sekitar 300 ms setelah mengetik dan menimpa perpindahan halaman; tes menunggu URL pencarian terbentuk dulu |
| `woSnapshot` (snapshot audit WO) dibutuhkan action dan cron | Menulis cron | Dipindah ke `src/server/work-orders.ts`, dipakai keduanya |
| Satu tes `users.spec` gagal sekali saat empat spec berjalan bersamaan di laptop (halaman Ubah user baru dikompilasi server dev) | Menjalankan spec E2E yang terdampak bersamaan | Lulus 12 dari 12 saat diulang sendiri; penyebabnya kompilasi pertama di laptop, bukan kode aplikasi |

---

## 6. Pengujian

Cron termasuk **area rawan** (PRD §11 R2: duplikasi, zona waktu WIB, gagal diam-diam), jadi tesnya paling lengkap di PR ini.

| Jenis | Alat | Jumlah baru di PR 11 | Yang dibuktikan |
|---|---|---|---|
| Unit | Vitest | 57 tes | Batas 7 hari (8 hari belum, tepat 7, hari ini, kemarin, lama terlewat), batas 3 hari pengingat, WO Selesai/Dibatalkan tidak diingatkan, WO tanpa teknisi hanya preventif Terjadwal, terlambat tepat di hari tenggat (BR-10); kalimat empat jenis notifikasi, pengingat dihitung dari tanggal dibuat dalam WIB (23.30 vs 00.30 WIB), tujuan klik `?tugaskan=1`, angka 99+, toast dan keterangan jadwal otomatis; `formatRelative`; `daysBetween`; route cron menolak tanpa kunci (401), memakai hari ini WIB, dan menjawab 500 bila gagal |
| Integrasi | Vitest + database Neon | 36 tes | Membuat WO dari plan (judul, checklist, tenggat, teknisi bawaan, nomor, audit Sistem, notifikasi penugasan); plan 8 hari, nonaktif, device bukan Aktif, sudah punya WO dilewati; teknisi bawaan nonaktif atau keahlian lain tidak dipasang; AC4 tenggat terlewat; dijalankan dua kali tidak ganda; dua eksekusi bersamaan tetap satu WO; plan yang WO terakhirnya Selesai atau Dibatalkan dibuatkan WO baru; WO korektif tanpa teknisi tidak dilaporkan; teknisi pengganti menerima pengingatnya sendiri; Admin nonaktif tidak menerima; satu plan gagal tidak menghentikan yang lain dan nomor WO tidak melompat; langkah notifikasi yang gagal tercatat di `cron_runs`; dijalankan lagi pada hari seed tidak menambah apa pun; ringkasan dan daftar notifikasi per user; membuka notifikasi orang lain ditolak; tandai semua; tombol hanya Admin; seed 6 notifikasi |
| E2E | Playwright (desktop + HP 375 px) | 3 skenario (6 run) | Admin menekan "Jalankan jadwal otomatis": toast, keterangan eksekusi terakhir, WO preventif baru tanpa teknisi; notifikasi "belum punya teknisi" dari lonceng (desktop) atau bar bawah (HP) membuka MOD-08, teknisi ditugaskan, notifikasi tercatat sudah dibaca; Teknisi: angka belum dibaca, kalimat pengingat dan penugasan, klik membuka WO dan angka turun, "Tandai semua sudah dibaca"; Viewer tanpa lonceng dan HAL-05 ditolak |

Video E2E skenario baru (`us-wo-01-...`, `us-notif-01-...`, `prd-5-viewer-...`, desktop dan HP) ada di [`docs/testing/e2e/`](../testing/e2e/). Bukti lengkap: [`docs/testing/README.md`](../testing/README.md).

**Catatan jumlah unit di bukti testing.** Tabel "Tes per PR" di `docs/testing/README.md` menulis **49** unit untuk PR 11, bukan 57. Selisih 8 adalah satu `it.each` waktu relatif ("selisih ... ms: baru saja", "... 3 jam lalu", dan seterusnya) di `tests/unit/format.test.ts`, yang ditulis di PR 11 tetapi berlabel PR 4. Penyebabnya cara `scripts/test-evidence.mjs` mencari PR asal: judul tes dicari di riwayat git, sedangkan judul `it.each` baru berisi angka saat tes berjalan sehingga tidak ada di kode; untuk tes seperti itu skrip memakai PR yang membuat berkasnya (`format.test.ts` dibuat di PR 4). Tesnya benar dan lulus, hanya label PR-nya yang keliru. Keputusan tim (1 Jan 2027): skrip dibiarkan, selisihnya dicatat di sini dan di devlog.

---

## 7. Di mana kodenya

| Bagian | Berkas |
|---|---|
| Aturan murni | `src/domain/cron-rules.ts`, `notification-messages.ts`; `dates.ts` (`daysBetween`); `src/lib/format.ts` (`formatRelative`) |
| Skema form | `src/domain/schemas/notifications.ts` |
| Jadwal otomatis | `src/server/cron/daily.ts`; `src/app/api/cron/daily/route.ts`; `src/server/actions/cron.ts`; `vercel.json` (tidak berubah) |
| Notifikasi | `src/server/notifications.ts`; `src/server/actions/notifications.ts`; `src/server/queries/notifications.ts`; `src/server/work-orders.ts` (`woSnapshot`) |
| Halaman | `src/app/(app)/notifications/` (HAL-05); `layout.tsx` (lonceng dan context); `work-orders/page.tsx` (tombol dan keterangan); `work-orders/[id]/page.tsx` (`?tugaskan=1`) |
| Komponen | `src/components/sirama/notification-bell.tsx`, `notification-context.tsx`, `notification-item.tsx`, `cron-run-button.tsx`, `bottom-nav.tsx` (angka), `wo-actions.tsx` (MOD-08 terbuka dari tautan) |
| Data demo | `db/seed/reset.ts` (cron di akhir seed), `db/seed/index.ts` |
| Tes | `tests/unit/` (cron-rules, notification-messages, format, dates, cron-route), `tests/integration/cron-daily.test.ts`, `notification-actions.test.ts`, `seed.test.ts`, `tests/e2e/notifications.spec.ts`, `tests/e2e/fixtures/users.ts` |

---

## 8. Kronologi pengerjaan

1. **Rencana** (plan mode): enam pertanyaan (P1-P6) diputuskan lewat pilihan ganda. Tim bertanya tentang cakupan notifikasi, seed, tombol manual, dan apakah batas 7 hari bisa diatur; jawabannya dicatat di rencana. P6 diubah tim: preview juga di-seed.
2. **Domain**: aturan batas tanggal, kalimat notifikasi, waktu relatif; unit test.
3. **Server**: `runDailyCron` dengan transaksi per plan, tiga langkah notifikasi, `cron_runs`; route dan action tombol; action dan query notifikasi.
4. **Komponen dan halaman**: lonceng, angka di bar bawah, HAL-05, tombol dan keterangan di HAL-13, MOD-08 dari tautan.
5. **Data demo**: seed menjalankan cron sekali (6 notifikasi).
6. **Tes integrasi dan E2E**, termasuk dua eksekusi bersamaan dan kegagalan yang disuntikkan.
7. **Dokumen**: PRD v0.17, design.md v0.17, tech.md v0.14, environment-variable.md §8, penjelasan ini.

---

## 9. Cara mencoba sendiri

1. Buka aplikasi yang sudah berisi data demo PR 11 (lokal setelah `pnpm db:seed`, atau preview setelah di-seed).
2. Login sebagai Andi (Admin). Lonceng di header berangka **2**. Buka: *"WO-0012 belum punya teknisi: Bersihkan filter crac-01"* dan *"WO-0010 terlambat sejak ..."*.
3. Klik notifikasi WO-0012: halaman detail terbuka dengan dialog **Tugaskan teknisi** langsung tampil (hanya Joko, karena crac-01 kategori Fasilitas). Tutup atau simpan; angka lonceng turun menjadi 1.
4. Buka **Maintenance → Work order**. Di bawah judul: *"Jadwal otomatis terakhir berjalan ...: 6 notifikasi."* (dari seed). Tekan **Jalankan jadwal otomatis**: toast *"Jadwal otomatis selesai: tidak ada WO atau notifikasi baru"*. Ini bukti idempoten: menjalankan ulang tidak membuat apa pun yang ganda.
5. Untuk melihat WO dibuat otomatis: **Maintenance → Maintenance plan → Tambah**, pilih device Aktif, tenggat pertama 5 hari lagi, tanpa teknisi bawaan, Simpan. Kembali ke Work order, tekan tombol lagi: toast *"1 WO dibuat, ..."*, WO preventif baru tampil dengan *"Belum ada teknisi"*, dan lonceng Andi bertambah satu.
6. Logout, login sebagai Rina (Teknisi): lonceng berangka 2 (*"Tenggat WO-0015 hari ini"* dan *"Tenggat WO-0010 sudah lewat"*). Buka **Lihat semua** → **Tandai semua sudah dibaca**: angka hilang.
7. Di HP (atau lebar 375 px), angka yang sama tampil di tombol **Notifikasi** bar bawah.
8. Login sebagai Sari (Viewer): tidak ada lonceng; membuka `/notifications` menampilkan "Akses ditolak".
9. Di laptop (opsional): dengan `pnpm dev` berjalan, `curl -H "Authorization: Bearer <CRON_SECRET>" http://localhost:3000/api/cron/daily` menjawab JSON ringkasan (environment-variable.md §8).

---

## 10. Pertanyaan yang mungkin diajukan dosen

**Bagaimana bila cron mati satu hari?** Aturannya "tenggat 7 hari lagi atau kurang", bukan "tepat 7 hari". Eksekusi keesokan harinya tetap menemukan plan itu dan membuat WO-nya (US-WO-01 AC4). Tes integrasi memeriksa plan yang tenggatnya sudah lewat tetap dibuatkan WO.

**Bagaimana bila cron berjalan dua kali, atau Vercel dan tombol Admin berjalan bersamaan?** Tidak ada WO atau notifikasi ganda. Plan dikunci selama WO dibuat dan diperiksa ulang di dalam kunci; indeks unik database menjadi pengaman terakhir. Tes integrasi menjalankan dua eksekusi bersamaan dan memastikan hanya satu WO terbentuk.

**Kenapa jam 07.00 WIB, dan bagaimana zona waktunya?** Vercel Cron memakai UTC: `0 0 * * *` = 00.00 UTC = 07.00 WIB pada tanggal yang sama. "Hari ini" dihitung dalam WIB (`todayWIB`), dan semua tenggat bertipe tanggal tanpa jam, sehingga tidak ada selisih hari karena zona waktu (BR-13). Tes unit memeriksa notifikasi pukul 23.30 WIB dan 00.30 WIB.

**Bagaimana tahu cron gagal?** Setiap eksekusi tercatat di `cron_runs`. Bila gagal, route menjawab 500 (tampil di log Vercel) dan Admin melihat peringatan di halaman Work order, lengkap dengan saran menjalankan ulang. Satu plan yang gagal tidak menghentikan plan lain.

**Kenapa notifikasi tidak menyimpan kalimat?** Kalimat dibentuk dari data WO saat ditampilkan, sehingga bila judul WO dikoreksi atau bahasa kalimat diubah, notifikasi lama ikut benar. Tabel cukup menyimpan penerima, jenis, WO, waktu dibuat, dan waktu dibaca.

**Bisakah teknisi membaca notifikasi orang lain?** Tidak. Setiap perintah baca dan tandai di server dibatasi ke user yang login. Tes integrasi mengirim id notifikasi milik user lain dan memastikan ditolak.

**Kenapa tidak memakai Vercel Schedules yang lebih baru?** Masih beta publik, dan risiko perubahan menjelang demo UAS tidak sebanding dengan manfaatnya. Isi cron tidak bergantung pada pemicunya, jadi migrasi setelah GA hanya mengubah `vercel.json`.

**Kenapa ada tombol manual bila sudah otomatis?** Cron Vercel hanya berjalan di produksi, sekali sehari. Tombol dipakai untuk demo, tinjauan preview, dan bila jadwal pagi terlambat. Aturannya sama persis dan aman ditekan berulang.
