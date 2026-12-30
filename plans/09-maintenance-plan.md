# PR 9: Maintenance plan

Rencana ini ditulis di plan mode dan ikut di-commit setelah disetujui. **Keputusan tim (21 Des 2026): P1-P5 semua A (sesuai rekomendasi).**

| | |
|---|---|
| Branch | `feat/09-maintenance-plan` dari `main` (bersih, `7d8bcff`) |
| Judul PR | `PR 9: Maintenance plan (daftar, form dengan panel dampak, detail, aktif/nonaktif, hapus)` |
| Acuan | tech.md §3, §4.2 (`maintenance_plans`, `maintenance_plan_items`), §4.3, §5.3, §5.4, §7, §11, §15 baris 9; PRD US-MP-01, US-IMP-02 AC3, BR-09, BR-12, BR-13, BR-14, BR-16, BR-18, §5 matriks, Lampiran A (Maintenance plan), Lampiran C (Maintenance plan); design.md §6.2, §6.3, HAL-10 (tab Maintenance), HAL-16, HAL-17, HAL-18, KOM-36, KOM-38, MOD-06 (nonaktifkan/aktifkan dan hapus maintenance plan); wireframe 03 (HAL-16 s.d. HAL-18) dan 05 (dialog maintenance plan) |

## Konteks dan tujuan

Tabel `maintenance_plans` dan `maintenance_plan_items` sudah ada sejak PR 3, dan PR 6 sudah memakainya di dua tempat: device yang pindah ke Stok/Pensiun menonaktifkan plan-nya, dan device yang dihapus ikut menghapus plan-nya. Tetapi belum ada cara membuat, melihat, atau mengelola plan; menu **Maintenance plan** di sidebar masih menuju halaman yang belum ada.

PR 9 membuka rilis R2 dengan bagian pertama maintenance:
1. **Daftar maintenance plan (HAL-16)** untuk semua peran, dengan cari, filter aktif/nonaktif dan device.
2. **Form maintenance plan (HAL-17)** untuk Admin: judul, device, interval, tenggat, teknisi bawaan yang tersaring sesuai keahlian (BR-12), dan checklist (KOM-38). Panel dampak (KOM-36) langsung muncul setelah device dipilih, karena WO preventif nantinya dibuat otomatis tanpa form (US-IMP-02 AC3).
3. **Detail maintenance plan (HAL-18)** dengan aksi Admin Ubah, Nonaktifkan/Aktifkan, dan Hapus (ditolak bila sudah punya riwayat WO, BR-14).
4. **Tab Maintenance di detail device (HAL-10)** berisi plan aktif device itu dan tombol "Tambah maintenance plan".

WO preventif dari plan dibuat cron di PR 11; WO dan riwayatnya di PR 10. Di PR 9 tabel "Work order yang dihasilkan" di HAL-18 sudah membaca tabel `work_orders`, tetapi masih kosong.

## AC dan aturan yang dicakup

| AC/aturan | Isi singkat |
|---|---|
| US-MP-01 AC1 | Plan dengan judul, device, interval (angka + hari/minggu/bulan), tenggat pertama, teknisi bawaan (opsional), dan checklist tersimpan dan aktif |
| US-MP-01 AC2, BR-16 | Device Stok atau Pensiun ditolak (tidak ada di pilihan dan ditolak server) |
| US-MP-01 AC3 | Admin menonaktifkan dan mengaktifkan kembali; dialog menyebut WO terbuka yang tetap ada. "Tidak menghasilkan WO baru" diuji di PR 11 (cron hanya memilih plan aktif) |
| US-MP-01 AC4, BR-14 | Plan dengan riwayat WO tidak dapat dihapus (MOD-06 varian informasi, saran menonaktifkan); tanpa riwayat dihapus permanen beserta checklist-nya |
| US-MP-01 AC5, BR-12 | Teknisi bawaan hanya teknisi aktif dengan keahlian cocok dengan kategori device function (atau Keduanya); dicek di form dan server |
| US-IMP-02 AC3 | KOM-36 tampil di HAL-17 setelah device dipilih |
| US-AUTH-03 AC1, PRD §5 | Semua action plan hanya Admin (dicek di server); HAL-16, HAL-18, dan tab Maintenance terbuka untuk semua peran tanpa tombol aksi |
| US-AUD-01 AC1 | Buat, ubah, nonaktif/aktif, dan hapus plan tercatat di audit log (checklist ikut di snapshot); MOD-09 menautkan plan ke HAL-18 |
| BR-13, T9 | Tenggat bertipe `date` WIB, selalu lewat `domain/dates.ts` dengan `today` sebagai parameter |
| NFR-08 | Seed 19 maintenance plan (bila P1 = A) |

Tidak dicakup: pembuatan WO preventif dan notifikasi (US-WO-01, US-NOTIF, PR 11), WO terbuka dan riwayat WO di tab Maintenance HAL-10 (PR 10), kalender (US-CAL-01, Should).

## Pertanyaan terbuka

**P1. Seed 19 maintenance plan di PR 9 atau ditunda?** PRD Lampiran A meminta 19 plan (18 aktif, 1 nonaktif): cek baterai UPS (3 bulan), bersihkan filter CRAC (1 bulan), update firmware switch ToR (6 bulan), cek fisik server (3 bulan).
- **A. Seed sekarang (rekomendasi).** 19 = `ups-01` + `crac-01`, `crac-02` + empat `sw-tor-0x` + 11 server aktif (semua kecuali `srv-lms-02`, yang dibiarkan tanpa plan agar bisa dipakai saat demo "Tambah maintenance plan") + `srv-old-01` (Pensiun, plan nonaktif, wireframe 03). Judul mengikuti wireframe (*"Cek baterai ups-01"*, *"Bersihkan filter crac-01"*, *"Update firmware sw-tor-01"*, *"Cek fisik server srv-db-01"*). Tenggat relatif terhadap hari ini, mengikuti mockup (hari demo = 9 Okt): `ups-01` +2 hari, `crac-01` +3, `sw-tor-01` +5, `srv-db-01` -3, `srv-old-01` 1 Mar tahun ini (sudah lewat, nonaktif); sisanya tersebar 2-12 minggu ke depan. Teknisi bawaan: UPS dan `crac-02` Joko, `crac-01` kosong (bahan "WO preventif tanpa teknisi" di PR 10), switch dan server Rina. Checklist UPS 5 item dari wireframe; lainnya 3-4 item. PR 10 boleh menyesuaikan tenggat saat menambah 16 WO demo. Kelebihan: HAL-16, HAL-18, dan tab Maintenance langsung berisi saat preview dan demo. Kekurangan: produksi perlu di-seed ulang setelah merge (menunggu persetujuan tim, sama seperti PR 7).
- **B. Tunda ke PR 10 bersama WO demo.** Kelebihan: tenggat plan dan WO disusun sekaligus, produksi cukup di-seed sekali. Kekurangan: preview PR 9 kosong, peninjau harus membuat plan sendiri.

**P2. Apa yang boleh diubah di mode ubah (HAL-17)?** PRD dan design.md tidak mengatur. WO preventif menyalin judul, device, tenggat, dan checklist saat dibuat, lalu BR-09 menghitung tenggat berikutnya dari tenggat WO yang ditutup.
- **A. (rekomendasi)** Device **tidak dapat diubah** setelah plan dibuat: tampil sebagai teks tetap dengan keterangan *"Device tidak dapat diganti. Buat maintenance plan baru untuk device lain."* (pola sama dengan model di form device). **Tenggat berikutnya terkunci selama plan punya WO terbuka**, dengan keterangan *"Tenggat berikutnya dihitung ulang saat WO-0012 selesai atau dibatalkan."*, karena BR-09 akan menimpanya. Judul, interval, teknisi bawaan, dan checklist selalu boleh diubah; perubahan berlaku untuk WO berikutnya, WO yang sudah ada tidak berubah. Kelebihan: riwayat WO selalu milik device plan-nya; tidak ada perubahan tenggat yang diam-diam tertimpa. Kekurangan: memindah plan ke device lain berarti membuat plan baru.
- **B.** Device boleh diganti selama plan belum punya riwayat WO; tenggat selalu boleh diubah. Kelebihan: lebih luwes. Kekurangan: dua aturan bersyarat lagi, dan tenggat yang diubah saat ada WO terbuka akan tertimpa BR-09 tanpa pemberitahuan.
- **C.** Semua boleh diubah. Kekurangan: WO lama bisa menunjuk device berbeda dari plan asalnya.

**P3. Tenggat sebelum hari ini.** Bila Admin mengisi tenggat yang sudah lewat, cron PR 11 langsung membuat WO yang sudah terlambat.
- **A. Ditolak (rekomendasi):** *"Tenggat tidak boleh sebelum hari ini."* Dicek di form dan server dengan `today` WIB, hanya untuk plan baru dan bila tanggalnya diubah. Plan yang tenggatnya sudah lewat (misalnya `srv-db-01` di seed) tetap bisa disimpan saat Admin hanya mengubah kolom lain. Hari ini sendiri boleh (BR-10: belum terlambat). Kelebihan: mencegah WO terlambat yang tidak disengaja. Kekurangan: mencatat jadwal yang sebenarnya sudah terlewat harus memakai tanggal hari ini.
- **B. Diizinkan.** Kelebihan: tanpa aturan tambahan. Kekurangan: WO terlambat langsung muncul di dashboard dan notifikasi Admin.

**P4. Mengaktifkan kembali plan yang tenggatnya sudah lewat.** Contoh: plan `srv-old-01` nonaktif dengan tenggat 1 Mar. Bila diaktifkan apa adanya, cron berikutnya membuat WO yang sudah terlambat berbulan-bulan.
- **A. Tenggat dimajukan per interval (rekomendasi).** Saat diaktifkan, bila tenggat berikutnya sebelum hari ini, tenggat ditambah interval berulang kali sampai tidak lagi sebelum hari ini (1 Mar + 3 bulan berulang → 1 Jun, 1 Sep, 1 Des, lalu 1 Mar tahun berikutnya bila hari ini 16 Des; contoh ini dikoreksi saat menulis dokumen, semula tertulis 1 Jan), mengikuti irama jadwalnya. Dialog menyebutnya: *"Tenggat berikutnya dimajukan dari 1 Mar 2026 menjadi 1 Mar 2027."* Fungsi murni `resumeDue(nextDue, interval, today)` di `domain/dates.ts`, diuji unit (akhir bulan, kabisat, tepat hari ini). Ditulis sebagai catatan di US-MP-01 AC3 (PRD v0.14). Kelebihan: tidak ada WO terlambat palsu, satu klik. Kekurangan: satu aturan baru di PRD.
- **B. Dibiarkan, dialog memperingatkan** bahwa WO akan langsung dibuat dan terlambat; Admin bisa mengubah tenggat lewat Ubah. Kekurangan: mudah terlewat, WO terlambat palsu.
- **C. Ditolak** sampai Admin mengubah tenggat lewat Ubah. Kekurangan: dua langkah, dan (bila P3 = A) Admin harus menghitung tanggal sendiri.

**P5. Teks dan tampilan yang belum ada di design.md.** Usulan berikut ditulis ke design.md v0.14; koreksi bila tidak setuju.
- **A. Pakai usulan ini (rekomendasi):**
  - Status plan (HAL-16, HAL-18): teks dengan ikon, bukan lencana: **Aktif** ikon `circle-check` warna `status-green`, **Nonaktif** ikon `circle-off` warna `ink-muted`.
  - Interval: *"setiap 3 bulan"*, *"setiap 2 minggu"*, *"setiap 14 hari"*. Angka 1-365.
  - Validasi HAL-17: *"Isi judul."*, *"Pilih device."*, *"Isi interval."*, *"Interval berupa bilangan bulat 1 sampai 365."*, *"Pilih satuan interval."*, *"Isi tenggat."*, *"Tenggat tidak boleh sebelum hari ini."* (P3), *"Tambahkan minimal satu item checklist."*, *"Isi teks item."*; dari server *"Device berstatus Stok atau Pensiun tidak dapat diberi maintenance plan."* dan *"Rina tidak dapat ditugaskan ke device ini (keahlian tidak cocok atau nonaktif). Pilih teknisi lain atau kosongkan."*
  - Keterangan pilihan tersembunyi (§6.2): device *"3 device disembunyikan: berstatus Stok atau Pensiun."*; teknisi *"Device kategori Fasilitas: menampilkan teknisi Fasilitas dan Keduanya."* (wireframe 03) dan, bila ada, *"1 teknisi disembunyikan: keahlian tidak cocok."* Teknisi nonaktif tidak disebut. Sebelum device dipilih kolom teknisi nonaktif dengan keterangan *"Pilih device terlebih dahulu."*
  - KOM-38: placeholder item *"Langkah pemeriksaan"*; tombol ikon berlabel pembaca layar *"Naikkan item"*, *"Turunkan item"*, *"Hapus item"*; item baru kosong dan langsung difokuskan.
  - Toast: *"Maintenance plan tersimpan"*, *"Maintenance plan dinonaktifkan"*, *"Maintenance plan diaktifkan"*, *"Maintenance plan dihapus"*.
  - MOD-06: nonaktifkan *"Nonaktifkan Cek baterai ups-01?"* / *"Tidak ada WO baru yang dibuat."* ditambah *" 1 WO terbuka (WO-0011) tetap ada."* bila ada (wireframe 05); aktifkan *"Aktifkan Cek baterai ups-01?"* / *"WO preventif dibuat otomatis 7 hari sebelum tenggat berikutnya (11 Okt 2026)."* atau kalimat P4; hapus *"Hapus Cek baterai ups-01?"* / *"Maintenance plan dan 5 item checklist-nya dihapus permanen."*; informasi hapus *"Cek baterai ups-01 tidak dapat dihapus"* / *"Maintenance plan ini punya 3 work order. Nonaktifkan maintenance plan ini agar tidak membuat WO baru."*; informasi aktifkan *"Cek fisik server srv-old-01 tidak dapat diaktifkan"* / *"Device srv-old-01 berstatus Pensiun. Ubah status device menjadi Aktif terlebih dahulu."*
  - Kosong: HAL-16 *"Belum ada maintenance plan."* (Admin: tombol tambah) / *"Tidak ada maintenance plan yang cocok."*; HAL-18 tabel WO *"Belum ada work order dari maintenance plan ini."*; tab Maintenance *"Belum ada maintenance plan aktif untuk device ini."*
  - Tab Maintenance HAL-10 (PR 9): tabel plan aktif (judul sebagai tautan ke HAL-18, interval, tenggat berikutnya, teknisi bawaan); di HP blok *"Maintenance (n)"*. Tombol "Tambah maintenance plan" untuk Admin hanya bila device Aktif atau Maintenance, sama dengan "Sambungkan".
- **B.** Tim mengubah sebagian (sebutkan yang mana).

## Keputusan tanpa pertanyaan (ruang yang diberi dokumen; koreksi bila tidak setuju)

- **Form (HAL-17):** halaman penuh (TPL-03) dengan `useUnsavedGuard`; Simpan mode ubah nonaktif sampai ada perubahan (`disabled={mode ubah && !isDirty}`, pelajaran PR 8). Pintu masuk dari HAL-10 memakai `?device=<id>`. Setelah Simpan: toast lalu HAL-18. Batal kembali ke asal: HAL-10 tab Maintenance (`?tab=maintenance`), HAL-18 (mode ubah), atau HAL-16.
- **Panel dampak di form:** diambil lewat server action baca `getPlanDeviceImpact(deviceId)` (Admin saja) saat device dipilih, memakai `getImpactPanel` yang sama dengan HAL-10, sama dengan pola KOM-31 PR 8 (tech.md T4). Mode ubah memuat panel dari server bersama halaman. Selama memuat tampil kerangka (KOM-16).
- **Teknisi bawaan (BR-12):** fungsi murni `canAssignTechnician(tech, category)` di `domain/plan-rules.ts`: peran Teknisi, tidak nonaktif, dan keahlian = kategori atau Keduanya. Dipakai form, server, dan nanti PR 10 (penugasan WO). Server memeriksa setiap kali Simpan. Bila teknisi bawaan yang tersimpan sudah tidak memenuhi syarat (dinonaktifkan atau keahliannya diganti), form mode ubah tetap menampilkannya dengan keterangan *"(tidak memenuhi syarat)"* dan pesan di bawah kolom, sehingga Admin sadar dan menggantinya; cron PR 11 tetap memeriksa BR-12 saat menugaskan.
- **Checklist disimpan ganti-semua** (pola port template PR 5): ubah plan menghapus lalu menyisipkan ulang item dalam transaksi yang sama. Aman karena checklist WO adalah salinan, tanpa FK ke item plan. Teks item 1-200 karakter, paling banyak 30 item; judul 1-120 karakter. Judul tidak harus unik (dua device boleh punya plan berjudul sama).
- **Aktif/nonaktif dan hapus:** aktifkan ditolak bila device Stok atau Pensiun (BR-16: plan aktif menghasilkan WO, dan WO hanya untuk device Aktif/Maintenance). Hapus ditolak bila ada WO apa pun dengan `plan_id` itu (BR-14); FK RESTRICT `work_orders.plan_id` tetap pengaman terakhir (23503 → pesan yang sama). Nonaktifkan/aktifkan plan yang statusnya sudah sama tidak menulis audit (pola PR 8).
- **Kunci baris:** `createPlan` dan `activatePlan` mengunci device `FOR SHARE` lalu plan `FOR UPDATE`, urutan sama dengan `leaveService` (device → plan), sehingga plan tidak lolos dibuat atau diaktifkan bersamaan dengan device yang dipindah ke Stok/Pensiun. `updatePlan` dan `deletePlan` mengunci plan `FOR UPDATE` dan menghitung WO di transaksi yang sama.
- **Audit:** entitas `maintenance_plan`, aksi `create`, `update` (termasuk nonaktif/aktif lewat field `active`, tanpa nilai enum baru, jadi tanpa migrasi), `delete`. Snapshot = kolom plan + `items` (daftar teks checklist berurutan). `audit-diff.ts` diberi label *"Checklist"* untuk `items`; `auditEntityHref` maintenance plan → `/maintenance-plans/[id]`. Audit ditulis setelah item disimpan (satu catatan per aksi).
- **Daftar (HAL-16):** cari judul atau nama device (*"Cari judul atau device"*, wireframe 03); filter status (Aktif/Nonaktif) dan device (hanya device yang punya plan); urut aktif dulu, lalu tenggat berikutnya terdekat, lalu judul; 25 baris per halaman (TPL-01). Kolom tenggat memakai format tanggal biasa; penanda terlambat milik WO (BR-10), bukan plan.
- **Detail (HAL-18):** seksi berurutan sesuai design.md; menu titik tiga berisi Nonaktifkan/Aktifkan dan Hapus. Tabel WO (nomor, tenggat, teknisi, status) membaca `work_orders` terbaru dulu; nomor menjadi tautan ke HAL-15 di PR 10.
- **revalidatePath:** `/maintenance-plans`, detail plan, dan detail device terkait.
- **Tanpa migrasi.** Kolom, CHECK `interval_value > 0`, enum `interval_unit`, dan FK sudah ada sejak PR 3.

## Dependensi baru

Tidak ada. KOM-38 dibangun dari `Input` dan `Button` yang ada (ikon Lucide `ChevronUp`, `ChevronDown`, `Trash2`), daftar item memakai `useFieldArray` dari react-hook-form yang sudah terpasang.

## Rancangan

**Domain (murni, diuji unit)**
- `src/domain/schemas/plans.ts`: skema buat dan ubah (judul, device, interval 1-365, satuan, tenggat ISO, teknisi opsional, checklist 1-30 item dengan teks dipangkas).
- `src/domain/plan-rules.ts`: `canAssignTechnician` (BR-12), `canHavePlan(deviceStatus)` (BR-16), `checkPlanDue(nextDue, stored, today)` (P3), `planDueLocked(openWo)` (P2), `canDeletePlan(woCount)` (BR-14), `planActivation(device, plan, today)` (BR-16 + P4).
- `src/domain/plan-messages.ts`: kalimat MOD-06 (nonaktifkan, aktifkan, hapus, informasi), pesan teknisi, keterangan pilihan tersembunyi.
- `src/domain/dates.ts`: `resumeDue(nextDue, value, unit, today)` (P4).
- `src/lib/format.ts`: `formatInterval(value, unit)` → *"setiap 3 bulan"*.
- `src/domain/audit-diff.ts`: field `items`, tautan maintenance plan.

**Server**
- `src/server/actions/plans.ts`: `createPlan`, `updatePlan`, `deactivatePlan`, `activatePlan`, `deletePlan` dengan `adminMutation`, dan action baca `getPlanDeviceImpact`.
- `src/server/queries/plans.ts`: `listPlans`, `getPlanFilterDevices`, `getPlanDetail` (dengan item dan WO), `getPlanForEdit`, `getPlanFormOptions` (device Aktif/Maintenance dengan lokasi singkat dan kategori, teknisi dengan keahlian dan status), `getDevicePlans` (tab Maintenance).

**UI**
- Halaman `src/app/(app)/maintenance-plans/` (`page.tsx`, `new/page.tsx`, `[id]/page.tsx`, `[id]/edit/page.tsx`, `load.ts`); form `requireRole('admin')`, daftar dan detail `requireUser()`.
- `src/components/sirama/plan-form.tsx` (HAL-17), `checklist-editor.tsx` (KOM-38), `plan-actions.tsx` (menu HAL-18 dan MOD-06), `plan-status.tsx` (teks + ikon), dan (ditambahkan saat mengerjakan) `device-plans.tsx` (tab Maintenance HAL-10) serta `wo-status-badge.tsx` (lencana status WO di tabel HAL-18, dipakai lagi PR 10).
- `src/app/(app)/devices/[id]/page.tsx`: tab dan blok Maintenance.

**Seed (bila P1 = A)**
- `db/seed/plans.ts`: 19 plan beserta checklist, satu insert untuk plan dan satu untuk item; dicek `canHavePlan` dan `canAssignTechnician` yang sama dengan action. `reset.ts` dan ringkasan `pnpm db:seed` ditambah jumlah plan.

## Tes yang ditulis

**Unit (perkiraan 45-60 tes)**
- `plan-schemas.test.ts`: kolom wajib, interval 1-365 bilangan bulat, satuan, tanggal tidak valid, checklist kosong ditolak, item dipangkas dan item kosong ditolak, batas 30 item dan 200 karakter, teknisi kosong menjadi `null`.
- `plan-rules.test.ts`: BR-12 untuk setiap kombinasi keahlian × kategori, Teknisi nonaktif, peran bukan Teknisi; BR-16 per status device; tenggat sebelum hari ini (baru, diubah, tidak diubah, tepat hari ini); kunci tenggat saat WO terbuka; hapus dengan dan tanpa WO; aktivasi (device Pensiun ditolak, tenggat lewat dimajukan, tenggat belum lewat tetap).
- `plan-messages.test.ts`: kalimat MOD-06 dengan dan tanpa WO terbuka, aktifkan dengan dan tanpa tenggat dimajukan, informasi hapus dan aktifkan, keterangan pilihan tersembunyi.
- `dates.test.ts` (judul baru): `resumeDue` hari/minggu/bulan, 31 Jan + bulan, kabisat, tenggat tepat hari ini tidak dimajukan, lewat satu hari, lewat bertahun-tahun.
- `format.test.ts` (judul baru): `formatInterval`.
- `audit-diff.test.ts` (judul baru): checklist plan tampil sebagai daftar; tautan maintenance plan.

**Integrasi (perkiraan 30-40 tes)**
- `plan-actions.test.ts`: buat → plan aktif dengan item berurutan dan satu audit beserta checklist (AC1); device Stok/Pensiun ditolak (AC2); teknisi keahlian tidak cocok, nonaktif, atau bukan Teknisi ditolak, cocok dan Keduanya diterima (AC5); tenggat sebelum hari ini ditolak (P3); ubah judul/interval/checklist (item diganti, audit sebelum-sesudah), Simpan tanpa perubahan tanpa audit, device tidak berubah walau dikirim, tenggat terkunci saat ada WO terbuka (P2, WO disisipkan langsung); nonaktifkan dan aktifkan (AC3), aktifkan device Pensiun ditolak, tenggat lewat dimajukan (P4); hapus tanpa WO (item ikut terhapus) dan dengan WO ditolak (AC4); kelima action dan `getPlanDeviceImpact` ditolak untuk Teknisi dan Viewer serta tanpa login; `not_found`.
- `plan-queries.test.ts`: daftar, cari judul dan device, filter status dan device, urutan, detail dengan item dan WO, pilihan form (hanya device Aktif/Maintenance, teknisi dengan status keahlian), plan aktif per device.
- `seed.test.ts` (judul baru, bila P1 = A): 19 plan (18 aktif, 1 nonaktif), tenggat relatif terhadap hari ini, teknisi bawaan lolos BR-12.

**E2E (desktop + HP)**, `maintenance-plans.spec.ts`, memakai device uji sendiri (`tests/e2e/fixtures/devices.ts`) dengan judul plan berisi nama proyek, nomor worker, dan cap waktu; dibersihkan di `afterAll` hanya miliknya sendiri:
1. Admin membuka device uji → tab Maintenance → "Tambah maintenance plan" → device terisi dan panel dampak tampil → teknisi tersaring (Rina ada, Joko tidak untuk device IT) → checklist tambah, naik/turun, hapus → Simpan → HAL-18 dengan toast, lalu tampil di HAL-16 dan tab Maintenance.
2. Validasi: checklist kosong dan tenggat kemarin ditolak di form; device Stok tidak ada di pilihan beserta keterangannya.
3. Ubah: Simpan nonaktif sampai ada perubahan, device tampil sebagai teks tetap, label "Tenggat berikutnya"; interval diubah → HAL-18 menampilkan interval baru.
4. Nonaktifkan (MOD-06) → status Nonaktif dan hilang dari tab Maintenance → Aktifkan → Hapus (MOD-06) → kembali ke HAL-16; plan dengan WO (disisipkan langsung) → Hapus memunculkan varian informasi.
5. Viewer dan Teknisi: HAL-16 dan HAL-18 terbuka tanpa tombol aksi; `/maintenance-plans/new` → "Akses ditolak".

Semua alur modal dan form memanggil `jeda(page)`; spec baru dijalankan dengan `--repeat-each=2` sebelum push. Selama mengerjakan hanya typecheck, lint, semua unit, dan berkas integrasi/E2E yang terdampak, tidak bersamaan; suite penuh di CI.

## Dokumen yang diperbarui

- PRD v0.14: catatan US-MP-01 (P2, P3, P4 bila dipilih A; aktifkan ditolak untuk device Stok/Pensiun); Lampiran A rincian 19 plan (bila P1 = A); riwayat revisi.
- design.md v0.14: HAL-10 tab Maintenance (bagian PR 9), HAL-16, HAL-17, HAL-18, KOM-38, MOD-06 maintenance plan (teks P5); riwayat revisi.
- tech.md v0.11: §3 berkas baru, §5.3 (`resumeDue`, BR-12, aktivasi), §5.4, §7 (action plan, kunci, checklist ganti-semua), §11 seed plan; riwayat revisi.
- Wireframe 03 dan 05 bila terdampak.
- `docs/penjelasan/pr-09-maintenance-plan.md`, `docs/penjelasan/README.md`, `DOKUMEN.md`, `README.md` dan `specs/README.md` (versi spec), `docs/devlog.md`.

## Risiko

| Risiko | Mitigasi |
|---|---|
| Tenggat meleset sehari di sekitar tengah malam WIB (T9, area rawan) | Semua perbandingan lewat `todayWIB` dan fungsi `dates.ts` dengan `today` sebagai parameter; unit test di batas hari |
| Plan dibuat atau diaktifkan bersamaan dengan device dipindah ke Stok/Pensiun | Kunci device `FOR SHARE` sebelum memeriksa status, urutan sama dengan `leaveService` |
| Teknisi bawaan tidak lagi memenuhi BR-12 setelah user diubah | Server memeriksa setiap Simpan; form menandai teknisi yang tidak memenuhi syarat; cron PR 11 memeriksa ulang |
| Tes E2E mengubah plan demo sehingga hitungan tes lain berubah | Hanya plan di device uji milik worker sendiri; tes tidak menghitung jumlah plan demo |

## Tambahan setelah tinjauan preview (22 Des 2026)

Tim meninjau preview dan menemukan dua hal. Keduanya disetujui dikerjakan di PR 9 (sesuai rekomendasi):

1. **Panel dampak ups-01 membingungkan.** Hitungannya benar, tetapi data demo kelistrikannya tidak realistis: ups-01 menyuplai PDU-A sekaligus PDU-B di RK-A01 dan RK-A02, PDU-B RK-A03 dan RK-A04 tidak punya sumber, dan hanya server yang punya cable daya. Judul "18 device terhubung ke ups-01" juga terbaca seolah 18 cable langsung.
   - Data (PRD keputusan 50): `ups-02` baru untuk jalur B; ups-01 → 4 PDU-A, ups-02 → 4 PDU-B; switch ToR, core switch, firewall, dan storage ikut dicolok ke PDU-A dan PDU-B; `PSU2` `srv-backup-01` sengaja kosong sebagai contoh device yang ikut mati. 35 device, 61 cable. `ups-02` ditaruh paling akhir agar asset tag lain tetap.
   - Tampilan (design.md KOM-36): judul *"23 device terhubung ke ups-01: 4 langsung, 19 lewat device lain"*; keterangan kelompok *"Bila ups-01 dimatikan: 5 ikut mati dan 18 tetap menyala lewat jalur cadangan."*
   - Diagram dari Claude (halaman artifact) dipakai untuk menjelaskan; diagram otomatis di aplikasi tetap fitur Could ("visual graf topologi"), ditunda sampai Must selesai.
2. **Menu titik tiga di tabel device (HAL-08) dan maintenance plan (HAL-16)** agar seragam dengan tabel lain. Isinya sama dengan header detail: device (Ubah, Pindah ke stok, Pensiunkan, Hapus), plan (Ubah, Nonaktifkan/Aktifkan, Hapus). Angka MOD-06 dibaca saat item dipilih lewat action baca `getDeviceActionData`/`getPlanActionData` (Admin), agar daftar tidak menghitung dampak 25 baris sekaligus.

Tes tambahan: unit (`impactPanel` direct/outcomes, judul dan ringkasan panel), integrasi (seed 35/61, panel ups-01/ups-02/pdu-a04-a, action data menu dan hak aksesnya, tes lain yang bergantung pada label cable), E2E (panel ups-01 baru, menu baris device dan plan, Viewer tanpa menu baris).
