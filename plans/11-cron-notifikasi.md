# PR 11: Cron dan notifikasi

Rencana ini ditulis di plan mode dan ikut di-commit setelah disetujui. **Keputusan tim (31 Des 2026): P1-P5 semua A (sesuai rekomendasi). P6: dev otomatis lewat tes; preview di-seed setelah push pertama (connection string branch `preview/feat/11-cron-notifikasi` ditempel ke `.env.preview.local` setelah Vercel men-deploy branch ini); produksi di-seed ulang setelah merge. Batas 7 hari (BR-18) tetap, tidak dapat diatur user.** Pertanyaan tim saat menjawab: tombol "Jalankan jadwal otomatis" menjalankan program yang sama dengan cron pagi saat itu juga (untuk demo, preview, dan bila Vercel terlambat; cron Vercel tidak berjalan di preview); seed preview dipilih agar preview berisi data demo baru dengan tanggal segar untuk menguji fitur lain, dan tombol tepat setelah seed menjawab "tidak ada WO atau notifikasi baru" (bukti idempotensi); angka 7 hari tetap karena BR-18 sudah diputuskan (PRD v0.4) dan jarak per plan di luar kebutuhan Must, ditulis sekali sebagai `PREVENTIVE_LEAD_DAYS`.

| | |
|---|---|
| Branch | `feat/11-cron-notifikasi` dari `main` (bersih, `463d5a3`) |
| Judul PR | `PR 11: Cron dan notifikasi (WO preventif otomatis, pengingat, lonceng, halaman Notifikasi)` |
| Acuan | tech.md T4, T9, T10, §4.2 (`notifications`, `cron_runs`), §5.3, §5.4, §8, §15 baris 11, risiko TR1; PRD US-WO-01, US-NOTIF-01 s.d. 03, BR-08, BR-09, BR-12, BR-13, BR-16, BR-18, NFR-06, §5 matriks (Menerima notifikasi), §11 R2, keputusan 41; design.md §4.5 (ikon notifikasi), §5.3, §5.4, §6.5 (waktu relatif), §6.6 ("Jadwal otomatis"), KOM-27, KOM-28, KOM-30, HAL-05, HAL-13, HAL-15, MOD-08, F4; naskah demo adegan 1 dan 5 |

## Konteks dan tujuan

Yang sudah ada:
- Tabel `notifications` (indeks unik parsial `user_id, work_order_id, type` WHERE `type <> 'assigned'`, NFR-06) dan `cron_runs` sejak PR 3; enum `notification_type` berisi keempat jenis.
- `vercel.json` sudah berisi `crons` `/api/cron/daily` `0 0 * * *` sejak PR 1, dan route-nya sudah memeriksa `CRON_SECRET` (`server/cron/auth.ts`), tetapi belum menjalankan langkah apa pun. Artinya Vercel sudah memanggil route ini setiap pagi di produksi dan selalu mendapat jawaban "Belum ada langkah."
- `notifyAssigned` (PR 10): notifikasi penugasan saat WO dibuat dengan teknisi atau teknisi diganti. Belum ada yang menampilkannya.
- WO preventif sejauh ini hanya berasal dari seed.

PR 11 menyelesaikan rilis R2:
1. **Cron harian** (`server/cron/daily.ts`): membuat WO preventif dari maintenance plan (US-WO-01), notifikasi WO tanpa teknisi, pengingat tenggat, dan WO terlambat (US-NOTIF-01 AC2, US-NOTIF-02), lalu mencatat hasilnya di `cron_runs`. Idempoten (NFR-06) dan aman bila dua eksekusi berjalan bersamaan.
2. **Tombol jalankan manual** untuk Admin (tech.md §8, TR1), letaknya diputuskan di P2.
3. **Lonceng notifikasi (KOM-30)** di header desktop dan angka belum dibaca di tombol Notifikasi bar bawah HP (KOM-28).
4. **Halaman Notifikasi (HAL-05)**: daftar, klik membuka WO dan menandai sudah dibaca, "Tandai semua sudah dibaca" (US-NOTIF-03). Notifikasi WO tanpa teknisi membuka MOD-08 langsung.

Cron termasuk **area rawan** (PRD §11 R2: duplikasi, zona waktu WIB, gagal diam-diam). Tesnya paling lengkap di PR ini dan disebut di deskripsi PR.

## AC dan aturan yang dicakup

| AC/aturan | Isi singkat |
|---|---|
| US-WO-01 AC1; BR-18 | Plan aktif dengan tenggat berikutnya 7 hari lagi atau kurang dan tanpa WO terbuka → satu WO preventif Terjadwal; judul dan checklist disalin dari plan, tenggat = tenggat plan, teknisi bawaan bila ada |
| US-WO-01 AC2, AC3; BR-08; NFR-06 | Cron dijalankan dua kali (berurutan maupun bersamaan) tidak membuat WO ganda; plan dengan WO terbuka dilewati |
| US-WO-01 AC4 | Aturan "7 hari atau kurang": WO yang terlewat karena cron gagal kemarin tetap dibuat hari ini |
| US-WO-01 AC5; US-NOTIF-02 AC1 | WO tanpa teknisi tersimpan tanpa teknisi, semua Admin aktif menerima "WO-xxxx belum punya teknisi" (cakupan di P3) |
| US-NOTIF-01 AC1 | Penugasan (sudah dari PR 10) sekarang tampil di lonceng dan HAL-05; WO preventif yang dibuat cron dengan teknisi bawaan juga memberi notifikasi penugasan |
| US-NOTIF-01 AC2; BR-18 | Pengingat sekali per WO saat tenggat tinggal 3 hari atau kurang (perilaku untuk WO yang sudah lewat di P4) |
| US-NOTIF-02 AC2 | "WO-xxxx terlambat" ke semua Admin aktif, sekali per WO per Admin |
| US-NOTIF-03 AC1-AC3 | Angka belum dibaca di lonceng; klik membuka WO dan menandai sudah dibaca; "Tandai semua sudah dibaca"; setiap user hanya melihat notifikasinya sendiri (dicek di server) |
| BR-13, T9 | "Hari ini" cron = `todayWIB(now)`; tenggat dibandingkan sebagai tanggal WIB, bukan jam |
| BR-12, BR-16 | WO preventif hanya untuk device Aktif; teknisi bawaan yang tidak lagi memenuhi BR-12 tidak dipasang (lihat Keputusan) |
| PRD §5 matriks | Notifikasi untuk Admin dan Teknisi; Viewer tanpa lonceng dan HAL-05 ditolak |
| tech.md §8, TR1, R2 | `cron_runs` mencatat setiap eksekusi (tanggal WIB, mulai, selesai, berhasil, ringkasan jumlah, pemicu); Admin dapat menjalankan manual |

## Pertanyaan terbuka

**P1. Penjadwal: Vercel Cron Jobs atau Vercel Schedules.** PRD keputusan 41 (8 Nov 2026) memilih Cron Jobs karena Schedules masih beta publik. Per hari ini Vercel menyarankan Schedules untuk pekerjaan terjadwal **baru**; Cron Jobs disebut fitur lama yang nanti dimigrasikan Vercel ke Schedules, dan `crons` yang sudah ada tetap berjalan. Schedules masih **beta publik**. Di ketiga pilihan, isi cron (`server/cron/daily.ts`), tes, dan tombol manual sama persis; yang berbeda hanya cara Vercel memicunya.
- **A. Tetap Cron Jobs (rekomendasi).** `vercel.json` tidak berubah (`crons` sudah terdaftar dan sudah dipanggil Vercel setiap pagi sejak PR 1), route GET dengan `CRON_SECRET` tetap. Kelebihan: fitur stabil (GA), tanpa paket baru, sesuai PRD keputusan 41 dan tech.md T10 (tidak ada dokumen yang perlu diubah), route bisa diuji langsung dari tes integrasi dan `curl` lokal. Kekurangan: hanya UTC (`0 0 * * *` = 07.00-07.59 WIB di Hobby; cukup karena aturan dihitung per hari); dicap fitur lama, jadi suatu saat perlu migrasi (atau dimigrasikan Vercel).
- **B. Schedules, target `path` (bentuk migrasi tanpa ubah kode).** `crons` diganti `schedules: { "cron-harian": { "schedule": "0 7 * * *", "timezone": "Asia/Jakarta", "path": "/api/cron/daily", "requestMethod": "GET" } }`. Kelebihan: zona waktu WIB tertulis langsung di konfigurasi, jitter Hobby 15 menit (07.00-07.15 WIB), riwayat eksekusi di dashboard Vercel, tanpa paket baru. Kekurangan: masih beta (risiko berubah menjelang demo UAS); route tetap publik dan tetap butuh `CRON_SECRET`; PRD keputusan 41 dan tech.md T10 harus diubah.
- **C. Schedules, target `function` (privat).** Handler dibungkus `handleSchedule` dari paket `@vercel/schedules`, fungsi diberi `experimentalTriggers: [{ "type": "schedule/v1beta" }]`, `CRON_SECRET` tidak dipakai lagi karena fungsi tidak punya URL publik. Kelebihan: paling aman (tanpa secret statis), cara yang disarankan Vercel untuk jadwal baru. Kekurangan: beta, paket baru, konfigurasi `experimental`; fungsi tidak bisa dipanggil `curl` atau tes route, dan uji lokal butuh `vercel dev` (Vercel CLI belum terpasang di laptop); `CRON_SECRET` dan `server/cron/auth.ts` dihapus, dokumen environment variable berubah.

Alasan rekomendasi A: tujuan PR ini adalah aturan cron yang benar dan teruji; pemicunya cukup yang stabil untuk demo UAS. Migrasi ke Schedules dicatat sebagai pekerjaan setelah Schedules GA (satu perubahan `vercel.json`, isi cron tidak berubah). Cron Jobs dan Schedules sama-sama **tidak berjalan di preview** secara bawaan, jadi tinjauan preview memakai tombol manual (P2) di ketiga pilihan.

**P2. Letak tombol "Jalankan jadwal otomatis" (Admin).** design.md belum menentukannya (tech.md §8). Teks memakai "Jadwal otomatis", bukan "cron" (design.md §6.6). Tidak perlu dialog konfirmasi karena cron idempoten (menjalankan dua kali tidak membuat apa pun yang ganda).
- **A. Di HAL-13 Work order, baris judul (rekomendasi).** Tombol sekunder "Jalankan jadwal otomatis" di samping "Buat WO korektif", hanya Admin. Di bawah judul satu baris keterangan dari `cron_runs` terakhir: *"Jadwal otomatis terakhir berjalan 1 Jan 2027, 07.12 WIB: 1 WO dibuat, 4 notifikasi."* Bila eksekusi terakhir gagal: KOM Notice merah *"Jadwal otomatis terakhir gagal (1 Jan 2027, 07.12 WIB). Jalankan lagi; WO dan notifikasi tidak akan ganda."* Toast setelah tombol: *"Jadwal otomatis selesai: 1 WO dibuat, 4 notifikasi"* atau *"Jadwal otomatis selesai: tidak ada WO atau notifikasi baru"*. Kelebihan: hasilnya (WO baru) langsung tampil di tabel yang sama; satu tempat untuk demo dan untuk mengecek apakah Vercel sudah memicu pagi ini (TR1). Kekurangan: halaman WO sedikit lebih padat untuk Admin.
- **B. Di Dashboard (HAL-02), bagian Perlu perhatian.** Kelebihan: terlihat pertama kali setelah login. Kekurangan: dashboard untuk semua peran dan berisi ringkasan, bukan aksi; WO baru tidak langsung terlihat di sana.
- **C. Halaman baru "Jadwal otomatis" di grup Administrasi** (HAL baru) berisi tombol dan tabel riwayat `cron_runs` (tanggal, pemicu, durasi, hasil). Kelebihan: riwayat lengkap untuk menelusuri kegagalan (R2). Kekurangan: halaman, menu, dan tes E2E tambahan; untuk demo harus pindah halaman untuk melihat WO yang dibuat. Bisa ditambahkan kemudian bila A dipilih.

**P3. Cakupan notifikasi "WO belum punya teknisi" (US-NOTIF-02 AC1).** AC berbunyi "Given cron membuat WO preventif tanpa teknisi". WO-0012 di data demo (crac-01, preventif tanpa teknisi) dibuat seed, bukan cron, sehingga dengan aturan harfiah tidak pernah memberi notifikasi, padahal naskah demo adegan 1 meminta lonceng Admin berisi notifikasi WO tanpa teknisi.
- **A. Setiap WO preventif terbuka yang belum punya teknisi, sekali per WO per Admin aktif (rekomendasi).** Langkah cron: `INSERT ... SELECT` untuk WO preventif Terjadwal tanpa teknisi × Admin aktif, `ON CONFLICT DO NOTHING`. WO yang baru dibuat cron tanpa teknisi otomatis tercakup (AC1 terpenuhi). Kelebihan: WO-0012 ikut terlapor; Admin yang baru dibuat juga tahu WO yang masih menunggu; tetap sekali per WO berkat indeks unik. Kekurangan: sedikit lebih luas dari bunyi AC (catatan kecil di PRD US-NOTIF-02).
- **B. Harfiah: hanya WO yang dibuat cron pada eksekusi itu.** Kelebihan: persis bunyi AC. Kekurangan: WO-0012 dan WO preventif yang teknisinya batal dipasang karena tidak lagi memenuhi BR-12 (lihat Keputusan) tidak terlapor; adegan demo 1 bergantung pada seed khusus.
- **C. Semua WO terbuka tanpa teknisi, termasuk korektif.** Kelebihan: tidak ada WO yang terlupa. Kekurangan: WO korektif dibuat Admin sendiri dengan sengaja tanpa teknisi, sehingga Admin itu diberi tahu hal yang baru saja ia lakukan; di luar bunyi AC.

**P4. Pengingat untuk WO yang tenggatnya sudah lewat (US-NOTIF-01 AC2).** Contoh: cron mati tiga hari, atau teknisi baru ditugaskan setelah tenggat lewat. Kalimat design.md hanya *"Tenggat WO-0012 tinggal 3 hari (11 Okt 2026)"*. Di semua pilihan jumlah hari dihitung dari **tanggal notifikasi dibuat** (WIB), bukan dari hari ini, agar kalimat lama tidak berubah sendiri; 0 hari ditulis *"Tenggat WO-0012 hari ini (11 Okt 2026)"*.
- **A. Tetap dikirim dengan kalimat sendiri (rekomendasi).** Aturan = `due ≤ today + 3` persis tech.md §8 langkah 3 ("3 hari atau kurang"). Tenggat yang sudah lewat ditulis *"Tenggat WO-0012 sudah lewat (6 Okt 2026)"*. Kelebihan: teknisi selalu diingatkan paling sedikit sekali, termasuk saat cron sempat mati (semangat AC4); aturan paling sederhana. Kekurangan: satu kalimat baru di design.md HAL-05.
- **B. Hanya bila tenggat hari ini sampai 3 hari lagi.** WO yang sudah lewat tidak diberi pengingat; teknisi melihat lencana Terlambat di Tugas saya dan Admin menerima notifikasi terlambat. Kelebihan: tanpa kalimat baru. Kekurangan: teknisi bisa tidak pernah menerima pengingat untuk WO itu.

**P5. Data demo notifikasi dan seed.** Seed PR 10 sengaja meninggalkan notifikasi kosong. Tanpa perubahan, lonceng semua akun kosong sampai cron pertama berjalan.
- **A. Seed menjalankan fungsi cron yang sama di akhir, dengan `today` seed (rekomendasi).** Isi notifikasi setelah seed dihasilkan aturan yang sama dengan produksi, tanpa logika seed tersendiri, dan `cron_runs` berisi satu baris (pemicu `seed`). Pada hari seed, cron **tidak membuat WO baru** (keempat plan dengan tenggat 7 hari atau kurang sudah punya WO terbuka; crac-02, tenggat +9, baru masuk 7 hari paling cepat pada hari ke-2). Hasilnya (dengan P3 = A, P4 = A): Andi menerima *"WO-0012 belum punya teknisi"* dan *"WO-0010 terlambat sejak ..."*; Joko pengingat WO-0011 (+2) dan WO-0016 (+1); Rina pengingat WO-0015 (hari ini) dan WO-0010 (sudah lewat). Total 6 notifikasi, semuanya belum dibaca. Notifikasi penugasan WO demo tidak dibuat (WO demo tidak lewat form). Kelebihan: adegan demo 1 terpenuhi, data jujur terhadap aturan aplikasi, seed tetap sederhana. Kekurangan: semua notifikasi berwaktu sama ("baru saja" setelah seed); PRD Lampiran A ditambah satu paragraf notifikasi.
- **B. Seed menulis riwayat notifikasi lengkap secara manual** (penugasan saat WO dibuat, pengingat H-3, terlambat H+1, sebagian sudah dibaca). Kelebihan: waktu relatif bervariasi, lebih mirip pemakaian sungguhan. Kekurangan: logika tanggal seed kedua yang harus selalu cocok dengan cron; lebih banyak tes seed.
- **C. Tetap kosong.** Lonceng terisi setelah cron produksi pagi berikutnya atau tombol manual. Kelebihan: seed tidak berubah. Kekurangan: preview dan demo bergantung pada langkah tambahan.

**P6. Seed yang diminta disetujui sekarang (CLAUDE.md langkah 2).** Tanpa migrasi (semua tabel, indeks, dan enum sudah ada sejak PR 3).
- **Dev (ep-green-mountain):** `resetDemoData` dijalankan otomatis oleh tes integrasi dan E2E; `pnpm db:seed` di dev bila perlu memeriksa layar lokal. Tidak menyentuh preview atau produksi.
- **Preview saat tinjauan: tidak perlu (rekomendasi).** Database preview disalin dari produksi (data PR 10, 31 Des 2026). Tim meninjau dengan menekan "Jalankan jadwal otomatis" sebagai Andi di preview; itu sendiri adalah uji fiturnya, dan hasilnya hanya masuk branch preview. Bila tinjauan dilakukan sekitar 2 Jan 2027 atau sesudahnya, tombol itu juga membuat WO preventif baru untuk crac-02 (tenggat sekitar 9 Jan; tanggal persisnya dicek baca saja di preview), sehingga pembuatan WO otomatis ikut terlihat. Karena itu **connection string branch preview tidak diminta**. Bila tim ingin preview berisi data P5 persis (misalnya untuk membandingkan dengan Lampiran A), beri tahu dan tempel connection string-nya ke `.env.preview.local`.
- **Produksi setelah merge: seed ulang (rekomendasi)** agar produksi sama dengan Lampiran A yang baru (notifikasi dan `cron_runs` dari P5 = A) dan tanggal relatif dihitung dari hari merge. Sebelum seed: cek host `.env.production.local` = ep-steep-hall (bukan ep-green-mountain) dan cocokkan isi (baca saja) dengan catatan devlog sesi 24 ditambah apa pun yang dibuat cron produksi sejak PR 11 ter-deploy (WO preventif baru, notifikasi, baris `cron_runs`). Alternatif: tidak seed ulang dan membiarkan cron produksi berjalan di atas data 31 Des; lonceng terisi setelah 07.00 WIB pagi pertama.

## Keputusan tanpa pertanyaan (ruang yang diberi dokumen; koreksi bila tidak setuju)

- **Satu fungsi untuk semua pemicu:** `runDailyCron(db, { today, trigger, actorId })` di `server/cron/daily.ts`, dipanggil route (`trigger: "schedule"`), action manual (`"manual"`, `actorId` Admin), seed (`"seed"`), dan tes. `today` dihitung pemanggil dengan `todayWIB(now)`; tes memakai tanggal tetap. Tidak ada pilihan tanggal di tombol manual (selalu hari ini WIB).
- **Pembuatan WO per plan, satu transaksi per plan.** Urutan kunci sama dengan `leaveService` dan PR 10: device `FOR SHARE` → plan `FOR UPDATE`, lalu periksa ulang di dalam kunci: plan masih aktif, `next_due ≤ today + 7`, device Aktif (`canCreateWo`, BR-16), dan belum ada WO terbuka (BR-08). Dua eksekusi bersamaan (Vercel dan tombol manual) bergiliran pada kunci plan; yang kedua melihat WO terbuka dan melewatinya. Indeks unik parsial BR-08 tetap pengaman terakhir: pelanggaran 23505 dihitung "dilewati", bukan gagal. Satu plan yang gagal tidak membatalkan plan lain; kegagalannya dicatat di ringkasan dan `ok = false`.
- **Isi WO preventif:** nomor `nextWoNumber` di transaksi yang sama (BR-15), jenis Preventif, status Terjadwal, judul dan checklist disalin dari plan (urutan item sama), tenggat = `next_due` plan (walau sudah lewat; WO itu langsung Terlambat dan masuk langkah terlambat pada eksekusi yang sama), `created_by` NULL. Plan tidak diubah saat WO dibuat (tenggat maju saat WO ditutup, BR-09).
- **Teknisi bawaan yang tidak lagi memenuhi BR-12** (nonaktif atau keahlian berubah setelah plan disimpan): WO dibuat tanpa teknisi, sehingga masuk notifikasi "belum punya teknisi" untuk Admin. Plan tidak diubah. Alasan: WO tidak boleh ditugaskan ke teknisi yang tidak memenuhi BR-12, dan Admin perlu tahu.
- **Pelaku Sistem:** WO dan audit `create` work order ditulis dengan pelaku Sistem (`created_by` dan `actor_id` NULL) walau dipicu tombol manual, karena yang membuat WO adalah aturan jadwal (US-WO-06 AC2 "Dibuat oleh: Sistem (jadwal otomatis)"). Siapa yang menekan tombol dicatat di `cron_runs.summary.actorId`.
- **Langkah notifikasi** (setelah semua WO dibuat), masing-masing satu `INSERT ... SELECT ... ON CONFLICT DO NOTHING` sesuai indeks unik, di transaksinya sendiri:
  1. `assigned`: untuk WO yang baru dibuat cron dengan teknisi (lewat `notifyAssigned`, di transaksi WO-nya).
  2. `unassigned`: sesuai P3, ke semua Admin aktif (`role = admin`, `banned = false`).
  3. `due_reminder`: WO terbuka (Terjadwal atau Dikerjakan) dengan teknisi aktif dan `due ≤ today + 3` (P4), ke teknisinya. Teknisi yang diganti setelah pengingat: teknisi baru menerima pengingatnya sendiri pada eksekusi berikutnya (indeks unik per user).
  4. `overdue`: WO terbuka dengan `due < today` (BR-10), ke semua Admin aktif.
- **`cron_runs`:** baris dibuat saat mulai (`run_date`, `started_at`), diperbarui saat selesai (`finished_at`, `ok`, `summary`). `summary` = `{ trigger, actorId, workOrdersCreated, plansSkipped, notifications: { assigned, unassigned, due_reminder, overdue }, errors: [...] }`. Kegagalan yang tidak tertangkap tetap menulis `ok = false` dan pesan galat sebelum route menjawab 500. Tanpa migrasi (kolom `summary` jsonb sudah ada).
- **Route** `/api/cron/daily` (GET): cek `CRON_SECRET` seperti sekarang, lalu `runDailyCron`, jawab JSON ringkasan (200) atau 500 bila `ok = false`. `revalidatePath` halaman WO, Tugas saya, Notifikasi, dan layout (angka lonceng).
- **Action** di `server/actions/cron.ts`: `runDailyCronNow()` lewat `authorize("admin")`; tanpa input sehingga tanpa skema Zod; transaksi dan audit ada di dalam `runDailyCron`. Hasil `ActionResult` berisi ringkasan untuk toast.
- **Aturan murni** di `domain/cron-rules.ts` (unit test, BR-18): `PREVENTIVE_LEAD_DAYS = 7`, `REMINDER_DAYS = 3`, `needsPreventiveWo(plan, hasOpenWo, today)`, `needsReminder(wo, today)`, `needsOverdueNotice(wo, today)` (memakai `isOverdue`), `needsUnassignedNotice(wo)`. Query SQL cron memakai batas tanggal yang dihitung fungsi ini (`addDays(today, 7)`, `addDays(today, 3)`), sehingga tes unit dan integrasi menguji batas yang sama.
- **Kalimat notifikasi** di `domain/notification-messages.ts`, dibentuk saat ditampilkan dari data WO (notifikasi hanya menyimpan jenis dan WO): penugasan *"WO-0012 ditugaskan kepada Anda: Cek baterai ups-01"*; pengingat *"Tenggat WO-0012 tinggal 3 hari (11 Okt 2026)"* / *"... hari ini (...)"* / *"... sudah lewat (...)"* (P4); tanpa teknisi *"WO-0013 belum punya teknisi: Bersihkan filter crac-01"*; terlambat *"WO-0010 terlambat sejak 6 Okt 2026"* (tanggal = tenggat, seperti contoh design.md). Nomor WO memakai Code (Geist Mono). Ikon per jenis dari design.md §4.5.
- **Waktu relatif** *"3 jam lalu"* (design.md §6.5): `formatRelative(at, now)` di `lib/format.ts` dengan `Intl.RelativeTimeFormat("id")` bawaan Node dan browser (tanpa paket). Lebih dari 7 hari ditulis tanggal biasa (*"5 Okt 2026"*).
- **Lonceng (KOM-30):** komponen klien di header desktop. Angka awal dari layout (server). Karena layout App Router tidak dirender ulang saat pindah halaman, angka diperbarui lewat action baca `getNotificationSummary()` setiap pathname berubah dan saat dropdown dibuka (tanpa polling berkala). Dropdown berisi 5 notifikasi terbaru dan tautan "Lihat semua" ke HAL-05; kosong: *"Belum ada notifikasi."* Angka di atas 99 ditulis *"99+"*. Angka yang sama dibagi ke tombol Notifikasi bar bawah HP lewat satu context di layout. Viewer tidak mendapat lonceng, angka, atau query notifikasi.
- **Membuka notifikasi:** klik memanggil action `openNotification(id)` yang menandai `read_at` hanya bila notifikasi milik user yang login (`WHERE id = ? AND user_id = me`; milik orang lain → `not_found`, AC3), lalu browser pindah ke `/work-orders/[id]`. Untuk jenis tanpa teknisi tujuannya `/work-orders/[id]?tugaskan=1`, dan HAL-15 membuka MOD-08 bila parameter itu ada, user Admin, dan WO masih terbuka tanpa teknisi (bila sudah ada teknisi, halaman dibuka biasa). Notifikasi yang sudah dibaca tetap bisa diklik.
- **HAL-05:** `/notifications`, Admin dan Teknisi (Viewer → halaman forbidden). 25 per halaman dengan pola `PAGE_SIZE`/`clampPage` yang sudah ada, terbaru di atas. Belum dibaca: titik `air` di kiri dan teks tebal. Tombol "Tandai semua sudah dibaca" (nonaktif bila tidak ada yang belum dibaca), toast *"Semua notifikasi ditandai sudah dibaca"*. Kosong: KOM-25 *"Belum ada notifikasi. Penugasan dan pengingat work order akan muncul di sini."*
- **Tidak ada audit** untuk membaca notifikasi dan untuk notifikasi yang dibuat (bukan entitas di `audit_entity`, US-AUD-01 AC1). WO yang dibuat cron tetap diaudit.
- **Notifikasi lama tidak dihapus** di PR ini (jumlahnya kecil untuk skala kampus); dicatat di penjelasan PR sebagai batasan.

## Dependensi baru

Tidak ada pada P1 = A atau B. P1 = C menambah `@vercel/schedules` (versi yang sudah dirilis lebih dari 24 jam). Tidak menambah `@vercel/functions` untuk metrik (proyek memakai paket Hobby; Custom Metrics butuh Pro).

## Rancangan

**Domain (murni, diuji unit)**
- `src/domain/cron-rules.ts`: konstanta dan aturan di atas.
- `src/domain/notification-messages.ts`: kalimat per jenis (dalam bagian teks dan kode agar nomor WO bisa dirender Code), selisih hari pengingat dari tanggal notifikasi, tujuan klik per jenis.

**Server**
- `src/server/cron/daily.ts`: `runDailyCron` (langkah WO per plan, empat langkah notifikasi, `cron_runs`).
- `src/server/notifications.ts`: `notifyAssigned` tetap; tambah `notifyUnassigned`, `notifyDueReminders`, `notifyOverdue` (masing-masing mengembalikan jumlah baris baru).
- `src/server/queries/notifications.ts`: `listNotifications(db, userId, page)`, `getNotificationSummary(db, userId)` (jumlah belum dibaca + 5 terbaru), `getLastCronRun(db)`.
- `src/server/actions/notifications.ts`: `openNotification`, `markAllNotificationsRead`, `getNotificationSummary` (baca, Admin dan Teknisi).
- `src/server/actions/cron.ts`: `runDailyCronNow` (Admin).
- `src/app/api/cron/daily/route.ts`: memanggil `runDailyCron`.

**Tampilan**
- `src/components/sirama/notification-bell.tsx` (KOM-30), `notification-item.tsx` (dipakai lonceng dan HAL-05), `notification-count.tsx` (context angka belum dibaca).
- `src/components/sirama/bottom-nav.tsx`: angka di tombol Notifikasi.
- `src/app/(app)/layout.tsx`: lonceng di header desktop (antara pencarian dan menu user, design.md §5.3), provider angka.
- `src/app/(app)/notifications/page.tsx` (HAL-05) dan `mark-all-button.tsx`.
- `src/app/(app)/work-orders/page.tsx`: tombol dan keterangan jadwal otomatis (P2 = A); `cron-run-button.tsx`.
- `src/app/(app)/work-orders/[id]/page.tsx` dan `wo-actions.tsx`: buka MOD-08 dari `?tugaskan=1`.
- `src/lib/format.ts`: `formatRelative`.

**Seed (P5 = A)**
- `db/seed/index.ts` dan `db/seed/reset.ts`: `runDailyCron(tx, { today, trigger: "seed" })` setelah WO demo, di transaksi seed yang sama.

## Tes yang ditulis

**Unit** (`tests/unit/cron-rules.test.ts`, `notification-messages.test.ts`, `format.test.ts`), perkiraan 40:
- BR-18 batas 7 hari: tenggat +8 tidak, +7 ya, +0 ya, -10 ya (AC4); plan nonaktif tidak; plan dengan WO terbuka tidak (AC3).
- Batas pengingat: +4 tidak, +3 ya, 0 ya, sudah lewat sesuai P4; tanpa teknisi tidak; WO Selesai/Dibatalkan tidak.
- Terlambat: tenggat hari ini belum, kemarin ya, WO tertutup tidak.
- Zona waktu: `todayWIB` pada 16.59 UTC dan 17.00 UTC (pergantian hari WIB), pukul 00.00 UTC saat cron Vercel memicu (= 07.00 WIB tanggal yang sama), akhir bulan dan akhir tahun (31 Des 17.00 UTC = 1 Jan WIB).
- Kalimat keempat jenis, varian pengingat (3, 1, 0 hari, sudah lewat) dihitung dari tanggal notifikasi WIB (notifikasi 23.30 WIB vs 00.30 WIB), tujuan klik (`?tugaskan=1` hanya jenis tanpa teknisi).
- `formatRelative`: baru saja, menit, jam, kemarin, hari, lebih dari 7 hari menjadi tanggal.

**Integrasi** (`tests/integration/cron-daily.test.ts`, `notification-actions.test.ts`, `notification-queries.test.ts`, route), perkiraan 40, dengan `today` tetap:
- US-WO-01 AC1: WO dibuat dengan nomor berikutnya, judul, checklist berurutan, tenggat, teknisi bawaan, status Terjadwal, `created_by` NULL, audit `create` pelaku Sistem; plan tidak berubah.
- AC2: dijalankan dua kali berurutan → WO dan notifikasi tidak bertambah; **dua eksekusi bersamaan** (`Promise.all`) → tepat satu WO per plan dan nomor WO tidak melompat.
- AC3: plan dengan WO Terjadwal atau Dikerjakan dilewati; plan yang WO terakhirnya Selesai/Dibatalkan dibuatkan lagi.
- AC4: tenggat sudah lewat (cron mati) → WO tetap dibuat dan langsung mendapat notifikasi terlambat pada eksekusi yang sama.
- AC5 dan US-NOTIF-02 AC1: tanpa teknisi → semua Admin aktif (Admin nonaktif tidak) menerima `unassigned`, sekali per WO; cakupan P3.
- Plan nonaktif, device Stok/Pensiun (plan aktif lewat SQL langsung), dan teknisi bawaan nonaktif atau beda keahlian (WO tanpa teknisi + `unassigned`).
- US-NOTIF-01 AC2: pengingat sekali per WO; teknisi diganti → teknisi baru mendapat pengingatnya sendiri; WO tertutup tidak; teknisi nonaktif tidak.
- US-NOTIF-02 AC2: terlambat ke semua Admin aktif sekali per WO; hari tenggat itu sendiri belum.
- `cron_runs`: berhasil (ringkasan jumlah, pemicu, pelaku) dan gagal (`ok = false`, pesan galat), satu plan gagal tidak membatalkan plan lain.
- Route: tanpa header atau secret salah → 401 tanpa menyentuh database; secret benar → 200 dan ringkasan.
- Action manual: Admin berhasil; Teknisi, Viewer, dan tanpa login ditolak.
- US-NOTIF-03: ringkasan lonceng (jumlah belum dibaca, 5 terbaru) dan daftar hanya milik user; `openNotification` milik orang lain → `not_found` dan tidak berubah; tandai semua hanya milik sendiri; Viewer ditolak.
- Seed (P5 = A): `seed.test.ts` diperbarui (6 notifikasi sesuai P5, satu `cron_runs`, tanpa WO tambahan).

**E2E** (`tests/e2e/notifications.spec.ts`, desktop dan HP), perkiraan 4 skenario:
- Admin menekan "Jalankan jadwal otomatis" di HAL-13 (P2 = A): toast ringkasan, keterangan eksekusi terakhir; WO preventif baru tampil (plan uji dengan site/room/rack/device sendiri, mengikuti pola `tests/e2e/fixtures/devices.ts`, agar data demo tidak berubah).
- Admin membuka lonceng (desktop) atau tombol Notifikasi (HP): angka belum dibaca, klik "WO belum punya teknisi" membuka HAL-15 dengan MOD-08 terbuka, angka berkurang.
- Teknisi: notifikasi penugasan setelah Admin menugaskan WO, klik membuka WO, "Tandai semua sudah dibaca" mengosongkan angka.
- Viewer: tidak ada lonceng/tombol Notifikasi, `/notifications` ditolak.

Data uji E2E memakai nama proyek dan nomor worker; pembersihan hanya menghapus notifikasi dan WO milik worker itu. Tombol manual di E2E memproses seluruh database dev (termasuk data demo), jadi tes yang menghitung notifikasi demo hanya memeriksa notifikasi WO uji miliknya sendiri.

## Dokumen yang diperbarui

- `specs/tech.md` v0.14: §8 (fungsi tunggal, transaksi per plan, kunci, teknisi bawaan tidak memenuhi BR-12, pelaku Sistem, cakupan P3/P4, isi `summary`, pemicu), §3 (berkas baru), §7 (action notifikasi dan cron), §11 (seed menjalankan cron bila P5 = A); P1 = B/C juga T10.
- `specs/design.md` v0.17: letak tombol dan teks jadwal otomatis (P2), KOM-30 (5 terbaru, kosong, 99+), HAL-05 (varian kalimat pengingat P4, kosong, 25 per halaman, tujuan `?tugaskan=1`).
- `specs/PRD.md` v0.17 (sesuai jawaban): catatan US-NOTIF-02 AC1 (P3), catatan US-NOTIF-01 AC2 (P4), Lampiran A notifikasi demo (P5), keputusan baru; P1 = B/C juga keputusan 41 dan glosarium Cron.
- `docs/penjelasan/pr-11-cron-notifikasi.md`: bahasa presentasi, termasuk cara kerja idempotensi, zona waktu WIB, dan cara menguji di preview.
- `docs/penjelasan/environment-variable.md` dan `.env.example`: **tanpa variabel baru** pada P1 = A atau B (`CRON_SECRET` sudah ada sejak PR 1 untuk Production dan Preview); hanya keterangan bahwa cron sekarang benar-benar bekerja dan cara memanggilnya dengan `curl`. P1 = C menghapus `CRON_SECRET`.
- `README.md`, `specs/README.md`, `DOKUMEN.md`, `docs/devlog.md` sesuai alur.

## Risiko

- **Tombol manual di produksi saat demo** memproses data sungguhan; aman karena idempoten, tetapi WO yang dibuat tetap tersimpan (sama seperti bila Vercel memicunya).
- **Waktu pemicu Hobby** acak antara 07.00 dan 07.59 WIB; naskah demo jangan bergantung pada jam persisnya, gunakan tombol manual bila perlu.
- **Tes integrasi cron** memproses semua plan di database; tes memakai `withRollback` atau `resetDemoData` di awal berkas (bukan di tengah berkas yang memakai sesi login).
- **Durasi tes lokal** bertambah sekitar 40 tes integrasi ke Neon (sekitar 240 ms per query dari laptop); CI tetap sekitar 6-7 menit.
- **E2E dan integrasi lokal tidak dijalankan bersamaan** (integrasi me-TRUNCATE semua tabel).
