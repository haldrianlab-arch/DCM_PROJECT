# PR 4: Lokasi dan rack

Rencana ini disalin apa adanya ke `plans/04-lokasi-rack.md` (ikut di-commit) setelah disetujui.

| | |
|---|---|
| Branch | `feat/04-lokasi-rack` dari `main` (sudah `git checkout main` + `git pull`, bersih) |
| Judul PR | `PR 4: Lokasi dan rack (HAL-06, HAL-07, elevation)` |
| Acuan | tech.md §3, §4.2, §5.1, §5.3, §5.5, §7, §15 baris 4; PRD E2 (US-LOC-01, US-RAK-01, US-RAK-02, US-RAK-03 AC1/AC3), BR-01 s.d. BR-04, BR-14, BR-19, §5 matriks, Lampiran A, C; design.md HAL-06, HAL-07, MOD-01 s.d. MOD-03, MOD-06, KOM-32, KOM-35, KOM-25, §6 |

## Konteks dan tujuan

PR 3 menyiapkan tabel `sites`, `rooms`, `racks` beserta seed lokasi, tetapi belum ada halaman. PR 4 membuat **CRUD pertama** di SIRAMA: halaman Lokasi (HAL-06, pohon site → room → rack dengan modal tambah/ubah/hapus) dan Detail rack (HAL-07, elevation KOM-32 + ringkasan U dan estimasi daya). Karena ini server action mutasi pertama, PR 4 juga menetapkan pola yang diikuti PR 5 dst.: hasil `{ ok }`, pemetaan error database, query yang bisa diuji di transaksi rollback, dan komponen dasar (modal, dialog konfirmasi, toast, combobox, breadcrumb). Device baru ada di PR 6, jadi elevation diuji dengan data uji di tes.

## Keputusan sesi ini (sudah dijawab tim)

1. **Pindah rack ke room lain** mengubah `room_id` semua device di rack itu dalam transaksi yang sama, dan audit ditulis untuk rack **dan setiap device** yang pindah.
2. **Jumlah device di pesan room** = semua device di room (di dalam rack + tanpa rack): *"Room ini masih berisi 4 rack dan 31 device."* Bagian yang nol tidak ditulis. Angka contoh di design.md MOD-02 dan MOD-06 diperbarui (v0.8).
3. **U terpakai dihitung per sisi**: setiap U punya dua slot (depan, belakang); U terpakai = (slot depan terisi + slot belakang terisi) / 2. Full-depth 2U = 2U, half-depth 1U = 0,5U. Contoh: *"42U · 8,5U terpakai · 33,5U kosong · 20%"* (persen dibulatkan ke bilangan bulat). Ditulis di PRD BR-04 (v0.9) dan tech.md §5.1. Fungsi yang sama dipakai peta room (PR 13).
4. **US-RAK-03 (Should):** AC1 dan AC3 di PR 4 (kolom kapasitas di MOD-03, *"0 / 5.000 W (0%)"* + batang kemajuan di HAL-07 dan pohon lokasi; tanpa kapasitas hanya estimasi). AC2 (peringatan di form device) di PR 6.
5. **Tautan ke halaman PR 6 dipasang sekarang**: slot kosong "+ Pasang di sini" (Admin) ke `/devices/new?rack=..&face=..&u=..` dan blok device ke `/devices/[id]`; sementara keduanya HAL-30, sama dengan keputusan menu PR 2.
6. **KOM-06 memakai `cmdk` 1.1.1** (rilis 14 Mar 2025).
7. **Uji elevation**: unit + integrasi (rollback) + E2E yang menyisipkan device uji langsung ke database (bukan seed).

Keputusan tanpa pertanyaan (ruang yang diberi tech.md; dicatat di tech.md v0.5):
- Skema Zod di `src/domain/schemas/` (murni, dipakai form dan server action).
- Query baca menerima `db` sebagai parameter (`Db | Tx`), agar tes integrasi bisa menjalankannya di transaksi yang dibatalkan.
- `updateRack` mengunci baris rack (`SELECT ... FOR UPDATE`) sebelum memeriksa tinggi, agar sejalan dengan penguncian penempatan di PR 6.
- Pelanggaran unik (23505) dan FK RESTRICT (23503) yang lolos karena balapan dipetakan ke pesan yang sama dengan pemeriksaan aplikasi.
- Toast memakai Radix Toast dari paket `radix-ui` yang sudah ada (tanpa `sonner`).

## Dependensi baru

| Paket | Versi (rilis) | Alasan |
|---|---|---|
| `react-hook-form` | 7.92.0 (11 Nov 2026) | Keputusan PR 2, tech.md §2: state form, error per field, deteksi "sudah diubah" untuk "Buang perubahan?" |
| `@hookform/resolvers` | 7.0.10 (30 Nov 2026) | Menghubungkan skema Zod yang sama dengan server action (peer zod ^4) |
| `cmdk` | 1.1.1 (14 Mar 2025) | KOM-06 (keputusan 6) |

Semua dirilis lebih dari 24 jam (`minimumReleaseAge`).

## Rancangan

**Domain murni (`src/domain/`)**
- `rack-placement.ts`: `occupiedRange(positionU, heightU)` (BR-01), `occupiedFaces(fullDepth, face)` (BR-03), `rackUsage(heightU, occupants)` → `{ usedU, freeU, percent }` per sisi (BR-04: 0U dan tanpa rack tidak dihitung), `minRackHeight(occupants)` = U tertinggi terpakai (US-RAK-01 AC4). `checkPlacement` tetap di PR 6.
- `rack-elevation.ts`: `elevationLayout(heightU, occupants)` → blok per kolom (Depan, Belakang) dengan U atas/bawah, blok berarsir untuk sisi lain device full-depth, slot kosong per sisi, dan daftar 0U.
- `power-estimate.ts`: `rackPowerEstimate(devices)` → `{ totalW, withoutPowerData }` (BR-19, termasuk 0U), `powerAgainstCapacity(totalW, capacityW)` → persen + `over` (US-RAK-03 AC1/AC3).
- `device-status.ts`: `effectiveStatus(status, hasInProgressWo)` (T14, tech.md §5.3), dipakai lencana di elevation.
- `location-messages.ts`: kalimat penolakan hapus dan keterangan pindah dari angka (bagian nol dibuang).
- `schemas/locations.ts`: Zod site, room, rack (nama di-trim wajib; tinggi bulat 1-60 bawaan 42; kapasitas opsional bulat > 0).

**Lib**
- `lib/format.ts` (baru, CLAUDE.md): `formatNumber` (5.000), `formatWatt` (5.250 W), `formatU` (8,5U), `formatPercent`, `parseIdNumber` ("5.000", "5000", "1,5").
- `lib/function-colors.ts`: nama device function → token `fn-*` (design.md §4.3, sisanya "Lainnya").

**Server**
- `server/actions/result.ts`: tipe `ActionResult<T>` `{ ok: true, data } | { ok: false, code, message, fieldErrors? }` + helper.
- `server/db/errors.ts`: baca kode dan nama constraint PostgreSQL dari error Drizzle (pola `constraintOf` di `tests/integration/db-helpers.ts` dipindah ke sini).
- `server/queries/locations.ts`: `getLocationTree(db)` (site → room → rack dengan U terpakai, estimasi daya, jumlah isi, device tanpa rack), `getRackDetail(db, id)` (rack, site/room, device + model + function + status efektif lewat `EXISTS` WO `in_progress`), `getSiteOptions(db)`, `getRoomOptions(db)`.
- `server/actions/locations.ts`: `createSite`, `updateSite`, `deleteSite`, `createRoom`, `updateRoom`, `deleteRoom`, `createRack`, `updateRack`, `deleteRack`. Pola tech.md §7: `authorize("admin")` → Zod → `db.transaction` → aturan domain → `writeAudit` (entity `site`/`room`/`rack`, `device` untuk pindah rack) → `revalidatePath("/locations")` (+ `/racks/[id]`).
  - Hapus: hitung isi lebih dulu (site → room; room → rack + device; rack → device), tolak dengan kode `in_use` dan kalimat dari `location-messages.ts` (BR-14).
  - `updateRoom` ganti site: cukup ubah `site_id` (rack dan device ikut lewat relasi, AC6). `updateRack` ganti room: ubah `room_id` rack + semua device-nya, posisi U dan sisi tetap (RAK AC5).

**UI dasar (`components/ui/`, ditambahkan ke `/dev/components`)**: `dialog` (KOM-23, layar penuh di HP, tidak tertutup klik luar bila form sudah diubah), `dropdown-menu` (menu baris titik tiga), `collapsible` (KOM-21), `tooltip` (KOM-14), `progress` (KOM-15, amber bila > 100%), `number-input` (KOM-05, satuan di dalam kolom, format Indonesia), `combobox` (KOM-06, cmdk + Popover), `toast` (KOM-22, 4 detik, kanan bawah, di atas bar bawah di HP), `breadcrumb` (KOM-29, di HP jadi tautan kembali), `empty-state` (KOM-25).

**Komponen SIRAMA (`components/sirama/`)**: `confirm-dialog` (MOD-06: varian hapus master data dan varian informasi "Mengerti"), `device-status-badge` (KOM-12: Aktif, Maintenance, Stok, Pensiun dengan ikon §4.5), `rack-elevation` (KOM-32), `rack-summary` (baris ringkasan U + daya), `location-tree` (KOM-35), `site-dialog`, `room-dialog`, `rack-dialog` (MOD-01 s.d. MOD-03, react-hook-form + zodResolver, konfirmasi "Buang perubahan?").

**Halaman**
- `app/(app)/locations/page.tsx` (HAL-06): judul + tombol Admin "Tambah site/room/rack" (nonaktif dengan keterangan bila induk belum ada), pohon lokasi, keadaan kosong *"Belum ada site tercatat."*. Toast rack baru dengan tautan "Buka rack".
- `app/(app)/racks/[id]/page.tsx` (HAL-07): breadcrumb *Inventaris / Lokasi / RK-A01*, judul, tautan site/room, aksi Admin Ubah (MOD-03) dan Hapus (MOD-06, berhasil → ke `/locations` + toast), ringkasan, elevation. Id tidak valid atau tidak ada → HAL-30. "Cetak label" (Should, PR 12) tidak dibuat.
- Viewer dan Teknisi melihat halaman yang sama tanpa tombol tambah dan menu titik tiga.

**Teks UI yang diusulkan** (design.md belum menyebut; ikut disetujui bersama rencana):
- Nama ganda: *"Nama site sudah dipakai. Pakai nama lain."*, *"Nama room sudah dipakai di site Kampus Utama. Pakai nama lain."*, *"Nama rack sudah dipakai di room Ruang Server Gedung A. Pakai nama lain."*
- Kosong: *"Isi nama site."* (room, rack serupa). Tinggi: *"Tinggi harus 1 sampai 60U."* Kapasitas: *"Kapasitas daya harus lebih dari 0 W. Kosongkan bila tidak diketahui."* Tinggi kurang (design.md): *"Rack ini berisi device sampai U40. Tinggi minimal 40U."*
- Ditolak hapus (judul *"Ruang Server Gedung A tidak dapat dihapus"*): *"Site ini masih berisi 2 room. Hapus atau pindahkan room-nya terlebih dahulu."*, *"Room ini masih berisi 4 rack dan 31 device. Hapus atau pindahkan isinya terlebih dahulu."*, *"Rack ini masih berisi 9 device. Pindahkan atau hapus device-nya terlebih dahulu."*
- Konfirmasi hapus (design.md): *"Hapus room Ruang Server Gedung B?"*, *"Dihapus permanen."*, tombol Hapus. Toast: *"Site tersimpan"*, *"Rack tersimpan"* [Buka rack], *"Room dihapus"*.
- Keterangan pindah (muncul saat induk diganti di mode ubah): *"4 rack dan 31 device ikut pindah."*, *"9 device ikut pindah."*

## AC dan aturan yang dicakup

| Kode | Cakupan | Tes |
|---|---|---|
| US-LOC-01 AC1 | Buat site lalu room di dalamnya | Integrasi + E2E |
| US-LOC-01 AC2, AC3 | Hapus room/site berisi ditolak dengan jumlah; kosong terhapus | Unit (kalimat) + integrasi + E2E |
| US-LOC-01 AC4 | Nama ganda ditolak dengan pesan; nama room sama di site lain boleh | Unit (Zod) + integrasi + E2E |
| US-LOC-01 AC5 | Ganti nama tampil di pohon dan breadcrumb rack | Integrasi + E2E |
| US-LOC-01 AC6 | Room pindah site, rack dan device ikut tanpa perubahan posisi | Integrasi |
| US-RAK-01 AC1, AC2 | Rack dengan tinggi bawaan 42U; nama ganda di room sama ditolak | Integrasi + E2E |
| US-RAK-01 AC3 | Hapus rack berisi device ditolak | Integrasi |
| US-RAK-01 AC4 | Tinggi di bawah U tertinggi terpakai ditolak | Unit + integrasi |
| US-RAK-01 AC5 | Rack pindah room, device ikut (room diperbarui, U dan sisi sama), audit per device | Integrasi |
| US-RAK-02 AC1-AC6 | Elevation dua kolom U tertinggi ke U1, full-depth di dua sisi, half-depth satu sisi, ringkasan U per sisi, daftar 0U, klik ke detail device, estimasi daya + jumlah tanpa data daya | Unit + integrasi + E2E (device uji) |
| US-RAK-03 AC1, AC3 | Persentase terhadap kapasitas; tanpa kapasitas hanya estimasi | Unit + E2E |
| US-AUTH-03 AC1, AC2 | Setiap action lokasi menolak Teknisi dan Viewer; tombol tambah dan menu tidak tampil | Integrasi + E2E |
| US-AUD-01 AC1 | Satu baris audit per buat/ubah/hapus site, room, rack (+ device saat pindah rack) | Integrasi |
| BR-01, BR-03, BR-04, BR-19 | Rentang U, sisi, U terpakai per sisi, estimasi daya | Unit |
| BR-14 | Master data hanya terhapus bila tidak dipakai | Integrasi |

## Tes yang ditulis

| Berkas | Isi |
|---|---|
| `tests/unit/rack-placement.test.ts` | 2U di U5 = U5-U6; full-depth dua sisi; half-depth satu sisi; U terpakai per sisi (half 1U = 0,5U, depan+belakang di U yang sama = 1U, full 2U = 2U); 0U dan tanpa rack tidak dihitung; rack kosong 0%, penuh 100%; `minRackHeight` kosong dan sampai U40 |
| `tests/unit/rack-elevation.test.ts` | Blok di kolom yang benar, blok berarsir sisi lain full-depth, urutan U tertinggi ke U1, slot kosong per sisi, 0U terpisah |
| `tests/unit/power-estimate.test.ts` | Jumlah termasuk 0U, model tanpa daya dihitung 0 dan dilaporkan, persen terhadap kapasitas, lebih dari 100% = `over`, kapasitas kosong tanpa persen |
| `tests/unit/device-status.test.ts` | Aktif + WO Dikerjakan = Maintenance; Stok/Pensiun tetap |
| `tests/unit/location-schemas.test.ts` | Trim nama, wajib, tinggi bawaan 42, batas 1-60, bilangan bulat, kapasitas opsional > 0 |
| `tests/unit/location-messages.test.ts` | Kalimat ditolak dan keterangan pindah, bagian nol dibuang |
| `tests/unit/format.test.ts`, `function-colors.test.ts` | 5.000 W, 8,5U, parse "5.000"/"1,5"; pemetaan warna dan "Lainnya" |
| `tests/integration/location-actions.test.ts` | Setiap action: Admin berhasil + satu baris audit; Teknisi dan Viewer ditolak; nama ganda; hapus berisi ditolak dengan jumlah, kosong berhasil; pindah room dan rack; tinggi kurang ditolak. Data dibuat lewat action (committed), device uji disisipkan langsung; `resetDemoData` di awal. `next/headers` dan `next/cache` di-mock seperti `authz.test.ts` |
| `tests/integration/location-queries.test.ts` | `getLocationTree` dan `getRackDetail` di transaksi rollback dengan `createFixture`: U terpakai, estimasi daya, device tanpa rack, status Maintenance dari WO `in_progress` |
| `tests/e2e/locations.spec.ts` | Admin: tambah site → room → rack lewat modal (toast "Buka rack"); nama ganda; hapus room berisi (varian informasi) dan room kosong (konfirmasi); ubah nama tampil; Viewer/Teknisi tanpa tombol. Nama unik per proyek (desktop/HP) |
| `tests/e2e/rack-detail.spec.ts` | Rack seed RK-A01 kosong: 42 slot, *"0 / 5.000 W (0%)"*. Rack uji dengan device disisipkan ke database (`tests/e2e/fixtures/rack-devices.ts`, room uji sendiri, dihapus di `afterAll`): full-depth dua sisi, half-depth satu sisi, 0U, ringkasan per sisi, estimasi + *"(1 device tanpa data daya)"*, tautan blok ke `/devices/[id]`, slot "+ Pasang di sini" hanya untuk Admin; HP: elevation digeser di kotaknya, modal layar penuh |

Video E2E: skenario baru `locations` dan `rack-detail` (desktop dan HP) di `docs/testing/e2e/`, ditambah rekaman ulang skenario auth dan smoke.

## Dokumen yang diperbarui

- `plans/04-lokasi-rack.md` (rencana ini).
- `specs/PRD.md` v0.9: BR-04 U terpakai per sisi; riwayat revisi.
- `specs/design.md` v0.8: angka contoh MOD-02 dan MOD-06 (31 device); teks pesan yang disetujui di atas (MOD-01 s.d. MOD-03, MOD-06); ringkasan KOM-32 boleh pecahan U; riwayat.
- `specs/tech.md` v0.5: §2 cmdk; §3 `domain/schemas/`, `rack-elevation.ts`, `device-status.ts`, `server/actions/result.ts`, `server/db/errors.ts`; §5.1 `rackUsage` per sisi dan `minRackHeight`, pindah rack memperbarui device; §7 `ActionResult` dan pemetaan error, query menerima `db`; riwayat.
- `specs/README.md`, `README.md` (versi spec, baris Build setelah merge).
- `CLAUDE.md`: pola action (`authorize` + `ActionResult`), query menerima `db`, letak skema Zod.
- `docs/penjelasan/pr-04-lokasi-rack.md` (pola PR 1-3: tujuan, alur satu action, cara elevation dihitung, U per sisi, pengujian tanpa device, pertanyaan dosen) + `docs/penjelasan/README.md`.
- `DOKUMEN.md`: baris plan 04, penjelasan PR 4, tanggal dan keadaan; "Perlu dicek": wireframe 02 angka U terpakai (per sisi).
- `docs/testing/` lewat `pnpm test:evidence` (commit terakhir sebelum push).
- Setelah merge: `docs/devlog.md` sesi 16 + "Status saat ini", `README.md` baris Build.

Tidak ada environment variable baru.

## Urutan kerja

1. Buat `feat/04-lokasi-rack`, salin rencana ke `plans/04-lokasi-rack.md`. Cek host `DATABASE_URL` = branch `dev` (`ep-green-mountain-...`).
2. `pnpm add react-hook-form@7.92.0 @hookform/resolvers@7.0.10 cmdk@1.1.1` → commit `chore`.
3. Domain + lib + unit test → commit.
4. Komponen UI dasar + `/dev/components` → commit.
5. Query, action, `errors.ts` + tes integrasi → commit.
6. Halaman HAL-06, HAL-07, elevation, modal → commit.
7. E2E + fixture → commit.
8. Dokumen spec, CLAUDE.md, penjelasan, DOKUMEN.md → commit.
9. `typecheck`, `lint`, `format:check`, `test`, `build`, `test:e2e` hijau → `pnpm test:evidence` → commit `docs/testing/` → push → buka PR (jumlah tes per jenis + status video).
10. Setelah merge: devlog, Status saat ini, README; **tanya tim dulu** sebelum `pnpm db:seed` ke produksi.

## Yang perlu kamu siapkan

Sebelum mulai:
1. `.env.local`: `DATABASE_URL` tetap ke branch Neon **`dev`** (tes integrasi dan E2E mengosongkan dan mengisi ulang tabel). `SEED_PASSWORD` sudah ada.
2. Tidak ada secret atau env baru di Vercel maupun GitHub. Tiga paket baru dipasang olehku setelah rencana disetujui.

Saat meninjau PR:
3. Database preview dibuat dari produksi, yang **tabel lokasinya masih kosong**. Di preview, Lokasi akan tampil kosong ("Belum ada site tercatat."); itu sekaligus cara meninjau keadaan kosong dan alur tambah site → room → rack. Bila ingin melihat RK-A01 dkk. di preview, aku bisa men-seed branch preview, tapi butuh connection string branch itu dari Neon (opsional).
4. Klik slot kosong atau blok device akan membuka halaman 404 (HAL-30) sampai PR 6 (keputusan 5).

Setelah merge (aku tanyakan dulu): `pnpm db:seed` ke produksi agar data lokasi demo muncul. Ini mengosongkan semua tabel produksi (akun demo dibuat ulang, sesi aktif berakhir).

## Verifikasi

1. Lokal (branch `dev`): `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build`, `pnpm test:e2e` hijau.
2. Manual di `pnpm dev`: login Andi → Lokasi → tambah site/room/rack, ubah, pindah, hapus (ditolak dan berhasil); buka RK-A01; login Sari → tanpa tombol; layar 375 px.
3. CI hijau (branch Neon sementara).
4. Preview: `npx vercel curl <preview>/locations` tanpa login dialihkan ke login; tim meninjau alur di browser.

## Pertanyaan terbuka

- Pindah room ke site lain tidak mengubah baris rack/device, jadi tidak ada audit per rack/device (hanya room). Konsisten dengan keputusan 1 karena keputusan 1 hanya untuk baris yang benar-benar berubah.
- Angka U terpakai di wireframe 02 (9U, 21%) memakai hitungan lama; tidak diperbaiki (wireframe bukan sumber kebenaran), dicatat di "Perlu dicek" untuk PR 6.
