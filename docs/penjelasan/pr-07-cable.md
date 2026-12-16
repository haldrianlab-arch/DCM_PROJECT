# Penjelasan PR 7: Cable dan impact analysis

Dokumen ini untuk tim (Haldrian, Calvin, Christian) agar bisa memahami dan menjelaskan PR 7 ke dosen. Detail teknis lengkap ada di [`plans/07-cable.md`](../../plans/07-cable.md), keputusan di [`docs/devlog.md`](../devlog.md) sesi 19, dan bukti testing di [`docs/testing/`](../testing/README.md) (baris bertanda **PR 7**).

---

## 1. Tujuan dalam satu kalimat

Setelah PR 7, **Admin bisa menyambungkan dua port dengan cable, mengubah, dan melepasnya, dan setiap user bisa melihat device mana yang ikut mati atau terputus bila sebuah device dimatikan**, termasuk device di ujung rantai daya dan data serta device yang selamat karena punya jalur cadangan.

Posisinya di rencana kerja (tech.md §15): device dan port-nya sudah ada sejak PR 6, tetapi kolom "Tersambung ke" di detail device masih "—". **PR 7 menyambungkan perangkat-perangkat itu.** Panel dampak yang dibuat di sini dipakai lagi oleh form WO dan maintenance plan di PR 9-10.

Area rawan PRD §11 di PR ini: **R4 impact analysis** (arah cable A/B, rantai berlapis, jalur cadangan). Tesnya paling lengkap di PR ini.

---

## 2. Apa yang dibangun

| Bagian | Isi | Kode |
|---|---|---|
| **Daftar cable** (HAL-11) | Label, tipe, warna (lingkaran dan nama), Ujung A, Ujung B, panjang; cari label atau nama device; filter tipe dan device; 25 baris per halaman. Nama device menuju detail device | US-CAB-01, US-CAB-02 |
| **Form cable** (HAL-12) | Bagian Sambungan (pemilih port Ujung A dan Ujung B) dan Atribut (label disarankan, tipe, warna, panjang); tambah dan ubah | US-CAB-01, US-CAB-02 AC1 |
| **Pemilih port** (KOM-40) | Device (hanya Aktif/Maintenance, dengan lokasi) lalu port kosong; Ujung B hanya port yang jenisnya cocok; keterangan port yang disembunyikan dan alasannya | US-CAB-01 AC2-AC5, AC7 |
| **Lepas cable** (MOD-06) | Dari daftar cable atau tabel port detail device; dialog menyebut kedua ujung; kedua port kosong lagi | US-CAB-02 AC2 |
| **Tab Port & cable** (HAL-10) | Kolom "Tersambung ke" (device · port, tautan) dan label cable; Admin: "Sambungkan" di port kosong, menu Ubah cable dan Lepas cable di port tersambung | US-IMP-01 |
| **Panel dampak** (KOM-36) | Di bawah tabel port: device terhubung langsung beserta pasangan port, device di hilir rantai dengan keterangan "lewat [device]", dan label "Ikut mati" atau "Tetap menyala lewat jalur cadangan" | US-IMP-01 s.d. US-IMP-05 |
| **Warna cable** | 8 warna tetap dengan token `cable-*` baru (tokens.json v5) | Keputusan P3 |
| **Data demo cable** | 46 cable `C-0001` s.d. `C-0046` (PRD Lampiran A) | NFR-08 |

---

## 3. Cara kerjanya

### Istilah yang dipakai

| Istilah | Artinya |
|---|---|
| **Cable** | Sambungan antara tepat dua port di dua device berbeda. Satu port hanya boleh dipakai satu cable. |
| **Port data / power inlet / power outlet** | Jenis port. Data hanya ke data; cable daya selalu dari outlet (sumber, misalnya PDU) ke inlet (penerima, misalnya PSU server). |
| **Port uplink** | Port data yang menuju jaringan di atasnya (misalnya `eth0` server ke switch ToR, `uplink1` switch ToR ke core switch). Menentukan arah data (BR-22). |
| **Hulu dan hilir** | Hulu = yang menyuplai (PDU bagi server). Hilir = yang disuplai (server bagi PDU). Hanya device di hilir yang bisa ikut mati. |
| **Jalur cadangan** | Sumber lain yang masih hidup. Server dengan dua PSU ke PDU-A dan PDU-B tetap menyala bila hanya satu PDU mati. |

### Aturan menyambung cable (US-CAB-01)

Semua aturan ada di satu fungsi murni `checkCableEnds` (`src/domain/cable-rules.ts`), dipakai form (agar langsung terlihat), server (penentu), dan seed (agar data demo juga sah).

| Contoh | Hasil |
|---|---|
| `srv-db-01 eth1` ke `sw-tor-01 port10`, tipe Cat6 | Tersimpan |
| `srv-db-01 eth0`, padahal sudah dipakai C-0002 | Ditolak: *"Port eth0 di srv-db-01 sudah tersambung cable C-0002. Pilih port lain."* (AC2) |
| Port data ke outlet PDU | Ditolak: *"Port data hanya dapat disambung ke port data."* (AC3) |
| PSU ke PSU, atau outlet ke outlet | Ditolak: *"Cable daya harus menyambung power inlet ke power outlet."* (AC4) |
| Dua port di device yang sama | Ditolak (AC5) |
| Label C-0001 dipakai lagi | Ditolak: *"Label C-0001 sudah dipakai. Pakai label lain."* (AC6) |
| Salah satu device berstatus Stok atau Pensiun | Ditolak (AC7, baru) |
| Port daya dengan tipe Cat6, atau port data dengan tipe Power | Ditolak (AC8, baru); di form tipe sudah terkunci Power untuk port daya |

Di form, port yang tidak boleh dipilih tidak ditampilkan sama sekali, dan alasannya ditulis di bawahnya: *"2 port disembunyikan: PSU1, PSU2 jenis tidak cocok."* Server tetap memeriksa ulang karena permintaan bisa dikirim langsung tanpa form.

### Arah cable daya disimpan seragam (T8)

Admin boleh memilih ujung dari sisi mana pun (misalnya mulai dari PSU server). Server menukar urutannya sehingga **port A selalu outlet dan port B selalu inlet**. Daftar cable pun konsisten: Ujung A selalu sisi sumber daya.

### Panel dampak: siapa ikut mati? (US-IMP, area rawan R4)

Setiap cable diubah menjadi panah hulu → hilir:
- **Daya:** dari device pemilik outlet ke device pemilik inlet.
- **Data:** dari device di ujung bukan uplink ke device pemilik port uplink. Cable data tanpa arah (kedua ujung uplink atau keduanya bukan) tidak diteruskan.

Panah dibentuk dari **jenis port**, bukan dari kolom A/B. Walaupun data cable tercatat terbalik, hasilnya sama (risiko R4; dites dengan menukar ujung lima cable demo).

Lalu aturan BR-21 dijalankan sampai tidak ada perubahan: **sebuah device ikut mati bila semua sumbernya mati.** Bila masih ada satu sumber hidup, device itu tetap menyala lewat jalur cadangan dan penelusuran berhenti di situ.

Contoh dengan data demo:

| Device dimatikan | Yang terlihat di panel |
|---|---|
| `ups-01` | 6 PDU ikut mati. Server RK-A01 dan RK-A02 ikut mati (kedua PDU-nya dari UPS). Server RK-A03 dan RK-A04 **tetap menyala lewat jalur cadangan** (PDU-B-nya bukan dari UPS). Total 18 device. |
| `pdu-a01-a` | Ketiga server RK-A01 tetap menyala lewat PDU-B; `ups-01` tampil di hulu tanpa label. |
| `core-sw-01` | 4 switch ToR dan 12 server di belakangnya ikut terputus (lewat switch ToR masing-masing). |
| `srv-db-01` | 3 device di hulu: `sw-tor-01` (data), `pdu-a01-a` dan `pdu-a01-b` (daya), lengkap dengan pasangan port. |
| `fw-01` | *"Tidak ada device terhubung."* |

Panel dihitung setiap halaman dibuka, tidak disimpan (US-IMP-02 AC4): cable yang baru disambung atau dilepas langsung terlihat.

### Dua Admin menyambung port yang sama bersamaan

Server mengunci device kedua ujung (agar tidak sedang dipindah ke Stok), lalu kedua port, dengan urutan tetap. Permintaan kedua menunggu, lalu melihat port sudah dipakai dan mendapat pesan yang sama dengan AC2. Constraint unik di database tetap menjadi pengaman terakhir. Tes integrasi menjalankan dua permintaan bersamaan dan memastikan hanya satu yang tersimpan.

---

## 4. Keputusan yang diambil dan alasannya

Empat pertanyaan terbuka diputuskan tim lewat pilihan ganda; semuanya memilih rekomendasi.

| Keputusan | Alasan |
|---|---|
| 46 cable demo: 40 dari rincian PRD + 6 cable `ups-01` ke empat PDU-A serta PDU-B RK-A01 dan RK-A02 (P1) | Rincian PRD hanya menghasilkan 40 cable padahal jumlahnya 46. Enam cable UPS membuat rantai berlapis dan jalur cadangan tampil bersamaan saat UPS dibuka, cocok untuk demo US-IMP-03 dan US-IMP-04. PRD Lampiran A diperbarui (v0.12). |
| Label disarankan `C-xxxx` berikutnya, boleh diganti (P2) | Admin tidak perlu mengingat nomor terakhir; label tetap bisa disesuaikan dengan label fisik yang sudah ada. Tidak memakai counter karena label cable bukan nomor resmi seperti asset tag. |
| Warna dari daftar tetap 8 warna dengan token baru (P3) | Isian bebas akan menghasilkan "biru", "Biru", "blue" untuk warna yang sama. Daftar tetap bisa ditampilkan sebagai lingkaran warna dan tetap memenuhi aturan "tidak ada warna di luar token". |
| Hanya device Aktif/Maintenance yang bisa disambung, dan tipe cable cocok dengan jenis port (P4) | Konsisten dengan PR 6: device yang dipindah ke Stok/Pensiun dilepas cable-nya, jadi tidak masuk akal bisa disambung lagi. Tipe Power untuk port data membuat data tidak bisa dibaca. PRD US-CAB-01 AC7-AC8 ditambahkan. |
| Cable daya disimpan dengan outlet di port A | Data seragam dan daftar cable mudah dibaca; penelusuran tetap tidak bergantung pada urutan ini. |
| Label hasil hanya untuk device di hilir | Device di hulu (misalnya PDU yang menyuplai server ini) tidak terdampak bila server dimatikan; memberi label "Ikut mati" padanya akan menyesatkan. |
| Jumlah di judul panel = device unik termasuk tidak langsung | Judul menjawab pertanyaan "berapa device yang perlu diperhatikan", bukan hanya yang tersambung langsung. |
| Device tidak langsung tampil di bawah device penyuplainya, diurutkan menurut label cable | Server dengan dua PDU yang sama-sama mati selalu tampil di bawah PDU yang sama setiap kali halaman dibuka, tidak berganti-ganti. |
| Tidak ada halaman detail cable | Sesuai sitemap design.md; semua informasi cable sudah ada di daftar dan di detail kedua device. |
| Tanpa dependensi baru | Semua dibangun dengan komponen yang sudah ada (combobox, pilihan tersegmen, isian angka). |

---

## 5. Masalah yang ditemukan dan cara mengatasinya

| Masalah | Cara ditemukan | Penyelesaian |
|---|---|---|
| PRD menyebut 46 cable, rinciannya hanya 40 | Saat merancang seed | Ditanyakan ke tim (P1); 6 cable UPS → PDU ditambahkan, PRD Lampiran A diperbarui. |
| Warna cable tidak punya token | Saat merancang HAL-11 | Ditanyakan ke tim (P3); 8 token `cable-*` ditambahkan ke tokens.json v5 dan design.md §4.8. |
| Server dengan dua PDU mati kadang tampil di bawah PDU-A, kadang PDU-B | Saat menulis tes integrasi panel ups-01 | Urutan baris dari database tidak tetap. Cable kini diurutkan menurut label sebelum ditelusuri. |
| Query seed cable menggabungkan semua port dengan semua device | Pembacaan ulang kode sebelum seed dijalankan | Join diperbaiki menjadi port milik device itu sendiri. |
| Deadlock saat menyimpan cable di E2E | E2E lokal | Tes integrasi yang dijalankan bersamaan mengosongkan semua tabel (`TRUNCATE`). Bukan bug aplikasi; tes integrasi dan E2E lokal dijalankan bergantian. |
| Data uji E2E tidak bisa dihapus | Saat merancang E2E | Cable menahan port (foreign key restrict). Pembersihan data uji kini menghapus cable dulu, baru device. |

---

## 6. Pengujian

| Jenis | Alat | Jumlah baru di PR 7 | Yang dibuktikan |
|---|---|---|---|
| Unit | Vitest | 83 tes (ditambah 1 kasus "warna cable" di tes label lama, tercatat di PR asal tes itu) | Penelusuran berantai (PDU tunggal, dua PSU, UPS → PDU → server, tiga tingkat, siklus, arah data dari uplink, cable tanpa arah, hasil sama dari ujung A atau B), isi panel (urutan, via, pasangan port, hulu/hilir), aturan sambung AC2-AC8, arah simpan cable daya, saran label, ringkasan nama port, kalimat pesan, skema form |
| Integrasi | Vitest + database Neon | 37 tes | Ketiga action cable: Admin berhasil dengan audit kedua ujung; Teknisi dan Viewer ditolak; setiap aturan AC2-AC8 di server; cable daya dibalik ke outlet di port A; dua Admin bersamaan; ubah dan lepas. Query daftar, cari, filter, pilihan form. Panel dampak dari data demo (ups-01, pdu-a01-a, core-sw-01, sw-tor-02, srv-db-01), hasil sama setelah ujung lima cable ditukar, dan berubah setelah cable dilepas. Seed 46 cable |
| E2E | Playwright (desktop + HP 375 px) | 5 skenario (10 run) | Sambungkan dari detail device sampai panel terbarui, tipe terkunci Power dan label ganda, ubah lalu lepas dari daftar, panel dampak ups-01 dan core-sw-01, Viewer tanpa tombol Admin |

Video E2E skenario baru (`us-cab-...`, `kom-36-...`, desktop dan HP) ada di [`docs/testing/e2e/`](../testing/e2e/). Bukti lengkap: [`docs/testing/README.md`](../testing/README.md).

---

## 7. Di mana kodenya

| Bagian | Berkas |
|---|---|
| Aturan murni | `src/domain/cable-rules.ts`, `chain-impact.ts`, `cable-messages.ts` |
| Skema form | `src/domain/schemas/cables.ts` |
| Server action | `src/server/actions/cables.ts` |
| Query halaman dan panel | `src/server/queries/cables.ts`; kolom sambungan di `src/server/queries/devices.ts` |
| Halaman | `src/app/(app)/cables/` (daftar, `new`, `[id]/edit`); `src/app/(app)/devices/[id]/page.tsx` |
| Komponen | `src/components/sirama/cable-form.tsx`, `port-picker.tsx`, `cable-actions.tsx`, `cable-color.tsx`, `impact-panel.tsx`, `device-port-table.tsx` |
| Token warna | `specs/design-system/tokens.json` (v5), `src/app/globals.css` |
| Seed | `db/seed/cables.ts` |
| Tes | `tests/unit/` (chain-impact, cable-rules, cable-messages, cable-schemas, labels), `tests/integration/cable-actions.test.ts`, `cable-queries.test.ts`, `seed.test.ts`, `device-queries.test.ts`, `tests/e2e/cables.spec.ts`, `tests/e2e/fixtures/cables.ts` |

---

## 8. Kronologi pengerjaan

1. **Rencana** (plan mode): dua celah dokumen dan dua aturan baru diputuskan tim lewat pilihan ganda (P1-P4); rencana di `plans/07-cable.md`.
2. **Domain**: penelusuran berantai dan isi panel, aturan sambung, pesan, skema; unit test.
3. **Server**: query dan action cable dengan urutan kunci device → port → cable.
4. **Komponen dan halaman**: panel dampak, tabel port, menu cable, form dengan pemilih port, daftar cable, token warna.
5. **Seed** 46 cable; tes integrasi panel dampak dari data demo.
6. **E2E** cable dan panel.
7. **Dokumen**: PRD v0.12, design.md v0.12, tech.md v0.9, tokens.json v5, penjelasan ini.

---

## 9. Cara mencoba sendiri

1. Buka preview, login sebagai Andi (Admin). Database preview disalin dari produksi, yang belum punya cable sampai produksi di-seed ulang setelah merge; di lokal (`pnpm db:seed`) ada 46 cable.
2. **Inventaris → Cable**: 46 cable. Cari `srv-db-01`, atau filter Tipe Fiber.
3. Buka detail `ups-01` → tab **Port & cable**: panel dampak menampilkan 18 device; server RK-A03 dan RK-A04 berlabel "Tetap menyala lewat jalur cadangan".
4. Buka detail `fw-01` → tab Port & cable → **Sambungkan** di `port1`. Ujung A sudah terisi. Pilih Ujung B `sw-tor-01`: PSU tidak ditampilkan, alasannya tertulis. Pilih port kosong lalu **Simpan cable**. Kembali ke detail fw-01 dengan sambungan dan panel terbarui.
5. **Tambah cable** dari daftar, Ujung A `sw-tor-02 PSU1`, Ujung B `pdu-a03-b` (inlet disembunyikan): tipe terkunci Power. Simpan: di daftar, Ujung A tertulis PDU (outlet).
6. Menu titik tiga sebuah cable → **Lepas cable**: dialog menyebut kedua ujung; setelah dilepas port-nya kosong lagi.
7. Login sebagai Sari (Viewer): daftar dan panel terbaca, tanpa tombol Tambah, Sambungkan, dan menu; `/cables/new` menampilkan "Akses ditolak".

---

## 10. Pertanyaan yang mungkin diajukan dosen

**Bagaimana sistem tahu arah aliran data, padahal cable data tidak punya "outlet"?** Dari penanda port uplink di model (BR-22). Port `eth0` server bertanda uplink karena menuju switch; port `uplink1` switch ToR menuju core switch. Cable dari port biasa ke port uplink berarti data mengalir ke device pemilik uplink. Penanda ini sudah ada sejak PR 5 di port template.

**Bagaimana kalau cable tercatat terbalik (A dan B tertukar)?** Hasilnya tetap sama, karena arah ditentukan dari jenis port (outlet/inlet, uplink), bukan dari kolom mana yang disebut A. Ini dites langsung dengan menukar ujung lima cable demo lalu membandingkan panelnya.

**Kenapa server RK-A03 tetap menyala walau UPS mati?** Server itu punya dua PSU: PSU1 dari PDU-A (yang disuplai UPS, ikut mati) dan PSU2 dari PDU-B RK-A03 (tidak tersambung ke UPS, tetap hidup). Satu sumber hidup cukup, jadi server itu punya jalur cadangan.

**Bagaimana kalau ada siklus, misalnya cable salah catat yang membuat A menyuplai B dan B menyuplai A?** Penelusuran tidak berputar terus: device yang sudah dinyatakan mati tidak diproses lagi, dan perhitungan berhenti saat tidak ada perubahan. Ada unit test khusus untuk siklus.

**Kenapa panel dampak tidak disimpan di database?** Karena cable bisa berubah kapan saja. Bila disimpan, panel bisa menunjukkan keadaan lama. Dihitung setiap halaman dibuka selalu benar, dan datanya kecil (puluhan cable) sehingga cepat.

**Kenapa device Stok tidak bisa disambung?** Device Stok tidak terpasang di mana pun. Saat device dipindah ke Stok (PR 6), cable-nya otomatis dilepas; bila device Stok bisa disambung lagi, data menjadi tidak konsisten.
