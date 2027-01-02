# Rencana PR 17: Mode gelap (pilihan tema)

Status: disetujui (3 Jan 2027). Tim meminta tema bisa diganti setelah meninjau PR 16, dan memilih A untuk semua pertanyaan: PR sendiri, tiga pilihan tema dengan bawaan Terang, tombol di menu user dan menu HP plus seksi di Akun saya, pilihan disimpan di cookie. Tanpa seed, migrasi, paket baru, atau environment variable baru.

Branch dibuat di atas `feat/16-kalender-akun-label` karena menu user, menu HP, dan Akun saya baru dibuat di PR 16; setelah PR 16 di-merge, branch di-rebase ke `main`.

## Tujuan

User bisa memilih tampilan **Terang**, **Gelap**, atau **Ikuti sistem**. Mode gelap tercatat sebagai Could di design.md §14 (nomor 7) dan belum punya user story.

## User story dan AC (usulan, masuk PRD sebagai US-AUTH-05, Could)

**US-AUTH-05** Sebagai user, saya ingin memilih tema terang atau gelap agar nyaman dibaca, misalnya di ruang server yang redup.

- **AC1:** Given login, When memilih tema Gelap di menu user, menu HP, atau Akun saya, Then seluruh aplikasi langsung tampil gelap tanpa memuat ulang, dan tetap gelap setelah halaman dimuat ulang atau dibuka lagi di browser yang sama.
- **AC2:** Given tema Ikuti sistem, When sistem operasi memakai mode gelap, Then aplikasi tampil gelap (dan terang bila sistem terang).
- **AC3:** Given belum pernah memilih, Then tema Terang.
- **AC4:** Given tema apa pun, When mencetak label (HAL-28) atau halaman lain, Then hasil cetak tetap terang.

## Keputusan

| No | Pertanyaan | Pilihan |
|---|---|---|
| P1 | Digabung ke PR 16? | Tidak, PR 17 sendiri: PR 16 yang sudah disetujui langsung dibuat bukti testing dan di-merge |
| P2 | Pilihan tema | Terang, Gelap, Ikuti sistem; bawaan Terang (tangkapan layar laporan dan demo tetap sama) |
| P3 | Letak tombol | Menu user desktop (grup "Tema"), menu HP (MOD-10), seksi "Tampilan" di HAL-31 Akun saya |
| P4 | Penyimpanan | Cookie `sirama-theme` per browser, satu tahun; server langsung merender tema yang benar (tanpa kedipan putih) |
| P5 | Yang tetap terang | Lembar label di HAL-28, gambar QR, semua hasil cetak, berkas Excel |

## Cara kerja

- **Token:** `tokens.json` v6 mendapat tema kedua `dark` (Gelap). Setiap token warna yang berbeda di tema gelap punya kolom `dark`; `value` tetap nilai terang (dipakai Excel dan cetak). Warna cable tidak berubah karena mewakili warna fisik kabel. `shadow ring-focus` memakai `var(--color-air)` agar ikut tema.
- **CSS:** di `globals.css` setiap token warna ditulis `light-dark(terang, gelap)`. Fungsi CSS ini memilih nilai dari properti `color-scheme` elemen: `html[data-theme="light"]` = `light`, `dark` = `dark`, `system` = `light dark` (mengikuti sistem). Tidak ada daftar token kedua yang harus disamakan. Saat cetak, `color-scheme` dipaksa `light`. Lembar label memakai `scheme-light`.
- **Palet gelap:** netral zinc gelap (kanvas #101012, permukaan #18181b, teks #f4f4f5), aksen air lebih terang (#5cb9d6) dengan teks di atas isian pekat (`on-fill`) menjadi gelap, lencana status berlatar gelap dengan teks terang, warna device function berlatar gelap dengan garis terang.
- **Server:** root layout membaca cookie (`themeOf` di `domain/theme.ts`, nilai tak dikenal = Terang) dan menulis `data-theme` di `<html>`. Membaca cookie membuat semua halaman dirender per permintaan; halaman bersesi memang sudah begitu (T16).
- **Klien:** memilih tema langsung mengganti `data-theme` dan menulis cookie dari browser (tanpa server action, karena bukan data bisnis dan tidak diaudit).

## Berkas

| Berkas | Perubahan |
|---|---|
| `specs/design-system/tokens.json`, `README.md` | Tema `dark`, kolom `dark` per token, v6 |
| `src/app/globals.css` | `light-dark()`, `color-scheme` per `data-theme`, cetak terang |
| `src/domain/theme.ts` (baru) | Daftar tema, label, nama cookie, `themeOf`, `themeCookie` |
| `src/lib/theme-client.ts` (baru) | `useTheme()`: baca dan ganti tema di browser |
| `src/components/sirama/theme-switcher.tsx` (baru) | Pilihan tersegmen (menu HP, Akun saya) dan grup radio menu user |
| `src/app/layout.tsx` | `data-theme` dari cookie |
| `src/components/sirama/user-menu.tsx`, `mobile-menu.tsx`, `src/app/(app)/account/page.tsx` | Pilihan tema |
| `src/app/(app)/labels/print/page.tsx` | Lembar label tetap terang |

## Tes

- **Unit:** `theme.test.ts` (tema dari cookie, nilai tak dikenal, isi cookie); `theme-contrast.test.ts` (kontras WCAG setiap pasangan teks dan latar di kedua tema: teks 4,5:1, ikon dan garis device function 3:1); `tokens.test.ts` disesuaikan (`light-dark`).
- **E2E:** `theme.spec.ts`: Sari memilih Gelap dari menu (desktop dan HP), latar berubah tanpa memuat ulang, tetap gelap setelah dimuat ulang, Akun saya menandai Gelap; Ikuti sistem mengikuti `prefers-color-scheme`; halaman cetak label tetap putih.
- Tanpa tes integrasi (tidak ada query atau aksi database).

## Dokumen

PRD v0.21 (US-AUTH-05, keputusan 60, MoSCoW), design.md v0.23 (§4 tema gelap, §11 nomor 7, menu user, MOD-10, HAL-31), tech.md v0.21 (T5, §15 baris 17), design-system README (tema gelap belum ada di Claude Design, masuk "Perlu dicek"), `docs/penjelasan/pr-17-mode-gelap.md`, devlog, DOKUMEN.md, README.

## Pertanyaan terbuka

Tidak ada. Warna gelap akhir ditentukan saat tinjauan preview.

## Temuan saat dikerjakan

- Chrome menghitung `light-dark()` di variabel CSS pada `:root`, sehingga `scheme-light` di satu elemen tidak mengubah warnanya. Lembar label memakai token baru **`paper`** (#ffffff di kedua tema) sebagai ganti `scheme-light`; tema tetap berlaku per halaman (termasuk Ikuti sistem dan cetak).
- Menu HP (240 px) memakai label pendek "Sistem"; menu user dan Akun saya tetap "Ikuti sistem".
- Jumlah tes: 93 unit (3 `theme.test.ts`, 90 `theme-contrast.test.ts`: 44 pasangan × 2 tema + 2), 3 skenario E2E (6 run).
