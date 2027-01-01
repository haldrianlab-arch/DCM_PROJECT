import { Bell } from "lucide-react";
import type { Metadata } from "next";

import { NotificationButton } from "@/components/sirama/notification-item";
import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { TablePagination } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { NOTIFICATIONS_EMPTY } from "@/domain/notification-messages";
import { listHref, pageSummary, paramOf, PAGE_SIZE } from "@/lib/list-params";
import { requireRole } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { listNotifications } from "@/server/queries/notifications";
import { MarkAllReadButton } from "./mark-all-button";

export const metadata: Metadata = { title: "Notifikasi" };

/**
 * HAL-05 Notifikasi (design.md §9; US-NOTIF-01 s.d. 03): notifikasi milik user yang login saja
 * (AC3), terbaru di atas, 25 per halaman. Belum dibaca bertitik `air` dan bertulisan tebal.
 * Klik membuka HAL-15 dan menandai sudah dibaca; notifikasi WO tanpa teknisi langsung membuka
 * MOD-08. "Tandai semua sudah dibaca" (AC2). Hanya Admin dan Teknisi (PRD §5).
 */
export default async function NotificationsPage({ searchParams }: PageProps<"/notifications">) {
  const user = await requireRole("admin", "technician");
  const raw = await searchParams;
  const requested = Number(paramOf(raw, "page"));
  const result = await listNotifications(
    getDb(),
    user.id,
    Number.isInteger(requested) && requested >= 1 ? requested : 1,
  );
  const now = new Date();
  const href = (page: number) => listHref("/notifications", { page });

  return (
    <PageBody>
      <PageHeader
        title="Notifikasi"
        actions={result.total > 0 ? <MarkAllReadButton disabled={result.unread === 0} /> : null}
      />
      {result.total === 0 ? (
        <EmptyState icon={Bell} message={NOTIFICATIONS_EMPTY} />
      ) : (
        <div className="flex flex-col gap-4">
          <ul
            aria-label="Daftar notifikasi"
            className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface"
          >
            {result.rows.map((notification) => (
              <li key={notification.id}>
                <NotificationButton notification={notification} now={now} />
              </li>
            ))}
          </ul>
          <TablePagination
            summary={pageSummary(result.page, result.total, "notifikasi")}
            prevHref={result.page > 1 ? href(result.page - 1) : undefined}
            nextHref={result.page * PAGE_SIZE < result.total ? href(result.page + 1) : undefined}
          />
        </div>
      )}
    </PageBody>
  );
}
