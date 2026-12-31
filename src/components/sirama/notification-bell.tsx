"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { DropdownMenu } from "radix-ui";

import {
  bellLabel,
  NOTIFICATIONS_EMPTY_SHORT,
  SEE_ALL_LABEL,
  unreadBadgeText,
} from "@/domain/notification-messages";
import { useNotifications } from "./notification-context";
import { NotificationContent, useOpenNotification } from "./notification-item";

/** Angka belum dibaca di sudut ikon lonceng dan tombol Notifikasi bar bawah (KOM-28, KOM-30). */
export function UnreadBadge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span
      aria-hidden
      data-testid="unread-badge"
      className="absolute -top-1 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-air px-1 text-label-xs text-on-fill"
    >
      {unreadBadgeText(count)}
    </span>
  );
}

/**
 * KOM-30 Lonceng notifikasi di header desktop (design.md §5.3, §8; US-NOTIF-03 AC1): ikon
 * lonceng dengan angka belum dibaca; diklik membuka 5 notifikasi terbaru dan "Lihat semua" ke
 * HAL-05. Data diambil ulang setiap dropdown dibuka. Hanya Admin dan Teknisi (layout hanya
 * memasang provider untuk keduanya).
 */
export function NotificationBell() {
  const notifications = useNotifications();
  const { open } = useOpenNotification();
  if (!notifications) return null;
  const { summary, now, refresh } = notifications;

  return (
    <DropdownMenu.Root
      onOpenChange={(isOpen) => {
        if (isOpen) void refresh();
      }}
    >
      <DropdownMenu.Trigger
        className="relative flex size-control-height items-center justify-center rounded-control text-ink outline-none hover:bg-muted focus-visible:shadow-ring-focus data-[state=open]:bg-muted"
        aria-label={bellLabel(summary.unread)}
        data-testid="notification-bell"
      >
        <span className="relative flex">
          <Bell className="size-icon-nav" aria-hidden />
          <UnreadBadge count={summary.unread} />
        </span>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          aria-label="Notifikasi terbaru"
          className="z-50 flex w-96 flex-col rounded-card border border-line bg-surface p-1 shadow-float"
        >
          <p className="px-3 pt-2 pb-1 text-card-title text-ink">Notifikasi</p>
          {summary.latest.length === 0 ? (
            <p className="px-3 py-4 text-body text-ink-muted">{NOTIFICATIONS_EMPTY_SHORT}</p>
          ) : (
            summary.latest.map((notification) => (
              <DropdownMenu.Item
                key={notification.id}
                data-testid="notification"
                data-read={notification.read ? "true" : "false"}
                onSelect={() => open(notification)}
                className="flex cursor-pointer rounded-control px-3 py-2 outline-none data-[highlighted]:bg-muted"
              >
                <NotificationContent notification={notification} now={now} />
              </DropdownMenu.Item>
            ))
          )}
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          <DropdownMenu.Item asChild>
            <Link
              href="/notifications"
              className="flex h-control-height items-center rounded-control px-3 text-body-strong text-air outline-none data-[highlighted]:bg-muted"
            >
              {SEE_ALL_LABEL}
            </Link>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
