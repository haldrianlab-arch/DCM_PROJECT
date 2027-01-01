"use client";

import { useRouter } from "next/navigation";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import {
  CRON_FAILED_MESSAGE,
  cronResultToast,
  RUN_CRON_LABEL,
} from "@/domain/notification-messages";
import { runDailyCronNow } from "@/server/actions/cron";
import { useNotifications } from "./notification-context";

/**
 * "Jalankan jadwal otomatis" di HAL-13 (Admin; keputusan PR 11, P2 = A): menjalankan program
 * yang sama dengan cron pagi, saat itu juga. Tanpa dialog konfirmasi karena idempoten. Tanpa
 * ikon: `calendar-clock` sudah berarti status Terjadwal (design.md §4.5, satu makna satu ikon).
 */
export function CronRunButton() {
  const router = useRouter();
  const toast = useToast();
  const notifications = useNotifications();
  const [pending, startTransition] = React.useTransition();
  return (
    <Button
      variant="secondary"
      loading={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await runDailyCronNow();
          if (!result.ok) {
            toast({ title: result.message });
            return;
          }
          toast({
            title: result.data.ok ? cronResultToast(result.data.summary) : CRON_FAILED_MESSAGE,
          });
          router.refresh();
          await notifications?.refresh();
        })
      }
    >
      {RUN_CRON_LABEL}
    </Button>
  );
}
