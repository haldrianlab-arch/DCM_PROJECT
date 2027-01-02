import { BottomNav } from "@/components/sirama/bottom-nav";
import { GlobalSearch } from "@/components/sirama/global-search";
import { Logo } from "@/components/sirama/logo";
import { MobileMenu } from "@/components/sirama/mobile-menu";
import { NotificationBell } from "@/components/sirama/notification-bell";
import { NotificationProvider } from "@/components/sirama/notification-context";
import { Sidebar } from "@/components/sirama/sidebar";
import { UserMenu } from "@/components/sirama/user-menu";
import { ToastProvider } from "@/components/ui/toast";
import { bottomNavFor, sidebarFor } from "@/domain/roles";
import { roleWithSkill } from "@/lib/labels";
import { requireUser } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { getNotificationSummary } from "@/server/queries/notifications";

/**
 * Layout semua halaman setelah login (design.md §5.3-5.4). Wajib login: requireUser()
 * mengalihkan ke /login bila sesi tidak sah (US-AUTH-01 AC4). Menu dibentuk dari peran di
 * server, sehingga menu yang tidak berhak tidak pernah dikirim ke browser (US-AUTH-03 AC2).
 */
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const nav = sidebarFor(user.role);
  const roleLabel = roleWithSkill(user.role, user.skill);
  // PRD §5: hanya Admin dan Teknisi menerima notifikasi; Viewer tanpa lonceng dan query.
  const receivesNotifications = user.role === "admin" || user.role === "technician";
  const notifications = receivesNotifications
    ? await getNotificationSummary(getDb(), user.id)
    : null;

  const shell = (
    <div className="flex min-h-dvh">
      {/* Saat mencetak (HAL-28 Cetak label) hanya isi halaman yang ikut: shell disembunyikan. */}
      <div className="contents print:hidden">
        <Sidebar nav={nav} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* KOM-27 Header desktop: pencarian global (KOM-31, PR 8), lonceng notifikasi
            (KOM-30, PR 11; Admin dan Teknisi), dan menu user. */}
        <header className="sticky top-0 z-20 hidden h-header-height shrink-0 items-center justify-between gap-4 border-b border-line bg-surface px-6 md:flex print:hidden">
          <GlobalSearch />
          <div className="flex items-center gap-2">
            <NotificationBell />
            <UserMenu name={user.name} roleLabel={roleLabel} />
          </div>
        </header>

        {/* Header ringkas HP (design.md §5.4). */}
        <header className="sticky top-0 z-20 flex h-header-height-mobile shrink-0 items-center gap-1 border-b border-line bg-surface pr-4 pl-1 md:hidden print:hidden">
          <MobileMenu nav={nav} name={user.name} roleLabel={roleLabel} />
          <Logo />
        </header>

        <div className="flex flex-1 flex-col pb-[calc(var(--spacing-bottom-nav-height)+env(safe-area-inset-bottom))] md:pb-0 print:pb-0">
          {children}
        </div>
      </div>

      <div className="contents print:hidden">
        <BottomNav items={bottomNavFor(user.role)} />
      </div>
    </div>
  );

  return (
    <ToastProvider>
      {notifications ? (
        <NotificationProvider initial={notifications} initialNow={new Date()}>
          {shell}
        </NotificationProvider>
      ) : (
        shell
      )}
    </ToastProvider>
  );
}
