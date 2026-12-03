"use client";

import { useRouter } from "next/navigation";
import * as React from "react";

import { ConfirmDialog } from "@/components/sirama/confirm-dialog";

/**
 * "Buang perubahan?" untuk form halaman penuh (design.md §6.2, TPL-03; HAL-23 dan form
 * halaman berikutnya). Selama form sudah diubah:
 * - klik tautan di dalam aplikasi (sidebar, breadcrumb, bar bawah) ditahan dulu dan
 *   memunculkan konfirmasi; pendengar klik fase capture berjalan sebelum `<Link>`;
 * - menutup atau memuat ulang tab memakai peringatan bawaan browser (`beforeunload`);
 * - tombol "Batal" memanggil `leave(href)`.
 * Tombol kembali browser tidak dapat ditahan oleh App Router.
 */
export function useUnsavedGuard(dirty: boolean) {
  const router = useRouter();
  const [target, setTarget] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search)
        return;
      event.preventDefault();
      event.stopPropagation();
      setTarget(`${url.pathname}${url.search}${url.hash}`);
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);

  /** Tinggalkan form: langsung bila belum diubah, atau lewat konfirmasi. */
  const leave = React.useCallback(
    (href: string) => {
      if (dirty) setTarget(href);
      else router.push(href);
    },
    [dirty, router],
  );

  const dialog = (
    <ConfirmDialog
      open={target !== null}
      onOpenChange={(open) => (open ? null : setTarget(null))}
      variant="danger"
      title="Buang perubahan?"
      description="Isian yang sudah diubah di form ini tidak disimpan."
      confirmLabel="Buang perubahan"
      onConfirm={() => {
        const href = target;
        setTarget(null);
        if (href) router.push(href);
      }}
    />
  );

  return { leave, dialog };
}
