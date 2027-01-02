# Penjelasan PR 17: Mode gelap (pilihan tema)

Dokumen ini untuk tim (Haldrian, Calvin, Christian) agar bisa memahami dan menjelaskan PR 17 ke dosen. Detail teknis lengkap ada di [`plans/17-mode-gelap.md`](../../plans/17-mode-gelap.md), kebutuhan di PRD US-AUTH-05 dan keputusan 60, tampilan di design.md §4.9, dan cara kerja di tech.md T5 dan §10.

---

## 1. Tujuan dalam satu kalimat

Setiap user bisa memilih tampilan **Terang**, **Gelap**, atau **Ikuti sistem**, dan pilihannya langsung berlaku di seluruh aplikasi serta diingat browser.

Permintaan ini muncul saat tim meninjau PR 16. Mode gelap sudah tercatat sebagai Could sejak tahap Design (design.md §14 nomor 7). Tim memutuskan mengerjakannya sebagai PR sendiri agar PR 16 yang sudah disetujui bisa langsung di-merge.

---

## 2. Untuk apa? (nilai bisnis)

- **Ruang server sering redup.** Teknisi yang membuka aplikasi di HP di depan rack tidak silau.
- **Kenyamanan kerja lama.** Pengelola yang memantau dashboard berjam-jam bisa memilih tampilan gelap.
- **Mengikuti kebiasaan perangkat.** Dengan "Ikuti sistem", aplikasi ikut gelap bila laptop atau HP sudah diatur gelap.

Bawaannya tetap Terang supaya tangkapan layar laporan dan demo tidak berubah.

---

## 3. Apa yang dibangun

| Bagian | Isi | Kebutuhan |
|---|---|---|
| Menu user (desktop) | Grup "Tema": Terang, Gelap, Ikuti sistem, yang terpilih bertanda centang | AC1 |
| Menu HP | Pilihan tersegmen Terang, Gelap, Sistem di atas tombol Keluar | AC1 |
| Akun saya | Seksi "Tampilan" dengan pilihan yang sama | AC1 |
| Ikuti sistem | Tampilan mengikuti pengaturan gelap atau terang sistem operasi | AC2 |
| Bawaan | Terang bila belum pernah memilih | AC3 |
| Cetak | Lembar label dan semua hasil cetak selalu terang | AC4 |
| Palet gelap | 48 warna versi gelap di `tokens.json` dengan kontras yang diperiksa otomatis | design.md §4.9 |

---

## 4. Cara kerjanya

### Istilah

| Istilah | Arti |
|---|---|
| **Token warna** | Nama warna di design system, misalnya `surface` (latar kartu) atau `ink` (teks). Kode tidak pernah menulis kode warna langsung, selalu lewat nama token |
| **`light-dark()`** | Fungsi CSS yang berisi dua warna dan memilih salah satunya sesuai tema yang aktif |
| **`color-scheme`** | Properti CSS yang memberi tahu browser apakah halaman terang, gelap, atau mengikuti sistem |
| **Cookie** | Catatan kecil yang disimpan browser dan dikirim ke server setiap kali halaman dibuka |

### Kenapa mengganti tema cukup di satu tempat

Sejak PR 1, semua warna di aplikasi diambil dari token, dan tes `no-raw-colors` menolak kode warna langsung. Jadi tema gelap tidak perlu mengubah setiap halaman. Cukup setiap token diberi dua nilai:

```css
--color-surface: light-dark(#ffffff, #18181b);
```

Warna yang dipakai ditentukan oleh atribut di `<html>`:

| `data-theme` | `color-scheme` | Hasil |
|---|---|---|
| `light` | `light` | Terang |
| `dark` | `dark` | Gelap |
| `system` | `light dark` | Mengikuti sistem operasi |

### Alur memilih tema

1. User memilih "Gelap" di menu.
2. Browser langsung mengganti `data-theme` menjadi `dark`, sehingga seluruh halaman berubah seketika tanpa memuat ulang.
3. Browser menyimpan cookie `sirama-theme=dark` yang berlaku setahun.
4. Saat halaman dibuka lagi, server membaca cookie itu dan mengirim `<html data-theme="dark">`. Halaman langsung gelap sejak awal, tanpa kedipan putih.

Pilihan tema tidak disimpan di database dan tidak dicatat di audit log, karena ini preferensi tampilan, bukan data bisnis.

### Yang selalu terang

- **Hasil cetak:** saat mencetak, CSS memaksa `color-scheme: light`.
- **Lembar label HAL-28:** memakai token baru `paper` yang putih di kedua tema, karena mewakili kertas.
- **Warna cable:** tidak berubah, karena mewakili warna fisik kabel.

---

## 5. Keputusan yang diambil dan alasannya

| No | Pertanyaan | Pilihan | Alasan |
|---|---|---|---|
| P1 | Digabung ke PR 16? | **PR sendiri** | PR 16 sudah disetujui; warna gelap mungkin perlu beberapa kali revisi tanpa menahan PR 16 |
| P2 | Pilihan tema | **Terang, Gelap, Ikuti sistem; bawaan Terang** | Tangkapan layar laporan dan demo tetap sama |
| P3 | Letak tombol | **Menu user, menu HP, dan Akun saya** | Mudah dijangkau di desktop dan HP |
| P4 | Penyimpanan | **Cookie per browser** | Server langsung merender tema yang benar (tanpa kedipan), tanpa paket baru dan tanpa migrasi |
| P5 | Yang tetap terang | **Cetak, lembar label, QR, Excel** | Kertas selalu putih |

---

## 6. Masalah yang ditemukan dan cara mengatasinya

| Masalah | Cara ditemukan | Penyelesaian |
|---|---|---|
| Lembar label di pratinjau ikut gelap walau diberi `color-scheme: light` | Tangkapan layar dan pemeriksaan gaya di browser | Chrome menghitung `light-dark()` di variabel CSS pada elemen `<html>`, bukan di elemen yang memakainya. Tema berlaku per halaman, jadi lembar label memakai token baru `paper` yang selalu putih |
| Pilihan "Ikuti sistem" terpotong di menu HP yang hanya 240 px | Tangkapan layar HP | Menu HP memakai label pendek "Sistem" |
| Pilihan tema di Akun saya terbentang selebar halaman di desktop | Tangkapan layar | Dibuat selebar isinya |

---

## 7. Pengujian

| Jenis | Alat | Jumlah baru di PR 17 | Yang dibuktikan |
|---|---|---|---|
| Unit | Vitest | 93 tes | Tema dari cookie (bawaan Terang, nilai tak dikenal, isi cookie); kontras 44 pasangan teks dan latar di tema terang dan gelap (teks 4,5:1, ikon 3:1); tokens.json punya dua tema; cable dan kertas sama di kedua tema |
| Integrasi | - | 0 | Tidak ada query atau aksi database baru |
| E2E | Playwright (desktop + HP 375 px) | 3 skenario (6 run) | Sari memilih Gelap dari menu lalu memuat ulang; Ikuti sistem mengikuti pengaturan sistem; lembar label tetap putih dan hasil cetak terang |

`tokens.test.ts` juga ikut memeriksa bahwa setiap token di `globals.css` sama dengan `tokens.json`, termasuk nilai gelapnya. Video E2E ada di [`docs/testing/e2e/`](../testing/e2e/).

---

## 8. Di mana kodenya

| Bagian | Berkas |
|---|---|
| Nilai warna kedua tema | `specs/design-system/tokens.json` (kolom `dark`), `src/app/globals.css` |
| Aturan tema (daftar, bawaan, cookie) | `src/domain/theme.ts` |
| Membaca dan mengganti tema di browser | `src/lib/use-theme.ts` |
| Tombol pilihan tema | `src/components/sirama/theme-switcher.tsx` |
| Tema dari cookie saat halaman dibuka | `src/app/layout.tsx` |
| Tes | `tests/unit/theme.test.ts`, `theme-contrast.test.ts`, `tokens.test.ts`; `tests/e2e/theme.spec.ts` |

---

## 9. Cara mencoba sendiri

1. Login, klik nama di kanan atas, lalu pilih Tema > Gelap. Seluruh halaman langsung gelap. Muat ulang halaman, tampilan tetap gelap.
2. Buka Akun saya, pilih "Ikuti sistem", lalu ubah pengaturan gelap/terang di Windows atau HP. Aplikasi ikut berubah.
3. Sebagai Admin dengan tema Gelap, buka Device, centang beberapa device, lalu tekan "Cetak label". Lembar label tetap putih, dan hasil "Simpan sebagai PDF" juga terang.
4. Di HP, buka menu (ikon garis tiga). Pilihan tema ada di atas tombol Keluar.

---

## 10. Pertanyaan yang mungkin diajukan dosen

**Kenapa tidak disimpan di akun user?** Tema adalah kenyamanan per perangkat: orang bisa ingin gelap di HP tetapi terang di laptop kantor. Cookie juga membuat server bisa merender tema yang benar tanpa membaca database.

**Bagaimana memastikan teks tetap terbaca di tema gelap?** Tes otomatis menghitung rasio kontras WCAG untuk setiap pasangan teks dan latar di kedua tema. Bila ada yang di bawah 4,5:1, tes gagal dan CI merah.

**Kenapa hasil cetak tidak ikut gelap?** Mencetak latar gelap boros tinta, dan label QR harus hitam di atas putih agar mudah dipindai.

**Apakah perlu mengubah setiap halaman?** Tidak. Semua warna sudah lewat token sejak awal, jadi cukup nilai tokennya yang diganti. Ini buah dari aturan "tidak ada warna di luar token" yang dijaga tes sejak PR 1.
