"use client";

import { usePathname } from "next/navigation";
import * as React from "react";

import { fetchNotificationSummary } from "@/server/actions/notifications";
import type { NotificationSummary } from "@/server/queries/notifications";

type NotificationState = {
  summary: NotificationSummary;
  /** Waktu acuan "3 jam lalu": saat data terakhir diambil. */
  now: Date;
  refresh: () => Promise<void>;
};

const NotificationContext = React.createContext<NotificationState | null>(null);

/**
 * Angka belum dibaca dan 5 notifikasi terbaru untuk lonceng (KOM-30) dan tombol Notifikasi bar
 * bawah HP (KOM-28), satu sumber untuk keduanya. Nilai awal dari layout (server). Layout tidak
 * dirender ulang saat pindah halaman, jadi data diambil lagi setiap pathname berubah dan saat
 * dropdown dibuka, tanpa polling berkala (keputusan PR 11). Hanya dipasang untuk Admin dan
 * Teknisi.
 */
export function NotificationProvider({
  initial,
  initialNow,
  children,
}: {
  initial: NotificationSummary;
  initialNow: Date;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [state, setState] = React.useState({ summary: initial, now: initialNow });
  const request = React.useRef(0);

  const refresh = React.useCallback(async () => {
    const id = ++request.current;
    const result = await fetchNotificationSummary();
    // Jawaban permintaan lama yang datang terlambat diabaikan.
    if (result.ok && id === request.current) setState({ summary: result.data, now: new Date() });
  }, []);

  const firstPath = React.useRef(pathname);
  React.useEffect(() => {
    if (pathname === firstPath.current) return;
    firstPath.current = pathname;
    void refresh();
  }, [pathname, refresh]);

  const value = React.useMemo(() => ({ ...state, refresh }), [state, refresh]);
  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

/** `null` untuk Viewer (tanpa provider): tidak ada lonceng dan angka. */
export function useNotifications(): NotificationState | null {
  return React.useContext(NotificationContext);
}
