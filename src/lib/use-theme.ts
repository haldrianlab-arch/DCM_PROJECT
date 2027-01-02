"use client";

import { useCallback, useSyncExternalStore } from "react";

import { themeCookie, themeOf, type Theme } from "@/domain/theme";

/**
 * Tema yang sedang dipakai dan cara menggantinya (PR 17). Sumbernya atribut `data-theme` di
 * <html> yang ditulis root layout dari cookie. Mengganti tema langsung mengubah atribut itu
 * (seluruh halaman ikut berganti tanpa memuat ulang) dan menulis cookie untuk kunjungan berikutnya.
 */
const EVENT = "sirama:theme";

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  return () => window.removeEventListener(EVENT, callback);
}

export function useTheme(): [Theme | null, (theme: Theme) => void] {
  const theme = useSyncExternalStore(
    subscribe,
    () => themeOf(document.documentElement.dataset.theme),
    () => null,
  );
  const setTheme = useCallback((next: Theme) => {
    document.documentElement.dataset.theme = next;
    document.cookie = themeCookie(next);
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return [theme, setTheme];
}
