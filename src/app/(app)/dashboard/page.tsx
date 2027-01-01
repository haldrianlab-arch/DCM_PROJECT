import type { Metadata } from "next";
import { cookies } from "next/headers";

import {
  AttentionPanel,
  SetupSteps,
  StatusSummary,
  WarrantyPanel,
} from "@/components/sirama/dashboard-sections";
import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { RoomMap } from "@/components/sirama/room-map";
import { initialRoom } from "@/domain/dashboard";
import { todayWIB } from "@/domain/dates";
import { ROOM_MAP_COOKIE } from "@/lib/room-map-cookie";
import { requireUser } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { getDashboard } from "@/server/queries/dashboard";

export const metadata: Metadata = { title: "Dashboard" };

/**
 * HAL-02 Dashboard (US-DASH-01, NFR-02): ringkasan kondisi ruang server untuk semua peran.
 * Desktop dari atas: device per status, peta room (KOM-34) selebar halaman, lalu Perlu
 * perhatian dan Garansi berdampingan. HP: Perlu perhatian, status, peta room, Garansi (urutan
 * diatur dengan `order`, isi tetap sama). Database tanpa device: langkah awal (design.md §6.4).
 */
export default async function DashboardPage() {
  const user = await requireUser();
  const today = todayWIB();
  const [dashboard, cookieStore] = await Promise.all([getDashboard(getDb(), today), cookies()]);

  if (dashboard.setup) {
    return (
      <PageBody>
        <PageHeader title="Dashboard" />
        <SetupSteps counts={dashboard.setup} canManage={user.role === "admin"} />
      </PageBody>
    );
  }

  const initial = initialRoom(dashboard.sites, cookieStore.get(ROOM_MAP_COOKIE)?.value);

  return (
    <PageBody>
      <PageHeader title="Dashboard" />
      <div className="grid min-w-0 grid-cols-1 gap-8 md:grid-cols-2">
        <StatusSummary
          counts={dashboard.statusCounts}
          className="order-2 md:order-1 md:col-span-2"
        />
        {initial ? (
          <RoomMap
            sites={dashboard.sites}
            initial={initial}
            className="order-3 md:order-2 md:col-span-2"
          />
        ) : null}
        <AttentionPanel
          attention={dashboard.attention}
          today={today}
          className="order-1 md:order-3"
        />
        <WarrantyPanel warranty={dashboard.warranty} today={today} className="order-4" />
      </div>
    </PageBody>
  );
}
