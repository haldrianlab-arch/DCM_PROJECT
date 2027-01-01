# Penjelasan environment variable

**Environment variable** (variabel lingkungan) adalah pengaturan yang tidak ditulis di kode karena isinya rahasia (password, kunci) atau berbeda di setiap tempat aplikasi berjalan (laptop, preview, produksi). Kode cukup membaca namanya, misalnya `process.env.DATABASE_URL`; nilainya diisi di luar kode.

Aturan tim (CLAUDE.md): nilai rahasia **tidak pernah** di-commit ke Git. Contoh nama tanpa nilai ada di [`.env.example`](../../.env.example).

---

## 1. Di mana saja variabel disimpan

| Tempat | Dipakai oleh | Siapa yang mengisi |
|---|---|---|
| `.env.local` (laptop, tidak di-commit) | `pnpm dev`, tes, migrasi, seed di laptop | Setiap anggota tim, di laptop masing-masing |
| `.env.production.local` (laptop, tidak di-commit) | Hanya untuk tindakan manual ke database produksi, misalnya seed produksi | Haldrian (disimpan di laptop sejak PR 4) |
| Vercel > project `dcm_project` > Settings > Environment Variables | Aplikasi yang berjalan di preview dan produksi | Sebagian diisi tim, sebagian dibuat otomatis oleh integrasi Neon |
| GitHub > repo > Settings > Secrets and variables > Actions | Pengujian otomatis (CI) | Haldrian |
| Dibuat di dalam CI setiap job | Pengujian otomatis (CI) | Otomatis (acak, hilang setelah job selesai) |

---

## 2. Variabel di `.env.local` (laptop)

| Nama | Untuk apa | Didapat dari | Dipakai di kode |
|---|---|---|---|
| `DATABASE_URL` | Alamat dan kredensial database yang dipakai di laptop: branch Neon `dev` | Neon console > project `neon-cinnabar-globe` > Branches > `dev` > Connect > centang Connection pooling > salin | `src/server/db/client.ts` (aplikasi), `drizzle.config.ts` (migrasi), tes, seed |
| `DATABASE_URL_UNPOOLED` | Opsional. Koneksi langsung (tanpa pooler) untuk migrasi | Sama seperti di atas, tanpa centang Connection pooling. Boleh dikosongkan di laptop | `drizzle.config.ts` |
| `BETTER_AUTH_SECRET` | Kunci rahasia untuk menandatangani cookie sesi login. Siapa pun yang tahu nilainya bisa memalsukan sesi | Dibuat sendiri: `openssl rand -base64 32` di Git Bash. Nilainya harus berbeda dari Vercel | `src/server/auth.ts` (dibaca otomatis oleh Better Auth) |
| `BETTER_AUTH_URL` | Alamat aplikasi. Better Auth hanya menerima permintaan login dari alamat ini. Sejak PR 12 juga menjadi domain di dalam QR label device (`<alamat>/a/DCM-0001`) | Di laptop: `http://localhost:3000` | `src/server/auth.ts`, `src/server/base-url.ts`, `src/app/api/qr/[assetTag]/route.ts` |
| `CRON_SECRET` | Kunci yang wajib dikirim untuk menjalankan cron harian | Dibuat sendiri: `openssl rand -base64 32`. Agar bisa menguji cron yang sama dengan produksi, nilainya disamakan dengan Vercel | `src/app/api/cron/daily/route.ts`, `src/server/cron/auth.ts` |
| `SEED_PASSWORD` | Password keempat akun demo (andi, rina, joko, sari `@kampus.ac.id`). Juga dipakai tes untuk login | Ditentukan tim, minimal 8 karakter | `db/seed/index.ts`, tes integrasi dan E2E |
| `BLOB_READ_WRITE_TOKEN` | Opsional (PR 14). Biasanya **dikosongkan**: tanpa variabel ini foto bukti WO disimpan di folder `.data/photos/` (tidak di-commit), sehingga laptop, CI, dan tes tidak menyentuh store online. Isi hanya bila ingin mencoba Vercel Blob dari laptop; foto lokal lalu tercampur di store dengan awalan `local/` | Vercel > Storage > `sirama-foto` > tab `.env.local` | `src/server/photo-storage.ts` |

## 3. Variabel di `.env.production.local` (laptop Haldrian)

| Nama | Untuk apa | Didapat dari |
|---|---|---|
| `DATABASE_URL` | Alamat database **produksi** (branch Neon `main`). Dipakai untuk seed produksi dan untuk membuktikan preview tidak menyentuh produksi | Neon console > project `neon-cinnabar-globe` > branch `main` > Connect (pooled) |
| `SEED_PASSWORD` | Password akun demo di produksi, sama dengan `.env.local` | Sama dengan `.env.local` |

Berkas ini hanya dibaca bila sengaja dipanggil (misalnya `pnpm exec tsx --env-file=.env.production.local db/seed/index.ts`); `pnpm dev`, tes, dan seed biasa tidak membacanya. Git mengabaikannya, jadi tidak ikut ter-commit.

**Keputusan PR 4: berkas ini disimpan** agar tidak perlu dibuat ulang setiap kali ada tindakan ke produksi. Karena berisi akses ke data produksi, setiap pemakaiannya mengikuti dua pengaman (juga tertulis di `CLAUDE.md`):

1. Seed dan migrasi produksi hanya dijalankan bila sudah **disetujui di rencana PR** (keputusan tim 31 Des 2026: persetujuan diminta di awal PR, lalu dijalankan setelah merge tanpa bertanya lagi). Perintah lain dengan berkas ini tetap ditanyakan dulu ke tim.
2. Sebelum seed atau migrasi, host database dicocokkan (bukan host branch `dev`) dan isi database diperiksa dengan perintah baca saja (misalnya jumlah akun, site, dan rack), lalu dicocokkan dengan keadaan produksi yang tercatat di devlog.

Bila laptop dipinjamkan atau berkas ini mungkin bocor: reset password role database branch `main` di Neon console, lalu perbarui `DATABASE_URL` di Vercel dan berkas ini.

---

## 4. Variabel di Vercel

### Diisi tim

| Nama | Lingkungan | Untuk apa | Didapat dari |
|---|---|---|---|
| `BETTER_AUTH_SECRET` | Production, Preview | Sama seperti di laptop, tetapi untuk aplikasi online | `openssl rand -base64 32`, nilai baru (bukan nilai laptop) |
| `BETTER_AUTH_URL` | Production saja | Alamat produksi: `https://dcmproject.vercel.app` | Domain produksi Vercel. Preview tidak diisi karena alamatnya berganti setiap deploy; kode memakai variabel bawaan Vercel di bawah |
| `CRON_SECRET` | Production, Preview | Vercel Cron mengirim kunci ini setiap kali menjalankan cron harian | `openssl rand -base64 32` |

### Dibuat otomatis oleh store Vercel Blob `sirama-foto` (PR 14)

| Nama | Dipakai SIRAMA? | Keterangan |
|---|---|---|
| `BLOB_STORE_ID` | Ya | ID store private `sirama-foto`, terhubung ke Production dan Preview. Bila ada, foto bukti WO disimpan di Vercel Blob. Tidak ada token rahasia: paket `@vercel/blob` memakai kredensial OIDC jangka pendek dari Vercel. Letak foto diawali `production/` atau `preview/` (dari `VERCEL_ENV`) agar preview tidak menimpa produksi |

### Dibuat otomatis oleh integrasi Neon (Vercel > Storage)

| Nama | Dipakai SIRAMA? | Keterangan |
|---|---|---|
| `DATABASE_URL` | Ya | Koneksi pooled ke database. Di produksi: branch `main`. Di setiap preview: diganti otomatis ke branch `preview/<nama-branch-git>` |
| `DATABASE_URL_UNPOOLED` | Ya (migrasi saat build) | Koneksi langsung, dipakai `pnpm db:migrate` di build Vercel |
| `NEON_PROJECT_ID` | Tidak | ID project Neon; nilainya sama dengan secret GitHub di bawah |
| `POSTGRES_URL`, `POSTGRES_URL_NON_POOLING`, `POSTGRES_URL_NO_SSL`, `POSTGRES_PRISMA_URL`, `POSTGRES_HOST`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DATABASE`, `PGHOST`, `PGHOST_UNPOOLED`, `PGUSER`, `PGPASSWORD`, `PGDATABASE` | Tidak | Koneksi yang sama dalam format lain untuk pustaka lain (Prisma, `pg`). Dibiarkan; jangan dihapus karena dikelola integrasi |

### Disediakan otomatis oleh Vercel

| Nama | Untuk apa di SIRAMA |
|---|---|
| `VERCEL_URL`, `VERCEL_BRANCH_URL` | Alamat deployment preview; dipakai `src/server/auth.ts` dan domain QR label (PR 12) bila `BETTER_AUTH_URL` kosong. Akibatnya label yang diunduh dari preview menunjuk alamat preview |
| `VERCEL_ENV` | `production` atau `preview`; awalan letak foto bukti WO di Vercel Blob (PR 14). Di laptop kosong, awalannya `local` |
| `VERCEL_OIDC_TOKEN` | Kredensial jangka pendek untuk Vercel Blob (PR 14), dipakai otomatis oleh `@vercel/blob` |
| `VERCEL_PROJECT_PRODUCTION_URL` | Alamat produksi; dimasukkan ke daftar alamat yang dipercaya Better Auth, dan menjadi domain QR label di produksi bila `BETTER_AUTH_URL` kosong |

---

## 5. Variabel untuk CI (GitHub Actions)

### GitHub Secrets (diisi sekali)

| Nama | Untuk apa | Didapat dari |
|---|---|---|
| `NEON_API_KEY` | Izin bagi CI untuk membuat dan menghapus branch database sementara | Neon console > Account settings > API keys > Create new API key |
| `NEON_PROJECT_ID` | Project Neon tempat branch sementara dibuat (project produksi) | Neon console > project > Settings, atau variabel `NEON_PROJECT_ID` di Vercel |

### Dibuat di dalam setiap job CI (tidak disimpan di mana pun)

| Nama | Isi |
|---|---|
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | Koneksi ke branch Neon sementara `ci-<nomor-run>`, yang dihapus di akhir job (atau kedaluwarsa sendiri setelah 2 jam) |
| `BETTER_AUTH_SECRET`, `SEED_PASSWORD`, `CRON_SECRET` | Nilai acak baru setiap job, disamarkan (`***`) di log |
| `BETTER_AUTH_URL` | `http://localhost:3100`, alamat server tes di dalam CI |

### Diset oleh skrip tes (tidak perlu diisi)

| Nama | Isi |
|---|---|
| `E2E_JEDA` | `1` hanya saat `pnpm test:evidence` (`scripts/test-evidence.mjs`). Tes E2E lalu berhenti sekitar 1 detik di langkah penting (modal terbuka, sebelum Simpan, setelah toast) agar video bukti mudah diikuti (`tests/e2e/pace.ts`, sejak PR 5). Tidak diisi di `.env.local`, Vercel, maupun CI, sehingga `pnpm test:e2e` dan CI tetap cepat |

---

## 6. Ringkasan: nilai mana yang harus sama

| Variabel | Laptop | Vercel | Harus sama? |
|---|---|---|---|
| `BETTER_AUTH_SECRET` | Nilai A | Nilai B | **Tidak**, sengaja berbeda agar kebocoran di laptop tidak membahayakan produksi |
| `CRON_SECRET` | Nilai C | Nilai C | Disamakan agar cron bisa diuji dengan kunci yang sama |
| `SEED_PASSWORD` | Password demo | Tidak ada di Vercel | Password ini juga berlaku di produksi karena produksi di-seed dari laptop |
| `DATABASE_URL` | Branch `dev` | Branch `main` (produksi) atau `preview/...` | **Tidak**, setiap lingkungan punya database sendiri |
| `BLOB_STORE_ID` | Tidak ada (foto di `.data/photos/`) | Store `sirama-foto`, sama untuk Production dan Preview | Satu store, dipisah awalan letak `production/` dan `preview/` |

---

## 7. Bila ada yang salah

| Gejala | Kemungkinan penyebab |
|---|---|
| `DATABASE_URL belum diisi` saat `pnpm dev` atau tes | `.env.local` belum dibuat atau kosong |
| Foto bukti WO gagal terkirim atau gambarnya rusak di preview/produksi | Store `sirama-foto` belum terhubung ke lingkungan itu (Vercel > Storage > `sirama-foto` > Projects), sehingga `BLOB_STORE_ID` kosong dan aplikasi mencoba folder yang tidak dapat ditulis. Hubungkan lalu redeploy |
| Login selalu gagal di laptop | Database `dev` belum di-seed dengan `SEED_PASSWORD` yang sekarang: jalankan `pnpm db:seed` |
| Tes integrasi dan E2E auth "dilewati" | `SEED_PASSWORD` kosong di `.env.local` |
| Cron menjawab "Tidak diizinkan." | `CRON_SECRET` tidak diisi atau kunci yang dikirim berbeda |
| Cron menjawab 500 dengan `"ok": false` | Kunci benar, tetapi ada plan atau langkah notifikasi yang gagal. Pesannya ada di `summary.errors` jawaban dan di tabel `cron_runs`; HAL-13 (Admin) menampilkan "Jadwal otomatis terakhir gagal". Jalankan lagi: WO dan notifikasi tidak ganda |
| Build produksi gagal "Invalid URL" (sebelum perbaikan) | `BETTER_AUTH_URL` tidak ditulis lengkap. Isi persis `https://dcmproject.vercel.app`, tanpa spasi atau tanda kutip. Sejak perbaikan PR 2, nilai yang kurang lengkap dirapikan otomatis |
| CI gagal di langkah "Buat branch Neon sementara" | Secret `NEON_API_KEY` atau `NEON_PROJECT_ID` salah atau kedaluwarsa |
| CI gagal di langkah "Buat branch Neon sementara" dengan `Request failed with status code 422` | Kuota branch di project Neon penuh. Branch `preview/...` dari PR yang sudah di-merge tidak terhapus otomatis (kejadian PR 5). Hapus branch preview PR lama di Neon console > Branches (jangan `main`, `dev`, atau branch PR yang masih terbuka), lalu jalankan ulang job: `gh run rerun <id-run> --failed` di terminal folder repo, atau tombol "Re-run failed jobs" di halaman Actions |

---

## 8. Menjalankan cron harian sendiri (PR 11)

Sejak PR 11, route `/api/cron/daily` benar-benar bekerja: membuat WO preventif, pengingat, dan notifikasi Admin (tech.md §8). Tidak ada variabel baru; yang dipakai tetap `CRON_SECRET`.

- **Produksi:** Vercel Cron memanggilnya otomatis sekali sehari pukul 07.00-07.59 WIB dengan header `Authorization: Bearer <CRON_SECRET>`.
- **Preview:** Vercel Cron tidak berjalan. Login sebagai Admin lalu tekan **Jalankan jadwal otomatis** di halaman Work order; aturannya sama dan aman ditekan berulang.
- **Laptop:** dengan `pnpm dev` berjalan, `curl -H "Authorization: Bearer <nilai CRON_SECRET di .env.local>" http://localhost:3000/api/cron/daily`. Jawabannya JSON berisi `ok` dan ringkasan (`workOrdersCreated`, `notifications`, `errors`). Tanpa header atau dengan kunci lain: 401 "Tidak diizinkan."
