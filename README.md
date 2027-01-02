# SIRAMA: Sistem Informasi Rak, Aset & Maintenance

Aplikasi web untuk mengelola aset fisik ruang server data center kampus: rak, perangkat, perkabelan, dan jadwal maintenance dalam satu sistem.

Proyek UTS/UAS mata kuliah Data Center Management.

## Masalah yang diselesaikan

Pencatatan aset di spreadsheet terpisah dari jadwal maintenance, posisi perangkat dan kabel yang tidak sesuai kondisi fisik, serta jadwal perawatan dan garansi yang terlewat karena tidak ada pengingat.

## Fitur utama

- **Lokasi dan rak:** Site → Ruangan → Rak, dengan visualisasi elevation (tampak depan rak).
- **Inventaris perangkat:** katalog manufacturer/model/role, posisi rak dan U dengan validasi tabrakan, data siklus hidup (pembelian, vendor, garansi).
- **Perkabelan:** port dan kabel dengan label, warna, jenis, dan panjang.
- **Maintenance:** jadwal berulang, work order, checklist, kalender, pengingat H-3.
- **Dashboard:** utilisasi rak, maintenance terjadwal/terlambat, garansi hampir habis.
- **QR code label aset:** pindai dari HP untuk membuka detail dan riwayat perangkat.
- **Impact analysis:** menampilkan perangkat yang terdampak sebelum maintenance dimulai.
- **Login dengan role** (Admin, Teknisi, Viewer) dan audit log.

## Tech stack

| Bagian | Teknologi |
|---|---|
| Framework | Next.js 16, TypeScript, shadcn/ui + Tailwind |
| ORM | Drizzle ORM |
| Database | Neon Postgres |
| Deploy & jadwal otomatis | Vercel (Vercel Cron Jobs untuk WO preventif dan pengingat) |
| Auth | Better Auth |
| Testing | Vitest, Playwright, Neon branch untuk tes integrasi |

## Metode pengembangan

Proyek ini dikembangkan dengan **AI-Native SDLC** (Anthropic, 2026) bersama Claude Code. Siklusnya berbentuk loop, dan setiap tahap menghasilkan dokumen yang menjadi masukan tahap berikutnya:

| Tahap | Artefak | Status |
|---|---|---|
| Plan | [`intent/asset-maintenance.md`](intent/asset-maintenance.md) | ✅ Selesai |
| Design | [`specs/PRD.md`](specs/PRD.md) v0.19, [`specs/design.md`](specs/design.md) v0.21, [design system](specs/design-system/), [`specs/tech.md`](specs/tech.md) v0.19 (lihat [indeks](specs/README.md)) | ✅ Selesai (tech.md diperbarui selama Build) |
| Build | [`CLAUDE.md`](CLAUDE.md), [`plans/`](plans/), source code, [`docs/penjelasan/`](docs/penjelasan/) | ⏳ Berjalan: PR 1, PR 2 (auth), PR 3 (skema + seed), PR 4 (lokasi dan rack), PR 5 (katalog), PR 6 (device), PR 7 (cable dan impact analysis), PR 8 (user, pencarian, audit log), PR 9 (maintenance plan), PR 10 (work order), PR 11 (cron dan notifikasi), PR 12 (QR), PR 13 (dashboard), PR 14 (foto bukti WO), PR 15 (ekspor Excel rekap WO), dan PR 16 (Kalender, Akun saya, cetak label massal) selesai: R1 dan R2 (semua Must) dan semua Should lengkap. PR 17 (mode gelap, Could) sedang ditinjau |
| Test | Test suite + [bukti testing](docs/testing/README.md) (tabel blackbox + video), berjalan di setiap PR | ⏳ Berjalan bersama Build |
| Deploy | Vercel | — |
| Maintain | Bug dan masukan → intent baru | — |

## Menjalankan lokal

Butuh Node 22 dan pnpm.

```
pnpm install
cp .env.example .env.local   # isi DATABASE_URL (Neon branch dev) dan CRON_SECRET
pnpm dev
```

Perintah lain (tes, lint, migrasi) ada di [`CLAUDE.md`](CLAUDE.md) bagian Perintah. Bukti testing terbaru (hasil semua tes dan video E2E): [`docs/testing/`](docs/testing/README.md). Penjelasan setiap PR untuk tim: [`docs/penjelasan/`](docs/penjelasan/). Daftar semua dokumen beserta isi dan keadaannya: [`DOKUMEN.md`](DOKUMEN.md).

## Struktur repo

```
.
├── README.md
├── CLAUDE.md      # Aturan kerja untuk Claude Code (dibaca otomatis setiap sesi)
├── DOKUMEN.md     # Indeks semua dokumen: isi, kapan diperbarui, keadaan
├── intent/        # Tahap Plan: masalah, tujuan, batasan
├── specs/         # Tahap Design: PRD, design spec, design system (token), technical spec
├── plans/         # Tahap Build: rencana per PR
├── src/           # Kode aplikasi (struktur: specs/tech.md §3)
├── db/            # Migrasi database dan seed data demo
├── tests/         # Tes unit, integrasi, E2E
├── scripts/       # Skrip bantu (test-evidence.mjs)
└── docs/
    ├── devlog.md                          # Jurnal proses pengembangan per sesi
    ├── penjelasan/                        # Penjelasan setiap PR dan environment variable untuk tim
    ├── testing/                           # Bukti testing: hasil semua tes + video E2E
    ├── rangkuman-diskusi-proyek-dcim.md   # Rangkuman riset dan keputusan awal
    ├── diagrams/                          # Flowchart dan use case
    ├── wireframes/                        # Wireframe ASCII semua halaman (internal tim)
    ├── laporan/                           # Laporan project (Bab I-II)
    ├── demo-script.md                     # Naskah demo
    └── claude-design-brief.md             # Prompt mockup Claude Design
```

## Untuk anggota tim

Mulai dari [`docs/rangkuman-diskusi-proyek-dcim.md`](docs/rangkuman-diskusi-proyek-dcim.md) untuk memahami latar belakang, lalu ikuti perkembangan di [`docs/devlog.md`](docs/devlog.md).

## Tim

| Nama | NIM |
|---|---|
| _isi_ | _isi_ |
| _isi_ | _isi_ |
| _isi_ | _isi_ |