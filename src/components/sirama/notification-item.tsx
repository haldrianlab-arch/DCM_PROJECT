"use client";

import { ClipboardList, Clock, TriangleAlert, UserX, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";

import { useToast } from "@/components/ui/toast";
import type { NotificationType } from "@/domain/enums";
import { notificationText } from "@/domain/notification-messages";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import { openNotification } from "@/server/actions/notifications";
import type { NotificationRow } from "@/server/queries/notifications";
import { useNotifications } from "./notification-context";

/** Ikon per jenis (design.md §4.5): satu makna satu ikon. */
export const NOTIFICATION_ICON: Record<NotificationType, LucideIcon> = {
  assigned: ClipboardList,
  due_reminder: Clock,
  unassigned: UserX,
  overdue: TriangleAlert,
};

/**
 * Isi satu notifikasi (HAL-05, KOM-30): ikon jenis, kalimat dengan nomor WO dalam Geist Mono,
 * dan waktu relatif. Belum dibaca: titik `air` di kiri dan teks tebal.
 */
export function NotificationContent({
  notification,
  now,
}: {
  notification: NotificationRow;
  now: Date;
}) {
  const Icon = NOTIFICATION_ICON[notification.type];
  const text = notificationText(notification.type, notification.wo, notification.createdAt);
  const unread = !notification.read;
  return (
    <span className="flex w-full items-start gap-3 text-left">
      <span
        aria-hidden
        className={cn("mt-2 size-2 shrink-0 rounded-full", unread ? "bg-air" : "bg-transparent")}
      />
      <Icon className="mt-0.5 size-icon-inline shrink-0 text-ink-muted" aria-hidden />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={cn("text-body text-ink", unread && "text-body-strong")}>
          {text.before}
          <span className="font-mono text-code">{text.number}</span>
          {text.after}
        </span>
        <span className="text-small text-ink-muted">
          {formatRelative(notification.createdAt, now)}
          {unread ? <span className="sr-only">, belum dibaca</span> : null}
        </span>
      </span>
    </span>
  );
}

/**
 * Buka notifikasi (US-NOTIF-03 AC2): tandai sudah dibaca di server, lalu pindah ke WO terkait
 * (HAL-15; dengan MOD-08 untuk WO tanpa teknisi) dan perbarui angka lonceng.
 */
export function useOpenNotification() {
  const router = useRouter();
  const toast = useToast();
  const notifications = useNotifications();
  const [pending, startTransition] = React.useTransition();

  const open = React.useCallback(
    (notification: NotificationRow) => {
      startTransition(async () => {
        const result = await openNotification({ id: notification.id });
        if (!result.ok) {
          toast({ title: result.message });
          return;
        }
        router.push(result.data.href);
        await notifications?.refresh();
      });
    },
    [router, toast, notifications],
  );
  return { open, pending };
}

/** Satu baris notifikasi yang dapat diklik di HAL-05. */
export function NotificationButton({
  notification,
  now,
}: {
  notification: NotificationRow;
  now: Date;
}) {
  const { open, pending } = useOpenNotification();
  return (
    <button
      type="button"
      onClick={() => open(notification)}
      disabled={pending}
      aria-busy={pending || undefined}
      data-testid="notification"
      data-read={notification.read ? "true" : "false"}
      className="flex w-full rounded-control px-3 py-3 outline-none hover:bg-muted focus-visible:shadow-ring-focus disabled:opacity-(--opacity-disabled)"
    >
      <NotificationContent notification={notification} now={now} />
    </button>
  );
}
