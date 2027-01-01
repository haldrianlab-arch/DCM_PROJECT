# Rencana 13b: bukti testing di GitHub Actions, dan status PR 13

Status: disetujui (1 Jan 2027). Tim menyerahkan pilihan ke rekomendasi Claude dengan syarat yang paling cepat: hasil workflow diunduh dan di-commit Claude (pertanyaan 1), dan PR ini sekaligus menjadi PR status PR 13 (pertanyaan 2).

## Tujuan

Bukti testing (`docs/testing/`: README dan video E2E) dibuat di GitHub Actions, bukan lagi di laptop, supaya tim tidak menunggu hampir 1 jam untuk hasil yang bisa gagal karena batas waktu.

Di PR 13, `pnpm test:evidence` lokal butuh sekitar 50 menit: tes integrasi 36 menit dan E2E 10 menit. Dua kali run gagal di E2E karena batas tunggu 5 detik habis. Penyebabnya jarak laptop ke Neon (us-east-2): setiap query sekitar 240 ms. E2E lokal sudah diuji ke build produksi (`CI=1` di skrip), jadi penyebabnya bukan server dev. CI di GitHub, yang dekat dengan Neon, menjalankan semua tes yang sama dalam sekitar 11 menit dan selalu hijau.

PR ini sekaligus berisi pembaruan setelah merge PR 13 (langkah 8) dan bukti testing PR 13 yang tertunda, agar tidak perlu PR dokumen terpisah.

Tidak ada user story atau AC aplikasi yang tersentuh. Tidak ada perubahan kode aplikasi, paket baru, migrasi, environment variable, maupun seed (preview atau produksi).

## Cara kerja baru

1. Setelah tim menyatakan preview oke, Claude memberi label `evidence` pada PR: `gh pr edit N --add-label evidence`.
2. Workflow baru **Bukti testing** berjalan di GitHub Actions. Ia membuat branch Neon sementara, menjalankan `pnpm test:evidence`, lalu mengunggah `docs/testing/` sebagai artefak `bukti-testing`. Branch Neon dihapus di akhir. Perkiraan waktunya 15-20 menit.
3. Claude mengunduh artefak itu (`gh run download`), mencocokkan tabel "Tes per PR", lalu commit `docs/testing/` sebagai commit terakhir dan push. CI biasa berjalan untuk commit itu (sekitar 11 menit).
4. Tim merge setelah CI hijau.

Evidence di laptop (`pnpm test:evidence`) tetap ada sebagai cadangan bila Actions bermasalah.

## Berkas

| Berkas | Perubahan |
|---|---|
| `.github/workflows/evidence.yml` (baru) | Pemicu `pull_request` dengan tipe `labeled` (hanya label `evidence`) dan `workflow_dispatch`. Langkahnya sama dengan `ci.yml`: secret acak, branch Neon sementara, migrasi, instal Chromium. Bedanya, checkout memakai branch PR dengan riwayat lengkap (`fetch-depth: 0`, untuk kolom PR), lalu menjalankan `pnpm test:evidence` dan mengunggah artefak `docs/testing/` (disimpan 14 hari). Batas waktu 45 menit. |
| `scripts/test-evidence.mjs` | Nama branch dibaca dari `GITHUB_HEAD_REF` bila ada (di Actions HEAD bisa terlepas dari branch). Baris "Database" di README mengikuti tempat run: branch `dev` di laptop, branch Neon sementara di CI. Teks "Cara membuat ulang" menyebut kedua cara. |
| `CLAUDE.md` | Langkah 7 memakai label `evidence` dan artefak; evidence lokal menjadi cadangan; waktu di bagian Perintah diperbarui. |
| `specs/tech.md` v0.17 | §13: baris workflow Bukti testing; riwayat revisi. |
| `specs/README.md`, `README.md` | Versi tech.md. README: baris Build (PR 13 selesai, R2 lengkap). |
| `docs/devlog.md` | Entri sesi 28 dilengkapi: dua run evidence PR 13 yang gagal dan alasannya, keputusan merge tanpa evidence, dan cara baru ini. "Status saat ini": PR 13 selesai, R2 lengkap, berikutnya PR 14. |
| `DOKUMEN.md` | Rencana ini dan dokumen yang berubah. |
| `docs/testing/` | Bukti testing PR 13 dan PR ini, dibuat oleh workflow baru. Ini sekaligus menjadi uji coba pertama workflow-nya. |

## Tes

Tidak ada tes baru (0 unit, 0 integrasi, 0 E2E). Workflow diuji dengan menjalankannya di PR ini sendiri: label `evidence` → artefak berisi README dan video → tabel "Tes per PR" cocok dengan PR 13 (19 unit, 10 integrasi, 4 skenario E2E).

## Risiko

- **Kuota branch Neon:** saat workflow berjalan bersamaan dengan CI biasa, ada dua branch sementara sekaligus. Bila muncul 422 di langkah "Buat branch Neon sementara", hapus dulu branch `preview/...` lama (environment-variable.md §7).
- **Ukuran artefak:** sekitar 100-200 MB video, masih di bawah batas GitHub.
- **Judul PR ini:** tidak diawali "PR N:" (bukan PR Build), jadi kolom PR di bukti testing tidak berubah. Usul judul: `chore: bukti testing di GitHub Actions dan status PR 13`.

## Pertanyaan yang sudah diputuskan

1. Setuju dengan cara baru (label `evidence` → artefak → Claude commit)? Pilihan lain: workflow langsung commit ke branch PR. Itu lebih sedikit langkah, tetapi commit dari GitHub Actions tidak memicu CI biasa, sehingga commit terakhir tidak punya centang CI hijau. Karena itu saya merekomendasikan cara artefak.
2. Setuju PR ini sekaligus menjadi PR status PR 13 (tanpa PR `docs/status-pr-13` terpisah)?
