"use server";

/**
 * Server action notifikasi (US-NOTIF-03; design.md KOM-30, HAL-05). Admin dan Teknisi saja
 * (PRD §5 matriks); Viewer dan tanpa login ditolak. Setiap perintah dibatasi `user_id` user
 * yang login, sehingga notifikasi orang lain tidak dapat dibaca atau ditandai walau id-nya
 * dikirim langsung (AC3). Membaca notifikasi tidak dicatat di audit log (bukan entitas
 * US-AUD-01 AC1).
 */
import { and, eq, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { notificationHref, NOTIFICATION_NOT_FOUND_MESSAGE } from "@/domain/notification-messages";
import { notificationIdSchema } from "@/domain/schemas/notifications";
import { authorize } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { notifications } from "@/server/db/schema";
import { getNotificationSummary, type NotificationSummary } from "@/server/queries/notifications";
import { fail, ok, validationFailure, type ActionResult } from "./result";

const RECIPIENTS = ["admin", "technician"] as const;

/** Lonceng: angka belum dibaca dan 5 terbaru, diminta saat pindah halaman dan saat dibuka. */
export async function fetchNotificationSummary(): Promise<ActionResult<NotificationSummary>> {
  const auth = await authorize(...RECIPIENTS);
  if (!auth.ok) return fail(auth.code, auth.message);
  return ok(await getNotificationSummary(getDb(), auth.user.id));
}

/**
 * US-NOTIF-03 AC2: tandai satu notifikasi sudah dibaca, lalu kembalikan tujuan kliknya (HAL-15,
 * atau HAL-15 dengan MOD-08 untuk WO tanpa teknisi). Notifikasi yang sudah dibaca tetap dapat
 * dibuka; waktu baca pertama tidak ditimpa.
 */
export async function openNotification(input: unknown): Promise<ActionResult<{ href: string }>> {
  const auth = await authorize(...RECIPIENTS);
  if (!auth.ok) return fail(auth.code, auth.message);
  const parsed = notificationIdSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  const [row] = await getDb()
    .update(notifications)
    .set({ readAt: sql`coalesce(${notifications.readAt}, now())` })
    .where(and(eq(notifications.id, parsed.data.id), eq(notifications.userId, auth.user.id)))
    .returning({ type: notifications.type, workOrderId: notifications.workOrderId });
  if (!row) return fail("not_found", NOTIFICATION_NOT_FOUND_MESSAGE);
  revalidatePath("/notifications");
  return ok({ href: notificationHref(row.type, row.workOrderId) });
}

/** US-NOTIF-03 AC2: "Tandai semua sudah dibaca", hanya notifikasi milik user sendiri. */
export async function markAllNotificationsRead(): Promise<ActionResult<{ marked: number }>> {
  const auth = await authorize(...RECIPIENTS);
  if (!auth.ok) return fail(auth.code, auth.message);
  const rows = await getDb()
    .update(notifications)
    .set({ readAt: sql`now()` })
    .where(and(eq(notifications.userId, auth.user.id), isNull(notifications.readAt)))
    .returning({ id: notifications.id });
  revalidatePath("/notifications");
  return ok({ marked: rows.length });
}
