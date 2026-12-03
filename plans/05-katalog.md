# PR 5: Katalog

Rencana ini disalin apa adanya ke `plans/05-katalog.md` (ikut di-commit) setelah disetujui.

| | |
|---|---|
| Branch | `feat/05-katalog` dari `main` (bersih, `ceb8d55`) |
| Judul PR | `PR 5: Katalog (manufacturer, device function, model + port template)` |
| Acuan | tech.md §3, §4.2, §4.3, §7, §11, §15 baris 5; PRD E3 (US-CAT-01, US-CAT-02, US-CAT-03), BR-14, BR-20, BR-22, §5 matriks, Lampiran A, C; design.md §4.3, §5.1, §6.1-§6.4, TPL-01 s.d. TPL-04, HAL-20 s.d. HAL-24, MOD-04, MOD-05, MOD-06, KOM-08, KOM-09, KOM-18, KOM-19, KOM-39; wireframe 04 |

## Konteks dan tujuan

Tabel katalog (`manufacturers`, `device_functions`, `models`, `port_templates`) sudah ada sejak PR 3, tetapi belum ada halaman, action, maupun data demo. PR 6 (device) membutuhkan model dan device function untuk membuat device dan menyalin port. PR 5 membuat empat halaman katalog (HAL-20 s.d. HAL-24), modal MOD-04/MOD-05, form model halaman penuh dengan editor port template (KOM-39), serta seed katalog Lampiran A. Karena ini halaman daftar pertama (TPL-01), PR 5 juga membuat tabel data (KOM-19), bar cari (KOM-18), checkbox (KOM-08), dan pilihan tersegmen (KOM-09) yang dipakai ulang PR 6 dst.

## Keputusan sesi ini (sudah dijawab tim)

1. **US-CAT-03 (Should) ikut PR 5:** pola rentang (`port[1-48]`) dan "Duplikat model".
2. **Seed katalog di PR 5** (daftar di bawah). Seed produksi setelah merge tetap menunggu persetujuan tim.
3. **Model yang dipakai device: tinggi dan full-depth dikunci.** Tampil sebagai teks tetap dengan keterangan; server juga menolak. Nama, manufacturer, daya maksimum, dan port template tetap bisa diubah. Ditulis sebagai US-CAT-02 AC6 (PRD v0.10) dan teks HAL-23 (design.md v0.9).
4. **Kategori device function boleh diubah walau dipakai device.** Berlaku untuk penugasan berikutnya; WO dan maintenance plan yang ada tidak berubah (BR-12 dicek saat menugaskan, PR 9-10). Dicatat di PRD US-CAT-01.
5. **Video E2E: jeda terarah saat evidence.** Helper `jeda(page)` di tes katalog: sekitar 1 detik setelah modal/form terbuka, sebelum Simpan, dan setelah toast. Aktif hanya bila `E2E_JEDA=1`, yang diset `pnpm test:evidence`; CI dan `pnpm test:e2e` tetap cepat.

Keputusan tanpa pertanyaan (ruang yang diberi tech.md/design.md; dicatat di tech.md v0.6):
- **Tabel daftar memakai parameter URL** (`?q=`, `?page=`, `?manufacturer=`): Server Component membaca, query memfilter dan memotong 25 baris di database. Pola yang sama dipakai HAL-08 (device) yang barisnya banyak; URL bisa dibagikan.
- **Port template disimpan ganti-semua**: ubah model menghapus lalu menyisipkan ulang port template di transaksi yang sama. Aman karena port device tidak punya FK ke port template (BR-20), sehingga AC4 terpenuhi dengan sendirinya.
- **Pola rentang dijabarkan di skema Zod bersama** (fungsi domain), jadi browser dan server menghasilkan daftar yang sama; nama ganda dicek setelah penjabaran.
- **Audit model** menyimpan spesifikasi beserta daftar port template (nama, jenis, konektor, uplink) di `before`/`after`, agar perubahan port template terlihat di audit log.
- **Kunci baris**: `updateModel` mengunci baris model (`FOR UPDATE`) sebelum menghitung device; catatan untuk PR 6: pembuatan device membaca model dengan `FOR SHARE` agar tidak lolos bersamaan dengan perubahan tinggi.
- Tinggi 0 menyimpan `full_depth = false` (Lampiran C: tidak berlaku untuk 0U); kolom full-depth disembunyikan (HAL-23).
- Uplink otomatis dimatikan bila jenis port diganti dari Data (BR-22; CHECK database sudah ada).
- Model tanpa port template boleh (misalnya panel penutup).
- Satu pola paling banyak 256 port; angka awal ≤ angka akhir; bilangan bulat tidak negatif.
- `validationFailure` (`server/actions/result.ts`) menulis kunci kolom lengkap (`portTemplates.3.name`), agar error port tampil di barisnya. Kunci kolom datar tidak berubah.
- Warna contoh di HAL-21 memakai `lib/function-colors.ts` (design.md §4.3): CRAC = "Lainnya" (wireframe menulis abu kebiruan; design.md menang).
- "Buang perubahan?" di form halaman penuh (HAL-23): tombol Batal, klik tautan di dalam aplikasi (pendengar klik fase capture), dan tutup/muat ulang tab (`beforeunload`). Dibuat sebagai hook yang dipakai ulang HAL-09 dst.
- Di HP, setiap port di KOM-39 tampil sebagai blok bertumpuk (nama, jenis, konektor, uplink, hapus), bukan tabel lebar.
- Baris HAL-20 dan HAL-21 tidak bisa diklik (tidak punya halaman detail); hanya menu titik tiga.

## Dependensi baru

Tidak ada. Checkbox dan pilihan tersegmen memakai `radix-ui` (Checkbox, RadioGroup) yang sudah terpasang; baris port memakai `useFieldArray` dari `react-hook-form`.

## Rancangan

**Domain murni (`src/domain/`)**
- `port-pattern.ts`: `parsePortPattern(name)` → `{ prefix, start, end, suffix } | null`; `expandPortPattern(name)` → daftar nama atau error (`invalid`, `too_many`); `patternPreview(name)` → *"Akan menjadi 48 port: port1 sampai port48"* (US-CAT-03 AC1).
- `catalog-rules.ts`: `modelSpecLocked(deviceCount)`, `specChangeBlocked(before, after, deviceCount)` (keputusan 3); `duplicateNames(names)` → indeks baris ganda (US-CAT-02 AC3); `duplicateModelDraft(model)` → salinan dengan nama *"[nama] (salinan)"* (US-CAT-03 AC2); `normalizeModelSpec` (0U → full-depth false).
- `catalog-messages.ts`: kalimat penolakan hapus (BR-14, US-CAT-01 AC2, US-CAT-02 AC5), nama ganda, keterangan spesifikasi terkunci, pemberitahuan port template untuk model yang dipakai.
- `schemas/catalog.ts`: Zod manufacturer, device function (kategori wajib, AC1), model + `portTemplates` (pola dijabarkan, nama unik, uplink hanya Data), skema ubah/hapus.

**Server**
- `server/queries/catalog.ts` (menerima `db`): `listManufacturers(db, { q, page })` + jumlah model; `listDeviceFunctions(db, { q, page })` + jumlah device; `listModels(db, { q, manufacturerId, page })` + jumlah port dan device; `getModelDetail(db, id)` (spesifikasi, port template urut `position`, device yang memakai); `getModelForEdit`; `getManufacturerOptions`.
- `server/actions/catalog.ts`: `createManufacturer`, `updateManufacturer`, `deleteManufacturer`, `createDeviceFunction`, `updateDeviceFunction`, `deleteDeviceFunction`, `createModel`, `updateModel`, `deleteModel`. Pola `server/actions/locations.ts` (`adminMutation`: `authorize("admin")` → Zod → transaksi → aturan domain → `writeAudit` → `revalidatePath` katalog + `/locations` + `/racks/[id]`); 23505/23503 dipetakan ke pesan yang sama lewat `server/db/errors.ts`. `adminMutation` dipindah ke `server/actions/mutation.ts` agar dipakai kedua berkas (daftar path revalidasi jadi parameter).
- `server/actions/result.ts`: kunci `fieldErrors` dengan path lengkap.

**UI (`components/ui`, dipakai ulang)**
- `checkbox.tsx` (KOM-08), `segmented-control.tsx` (KOM-09, RadioGroup; terpilih `surface` + `ink`), `data-table.tsx` (KOM-19: kepala kolom, baris bisa diklik, menu baris, kolom angka tabular, geser di HP dengan kolom pertama menempel, pagination *"Menampilkan 1-25 dari 87 model"*), `filter-bar.tsx` (KOM-18: cari dengan jeda ketik, pilihan filter, chip filter aktif).

**UI (`components/sirama`)**
- `catalog-forms.tsx`: MOD-04, MOD-05 dalam `FormDialog` (pola `location-forms.tsx`).
- `catalog-manager.tsx`: state modal + MOD-06 hapus/informasi untuk HAL-20/HAL-21 (pola `location-manager.tsx`).
- `model-form.tsx`: HAL-23 (TPL-03) bagian Spesifikasi + `port-template-editor.tsx` (KOM-39: baris, pola rentang + pratinjau, total, ganda ditandai per baris, uplink hanya Data, tata letak HP bertumpuk).
- `use-unsaved-guard.ts`: "Buang perubahan?" untuk form halaman penuh.

**Halaman (`src/app/(app)/`)**
- `manufacturers/page.tsx` (HAL-20), `device-functions/page.tsx` (HAL-21), `models/page.tsx` (HAL-22), `models/new/page.tsx` (HAL-23 tambah; `?from=<id>` = duplikat), `models/[id]/page.tsx` (HAL-24), `models/[id]/edit/page.tsx` (HAL-23 ubah). Halaman form `requireRole("admin")` (peran lain HAL-29); halaman lain semua peran, tombol hanya untuk Admin. Breadcrumb *Katalog > Model > Dell PowerEdge R650*. Tautan device di HAL-24 ke `/devices/[id]` (HAL-30 sampai PR 6, sama dengan keputusan PR 4).

**Seed (`db/seed/catalog.ts`)**, dipanggil `resetDemoData` setelah lokasi; port template dibuat lewat `expandPortPattern` yang sama. `SeedSummary` bertambah `manufacturers`, `deviceFunctions`, `models`.

Device function (8): Server, Switch, Firewall, Storage, Patch panel (IT); PDU, UPS, CRAC (Fasilitas).

| Manufacturer | Model | U | Full-depth | Daya maks. | Port template | Dipakai (PR 6) |
|---|---|---|---|---|---|---|
| Dell | PowerEdge R650 | 1 | Ya | 800 W | `eth[0-1]` Data RJ45 uplink; `PSU[1-2]` Power inlet C14 (4) | Server di rack |
| Dell | PowerEdge R750 | 2 | Ya | 1.100 W | sama dengan R650 (4) | Server di rack |
| Dell | PowerEdge R640 | 1 | Ya | 750 W | sama dengan R650 (4) | Device Pensiun/Stok |
| Dell | PowerVault ME5024 | 2 | Ya | 580 W | `data[1-4]` Data SFP+ uplink; `PSU[1-2]` C14 (6) | Storage RK-A04 |
| Cisco | Catalyst C9300-48T | 1 | Tidak | 350 W | `port[1-48]` Data RJ45; `uplink[1-4]` Data SFP+ uplink; `PSU[1-2]` C14 (54) | Switch ToR |
| Cisco | Nexus 93180YC-FX | 1 | Ya | 1.100 W | `eth[1-48]` Data SFP28; `PSU[1-2]` C14 (50) | Core switch |
| Fortinet | FortiGate 600F | 1 | Ya | 450 W | `port[1-16]` Data RJ45; `PSU[1-2]` C14 (18) | Firewall |
| APC | AP8941 | 0 | — | — | `inlet` Power inlet IEC 60309; `outlet[1-24]` Power outlet C13 (25) | PDU-A/PDU-B |
| APC | Smart-UPS SRT10K | 6 | Ya | — | `inlet` Power inlet; `outlet[1-6]` Power outlet C19 (7) | UPS (lantai) |
| Vertiv | Liebert CRV | 42 | Ya | 4.500 W | `inlet` Power inlet (1) | CRAC (lantai) |
| Panduit | CP48BLY | 1 | Tidak | — | `port[1-48]` Data RJ45 (48) | Patch panel |

Angka daya dipilih agar estimasi RK-A01 di PR 6 = 4.300 W (PRD Lampiran A): 3 × R650 (2.400) + C9300 (350) + Nexus (1.100) + FortiGate (450); 2 PDU tanpa data daya dilaporkan terpisah (BR-19). HPE di wireframe 04 tidak dipakai (Lampiran A menang); masuk daftar "Perlu dicek" `DOKUMEN.md`. Daftar ini ditambahkan ke PRD Lampiran A agar tidak lagi hanya ringkasan.

## Teks UI baru (design.md v0.9; ditinjau ulang di preview)

| Tempat | Teks |
|---|---|
| MOD-04 | *"Isi nama manufacturer."*; ganda *"Nama manufacturer sudah dipakai. Pakai nama lain."*; toast *"Manufacturer tersimpan"* |
| MOD-05 | *"Isi nama device function."*; *"Pilih kategori."*; ganda *"Nama device function sudah dipakai. Pakai nama lain."*; toast *"Device function tersimpan"* |
| HAL-23 spesifikasi | *"Pilih manufacturer."*; *"Isi nama model."*; ganda *"Nama model sudah dipakai untuk manufacturer Dell. Pakai nama lain."*; tinggi *"Tinggi harus 0 sampai 60U."* dengan bantuan *"Isi 0 untuk device 0U, misalnya PDU vertikal."*; daya *"Daya maksimum tidak boleh negatif. Kosongkan bila tidak diketahui."*; terkunci *"Tinggi dan full-depth tidak dapat diubah karena model ini dipakai 8 device."*; toast *"Model tersimpan"* |
| KOM-39 | *"Isi nama port."*; ganda *"Nama sudah dipakai di model ini."* (wireframe); pola *"Pola tidak valid. Contoh: port[1-48]."*; *"Satu pola paling banyak 256 port."*; kosong *"Belum ada port template."*; total *"Total: 54 port template."* |
| MOD-06 informasi | *"Manufacturer ini masih dipakai 2 model. Hapus model-nya terlebih dahulu."*; *"Device function ini masih dipakai 12 device. Ganti device function device tersebut terlebih dahulu."*; *"Model ini masih dipakai 8 device. Hapus device-nya terlebih dahulu."* |
| MOD-06 hapus model | *"Hapus model Dell PowerEdge R650?"* / *"Model dan 4 port template-nya dihapus permanen."*; toast *"Model dihapus"* (juga *"Manufacturer dihapus"*, *"Device function dihapus"*) |
| Keadaan kosong | *"Belum ada manufacturer tercatat."*, *"Belum ada device function tercatat."*, *"Belum ada model tercatat."*, hasil cari kosong *"Tidak ada model yang cocok."*; HAL-24 *"Belum ada device dengan model ini."* |

## AC dan aturan yang dicakup

| AC/aturan | Bukti |
|---|---|
| US-CAT-01 AC1 kategori wajib | unit skema, integrasi, E2E |
| US-CAT-01 AC2 hapus ditolak dengan jumlah | unit pesan, integrasi (manufacturer → model, device function → device), E2E |
| US-CAT-01 AC3 rename tampil di device | integrasi (query detail rack menampilkan nama baru) |
| US-CAT-02 AC1, AC2 model + port template | integrasi, E2E |
| US-CAT-02 AC3 nama port ganda ditolak | unit, integrasi, E2E |
| US-CAT-02 AC4 device lama tidak berubah | integrasi (port device tetap setelah template diganti), E2E (pemberitahuan) |
| US-CAT-02 AC5 hapus model dipakai | unit pesan, integrasi, E2E |
| US-CAT-02 AC6 (baru) spesifikasi terkunci | unit, integrasi, E2E |
| US-CAT-03 AC1 pola rentang | unit, integrasi (48 template), E2E |
| US-CAT-03 AC2 duplikat model | unit, E2E |
| BR-14 master data, BR-20, BR-22 uplink hanya Data | unit + integrasi |
| US-AUTH-03 AC1/AC2, US-AUD-01 AC1 | integrasi (setiap action ditolak untuk Teknisi dan Viewer; satu baris audit per action), E2E (Viewer tanpa tombol, form model HAL-29) |

## Tes yang ditulis

- **Unit:** `port-pattern.test.ts`, `catalog-rules.test.ts`, `catalog-messages.test.ts`, `catalog-schemas.test.ts`, `action-result.test.ts` (kunci kolom bertingkat). Pemeriksaan token PR 1 otomatis bertambah satu tes per berkas sumber baru; angka unit PR 5 diambil dari tabel "Tes per PR".
- **Integrasi:** `catalog-actions.test.ts` (9 action: Admin berhasil + audit, Teknisi/Viewer ditolak, nama ganda, hapus ditolak/berhasil, kunci spesifikasi, AC4, pola lewat action), `catalog-queries.test.ts` (jumlah, cari, filter, pagination, detail), `seed.test.ts` diperbarui (6/8/11 dan jumlah port per model).
- **E2E** `tests/e2e/catalog.spec.ts` (desktop + HP, nama data memuat nama proyek, pembersihan per worker, `jeda()` saat evidence):
  1. Device function: simpan tanpa kategori ditolak, tambah, ubah nama, hapus (US-CAT-01 AC1).
  2. Manufacturer: tambah, ubah; hapus manufacturer yang dipakai model ditolak dengan jumlah, lalu dihapus setelah kosong (AC2).
  3. Model: tambah dengan pola rentang (pratinjau dan total), nama port ganda ditandai, simpan, detail menampilkan port template (US-CAT-02 AC1-AC3, US-CAT-03 AC1).
  4. Duplikat model dari HAL-24: form berisi salinan dan pemberitahuan, simpan setelah ganti nama (US-CAT-03 AC2).
  5. Model dipakai device uji (disisipkan langsung, pola `fixtures/rack-devices.ts`): pemberitahuan port template, tinggi terkunci, hapus ditolak (AC4, AC5, AC6).
  6. Viewer: halaman katalog terbaca tanpa tombol tambah; `/models/new` menampilkan HAL-29.
  7. Form model yang diubah lalu Batal/tautan sidebar memunculkan "Buang perubahan?".
- `tests/e2e/pace.ts` (`jeda`), `scripts/test-evidence.mjs` menyetel `E2E_JEDA=1` untuk langkah E2E.

## Dokumen yang diperbarui

- `specs/PRD.md` v0.10: US-CAT-02 AC6; catatan kategori di US-CAT-01; daftar katalog demo di Lampiran A; riwayat revisi.
- `specs/design.md` v0.9: teks di atas (MOD-04, MOD-05, HAL-20 s.d. HAL-24, KOM-39 termasuk tata letak HP, MOD-06); riwayat revisi.
- `specs/tech.md` v0.6: §3 (berkas baru), §7 (`mutation.ts`, kunci kolom bertingkat), tabel daftar dengan parameter URL, port template ganti-semua, kunci model untuk PR 6, `E2E_JEDA` di §12, §11 seed katalog; riwayat.
- `CLAUDE.md`: helper `jeda()` untuk tes dengan alur modal/form.
- `docs/penjelasan/pr-05-katalog.md` (pola PR 4), `docs/penjelasan/environment-variable.md` (`E2E_JEDA`, khusus tes, tidak di `.env`).
- `DOKUMEN.md`, `README.md`/`specs/README.md` (versi spec), `docs/testing/` (`pnpm test:evidence`).
- Setelah merge: `docs/devlog.md` (sesi 17, "Status saat ini"), baris Build di `README.md`.

## Urutan kerja

1. Cek `DATABASE_URL` di `.env.local` = host branch `dev` (`ep-green-mountain`). Branch `feat/05-katalog`, salin rencana ke `plans/05-katalog.md`.
2. Domain + skema + unit test (merah lalu hijau).
3. `result.ts`, `mutation.ts`, query + action katalog + tes integrasi.
4. Seed katalog + tes seed; `pnpm db:seed` ke `dev`.
5. Komponen UI dasar (tampil di `/dev/components`), lalu halaman HAL-20 s.d. HAL-24.
6. E2E + `jeda`; `pnpm typecheck`, `lint`, `format`, `test`, `test:e2e` sampai hijau.
7. Dokumen; commit kecil per langkah; `pnpm test:evidence` sebagai commit terakhir; push; buka PR dengan jumlah tes per jenis dan status video.

## Yang perlu kamu siapkan

- Tidak ada env, akun, atau paket baru.
- `.env.local` tetap menunjuk branch Neon `dev` dengan `SEED_PASSWORD` terisi (saya cek host sebelum tes dan seed).
- Tinjau daftar 11 model di atas (nama, U, daya). Bila ada yang ingin diganti, sebutkan sebelum saya mulai.
- Setelah merge: keputusan seed produksi. Seed mengosongkan semua tabel produksi (sekarang hanya data demo: 4 akun, 1 site, 2 room, 4 rack) lalu mengisi ulang termasuk katalog. Tanpa persetujuanmu, `.env.production.local` tidak saya sentuh.

## Verifikasi

- Lokal: semua pemeriksaan di `pnpm test:evidence` lulus; video `catalog` desktop dan HP di `docs/testing/e2e/` dengan jeda terlihat.
- Preview Vercel (`npx vercel curl <url>/models` dll.): login Andi, tambah model dengan `port[1-48]`, duplikat, hapus; login Sari: tanpa tombol tambah.
- Catatan: branch Neon preview disalin dari produksi dan hanya dimigrasi (tidak di-seed, tech.md §13), jadi katalog di preview awalnya kosong. Ini sekaligus menguji keadaan kosong (KOM-25) dan alur tambah dari nol; seed katalog diuji di lokal (`dev`) dan CI, lalu tampil di produksi setelah seed produksi disetujui.
