# Penjelasan PR 5: Katalog

Dokumen ini untuk tim (Haldrian, Calvin, Christian) agar bisa memahami dan menjelaskan PR 5 ke dosen. Detail teknis lengkap ada di [`plans/05-katalog.md`](../../plans/05-katalog.md), keputusan di [`docs/devlog.md`](../devlog.md) sesi 17, dan bukti testing di [`docs/testing/`](../testing/README.md) (baris bertanda **PR 5**).

---

## 1. Tujuan dalam satu kalimat

Setelah PR 5, **Admin bisa menyusun katalog perangkat** (manufacturer, device function, dan model beserta port template-nya), sehingga di PR 6 mendaftarkan device cukup memilih model: tinggi, daya, dan semua port-nya langsung terisi.

Posisinya di rencana kerja (tech.md §15): tabel katalog sudah ada sejak PR 3, tetapi belum ada halaman dan datanya. **PR 5 menyiapkan "cetakan" untuk device.** Karena ini halaman daftar pertama, PR 5 juga membuat tabel data, bar cari, dan filter yang dipakai ulang oleh daftar device, cable, dan WO di PR berikutnya.

---

## 2. Apa yang dibangun

| Bagian | Isi | Kode |
|---|---|---|
| **Daftar manufacturer** (HAL-20) | Nama dan jumlah model; cari; Admin: tambah, ubah, hapus | US-CAT-01 |
| **Daftar device function** (HAL-21) | Nama, kategori (IT/Fasilitas), contoh warna elevation, jumlah device | US-CAT-01 |
| **Daftar model** (HAL-22) | Manufacturer, nama, tinggi, full-depth, daya maksimum, jumlah port dan device; cari dan filter manufacturer; 25 baris per halaman; menu baris Duplikat model dan Hapus | US-CAT-02 |
| **Form model** (HAL-23) | Halaman penuh: spesifikasi lalu editor port template; tambah, ubah, dan duplikat | US-CAT-02, US-CAT-03 |
| **Editor port template** (KOM-39) | Baris nama, jenis, konektor, uplink; pola rentang `port[1-48]` dengan pratinjau; total; nama ganda ditandai di barisnya | US-CAT-02 AC2-AC3, US-CAT-03 AC1 |
| **Detail model** (HAL-24) | Spesifikasi, tabel port template, daftar device yang memakai model ini | US-CAT-02 |
| **Modal manufacturer dan device function** (MOD-04, MOD-05) | Pola form dalam modal dari PR 4 | US-CAT-01 |
| **Komponen dasar baru** | Tabel data (KOM-19), bar cari dan filter (KOM-18), kotak centang (KOM-08), pilihan tersegmen (KOM-09), pemberitahuan, penjaga "Buang perubahan?" untuk form halaman penuh | Dipakai PR 6 dst. |
| **Data demo katalog** | 6 manufacturer, 8 device function, 11 model (PRD Lampiran A) | NFR-08 |

Tidak ada paket baru: kotak centang dan pilihan tersegmen memakai `radix-ui` yang sudah terpasang, dan baris port memakai `useFieldArray` dari `react-hook-form`.

---

## 3. Cara kerjanya

### Istilah yang dipakai

| Istilah | Artinya |
|---|---|
| **Manufacturer** | Pembuat perangkat, misalnya Dell atau Cisco. |
| **Device function** | Peran perangkat: Server, Switch, PDU, CRAC. Kategorinya (IT atau Fasilitas) menentukan teknisi mana yang boleh ditugaskan (BR-12). |
| **Model** | Jenis perangkat tertentu, misalnya Dell PowerEdge R650: tinggi 1U, full-depth, daya maksimum 800 W. |
| **Port template** | Daftar port bawaan sebuah model (eth0, eth1, PSU1, PSU2). Saat device dibuat (PR 6), daftar ini disalin menjadi port device. |
| **Pola rentang** | Cara cepat menulis banyak port: `port[1-48]` menjadi port1 sampai port48. |
| **Uplink** | Port data yang mengarah ke jaringan di atasnya (dipakai impact analysis, BR-22). Hanya untuk port Data. |

### Katalog sebagai cetakan

```mermaid
flowchart LR
    M[Manufacturer<br/>Dell] --> MO[Model<br/>PowerEdge R650<br/>1U, 800 W]
    MO --> PT[Port template<br/>eth0, eth1, PSU1, PSU2]
    MO -. PR 6: dipilih saat membuat device .-> D[Device<br/>srv-web-01]
    PT -. disalin, bukan ditautkan .-> P[Port device<br/>eth0, eth1, PSU1, PSU2]
    F[Device function<br/>Server, IT] -.-> D
```

Port device adalah **salinan**, bukan tautan ke port template (BR-20). Karena itu mengubah port template sebuah model tidak mengubah device yang sudah ada (US-CAT-02 AC4); yang berubah hanya device yang dibuat setelahnya. Form ubah model menyebutkan hal ini: *"Perubahan port template hanya berlaku untuk device yang dibuat setelah ini. 8 device yang sudah ada tidak berubah."*

### Pola rentang (US-CAT-03 AC1)

1. Admin mengetik `port[1-48]` di kolom nama. Di bawah baris langsung tampil *"Akan menjadi 48 port: port1 sampai port48"*, dan total di bawah tabel ikut naik.
2. Saat kolom ditinggalkan (atau saat Simpan), satu baris itu dijabarkan menjadi 48 baris dengan jenis dan konektor yang sama.
3. Penjabaran memakai fungsi yang sama di browser dan di server (`domain/port-pattern.ts`, dipanggil dari skema Zod), jadi hasilnya pasti sama. Nama ganda dicek setelah dijabarkan: `port[1-4]` ditambah `port3` ditolak di baris `port3`.

Aturannya: angka awal tidak boleh lebih besar dari angka akhir, satu pola paling banyak 256 port, dan nol di depan dipertahankan (`ge[01-24]` menjadi ge01 sampai ge24).

### Spesifikasi terkunci (US-CAT-02 AC6, keputusan PR 5)

Posisi device di rack dihitung dari tinggi dan full-depth model-nya. Bila tinggi model 1U yang sudah dipasang di 8 rack diubah menjadi 2U, device itu bisa tiba-tiba menimpa device di atasnya. Karena itu, **bila model sudah dipakai device, tinggi dan full-depth tidak bisa diubah**: form menampilkannya sebagai teks tetap dengan keterangan *"Tinggi dan full-depth tidak dapat diubah karena model ini dipakai 8 device."* Server juga menolak, walaupun permintaan dikirim tanpa lewat form. Nama, manufacturer, daya maksimum, dan port template tetap bisa diubah.

Server mengunci baris model (`FOR UPDATE`) sebelum menghitung device pemakainya, agar perubahan tinggi tidak lolos bersamaan dengan pembuatan device baru.

### Hapus yang ditolak (BR-14)

| Yang dihapus | Ditolak bila | Pesan |
|---|---|---|
| Manufacturer | Masih punya model | *"Manufacturer ini masih dipakai 2 model. Hapus model-nya terlebih dahulu."* |
| Device function | Masih dipakai device | *"Device function ini masih dipakai 12 device. Ganti device function device tersebut terlebih dahulu."* |
| Model | Masih dipakai device | *"Model ini masih dipakai 8 device. Hapus device-nya terlebih dahulu."* |

Seperti PR 4, pemeriksaan aplikasi dilakukan dulu agar pesannya jelas, dan constraint database (FK RESTRICT) menjadi pengaman terakhir bila dua permintaan datang bersamaan.

### Tabel daftar dengan parameter URL

Cari, filter, dan nomor halaman disimpan di alamat halaman, misalnya `/models?q=dell&manufacturer=...&page=2`. Server membaca parameter itu, lalu database yang memfilter dan memotong 25 baris. Keuntungannya: alamat bisa dibagikan ke teman satu tim, tombol kembali browser bekerja, dan daftar device yang nanti berisi ratusan baris tetap ringan karena browser hanya menerima 25 baris.

---

## 4. Keputusan yang diambil dan alasannya

Setiap keputusan dibahas dengan pilihan ganda di plan mode, lalu dicatat di PRD v0.10, design.md v0.9, tech.md v0.6, dan devlog.

| Keputusan | Alasan |
|---|---|
| US-CAT-03 (Should) ikut PR 5: pola rentang dan duplikat model | Mengisi 48 port satu per satu tidak realistis untuk demo; fitur ini paling terasa manfaatnya saat menyusun katalog. |
| Seed katalog di PR 5 | PR 6 langsung punya model untuk membuat device; demo katalog tidak dimulai dari kosong. |
| Tinggi dan full-depth terkunci bila model dipakai device | Mencegah device di rack tiba-tiba bertabrakan (lihat §3). |
| Kategori device function boleh diubah walau dipakai | Berlaku untuk penugasan berikutnya; WO dan maintenance plan yang ada tidak berubah. |
| Port template disimpan ganti-semua | Sederhana dan aman, karena port device tidak bertaut ke port template (BR-20). |
| Jeda terarah di video E2E | Modal di video PR 4 hanya terlihat sekitar 2 detik; kini tes berhenti sekitar 1 detik di langkah penting, hanya saat `pnpm test:evidence`. |
| Hapus model juga dari menu baris daftar | Diminta tim saat meninjau preview: tabel katalog lain sudah bisa menghapus langsung dari daftar, model harus sama. |
| Angka daya model dipilih agar RK-A01 = 4.300 W | Sesuai PRD Lampiran A saat device di-seed di PR 6. |

---

## 5. Masalah yang ditemukan dan cara mengatasinya

| Masalah | Cara ditemukan | Penyelesaian |
|---|---|---|
| Jumlah model per manufacturer selalu 0 | Tes integrasi query | Subquery hitung memakai nama kolom tanpa nama tabel, sehingga terbaca sebagai kolom tabel di dalam subquery. Nama tabel kini ditulis lengkap. |
| Cari "dell r650" tidak menemukan Dell PowerEdge R650 | Tes integrasi query | Cari dipecah per kata; setiap kata harus ada di nama model atau manufacturer. |
| Halaman Model dan detail model gagal tampil | Tes E2E | Tombol berbentuk tautan ("Tambah model", "Ubah") menambahkan ikon memuat sebagai anak kedua, padahal mode tautan hanya menerima satu anak. Komponen `Button` kini tidak menambahkan ikon memuat pada mode tautan. |
| Di HP, tombol menu titik tiga tidak bisa diklik bila nama di kolom pertama sangat panjang | Tes E2E HP (`pnpm test:evidence`) | Kolom pertama tabel menempel di kiri saat digeser; nama panjang membuatnya lebih lebar dari layar sehingga menutupi kolom lain. Di HP isinya kini dibatasi lebarnya dan boleh turun baris. |
| Tes E2E sesekali membuka "Halaman tidak ditemukan" untuk model uji | Tes E2E | Satu proyek (desktop atau HP) memakai beberapa worker sekaligus, dan pembersihan per nama proyek menghapus data worker lain di tengah tes. Awalan data uji kini memuat nomor worker (`catalogPrefix`), dicatat di `CLAUDE.md`. |
| Error kolom port tidak tampil di barisnya | Saat merancang | Kunci error dari server kini memakai path lengkap (`portTemplates.3.name`), bukan hanya nama kolom pertama. |

---

## 6. Pengujian

| Jenis | Alat | Jumlah baru di PR 5 | Yang dibuktikan |
|---|---|---|---|
| Unit | Vitest | 50 tes (total 432; total naik 78 karena pemeriksaan token PR 1 otomatis menambah satu tes per berkas sumber baru) | Pola rentang (sah, tidak sah, nol di depan, batas 256), kunci spesifikasi, nama port ganda, duplikat model, kalimat pesan, skema form, kunci error bertingkat, parameter halaman daftar, format spesifikasi model |
| Integrasi | Vitest + database Neon | 32 tes (total 116) | Kesembilan action katalog: Admin berhasil dengan satu baris audit; Teknisi dan Viewer ditolak; nama ganda; hapus ditolak dengan jumlah; spesifikasi terkunci; port device lama tidak berubah; query jumlah, cari, filter, dan halaman; seed 6/8/11 |
| E2E | Playwright (desktop + HP 375 px) | 9 skenario (18 run: desktop dan HP) | Device function, manufacturer, model dengan pola rentang, duplikat model, model yang dipakai device, "Buang perubahan?", tampilan Teknisi dan Viewer |

Video E2E skenario baru nomor 23 sampai 31 (`us-cat-01-...`, `model-dan-port-template-...`, `us-auth-03-ac2-katalog-...`, desktop dan HP) dengan jeda di langkah penting: [`docs/testing/e2e/`](../testing/e2e/). Skenario lama ikut direkam ulang tanpa perubahan.

Kolom "Mencakup" di bukti testing kini memasangkan setiap AC ke user story terdekat sebelumnya, sehingga judul seperti *"US-CAT-02 AC1, AC2, AC3 dan US-CAT-03 AC1"* tercatat benar (sebelumnya semua AC tercatat untuk kedua user story). Bukti lengkap: [`docs/testing/README.md`](../testing/README.md).

---

## 7. Di mana kodenya

| Bagian | Berkas |
|---|---|
| Aturan murni | `src/domain/port-pattern.ts`, `catalog-rules.ts`, `catalog-messages.ts` |
| Skema form | `src/domain/schemas/catalog.ts` |
| Server action | `src/server/actions/catalog.ts`, pola bersama `src/server/actions/mutation.ts` |
| Query halaman | `src/server/queries/catalog.ts`, parameter daftar `src/lib/list-params.ts` |
| Halaman | `src/app/(app)/manufacturers/`, `device-functions/`, `models/` (daftar, `new`, `[id]`, `[id]/edit`) |
| Komponen katalog | `src/components/sirama/catalog-forms.tsx`, `catalog-manager.tsx`, `model-form.tsx`, `port-template-editor.tsx`, `use-unsaved-guard.tsx`, `use-action-submit.ts` |
| Komponen dasar | `src/components/ui/` (data-table, filter-bar, checkbox, segmented-control, notice) |
| Seed | `db/seed/catalog.ts` |
| Tes | `tests/unit/` (port-pattern, catalog-rules, catalog-messages, catalog-schemas, action-result, list-params), `tests/integration/catalog-actions.test.ts`, `catalog-queries.test.ts`, `tests/e2e/catalog.spec.ts`, `tests/e2e/fixtures/catalog.ts`, `tests/e2e/pace.ts` |

---

## 8. Kronologi pengerjaan

1. **Rencana** (plan mode): lima pertanyaan diputuskan tim lewat pilihan ganda (lihat §4); rencana di `plans/05-katalog.md`.
2. **Domain**: pola rentang, kunci spesifikasi, pesan, skema; unit test.
3. **Server**: action dan query katalog, `adminMutation` bersama; tes integrasi.
4. **Seed** katalog dan tesnya; seed ke database `dev`.
5. **Komponen dasar** dan contohnya di `/dev/components`, lalu halaman HAL-20 s.d. HAL-24.
6. **E2E** dengan jeda untuk video.
7. **Dokumen**: PRD v0.10, design.md v0.9, tech.md v0.6, CLAUDE.md, penjelasan ini, bukti testing.

---

## 9. Cara mencoba sendiri

1. Buka preview, login sebagai Andi (Admin), buka **Katalog → Model**.
2. Database preview disalin dari produksi yang belum punya katalog, jadi daftar kosong. Mulai dari **Katalog → Manufacturer** → "Tambah manufacturer" (misalnya Dell).
3. **Katalog → Device function**: coba simpan tanpa kategori; pesan *"Pilih kategori."* muncul.
4. **Katalog → Model** → "Tambah model": pilih Dell, isi nama, tinggi 1. Di Port template klik "Tambah port", ketik `eth[0-1]`, lihat pratinjau, lalu pindah kolom: dua baris terbentuk. Tambah `PSU1` jenis Power inlet. Simpan.
5. Di detail model, menu titik tiga → "Duplikat model": form berisi salinan dengan nama *"(salinan)"*.
6. Hapus manufacturer Dell selagi masih punya model: muncul alasan dengan jumlah model.
7. Login sebagai Sari (Viewer): katalog terbaca tanpa tombol tambah, dan `/models/new` menampilkan "Akses ditolak".

Di lokal (`pnpm db:seed`) katalog berisi 11 model demo; kunci spesifikasi model yang dipakai device bisa dilihat di video E2E sampai device dibuat di PR 6.

---

## 10. Pertanyaan yang mungkin diajukan dosen

**Kenapa port device disalin, bukan ditautkan ke port template?** Karena di lapangan perangkat bisa berbeda dari katalog, misalnya ditambah kartu jaringan. Bila port ditautkan, mengubah katalog akan mengubah semua perangkat yang sudah terpasang dan cable yang tersambung ke port-nya bisa hilang. Dengan salinan, katalog hanya memengaruhi perangkat baru (BR-20).

**Bagaimana kalau dua orang menulis pola yang menghasilkan nama sama?** Nama ganda dicek setelah semua pola dijabarkan, di browser dan di server dengan fungsi yang sama. Database juga punya constraint unik nama port per model sebagai pengaman terakhir.

**Kenapa tinggi model dikunci, padahal nama boleh diubah?** Nama tidak memengaruhi posisi device. Tinggi dan full-depth menentukan slot U yang ditempati di rack; mengubahnya bisa membuat dua device menempati slot yang sama tanpa ada yang memeriksa.

**Kenapa cari dan halaman disimpan di URL?** Agar daftar bisa dibagikan dan dibuka ulang dengan keadaan yang sama, dan agar database yang memfilter, bukan browser. Untuk daftar device yang bisa berisi ratusan baris, browser hanya menerima 25 baris per halaman.

**Video E2E sekarang lebih lambat, apakah tesnya jadi lambat?** Tidak. Jeda hanya aktif saat membuat bukti testing (`pnpm test:evidence`). Di CI dan `pnpm test:e2e` jeda dilewati.
