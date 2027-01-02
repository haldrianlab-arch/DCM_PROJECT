"use client";

import { Printer } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { labelButtonText } from "@/domain/label-sheet";

export const LABEL_FORM_ID = "label-print";
export const LABEL_FIELD = "device";

function boxes(): HTMLInputElement[] {
  return Array.from(
    document.querySelectorAll<HTMLInputElement>(
      `input[type="checkbox"][form="${LABEL_FORM_ID}"][name="${LABEL_FIELD}"]`,
    ),
  );
}

/** Jumlah kotak yang dicentang dan jumlah semua kotak, diperbarui setiap ada perubahan. */
function useSelection() {
  const [state, setState] = React.useState({ checked: 0, total: 0 });
  React.useEffect(() => {
    const update = () => {
      const all = boxes();
      setState({ checked: all.filter((box) => box.checked).length, total: all.length });
    };
    update();
    document.addEventListener("change", update);
    return () => document.removeEventListener("change", update);
  }, []);
  return state;
}

/**
 * Tombol "Cetak label (n)" HAL-08 (US-QR-03, keputusan PR 16 P6): form GET ke HAL-28 yang
 * mengirim kotak centang baris (`device=<id>`). Nonaktif bila belum ada yang dipilih.
 */
export function LabelPrintButton() {
  const { checked } = useSelection();
  return (
    <form id={LABEL_FORM_ID} action="/labels/print" method="get">
      <Button type="submit" variant="secondary" disabled={checked === 0}>
        <Printer aria-hidden />
        {labelButtonText(checked)}
      </Button>
    </form>
  );
}

/** Kotak "Pilih semua di halaman ini" di kepala kolom centang. */
export function SelectAllLabels() {
  const { checked, total } = useSelection();
  const ref = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    if (ref.current) ref.current.indeterminate = checked > 0 && checked < total;
  }, [checked, total]);
  return (
    <label className="flex size-touch-target cursor-pointer items-center justify-center md:size-control-height">
      <input
        ref={ref}
        type="checkbox"
        aria-label="Pilih semua di halaman ini"
        className="size-4 cursor-pointer accent-ink"
        checked={total > 0 && checked === total}
        onChange={(event) => {
          for (const box of boxes()) box.checked = event.target.checked;
          document.dispatchEvent(new Event("change"));
        }}
      />
    </label>
  );
}

/** Tombol "Cetak" HAL-28: membuka dialog cetak browser. */
export function PrintButton() {
  return (
    <Button type="button" onClick={() => window.print()}>
      <Printer aria-hidden />
      Cetak
    </Button>
  );
}
