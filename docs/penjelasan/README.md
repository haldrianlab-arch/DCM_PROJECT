# Penjelasan untuk tim

Penjelasan setiap PR dengan bahasa presentasi: tujuan, apa yang dibangun, keputusan dan alasannya, masalah yang ditemukan, pengujian, letak kode, dan pertanyaan yang mungkin diajukan dosen. Urutan PR mengikuti `specs/tech.md` §15.

| Dokumen | Isi |
|---|---|
| [PR 1: Fondasi](pr-01-fondasi.md) | Kerangka aplikasi, token desain, database, cron, pengujian, CI, deploy |
| [PR 2: Login dan hak akses](pr-02-auth.md) | Login, peran, menu per peran, halaman ditolak/tidak ditemukan, database per preview |
| [PR 3: Skema database dan seed lokasi](pr-03-skema-seed.md) | Semua tabel dan aturan penjaganya, nomor berurutan, audit log, seed lokasi |
| [PR 4: Lokasi dan rack](pr-04-lokasi-rack.md) | Halaman Lokasi dan Detail rack, elevation, U terpakai per sisi, estimasi daya, pola server action dan form |
| [PR 5: Katalog](pr-05-katalog.md) | Manufacturer, device function, model dan port template (pola rentang, duplikat model), kunci spesifikasi model, tabel daftar dengan cari dan filter, seed katalog |
| [PR 6: Device](pr-06-device.md) | Device dari model (port tersalin, asset tag berurutan), pratinjau posisi rack dan estimasi daya, status Stok/Aktif/Pensiun beserta dampaknya, hapus vs pensiun, detail device, seed 34 device |
| [PR 7: Cable dan impact analysis](pr-07-cable.md) | Aturan menyambung cable, arah cable daya, panel dampak berantai (daya dan data) dengan jalur cadangan, seed 46 cable |
| [PR 8: User, pencarian, dan audit log](pr-08-user-pencarian-audit.md) | Kelola user dalam satu transaksi bersama audit, nonaktifkan dan atur ulang password yang mengakhiri sesi, aturan akun sendiri, pencarian Ctrl K dan halaman Pencarian, audit log dengan rentang tanggal WIB, riwayat device |
| [PR 9: Maintenance plan](pr-09-maintenance-plan.md) | Jadwal maintenance berulang per device: teknisi bawaan sesuai keahlian, panel dampak di form, checklist, device tetap dan tenggat terkunci saat ada WO terbuka, aktifkan kembali dengan tenggat dimajukan, hapus ditolak bila punya riwayat WO, seed 19 plan |
| [PR 10: Work order](pr-10-work-order.md) | WO korektif dengan panel dampak, alur Terjadwal → Dikerjakan → Selesai dengan checklist, hak mengerjakan dicek di server, tugaskan dan batalkan, Terlambat dihitung saat ditampilkan, Tugas saya, label jalur cadangan sedang Maintenance, seed 16 WO |
| [PR 11: Cron dan notifikasi](pr-11-cron-notifikasi.md) | Satu fungsi jadwal otomatis harian untuk empat pemicu (Vercel, tombol Admin, seed, tes), WO preventif H-7, pengingat dan notifikasi Admin tanpa duplikat, tanggal WIB, kegagalan tercatat di `cron_runs`, lonceng dan halaman Notifikasi, seed 6 notifikasi |
| [PR 12: QR](pr-12-qr.md) | Label QR berisi asset tag (bukan nama), alur pindai dengan kamera HP dan kembali ke device setelah login, `?next=` aman dari open redirect, label SVG 63,5 × 33,9 mm dibuat server untuk layar dan cetak, nama device di-escape di SVG |
| [PR 13: Dashboard](pr-13-dashboard.md) | Ringkasan status, peta room satu room sekaligus (pilihan diingat di cookie), Perlu perhatian dan Garansi dengan "Lihat semua" ke filter baru, langkah awal saat database kosong, urutan HP, warna tabel zebra |
| [PR 14: Foto bukti work order](pr-14-foto-bukti-wo.md) | Teknisi menambah sampai 3 foto bukti di WO yang Dikerjakan: disimpan di Vercel Blob private, dikecilkan di browser, jenis dicek dari isi berkas, hanya dapat dibuka user yang login |
| [PR 15: Ekspor Excel rekap work order](pr-15-ekspor-excel-wo.md) | Unduh rekap WO per periode tenggat sebagai `.xlsx` (sheet Ringkasan dan Work order) dengan filter yang sama dengan daftar; nilai bisnis untuk laporan, audit, dan analisis |
| [PR 16: Kalender, Akun saya, dan cetak label massal](pr-16-kalender-akun-label.md) | Sisa Should dalam satu PR: kalender bulanan WO dan jadwal otomatis 6 bulan (agenda di HP), ganti password sendiri yang mengakhiri sesi lain, cetak label QR A4 isi 24 dari daftar device atau satu rack |
| [PR 17: Mode gelap](pr-17-mode-gelap.md) | Pilihan tema Terang, Gelap, Ikuti sistem: token warna dengan dua nilai (`light-dark()`), cookie per browser tanpa kedipan, cetak dan lembar label selalu terang, uji kontras otomatis kedua tema |
| [Environment variable](environment-variable.md) | Setiap variabel `.env`, Vercel, dan GitHub: untuk apa dan didapat dari mana |

Bukti testing (hasil setiap tes, PR asalnya, dan video E2E): [`docs/testing/`](../testing/README.md).
