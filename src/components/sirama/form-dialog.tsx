"use client";

import * as React from "react";

import { ConfirmDialog } from "@/components/sirama/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { FormError } from "@/components/ui/form-field";

/**
 * Modal form (TPL-04, design.md §6.2) untuk data sederhana: site, room, rack, manufacturer,
 * device function. Tombol "Batal" lalu tombol utama yang menyebut aksinya ("Simpan rack").
 * Menutup form yang sudah diubah (Batal, Esc, tombol tutup) meminta konfirmasi
 * "Buang perubahan?"; klik di luar modal diabaikan.
 */
export function FormDialog({
  open,
  onOpenChange,
  title,
  dirty,
  pending,
  error,
  submitLabel,
  submitVariant = "primary",
  cancelLabel = "Batal",
  requireChange = false,
  onSubmit,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  dirty: boolean;
  pending: boolean;
  /** Pesan tingkat form, misalnya data sudah dihapus orang lain. */
  error?: string;
  submitLabel: string;
  /** "danger" untuk modal bergaya konfirmasi (MOD-12 Atur ulang password). */
  submitVariant?: "primary" | "danger";
  /** Teks tombol tutup; MOD-07 memakai "Kembali" agar tidak tertukar dengan "Batalkan WO". */
  cancelLabel?: string;
  /** Mode ubah: tombol utama nonaktif sampai ada isian yang berubah (design.md §6.2). */
  requireChange?: boolean;
  onSubmit: React.FormEventHandler<HTMLFormElement>;
  children: React.ReactNode;
}) {
  const [confirmDiscard, setConfirmDiscard] = React.useState(false);

  const requestClose = () => {
    if (pending) return;
    if (dirty) setConfirmDiscard(true);
    else onOpenChange(false);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : requestClose())}>
        <DialogContent title={title} dirty={dirty}>
          <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
            <DialogBody>
              <FormError message={error} />
              {children}
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="secondary" onClick={requestClose} disabled={pending}>
                {cancelLabel}
              </Button>
              <Button
                type="submit"
                variant={submitVariant}
                loading={pending}
                disabled={requireChange && !dirty}
              >
                {submitLabel}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={confirmDiscard}
        onOpenChange={setConfirmDiscard}
        variant="danger"
        title="Buang perubahan?"
        description="Isian yang sudah diubah di form ini tidak disimpan."
        confirmLabel="Buang perubahan"
        onConfirm={() => {
          setConfirmDiscard(false);
          onOpenChange(false);
        }}
      />
    </>
  );
}
