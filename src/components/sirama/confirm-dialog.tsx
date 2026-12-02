"use client";

import { AlertDialog } from "radix-ui";
import * as React from "react";

import { Button } from "@/components/ui/button";

/**
 * MOD-06 Dialog konfirmasi (design.md §10, TPL-05): judul berupa pertanyaan yang menyebut
 * nama objek, satu paragraf dampak, tombol "Batal" dan tombol konfirmasi merah.
 * Varian informasi (aksi ditolak aturan, §6.3): tanpa tombol merah, hanya "Mengerti".
 */
type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
} & (
  | {
      variant: "danger" | "primary";
      confirmLabel: string;
      /** Dijalankan saat tombol konfirmasi ditekan; dialog tetap terbuka selama memproses. */
      onConfirm: () => Promise<void> | void;
    }
  | { variant: "info" }
);

export function ConfirmDialog(props: ConfirmDialogProps) {
  const { open, onOpenChange, title, description } = props;
  const [pending, setPending] = React.useState(false);

  return (
    <AlertDialog.Root open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-40 bg-overlay backdrop-blur-overlay data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-var(--spacing)*8)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col gap-3 rounded-modal bg-surface p-6 shadow-overlay outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0">
          <AlertDialog.Title className="sr-id text-section-title text-ink">
            {title}
          </AlertDialog.Title>
          <AlertDialog.Description className="text-body text-ink-muted">
            {description}
          </AlertDialog.Description>
          <div className="mt-3 flex justify-end gap-2">
            {props.variant === "info" ? (
              <AlertDialog.Action asChild>
                <Button variant="secondary">Mengerti</Button>
              </AlertDialog.Action>
            ) : (
              <>
                <AlertDialog.Cancel asChild>
                  <Button variant="secondary" disabled={pending}>
                    Batal
                  </Button>
                </AlertDialog.Cancel>
                <Button
                  variant={props.variant}
                  loading={pending}
                  onClick={async () => {
                    setPending(true);
                    try {
                      await props.onConfirm();
                    } finally {
                      setPending(false);
                    }
                  }}
                >
                  {props.confirmLabel}
                </Button>
              </>
            )}
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
