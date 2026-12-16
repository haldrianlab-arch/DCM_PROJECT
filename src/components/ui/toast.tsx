"use client";

import { CircleCheck, X } from "lucide-react";
import Link from "next/link";
import { Toast as ToastPrimitive } from "radix-ui";
import * as React from "react";

/**
 * KOM-22 Toast (design.md §6.4): pesan berhasil singkat di pojok kanan bawah (di HP: di atas
 * bar navigasi bawah), hilang sendiri setelah 4 detik, memakai kata kerja yang sama dengan
 * tombolnya ("Simpan rack" → "Rack tersimpan"). Boleh membawa satu tautan, misalnya
 * "Buka rack" (HAL-06), dan satu kalimat keterangan di bawah judul (misalnya "Gunakan email baru
 * saat login berikutnya.", HAL-26).
 */
type ToastMessage = {
  id: number;
  title: string;
  description?: string;
  action?: { label: string; href: string };
};

type ToastInput = Omit<ToastMessage, "id">;

const ToastContext = React.createContext<((toast: ToastInput) => void) | null>(null);

const DURATION_MS = 4000;

function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastMessage[]>([]);
  const nextId = React.useRef(0);

  const show = React.useCallback((toast: ToastInput) => {
    nextId.current += 1;
    const id = nextId.current;
    setToasts((current) => [...current, { ...toast, id }]);
  }, []);

  const remove = (id: number) => setToasts((current) => current.filter((t) => t.id !== id));

  return (
    <ToastContext.Provider value={show}>
      <ToastPrimitive.Provider duration={DURATION_MS} swipeDirection="right" label="Notifikasi">
        {children}
        {toasts.map((toast) => (
          <ToastPrimitive.Root
            key={toast.id}
            onOpenChange={(open) => {
              if (!open) remove(toast.id);
            }}
            className="flex items-center gap-3 rounded-card border border-line bg-surface py-3 pr-2 pl-4 shadow-float data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[swipe=end]:animate-out"
          >
            <CircleCheck className="size-icon-inline shrink-0 text-status-green-text" aria-hidden />
            <div className="flex flex-1 flex-col gap-0.5">
              <ToastPrimitive.Title className="text-body-strong text-ink">
                {toast.title}
              </ToastPrimitive.Title>
              {toast.description ? (
                <ToastPrimitive.Description className="text-small text-ink-muted">
                  {toast.description}
                </ToastPrimitive.Description>
              ) : null}
            </div>
            {toast.action ? (
              <ToastPrimitive.Action altText={toast.action.label} asChild>
                <Link
                  href={toast.action.href}
                  className="rounded-control px-2 py-1 text-body-strong text-air outline-none hover:underline focus-visible:shadow-ring-focus"
                >
                  {toast.action.label}
                </Link>
              </ToastPrimitive.Action>
            ) : null}
            <ToastPrimitive.Close
              aria-label="Tutup"
              className="flex size-control-height items-center justify-center rounded-control text-ink-muted outline-none hover:bg-muted hover:text-ink focus-visible:shadow-ring-focus"
            >
              <X className="size-icon-inline" aria-hidden />
            </ToastPrimitive.Close>
          </ToastPrimitive.Root>
        ))}
        <ToastPrimitive.Viewport className="fixed right-4 bottom-[calc(var(--spacing-bottom-nav-height)+env(safe-area-inset-bottom)+var(--spacing)*4)] left-4 z-60 flex flex-col gap-2 outline-none md:bottom-6 md:left-auto md:w-96" />
      </ToastPrimitive.Provider>
    </ToastContext.Provider>
  );
}

/** Tampilkan toast: `toast({ title: "Rack tersimpan", action: { label, href } })`. */
function useToast() {
  const show = React.useContext(ToastContext);
  if (!show) throw new Error("useToast harus dipakai di dalam ToastProvider.");
  return show;
}

export { ToastProvider, useToast };
