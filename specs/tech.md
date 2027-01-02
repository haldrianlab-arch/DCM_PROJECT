# Technical Specification: SIRAMA

| | |
|---|---|
| Versi | 0.21 |
| Tanggal | 2 Jan 2027 |
| Tahap | Build (diperbarui dari keputusan PR 2 s.d. PR 17) |
| Acuan | [`PRD.md`](PRD.md) v0.21 (apa yang dibangun), [`design.md`](design.md) v0.23 (bagaimana user mengalaminya) |

Dokumen ini menjelaskan **bagaimana SIRAMA dibangun**: stack, struktur kode, skema database, logika inti, keamanan, pengujian, dan urutan pengerjaan. Field entitas tetap mengacu ke PRD Lampiran C; halaman dan URL mengacu ke design.md §5.1. Bila dokumen ini bertentangan dengan PRD tentang perilaku, PRD yang benar dan dokumen ini diperbaiki.

---

## 1. Keputusan teknis

Diputuskan pada sesi 12 (10 Nov 2026) dengan pilihan ganda; alasan lengkap di §14.

| No | Topik | Keputusan |
|---|---|---|
| T1 | Framework | Next.js 16 (App Router), TypeScript strict |
| T2 | Autentikasi | Better Auth (email + password, plugin admin), session di database |
| T3 | Database | PostgreSQL di Neon, diakses lewat Drizzle ORM dengan driver `neon-serverless` (WebSocket `Pool`) agar transaksi interaktif tersedia |
| T4 | Mutasi data | Server Actions (termasuk unggah foto bukti WO, PR 14); Route Handler hanya untuk cron, gambar QR, membaca foto bukti, ekspor Excel WO (PR 15), dan simulator (Could) |
| T5 | UI | shadcn/ui + Tailwind CSS v4, token SIRAMA dipetakan ke variabel CSS; tema gelap (PR 17) lewat `light-dark()` di token dan `color-scheme` dari atribut `data-theme` yang ditulis root layout dari cookie `sirama-theme` |
| T6 | Impact analysis | Daya dan data berantai dengan satu fungsi murni TypeScript (`chainImpact`); arah data dari port uplink |
| T7 | Audit log | Ditulis di kode aplikasi, dalam transaksi yang sama dengan perubahan data |
| T8 | Cable | Kolom `port_a_id` dan `port_b_id`; untuk cable daya, A selalu power outlet dan B selalu power inlet |
| T9 | Tanggal | Tenggat, jadwal, dan garansi bertipe `date` dalam WIB; waktu kejadian bertipe `timestamptz` |
| T10 | Penjadwal | Vercel Cron Jobs, satu job harian `0 0 * * *` UTC (07.00-07.59 WIB). Ditinjau ulang di PR 11 (P1): tetap Cron Jobs karena Vercel Schedules masih beta publik; migrasi ke Schedules setelah GA cukup mengubah `vercel.json` |
| T11 | Pengujian | Vitest (unit dan integrasi) + Playwright (E2E); setiap aturan BR wajib punya tes sebelum fitur dianggap selesai |
| T12 | Lingkungan | Neon: branch `main` (produksi), `dev`, dan branch sementara untuk CI dan preview |
| T13 | Git | Satu fitur satu branch dan satu PR; CI wajib hijau; preview Vercel untuk ditinjau; merge ke `main` = deploy produksi |
| T14 | Status Maintenance | Tidak disimpan; diturunkan dari WO berstatus Dikerjakan (lihat §5.3) |
| T15 | Nomor berurutan | Asset tag dan nomor WO dari tabel `counters` yang dikunci dalam transaksi, sehingga tidak ada nomor yang terlewat |
| T16 | Rendering | Cache Components Next.js tidak dipakai: halaman bersesi dirender per permintaan tanpa `<Suspense>` wajib (PR 2) |
| T17 | Migrasi dan database preview | Setiap preview Vercel punya branch Neon sendiri; build Vercel menjalankan `pnpm db:migrate` sebelum `next build`, untuk preview dan produksi (PR 2) |
| T18 | Penyimpanan foto | Vercel Blob store private `sirama-foto` (PR 14, P1 = A): foto tanpa URL publik, dibaca lewat route yang mengecek login; tanpa store (lokal, CI) foto disimpan di folder `.data/photos/` |

---

## 2. Stack dan versi

Versi dikunci di `package.json` saat inisialisasi (versi stabil terbaru pada hari itu) dan dicatat di devlog. Paket beta tidak dipakai.

| Lapisan | Paket |
|---|---|
| Framework | `next` 16, `react` 19, `typescript` |
| Database | `drizzle-orm`, `drizzle-kit`, `@neondatabase/serverless` |
| Auth | `better-auth` (plugin `admin`) |
| Validasi | `zod` (skema dipakai bersama oleh form dan server action) |
| Form | `react-hook-form` + `@hookform/resolvers` |
| UI | `tailwindcss` v4, komponen shadcn/ui (Radix, paket tunggal `radix-ui`), `cmdk` (pilihan dengan pencarian, KOM-06), `lucide-react`, font Geist dan Geist Mono |
| Tanggal | `date-fns` + `@date-fns/tz` (dipasang PR 6: `todayWIB`, `addInterval`, garansi) |
| QR | `qrcode` 1.5.4 (matriks QR di server; SVG label dibuat sendiri) + `@types/qrcode` |
| Penyimpanan berkas | `@vercel/blob` 3.0.1 (PR 14: foto bukti WO, store private, kredensial OIDC otomatis di Vercel) |
| Ekspor Excel | `write-excel-file` 4.1.24 (PR 15: berkas `.xlsx` rekap WO di server); dev: `read-excel-file` 9.3.35 (tes membaca ulang berkas) |
| Tes | `vitest`, `@playwright/test` |
| Mutu kode | ESLint, Prettier, `tsc --noEmit` di CI |
| Package manager | pnpm |

---

## 3. Struktur proyek

Satu aplikasi Next.js di root repo. Dokumen yang sudah ada (`intent/`, `specs/`, `docs/`) tetap di tempatnya.

```
src/
  app/
    (auth)/login/               HAL-01
    (app)/                      layout dengan sidebar dan header; wajib login
      dashboard/ my-tasks/ search/ notifications/ locations/
      racks/[id]/ devices/ cables/ work-orders/ maintenance-plans/
      manufacturers/ device-functions/ models/ users/ audit-log/ account/
    a/[assetTag]/page.tsx       tujuan QR, dialihkan ke /devices/[id]; not-found.tsx = HAL-30 asset tag
    api/
      auth/[...all]/route.ts    handler Better Auth
      cron/daily/route.ts       cron harian
      qr/[assetTag]/route.ts    gambar label QR KOM-41 (SVG; ?unduh=1 sebagai berkas)
  proxy.ts                      cek cookie session; belum login → /login?next=...
  components/
    ui/                         komponen shadcn yang disalin (KOM-01 s.d. KOM-31)
    sirama/                     komponen khusus (KOM-32 s.d. KOM-46)
  domain/                       logika murni tanpa database, diuji unit
    rack-placement.ts           BR-01 s.d. BR-04
    rack-elevation.ts           susunan blok elevation per sisi (KOM-32)
    device-status.ts            effectiveStatus (T14)
    chain-impact.ts             BR-21, BR-22, US-IMP
    work-order-rules.ts         transisi WO, canWorkOn, Mulai/Selesai (BR-12, BR-16), BR-09, BR-10, kelompok Tugas saya
    work-order-messages.ts      kalimat pesan WO (Mulai ditolak, kekurangan, MOD-07, MOD-08, toast, teks kosong)
    cron-rules.ts               batas jadwal otomatis BR-18 (7 dan 3 hari), siapa diberi notifikasi, ringkasan cron_runs
    notification-messages.ts    kalimat notifikasi HAL-05/KOM-30, tujuan klik, kalimat jadwal otomatis HAL-13
    dates.ts                    hari ini WIB, tambah interval, garansi, terlambat
    power-estimate.ts           BR-19
    location-messages.ts        kalimat pesan lokasi (hapus ditolak, ikut pindah, nama ganda)
    port-pattern.ts             pola rentang port template `port[1-48]` (US-CAT-03)
    catalog-rules.ts            kunci spesifikasi model, nama port ganda, duplikat model
    catalog-messages.ts         kalimat pesan katalog
    device-rules.ts             penempatan per status (BR-05), dampak pindah status, hapus, daya setelah dipasang
    device-messages.ts          kalimat pesan device (posisi, status, MOD-06 dampak)
    cable-rules.ts              aturan sambung cable (US-CAB-01 AC2-AC8), arah simpan (T8), saran label
    cable-messages.ts           kalimat pesan cable, KOM-40, MOD-06 lepas cable, dan KOM-36
    user-rules.ts               aksi terlarang pada akun sendiri (US-AUTH-02 AC6)
    user-messages.ts            kalimat pesan user (MOD-06 nonaktifkan/aktifkan, MOD-12)
    qr-label.ts                 format asset tag, URL QR, tata letak label KOM-41 dalam mm (SVG), escape XML
    search.ts                   normalisasi kata kunci pencarian, batas hasil, kalimat ringkasan
    audit-diff.ts               terjemahan snapshot audit untuk KOM-45 (label, format, nama objek)
    plan-rules.ts               teknisi bawaan (BR-12), plan per status device (BR-16), tenggat (P2, P3), hapus (BR-14), aktivasi (P4)
    plan-messages.ts            kalimat pesan maintenance plan (keterangan pilihan, MOD-06, toast)
    dashboard.ts                HAL-02: Perlu perhatian, urutan Garansi, room bawaan KOM-34, blok elevation mini, langkah awal
    schemas/                    skema Zod per entitas, dipakai form dan server action
  server/
    db/schema/                  skema Drizzle per kelompok: enums, auth, locations, catalog, inventory, maintenance, system
    db/client.ts                koneksi Pool
    db/errors.ts                baca kode dan nama constraint PostgreSQL dari error Drizzle
    auth.ts                     konfigurasi Better Auth
    authz.ts                    requireUser, requireRole, canWorkOn
    audit.ts                    writeAudit(tx, ...)
    counters.ts                 nextAssetTag, nextAssetTags (seed), nextWoNumber, nextWoNumbers (seed)
    notifications.ts            notifyAssigned(tx, ...) (PR 10); notifyUnassigned, notifyDueReminders,
                                notifyOverdue: INSERT ... SELECT ... ON CONFLICT DO NOTHING (PR 11)
    work-orders.ts              woSnapshot: snapshot audit WO bersama action dan cron
    devices.ts                  penulisan device bersama action dan seed: buat device + port, kunci rack,
                                periksa posisi, dampak keluar layanan (bukan "use server")
    actions/                    server action per entitas; result.ts = tipe ActionResult dan helper;
                                mutation.ts = adminMutation (pola §7 untuk action khusus Admin)
    queries/                    query baca per halaman; menerima `db` (Db atau Tx) sebagai parameter;
                                dashboard.ts = getDashboard(db, today), semua bagian HAL-02 dalam satu panggilan
    cron/auth.ts                cek header CRON_SECRET
    cron/daily.ts               runDailyCron(db, { today, trigger }): dipanggil route, tombol Admin, seed, dan tes
  lib/                          util kecil (format angka Indonesia, parameter halaman daftar, dsb.)
db/
  migrations/                   hasil drizzle-kit generate
  seed/                         data demo PRD Lampiran A
tests/
  unit/  integration/  e2e/
scripts/
  test-evidence.mjs             `pnpm test:evidence`: semua pemeriksaan + bukti ke docs/testing/
```

Aturan lapisan: `domain/` tidak boleh mengimpor database atau Next.js. `server/actions` boleh memakai `domain/` dan `server/db`. Komponen tidak mengakses database langsung, kecuali Server Component yang memanggil fungsi di `server/queries`.

---

## 4. Skema database

Nama tabel dan kolom bahasa Inggris, `snake_case`. Semua tabel punya `id` (`uuid`, default `gen_random_uuid()`), `created_at`, dan `updated_at` (`timestamptz`), kecuali disebut lain. Enum PostgreSQL dipakai untuk nilai tetap.

### 4.1 Enum

| Enum | Nilai |
|---|---|
| `role` | `admin`, `technician`, `viewer` |
| `skill` | `it`, `facility`, `both` |
| `function_category` | `it`, `facility` |
| `device_status` | `stock`, `active`, `retired` (Maintenance diturunkan, T14) |
| `rack_face` | `front`, `rear` |
| `port_kind` | `data`, `power_inlet`, `power_outlet` |
| `cable_type` | `cat6`, `fiber`, `dac`, `power` |
| `interval_unit` | `day`, `week`, `month` |
| `wo_type` | `preventive`, `corrective` |
| `wo_status` | `scheduled`, `in_progress`, `done`, `cancelled` |
| `notification_type` | `assigned`, `due_reminder`, `unassigned`, `overdue` |
| `audit_action` | `create`, `update`, `delete`, `wo_start`, `wo_complete`, `wo_cancel`, `user_deactivate`, `user_activate`, `password_reset`, `password_change` (PR 16, migrasi `0003_password_change_audit`; aksi baru ditambah lewat migrasi) |
| `audit_entity` | `site`, `room`, `rack`, `manufacturer`, `device_function`, `model`, `device`, `cable`, `maintenance_plan`, `work_order`, `user` (US-AUD-01 AC1) |

Daftar nilai enum ditulis sekali di `src/domain/enums.ts` (peran dan keahlian di `domain/roles.ts`) dan dipakai skema, validasi, dan label. Label tampilan bahasa Indonesia (Stok, Aktif, Terjadwal, ...) ada di satu berkas pemetaan di `lib/labels.ts`, bukan di database.

### 4.2 Tabel

**Auth (dikelola Better Auth):** `user`, `session`, `account`, `verification`. Tabel `user` ditambah kolom:

| Kolom | Tipe | Catatan |
|---|---|---|
| `role` | `role` | Wajib |
| `skill` | `skill` null | Wajib bila `role = technician` (CHECK) |
| `banned` | boolean | Dari plugin admin; dipakai sebagai "nonaktif" |

**Lokasi**

| Tabel | Kolom penting | Constraint |
|---|---|---|
| `sites` | `name` | `name` unik |
| `rooms` | `site_id`, `name` | unik (`site_id`, `name`) |
| `racks` | `room_id`, `name`, `height_u` (int, default 42), `power_capacity_w` (int null) | unik (`room_id`, `name`); CHECK `height_u` 1-60 |

**Katalog**

| Tabel | Kolom penting | Constraint |
|---|---|---|
| `manufacturers` | `name` | unik |
| `device_functions` | `name`, `category` | `name` unik |
| `models` | `manufacturer_id`, `name`, `height_u` (0 = 0U), `full_depth` (bool), `max_power_w` (int null) | unik (`manufacturer_id`, `name`) |
| `port_templates` | `model_id`, `name`, `kind`, `connector` (text null), `is_uplink` (bool), `position` | unik (`model_id`, `name`); CHECK `is_uplink` hanya bila `kind = data` |

**Device, port, cable**

| Tabel | Kolom penting | Constraint |
|---|---|---|
| `devices` | `asset_tag`, `name`, `model_id`, `function_id`, `serial` (null), `status`, `room_id` (null), `rack_id` (null), `face` (null), `position_u` (null), `purchase_date` (date null), `vendor` (text null), `warranty_end` (date null) | `asset_tag` unik; `name` unik; `serial` unik bila tidak null; CHECK BR-05: status `stock`/`retired` ⇒ `room_id`, `rack_id`, `face`, `position_u` null; status `active` ⇒ `room_id` tidak null; `rack_id` ada ⇒ `room_id` sama dengan room rack (dicek di aplikasi) |
| `ports` | `device_id`, `name`, `kind`, `connector`, `is_uplink` (bool), `is_manual` (bool), `position` | unik (`device_id`, `name`); CHECK `is_uplink` hanya bila `kind = data` |
| `cables` | `label`, `type`, `color` (null), `length_m` (numeric null), `port_a_id`, `port_b_id` | `label` unik; `port_a_id` unik; `port_b_id` unik; CHECK `port_a_id <> port_b_id` |

Aturan yang tidak bisa dinyatakan dengan constraint sederhana dijaga di server action dan diuji: satu port tidak boleh muncul di `port_a_id` satu cable dan `port_b_id` cable lain; jenis port cocok (BR-06); arah daya (T8); kedua ujung bukan device yang sama.

**CHECK tambahan (PR 3)**, pengaman data yang masuk lewat seed atau SQL: `racks.power_capacity_w > 0`; `models.height_u` 0-60 dan `max_power_w >= 0`; `devices.position_u >= 1`, `face` dan `position_u` terisi berpasangan, `position_u` hanya bila ada `rack_id`, `rack_id` hanya bila ada `room_id`; `cables.length_m > 0`.

Tabrakan posisi rack (BR-03) dicek di aplikasi. Agar dua Admin yang menyimpan bersamaan tidak lolos berdua, transaksi penempatan mengunci baris rack terlebih dahulu (`SELECT ... FOR UPDATE`).

**Maintenance**

| Tabel | Kolom penting | Constraint |
|---|---|---|
| `maintenance_plans` | `title`, `device_id`, `interval_value` (int > 0), `interval_unit`, `next_due` (date), `default_technician_id` (null), `active` (bool) | |
| `maintenance_plan_items` | `plan_id`, `position`, `text` | minimal satu per plan (dicek di aplikasi) |
| `work_orders` | `number`, `type`, `title`, `device_id`, `plan_id` (null), `problem` (text null), `due` (date), `technician_id` (null), `status`, `result_note` (null), `cancel_reason` (null), `started_at`, `completed_at`, `cancelled_at` (timestamptz null), `created_by` (user id null = Sistem) | `number` unik; CHECK `type = preventive` ⇔ `plan_id` tidak null; **indeks unik parsial** (`plan_id`) WHERE `status IN ('scheduled','in_progress')` (BR-08 dijaga database) |
| `work_order_items` | `work_order_id`, `position`, `text`, `done` (bool), `done_at`, `done_by` | |
| `work_order_photos` | `work_order_id` (cascade), `pathname` (unik, letak di penyimpanan), `file_name`, `content_type`, `size_bytes` (> 0), `uploaded_by` (restrict) | PR 14, US-PHOTO-01. Berkasnya di Vercel Blob atau `.data/photos/`, bukan di database |

**Sistem**

| Tabel | Kolom penting | Constraint |
|---|---|---|
| `notifications` | `user_id`, `type`, `work_order_id`, `read_at` (null) | indeks unik parsial (`user_id`, `work_order_id`, `type`) WHERE `type <> 'assigned'`, agar cron tidak membuat pengingat ganda (NFR-06) |
| `audit_logs` | `at`, `actor_id` (null = Sistem), `action`, `entity_type`, `entity_id`, `entity_label`, `before` (jsonb), `after` (jsonb) | tanpa `updated_at`; aplikasi tidak punya fungsi ubah atau hapus |
| `counters` | `name` (pk: `asset_tag`, `wo_number`), `value` (int) | Dinaikkan dengan satu upsert `INSERT ... ON CONFLICT DO UPDATE ... RETURNING` di transaksi pemanggil: baris terkunci sampai commit, rollback mengembalikan nomor, tidak perlu baris awal |
| `cron_runs` | `run_date` (date WIB), `started_at`, `finished_at`, `ok`, `summary` (jsonb) | riwayat eksekusi untuk menelusuri kegagalan (risiko R2) |

### 4.3 Kebijakan hapus

Foreign key memakai `ON DELETE RESTRICT`, kecuali port milik device, port template milik model, dan item checklist milik plan/WO yang ikut terhapus (`CASCADE`). FK ke `user` selalu RESTRICT karena user tidak dihapus, hanya dinonaktifkan. Penolakan hapus (BR-14) dicek di aplikasi lebih dulu agar pesannya bisa menyebut jumlah yang masih memakai; `RESTRICT` adalah pengaman terakhir.

### 4.4 Migrasi

`drizzle-kit generate` menghasilkan berkas SQL di `db/migrations/` yang ikut di-commit dan ditinjau di PR. Migrasi dijalankan oleh build Vercel (`vercel.json` `buildCommand`: `pnpm db:migrate && pnpm build`) ke branch Neon milik deployment itu, dan oleh CI ke branch sementaranya. Migrasi memakai `DATABASE_URL_UNPOOLED` (tanpa pooler) bila tersedia. `drizzle-kit push` tidak dipakai.

---

## 5. Logika inti

Semua fungsi di bagian ini berada di `src/domain/`, murni (tanpa database), dan wajib punya unit test (NFR-07).

### 5.1 Penempatan di rack (BR-01 s.d. BR-04)

```ts
type Occupant = { deviceId: string; positionU: number; heightU: number; fullDepth: boolean; face: 'front' | 'rear' }
checkPlacement(rackHeight, candidate: Occupant, others: Occupant[]): { ok: true } | { ok: false; reason: 'below_1' | 'over_height' | 'collision'; withDeviceIds: string[] }
```

- Rentang U kandidat: `[P, P + H - 1]`; tolak bila `P < 1` atau `P + H - 1 > tinggi rack`.
- Sisi yang ditempati: full-depth = {depan, belakang}, half-depth = {sisi terpilih}.
- Bertabrakan bila rentang beririsan dan himpunan sisi beririsan.
- `others` tidak memuat device yang sedang dipindah (US-DEV-02 AC9).
- Device 0U dan tanpa rack tidak pernah masuk fungsi ini.

Kasus uji minimal: semua AC US-DEV-02, ditambah U1, U tertinggi, irisan sebagian, dan device 4U yang menutupi dua device 1U.

**U terpakai per sisi (BR-04, PR 4):** `rackUsage(heightU, occupants)` → `{ usedU, freeU, percent }`. Setiap U punya slot depan dan belakang; `usedU` = (jumlah slot depan terisi + jumlah slot belakang terisi) / 2, sehingga half-depth 1U = 0,5U. `percent` dibulatkan ke bilangan bulat. Fungsi yang sama dipakai HAL-06, HAL-07, dan peta room (PR 13).

**Tinggi rack minimal (US-RAK-01 AC4):** `highestOccupiedU(occupants)` = U tertinggi yang ditempati (atau `null` bila kosong). `updateRack` mengunci baris rack (`SELECT ... FOR UPDATE`) sebelum memeriksanya, sehingga pemasangan device ke rack yang sama (PR 6, juga mengunci rack) menunggu.

**Pemeriksaan posisi di form dan server (PR 6):** halaman form device memuat semua rack beserta device penghuninya (data kecil, Asumsi 2), lalu pratinjau KOM-33 memanggil `checkPlacement` yang sama setiap kali model, rack, sisi, atau posisi berubah. Server tetap memeriksa ulang di dalam transaksi: rack tujuan dikunci `FOR UPDATE` (pindah rack mengunci rack lama dan baru berurutan id agar tidak deadlock), model dibaca `FOR SHARE`, lalu `checkPlacement` dengan device lain di rack itu. Room rack harus sama dengan room device. Model 0U di rack disimpan tanpa sisi dan posisi; device tanpa rack (termasuk model setinggi rack seperti CRAC) tidak masuk perhitungan U (`normalizePlacement`).

**Pindah induk (US-LOC-01 AC6, US-RAK-01 AC5):** room pindah site cukup mengubah `rooms.site_id` (rack dan device menunjuk ke room). Rack pindah room mengubah `racks.room_id` sekaligus `devices.room_id` semua device di rack itu dalam transaksi yang sama, posisi U dan sisi tetap; audit ditulis untuk rack dan setiap device.

### 5.2 Impact analysis

Daya dan data memakai **satu algoritma yang sama** (BR-21). Yang berbeda hanya cara membentuk sisi hulu → hilir dari data cable.

**Membentuk sisi berarah** (satu query mengambil semua cable sekaligus beserta jenis port dan penanda uplink kedua ujungnya, `getImpactPanel`; sisi dibentuk di `domain/chain-impact.ts`). Sisi ditentukan dari **jenis port**, bukan dari kolom A/B, sehingga hasilnya sama walau ujung cable tercatat terbalik (risiko R4):

- **Daya:** setiap cable daya menjadi sisi `device pemilik power outlet → device pemilik power inlet`, dengan `inletPortId` = port inlet. Action cable tetap menyimpan outlet di port A (T8), tetapi penelusuran tidak bergantung pada itu.
- **Data (BR-22):** bila tepat satu ujung cable adalah port uplink, sisi berjalan dari device di ujung bukan uplink ke device pemilik uplink, dengan `inletPortId` = port uplink. Cable tanpa arah (kedua ujung uplink atau keduanya bukan) tidak menjadi sisi; device di ujungnya ditambahkan ke hasil sebagai "terhubung langsung, tanpa arah" bila salah satu ujungnya root.

```ts
type Edge = { from: string; to: string; inletPortId: string }
type Impact = { deviceId: string; via: string | null; depth: number;
                outcome: 'down' | 'backup' | 'backup_maintenance'; causes?: string[] }
chainImpact(root: string, edges: Edge[], maintenance?: Set<string>): Impact[]
```

1. `dead = {root}`, antrean berisi device hilir root.
2. Untuk setiap device D di antrean: kumpulkan inlet D (power inlet atau port uplink) yang punya sisi. Bila semua sumbernya ada di `dead`, D masuk `dead` dengan `outcome = 'down'`, dan device hilir D masuk antrean. Bila ada sumber yang tidak mati, D dicatat `outcome = 'backup'` dan tidak diteruskan.
3. Ulangi sampai antrean habis. Device `backup` dicek ulang bila sumber lainnya kemudian ikut mati, sehingga dapat berubah menjadi `down`; hasil akhir diambil setelah tidak ada perubahan.
4. `via` = device mati pertama yang menjadi sumbernya (untuk keterangan "lewat [device]"); `depth` 1 = langsung.
5. Hasil unik per device (US-IMP-04 AC3). Siklus pada data (misalnya kabel salah catat) tidak membuat loop karena device yang sudah `down` tidak diproses ulang.

Label di UI: daya → "Ikut mati" / "Tetap menyala lewat jalur cadangan"; data → "Ikut terputus" / "Tetap terhubung lewat jalur cadangan".

**Jalur cadangan yang sedang Maintenance (PR 10, P1; PRD keputusan 51):** `maintenance` = device lain yang punya WO Dikerjakan (root tidak termasuk). Penelusuran dijalankan dua kali: sekali seperti di atas, sekali dengan device Maintenance ikut dimasukkan ke `dead` sejak awal. Device yang `backup` pada penelusuran pertama tetapi mati pada penelusuran kedua mendapat `outcome = 'backup_maintenance'` (label "Jalur cadangan sedang Maintenance"), dengan `causes` = device Maintenance yang sendirian (bersama root) sudah mematikan device itu; bila hanya gabungan beberapa device Maintenance yang memutusnya, semuanya disebut. Device yang dirinya sedang Maintenance tidak dihitung sebagai penyebabnya sendiri. Penelusuran pertama tidak berubah, jadi device `down` dan `via`-nya sama dengan sebelumnya. `getImpactPanel` membaca device Maintenance beserta nomor WO Dikerjakan-nya (`maintenanceDevices`), dan `impactPanel` menambahkan `maintenanceCauses` per kelompok untuk keterangan kelompok.

**Isi panel (KOM-36)** dibentuk `impactPanel(root, cables, deviceNames)` dari data yang sama: baris langsung (satu baris per device, semua pasangan port-nya, arah hilir/hulu/tanpa arah; label hasil hanya untuk hilir), lalu device tidak langsung di bawah `via`-nya. Hasilnya juga memuat `direct` (jumlah device unik yang tersambung langsung, untuk judul) dan `outcomes` per kelompok (jumlah device per label, untuk keterangan kelompok; tinjauan preview PR 9). Cable diurutkan menurut label lebih dulu, agar `via` device yang punya dua penyuplai mati selalu sama. Kolom "Tersambung ke" di tabel port memakai `getPortConnections` (satu lompatan, dari kolom A maupun B).

Kasus uji minimal:
- Daya: PDU tunggal; server dua PSU ke PDU-A dan PDU-B (backup); UPS → dua PDU → server dua PSU (keduanya mati, jadi server `down`); rantai tiga tingkat.
- Data: core → 4 ToR → 12 server (data demo); server dengan dua uplink ke dua ToR berbeda (backup); cable tanpa arah tidak diteruskan; arah benar dari ujung A maupun B.
- Umum: data berisi siklus; device tanpa cable.

### 5.3 Status device dan WO

- **Status Maintenance diturunkan (T14).** Kolom `status` hanya `stock`, `active`, `retired`. Device ditampilkan "Maintenance" bila `status = active` dan ada WO `in_progress` untuknya. Dengan begitu BR-11 dan US-WO-04 AC5/AC8 selalu benar tanpa kode sinkronisasi, dan risiko R3 berkurang. Satu fungsi `effectiveStatus(device, hasInProgressWo)` dipakai di seluruh aplikasi, dan query daftar/dashboard memakai subquery `EXISTS` yang sama.
- **Transisi WO** di `work-order-rules.ts` sebagai tabel transisi: `scheduled → in_progress` (wajib punya teknisi), `in_progress → done` (semua item dicentang dan catatan hasil terisi), `scheduled|in_progress → cancelled` (Admin, alasan wajib). Selain itu ditolak.
- **Hak mengerjakan:** `canWorkOn(user, wo)` = Admin, atau Teknisi yang `technician_id`-nya sama.
- **Mulai dan Selesai (PR 10, P5):** `startProblem` menolak WO tanpa teknisi, teknisi yang sudah nonaktif atau keahliannya tidak cocok lagi (`canAssignTechnician`, BR-12), dan device yang bukan `active` (BR-16), masing-masing dengan pesannya. `completeShortfall` mengembalikan jumlah item belum dicentang dan apakah catatan hasil kosong; dipakai tombol KOM-37 dan server. `canToggleItem` = WO `in_progress` dan `canWorkOn`; centang boleh dilepas lagi sebelum Selesai. `taskGroup(due, today)` membagi HAL-03 menjadi `overdue`, `today`, `week` (besok s.d. 7 hari), `later`. `isWoDueAllowed` menolak tenggat korektif sebelum hari ini.
- **Penutupan WO preventif (BR-09):** dalam transaksi yang sama, `plan.next_due = nextDueAfterClose(wo.due, interval)`, baik Selesai maupun Dibatalkan, juga bila plan sudah nonaktif; perubahan plan dicatat sebagai audit `update` plan dengan pelaku yang menutup WO.
- **Terlambat (BR-10):** `isOverdue(wo, today)` = `due < today` dan status terbuka; tidak disimpan.
- **Perubahan status device ke Stok/Pensiun (US-DEV-03 AC3):** satu transaksi yang mengosongkan penempatan, menghapus cable, menonaktifkan plan, membatalkan WO `scheduled` dengan alasan *"Device dipindah ke status Stok/Pensiun"*, dan menulis audit untuk setiap perubahan (`leaveService` di `server/devices.ts`, dipakai form ubah dan menu HAL-10). Ditolak bila ada WO `in_progress`, dengan nomornya (AC5).
- **Transisi status device (PR 6):** Stok, Aktif, dan Pensiun boleh saling berpindah (Pensiun → Aktif untuk device yang dipasang ulang). Dampak AC3 berlaku setiap kali tujuan Stok atau Pensiun; MOD-06 sebelum menyimpan hanya muncul bila dari Aktif. Penempatan boleh diubah walau device Maintenance; hanya status yang terkunci (BR-16).
- **BR-09 saat pembatalan otomatis (PR 6):** WO preventif Terjadwal yang dibatalkan karena device pindah status tetap memajukan `next_due` maintenance plan-nya (tenggat WO + interval), lalu plan dinonaktifkan.
- **Maintenance plan (PR 9, `plan-rules.ts`):** `canAssignTechnician(tech, category)` = peran Teknisi, tidak nonaktif, dan keahlian sama dengan kategori device function atau Keduanya (BR-12); dipakai form, server, seed, dan nanti penugasan WO (PR 10) serta cron (PR 11). `canHavePlan(status)` = `active` (status tersimpan; Maintenance turunan dari `active`, BR-16). `checkPlanDue` menolak tenggat sebelum `today` hanya bila tenggat baru atau diubah (P3), dan menolak perubahan tenggat selama plan punya WO terbuka (P2). `planActivation` menolak device Stok/Pensiun dan memakai `resumeDue` untuk tenggat yang sudah lewat (P4). Hapus plan ditolak bila ada WO apa pun dengan `plan_id` itu (BR-14).
- **Hapus device (US-DEV-05, BR-14):** ditolak bila device punya WO apa pun. Bila tidak: cable device dihapus (FK RESTRICT), maintenance plan beserta checklist-nya ikut dihapus (keputusan PR 6, PRD v0.11), lalu device (port ikut terhapus, CASCADE). Audit satu baris per cable, plan, dan device (daftar port di `before`).

### 5.4 Tanggal (T9)

- `todayWIB(now = new Date())` menghasilkan `YYYY-MM-DD` di zona `Asia/Jakarta`. Semua fungsi menerima `today` sebagai parameter, sehingga tes bisa memakai tanggal tetap.
- `addInterval(date, value, unit)`: bulan memakai `addMonths` (31 Jan + 1 bulan = 28/29 Feb).
- `resumeDue(nextDue, value, unit, today)` (PR 9, P4): tenggat yang sudah lewat dimajukan kelipatan interval dari tanggal asal (`addInterval(nextDue, value × n)`, bukan berantai, agar 31 Jan + bulan tetap kembali ke akhir bulan) sampai tidak lagi sebelum `today`; tenggat yang belum lewat tidak berubah.
- `warrantyState(end, today)`: `expired` bila `end < today`, `soon` bila `end ≤ today + 30`, selain itu `ok`.
- Kolom `date` dibaca Drizzle sebagai string (`mode: 'string'`) agar tidak dikonversi ke zona waktu server.

### 5.5 Estimasi daya (BR-19)

`rackPowerEstimate(devices)` = jumlah `max_power_w` model semua device di rack (termasuk 0U), ditambah jumlah device yang modelnya tanpa data daya.

---

## 6. Autentikasi dan otorisasi

### 6.1 Better Auth

- `emailAndPassword` aktif dengan `disableSignUp: true` (US-AUTH-01 AC5). User hanya dibuat Admin lewat plugin admin.
- Plugin `admin` dengan tiga peran: `admin`, `technician`, `viewer`.
- **Kelola user ditulis langsung ke tabel Better Auth (keputusan PR 8, P1)**, bukan lewat endpoint plugin admin, agar perubahan user dan baris audit berada dalam satu transaksi (§7). Buat user = insert `user` + `account` (`providerId` `credential`, hash dari `hashPassword` milik `better-auth/crypto`, sama dengan login). **Nonaktifkan user** = `banned = true` lalu hapus semua baris `session` miliknya (sesi aktif berakhir, US-AUTH-02 AC3); Better Auth menolak login user `banned`. **Aktifkan** = `banned = false`. **Atur ulang password** = ganti hash di `account` credential lalu hapus semua sesinya (AC5). Ketiganya memakai `adminMutation` dan mengunci baris user `FOR UPDATE`.
- **Akun sendiri (PRD US-AUTH-02 AC6):** action menolak nonaktifkan, ganti peran, dan atur ulang password bila targetnya pelaku sendiri (`domain/user-rules.ts`), dengan kode `forbidden`. Ubah akun sendiri memanggil `revalidatePath("/", "layout")` agar nama di header langsung berganti; sesi tidak dicabut walau email berubah.
- **Atur ulang password** menolak password yang sama dengan hash yang berlaku (`verifyPassword` dari `better-auth/crypto`), sebelum hash baru ditulis.
- Email disimpan huruf kecil dan dicek tanpa membedakan huruf besar (`lower(email)`); constraint `user_email_unique` tetap pengaman terakhir.
- Pesan login gagal selalu "Email atau password salah", termasuk untuk akun nonaktif (AC2, AC3).
- Hash password memakai bawaan Better Auth (scrypt).
- Field tambahan `skill` didaftarkan sebagai `additionalFields`.

### 6.2 Lapisan pemeriksaan

1. **`proxy.ts`**: hanya memeriksa ada tidaknya cookie session, lalu mengalihkan ke `/login?next=<url>` (US-QR-02 AC2). Ini bukan pemeriksaan keamanan, hanya kenyamanan.
2. **Halaman (Server Component)**: `requireUser()` atau `requireRole('admin')`; peran yang salah menampilkan HAL-29.
3. **Server action**: setiap action dimulai dengan `requireRole(...)` atau `canWorkOn(...)` (US-AUTH-03, NFR-04). Ini lapisan yang sebenarnya.
4. **UI**: tombol dan menu disembunyikan sesuai peran (US-AUTH-03 AC2).

Tes integrasi memanggil setiap server action mutasi sebagai Teknisi dan Viewer, dan semuanya harus ditolak kecuali yang diizinkan matriks PRD §5.

---

## 7. Pola server action

Setiap mutasi mengikuti urutan yang sama:

```ts
export async function placeDevice(input: unknown) {
  const user = await requireRole('admin')                 // 1. hak akses
  const data = placeDeviceSchema.parse(input)             // 2. validasi Zod (skema sama dengan form)
  return db.transaction(async (tx) => {                   // 3. satu transaksi
    const before = await getDeviceForUpdate(tx, data.id)
    const rule = checkPlacement(...)                      // 4. aturan dari domain/
    if (!rule.ok) return fail(rule)                       //    hasil terstruktur, bukan throw
    const after = await updateDevice(tx, data)
    await writeAudit(tx, { actor: user, action: 'update', entity: 'device', before, after })  // 5. audit
    return ok(after)
  }).finally(() => revalidatePath(...))                   // 6. segarkan halaman
}
```

- Hasil action berbentuk `{ ok: true, data } | { ok: false, code, message, fieldErrors? }` (`ActionResult<T>` di `server/actions/result.ts`). `code`: `unauthenticated`, `forbidden`, `validation`, `conflict` (nama ganda), `in_use` (masih dipakai, BR-14), `not_found`. Pesan bahasa Indonesia sesuai design.md; `fieldErrors` ditampilkan form di kolom yang sama.
- Langkah 1 memakai `authorize(...roles)` (mengembalikan hasil, bukan melempar); `requireRole` hanya untuk halaman.
- Pemeriksaan aplikasi (nama ganda, isi yang menahan hapus) dilakukan lebih dulu agar pesannya jelas. Bila dua permintaan bersamaan lolos pemeriksaan, constraint database menjadi pengaman terakhir: error 23505 (unik) dan 23503 (FK RESTRICT) dari `server/db/errors.ts` dipetakan ke pesan yang sama.
- Query baca di `server/queries` menerima `db` sebagai parameter (`Db` atau `Tx`), sehingga tes integrasi bisa menjalankannya di dalam transaksi yang dibatalkan (`withRollback`).
- `writeAudit` menyimpan `before` dan `after` sebagai JSON hanya dengan field bisnis (tanpa `updated_at`, tanpa hash password). Sejak PR 8: aksi `update` yang snapshot-nya sama persis tidak dicatat (Simpan tanpa perubahan), dan kolom `at` diisi `clock_timestamp()` sehingga beberapa catatan dalam satu transaksi berurutan sesuai penulisan (pindah ke stok: cable dilepas dulu, device dicatat terakhir sehingga tampil paling atas).
- Tes integrasi setiap action memastikan satu baris audit tertulis (mitigasi risiko audit terlewat, T7).
- Action khusus Admin memakai `adminMutation({ schema, input, revalidate, run, onConstraint })` di `server/actions/mutation.ts`, yang menjalankan langkah 1-3 dan 6; `run` berisi langkah 4-5.
- Kunci `fieldErrors` memakai path lengkap dari Zod: kolom datar `name`, kolom dalam daftar `portTemplates.3.name`, agar error tampil di baris yang tepat.
- **Port template disimpan ganti-semua:** ubah model menghapus lalu menyisipkan ulang port template dalam transaksi yang sama. Aman karena port device tidak punya FK ke port template (BR-20, US-CAT-02 AC4). Audit model menyimpan daftar port template di `before`/`after`.
- **Kunci model:** `updateModel` mengunci baris model (`FOR UPDATE`) sebelum menghitung device pemakainya (US-CAT-02 AC6). Pembuatan device di PR 6 membaca model dengan `FOR SHARE`, agar tidak lolos bersamaan dengan perubahan tinggi.
- **Kunci device (PR 6):** `createDevice` membaca model `FOR SHARE` dan mengunci rack tujuan `FOR UPDATE` sebelum `checkPlacement`; `updateDevice` mengunci baris device lalu rack lama dan baru. Asset tag tidak ada di skema ubah, jadi tidak bisa diubah lewat action mana pun (US-DEV-01 AC4); model juga tidak ada di skema ubah.
- **Kunci cable (PR 7):** `createCable` mengunci device kedua ujung `FOR SHARE` (pindah status device ke Stok/Pensiun, yang melepas cable-nya, menunggu), lalu kedua port `FOR UPDATE` berurutan id (dua Admin yang menyambung port yang sama bergiliran; yang kedua melihat port sudah terpakai). `updateCable` dan `deleteCable` mengunci device lama dan baru lebih dulu, baru baris cable, sama dengan urutan hapus device (device → cable) agar tidak deadlock. Aturan sambung dari `checkCableEnds`, yang juga dipakai form dan seed; port dianggap terpakai bila muncul di `port_a_id` **atau** `port_b_id` cable lain. Constraint unik `label`, `port_a_id`, dan `port_b_id` tetap pengaman terakhir. Audit menyimpan kedua ujung dalam bentuk terbaca (`device · port`).
- **User (PR 8):** snapshot audit user hanya `name`, `email`, `role`, `skill`, `banned`; atur ulang password menulis aksi `password_reset` dengan snapshot yang sama sebelum dan sesudah (hash tidak pernah tercatat). Ganti password sendiri (HAL-31, PR 16) menulis aksi `password_change` dengan pelaku = user itu sendiri dan snapshot `name`, `email`, `role`; sesi lain user itu dihapus di transaksi yang sama, sesi yang sedang dipakai tetap. Nonaktifkan atau aktifkan user yang statusnya sudah sama tidak menulis audit.
- **Pencarian (PR 8):** `searchDevices(db, q, limit)` di `server/queries/search.ts` dipakai HAL-04 (50) dan action baca `searchDevicesQuick` untuk KOM-31 (8, semua peran, wajib login). Setiap kata harus cocok (`ILIKE`, `%` dan `_` di-escape) pada nama, asset tag, atau serial; urut diawali kata kunci lalu nama.
- **Audit log (PR 8):** `listAuditLogs` dan `getDeviceHistory` di `server/queries/audit.ts`. Rentang tanggal WIB memakai `wibDayRange` (`domain/dates.ts`): batas bawah 00.00 WIB tanggal Dari, batas atas 00.00 WIB hari setelah Sampai (eksklusif). Nama objek terkait di snapshot (`rackId`, `modelId`, ...) dicari sekali per jenis untuk satu halaman, lalu `auditDiff` menyusun baris KOM-45.
- **Maintenance plan (PR 9):** `createPlan` dan `activatePlan` mengunci device `FOR SHARE` lalu plan `FOR UPDATE`, urutan sama dengan `leaveService` (device → plan), sehingga plan tidak lolos dibuat atau diaktifkan bersamaan dengan device yang dipindah ke Stok/Pensiun. `updatePlan` mengunci device `FOR SHARE` lalu plan, dan memeriksa WO terbuka di transaksi yang sama; device tidak ada di skema ubah. `deletePlan` mengunci plan lalu menghitung WO-nya (FK RESTRICT `work_orders.plan_id` tetap pengaman terakhir, 23503 → pesan yang sama). Checklist disimpan ganti-semua (pola port template), hanya bila isinya berubah; aman karena checklist WO adalah salinan tanpa FK ke item plan. Snapshot audit = kolom plan + `items` (daftar teks berurutan); nonaktif/aktif tercatat sebagai `update` field `active`, sehingga tanpa nilai enum baru. Nonaktifkan atau aktifkan plan yang statusnya sudah sama tidak menulis audit. Panel dampak HAL-17 diambil lewat action baca `getPlanDeviceImpact` (Admin) yang memakai `getImpactPanel` HAL-10.
- **Menu baris HAL-08 dan HAL-16 (PR 9, tinjauan preview):** daftar tidak menghitung angka MOD-06 untuk 25 baris sekaligus. Angka dibaca saat item menu dipilih lewat action baca `getDeviceActionData` dan `getPlanActionData` (Admin), yang memakai `getDeviceDetail`/`getPlanDetail` dan pemeta `deviceActionData`/`planActionData` yang sama dengan header HAL-10 dan HAL-18. Komponen menu dan dialognya satu (`DeviceMenu`, `PlanMenu`); header memberi data yang sudah dimuat, baris membacanya dari server. `ClickableRow` mengabaikan klik dari elemen di luar barisnya, karena event dialog (portal) ikut naik lewat pohon React.
- **Work order (PR 10):** `createCorrectiveWo`, `assignTechnician`, dan `cancelWo` memakai `adminMutation`. `startWo`, `toggleWoItem`, dan `completeWo` memakai `workMutation` (Admin atau Teknisi), lalu mengunci WO `FOR UPDATE` dan memeriksa `canWorkOn` pada baris itu, sehingga Teknisi lain ditolak `forbidden` walau memanggil action langsung (US-WO-04 AC6). Urutan kunci sama dengan `leaveService`: device `FOR SHARE` (buat dan mulai) → WO `FOR UPDATE` → plan `FOR UPDATE` (BR-09). Nomor WO lewat `nextWoNumber` di transaksi yang sama. Snapshot audit WO = kolom WO + `items` (`[x] teks` / `[ ] teks`), sehingga MOD-09 juga memperlihatkan progres checklist; aksi `create`, `update` (teknisi, centang), `wo_start`, `wo_complete`, `wo_cancel`. Centang dengan nilai yang sama dan penugasan teknisi yang sama tidak menulis audit. Penugasan (buat dengan teknisi dan ganti teknisi) memanggil `notifyAssigned` dalam transaksi yang sama; hanya di dalam aplikasi (P3). Panel dampak HAL-14 diambil lewat action baca `getWoDeviceImpact` (Admin). `getWorkOrderDetail` menghitung WO Dikerjakan lain untuk device yang sama, dipakai kalimat MOD-07.
- **Notifikasi (PR 11):** action di `server/actions/notifications.ts` memakai `authorize("admin", "technician")`; setiap perintah dibatasi `user_id` user yang login, sehingga notifikasi orang lain ditolak `not_found` walau id-nya dikirim langsung (US-NOTIF-03 AC3). `openNotification` menandai `read_at` (waktu baca pertama tidak ditimpa) lalu mengembalikan tujuan klik (`/work-orders/[id]`, atau `?tugaskan=1` untuk WO tanpa teknisi agar HAL-15 membuka MOD-08); `markAllNotificationsRead`; action baca `fetchNotificationSummary` (jumlah belum dibaca dan 5 terbaru). Layout mengambil ringkasan awal di server hanya untuk Admin dan Teknisi; angka diperbarui setiap pathname berubah dan saat lonceng dibuka (tanpa polling), satu context untuk lonceng dan bar bawah. Membaca notifikasi tidak diaudit (bukan entitas US-AUD-01). Kalimat dibentuk saat ditampilkan dari data WO (`notificationText`); jumlah hari pengingat dihitung dari tanggal notifikasi dibuat (WIB).
- **Pola rentang** dijabarkan di skema Zod bersama (`domain/port-pattern.ts`), jadi browser dan server menghasilkan daftar yang sama; nama ganda dicek setelah penjabaran. Satu pola paling banyak 256 port.

---

## 8. Cron harian

- **Konfigurasi:** `vercel.json` berisi `{"crons":[{"path":"/api/cron/daily","schedule":"0 0 * * *"}]}`. Di paket Hobby berjalan sekali sehari antara 07.00 dan 07.59 WIB. Cron Jobs hanya berjalan di produksi; preview ditinjau dengan tombol "Jalankan jadwal otomatis". Vercel Schedules (penerus Cron Jobs) belum dipakai karena masih beta publik (keputusan PR 11, P1 = A).
- **Keamanan:** route menolak permintaan tanpa header `Authorization: Bearer ${CRON_SECRET}` (401, tanpa menyentuh database). Jawaban 500 bila ada langkah yang gagal, agar tampil di log Vercel.
- **Satu fungsi untuk semua pemicu:** `runDailyCron(db, { today, trigger, actorId })` di `server/cron/daily.ts`, dipanggil route (`schedule`), tombol Admin (`manual`), seed (`seed`), dan tes. `today` = `todayWIB(now)` dihitung pemanggil (BR-13): pukul 00.00 UTC = 07.00 WIB tanggal yang sama. Batas tanggal dari `domain/cron-rules.ts` (`PREVENTIVE_LEAD_DAYS = 7`, `REMINDER_DAYS = 3`).
- **Urutan langkah:**
  1. WO preventif untuk setiap plan aktif dengan `next_due ≤ today + 7` dan tanpa WO terbuka (US-WO-01, BR-18). **Satu transaksi per plan**: device `FOR SHARE` → plan `FOR UPDATE` (urutan kunci sama dengan `leaveService` dan action WO), lalu periksa ulang di dalam kunci (plan aktif, tenggat, tanpa WO terbuka, device Aktif). Isi: nomor `nextWoNumber`, judul dan checklist disalin dari plan, tenggat = `next_due` (walau sudah lewat), teknisi bawaan bila masih memenuhi BR-12 (`canAssignTechnician`; bila tidak, WO tanpa teknisi), `created_by` NULL. Audit `create` dengan pelaku Sistem (`actor_id` NULL) walau dipicu tombol Admin; plan tidak diubah (tenggat maju saat WO ditutup, BR-09). Teknisi bawaan menerima `assigned` (`notifyAssigned`) di transaksi yang sama.
  2. `unassigned` ke semua Admin aktif untuk setiap WO preventif Terjadwal tanpa teknisi (P3 = A; bukan hanya WO yang baru dibuat, sehingga WO demo dan WO yang teknisi bawaannya tidak lagi memenuhi BR-12 ikut terlapor). WO korektif tidak.
  3. `due_reminder` ke teknisi aktif untuk WO terbuka dengan `due ≤ today + 3`, termasuk yang sudah lewat (P4 = A; US-NOTIF-01 AC2). Teknisi pengganti menerima pengingatnya sendiri.
  4. `overdue` ke semua Admin aktif untuk WO terbuka dengan `due < today` (US-NOTIF-02 AC2, BR-10).
  5. `cron_runs`: baris dibuat saat mulai (`run_date`, `started_at`), diperbarui saat selesai (`finished_at`, `ok`, `summary` = `{ trigger, actorId, workOrdersCreated, plansSkipped, notifications: { assigned, unassigned, due_reminder, overdue }, errors }`).
- **Idempoten dan aman bersamaan (NFR-06, R2):** langkah 2-4 masing-masing satu `INSERT ... SELECT ... ON CONFLICT DO NOTHING` sesuai indeks unik notifikasi. Dua eksekusi bersamaan (Vercel dan tombol) bergiliran pada kunci plan; yang kedua melihat WO terbuka dan melewati plan. Indeks unik BR-08 tetap pengaman terakhir: pelanggaran `work_orders_one_open_per_plan` dihitung "dilewati", bukan gagal.
- **Kegagalan tidak diam-diam:** satu plan atau satu langkah notifikasi yang gagal tidak membatalkan yang lain; pesannya masuk `summary.errors` dan `ok = false`. Eksekusi berikutnya mengulanginya karena aturannya "7 hari atau kurang" (US-WO-01 AC4) dan notifikasi tidak ganda.
- **Tombol "Jalankan jadwal otomatis"** (keputusan PR 11, P2 = A): di HAL-13 untuk Admin, lewat action `runDailyCronNow` (`authorize("admin")`, tanpa input), dengan keterangan eksekusi terakhir dari `cron_runs` (`getLastCronRun`). Tanpa dialog konfirmasi karena idempoten.

---

## 9. QR code

- URL di QR: `https://<domain>/a/DCM-0001` (asset tag, US-QR-01 AC1). Domain = `resolveBaseUrl()` yang juga dipakai Better Auth (produksi selalu `https://dcmproject.vercel.app`, preview alamat branch, lokal `BETTER_AUTH_URL`), atau origin permintaan bila kosong. Label yang diunduh dari preview menunjuk preview.
- **Tujuan pindai `/a/[assetTag]` adalah halaman (`page.tsx`), bukan route handler (keputusan PR 12, P3 = A)**, di luar grup `(app)`: `requireUser()` (sesi kedaluwarsa → login dengan `?next=`), `parseAssetTag` (`DCM-` + minimal empat angka; huruf kecil dirapikan), `findDeviceByAssetTag`, lalu `redirect("/devices/[id]")`. Nama device boleh berubah (US-QR-02 AC3); semua status device ikut. Tidak ditemukan atau format salah → `notFound()`, dan `a/[assetTag]/not-found.tsx` menampilkan HAL-30 *"Asset tag [kode] tidak terdaftar."* dengan kode dari header path proxy (status 404).
- **`/api/qr/[assetTag]` menghasilkan label KOM-41 utuh (keputusan PR 12, P1 = A, P2 = A):** SVG berukuran fisik 63,5 × 33,9 mm, hitam putih. Gambar yang sama dipakai untuk pratinjau di HAL-10 dan untuk "Unduh label" (`?unduh=1` → `Content-Disposition: attachment; filename="label-DCM-0001.svg"`). `qrcode` hanya menghitung matriks modul (`QRCode.create`, koreksi kesalahan M); jalur SVG, pita putih 4 modul, dan teks disusun `domain/qr-label.ts` agar ukuran mm tepat dan teruji unit. Teks label memakai Geist/Geist Mono bila terpasang, lalu font sistem; nama device paling banyak dua baris (16 karakter per baris, dipotong "…").
- **Hak akses dan keamanan route label:** wajib login (PRD keputusan 12), semua peran (PRD §5 "Lihat semua data"); tombol "Unduh label" hanya untuk Admin (tampilan). Sesi dibaca dari `request.headers` lewat `userFromHeaders` (aturan yang sama dengan `getCurrentUser`, termasuk akun nonaktif); tanpa sesi 401, format salah atau tidak terdaftar 404. Nama device adalah isian user, jadi semua teks di-escape XML, dan jawaban membawa `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'`, `X-Content-Type-Options: nosniff`, serta `Cache-Control: private, no-cache` (nama bisa berubah).
- **`?next=` (US-QR-02 AC2)** memakai `isSafeNextPath` sejak PR 2: hanya path internal (diawali `/`, bukan `//` atau `/\`, tanpa karakter kontrol, bukan `/login` atau `/api`). PR 12 menambah tes alur QR tanpa mengubah kodenya.

### 9.1 Foto bukti work order (PR 14)

- **Unggah lewat server action `uploadWoPhoto` (FormData), bukan route handler**, agar pola §7 (hak akses, Zod, transaksi, audit, `revalidatePath`) dan tes integrasinya sama dengan action WO lain. Batas body server action dinaikkan ke 3 MB (`experimental.serverActions.bodySizeLimit` di `next.config.ts`; bawaan 1 MB, batas body function Vercel 4,5 MB).
- **Browser mengecilkan foto dulu** (`lib/resize-image.ts`): sisi terpanjang 1.600 px, JPEG kualitas 0,8, latar putih, orientasi EXIF dipakai. Foto HP 4-8 MB menjadi sekitar 200-500 KB, sehingga unggah cepat di jaringan seluler dan jauh di bawah batas.
- **Server tidak percaya browser** (`domain/wo-photos.ts`, `photoUploadProblem`): WO harus Dikerjakan, paling banyak 3 foto, paling besar 2 MB, dan jenis dibaca dari magic number isi berkas (JPEG `FF D8 FF`, PNG, WebP `RIFF....WEBP`), bukan dari nama atau `type` kiriman. Hak akses lewat `lockWorkable` (`canWorkOn`: teknisi yang ditugaskan atau Admin), WO dikunci `FOR UPDATE` agar batas 3 foto tidak terlewati dua kiriman bersamaan.
- **Urutan simpan:** berkas ditulis ke penyimpanan di dalam transaksi, lalu baris `work_order_photos` dan audit (`photos`: daftar nama berkas sebelum dan sesudah). Bila transaksi gagal, berkas dihapus lagi. Hapus foto: baris dan audit dihapus dalam transaksi, berkas dihapus setelah commit (berkas yatim lebih aman daripada baris tanpa berkas).
- **Letak berkas:** `{lingkungan}/work-orders/{id WO}/{id foto}.{ext}` dengan lingkungan `VERCEL_ENV` (`production`, `preview`) atau `local`, sehingga preview dan produksi tidak saling menimpa walau satu store.
- **Membaca foto: `GET /api/wo-photos/[id]`** (route handler, di luar matcher proxy): sesi dari `userFromHeaders` (tanpa sesi 401), semua peran boleh (P4 = A), id tidak dikenal 404. Isi di-stream dengan `Content-Type` dari database, `X-Content-Type-Options: nosniff`, CSP `default-src 'none'`, dan `Cache-Control: private, max-age=86400, immutable` (foto tidak pernah diubah, hanya dihapus). `next/image` tidak dipakai karena pengoptimalnya tidak membawa cookie sesi.
- **Pemilihan penyimpanan** (`server/photo-storage.ts`): Vercel Blob bila `BLOB_STORE_ID` (otomatis dari store yang terhubung, kredensial OIDC) atau `BLOB_READ_WRITE_TOKEN` ada; selain itu folder `.data/photos/` (lokal, CI, workflow Bukti testing), dengan penjaga path traversal.


### 9.2 Ekspor Excel rekap work order (PR 15)

- **Route handler `GET /api/work-orders/export`**, bukan server action, karena hasilnya berkas unduhan (pola sama dengan label QR). Tombol "Ekspor Excel" di HAL-13 adalah tautan `<a download>` ke route ini dengan parameter filter yang sedang aktif.
- **Filter sama dengan daftar:** halaman HAL-13 dan route memakai `woListFiltersOf` (`server/queries/work-orders.ts`) dan `listWhere` yang sama, ditambah periode tenggat `?from=`/`?to=` (inklusif). Urutan baris memakai `defaultOrder` daftar. Periode terbalik: daftar mengabaikannya, route menjawab 400.
- **Isi berkas disusun fungsi murni** `domain/wo-export.ts` (sheet Ringkasan dan Work order sebagai data biasa), lalu `server/wo-export-file.ts` menulisnya dengan `write-excel-file` (judul kolom tetap di atas, filter Excel). Gaya sel ditulis sebagai peran (`title`, `label`, `header`, `header-number`, `cell`, `total`) di domain; `server/wo-export-file.ts` menerjemahkannya ke warna dari `tokens.json` (`ink`, `muted`, garis tepi `ink-muted`), garis bantu Excel tetap tampil, serta memperkirakan tinggi baris sel gabungan karena Excel tidak menambahnya otomatis. Aturan isi diuji tanpa database dan tanpa membuat berkas.
- **Tanggal di Excel:** Excel tidak menyimpan zona waktu, jadi tenggat ditulis sebagai tengah malam UTC dan waktu mulai/selesai digeser ke jam dinding WIB (`excelDate`, `excelDateTimeWIB`). "Selesai tepat waktu" membandingkan tanggal selesai WIB dengan tenggat.
- **Query `listWorkOrdersForExport`:** tanpa paginasi, dengan subquery jumlah checklist dan foto per WO. `countWorkOrders` dicek lebih dulu: lebih dari 5.000 WO ditolak 400 dengan saran mempersempit periode.
- **Hak akses:** sesi dari `userFromHeaders` (tanpa sesi 401), semua peran boleh (P3 = A). Tidak dicatat di audit log karena hanya membaca. Jawaban `Cache-Control: private, no-store`.
---

## 10. Antarmuka

- Token design system (`specs/design-system/tokens.json`) dipetakan ke variabel CSS di `globals.css` dan ke tema Tailwind v4 (`@theme`). Komponen shadcn diubah agar memakai token itu; tidak ada warna atau ukuran di luar token.
- **Tema (PR 17):** token warna yang punya nilai gelap ditulis `light-dark(value, dark)`. `<html data-theme>` (`light`, `dark`, `system`) menentukan `color-scheme` (`system` = `light dark`, mengikuti `prefers-color-scheme`); saat cetak dipaksa `light`. Chrome menghitung `light-dark()` di variabel CSS pada elemen tempat variabel dideklarasikan (`:root`), jadi tema berlaku per halaman, bukan per elemen: bagian yang harus selalu putih memakai token `paper`. Root layout membaca cookie (`domain/theme.ts`), sehingga semua halaman dirender per permintaan; pilihan di browser (`lib/use-theme.ts`) mengganti atribut dan menulis cookie tanpa server action (bukan data bisnis, tidak diaudit). Kontras kedua tema diuji di `tests/unit/theme-contrast.test.ts`.
- Komponen khusus KOM-32 s.d. KOM-46 (elevation rack, panel dampak, dan lainnya) dibuat di `components/sirama/` dengan Storybook-lite: satu halaman `/dev/components` yang hanya aktif di development untuk meninjau setiap komponen dengan data contoh.
- Data halaman dibaca di Server Component; interaksi (form, filter, modal) di Client Component.
- **Halaman daftar (TPL-01)** membaca cari, filter, dan halaman dari parameter URL (`?q=&page=&manufacturer=`); query memfilter dan memotong 25 baris di database (`lib/list-params.ts`). URL bisa dibagikan dan tombol kembali browser bekerja.
- **Form halaman penuh** (HAL-23 dst.) memakai `useUnsavedGuard`: "Buang perubahan?" saat Batal, klik tautan di dalam aplikasi, atau menutup tab.
- Format angka dan tanggal Indonesia lewat `Intl` (`id-ID`), terpusat di `lib/format.ts`.

---

## 11. Seed data demo

- `pnpm db:seed` mengosongkan seluruh tabel lalu mengisi data PRD Lampiran A (NFR-08). Pengosongan memakai satu `TRUNCATE` untuk semua tabel yang dibaca dari skema (`db/seed/reset.ts`, `resetDemoData`), dalam satu transaksi dengan pengisian; counter ikut kosong sehingga nomor mulai dari 0001. Tes integrasi memakai fungsi yang sama.
- Tanggal ditulis relatif terhadap `today` (misalnya `today - 3` untuk WO terlambat), sehingga demo kapan pun menghasilkan kondisi yang sama dengan mockup.
- Seed memakai server action/fungsi domain yang sama dengan aplikasi bila memungkinkan, agar data demo juga lolos aturan bisnis.
- Notifikasi demo (PR 11, P5): `resetDemoData` menjalankan `runDailyCron` sekali di akhir, di transaksi seed yang sama (pemicu `seed`). Hasilnya 6 notifikasi belum dibaca (Andi: WO-0012 belum punya teknisi, WO-0010 terlambat; Joko: pengingat WO-0011 dan WO-0016; Rina: pengingat WO-0010 dan WO-0015) dan satu baris `cron_runs`. Pada hari seed cron tidak membuat WO; bila membuat, seed dibatalkan karena data demo tidak lagi sesuai Lampiran A.
- Akun demo (Andi, Rina, Joko, Sari) memakai password dari environment variable `SEED_PASSWORD`, tidak ditulis di repo.
- Katalog demo (`db/seed/catalog.ts`, PR 5): 6 manufacturer, 8 device function, 11 model; port template dibuat dengan `expandPortPattern` yang sama dengan form.
- Device demo (`db/seed/devices.ts`, PR 6; `ups-02` ditambahkan PR 9 paling akhir agar asset tag lain tetap): 35 device (28 di rack, 4 tanpa rack, 2 Stok, 1 Pensiun), RK-A01 = 4.300 / 5.000 W dan 5,5U. Aturan yang sama dengan aplikasi (`checkPlacement`, `normalizePlacement`, asset tag lewat `counters.ts`, port lewat `portsFromTemplates`), tetapi disimpan sekaligus: 34 × 7 perintah ke Neon us-east-2 membuat seed dan tes yang mereset data melewati batas 30 detik, sedangkan versi sekaligus selesai dalam beberapa perintah.
- Cable demo (`db/seed/cables.ts`, PR 7, kelistrikan diperbaiki PR 9): 61 cable `C-0001` s.d. `C-0061` (PRD Lampiran A, keputusan 46 dan 50), satu insert. Jalur daya A (`ups-01` → PDU-A → `PSU1`) dan B (`ups-02` → PDU-B → `PSU2`) terpisah; `PSU2` `srv-backup-01` sengaja kosong. Setiap cable dicek `checkCableEnds` dan diurutkan `orientCable` yang sama dengan action.
- Maintenance plan demo (`db/seed/plans.ts`, PR 9; `ups-02` ditambahkan PR 10 paling akhir): 20 plan (19 aktif, 1 nonaktif) beserta checklist, satu insert untuk plan dan satu untuk item (PRD Lampiran A, keputusan 48 dan 52). Tenggat `today + n` hari; plan aktif dicek `canHavePlan` dan teknisi bawaan `canAssignTechnician` yang sama dengan action.
- Work order demo (`db/seed/work-orders.ts`, PR 10): 16 WO (PRD Lampiran A, keputusan 52), satu insert untuk WO dan satu untuk item. Riwayat preventif dirantai mundur dari tenggat plan dengan `planHistoryDues` (BR-09); di akhir bulan tenggat plan disesuaikan paling banyak 3 hari agar rantai tepat. WO preventif dibuat `due - 7` pukul 07.00 WIB oleh Sistem (BR-18), korektif oleh Andi; nomor diberikan `nextWoNumbers` menurut waktu dibuat. Device dicek `canCreateWo`, teknisi `canAssignTechnician`. Audit kosong; notifikasi dari jadwal otomatis (di atas).

---

## 12. Pengujian

| Jenis | Alat | Cakupan | Kapan jalan |
|---|---|---|---|
| Unit | Vitest | Semua fungsi `domain/`: BR-01 s.d. BR-05, BR-08 s.d. BR-11, BR-16, BR-18, BR-19, BR-21, BR-22 | Lokal dan setiap PR |
| Integrasi | Vitest + database Neon branch CI | Setiap server action: hak akses per peran, constraint, audit tertulis; query impact analysis dari kedua ujung cable; cron dengan `today` tetap dan dijalankan dua kali | Setiap PR |
| E2E | Playwright | Satu alur per epic Must: login per peran, tambah device dengan bentrok, sambung cable, buat WO dan lihat dampak, kerjakan WO di viewport 375 px, pindai QR tanpa login | Setiap PR (preview) dan sebelum rilis |

**Definisi selesai sebuah fitur:** semua AC user story terkait punya tes otomatis yang lulus, aturan BR terkait punya unit test, `tsc` dan lint bersih, dan sudah ditinjau di preview.

Video E2E: Playwright mengisi form seketika, sehingga modal hanya tampak sekejap. Tes dengan alur modal atau form memanggil `jeda(page)` (`tests/e2e/pace.ts`) di langkah penting; jeda hanya aktif bila `E2E_JEDA=1`, yang diset `pnpm test:evidence`, sehingga CI dan `pnpm test:e2e` tetap cepat.

Bukti testing dibuat dengan `pnpm test:evidence` ke `docs/testing/` (ikut di-commit setiap PR). Sejak rencana 13b perintah itu dijalankan di GitHub Actions oleh workflow **Bukti testing** (`.github/workflows/evidence.yml`, dipicu label `evidence` pada PR), yang mengunggah `docs/testing/` sebagai artefak `bukti-testing`; di laptop perintah yang sama menjadi cadangan (sekitar 50 menit karena latensi ke Neon, di Actions sekitar 15-20 menit). Isinya: README berisi hasil setiap pemeriksaan, tabel setiap tes unit, integrasi, dan E2E beserta AC yang dicakup dan PR asalnya, serta video setiap skenario E2E (desktop dan HP). Tabel E2E menjadi bahan tabel blackbox Bab IV (PRD M5). Laporan HTML Playwright lengkap tetap tersedia sebagai artefak CI.

---

## 13. Lingkungan dan deploy

| Lingkungan | Database (Neon) | Dipakai untuk |
|---|---|---|
| Lokal | branch `dev` | Pengembangan sehari-hari |
| CI | branch sementara dari `main`, dibuat dan dihapus per job | Migrasi + tes integrasi + E2E |
| Preview | branch `preview/<git-branch>` per preview deployment, dibuat integrasi Neon-Vercel dari `main` dan dimigrasi saat build. Tidak terhapus otomatis setelah PR di-merge: hapus manual di Neon console agar kuota branch tidak penuh (CI gagal 422 di PR 5) | Peninjauan oleh tim |
| Produksi | branch `main` | Demo UAS |

**Satu project Neon** (`neon-cinnabar-globe`, AWS us-east-2) berisi semua branch: `main` (produksi), `dev` (lokal), `preview/...` (Vercel), `ci-...` (CI). Branch per preview diatur di Vercel > Storage > `neon-cinnabar-globe` > tab Projects > `dcm_project` > menu titik tiga > Update Project Connection > Create Database Branch For Deployment: Preview (Production tidak dicentang).

**Environment variable:** `DATABASE_URL`, `DATABASE_URL_UNPOOLED` (opsional, untuk migrasi), `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (lokal dan produksi; preview memakai URL otomatis Vercel), `CRON_SECRET`, `SEED_PASSWORD`, dan sejak PR 14 `BLOB_STORE_ID` (otomatis di Vercel dari store `sirama-foto`; tidak diisi di lokal) serta `BLOB_READ_WRITE_TOKEN` (opsional, hanya bila ingin memakai Blob dari laptop). Contohnya di `.env.example` tanpa nilai rahasia. CI butuh GitHub Secrets `NEON_API_KEY` dan `NEON_PROJECT_ID`.

**GitHub Actions per PR (mulai PR 2):** install → `tsc` → lint → format → buat branch Neon sementara → migrasi → seed → unit + integrasi → build → seed ulang → E2E (dengan video) → hapus branch.

**Workflow Bukti testing (rencana 13b):** dipicu label `evidence` pada PR setelah preview disetujui (juga bisa `workflow_dispatch`). Checkout branch PR dengan riwayat lengkap (kolom PR asal setiap tes) → branch Neon sementara `evidence-...` → migrasi → seed → `pnpm test:evidence` → unggah artefak `bukti-testing` (14 hari) → hapus branch. Hasilnya diunduh (`gh run download`) dan di-commit sebagai commit terakhir PR, sehingga CI biasa tetap berjalan untuk commit itu.

**Alur kerja:** branch `feat/<epic>-<ringkas>` → PR dengan ringkasan dan daftar AC → CI hijau → tim meninjau preview → merge (squash) → produksi otomatis.

---

## 14. Alasan keputusan

| No | Pilihan lain | Alasan memilih |
|---|---|---|
| T2 | Auth.js v5, buat sendiri | Better Auth mendukung login password, session di database, dan manajemen user (ban, reset password, cabut sesi) secara bawaan, sehingga US-AUTH-02 hampir tanpa kode tambahan. Auth.js lemah di login password; buat sendiri memindahkan risiko keamanan ke tim. |
| T3 | `neon-http` | Driver HTTP tidak mendukung transaksi interaktif, padahal hampir setiap action perlu transaksi (audit, nomor berurutan, kunci rack). |
| T4 | REST API penuh | Server Actions mengurangi kode separuhnya dan skema Zod dipakai bersama. Tidak ada kebutuhan API publik. |
| T5 | Mantine, Tailwind murni | Gaya design system mengikuti shadcn/ui; komponennya disalin ke repo sehingga bisa disesuaikan penuh dengan token. |
| T6 | Recursive CTE; data tetap satu lompatan | Aturan jalur cadangan sulit ditulis dan dites di SQL; datanya kecil. Data ikut berantai karena maintenance core switch pada data demo tidak tertangani satu lompatan, dan algoritmanya bisa dipakai bersama dengan daya. |
| T7 | Trigger PostgreSQL | Pelaku dan aksi bermakna (misalnya "menyelesaikan WO") lebih jelas di aplikasi; risiko terlewat ditutup dengan tes. |
| T8 | A/B tanpa aturan urutan | Arah daya langsung terbaca dari kolom, query dampak lebih sederhana. |
| T9 | Semua `timestamptz` | Perhitungan H-7/H-3 dan terlambat rawan meleset sehari di sekitar tengah malam WIB. |
| T12 | Docker, PGlite | Sama persis dengan produksi tanpa instalasi; branch gratis dan cepat dibuat. |
| T14 | Menyimpan status Maintenance | Menurunkan status menghapus seluruh kode sinkronisasi BR-11 yang menjadi risiko R3. Kekurangannya, query daftar device butuh subquery `EXISTS`. |
| T15 | Sequence PostgreSQL | Sequence bisa melompati nomor saat transaksi gagal; PRD meminta nomor berurutan. |

---

## 15. Urutan Build

Target UAS: R1 + R2 (semua Must). Should dikerjakan setelah semua Must lulus (risiko R5).

| No | PR | Isi | Bergantung pada |
|---|---|---|---|
| 1 | Fondasi | Inisialisasi Next.js, Tailwind + token, shadcn, Drizzle + Neon, CI, `vercel.json` | |
| 2 | Auth | Better Auth, login (HAL-01), proxy, `requireRole`, layout aplikasi (sidebar, header), HAL-29/30; tabel auth + migrasi pertama, seed akun demo, branch Neon di CI | 1 |
| 3 | Skema + seed awal | Sisa skema §4, migrasi, `counters`, `writeAudit`, seed lokasi (memperluas seed PR 2: Kampus Utama, Gedung A dengan 4 rack, Gedung B kosong) | 1, 2 |
| 4 | Lokasi dan rack | E2: site, room, rack (modal), HAL-06, HAL-07 dengan elevation (KOM-32) | 2, 3 |
| 5 | Katalog | E3: manufacturer, device function, model + port template | 3 |
| 6 | Device | E4: form device dengan pratinjau dan validasi (KOM-33), detail, status, hapus | 4, 5 |
| 7 | Cable | E5 + US-IMP-01 s.d. US-IMP-05: impact berantai daya dan data (KOM-36) | 6 |
| 8 | User, pencarian, audit log | US-AUTH-02, US-SRCH-01, US-AUD-01 | 2, 6 |
| — | **Rilis R1** | Seed inventaris lengkap; semua AC E1-E5 lulus | |
| 9 | Maintenance plan | US-MP-01, HAL-16 s.d. HAL-18 | 6 |
| 10 | Work order | US-WO-02 s.d. US-WO-06, Tugas saya, detail WO di HP | 9 |
| 11 | Cron dan notifikasi | US-WO-01, US-NOTIF-01 s.d. 03 | 10 |
| 12 | QR | US-QR-01, US-QR-02 | 6 |
| 13 | Dashboard | US-DASH-01 dengan peta room (KOM-34) | 10 |
| — | **Rilis R2** | Seed lengkap Lampiran A; semua AC Must lulus; cron berjalan di produksi | |
| 14 | Foto bukti WO | US-PHOTO-01 (Could, UAS Pemrograman Web): unggah foto di HAL-15, Vercel Blob private | 10 |
| 15 | Ekspor Excel WO | US-WO-08 (Could, UAS Pemrograman Web): rekap WO per periode tenggat sesuai filter HAL-13 ke `.xlsx` | 10 |
| 16 | Kalender, Akun saya, cetak label massal | Sisa Should digabung (PRD keputusan 59): US-CAL-01 HAL-19 (`domain/calendar.ts`, `server/queries/calendar.ts`), US-AUTH-04 HAL-31 (`server/actions/account.ts`, aksi audit `password_change`), US-QR-03 HAL-28 (`domain/label-sheet.ts`, `server/queries/labels.ts`, SVG label KOM-41 disisipkan langsung) | 10, 12 |
| 17 | Mode gelap | US-AUTH-05 (Could, PRD keputusan 60): pilihan Terang, Gelap, Ikuti sistem; tokens.json v6 kolom `dark` dan token `paper` | 16 |

Setiap PR dimulai dengan rencana singkat di `plans/NN-nama.md` (AI-Native SDLC tahap Build), dibuat di plan mode dan disetujui tim sebelum kode ditulis. Rencana ikut di-commit sebagai jejak audit.

---

## 16. Risiko teknis

| ID | Risiko | Mitigasi |
|---|---|---|
| TR1 | Cron Vercel terlambat atau tidak jalan saat demo | Tombol jalankan manual untuk Admin; `cron_runs` menunjukkan eksekusi terakhir |
| TR2 | Batas paket gratis Neon (compute dan penyimpanan) | Branch CI dihapus setiap selesai; data demo kecil |
| TR3 | Cold start Neon membuat halaman pertama lambat (NFR-05) | Ukur di produksi; bila perlu jalankan permintaan pemanasan sebelum demo |
| TR4 | Perubahan API Better Auth atau Next.js | Versi dikunci; pembaruan dilakukan di PR terpisah |
| TR5 | Validasi lintas kolom cable (satu port di dua cable lewat A dan B) | Dicek di action dengan mengunci kedua port; ada tes khusus |

---

## 17. Riwayat revisi

| Versi | Tanggal | Perubahan |
|---|---|---|
| 0.1 | 10 Nov 2026 | Draf pertama dari keputusan sesi 12 |
| 0.2 | 10 Nov 2026 | Disetujui. Impact analysis data ikut berantai lewat port uplink (PRD v0.7): `chainImpact` untuk daya dan data, kolom `is_uplink`, kasus uji data |
| 0.3 | 17 Nov 2026 | `scripts/` (§3) dan bukti testing `docs/testing/` (§12). Keputusan PR 2: T16 Cache Components tidak dipakai; T17 branch Neon per preview + migrasi saat build Vercel (§4.4, §13); PR 2 membawa tabel auth, seed akun demo, dan CI Neon (§15) |
| 0.4 | 3 Des 2026 | Keputusan PR 3: skema dipecah ke `db/schema/` (§3); daftar `audit_action` tetap + enum `audit_entity` (§4.1); CHECK tambahan dan counter upsert (§4.2); port template ikut terhapus bersama model (§4.3); seed reset dengan satu `TRUNCATE` (§11); seed lokasi dengan room Gedung B kosong (§15) |
| 0.5 | 3 Des 2026 | Keputusan PR 4: `cmdk` dan paket `radix-ui` (§2); `domain/schemas/`, `rack-elevation.ts`, `device-status.ts`, `location-messages.ts`, `server/db/errors.ts`, `server/actions/result.ts` (§3); U terpakai per sisi, tinggi rack minimal dengan kunci baris, dan pindah induk lokasi (§5.1); `ActionResult`, `authorize`, pemetaan error constraint, dan query yang menerima `db` (§7) |
| 0.6 | 3 Des 2026 | Keputusan PR 5: berkas katalog di `domain/` dan `server/actions/mutation.ts` (§3); `adminMutation`, kunci `fieldErrors` bertingkat, port template ganti-semua, kunci model untuk PR 6, pola rentang di skema (§7); halaman daftar dengan parameter URL dan `useUnsavedGuard` (§10); seed katalog (§11); `jeda()` dan `E2E_JEDA` untuk video E2E (§12) |
| 0.7 | 4 Des 2026 | Koreksi §13: branch Neon preview tidak terhapus otomatis setelah merge; dihapus manual agar kuota branch tidak penuh (temuan PR 5) |
| 0.8 | 4 Des 2026 | Keputusan PR 6: paket tanggal dipasang (§2); `device-rules.ts`, `device-messages.ts`, `server/devices.ts`, `nextAssetTags` (§3); pemeriksaan posisi di form dan server dengan kunci rack (§5.1); transisi status, BR-09 saat pembatalan otomatis, hapus device beserta maintenance plan (§5.3); kunci device (§7); seed device sekaligus (§11) |
| 0.9 | 4 Des 2026 | Keputusan PR 7: `cable-rules.ts`, `cable-messages.ts` (§3); sisi impact dibentuk dari jenis port, isi panel KOM-36 `impactPanel`, `via` stabil menurut label (§5.2); kunci cable device → port → cable (§7); seed 46 cable (§11) |
| 0.10 | 16 Des 2026 | Keputusan PR 8: `user-rules.ts`, `user-messages.ts`, `search.ts`, `audit-diff.ts` (§3); kelola user ditulis langsung ke tabel Better Auth dalam transaksi bersama audit, aturan akun sendiri, email huruf kecil (§6.1); snapshot audit user, pencarian, query audit log dengan rentang tanggal WIB (§7); tinjauan preview: `writeAudit` melewati Ubah tanpa perubahan dan memakai `clock_timestamp()`, atur ulang password menolak password yang sama, layout dimuat ulang saat akun sendiri diubah (§6.1, §7). Tanpa migrasi dan tanpa paket baru |
| 0.11 | 21 Des 2026 | Keputusan PR 9: `plan-rules.ts`, `plan-messages.ts` (§3); aturan maintenance plan BR-12, BR-14, BR-16, P2-P4 (§5.3); `resumeDue` (§5.4); kunci device → plan, checklist ganti-semua, snapshot audit plan dengan `items`, action baca panel dampak (§7); seed 19 maintenance plan (§11). Tanpa migrasi dan tanpa paket baru |
| 0.12 | 22 Des 2026 | Tinjauan preview PR 9: `impactPanel` menghasilkan `direct` dan `outcomes` (§5.2); action baca `getDeviceActionData` dan `getPlanActionData` untuk menu baris HAL-08 dan HAL-16, `ClickableRow` mengabaikan klik dari portal (§7); seed 35 device dan 61 cable dengan jalur daya A/B (§11). Tanpa migrasi dan tanpa paket baru |
| 0.13 | 30 Des 2026 | Keputusan PR 10: `work-order-messages.ts`, `notifications.ts`, `nextWoNumbers` (§3); `chainImpact` dengan device Maintenance dan label `backup_maintenance` (§5.2, P1); Mulai, Selesai, centang, kelompok Tugas saya, BR-09 saat Selesai atau Dibatalkan (§5.3, P5); action WO, kunci device → WO → plan, snapshot audit WO dengan `items`, notifikasi penugasan (§7, P3, P4); seed 20 plan dan 16 WO (§11, P2). Tanpa migrasi dan tanpa paket baru |
| 0.14 | 31 Des 2026 | Keputusan PR 11: tetap Vercel Cron Jobs (T10, P1); `cron-rules.ts`, `notification-messages.ts`, `server/work-orders.ts`, fungsi notifikasi cron (§3); cron harian satu fungsi untuk semua pemicu, transaksi per plan dengan kunci device → plan, teknisi bawaan yang tidak memenuhi BR-12 tidak dipasang, cakupan notifikasi P3 dan P4, `cron_runs`, tombol Admin di HAL-13 (§8, P2); action notifikasi dan lonceng (§7); seed menjalankan cron sekali (§11, P5). Tanpa migrasi dan tanpa paket baru |
| 0.15 | 1 Jan 2027 | Keputusan PR 12: paket `qrcode` 1.5.4 dan `@types/qrcode` (§2); `a/[assetTag]` menjadi `page.tsx` dengan `not-found.tsx` HAL-30, route `api/qr` menghasilkan label KOM-41 utuh, `qr-label.ts` (§3); domain QR, label SVG di server, hak akses dan header keamanan route label, `?next=` (§9). Tanpa migrasi dan tanpa perubahan data demo |
| 0.16 | 1 Jan 2027 | Keputusan PR 13: `domain/dashboard.ts` dan `queries/dashboard.ts` (§3); dashboard membaca semua bagian bersamaan (`Promise.all`) dan memuat semua room sekaligus agar ganti room tanpa permintaan ke server; pilihan room di cookie `sirama-room`; `getLocationTreeWithDevices` dipakai bersama HAL-06 dan peta room; filter HAL-13 `?due=overdue|week` (menggantikan `?overdue=1`) dan HAL-08 `?warranty=attention`; gaya tabel bersama `components/ui/table-styles.ts`. Tanpa paket, migrasi, atau environment variable baru |
| 0.17 | 1 Jan 2027 | Rencana 13b: bukti testing dibuat di GitHub Actions (workflow `evidence.yml`, label `evidence`, artefak `bukti-testing`) karena `pnpm test:evidence` di laptop sekitar 50 menit dan gagal karena batas waktu akibat latensi ke Neon (§12, §13). Tanpa paket, migrasi, atau environment variable baru |
| 0.18 | 1 Jan 2027 | PR 14 foto bukti WO: T4 diperbarui, T18 penyimpanan foto (Vercel Blob private), paket `@vercel/blob` 3.0.1 (§2), tabel `work_order_photos` dan migrasi `0002_work_order_photos` (§4.2), §9.1 alur unggah dan baca foto, environment variable `BLOB_STORE_ID` dan `BLOB_READ_WRITE_TOKEN` (§13), PR 14 dan PR 15 di §15 |
| 0.19 | 2 Jan 2027 | PR 15 ekspor Excel rekap WO: T4 (route ekspor), paket `write-excel-file` dan dev `read-excel-file` (§2), §9.2 alur ekspor, §15 baris PR 15. Tanpa migrasi dan environment variable baru |
| 0.20 | 2 Jan 2027 | PR 16 Kalender, Akun saya, cetak label massal: aksi audit `password_change` dan migrasi `0003_password_change_audit` (§4.1), catatan audit ganti password (§7), §15 baris PR 16. Tanpa paket dan environment variable baru |
| 0.21 | 3 Jan 2027 | PR 17 mode gelap: T5, catatan tema di §10 Antarmuka, §15 baris PR 17. Tanpa paket, migrasi, dan environment variable baru |
