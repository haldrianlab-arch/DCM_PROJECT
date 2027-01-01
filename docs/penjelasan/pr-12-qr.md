# Penjelasan PR 12: QR

Dokumen ini untuk tim (Haldrian, Calvin, Christian) agar bisa memahami dan menjelaskan PR 12 ke dosen. Detail teknis lengkap ada di [`plans/12-qr.md`](../../plans/12-qr.md), keputusan di [`docs/devlog.md`](../devlog.md) sesi 27, dan bukti testing di [`docs/testing/`](../testing/README.md) (baris bertanda **PR 12**).

---

## 1. Tujuan dalam satu kalimat

Setelah PR 12, **setiap device punya label QR yang bisa diunduh Admin dan ditempel di barangnya, dan teknisi yang memindai label itu dengan kamera HP langsung masuk ke halaman detail device, lewat halaman login dulu bila belum masuk**.

Posisinya di rencana kerja (tech.md §15): PR 6 membuat device dan asset tag permanen (`DCM-0001`), PR 2 membuat login dengan `?next=`, PR 12 menyambungkan keduanya menjadi alur pindai QR. Ini pembeda SIRAMA yang disebut di PRD §1 dan metrik M1 (menemukan lokasi device kurang dari 30 detik).

---

## 2. Apa yang dibangun

| Bagian | Isi | Kebutuhan |
|---|---|---|
| **Label QR** (KOM-41) | Gambar SVG 63,5 × 33,9 mm, hitam putih: QR di kiri, asset tag besar tebal, nama device, dan SIRAMA di kanan | US-QR-01 AC1, AC2 |
| **Seksi "Label QR" di detail device** (HAL-10) | Label tampil di akhir tab Ringkasan (desktop) dan blok Detail (HP), untuk semua peran | US-DEV-04 AC1 |
| **Tombol "Unduh label"** (Admin) | Mengunduh gambar yang sama sebagai berkas `label-DCM-0001.svg` | US-QR-01 |
| **Tujuan pindai `/a/DCM-0001`** | Mencari device lewat asset tag lalu membuka detailnya; asset tag tidak terdaftar menampilkan *"Asset tag DCM-9999 tidak terdaftar."* | US-QR-02 AC1, AC3; HAL-30 |
| **Kembali ke device setelah login** | Pindai tanpa login → halaman login → setelah masuk langsung ke device yang dipindai | US-QR-02 AC2 |

PR ini **tidak mengubah data demo** dan tanpa migrasi: QR dibuat saat diminta dari asset tag yang sudah ada, tidak disimpan di database.

---

## 3. Cara kerjanya

### Istilah yang dipakai

| Istilah | Arti |
|---|---|
| **QR code** | Kotak berpola hitam putih yang menyimpan teks. Di SIRAMA teksnya alamat web, sehingga kamera HP menawarkan membuka alamat itu |
| **Modul** | Satu kotak kecil di dalam QR. QR untuk alamat produksi berukuran 29 × 29 modul |
| **Pita putih (quiet zone)** | Tepi putih di sekeliling QR, minimal 4 modul menurut standar, agar kamera bisa menemukan batas QR |
| **SVG** | Format gambar berupa teks (garis dan bentuk), bukan titik-titik. Tajam di ukuran cetak berapa pun dan bisa membawa ukuran fisik dalam milimeter |
| **Open redirect** | Celah keamanan: tautan milik aplikasi kita dipakai untuk melempar user ke situs lain, misalnya `/login?next=https://situs-palsu` |

### Isi QR: asset tag, bukan nama

QR berisi `https://dcmproject.vercel.app/a/DCM-0001`. Hanya asset tag yang masuk, karena asset tag permanen (BR-07) sedangkan nama boleh diubah. Bila nama srv-web-01 diganti, label lama yang sudah tertempel tetap membuka device yang sama (US-QR-02 AC3), karena pencarian memakai asset tag.

Domain di QR diambil dari alamat aplikasi yang juga dipakai login (`resolveBaseUrl`): produksi selalu `dcmproject.vercel.app`, preview memakai alamat preview, laptop `localhost:3000`. Karena itu label untuk ditempel sungguhan diunduh dari produksi.

### Alur pindai

```
Kamera HP membaca QR → buka /a/DCM-0001
  belum login? proxy → /login?next=%2Fa%2FDCM-0001 → masuk → kembali ke /a/DCM-0001
  /a/DCM-0001: cek format asset tag → cari device → alihkan ke /devices/<id>
  tidak ditemukan → HAL-30 "Asset tag DCM-0001 tidak terdaftar." (status 404)
```

Huruf kecil (`/a/dcm-0001`) juga diterima karena sebagian aplikasi pemindai mengubah huruf.

### Kenapa `?next=` aman

`?next=` adalah alamat tujuan setelah login. Tanpa pemeriksaan, orang bisa mengirim tautan `/login?next=https://situs-palsu` yang tampak seperti tautan SIRAMA, dan setelah login user dilempar ke situs palsu. Sejak PR 2, `isSafeNextPath` hanya menerima path di dalam aplikasi: harus diawali satu `/`, tidak boleh `//` atau `/\` (browser membacanya sebagai situs lain), tanpa karakter kontrol seperti baris baru, dan bukan `/login` atau `/api`. Pemeriksaannya dilakukan dua kali, di halaman login dan di server saat form dikirim. PR 12 tidak mengubah kodenya, tetapi menambah tes khusus alur QR: unit test untuk variasi serangan, dan E2E yang membuktikan bahwa setelah login dengan `next` ke situs lain, user tetap di aplikasi (halaman awal perannya).

### Label dibuat di server, satu gambar untuk layar dan cetak

Route `/api/qr/DCM-0001` menghasilkan label KOM-41 utuh sebagai SVG. Gambar yang sama tampil di detail device dan diunduh lewat "Unduh label" (`?unduh=1` hanya menambah perintah "simpan sebagai berkas"). Jadi yang dilihat di layar sama persis dengan yang dicetak.

Pembagian kerjanya:
- Paket `qrcode` hanya menghitung **matriks modul** (kotak mana yang hitam).
- `src/domain/qr-label.ts` menyusun SVG-nya: QR dengan pita putih 4 modul, asset tag, nama (paling banyak dua baris, sisanya "…"), dan SIRAMA, semuanya dalam milimeter. Karena murni tanpa database, tata letak ini bisa dites unit.

### Keamanan gambar label

Nama device diisi user. SVG yang dibuka langsung di browser bisa menjalankan skrip, jadi nama seperti `<script>...</script>` bisa menjadi serangan (XSS) bila ditulis apa adanya. Pengamannya dua lapis: semua teks di-escape (`<` menjadi `&lt;` dan seterusnya) sehingga tidak pernah menjadi elemen, dan route mengirim header `Content-Security-Policy: default-src 'none'` yang melarang skrip apa pun di gambar itu.

Route wajib login (PRD keputusan 12). Semua peran boleh melihat label karena matriks PRD §5 mengizinkan semua peran melihat data device; tombol "Unduh label" hanya tampil untuk Admin sesuai design.md. Tanpa login route menjawab 401, asset tag salah atau tidak terdaftar 404.

---

## 4. Keputusan yang diambil dan alasannya

| No | Keputusan | Pilihan lain | Alasan |
|---|---|---|---|
| P1 | Berkas label **SVG** | PNG dibuat browser; PNG dibuat server dengan paket perender | Tanpa paket tambahan, tajam, dan ukuran fisik 63,5 mm terbawa saat disisipkan ke Word/Docs. PNG dari browser kehilangan ukuran fisik; perender server adalah paket native besar untuk satu tombol |
| P2 | **Satu route menghasilkan label utuh**, dipakai untuk pratinjau dan unduhan | Dua route (QR saja untuk layar, label untuk unduhan) | Yang dilihat sama dengan yang dicetak; satu route, satu set tes |
| P3 | `/a/[asset-tag]` sebagai **halaman** dengan `not-found.tsx` sendiri | Route handler seperti tertulis di tech.md, tidak ditemukan dialihkan ke daftar device kosong | Hanya halaman yang bisa menampilkan kalimat HAL-30 *"Asset tag ... tidak terdaftar."* dengan status 404 |
| P4 | **Tanpa seed** preview dan produksi | Seed ulang | Tidak ada data baru; asset tag sudah ada di semua database |
| — | Domain QR dari alamat aplikasi, bukan alamat yang sedang dibuka | Selalu alamat permintaan | Label yang diunduh dari produksi selalu menunjuk domain utama |
| — | Label bisa dilihat semua peran, tombol unduh hanya Admin | Route khusus Admin | Sesuai matriks PRD §5 (lihat data untuk semua) dan design.md (aksi Admin) |
| — | Semua status device (termasuk Stok dan Pensiun) tetap bisa dipindai | Hanya Aktif | Stiker tetap menempel di barang di gudang |
| — | Paket `qrcode` 1.5.4 + `@types/qrcode` 1.5.6 | `uqr` (lebih kecil) | Sudah ditetapkan tech.md §2; `qrcode` tidak membawa tipe TypeScript sendiri sehingga butuh `@types/qrcode` |

---

## 5. Masalah yang ditemukan dan cara mengatasinya

| Masalah | Cara ditemukan | Penyelesaian |
|---|---|---|
| tech.md §3 menulis `/a/[assetTag]` sebagai route handler, padahal route handler tidak bisa menampilkan halaman HAL-30 dengan kalimat asset tag | Membaca design.md HAL-30 saat menyusun rencana | Ditanyakan ke tim (P3), diganti halaman; tech.md v0.15 |
| Komponen `not-found.tsx` Next.js tidak menerima parameter URL, jadi tidak tahu asset tag mana yang dipindai | Membaca dokumentasi Next.js 16 | Kode diambil dari header path yang sudah diteruskan proxy; bila tidak ada, kalimat HAL-30 umum |
| `getCurrentUser` membaca sesi lewat `headers()` Next.js, yang tidak bisa diberi header tiruan di tes route | Menulis route label | Pemeriksaan sesi dipisah menjadi `userFromHeaders(headers)`; `getCurrentUser` memakainya juga, jadi aturan (termasuk akun nonaktif) tetap satu |
| Isi QR tersimpan dalam beberapa potongan (`https://.../a` sebagai byte, `/DCM-0001` sebagai huruf-angka) | Unit test isi QR | Tes menggabungkan semua potongan sebelum membandingkan dengan URL |
| Tes "tanpa warna di luar token" menolak kode warna hex | Aturan yang sudah ada di repo | Label memakai nama warna `black` dan `white` (KOM-41 mewajibkan hitam putih); tidak ada kode hex |

Spec E2E baru lulus pada percobaan pertama (10 dari 10 run, desktop dan HP).

**Bukti testing dijalankan dua kali.** `pnpm test:evidence` pertama gagal di satu spec lama, `locations.spec.ts` desktop (PR 4, halaman Lokasi, tidak disentuh PR 12): modal belum tertutup dalam 5 detik setelah Simpan karena server masih menunggu database Neon (sekitar 240 ms per query dari laptop ke us-east-2). Hasil itu tidak di-commit. Dijalankan ulang tanpa perubahan kode: semua lulus, empat spec lama lulus setelah diulang sekali, dan kelima skenario QR lulus pada percobaan pertama.

---

## 6. Pengujian

| Jenis | Alat | Jumlah baru di PR 12 | Yang dibuktikan |
|---|---|---|---|
| Unit | Vitest | 32 tes | Format asset tag (sah, huruf kecil, DCM-10000, format salah ditolak sebelum ke database); URL QR hanya memuat asset tag dan isi QR sama persis dengan URL (AC1); SVG 63,5 × 33,9 mm, berisi asset tag, nama, SIRAMA berurutan, asset tag paling besar, hanya hitam putih, pita putih 4 modul (AC2); nama berisi `<script>` di-escape; nama panjang dua baris dengan "…"; kalimat HAL-30 dari path; route label: tanpa sesi 401, semua peran 200, format salah dan tidak terdaftar 404, header keamanan, domain QR, `?unduh=1`; `?next=` alur QR (situs lain, `//`, `/\`, baris baru ditolak) |
| Integrasi | Vitest + database Neon | 4 tes | Cari lewat asset tag: device demo yang benar, tidak terdaftar null, **setelah nama diubah tetap device yang sama (US-QR-02 AC3)**, device Pensiun tetap ditemukan |
| E2E | Playwright (desktop + HP 375 px) | 5 skenario (10 run) | Pindai tanpa login → login → kembali ke device (AC2); sudah login → detail device, huruf kecil diterima (AC1); asset tag tidak terdaftar → HAL-30 status 404; `?next=` ke situs lain → tetap di aplikasi; Admin melihat label dan mengunduh `label-DCM-0001.svg` berisi asset tag dan nama, Viewer melihat label tanpa tombol |

Video E2E skenario baru (`us-qr-02-...`, `us-qr-01-...`, desktop dan HP) ada di [`docs/testing/e2e/`](../testing/e2e/). Bukti lengkap: [`docs/testing/README.md`](../testing/README.md).

---

## 7. Di mana kodenya

| Bagian | Berkas |
|---|---|
| Aturan murni | `src/domain/qr-label.ts` (format asset tag, URL QR, tata letak label, escape, kalimat HAL-30) |
| Pembuat QR | `src/server/qr.ts` (paket `qrcode`) |
| Route label | `src/app/api/qr/[assetTag]/route.ts` |
| Tujuan pindai | `src/app/a/[assetTag]/page.tsx`, `not-found.tsx` |
| Query | `src/server/queries/devices.ts` (`findDeviceByAssetTag`) |
| Sesi | `src/server/authz.ts` (`userFromHeaders`) |
| Tampilan | `src/components/sirama/device-label.tsx`, `device-actions.tsx` (Unduh label), `src/app/(app)/devices/[id]/page.tsx` |
| Login `?next=` (sejak PR 2) | `src/proxy.ts`, `src/domain/roles.ts` (`isSafeNextPath`), `src/server/actions/auth.ts` |
| Tes | `tests/unit/qr-label.test.ts`, `qr-route.test.ts`, `roles.test.ts`; `tests/integration/device-queries.test.ts`; `tests/e2e/qr.spec.ts` |

---

## 8. Kronologi pengerjaan

1. **Rencana** (plan mode): empat pertanyaan (P1-P4), semua diputuskan sesuai rekomendasi.
2. **Paket**: `qrcode` 1.5.4 dan `@types/qrcode` 1.5.6 (keduanya dirilis lebih dari setahun lalu).
3. **Domain**: format asset tag, URL QR, tata letak label SVG; unit test.
4. **Server**: query asset tag, route label dengan header keamanan, halaman tujuan pindai dan HAL-30.
5. **Tampilan**: seksi Label QR dan tombol Unduh label di detail device.
6. **Tes integrasi dan E2E**, termasuk `?next=` ke situs lain.
7. **Dokumen**: tech.md v0.15, design.md v0.18, environment-variable.md (domain QR), penjelasan ini.

---

## 9. Cara mencoba sendiri

1. Login sebagai Andi (Admin), buka **Device → srv-web-01**. Di akhir tab Ringkasan ada **Label QR**.
2. Tekan **Unduh label**: berkas `label-DCM-0001.svg` tersimpan. Buka di browser atau sisipkan ke Word; ukurannya 63,5 × 33,9 mm.
3. Arahkan kamera HP ke label di layar laptop. HP membuka detail srv-web-01; bila HP belum login, halaman login muncul dulu dan setelah masuk langsung ke srv-web-01. (Di preview, HP juga harus sudah masuk akun Vercel karena preview dilindungi Vercel; uji paling mudah di produksi.)
4. Ubah nama srv-web-01, lalu pindai label lama: tetap membuka device yang sama. Kembalikan namanya.
5. Buka `/a/DCM-9999`: *"Asset tag DCM-9999 tidak terdaftar."*
6. Login sebagai Sari (Viewer): label tampil, tombol Unduh label tidak ada.
7. Coba `/login?next=https://example.com`, lalu masuk: tetap di SIRAMA (halaman awal peran), bukan example.com.

---

## 10. Pertanyaan yang mungkin diajukan dosen

**Kenapa QR berisi alamat web, bukan kode asset saja?** Kamera bawaan HP langsung menawarkan membuka alamat web, jadi teknisi tidak perlu aplikasi pemindai khusus (pemindai di aplikasi = Could). Alamatnya memuat asset tag, sehingga tetap terbaca bila nama device berubah.

**Bagaimana bila nama device diubah setelah label dicetak?** Label lama tetap benar, karena QR hanya berisi asset tag yang permanen. Nama di teks label memang nama lama sampai label dicetak ulang; QR-nya tetap membuka device yang benar. Dibuktikan tes integrasi.

**Bagaimana bila orang yang tidak berhak memindai label?** Halaman device wajib login (PRD keputusan 12). Tanpa akun, pemindai hanya sampai halaman login dan tidak melihat data apa pun; gambar label pun menjawab 401.

**Apa itu open redirect dan bagaimana dicegah?** Memakai tautan login aplikasi untuk melempar user ke situs lain setelah login. SIRAMA hanya menerima tujuan berupa path di dalam aplikasi, diperiksa di halaman login dan di server. Tes unit mencoba `https://...`, `//...`, `/\...`, dan baris baru; tes E2E login sungguhan memastikan user tetap di aplikasi.

**Kenapa label SVG, bukan PNG?** SVG tajam di ukuran berapa pun dan membawa ukuran fisik 63,5 × 33,9 mm, sehingga langsung pas saat disisipkan ke dokumen cetak. PNG butuh paket tambahan atau kehilangan ukuran fisiknya.

**Apakah nama device bisa dipakai untuk menyisipkan skrip ke gambar label?** Tidak. Semua teks di-escape sebelum masuk SVG, dan gambar dikirim dengan aturan keamanan yang melarang skrip. Ada unit test dengan nama berisi `<script>`.

**Bagaimana mencetak banyak label sekaligus?** Itu US-QR-03 (Should, HAL-28), dikerjakan setelah semua Must selesai. Fungsi pembuat label dari PR ini akan dipakai ulang untuk lembar A4 isi 24 label.
