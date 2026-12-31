"use client";

import { useRouter } from "next/navigation";
import * as React from "react";

import { useNotifications } from "@/components/sirama/notification-context";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { MARK_ALL_READ_LABEL, MARK_ALL_READ_TOAST } from "@/domain/notification-messages";
import { markAllNotificationsRead } from "@/server/actions/notifications";

/** HAL-05 "Tandai semua sudah dibaca" (US-NOTIF-03 AC2); nonaktif bila semua sudah dibaca. */
export function MarkAllReadButton({ disabled }: { disabled: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const notifications = useNotifications();
  const [pending, startTransition] = React.useTransition();
  return (
    <Button
      variant="secondary"
      disabled={disabled}
      loading={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await markAllNotificationsRead();
          if (!result.ok) {
            toast({ title: result.message });
            return;
          }
          toast({ title: MARK_ALL_READ_TOAST });
          router.refresh();
          await notifications?.refresh();
        })
      }
    >
      {MARK_ALL_READ_LABEL}
    </Button>
  );
}
