# Penjelasan PR 8: User, pencarian, dan audit log

Dokumen ini untuk tim (Haldrian, Calvin, Christian) agar bisa memahami dan menjelaskan PR 8 ke dosen. Detail teknis lengkap ada di [`plans/08-user-pencarian-audit.md`](../../plans/08-user-pencarian-audit.md), keputusan di [`docs/devlog.md`](../devlog.md) sesi 20, dan bukti testing di [`docs/testing/`](../testing/README.md) (baris bertanda **PR 8**).

---

## 1. Tujuan dalam satu kalimat

Setelah PR 8, **Admin bisa membuat, mengubah, menonaktifkan, dan mengatur ulang password user; setiap user bisa mencari device dari mana saja dengan Ctrl K atau tombol Cari di HP; dan Admin bisa membaca siapa mengubah apa dan kapan** di audit log maupun di detail setiap device.

Posisinya di rencana kerja (tech.md §15): sejak PR 3 setiap perubahan sudah ditulis ke tabel `audit_logs`, tetapi belum ada halaman untuk membacanya, dan akun hanya bisa dibuat lewat seed. **PR 8 menutup epic Autentikasi, Pencarian, dan Audit di rilis R1 (inventaris).** Setelah PR ini, R1 tinggal QR code dan label (PR 12); PR 9-11 mengerjakan maintenance (R2).

---

## 2. Apa yang dibangun

| Bagian | Isi | Kode |
|---|---|---|
| **Daftar user** (HAL-25) | Nama, email, peran, keahlian, status (Aktif/Nonaktif); cari nama atau email; filter peran dan status. Menu baris: Ubah, Nonaktifkan atau Aktifkan | US-AUTH-02 |
| **Form user** (HAL-26) | Nama, email, password awal (hanya saat tambah), peran, keahlian (hanya muncul untuk Teknisi). Mode ubah: tombol "Atur ulang password" | US-AUTH-02 AC1, AC2, AC5 |
| **Nonaktifkan / aktifkan** (MOD-06) | Dialog menyebut akibatnya, termasuk jumlah WO terbuka milik user itu; sesi user yang dinonaktifkan langsung berakhir | US-AUTH-02 AC3 |
| **Atur ulang password** (MOD-12) | Password baru dari Admin; password lama tidak berlaku dan user keluar dari semua perangkat | US-AUTH-02 AC5 |
| **Aturan akun sendiri** | Admin tidak dapat menonaktifkan, mengganti peran, atau mengatur ulang password akunnya sendiri | US-AUTH-02 AC6 (baru) |
| **Pencarian global** (KOM-31) | Kolom cari di header desktop; Ctrl K (⌘ K di Mac) dari halaman mana pun; hasil langsung di bawah kolom, paling banyak 8; panah atas/bawah dan Enter | US-SRCH-01 |
| **Halaman Pencarian** (HAL-04) | Tombol Cari di bar bawah HP, atau Enter di pencarian desktop; paling banyak 50 hasil; kata kunci tersimpan di alamat (`?q=`) | US-SRCH-01 |
| **Audit log** (HAL-27) | Waktu, pelaku (nama atau "Sistem"), aksi, jenis objek, nama objek; filter pelaku, jenis objek, dan rentang tanggal; terbaru di atas | US-AUD-01 AC1-AC3 |
| **Detail audit** (MOD-09, KOM-45) | Panel samping dengan tabel Sebelum/Sesudah; field yang berubah disorot dan ditaruh paling atas | US-AUD-01 AC1 |
| **Tab Riwayat** (HAL-10) | Audit log khusus satu device di detail device (desktop: tab; HP: blok "Riwayat (n)"); hanya untuk Admin | US-AUD-01 AC4 |

---

## 3. Cara kerjanya

### Istilah yang dipakai

| Istilah | Artinya |
|---|---|
| **Sesi** | Tanda "sudah login" yang disimpan server untuk satu browser. Menghapus sesi = user itu keluar dari perangkat tersebut. |
| **Nonaktif** | Akun tidak dihapus (riwayat WO dan audit miliknya tetap ada), tetapi tidak bisa login. Di database: kolom `banned` milik Better Auth. |
| **Hash password** | Password tidak pernah disimpan apa adanya, hanya hasil acakan satu arah (scrypt). Saat login, password yang diketik diacak lagi lalu dibandingkan. |
| **Snapshot audit** | Salinan field bisnis sebuah objek sebelum dan sesudah diubah, disimpan sebagai JSON di `audit_logs`. |
| **WIB** | Semua tanggal bisnis memakai zona waktu Jakarta (UTC+7). Database menyimpan waktu dalam UTC. |

### Kelola user: satu transaksi bersama audit

Better Auth (pustaka login) punya endpoint siap pakai untuk membuat user dan menonaktifkannya. Kami **tidak** memakainya untuk kelola user, karena endpoint itu menulis ke database dengan koneksinya sendiri. Akibatnya perubahan user dan baris audit tidak bisa dalam satu transaksi: bila audit gagal ditulis, user tetap berubah tanpa jejak.

Karena itu server action user menulis langsung ke tabel Better Auth (keputusan P1), dengan pola yang sama seperti action lain:

```
Admin? → validasi Zod → transaksi {
    kunci baris user → cek aturan (akun sendiri, email ganda)
    → ubah user / account / session → tulis audit
} → muat ulang halaman
```

| Aksi | Yang ditulis |
|---|---|
| Tambah user | Baris `user` + baris `account` berisi hash password (fungsi `hashPassword` dari Better Auth, sama dengan yang dipakai saat login) |
| Nonaktifkan | `banned = true`, lalu **semua baris `session` user itu dihapus**: bila user sedang membuka aplikasi, permintaan berikutnya langsung ditolak |
| Aktifkan | `banned = false`; password tetap yang lama |
| Atur ulang password | Hash baru di `account`, lalu semua sesinya dihapus |

Audit user hanya menyimpan nama, email, peran, keahlian, dan status. **Password dan hash tidak pernah masuk audit** (ada tes yang memeriksanya).

### Kenapa Admin tidak boleh menonaktifkan dirinya sendiri (AC6)

Bila satu-satunya Admin menonaktifkan akunnya atau mengganti perannya menjadi Viewer, tidak ada lagi yang bisa mengelola user dan sistem terkunci. Atur ulang password akun sendiri juga ditolak karena caranya berbeda: user mengganti password sendiri dengan memasukkan password lama (US-AUTH-04, Should). Nama dan email akun sendiri tetap boleh diubah.

Aturannya di fungsi murni `selfActionProblem` (`src/domain/user-rules.ts`). Di layar, menu Nonaktifkan dan tombol Atur ulang password tidak ditampilkan untuk akun sendiri, dan pilihan peran terkunci. **Server tetap menolak** walau permintaan dikirim langsung.

### Pencarian

| Kata kunci | Hasil |
|---|---|
| `SRV-DB` | srv-db-01, srv-db-02 (tidak peka huruf besar, cocok sebagian) |
| `dcm-0001` | Device dengan asset tag DCM-0001 |
| 5 digit terakhir serial | Device dengan serial itu |
| `db srv` | srv-db-01, srv-db-02: **setiap kata** harus cocok, urutan kata bebas |
| `sw` | sw-spare-01, sw-tor-01 s.d. sw-tor-04, lalu core-sw-01: yang **diawali** kata kunci tampil lebih dulu |
| `%` | Tidak ada hasil: tanda `%` dan `_` dibaca sebagai huruf biasa, bukan "semua" |

Pencarian di header dan halaman Pencarian memakai query yang sama (`searchDevices`); bedanya hanya batas hasil (8 dan 50). Di header, pencarian baru dikirim 200 ms setelah user berhenti mengetik agar server tidak dibanjiri satu permintaan per huruf, dan jawaban lama yang datang terlambat diabaikan. Hasil menampilkan lokasi singkat (`RK-A01 · U38`) dan status, termasuk Maintenance yang diturunkan dari WO Dikerjakan.

### Audit log: menerjemahkan snapshot saat dibaca

Snapshot di database berbentuk teknis, misalnya `{"rackId": "6f1c...", "status": "stock"}`. Fungsi murni `auditDiff` (`src/domain/audit-diff.ts`) menerjemahkannya **saat ditampilkan** (keputusan P4):

| Di database | Di layar |
|---|---|
| `rackId: "6f1c..."` | Rack: RK-A01 |
| `rackId` milik rack yang sudah dihapus | Rack: (sudah dihapus) |
| `status: "stock"` | Status: Stok |
| `warrantyEnd: "2026-10-05"` | Akhir garansi: 5 Okt 2026 |
| `id`, `emailVerified`, kolom internal lain | Tidak ditampilkan |

Nama objek terkait dicari **sekali per jenis untuk satu halaman** (misalnya semua rack yang disebut 25 baris sekaligus), bukan satu query per baris.

### Rentang tanggal WIB

Database menyimpan waktu dalam UTC, sedangkan Admin memilih tanggal dalam WIB. Fungsi `wibDayRange` mengubah "Dari 8 Des, Sampai 8 Des" menjadi rentang `8 Des 00.00 WIB ≤ waktu < 9 Des 00.00 WIB`.

| Catatan | Filter 8 Des - 8 Des |
|---|---|
| 8 Des 23.59 WIB (16.59 UTC) | Ikut |
| 9 Des 00.00 WIB (8 Des 17.00 UTC) | Tidak ikut, padahal tanggal UTC-nya masih 8 Des |

Tes integrasi memeriksa kedua batas ini.

---

## 4. Keputusan yang diambil dan alasannya

Lima pertanyaan terbuka diputuskan tim lewat pilihan ganda; semuanya memilih rekomendasi.

| Keputusan | Alasan |
|---|---|
| Kelola user ditulis langsung ke tabel Better Auth, dalam satu transaksi bersama audit (P1) | Audit tidak boleh terlewat (T7). Endpoint Better Auth memakai koneksinya sendiri sehingga tidak bisa digabung dalam satu transaksi. Hash memakai fungsi Better Auth sendiri, jadi login tetap bekerja. |
| Admin tidak dapat menonaktifkan, mengganti peran, atau mengatur ulang password akunnya sendiri (P2) | Mencegah sistem tanpa Admin. PRD US-AUTH-02 AC6 ditambahkan (v0.13). |
| Pencarian: dropdown 8 hasil lewat action baca dengan jeda 200 ms; halaman 50 hasil dengan kata kunci di alamat; yang diawali kata kunci tampil dulu (P3) | Dropdown cukup untuk menemukan satu device dengan cepat; halaman Pencarian untuk melihat lebih banyak. Kata kunci di alamat membuat hasil bisa dibagikan dan tombol kembali bekerja. |
| Snapshot audit diterjemahkan saat ditampilkan (P4) | Label dan format bisa diperbaiki kapan saja tanpa mengubah data lama; nama objek yang ditampilkan selalu nama terbaru. |
| Teks dan warna baru: lencana Aktif hijau / Nonaktif abu, toast, filter tanggal "Dari"/"Sampai" (P5) | Mengisi teks yang belum ada di design.md dengan pola yang sudah dipakai halaman lain; design.md v0.13 diperbarui. |
| Tab Riwayat di detail device hanya untuk Admin | design.md menyebut tab ini untuk semua peran, tetapi matriks hak akses PRD §5 menetapkan "Lihat audit log" khusus Admin. PRD diutamakan bila bertentangan (CLAUDE.md); design.md dan wireframe diberi catatan. |
| Nonaktifkan user yang sudah nonaktif tidak menulis audit lagi | Audit hanya mencatat perubahan yang benar-benar terjadi. |
| Tanpa migrasi dan tanpa dependensi baru | Enum aksi audit `user_deactivate`, `user_activate`, `password_reset` sudah dibuat sejak PR 3; panel samping dibuat dari Radix yang sudah terpasang. |

---

## 5. Masalah yang ditemukan dan cara mengatasinya

| Masalah | Cara ditemukan | Penyelesaian |
|---|---|---|
| design.md menyebut tab Riwayat untuk semua peran, PRD §5 hanya Admin | Saat membaca dokumen di plan mode | Mengikuti PRD (prioritas 1); dicatat di design.md HAL-10, wireframe, dan PR. |
| Jumlah WO terbuka milik user selalu 0 | Tes integrasi `user-queries` | Di query satu tabel, Drizzle menulis kolom tanpa nama tabel, sehingga `"id"` di dalam subquery terbaca sebagai id WO, bukan id user. Nama tabel kini ditulis lengkap. |
| Menekan Enter di dialog atur ulang password ikut mengirim form user di belakangnya | Pembacaan ulang kode | Dialog dirender di luar elemen `<form>` user. |
| Field audit WO salah nama (`createdById`, padahal kolomnya `createdBy`) | Pembacaan ulang kode terhadap skema | Diperbaiki sebelum tes ditulis. |
| Kolom cari di halaman Pencarian kehilangan fokus setiap huruf | Pembacaan ulang kode | `key` yang membuat kolom dibuat ulang setiap kata kunci berubah dihapus. |
| Tes E2E riwayat gagal di CI: tab dicek saat halaman sedang dimuat ulang | CI | Tab atau tombol dipilih menurut proyek (desktop/HP), bukan dari apa yang kebetulan tampil. |
| Nama user uji bentrok antar worker desktop dan HP | CI dan E2E paralel | Nama user uji diberi cap waktu. |

### Perbaikan setelah tinjauan preview

Tim meninjau preview dan menemukan lima hal. Keputusannya diambil lewat pilihan ganda (semuanya rekomendasi):

| Temuan | Keputusan dan perbaikan |
|---|---|
| Sesama Admin bisa saling menonaktifkan, mengubah, dan mengatur ulang password | **Dibiarkan, dicatat di PRD:** semua Admin setara, setiap tindakan tercatat di audit. AC6 sudah menjamin selalu ada minimal satu Admin aktif. Melarangnya membuat akun Admin tidak bisa dipulihkan dari aplikasi. |
| Atur ulang password bisa memakai password yang sama | Ditolak: *"Password baru harus berbeda dari password saat ini."* Server mencocokkannya dengan hash yang tersimpan (`verifyPassword`); password lama tetap tidak pernah terlihat. |
| Tombol Simpan bisa ditekan tanpa perubahan | Di **semua** form ubah (lokasi, katalog, model, device, cable, user) tombol Simpan nonaktif sampai ada isian yang berubah. Di server, `writeAudit` tidak mencatat aksi Ubah yang isinya sama persis. |
| Admin mengubah nama akunnya sendiri, tetapi header tidak berubah | Header dibaca di layout, sedangkan setelah simpan hanya halaman daftar user yang dimuat ulang. Kini seluruh layout dimuat ulang bila akun sendiri diubah. Ganti email tidak mengeluarkan user: sesi terikat ke akun, dan toast memberi tahu *"Gunakan email baru saat login berikutnya."* |
| Audit pindah ke stok: baris device terselip di antara baris cable | Isinya memang benar (setiap cable yang dilepas punya catatan Hapus), tetapi urutannya acak karena semua catatan satu transaksi punya waktu sama. Waktu audit kini memakai `clock_timestamp()` (waktu saat baris ditulis), sehingga baris device selalu di atas, cable-nya tepat di bawah. |

---

## 6. Pengujian

| Jenis | Alat | Jumlah baru di PR 8 | Yang dibuktikan |
|---|---|---|---|
| Unit | Vitest | 47 tes | Skema user (email huruf kecil, keahlian wajib untuk Teknisi dan dikosongkan untuk peran lain, password minimal 8), aturan akun sendiri, kalimat MOD-06 dan MOD-12, normalisasi kata kunci dan ringkasan hasil, `auditDiff` (label, format, field tersembunyi, nama objek, "(sudah dihapus)", urutan), rentang tanggal WIB, format waktu WIB |
| Integrasi | Vitest + database Neon | 45 tes | Kelima action user: user baru langsung bisa login, satu audit tanpa password, email ganda (beda huruf besar), nonaktifkan mengakhiri sesi dan menolak login, aktifkan, atur ulang password (password lama ditolak, sesi berakhir), aturan akun sendiri, Teknisi dan Viewer ditolak di kelima action. Query user (filter, WO terbuka), pencarian (nama, asset tag, serial, beberapa kata, urutan, batas, `%`), audit log (filter pelaku termasuk Sistem, jenis, batas tengah malam WIB, halaman, nama rack, objek terhapus, riwayat device). Setelah tinjauan preview: password sama ditolak, Simpan tanpa perubahan tanpa audit, audit Ubah tanpa perubahan dilewati, urutan catatan dalam satu transaksi, urutan audit pindah ke stok |
| E2E | Playwright (desktop + HP 375 px) | 10 skenario (19 run; Ctrl K hanya desktop) | Tambah Teknisi dengan email ganda ditolak lalu login; nonaktifkan, login ditolak, aktifkan, atur ulang password; akun sendiri; Teknisi dan Viewer ditolak di halaman User dan Audit log; audit log dengan ketiga filter dan detail Sebelum/Sesudah; riwayat device setelah pindah ke stok; Ctrl K dan halaman Pencarian; Admin uji mengubah nama dan email akunnya sendiri (Simpan nonaktif sebelum diubah, header langsung berganti, login dengan email baru) |

Video E2E skenario baru (`us-auth-02-...`, `us-aud-01-...`, `us-srch-01-...`, desktop dan HP) ada di [`docs/testing/e2e/`](../testing/e2e/). Bukti lengkap: [`docs/testing/README.md`](../testing/README.md).

---

## 7. Di mana kodenya

| Bagian | Berkas |
|---|---|
| Aturan murni | `src/domain/user-rules.ts`, `user-messages.ts`, `search.ts`, `audit-diff.ts`; `wibDayRange` di `dates.ts` |
| Skema form | `src/domain/schemas/users.ts` |
| Server action | `src/server/actions/users.ts`, `search.ts` |
| Query | `src/server/queries/users.ts`, `search.ts`, `audit.ts` |
| Halaman | `src/app/(app)/users/` (daftar, `new`, `[id]/edit`), `audit-log/`, `search/`; `src/app/(app)/devices/[id]/page.tsx` (Riwayat); `src/app/(app)/layout.tsx` (pencarian di header) |
| Komponen | `src/components/sirama/user-form.tsx`, `user-actions.tsx`, `user-status-badge.tsx`, `reset-password-dialog.tsx`, `global-search.tsx`, `search-box.tsx`, `audit-table.tsx`, `audit-compare.tsx`; `src/components/ui/sheet.tsx` (KOM-24), filter tanggal di `filter-bar.tsx` |
| Format | `formatDateTime` di `src/lib/format.ts`; label status user di `src/lib/labels.ts` |
| Audit dan form (tinjauan preview) | `src/server/audit.ts` (lewati Ubah tanpa perubahan, `clock_timestamp()`); `requireChange` di `form-dialog.tsx` dan tombol Simpan form halaman penuh; keterangan toast di `src/components/ui/toast.tsx` |
| Tes | `tests/unit/` (user-schemas, user-rules, user-messages, search, audit-diff, dates, format), `tests/integration/user-actions.test.ts`, `user-queries.test.ts`, `search-queries.test.ts`, `audit-queries.test.ts`, `audit.test.ts`, `device-actions.test.ts`, `tests/e2e/users.spec.ts`, `audit-log.spec.ts`, `search.spec.ts`, `tests/e2e/fixtures/users.ts` |

---

## 8. Kronologi pengerjaan

1. **Rencana** (plan mode): lima pertanyaan terbuka (P1-P5) diputuskan tim lewat pilihan ganda; satu pertentangan dokumen (tab Riwayat) diselesaikan dengan prioritas PRD; rencana di `plans/08-user-pencarian-audit.md`.
2. **Domain**: skema user, aturan akun sendiri, pesan, pencarian, terjemahan audit, rentang tanggal WIB, format waktu; unit test.
3. **Server**: action user dan pencarian, query user, pencarian, dan audit.
4. **Komponen dan halaman**: panel samping, filter tanggal, form dan daftar user, dialog, pencarian header dan halaman Pencarian, audit log, tab Riwayat.
5. **Tes integrasi** (menemukan bug hitungan WO terbuka) dan **E2E**.
6. **Tinjauan preview**: lima temuan tim diputuskan lewat pilihan ganda lalu diperbaiki beserta tesnya.
7. **Dokumen**: PRD v0.13, design.md v0.13, tech.md v0.10, wireframe, penjelasan ini.

---

## 9. Cara mencoba sendiri

1. Buka preview, login sebagai Andi (Admin).
2. **Administrasi → User**: 4 akun demo. **Tambah user**: isi email `andi@kampus.ac.id` → ditolak "Email sudah dipakai". Ganti email, pilih **Teknisi**: kolom Keahlian muncul. Simpan, lalu keluar dan login dengan akun baru: masuk ke Tugas saya.
3. Login lagi sebagai Andi. Menu titik tiga user baru → **Nonaktifkan**. Coba login dengan akun itu: "Email atau password salah." Aktifkan lagi.
4. **Ubah** user itu: tombol Simpan user nonaktif sampai ada isian yang diubah. **Atur ulang password** dengan password yang sama ditolak; dengan password baru, password lama tidak bisa dipakai lagi.
5. Buka baris Andi sendiri: tidak ada Nonaktifkan; di form, Peran terkunci dan tidak ada Atur ulang password.
6. **Administrasi → Audit log**: semua perubahan di atas tercatat. Filter Jenis objek **User**, isi tanggal hari ini, klik sebuah baris: panel Sebelum/Sesudah dengan field yang berubah disorot.
7. Tekan **Ctrl K** di halaman mana pun, ketik `srv-db`: dua hasil dengan lokasi. Enter membuka halaman Pencarian; panah bawah lalu Enter membuka device.
8. Buka detail device, pindahkan ke stok, lalu buka tab **Riwayat**: perubahan Status Aktif → Stok tercatat.
9. Login sebagai Rina (Teknisi) atau Sari (Viewer): tidak ada menu Administrasi, tidak ada tab Riwayat, `/users` dan `/audit-log` menampilkan "Akses ditolak". Di HP, tombol **Cari** di bar bawah membuka halaman Pencarian.

---

## 10. Pertanyaan yang mungkin diajukan dosen

**Kenapa user dinonaktifkan, bukan dihapus?** User punya riwayat: WO yang dikerjakan dan catatan audit menyebut namanya. Menghapus user akan menghilangkan atau merusak riwayat itu. Nonaktif cukup untuk mencegah login.

**Bagaimana sesi user langsung berakhir saat dinonaktifkan?** Setiap permintaan ke server membawa cookie sesi yang dicocokkan dengan tabel `session`. Saat dinonaktifkan, semua baris sesi user itu dihapus dalam transaksi yang sama, sehingga permintaan berikutnya tidak menemukan sesinya dan user diarahkan ke halaman login. Tes integrasi memeriksa bahwa sesi yang tadinya aktif tidak dikenali lagi.

**Kenapa pesan login untuk akun nonaktif sama dengan password salah?** Agar orang yang mencoba-coba tidak bisa mengetahui email mana yang terdaftar atau sedang dinonaktifkan (US-AUTH-01 AC2).

**Bisakah Admin melihat password user?** Tidak. Yang disimpan hanya hash, dan audit tidak mencatat password maupun hash. Bila user lupa, Admin mengatur password baru; Admin juga tidak bisa melihat password lama.

**Bisakah audit log diubah atau dihapus?** Tidak ada tombol atau server action untuk itu (US-AUD-01 AC3). Audit ditulis di transaksi yang sama dengan perubahannya, jadi tidak ada perubahan tanpa catatan.

**Kenapa Teknisi tidak bisa melihat riwayat device, padahal dia yang mengerjakan?** Matriks hak akses di PRD menetapkan audit log hanya untuk Admin. Teknisi tetap melihat riwayat WO device di tab Maintenance (PR 9-10), yang memuat pekerjaan yang dia lakukan.

**Bagaimana pencarian tetap cepat bila device bertambah banyak?** Hasil dibatasi (8 dan 50) dan dihitung di database, bukan di browser. Untuk skala ruang server kampus (puluhan sampai ratusan device) `ILIKE` sudah cukup cepat; bila kelak ribuan, bisa ditambah indeks trigram PostgreSQL tanpa mengubah tampilan.
