# PR 7: Cable dan impact analysis

Rencana ini ditulis di plan mode dan ikut di-commit setelah disetujui. Empat pertanyaan terbuka sudah dijawab tim (4 Des 2026); semuanya memilih rekomendasi.

| | |
|---|---|
| Branch | `feat/07-cable` dari `main` (bersih, `d343bfb`) |
| Judul PR | `PR 7: Cable dan impact analysis (daftar, form, port & cable, panel dampak berantai)` |
| Acuan | tech.md §4.2 (`ports`, `cables`), §5.2, §7, §11, §12, §15 baris 7, §16 TR5; PRD E5 (US-CAB-01, US-CAB-02), E7 (US-IMP-01, US-IMP-03 s.d. US-IMP-05; US-IMP-02 sebagian), BR-06, BR-21, BR-22, §5 matriks, §11 R4, Lampiran A, C (Port, Cable), M4; design.md §6.1-§6.4, HAL-10 (tab Port & cable), HAL-11, HAL-12, KOM-36, KOM-40, MOD-06 (Lepas cable); wireframe 02 dan 03 |

## Konteks dan tujuan

PR 6 membuat device beserta port yang tersalin dari model, tetapi kolom "Tersambung ke" dan "Cable" di tab Port & cable masih "—" dan cable hanya bisa masuk lewat SQL (tes integrasi PR 6 menyisipkannya langsung). PR 7 membuat Admin bisa **menyambung, mengubah, dan melepas cable** dengan validasi jenis port, dan membuat semua user bisa melihat **device yang terdampak** bila sebuah device dimatikan: terhubung langsung, ditelusuri berantai di sepanjang jalur daya (UPS → PDU → server) dan jalur data (core → ToR → server), beserta penanda jalur cadangan.

Area rawan PRD §11 di PR ini: **R4 impact analysis** (arah cable A/B, penelusuran berantai, jalur cadangan). Logikanya satu fungsi murni (`chainImpact`, T6) sehingga hampir semua kasus diuji unit, lalu diuji ulang di integrasi dengan data seed dari kedua ujung cable.

## AC dan aturan yang dicakup

| AC/aturan | Isi singkat |
|---|---|
| US-CAB-01 AC1-AC6 | Sambung dua port dengan label, tipe, warna, panjang; port terpakai, data ↔ daya, inlet ↔ outlet, device sama, dan label ganda ditolak |
| US-CAB-02 AC1, AC2 | Ubah atribut atau ujung cable dengan aturan yang sama; lepas cable setelah konfirmasi |
| US-IMP-01 AC1-AC3 | Device terhubung di detail device, kelompok Data dan Daya, port di kedua ujung; "Tidak ada device terhubung"; hasil sama dari ujung A atau B |
| US-IMP-03 AC1, AC2 | Label "Tetap menyala lewat jalur cadangan" / "Ikut mati, tanpa jalur cadangan", juga untuk device tidak langsung |
| US-IMP-04 AC1-AC3 | Rantai daya UPS → PDU → server dengan keterangan "lewat PDU-A"; berhenti di device yang punya jalur cadangan; device tidak muncul dua kali |
| US-IMP-05 AC1-AC4 | Rantai data core → ToR → server lewat port uplink; label "Tetap terhubung" / "Ikut terputus"; cable tanpa arah tampil langsung tanpa diteruskan |
| US-IMP-02 AC4 (sebagian) | Panel selalu dihitung dari data cable saat halaman dibuka. AC1-AC3 (form WO, detail WO, form maintenance plan) memakai komponen panel yang sama di PR 9-10 |
| US-DEV-04 AC1 (bagian port dan device terhubung) | Kolom sambungan di tab Port & cable dan panel dampak |
| BR-06, BR-21, BR-22, T8 | Unit test (aturan ujung cable, sisi berarah, `chainImpact`) + integrasi |
| M4 | Tes integrasi dengan data seed: UPS → PDU → server dan core switch → ToR → server |
| US-AUTH-03 AC1/AC2, US-AUD-01 AC1 | Ketiga action cable ditolak untuk Teknisi dan Viewer; audit setiap perubahan; tombol Admin tersembunyi |

Tidak dicakup: **US-DEV-06** port per device (Should; tombol "Tambah port", "Ubah port", "Hapus port", MOD-11) dikerjakan setelah semua Must lulus (risiko R5), sama seperti keputusan PR 6. **US-IMP-02 AC1-AC3** menunggu form WO (PR 10) dan maintenance plan (PR 9); PR 7 menyiapkan komponen KOM-36 dan query-nya agar tinggal dipasang.

## Keputusan sesi ini (sudah dijawab tim)

Jawaban: **P1 = A, P2 = A, P3 = A, P4 = A.** Pilihan lain tetap ditulis sebagai jejak alasan.

**P1. Komposisi 46 cable demo (PRD Lampiran A).** Lampiran A menulis "setiap server ke switch ToR (data); setiap server dengan dua power inlet ke PDU-A dan PDU-B; switch ToR ke core switch" dan jumlah 46. Dihitung dari 34 device seed, rinciannya hanya 12 + 24 + 4 = **40**. Padahal M4 meminta tes dengan data seed untuk skenario **UPS → PDU → server**, dan wireframe 03 menggambar *"6 device terhubung ke ups-01"* (PDU lewat outlet UPS). UPS SRT10K hanya punya 6 outlet, sedangkan ada 8 PDU. Tanpa cable UPS → PDU, rantai daya tidak bisa didemokan.
- **A. 46 = 40 + 6 cable UPS → PDU (rekomendasi).** ups-01 outlet1-6 menyuplai PDU-A keempat rack ditambah PDU-B RK-A01 dan RK-A02. Saat demo "bila ups-01 dimatikan": 6 PDU ikut mati; 6 server RK-A01 dan RK-A02 *"Ikut mati"* (kedua PSU-nya mati) dengan keterangan "lewat pdu-a01-a"; 6 server RK-A03 dan RK-A04 *"Tetap menyala lewat jalur cadangan"* (PSU2 di PDU-B yang tidak lewat ups-01). Satu layar memperlihatkan kedua label. Jumlah 46 tetap; Lampiran A hanya ditambah satu kalimat. Kekurangan: PDU-B RK-A03 dan RK-A04 tidak punya sumber tercatat (dianggap dari panel listrik gedung, di luar data).
- **B. 46 = 40 + 6 cable UPS → PDU-A dan PDU-B RK-A01 s.d. RK-A03.** Rantai UPS mematikan 9 server sekaligus, RK-A04 tidak terdampak. Kekurangan: label "jalur cadangan" tidak muncul di panel ups-01, hanya "Ikut mati".
- **C. Lebih dari 46:** semua device dengan PSU (switch, firewall, storage, core) juga disambung ke PDU, dan UPS ke 6 PDU (sekitar 63 cable). Lebih realistis, tetapi angka 46 di PRD, mockup, dan laporan berubah, dan RK-A01 kehabisan pasangan PDU yang wajar untuk diceritakan.

**P2. Label cable.** Lampiran C: label wajib diisi user dan unik. Wireframe HAL-12 memperlihatkan kolom label sudah berisi *"C-0045"*.
- **A. Disarankan otomatis, tetap bisa diubah (rekomendasi).** Form tambah mengisi label berikutnya yang belum dipakai (`C-` + angka terbesar berpola `C-dddd` + 1, dihitung dari data, bukan counter); Admin boleh menggantinya, misalnya dengan label fisik yang sudah tertempel. Keunikan tetap dicek server dan constraint database. Kelebihan: cepat dan konsisten dengan seed (`C-0001` s.d. `C-0046`). Kekurangan: dua Admin yang membuka form bersamaan mendapat saran yang sama; yang kedua ditolak "Label sudah dipakai" dan cukup mengganti angkanya.
- **B. Kosong, diketik manual.** Paling sesuai teks Lampiran C. Kekurangan: Admin harus mencari label terakhir sendiri; label mudah tidak seragam.
- **C. Nomor otomatis permanen lewat `counters`** seperti asset tag. Kekurangan: mengubah PRD (label menjadi diisi sistem), padahal label cable fisik sering sudah dicetak lebih dulu.

**P3. Warna cable.** Lampiran C: warna opsional tanpa daftar. design.md HAL-11 meminta *"lingkaran kecil berisi warnanya dan nama warna"*, sedangkan CLAUDE.md melarang warna di luar token dan `tokens.json` belum punya warna cable.
- **A. Pilihan dari daftar tetap + token warna cable baru (rekomendasi).** Delapan warna umum cable: Biru, Kuning, Hijau, Merah, Oranye, Hitam, Abu-abu, Putih (KOM-06 pilihan, opsional). `tokens.json` versi 5 ditambah delapan token `cable-*` (hanya untuk lingkaran warna, bukan untuk status), dicatat di design.md §4. Nilai disimpan sebagai kode (`blue`, ...) di kolom `color` yang sudah ada (teks), jadi tanpa migrasi. Kelebihan: lingkaran warna sesuai design.md dan data seragam untuk filter. Kekurangan: menambah token dan menyentuh design.md §4.
- **B. Teks bebas tanpa lingkaran.** Daftar hanya menampilkan nama warna. Kelebihan: tanpa token baru. Kekurangan: menyimpang dari HAL-11 (design.md diubah); ejaan bisa beragam ("biru", "Blue").
- **C. Teks bebas, lingkaran hanya bila namanya dikenali.** Kekurangan: tetap butuh token, dan tampilan tidak konsisten antar baris.

**P4. Dua aturan validasi yang belum tertulis.** PRD tidak mengatur (a) cable ke device berstatus Stok atau Pensiun, padahal pindah ke Stok/Pensiun melepas semua cable-nya (US-DEV-03 AC3); dan (b) kecocokan tipe cable dengan jenis port (design.md hanya menyebut tipe otomatis Power bila kedua ujung port daya).
- **A. Keduanya menjadi aturan (rekomendasi).** (a) Hanya port device Aktif atau Maintenance yang dapat disambung; KOM-40 hanya menampilkan device itu, server menolak dengan *"srv-old-01 berstatus Pensiun. Hanya device Aktif atau Maintenance yang dapat disambung cable."* (b) Cable daya selalu bertipe Power dan tipe Power hanya untuk port daya; form mengunci tipe Power untuk port daya dan menyembunyikannya untuk port data, server menolak bila tidak cocok. Ditulis sebagai US-CAB-01 AC7 dan AC8 (PRD v0.12) dan diuji. Kelebihan: data cable selalu konsisten dengan siklus status (tidak ada cable "nyangkut" di device di gudang) dan panel dampak tidak tertipu tipe. Kekurangan: dua AC baru.
- **B. Hanya (a).** Tipe cable bebas walau tidak cocok dengan port (form tetap menyarankan Power). Kekurangan: daftar cable bisa berisi "Cat6" antara PSU dan outlet.
- **C. Tidak ada aturan tambahan.** Kekurangan: device Stok bisa punya cable, berlawanan dengan US-DEV-03 AC3.

## Keputusan tanpa pertanyaan (ruang yang diberi dokumen; dicatat di tech.md v0.9, koreksi bila tidak setuju)

- **Arah cable daya disimpan sesuai T8, apa pun urutan pilihan user.** Bila Admin memilih power inlet sebagai Ujung A (misalnya "Sambungkan" dari PSU1 server), server menukar kedua ujung sebelum menyimpan, sehingga `port_a_id` selalu outlet dan `port_b_id` selalu inlet. Form ubah dan daftar cable menampilkan urutan tersimpan (outlet di Ujung A). Wireframe 02 yang menulis PSU di Ujung A diperbarui. Cable data disimpan sesuai pilihan; arahnya dari port uplink (BR-22), bukan dari A/B.
- **Sisi berarah dibentuk dari jenis port, bukan dari kolom A/B** (risiko R4): daya = device port outlet → device port inlet; data = device ujung bukan uplink → device ujung uplink. Jadi hasilnya tetap benar walau cable lama tersimpan terbalik.
- **Panel dampak (KOM-36) di HAL-10:**
  - Kelompok Data lalu Daya. Baris langsung: device di ujung lain, port-nya, simbol penghubung, port di device yang dibahas. Device tidak langsung menjorok di bawah device penyuplainya dengan *"lewat [nama device]"*.
  - Label hanya untuk device yang **menerima** daya atau data dari device yang dibahas (hilir). Device hulu (misalnya PDU yang menyuplai server yang dibahas, atau ToR di atas server) dan cable data tanpa arah tampil tanpa label, karena tidak ikut mati.
  - Judul *"[n] device terhubung ke [device]"*: n = jumlah device unik di kedua kelompok, termasuk yang tidak langsung. Judul kelompok menyebut jumlah device di kelompok itu.
  - Satu query mengambil semua cable beserta port dan device-nya (data kecil, Asumsi 2), lalu `chainImpact` di `domain/`. Recursive CTE tidak dipakai (T6).
- **HAL-11 tanpa halaman detail cable** (sitemap tidak punya `/cables/[id]`): baris tidak bisa diklik; nama device di Ujung A dan Ujung B adalah tautan ke HAL-10. Pencarian label atau nama device (wireframe); filter tipe dan device (parameter URL `?q=&type=&device=`, 25 baris per halaman seperti TPL-01).
- **Pintu masuk dan kembali:** "Sambungkan" membuka `/cables/new?portA=<id>`. Setelah Simpan atau Batal, kembali ke asal: detail device (tab Port & cable) bila dibuka dari HAL-10, selain itu HAL-11 (alur F3). Toast *"Cable tersimpan"* dan *"Cable dilepas"*.
- **Port tersembunyi di KOM-40:** di bawah daftar port tertulis jumlah, nama (rentang bernomor diringkas, misalnya `port1-port3`), dan alasannya (*"sudah tersambung"*, *"jenis tidak cocok"*), sesuai design.md.
- **Kunci saat menyimpan (TR5):** action mengunci kedua port `FOR UPDATE` (berurutan id agar tidak deadlock) dan device pemiliknya `FOR SHARE` (agar tidak lolos bersamaan dengan pindah status), lalu memeriksa port belum dipakai cable lain di kolom A **maupun** B. Constraint unik `port_a_id`, `port_b_id`, dan `label` tetap pengaman terakhir (23505 dipetakan ke pesan yang sama).
- **Audit:** entity `cable`, aksi `create`, `update`, `delete`. `before`/`after` berisi label, tipe, warna, panjang, dan kedua ujung dalam bentuk terbaca (`srv-db-01 · eth0`) beserta id port, agar halaman audit (PR 8) tidak perlu menelusuri port yang mungkin sudah terhapus.
- **Tab Port & cable di HAL-10:** kolom "Tersambung ke" = tautan device · port; kolom "Cable" = label. Admin: port kosong → tombol "Sambungkan" (hanya bila device Aktif atau Maintenance, mengikuti P4); port tersambung → menu titik tiga "Ubah cable" dan "Lepas cable" (MOD-06). Di HP blok Port & cable berisi tabel yang sama (geser di kotaknya) lalu KOM-36.

## Dependensi baru

Tidak ada. Pilihan device dan port memakai KOM-06 (`cmdk`, PR 4); tabel, filter, tab, dan dialog sudah ada.

## Rancangan

**Domain (murni, diuji unit)**
- `src/domain/chain-impact.ts`: `impactEdges(cables)` (sisi berarah daya dan data, BR-22), `chainImpact(root, edges)` (BR-21: `down`/`backup`, `via`, `depth`, cek ulang `backup` yang berubah menjadi `down`, aman terhadap siklus), `impactPanel(root, cables)` (gabungan terhubung langsung + berantai → kelompok Data dan Daya untuk KOM-36).
- `src/domain/cable-rules.ts`: `checkCableEnds(a, b)` (US-CAB-01 AC2-AC5, P4), `orientCable(a, b)` (T8), `cableTypeFor(kind)`, `nextCableLabel(labels)` (P2), `summarizeHiddenPorts(...)` (KOM-40).
- `src/domain/cable-messages.ts`: kalimat pesan (port terpakai, jenis tidak cocok, device sama, label ganda, status device, dialog lepas cable).
- `src/domain/schemas/cables.ts`: skema Zod bersama form dan action (label wajib dan dipangkas, tipe, warna opsional, panjang opsional > 0 dengan dua desimal, `portAId`, `portBId`).

**Server**
- `src/server/actions/cables.ts`: `createCable`, `updateCable`, `deleteCable` dengan `adminMutation` (pola §7), kunci port dan device, audit, `revalidatePath` untuk `/cables` dan detail kedua device (lama dan baru).
- `src/server/queries/cables.ts`: daftar HAL-11 (cari, filter, halaman), pilihan form (device Aktif/Maintenance beserta port dan status terpakai), cable untuk mode ubah, sambungan per port untuk HAL-10, dan `loadImpact(db, deviceId)` (semua cable + port + device, lalu `impactPanel`).
- `src/server/queries/devices.ts`: `DevicePortView` ditambah sambungan (device, port, cable).

**UI**
- Halaman `src/app/(app)/cables/` (`page.tsx`, `new/page.tsx`, `[id]/edit/page.tsx`); menu sidebar Cable sudah ada di `domain/roles.ts`.
- `src/components/sirama/cable-form.tsx` (HAL-12, TPL-03, `useUnsavedGuard`), `port-picker.tsx` (KOM-40), `cable-actions.tsx` (menu baris dan MOD-06 Lepas cable), `impact-panel.tsx` (KOM-36, dipakai lagi di PR 9-10), `cable-color.tsx` (lingkaran warna, bila P3 = A).
- `device-port-table.tsx` dan `devices/[id]/page.tsx`: kolom sambungan, aksi Admin, KOM-36 di bawah tabel (desktop dan HP).

**Seed (`db/seed/cables.ts`, bila P1 = A)**

| Label | Jumlah | Sambungan | Tipe, warna, panjang |
|---|---|---|---|
| C-0001 s.d. C-0012 | 12 | `eth0` setiap server → switch ToR rack-nya `port1`-`port3` | Cat6, Biru, 1 m |
| C-0013 s.d. C-0036 | 24 | `pdu-<rack>-a` `outletN` → server `PSU1`; `pdu-<rack>-b` `outletN` → server `PSU2` | Power, Hitam, 1,5 m |
| C-0037 s.d. C-0040 | 4 | `core-sw-01` `eth1`-`eth4` → `uplink1` setiap switch ToR | Fiber, Kuning, 3 m |
| C-0041 s.d. C-0046 | 6 | `ups-01` `outlet1`-`outlet6` → `inlet` pdu-a01-a, pdu-a02-a, pdu-a03-a, pdu-a04-a, pdu-a01-b, pdu-a02-b | Power, Hitam, 5 m |

Server di rack: RK-A01 srv-web-01, srv-db-01, srv-web-02; RK-A02 srv-app-01, srv-app-02, srv-db-02; RK-A03 srv-web-03, srv-mail-01, srv-file-01; RK-A04 srv-backup-01, srv-lms-01, srv-lms-02. Port uplink sudah benar dari katalog: `eth0`/`eth1` server dan `uplink1-4` C9300 bertanda uplink, port Nexus tidak, sehingga arah data core → ToR → server terbentuk tanpa data tambahan. Disimpan sekaligus (satu insert, seperti seed device) setelah dicek `checkCableEnds` dan `orientCable` yang sama dengan aplikasi. Hasil yang diharapkan di panel:
- **srv-db-01:** 3 device terhubung (Data: sw-tor-01; Daya: pdu-a01-a, pdu-a01-b), sama dengan wireframe 02.
- **pdu-a01-a:** 3 server *"Tetap menyala lewat jalur cadangan"*; hulu ups-01 tanpa label.
- **ups-01:** 6 PDU *"Ikut mati"*; 6 server RK-A01/RK-A02 *"Ikut mati"* lewat PDU-A-nya; 6 server RK-A03/RK-A04 *"Tetap menyala lewat jalur cadangan"*.
- **core-sw-01:** 4 switch ToR *"Ikut terputus"*, 12 server *"Ikut terputus"* lewat switch ToR-nya.

Seed produksi setelah merge tetap menunggu persetujuan tim (seed mengosongkan semua tabel).

## Teks UI baru (design.md v0.12; ditinjau ulang di preview)

- **HAL-11:** kosong *"Belum ada cable."* [Tambah cable]; hasil cari kosong *"Tidak ada cable yang cocok."*; total *"Menampilkan 1-25 dari 46 cable"*.
- **HAL-12 / KOM-40:** *"Pilih device."*, *"Pilih port."*, *"Isi label cable."*; port terpakai *"Port eth0 di srv-db-01 sudah tersambung cable C-0012. Pilih port lain."*; data ↔ daya *"Port data hanya dapat disambung ke port data."*; inlet ↔ inlet / outlet ↔ outlet *"Cable daya harus menyambung power inlet ke power outlet."*; device sama *"Kedua ujung berada di srv-db-01. Pilih device lain untuk Ujung B."*; label ganda *"Label C-0012 sudah dipakai. Pakai label lain."*; Ujung B dikosongkan *"Ujung B dikosongkan karena jenis port-nya tidak cocok dengan Ujung A."*; P4 seperti di atas.
- **MOD-06 Lepas cable:** *"Lepas cable C-0012?"*, *"Sambungan srv-db-01 · eth0 dan sw-tor-01 · port3 diputus; kedua port menjadi kosong."*, toast *"Cable dilepas"*.
- **KOM-36:** sesuai design.md; *"Tidak ada device terhubung."* bila kosong.

## Tes yang ditulis

**Unit (perkiraan 70-90 tes)**
- `chain-impact.test.ts` (area rawan R4, paling lengkap): sisi daya dari outlet ke inlet dengan A/B tersimpan terbalik; sisi data untuk uplink di A, uplink di B, kedua uplink, tanpa uplink, port daya diabaikan; `chainImpact`: PDU tunggal, server dua PSU ke dua PDU (backup), UPS → dua PDU → server (down), rantai tiga tingkat, `backup` berubah `down` saat sumber lain mati belakangan (urutan antrean dibalik), inlet tidak tersambung diabaikan, siklus data, device tanpa cable, hasil unik, `via` dan `depth`, core → 4 ToR → 12 server, server dua uplink ke dua ToR (backup), cable tanpa arah tidak diteruskan; `impactPanel`: kelompok, hulu tanpa label, baris tidak langsung di bawah penyuplainya, jumlah judul unik, kelompok kosong tidak tampil.
- `cable-rules.test.ts`: setiap AC US-CAB-01 AC2-AC5 (dan AC7-AC8 bila P4 = A), `orientCable` empat kombinasi, `nextCableLabel` (kosong, celah, label non-pola diabaikan), ringkasan port tersembunyi.
- `cable-messages.test.ts`, `cable-schemas.test.ts` (label dipangkas, panjang desimal dan > 0, warna dari daftar).

**Integrasi (perkiraan 30-40 tes)**
- `cable-actions.test.ts`: tambah, ubah atribut, ubah ujung, lepas: berhasil dengan satu baris audit; Teknisi dan Viewer ditolak untuk ketiganya; port terpakai lewat kolom A **dan** lewat kolom B (TR5); data ↔ daya, inlet ↔ inlet, device sama, label ganda (cek aplikasi dan constraint); inlet dipilih sebagai A tersimpan sebagai B; ubah yang memakai port miliknya sendiri diizinkan; device Stok ditolak (P4); `not_found`.
- `cable-queries.test.ts`: daftar, cari, filter, halaman; pilihan form menyembunyikan port terpakai; sambungan HAL-10 dari ujung A dan B; impact dari seed (M4): ups-01, pdu-a01-a, core-sw-01, sw-tor-02, srv-db-01; hasil sama setelah cable data ditukar A/B (R4).
- `seed.test.ts`: 46 cable sesuai komposisi; `device-queries.test.ts`: kolom sambungan.

**E2E `tests/e2e/cables.spec.ts` (desktop + HP)**, memakai site, room, rack, dan device uji sendiri berawalan nama proyek dan nomor worker (pola `tests/e2e/fixtures/devices.ts`), agar cable data demo tidak berubah:
1. "Sambungkan" dari port kosong di detail device → Ujung A terisi → port tidak cocok tersembunyi beserta keterangannya → simpan → kembali ke tab Port & cable dengan sambungan dan panel dampak.
2. Label ganda ditolak di form; tipe terkunci Power untuk port daya.
3. Ubah cable dari daftar, lalu Lepas cable (MOD-06) → port kembali kosong.
4. Panel dampak data demo ups-01 (label "Ikut mati", "Tetap menyala lewat jalur cadangan", "lewat pdu-a01-a") dan core-sw-01, dibaca saja.
5. Viewer: daftar cable dan panel tampil tanpa tombol Tambah, Sambungkan, dan menu; `/cables/new` menampilkan "Akses ditolak".

Semua alur modal dan form memanggil `jeda(page)`. Selama mengerjakan hanya typecheck, lint, semua unit, dan berkas integrasi/E2E yang terdampak; suite penuh di CI.

## Dokumen yang diperbarui

- PRD v0.12: Lampiran A (rincian 46 cable, P1), US-CAB-01 AC7-AC8 (bila P4 = A), Lampiran C Cable (label disarankan / warna dari daftar, sesuai P2-P3).
- design.md v0.12: HAL-10 (bagian PR 7), HAL-11, HAL-12, KOM-36, KOM-40, MOD-06 teks; §4 warna cable bila P3 = A. `tokens.json` v5 bila P3 = A.
- tech.md v0.9: §3 berkas baru, §5.2 (sisi dari jenis port, panel), §7 kunci cable, §11 seed cable, riwayat revisi.
- Wireframe 02 (urutan Ujung A daftar cable, nama port seperti katalog: `outlet4`, `port3`, `uplink1`) dan 03 bila terdampak.
- `docs/penjelasan/pr-07-cable.md`, `docs/penjelasan/README.md`, `DOKUMEN.md`, `README.md` dan `specs/README.md` (versi spec), `docs/devlog.md`.

## Risiko

| Risiko | Mitigasi |
|---|---|
| Arah A/B terlewat sebelah (R4) | Sisi dibentuk dari jenis port; tes unit dan integrasi dengan cable tersimpan terbalik |
| Label `backup` salah karena urutan penelusuran | Cek ulang sampai tidak berubah (tech.md §5.2 langkah 3) dengan tes urutan antrean dibalik |
| Dua Admin menyambung port yang sama bersamaan (TR5) | Kunci port `FOR UPDATE` + constraint unik; tes integrasi port terpakai lewat kolom A dan B |
| Tes E2E mengubah cable data demo sehingga tes lain gagal | Device uji sendiri per proyek dan worker; data demo hanya dibaca |
| Seed dan tes reset melewati 30 detik (latensi Neon) | 46 cable dalam satu insert |
