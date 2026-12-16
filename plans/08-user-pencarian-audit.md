# PR 8: User, pencarian, dan audit log

Rencana ini ditulis di plan mode dan ikut di-commit setelah disetujui. Lima pertanyaan terbuka sudah dijawab tim (16 Des 2026); semuanya memilih rekomendasi.

| | |
|---|---|
| Branch | `feat/08-user-pencarian-audit` dari `main` (bersih, `9753396`) |
| Judul PR | `PR 8: User, pencarian, dan audit log (kelola user, Ctrl K, audit log, riwayat device)` |
| Acuan | tech.md §3, §4.2 (`user`, `audit_logs`), §6, §7, §12, §15 baris 8; PRD E1 (US-AUTH-02, US-AUTH-03), E9 (US-SRCH-01), E10 (US-AUD-01), §5 matriks, Lampiran C (User, Audit log); design.md §5.3 (header), §5.4, §6.1-§6.4, HAL-04, HAL-10 (tab Riwayat), HAL-25, HAL-26, HAL-27, KOM-24, KOM-31, KOM-45, MOD-06 (nonaktifkan/aktifkan user), MOD-09, MOD-12; wireframe 01 (HAL-04, KOM-31), 04 (HAL-25 s.d. HAL-27, MOD-12), 05 (Nonaktifkan user) |

## Konteks dan tujuan

Sampai PR 7, akun hanya bisa dibuat lewat seed, audit log sudah ditulis setiap action (PR 3-7) tetapi tidak bisa dibaca, dan device hanya bisa dicari di daftar device. Menu **User** dan **Audit log** di grup Administrasi sudah tampil untuk Admin, tetapi halamannya belum ada.

PR 8 menutup tiga kebutuhan Must terakhir rilis R1:
1. **Kelola user (US-AUTH-02):** Admin membuat user, mengubah peran dan keahlian, menonaktifkan/mengaktifkan, dan mengatur ulang password; sesi user yang dinonaktifkan atau diatur ulang passwordnya langsung berakhir.
2. **Pencarian global (US-SRCH-01):** kolom cari di header desktop dengan Ctrl K (KOM-31) dan halaman Pencarian (HAL-04) untuk HP; mencari pada nama, asset tag, dan serial number, hasil beserta lokasinya.
3. **Audit log (US-AUD-01):** halaman audit log dengan filter pelaku, jenis objek, dan rentang tanggal (HAL-27), panel detail Sebelum/Sesudah (MOD-09, KOM-45), dan tab Riwayat di detail device (HAL-10).

Setelah PR 8, semua AC E1-E5 ditambah US-SRCH-01 dan US-AUD-01 lulus, sehingga **Rilis R1** (PRD §12) tercapai.

## AC dan aturan yang dicakup

| AC/aturan | Isi singkat |
|---|---|
| US-AUTH-02 AC1 | Admin membuat user (nama, email, password awal, peran, keahlian wajib untuk Teknisi); user bisa langsung login |
| US-AUTH-02 AC2 | Email yang sudah terdaftar ditolak (tidak peka huruf besar) |
| US-AUTH-02 AC3 | Nonaktifkan: user tidak bisa login dan sesinya berakhir |
| US-AUTH-02 AC4 | Teknisi dan Viewer membuka `/users` → HAL-29 Akses ditolak |
| US-AUTH-02 AC5 | Atur ulang password: password lama tidak berlaku, sesi berakhir, password baru bisa dipakai |
| US-AUTH-03 AC1, AC2 | Semua action user dan halaman audit ditolak di server untuk Teknisi dan Viewer; menu Administrasi tetap tersembunyi |
| US-SRCH-01 AC1 | Ketik sebagian nama, asset tag, atau serial → device yang cocok beserta lokasinya (KOM-31 dan HAL-04) |
| US-AUD-01 AC1 | Pembuatan, perubahan, nonaktif/aktif, dan atur ulang password user ikut tercatat (entitas lain sudah sejak PR 4-7; maintenance plan dan WO di PR 9-10); tampil waktu, pelaku atau "Sistem", aksi, jenis dan nama objek, data sebelum dan sesudah |
| US-AUD-01 AC2 | Filter pelaku, jenis objek, rentang tanggal (WIB) |
| US-AUD-01 AC3 | Tidak ada aksi ubah atau hapus di halaman maupun di server (tes yang sudah ada diperluas ke halaman) |
| US-AUD-01 AC4 | Tab Riwayat di detail device (desktop) dan blok Riwayat (HP) |

Tidak dicakup: **US-AUTH-04 / HAL-31 Akun saya** (Should) dikerjakan setelah semua Must lulus (risiko R5), sehingga menu user belum punya "Akun saya". Lonceng notifikasi (KOM-30) tetap di PR 11.

## Keputusan sesi ini (sudah dijawab tim)

Jawaban: **P1 = A, P2 = A, P3 = A, P4 = A, P5 = A.** Pilihan lain tetap ditulis sebagai jejak alasan.

**P1. Cara menulis perubahan user: lewat API Better Auth atau langsung di transaksi kita?** tech.md §6.1 menulis nonaktifkan = `banUser`, atur ulang = `setUserPassword` + `revokeUserSessions`. Masalahnya, API Better Auth memakai koneksi database sendiri, sehingga `writeAudit` tidak bisa berada di transaksi yang sama (CLAUDE.md, tech.md §7 langkah 5, T7).
- **A. Langsung dengan Drizzle di dalam `adminMutation` (rekomendasi).** Buat user = sisip `user` + `account` (provider `credential`) dengan `hashPassword` dari `better-auth/crypto`, persis seperti seed akun demo sejak PR 2. Nonaktifkan = `banned = true` lalu hapus semua baris `session` user itu. Atur ulang = ganti hash di `account` lalu hapus semua sesinya. Semuanya dalam satu transaksi bersama audit. Login tetap ditolak oleh plugin admin karena kolom `banned` yang sama (sudah diuji di `auth.test.ts`), dan `getCurrentUser` juga memeriksa `banned`. Kelebihan: satu pola dengan semua action lain, audit tidak mungkin terlewat atau tertulis tanpa perubahan, mudah diuji dengan pemanggil Teknisi/Viewer. Kekurangan: bergantung pada susunan tabel Better Auth (sudah ada di skema kita dan dikunci versinya, TR4); tech.md §6.1 diperbarui.
- **B. Lewat API Better Auth, audit ditulis sesudahnya di transaksi terpisah.** Kelebihan: sesuai tulisan tech.md §6.1. Kekurangan: tidak atomik (user bisa tersimpan tanpa audit bila langkah kedua gagal), menyimpang dari pola action, dan butuh header sesi Admin di setiap panggilan.
- **C. Lewat API Better Auth tanpa audit untuk user.** Kekurangan: melanggar US-AUD-01 AC1.

**P2. Admin mengubah akunnya sendiri.** Dokumen belum mengatur Admin yang menonaktifkan diri atau menurunkan perannya sendiri. Bila itu Admin satu-satunya, tidak ada lagi yang bisa mengelola user tanpa akses database.
- **A. Admin tidak bisa menonaktifkan, mengubah peran, atau mengatur ulang password akunnya sendiri (rekomendasi).** Di baris akunnya sendiri menu Nonaktifkan tidak ada, kolom peran terkunci dengan keterangan, dan tombol "Atur ulang password" tidak tampil (mengganti password sendiri adalah US-AUTH-04, Should). Server menolak dengan *"Anda tidak dapat menonaktifkan akun sendiri."* / *"Anda tidak dapat mengubah peran akun sendiri."* / *"Atur ulang password tidak tersedia untuk akun sendiri."* Karena pelaku selalu tetap Admin aktif, minimal satu Admin aktif selalu ada. Ditulis sebagai US-AUTH-02 AC6 (PRD v0.13) dan diuji. Kelebihan: aturannya sederhana dan mudah dijelaskan. Kekurangan: satu AC baru.
- **B. Boleh, asalkan setelahnya masih ada minimal satu Admin aktif.** Kelebihan: lebih luwes. Kekurangan: perlu menghitung dan mengunci semua Admin (dua Admin yang saling menonaktifkan bersamaan), lebih sulit diuji dan dijelaskan.
- **C. Tanpa aturan.** Kekurangan: aplikasi bisa terkunci tanpa Admin.

**P3. Perilaku pencarian (KOM-31 dan HAL-04).** design.md tidak menyebut jumlah hasil, urutan, dan teks keadaan kosong.
- **A. (rekomendasi)** Cari mulai dari 1 karakter; setiap kata harus cocok di nama, asset tag, atau serial (sama dengan daftar device, tidak peka huruf besar). Urutan: yang diawali kata kunci lebih dulu, lalu nama A-Z. **KOM-31** menampilkan paling banyak 8 hasil (nama, asset tag, lokasi singkat, lencana status) lalu *"Tekan Enter untuk melihat semua hasil"*; panah atas/bawah memilih, Enter pada hasil terpilih membuka HAL-10, Enter tanpa pilihan membuka HAL-04, Esc menutup. **HAL-04** menampilkan *"2 device"* lalu paling banyak 50 hasil; bila lebih, *"Menampilkan 50 dari 63 device. Perjelas kata kunci."* Kata kunci HAL-04 disimpan di URL (`/search?q=`), sama dengan pola halaman daftar, sehingga tombol kembali bekerja. Daftar di KOM-31 diambil lewat server action baca saja (`searchDevicesQuick`, hak akses semua peran) dengan jeda 200 ms setelah mengetik, karena tech.md T4 membatasi Route Handler untuk cron, QR, dan simulator.
- **B.** Sama dengan A, tetapi HAL-04 berhalaman 25 baris seperti TPL-01. Kekurangan: HAL-04 bertemplate khusus (bukan TPL-01) dan di HP halaman berikutnya jarang dipakai.
- **C.** Tanpa batas hasil. Kekurangan: ketikan satu huruf menampilkan hampir semua device.

**P4. Tampilan data Sebelum/Sesudah (KOM-45, MOD-09).** Audit sejak PR 3 menyimpan baris apa adanya, misalnya device menyimpan `rackId` berupa uuid dan `positionU`, bukan "Rack RK-A01" dan "Posisi U37" seperti wireframe 04.
- **A. Diterjemahkan saat ditampilkan (rekomendasi).** Fungsi murni `auditDiff(entity, before, after, refs)` di `domain/audit-diff.ts`: label field bahasa Indonesia per entitas (sesuai Lampiran C), nilai diformat (label enum, tanggal, U, W, meter), field teknis disembunyikan (`id`, `banReason`, `emailVerified`, dsb.), dan field `...Id` diganti nama objeknya lewat satu query yang mencari semua id sekaligus; objek yang sudah dihapus tampil *"(sudah dihapus)"*. Field yang berubah di atas, disorot sesuai KOM-45. Kelebihan: catatan lama tetap terbaca tanpa mengubah action PR 4-7, mudah diuji unit. Kekurangan: nama objek terkait yang tampil adalah nama saat ini, bukan saat perubahan (nama objek utama tetap nama saat dicatat, kolom `entity_label`).
- **B. Disimpan dalam bentuk terbaca saat ditulis.** Setiap action PR 4-7 menambah nama rack, room, model, dsb. ke snapshot. Kelebihan: nama sesuai saat perubahan. Kekurangan: mengubah belasan action dan tesnya; catatan lama tetap perlu penerjemah.
- **C. Tampilkan nama kolom dan nilai mentah.** Kekurangan: sulit dibaca dan dijelaskan saat demo.

**P5. Teks dan warna yang belum ada di design.md.** Usulan berikut ditulis ke design.md v0.13; koreksi bila tidak setuju.
- **A. Pakai usulan ini (rekomendasi):**
  - Lencana status user (HAL-25): **Aktif** hijau (ikon `circle-check`), **Nonaktif** abu (ikon `circle-off`), mengikuti §4.2.
  - Validasi HAL-26: *"Isi nama."*, *"Isi email."*, *"Format email tidak valid."*, *"Email sudah dipakai. Pakai email lain."* (AC2), *"Password minimal 8 karakter."*, *"Pilih peran."*, *"Pilih keahlian untuk Teknisi."*
  - Toast: *"User tersimpan"*, *"User dinonaktifkan"*, *"User diaktifkan"*, *"Password diatur ulang"*.
  - MOD-06 Aktifkan user: *"Aktifkan Budi?"*, *"Budi dapat login kembali dengan password yang sama."* Nonaktifkan: sesuai design.md; bagian "n WO terbuka miliknya perlu ditugaskan ulang" hanya tampil bila n > 0 (selalu 0 sampai PR 10).
  - Kosong: HAL-25 hasil cari *"Tidak ada user yang cocok."*; HAL-27 *"Belum ada perubahan tercatat."* / *"Tidak ada catatan yang cocok."*; tab Riwayat *"Belum ada perubahan tercatat untuk device ini."*; HAL-04 sebelum mengetik *"Ketik nama, asset tag, atau serial number device."*, tanpa hasil *"Tidak ada device yang cocok."*
  - Filter tanggal HAL-27: dua pemilih tanggal *"Dari"* dan *"Sampai"* (KOM-07), keduanya inklusif dalam WIB; chip *"1 Des 2026 - 9 Des 2026"*. *"Sampai"* sebelum *"Dari"* ditolak dengan *"Tanggal akhir tidak boleh sebelum tanggal awal."*
- **B.** Tim mengubah sebagian (sebutkan yang mana).

## Keputusan tanpa pertanyaan (ruang yang diberi dokumen; koreksi bila tidak setuju)

- **Form user (HAL-26):** halaman penuh (TPL-03) dengan `useUnsavedGuard`, sesuai §6.2. Email dipangkas dan disimpan huruf kecil (Better Auth juga menurunkan huruf saat login). Mode ubah boleh mengganti email; email ganda dicek aplikasi lalu constraint unik (23505 → pesan yang sama). Mengganti peran dari Teknisi ke peran lain mengosongkan keahlian; peran Teknisi mewajibkan keahlian (sudah dijaga CHECK `user_technician_skill`). Password: 8-128 karakter, sama dengan batas Better Auth.
- **Daftar user (HAL-25):** cari nama atau email, filter peran dan status, urut nama A-Z, 25 baris per halaman (TPL-01). Klik baris membuka form ubah (tidak ada halaman detail user di sitemap).
- **Audit log (HAL-27):** urut terbaru dulu, 25 baris per halaman. Pilihan filter pelaku = semua user (termasuk nonaktif) ditambah *"Sistem"*. Waktu tampil *"9 Des 2026, 08.12"* dalam WIB; panel MOD-09 menulis lengkap dengan *"WIB"* (§6.5). Objek di MOD-09 menjadi tautan bila halamannya ada dan objeknya masih ada (device, rack, model, user, cable; site/room ke Lokasi; manufacturer dan device function ke daftarnya). Audit user tidak pernah menyimpan password atau hash (sudah dijaga `auditSnapshot`).
- **MOD-09** memakai komponen baru `components/ui/sheet.tsx` (KOM-24 panel samping: dari kanan di desktop, dari bawah di HP), dibangun dari Dialog Radix yang sudah terpasang. Data sebelum/sesudah 25 baris halaman ikut dikirim ke browser sehingga panel terbuka tanpa memuat ulang.
- **Riwayat device (US-AUD-01 AC4):** catatan dengan jenis objek Device dan id device itu saja (buat, ubah, pindah status; catatan hapus tidak pernah tampil karena halamannya sudah tidak ada). Perubahan cable dan WO tetap tercatat di audit log dengan jenis objeknya sendiri. Kolom waktu, pelaku, aksi; klik baris membuka MOD-09.
- **Seed tidak menulis audit.** Audit log di produksi berisi perubahan yang dilakukan saat demo (demo-script langkah 9).
- **Ctrl K / ⌘ K** memfokuskan kolom cari di header desktop (KOM-31), dengan petunjuk tombol di dalam kolom selama kosong. Di HP tidak ada kolom di header; tombol Cari di bar bawah membuka HAL-04 dengan kolom langsung aktif (§5.4). Kolom cari tampil untuk semua peran.
- **Tanpa migrasi.** Enum `audit_action` sudah punya `user_deactivate`, `user_activate`, `password_reset`, dan tabel `user` sudah punya kolom yang dibutuhkan. Indeks pencarian tidak perlu untuk 34 device (PRD Asumsi skala).

## Dependensi baru

Tidak ada. Panel samping dari Dialog Radix (`radix-ui`), daftar hasil KOM-31 dari `cmdk` yang sudah terpasang (PR 4), pemilih tanggal KOM-07 sudah ada (PR 6), `hashPassword` dari `better-auth` yang sudah dipakai seed.

## Rancangan

**Domain (murni, diuji unit)**
- `src/domain/schemas/users.ts`: skema buat, ubah, atur ulang password (email dipangkas dan huruf kecil, keahlian wajib bila Teknisi dan dikosongkan bila bukan).
- `src/domain/user-rules.ts`: aturan akun sendiri (P2), perubahan peran dan keahlian, dampak nonaktifkan (jumlah WO terbuka).
- `src/domain/user-messages.ts`: kalimat pesan, MOD-06 nonaktifkan/aktifkan, MOD-12.
- `src/domain/audit-diff.ts`: `auditDiff` (P4), label field per entitas, field tersembunyi, urutan berubah di atas; `auditRefIds` (id yang perlu dicari namanya).
- `src/domain/dates.ts`: `wibDayRange(from, to)` → batas `timestamptz` awal dan akhir hari WIB untuk filter tanggal.
- `src/domain/search.ts`: normalisasi kata kunci dan batas hasil (P3).

**Server**
- `src/server/actions/users.ts`: `createUser`, `updateUser`, `deactivateUser`, `activateUser`, `resetUserPassword` dengan `adminMutation`, audit aksi `create`, `update`, `user_deactivate`, `user_activate`, `password_reset`; `revalidatePath('/users')`.
- `src/server/actions/search.ts`: `searchDevicesQuick(q)` baca saja, `authorize` semua peran.
- `src/server/queries/users.ts` (daftar, satu user untuk form, jumlah WO terbuka), `src/server/queries/audit.ts` (daftar terfilter, pilihan pelaku, riwayat device, nama objek terkait), `src/server/queries/search.ts` (`searchDevices(db, q, limit)` memakai lokasi singkat dan status efektif yang sama dengan daftar device).

**UI**
- Halaman `src/app/(app)/users/` (`page.tsx`, `new/page.tsx`, `[id]/edit/page.tsx`), `src/app/(app)/audit-log/page.tsx`, `src/app/(app)/search/page.tsx`; semua halaman user dan audit `requireRole('admin')`.
- `src/components/sirama/user-form.tsx` (HAL-26), `user-actions.tsx` (menu baris, MOD-06 nonaktifkan/aktifkan), `reset-password-dialog.tsx` (MOD-12), `user-status-badge.tsx`, `global-search.tsx` (KOM-31 dan Ctrl K), `search-results.tsx` (HAL-04), `audit-table.tsx` (tabel dan MOD-09 bersama HAL-27 dan HAL-10), `audit-compare.tsx` (KOM-45), `components/ui/sheet.tsx` (KOM-24).
- `src/components/ui/filter-bar.tsx`: tambahan filter rentang tanggal.
- `src/app/(app)/layout.tsx`: KOM-31 di header desktop. `devices/[id]/page.tsx`: tab dan blok Riwayat.

## Tes yang ditulis

**Unit (perkiraan 50-70 tes)**
- `user-schemas.test.ts`: email dipangkas dan huruf kecil, format email, password 8-128, keahlian wajib untuk Teknisi dan dikosongkan untuk peran lain.
- `user-rules.test.ts`: akun sendiri tidak bisa dinonaktifkan, diubah perannya, atau diatur ulang passwordnya (bila P2 = A); akun lain bisa; dampak nonaktifkan.
- `user-messages.test.ts`: kalimat MOD-06 (dengan dan tanpa WO terbuka), MOD-12, email ganda.
- `audit-diff.test.ts`: buat (Sebelum kosong), hapus (Sesudah kosong), ubah (yang berubah di atas), field tersembunyi, label enum dan format angka/tanggal, id diganti nama, objek terhapus, field baru yang tidak dikenal tetap tampil.
- `dates.test.ts` (tambahan judul baru): `wibDayRange` di sekitar tengah malam WIB.
- `search.test.ts`: normalisasi kata kunci, batas 8 dan 50.

**Integrasi (perkiraan 30-40 tes)**
- `user-actions.test.ts`: buat → bisa login (AC1) dan satu baris audit tanpa password; email ganda dengan huruf berbeda (AC2, cek aplikasi dan constraint); nonaktifkan → sesi terhapus, login ditolak, audit `user_deactivate` (AC3); aktifkan → bisa login lagi; atur ulang → password lama ditolak, sesi terhapus, password baru bisa, audit `password_reset` tanpa hash (AC5); kelima action ditolak untuk Teknisi dan Viewer (AC4, US-AUTH-03); aturan akun sendiri (P2); peran berubah dari Teknisi mengosongkan keahlian; `not_found`.
- `user-queries.test.ts`: daftar, cari, filter peran dan status, jumlah WO terbuka.
- `audit-queries.test.ts`: filter pelaku (termasuk Sistem), jenis objek, rentang tanggal dengan batas tengah malam WIB, urutan terbaru, halaman, riwayat satu device (AC4), nama objek terkait termasuk yang sudah dihapus.
- `search-queries.test.ts`: cocok sebagian pada nama, asset tag, dan serial, tidak peka huruf besar, beberapa kata, lokasi singkat dan status Maintenance, urutan diawali kata kunci, batas hasil; `searchDevicesQuick` menolak tanpa login.

**E2E (desktop + HP)**, user uji memakai email berawalan nama proyek dan nomor worker, dibersihkan di `afterAll` hanya miliknya sendiri; akun demo tidak diubah:
1. `users.spec.ts`: Admin menambah Teknisi (keahlian muncul setelah memilih Teknisi) → user baru bisa login; email ganda ditolak di form.
2. `users.spec.ts`: Nonaktifkan (MOD-06) → status Nonaktif dan login ditolak; Aktifkan; Atur ulang password (MOD-12) → login dengan password baru.
3. `users.spec.ts`: Teknisi dan Viewer membuka `/users` dan `/audit-log` → "Akses ditolak"; menu Administrasi tidak ada.
4. `audit-log.spec.ts`: perubahan user uji tampil di audit log → filter jenis objek User dan pelaku Andi → klik baris membuka MOD-09 dengan Sebelum/Sesudah yang disorot.
5. `audit-log.spec.ts`: tab Riwayat di detail device uji (desktop) dan blok Riwayat (HP).
6. `search.spec.ts`: desktop Ctrl K → ketik `srv-db` → daftar menampilkan srv-db-01 dengan lokasinya → Enter membuka HAL-04; pilih hasil membuka HAL-10. HP: tombol Cari → ketik asset tag → hasil → buka device.

Semua alur modal dan form memanggil `jeda(page)`. Selama mengerjakan hanya typecheck, lint, semua unit, dan berkas integrasi/E2E yang terdampak (tidak bersamaan); suite penuh di CI.

## Dokumen yang diperbarui

- PRD v0.13: US-AUTH-02 AC6 bila P2 = A; riwayat revisi.
- design.md v0.13: HAL-04 dan KOM-31 (P3), HAL-25, HAL-26, HAL-27, KOM-45 (P4), MOD-06 aktifkan user, §4.2 status user, teks P5, HAL-10 bagian per PR.
- tech.md v0.10: §3 berkas baru, §6.1 (P1), §7 action user, riwayat revisi.
- Wireframe 01 dan 04 bila terdampak.
- `docs/penjelasan/pr-08-user-pencarian-audit.md`, `docs/penjelasan/README.md`, `DOKUMEN.md`, `README.md` dan `specs/README.md` (versi spec), `docs/devlog.md`.

## Risiko

| Risiko | Mitigasi |
|---|---|
| User nonaktif masih punya sesi aktif | Sesi dihapus di transaksi yang sama; `getCurrentUser` juga menolak `banned`; tes integrasi memakai sesi sungguhan |
| Hash password ikut tercatat di audit | Snapshot audit hanya dari tabel `user` (hash ada di `account`) dan `auditSnapshot` membuang `password`; tes memeriksa isi `before`/`after` |
| Tes E2E menonaktifkan akun demo sehingga tes lain gagal | Hanya user uji per proyek dan worker yang diubah |
| Filter tanggal meleset sehari di sekitar tengah malam (T9) | `wibDayRange` diuji unit dan integrasi dengan catatan pukul 23.59 dan 00.00 WIB |
| Server action pencarian dipanggil bertubi-tubi saat mengetik | Jeda 200 ms dan batas 8 hasil; permintaan lama diabaikan bila sudah ada ketikan baru |
