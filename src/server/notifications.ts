import { sql } from "drizzle-orm";

import { reminderCutoff } from "@/domain/cron-rules";
import type { IsoDate } from "@/domain/dates";
import type { Tx } from "@/server/db/client";
import { notifications, user, workOrders } from "@/server/db/schema";
import type { DbLike } from "@/server/queries/locations";

/**
 * Notifikasi penugasan (US-WO-03 AC3, US-NOTIF-01 AC1; keputusan PR 10, P3). Ditulis di
 * transaksi yang sama dengan WO dan audit, sehingga ikut batal bila penyimpanan gagal.
 * Dipakai server action WO (buat dan ganti teknisi) dan cron (WO preventif dengan teknisi
 * bawaan). Penugasan boleh berulang (WO dipindah lalu dikembalikan), jadi tanpa ON CONFLICT.
 */
export async function notifyAssigned(tx: Tx, workOrderId: string, technicianId: string) {
  await tx.insert(notifications).values({ userId: technicianId, type: "assigned", workOrderId });
}

/*
 * Tiga langkah notifikasi cron (tech.md §8 langkah 2-4). Masing-masing satu perintah
 * `INSERT ... SELECT ... ON CONFLICT DO NOTHING`: indeks unik `notifications_once_per_wo`
 * (user, WO, jenis) membuat baris yang sudah ada dilewati, sehingga cron yang dijalankan
 * berulang kali di hari yang sama, atau dua kali bersamaan, tidak membuat notifikasi ganda
 * (NFR-06). Hasil = jumlah notifikasi baru. "Aktif" = tidak dinonaktifkan (`banned`).
 */

async function insertedCount(db: DbLike, query: ReturnType<typeof sql>): Promise<number> {
  const result = await db.execute<{ id: string }>(query);
  return result.rows.length;
}

/**
 * US-NOTIF-02 AC1, US-WO-01 AC5 (keputusan PR 11, P3 = A): setiap WO preventif Terjadwal tanpa
 * teknisi → semua Admin aktif, sekali per WO per Admin (`needsUnassignedNotice`).
 */
export async function notifyUnassigned(db: DbLike): Promise<number> {
  return insertedCount(
    db,
    sql`insert into ${notifications} (user_id, type, work_order_id)
        select admin.id, 'unassigned'::notification_type, wo.id
        from ${workOrders} wo cross join ${user} admin
        where wo.type = 'preventive' and wo.status = 'scheduled' and wo.technician_id is null
          and admin.role = 'admin' and coalesce(admin.banned, false) = false
        on conflict do nothing
        returning id`,
  );
}

/**
 * US-NOTIF-01 AC2 (BR-18; keputusan PR 11, P4 = A): WO terbuka dengan tenggat 3 hari lagi atau
 * kurang (termasuk yang sudah lewat) → teknisinya bila masih aktif (`needsReminder`). Teknisi
 * yang menggantikan mendapat pengingatnya sendiri karena indeks unik per user.
 */
export async function notifyDueReminders(db: DbLike, today: IsoDate): Promise<number> {
  return insertedCount(
    db,
    sql`insert into ${notifications} (user_id, type, work_order_id)
        select wo.technician_id, 'due_reminder'::notification_type, wo.id
        from ${workOrders} wo join ${user} tech on tech.id = wo.technician_id
        where wo.status in ('scheduled', 'in_progress')
          and wo.due <= ${reminderCutoff(today)}::date
          and coalesce(tech.banned, false) = false
        on conflict do nothing
        returning id`,
  );
}

/**
 * US-NOTIF-02 AC2 (BR-10): WO terbuka yang tenggatnya sebelum hari ini → semua Admin aktif,
 * sekali per WO per Admin (`needsOverdueNotice`). Hari tenggat itu sendiri belum terlambat.
 */
export async function notifyOverdue(db: DbLike, today: IsoDate): Promise<number> {
  return insertedCount(
    db,
    sql`insert into ${notifications} (user_id, type, work_order_id)
        select admin.id, 'overdue'::notification_type, wo.id
        from ${workOrders} wo cross join ${user} admin
        where wo.status in ('scheduled', 'in_progress') and wo.due < ${today}::date
          and admin.role = 'admin' and coalesce(admin.banned, false) = false
        on conflict do nothing
        returning id`,
  );
}
