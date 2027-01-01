# CLAUDE.md

Aturan kerja untuk Claude Code di repo SIRAMA. Dibaca otomatis setiap sesi. Simpan tetap ringkas; detail ada di dokumen yang dirujuk.

## Proyek

SIRAMA (Sistem Informasi Rak, Aset & Maintenance): aplikasi web DCIM untuk ruang server kampus. Proyek UTS/UAS mata kuliah Data Center Management, Universitas Buddhi Dharma. Tim: Haldrian Sunata, Calvin, Christian Leonardo. Dikembangkan dengan AI-Native SDLC: kode ditulis terutama oleh Claude, tim meninjau PR dan preview.

Target UAS: rilis R1 (inventaris) dan R2 (maintenance), yaitu semua kebutuhan Must.

## Sumber kebenaran

Baca dokumen yang relevan sebelum mengerjakan fitur. Jangan menebak perilaku yang sudah ditulis di sana.

| Dokumen | Isi | Prioritas bila bertentangan |
|---|---|---|
| `specs/PRD.md` | User story, acceptance criteria (AC), aturan bisnis BR-xx, field per entitas (Lampiran C), data demo (Lampiran A) | 1 (perilaku) |
| `specs/design.md` | Halaman HAL-xx, komponen KOM-xx, modal MOD-xx, teks UI, sitemap (§5.1) | 2 (tampilan) |
| `specs/design-system/tokens.json` | Token warna, huruf, ukuran | Mengalahkan angka di design.md §4 |
| `specs/tech.md` | Stack, struktur kode, skema database, algoritma, pola server action, urutan PR (§15) | 3 (implementasi) |
| `docs/devlog.md` | Riwayat sesi dan keputusan | Konteks |

Bila menemukan pertentangan atau celah di dokumen, berhenti dan tanyakan. Jangan memutuskan sendiri lalu diam-diam mengubah kode.

## Cara bekerja dengan tim

- Bahasa percakapan: Indonesia. Tanpa emoji di mana pun (chat, kode, commit, UI).
- Untuk setiap keputusan yang belum ada di dokumen: beri pilihan ganda, trade-off tiap pilihan, dan rekomendasi. Tunggu jawaban.
- Bila user bilang "jangan lakukan perubahan dulu", jangan mengubah file apa pun.
- Jelaskan dengan bahasa yang bisa dipakai tim saat presentasi; anggota tim harus bisa menjelaskan kodenya.

## Alur satu PR

1. Ambil PR berikutnya dari `specs/tech.md` §15.
2. **Plan mode dulu:** tulis `plans/NN-nama.md` berisi tujuan, user story dan AC yang dicakup, berkas yang dibuat/diubah, tes yang akan ditulis, dan pertanyaan terbuka. Minta persetujuan sebelum menulis kode. Bila PR mengubah data demo, rencana juga menyebut seed yang dibutuhkan (preview saat tinjauan, produksi setelah merge) agar disetujui sekaligus; seed itu lalu dijalankan tanpa bertanya lagi (keputusan tim 31 Des 2026: persetujuan diminta di awal PR, bukan di akhir). Seed preview butuh connection string branch preview di `.env.preview.local`, jadi minta di awal PR.
3. Buat branch `feat/NN-nama` dari `main`.
4. Tulis kode dan tes. Aturan BR wajib punya unit test sebelum fiturnya dianggap selesai.
5. Selama mengerjakan, jalankan `pnpm typecheck`, `pnpm lint`, dan hanya berkas tes yang terdampak (contoh di Perintah) sampai hijau. Suite penuh (`pnpm test`, `pnpm test:e2e`) tidak dijalankan di lokal setiap perubahan karena lambat; suite penuh berjalan di CI setiap push (sekitar 11 menit, tes lain yang ikut rusak ketahuan di sini) dan sekali lewat workflow Bukti testing di langkah 7.
6. Tulis `docs/penjelasan/pr-NN-nama.md` (bahasa presentasi, ikuti pola PR 1 dan PR 2) dan perbarui dokumen lain di tabel "Dokumen yang dirawat" bila terdampak. Perbarui `DOKUMEN.md`: tanggal dan keadaan dokumen yang berubah, dan daftar "Perlu dicek" (tambah temuan baru, hapus yang sudah beres).
7. Commit kecil dan bermakna, lalu push dan buka PR berjudul `PR N: ...` (judul squash merge dipakai `test:evidence` untuk menandai PR asal setiap tes) **tanpa `docs/testing/`**, berisi ringkasan, daftar AC yang dicakup, cara meninjau di preview, dan jumlah tes baru per jenis hasil hitungan dari diff branch: judul `it(`/`test(` yang ditambah atau diganti di `git diff main...HEAD -- tests/unit` (begitu pula `tests/integration` dan `tests/e2e`), dengan `it.each` dihitung per kasus (cara ini cocok dengan tabel "Tes per PR" di PR 6; `vitest list` tidak menghitung semua tes). CI berjalan dan preview ter-deploy; tim meninjau preview, dan revisi hanya memakai tes per berkas (langkah 5). **Setelah tim menyatakan preview oke**, beri label `evidence` pada PR (`gh pr edit N --add-label evidence`). Workflow **Bukti testing** (`.github/workflows/evidence.yml`, sekitar 15-20 menit) menjalankan `pnpm test:evidence` di branch Neon sementara dan mengunggah artefak `bukti-testing`; unduh dengan `rm -rf docs/testing/e2e && gh run download <id-run> -n bukti-testing -D docs/testing` (kolom PR di bukti testing dibaca dari nama branch). Cocokkan jumlah tes dengan tabel "Tes per PR" (perbaiki penjelasan dan devlog lebih dulu bila berbeda, lalu jalankan ulang workflow dengan melepas dan memasang lagi labelnya), commit `docs/testing/` sebagai commit terakhir, push, dan perbarui deskripsi PR. `pnpm test:evidence` di laptop hanya cadangan bila Actions tidak bisa dipakai (sekitar 50 menit dan sering gagal karena batas waktu). Tim merge setelah CI hijau. Di deskripsi PR dan ringkasan akhir ke tim, sebutkan jumlah tes baru per jenis (unit, integrasi, E2E) dan status video E2E: skenario baru (sebutkan namanya), atau hanya rekaman ulang skenario lama beserta alasannya (misalnya PR tanpa tampilan baru); selalu sertakan letaknya di `docs/testing/e2e/`. PR yang hanya mengubah dokumen (misalnya pembaruan setelah merge) tidak menjalankan `test:evidence`: cukup `pnpm format:check` dan `tests/unit/document-index.test.ts`, CI tetap berjalan.
8. Setelah merge: tambahkan entri sesi di `docs/devlog.md` (dikerjakan, keputusan, berikutnya), perbarui baris "Status saat ini", dan perbarui baris Build di tabel tahap `README.md`.

**Dokumen yang dirawat selama Build:**

| Dokumen | Diperbarui saat |
|---|---|
| `plans/NN-nama.md` | Awal setiap PR (plan mode) |
| `docs/devlog.md` | Setiap sesi, dan setelah merge (termasuk "Status saat ini") |
| `docs/testing/` | Setelah preview disetujui tim, sebelum merge (workflow Bukti testing, label `evidence`) |
| `docs/penjelasan/pr-NN-nama.md` | Setiap PR, sebelum dibuka |
| `docs/penjelasan/environment-variable.md` dan `.env.example` | Ada variabel env baru atau berubah |
| `specs/tech.md` (naikkan versi, isi riwayat revisi) | Keputusan teknis baru atau berubah |
| `specs/PRD.md`, `specs/design.md` | Hanya bila perilaku atau tampilan diputuskan berubah (tanya tim dulu) |
| `README.md` (tabel tahap, struktur repo) dan `specs/README.md` (versi dokumen) | Versi spec berubah, folder baru, atau setelah merge |
| `CLAUDE.md` | Ada perintah, aturan, atau pelajaran baru yang perlu diingat setiap sesi |
| `DOKUMEN.md` (indeks semua dokumen) | Ada dokumen `.md` baru, dipindah, atau dihapus (dijaga `tests/unit/document-index.test.ts`), dan saat keadaan dokumen berubah |
| `docs/laporan/`, `docs/demo-script.md` | Saat menyusun laporan dan menjelang demo (bukan setiap PR) |

**Kebiasaan sesi:**
- Satu sesi Claude Code untuk satu PR. Setelah PR selesai, tim memulai sesi baru atau `/clear`.
- Di awal sesi, baca baris "Status saat ini" dan entri terakhir `docs/devlog.md` untuk tahu posisi kerja.
- Sebelum sesi ditutup, walaupun PR belum selesai, tulis catatan singkat di devlog: apa yang sudah jadi, apa yang belum, dan langkah berikutnya, agar sesi lain (termasuk sesi diskusi di luar Claude Code) bisa melanjutkan.

**Definisi selesai:** semua AC terkait punya tes otomatis yang lulus, BR terkait punya unit test, `typecheck` dan `lint` bersih, CI hijau, dan sudah ditinjau di preview Vercel.

## Aturan kode

- Ikuti struktur di tech.md §3. `src/domain/` murni: tidak boleh mengimpor database, Next.js, atau React.
- Setiap server action: `authorize(...)`/`canWorkOn` → validasi Zod → `db.transaction` → aturan dari `domain/` → `writeAudit` dalam transaksi yang sama → `revalidatePath`. Hasil berbentuk `ActionResult` (`server/actions/result.ts`: `ok()`, `fail(code, message, fieldErrors)`), bukan throw untuk kesalahan user. Contoh lengkap: `server/actions/locations.ts`. Error constraint database (23505, 23503) dipetakan ke pesan yang sama lewat `server/db/errors.ts`.
- Skema Zod di `src/domain/schemas/` (satu skema untuk form dan server action). Form: react-hook-form + `zodResolver`, dalam `FormDialog` (modal) yang sudah menangani "Buang perubahan?".
- Query baca di `server/queries/` menerima `db` (`Db` atau `Tx`) sebagai parameter agar bisa diuji di `withRollback`.
- Hak akses selalu dicek di server. Menyembunyikan tombol hanya pelengkap.
- Tanggal bisnis (tenggat, garansi, jadwal) bertipe `date` dalam WIB; selalu lewat `domain/dates.ts` dan terima `today` sebagai parameter. Jangan memakai `new Date()` langsung di logika bisnis.
- Status Maintenance tidak disimpan; pakai `effectiveStatus` (tech.md §5.3).
- Cable daya: port A = power outlet, port B = power inlet. Arah data dari port uplink (BR-22).
- Nomor asset tag dan WO hanya lewat `server/counters.ts`.
- UI: pakai komponen di `components/ui` dan token; tidak ada warna atau ukuran di luar token. Ikon Lucide. Teks UI sesuai design.md.
- Penamaan (PRD §2.1): nama entitas bahasa Inggris (Rack, Device, Cable, Work order), selebihnya bahasa Indonesia. Kode dan nama tabel bahasa Inggris.
- Format angka dan tanggal Indonesia lewat `lib/format.ts` (5.250 W; 1,5 m; 5 Okt 2026).
- Jangan menambah dependensi baru tanpa menyebut alasannya di rencana PR.
- Sebelum menambah atau menaikkan paket, pastikan versinya dirilis lebih dari 24 jam (`minimumReleaseAge` pnpm menolak yang lebih baru dan CI gagal); bila belum, pakai versi sebelumnya.
- Jangan menulis secret ke repo. Pakai `.env.local` (tidak di-commit) dan perbarui `.env.example`.
- `.env.production.local` (akses database produksi) disimpan di laptop Haldrian. Seed dan migrasi produksi yang sudah disetujui di rencana PR dijalankan langsung setelah merge; perintah lain dengan berkas ini tetap ditanyakan dulu. Sebelum seed atau migrasi produksi (dan seed preview), pastikan host-nya bukan host branch `dev` dan cocokkan isi database (perintah baca saja) dengan keadaan produksi di devlog.

## Perintah

Node 22, pnpm. Salin `.env.example` ke `.env.local` lalu isi nilainya.

```
pnpm install
pnpm dev            # server lokal (http://localhost:3000)
pnpm typecheck      # next typegen + tsc
pnpm lint           # ESLint (termasuk aturan impor src/domain/)
pnpm format         # Prettier; CI memakai pnpm format:check
pnpm test           # Vitest unit + integrasi (integrasi dilewati bila DATABASE_URL kosong)
pnpm test:e2e       # Playwright desktop + HP 375 px; pertama kali: pnpm exec playwright install chromium
pnpm test:evidence  # semua pemeriksaan + bukti testing (README + video) ke docs/testing/; biasanya di Actions lewat label `evidence` (~15-20 menit), di laptop hanya cadangan (~50 menit)
pnpm build
pnpm db:generate    # buat migrasi dari skema
pnpm db:migrate
pnpm db:seed        # kosongkan SEMUA tabel lalu isi data demo (PRD Lampiran A); PR 3: akun demo + lokasi
```

Tes per berkas selama mengerjakan (langkah 5):

```
pnpm exec vitest run --project unit                           # semua unit, beberapa detik
pnpm exec vitest run tests/unit/device-rules.test.ts          # satu berkas unit
pnpm exec vitest run tests/integration/device-actions.test.ts # satu berkas integrasi (butuh DATABASE_URL dev)
pnpm exec playwright test tests/e2e/devices.spec.ts           # satu spec E2E, desktop + HP
pnpm exec playwright test tests/e2e/devices.spec.ts --project=desktop
```

Preview Vercel dilindungi login Vercel; uji dari terminal dengan `npx vercel curl <url-preview>/<path>`.

Akun demo setelah `pnpm db:seed`: andi (Admin), rina dan joko (Teknisi), sari (Viewer) `@kampus.ac.id`, password = `SEED_PASSWORD`. Tes integrasi dan E2E auth memakai akun ini dan mereset database lewat `resetDemoData` (`db/seed/reset.ts`). Tes constraint membuat data uji di dalam transaksi yang di-rollback (`withRollback`, `expectViolation` di `tests/integration/db-helpers.ts`). Jangan memanggil `resetDemoData` di tengah berkas tes yang memakai sesi login: sesi tes lain ikut terhapus. Seed memakai insert sekaligus (bukan per baris) agar tidak melewati batas waktu tes karena latensi Neon. Skema ada di `src/server/db/schema/` (satu berkas per kelompok); daftar nilai enum di `src/domain/enums.ts`, labelnya di `lib/labels.ts`. Tes integrasi lokal lambat karena berjalan berurutan (`fileParallelism: false`) ke Neon us-east-2: sekitar 36 menit untuk 1.415 tes (PR 13), sehingga `pnpm test:evidence` di laptop sekitar 50 menit dan E2E-nya sering melewati batas tunggu 5 detik. CI di GitHub sekitar 11 menit karena dekat dengan Neon; karena itu bukti testing dibuat di Actions (rencana 13b).

E2E berjalan paralel untuk proyek desktop dan HP terhadap database yang sama, dan satu proyek bisa memakai beberapa worker sekaligus: data uji yang dibersihkan di `afterAll` harus memuat nama proyek dan nomor worker (`info.project.name`, `info.workerIndex`; contoh `catalogPrefix` di `tests/e2e/fixtures/catalog.ts`), dan pembersihan hanya menghapus data milik worker itu sendiri. Device uji untuk elevation disisipkan langsung ke database (`tests/e2e/fixtures/rack-devices.ts`); nama device unik di seluruh database. Tes device memakai site, room, dan rack uji sendiri (`tests/e2e/fixtures/devices.ts`), bukan Gedung A, agar hitungan data demo di tes lain tidak berubah. Login E2E lewat `tests/e2e/helpers.ts` (tunggu 30 detik untuk kompilasi pertama server dev); alur panjang perlu `test.setTimeout`. Alur modal atau form memanggil `jeda(page)` (`tests/e2e/pace.ts`) setelah modal terbuka, sebelum Simpan, dan setelah toast, agar video bukti bisa diikuti; jeda hanya aktif saat `pnpm test:evidence` (`E2E_JEDA=1`).

Catatan versi: TypeScript dikunci 6.0.x dan ESLint 9.x karena `eslint-config-next` belum mendukung TypeScript 7 dan ESLint 10. Cache Components Next.js tidak dipakai (tech.md T16). Baca `node_modules/next/dist/docs/` sebelum memakai API Next.js (lihat `AGENTS.md`).

## Commit

Format: `feat: ...`, `fix: ...`, `test: ...`, `docs: ...`, `chore: ...`, ringkas dalam bahasa Indonesia. Akhiri pesan commit dengan baris atribusi Co-Authored-By sesuai model yang dipakai.

Sebelum commit pertama, pastikan tidak ada perubahan lain yang sudah masuk daftar commit (`git status`; `git mv` langsung memasukkannya). Masukkan berkas per commit dengan path folder, bukan path berkas yang sudah dipindah.

## Data demo (PRD Lampiran A)

Data demo harus masuk akal untuk ruang server sungguhan, karena tim dan dosen membaca layar dari data itu. Bila tim bingung membaca suatu layar, periksa dulu apakah datanya realistis sebelum mengubah tampilan (pelajaran tinjauan preview PR 9: panel dampak ups-01 benar hitungannya tetapi datanya mencampur jalur daya).

- Kelistrikan dua jalur (PRD keputusan 50): `ups-01` → keempat PDU-A → PSU1 setiap device, `ups-02` → keempat PDU-B → PSU2. Setiap device yang butuh listrik (server, switch, firewall, storage) dicolok ke kedua jalur. PSU2 `srv-backup-01` sengaja kosong sebagai contoh device yang ikut mati. PLN, genset, dan panel listrik gedung tidak dicatat (aplikasi mulai dari UPS). Konsepnya dijelaskan di `docs/penjelasan/pr-09-maintenance-plan.md` bagian kelistrikan.
- Device demo baru ditambahkan di akhir daftar seed agar asset tag device lain tidak bergeser. Label cable dan jumlah device dipakai tes integrasi dan E2E (seed, cable-queries, device-queries, plan-queries, cables.spec, devices.spec), jadi ubah data demo bersama tesnya, dan perbarui PRD Lampiran A (tanya tim dulu).
- Panel dampak (BR-21) hanya melihat cable, belum status device: jalur cadangan yang device-nya sedang Maintenance tetap dihitung menyala. Diputuskan di rencana PR 10.

## Area rawan (PRD §11)

Validasi posisi rack, cron (duplikasi dan zona waktu), status device dan WO, impact analysis (arah cable A/B). Tulis tes paling lengkap di sini dan sebutkan di PR bila menyentuhnya.
