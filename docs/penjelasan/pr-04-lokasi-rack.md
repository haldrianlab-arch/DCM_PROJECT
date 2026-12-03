# Penjelasan PR 4: Lokasi dan rack

Dokumen ini untuk tim (Haldrian, Calvin, Christian) agar bisa memahami dan menjelaskan PR 4 ke dosen. Detail teknis lengkap ada di [`plans/04-lokasi-rack.md`](../../plans/04-lokasi-rack.md), keputusan di [`docs/devlog.md`](../devlog.md) sesi 16, dan bukti testing di [`docs/testing/`](../testing/README.md) (baris bertanda **PR 4**).

---

## 1. Tujuan dalam satu kalimat

Setelah PR 4, **Admin bisa mencatat lokasi fisik ruang server** (site, room, rack) lewat halaman Lokasi, dan semua peran bisa **melihat isi setiap rack seperti tampak aslinya** (elevation) beserta U terpakai dan estimasi dayanya.

Posisinya di rencana kerja (tech.md §15): PR 3 menyiapkan tabelnya, **PR 4 adalah fitur pertama yang mengubah data lewat aplikasi**. Karena itu PR 4 juga menetapkan pola yang dipakai semua PR berikutnya: bentuk server action, form dalam modal, pesan error, dan cara mengujinya.

---

## 2. Apa yang dibangun

| Bagian | Isi | Kode |
|---|---|---|
| **Halaman Lokasi** (HAL-06) | Pohon site → room → rack. Setiap rack menampilkan tinggi, U terpakai, utilisasi, dan estimasi daya. Admin mendapat tombol tambah dan menu Ubah/Hapus | US-LOC-01, US-RAK-01 |
| **Detail rack** (HAL-07) | Lokasi rack, ringkasan, dan elevation dua sisi (Depan, Belakang) dari U tertinggi ke U1 | US-RAK-02 |
| **Elevation** (KOM-32) | Blok device berwarna menurut device function, device full-depth tampil di kedua sisi (sisi lain berarsir), daftar "Terpasang 0U", keterangan saat disorot atau diketuk | US-RAK-02 AC1-AC5 |
| **Estimasi daya** | Jumlah daya maksimum model semua device di rack; bila rack punya kapasitas: *"3.450 / 5.000 W (69%)"* dengan batang kemajuan | BR-19, US-RAK-03 AC1, AC3 |
| **Modal site, room, rack** (MOD-01 s.d. MOD-03) | Satu form untuk tambah dan ubah; induk (site/room) bisa diganti untuk memindah | US-LOC-01, US-RAK-01 |
| **Dialog konfirmasi** (MOD-06) | Hapus yang aman meminta konfirmasi; hapus yang ditolak aturan menampilkan alasan dan jumlah isinya | BR-14 |
| **Komponen dasar** | Modal, menu titik tiga, combobox dengan pencarian, input angka, toast, breadcrumb, keterangan, batang kemajuan, keadaan kosong | Dipakai semua PR berikutnya |

Tiga paket baru: `react-hook-form` dan `@hookform/resolvers` (form, keputusan PR 2), serta `cmdk` (combobox dengan pencarian). Semuanya dirilis lebih dari 24 jam sebelum dipasang.

---

## 3. Cara kerjanya

### Istilah yang dipakai

| Istilah | Artinya |
|---|---|
| **Server action** | Fungsi di server yang dipanggil langsung dari tombol atau form di browser. Semua perubahan data lewat sini. |
| **Elevation** | Gambar rack dari depan dan belakang, satu kotak per U, seperti melihat rack aslinya. |
| **U** | Satuan tinggi rack (4,445 cm). Rack standar 42U. |
| **Full-depth / half-depth** | Device full-depth sedalam rack (terlihat dari depan dan belakang); half-depth hanya mengisi satu sisi. |
| **Device 0U** | Device yang tidak memakai slot U, misalnya PDU vertikal di samping rack. |
| **Toast** | Pesan kecil di pojok bawah yang hilang sendiri setelah 4 detik, misalnya "Rack tersimpan". |

### Alur satu aksi: Admin menyimpan rack

```mermaid
sequenceDiagram
    actor A as Admin
    participant F as Form (browser)
    participant S as Server action
    participant D as Database
    A->>F: isi nama, room, tinggi, klik Simpan rack
    F->>F: cek isian dengan skema Zod (pesan langsung di kolom)
    F->>S: createRack(isian)
    S->>S: 1. authorize("admin"), Teknisi/Viewer ditolak
    S->>S: 2. cek ulang isian dengan skema yang sama
    S->>D: 3. mulai transaksi
    S->>D: 4. aturan: room ada? nama sudah dipakai di room itu?
    S->>D: simpan rack
    S->>D: 5. tulis audit log (transaksi yang sama)
    S->>S: 6. segarkan halaman Lokasi
    S-->>F: { ok: true, data: { id } }
    F-->>A: modal tertutup, toast "Rack tersimpan" + tautan Buka rack
```

Bila aturan dilanggar, server action **tidak melempar error**, tetapi mengembalikan `{ ok: false, code, message, fieldErrors }`. Form menampilkan pesannya di kolom yang tepat, misalnya di bawah kolom nama: *"Nama rack sudah dipakai di room Ruang Server Gedung A. Pakai nama lain."*

Isian dicek **dua kali** dengan skema yang sama: di browser agar pesan langsung muncul, dan di server karena permintaan bisa dikirim tanpa lewat form. Hak akses juga dicek di server; tombol yang disembunyikan hanya pelengkap.

### Dua lapis penjaga (lanjutan PR 3)

PR 3 memasang aturan di database (nama unik, rack tidak bisa dihapus selama berisi device). PR 4 menambah pemeriksaan di aplikasi **sebelum** menyimpan, agar pesannya jelas. Bila dua Admin menyimpan bersamaan dan keduanya lolos pemeriksaan, database tetap menolak salah satunya, dan error database itu diterjemahkan ke pesan yang sama (`server/db/errors.ts`).

### U terpakai dihitung per sisi (BR-04)

Rack punya dua sisi. Device half-depth di depan U12 tidak memakai sisi belakang U12, jadi sisi belakang masih bisa diisi device lain. Karena itu tim memutuskan **setiap U dihitung sebagai dua slot** (depan dan belakang):

> U terpakai = (slot depan terisi + slot belakang terisi) / 2

| Isi rack | U terpakai |
|---|---|
| Server 2U full-depth (mengisi depan dan belakang) | 2U |
| Switch 1U half-depth di depan | 0,5U |
| Switch 1U di depan + patch panel 1U di belakang, U yang sama | 1U |
| PDU 0U | 0U (tidak dihitung) |

Contoh ringkasan: *"42U · 8,5U terpakai · 33,5U kosong · 20%"*. Cara hitung lama (setiap device dihitung penuh) membuat rack yang sisi belakangnya kosong terlihat lebih penuh dari kenyataannya. PRD BR-04 diperbarui (v0.9).

### Memindah room atau rack

- **Room pindah site:** rack dan device menunjuk ke room, jadi cukup site milik room yang diganti. Semua isinya ikut pindah tanpa perubahan posisi.
- **Rack pindah room:** setiap device juga mencatat room-nya, jadi room semua device di rack itu ikut diperbarui dalam transaksi yang sama. Posisi U dan sisinya tetap. Audit log mencatat perubahan rack **dan setiap device** yang pindah.

Di form ubah, mengganti induk menampilkan keterangan dampaknya, misalnya *"9 device ikut pindah."*

### Hapus yang ditolak (BR-14)

Site berisi room, room berisi rack atau device, dan rack berisi device tidak bisa dihapus. Dialog menyebut jumlah isinya dengan angka nyata, misalnya *"Room ini masih berisi 4 rack dan 31 device. Hapus atau pindahkan isinya terlebih dahulu."* Jumlah device di room menghitung semua device di room itu, di dalam rack maupun tanpa rack.

---

## 4. Keputusan yang diambil dan alasannya

Setiap keputusan dibahas dengan pilihan ganda di plan mode, lalu dicatat di PRD v0.9, design.md v0.8, tech.md v0.5, dan devlog.

| Keputusan | Alasan |
|---|---|
| U terpakai dihitung per sisi | Mencerminkan ruang yang benar-benar tersisa; rack dengan sisi belakang kosong tidak tampak penuh. |
| Pindah rack ikut memperbarui room setiap device, dengan audit per device | Data device selalu konsisten dengan rack-nya, dan riwayat setiap device tetap lengkap. |
| Jumlah device di pesan room = semua device di room | Device tanpa rack (misalnya UPS lantai) juga menahan penghapusan room, jadi harus disebut. |
| US-RAK-03 AC1 dan AC3 sekarang, AC2 (peringatan saat memasang device) di PR 6 | AC2 butuh form device yang baru ada di PR 6. |
| Tautan ke halaman device (klik blok, "+ Pasang di sini") dipasang sekarang | Sementara membuka halaman "tidak ditemukan" sampai PR 6, sama dengan menu yang dipasang di PR 2. |
| Combobox memakai `cmdk` | Navigasi panah, Enter, dan Esc sudah ditangani; dipakai juga oleh shadcn/ui. |
| Elevation diuji dengan device yang disisipkan langsung ke database di tes, bukan lewat seed | Form device baru ada di PR 6; data demo device ikut di PR seed berikutnya. |

---

## 5. Masalah yang ditemukan dan cara mengatasinya

| Masalah | Cara ditemukan | Penyelesaian |
|---|---|---|
| Di HP, halaman Lokasi melebar ke samping | Tangkapan layar 375 px | Teks pembaca layar di kepala tabel memakai posisi absolut di luar kotak geser; kotaknya diberi `relative`. Nama site dan room kini boleh turun baris, dan tombol tambah di HP hanya ikon. |
| Di HP, ketukan pertama pada blok device langsung membuka halaman device | Tes E2E HP | Penanda sentuhan memakai `touchstart`, dan blok yang sudah diketuk sekali diingat; ketukan kedua baru membuka detail. Keterangan dipindah ke atas blok agar tidak menutupi blok. |
| Tes E2E desktop dan HP saling menghapus data uji | Tes gagal "Site tidak ditemukan" | Setiap worker hanya membersihkan site yang ia buat sendiri. |
| Nama device harus unik di seluruh database, sedangkan dua proyek tes membuat rack uji bersamaan | Tes gagal saat menyisipkan device | Nama device uji memuat nama proyek (`srv-e2e-desktop`, `srv-e2e-hp`). |

---

## 6. Pengujian

| Jenis | Alat | Jumlah baru di PR 4 | Yang dibuktikan |
|---|---|---|---|
| Unit | Vitest | 89 tes (total 354; total naik 123 karena pemeriksaan token PR 1 otomatis menambah satu tes per berkas sumber baru) | Rentang U dan sisi (BR-01, BR-03), U terpakai per sisi (BR-04), susunan elevation, estimasi daya dan persen kapasitas (BR-19), status Maintenance dari WO, kalimat pesan, skema form, format angka Indonesia (5.250 W; 8,5U), warna device function |
| Integrasi | Vitest + database Neon | 30 tes (total 84) | Setiap action lokasi: Admin berhasil dengan satu baris audit; Teknisi, Viewer, dan tanpa sesi ditolak; nama ganda; hapus berisi ditolak dengan jumlah; pindah room dan rack (device ikut, audit per device); tinggi rack terlalu kecil; query elevation dengan device uji di transaksi rollback |
| E2E | Playwright (desktop + HP 375 px) | 15 skenario (30 run; 2 hanya untuk salah satu layar) | Alur tambah site → room → rack, nama ganda, ubah nama, hapus ditolak dan berhasil, "Buang perubahan?", tampilan per peran, elevation dengan device uji, ketuk di HP, halaman tidak ditemukan |

Video E2E skenario baru `locations` dan `rack-detail` (desktop dan HP), ditambah rekaman ulang skenario login dan smoke: [`docs/testing/e2e/`](../testing/e2e/). Bukti lengkap: [`docs/testing/README.md`](../testing/README.md).

---

## 7. Di mana kodenya

| Bagian | Berkas |
|---|---|
| Aturan murni | `src/domain/rack-placement.ts`, `rack-elevation.ts`, `power-estimate.ts`, `device-status.ts`, `location-messages.ts` |
| Skema form | `src/domain/schemas/locations.ts` |
| Format angka | `src/lib/format.ts`, warna `src/lib/function-colors.ts` |
| Server action | `src/server/actions/locations.ts`, bentuk hasil `src/server/actions/result.ts` |
| Query halaman | `src/server/queries/locations.ts` |
| Error database | `src/server/db/errors.ts` |
| Halaman | `src/app/(app)/locations/page.tsx`, `src/app/(app)/racks/[id]/page.tsx` |
| Komponen lokasi | `src/components/sirama/location-tree.tsx`, `location-forms.tsx`, `location-manager.tsx`, `location-buttons.tsx`, `rack-elevation.tsx`, `rack-summary.tsx`, `form-dialog.tsx`, `confirm-dialog.tsx` |
| Komponen dasar | `src/components/ui/` (dialog, dropdown-menu, combobox, number-input, toast, breadcrumb, tooltip, progress, collapsible, empty-state) |
| Tes | `tests/unit/` (7 berkas baru), `tests/integration/location-actions.test.ts`, `location-queries.test.ts`, `tests/e2e/locations.spec.ts`, `rack-detail.spec.ts`, `tests/e2e/fixtures/rack-devices.ts` |

---

## 8. Kronologi pengerjaan

1. **Rencana** (plan mode): tujuh celah di dokumen diputuskan tim lewat pilihan ganda (lihat §4); rencana di `plans/04-lokasi-rack.md`.
2. **Paket**: `react-hook-form`, `@hookform/resolvers`, `cmdk`.
3. **Domain**: aturan rack, elevation, daya, status, pesan, skema; unit test.
4. **Komponen dasar** dan contohnya di `/dev/components`.
5. **Server**: query, action, pemetaan error database; tes integrasi.
6. **Halaman**: Lokasi dan Detail rack, modal, pohon lokasi, elevation; diperiksa lewat tangkapan layar desktop dan HP.
7. **E2E** dengan rack uji berisi device.
8. **Dokumen**: PRD v0.9, design.md v0.8, tech.md v0.5, CLAUDE.md, penjelasan ini, bukti testing.

---

## 9. Cara mencoba sendiri

1. Buka preview, login sebagai Andi (Admin), buka **Inventaris → Lokasi**.
2. Database preview dibuat dari produksi yang belum punya data lokasi, jadi halaman menampilkan *"Belum ada site tercatat."* Tambah site → room (tombol + di baris site) → rack (tombol + di baris room). Toast rack baru punya tautan "Buka rack".
3. Coba nama rack yang sama di room yang sama: pesan muncul di kolom nama.
4. Coba hapus room yang masih berisi rack: muncul alasan dengan jumlah isinya.
5. Buka detail rack: elevation 42 slot per sisi, ringkasan *"42U · 0U terpakai · 42U kosong · 0%"*. Isi rack baru bisa dicoba setelah PR 6 (form device); sementara itu lihat contoh elevation berisi device di `/dev/components` (hanya di `pnpm dev` lokal) atau video E2E `rack-detail`.
6. Login sebagai Sari (Viewer): halaman sama, tanpa tombol tambah dan menu titik tiga.

---

## 10. Pertanyaan yang mungkin diajukan dosen

**Kenapa U terpakai bisa pecahan (8,5U)?** Karena dihitung per sisi. Device half-depth hanya mengisi satu sisi, jadi baru setengah U yang benar-benar terpakai; sisi lainnya masih bisa diisi device lain (BR-04).

**Bagaimana Teknisi dicegah menghapus rack walaupun tombolnya bisa dimunculkan lewat DevTools?** Setiap server action memeriksa peran di server sebelum melakukan apa pun. Tes integrasi memanggil kesembilan action lokasi sebagai Teknisi dan Viewer, dan semuanya ditolak.

**Apa yang terjadi bila dua Admin menyimpan rack bernama sama bersamaan?** Keduanya bisa lolos pemeriksaan aplikasi, tetapi database hanya menerima satu karena nama rack unik per room. Error database dari permintaan kedua diterjemahkan menjadi pesan yang sama: "Nama rack sudah dipakai ...".

**Bagaimana menguji elevation kalau form device belum ada?** Tes menyisipkan device uji langsung ke database: tes integrasi di dalam transaksi yang selalu dibatalkan, tes E2E di site uji sendiri yang dihapus setelah tes selesai. Data demo tidak disentuh.

**Kenapa memindah rack ikut mengubah data device?** Setiap device menyimpan room-nya sendiri (device tanpa rack juga punya room). Bila hanya rack yang diganti, device di dalamnya akan tercatat di room lama. Semua perubahan terjadi dalam satu transaksi dan tercatat di audit log per device.
