"use client";

import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import * as React from "react";
import type { ArrayPath, FieldValues, UseFieldArrayReturn, UseFormReturn } from "react-hook-form";

import { errorProps } from "@/components/sirama/use-action-submit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PLAN_ITEMS_MAX } from "@/domain/schemas/plans";

/** Form apa pun yang punya daftar `items: { text }[]` (HAL-17, HAL-14). */
type ChecklistValues = FieldValues & { items: { text: string }[] };
type Form = UseFormReturn<ChecklistValues, unknown, unknown>;
type ItemFields = UseFieldArrayReturn<ChecklistValues, "items">;

/**
 * KOM-38 Editor checklist (design.md §8.4; US-MP-01 AC1). Setiap item satu kolom teks dengan
 * tombol naik, turun, dan hapus; "Tambah item" di bawah menambah item kosong yang langsung
 * difokuskan. Di HAL-17 minimal satu item (PRD Lampiran C), dicek skema saat Simpan; di
 * HAL-14 boleh kosong (US-WO-02 AC2).
 */
export function ChecklistEditor<T extends ChecklistValues>({
  form: typedForm,
  items: typedItems,
  error,
  errorId = "plan-items-error",
}: {
  form: UseFormReturn<T, unknown, unknown>;
  items: UseFieldArrayReturn<T, ArrayPath<T> & "items">;
  /** Pesan tingkat daftar ("Tambahkan minimal satu item checklist."). */
  error?: string;
  errorId?: string;
}) {
  // react-hook-form tidak dapat menyimpulkan bahwa `items` milik T sama dengan milik
  // ChecklistValues; isi keduanya sama.
  const form = typedForm as unknown as Form;
  const items = typedItems as unknown as ItemFields;
  const rowErrors = form.formState.errors.items;
  const touched = form.formState.touchedFields.items;
  const count = items.fields.length;

  return (
    <div className="flex flex-col gap-3" data-testid="checklist-editor">
      {count > 0 ? (
        <ol className="flex flex-col gap-2">
          {items.fields.map((field, index) => (
            <ChecklistRow
              key={field.id}
              index={index}
              count={count}
              form={form}
              // Pesan baris baru tampil setelah kolomnya disentuh atau form disimpan.
              error={
                touched?.[index]?.text || form.formState.isSubmitted
                  ? rowErrors?.[index]?.text?.message
                  : undefined
              }
              onMove={(to) => items.move(index, to)}
              onRemove={() => items.remove(index)}
            />
          ))}
        </ol>
      ) : null}
      {error ? (
        <p id={errorId} className="text-small text-status-red-text" role="alert">
          {error}
        </p>
      ) : null}
      <div>
        <Button
          type="button"
          variant="secondary"
          disabled={count >= PLAN_ITEMS_MAX}
          onClick={() => items.append({ text: "" }, { shouldFocus: true })}
        >
          <Plus aria-hidden />
          Tambah item
        </Button>
      </div>
    </div>
  );
}

function ChecklistRow({
  index,
  count,
  form,
  error,
  onMove,
  onRemove,
}: {
  index: number;
  count: number;
  form: Form;
  error?: string;
  onMove: (to: number) => void;
  onRemove: () => void;
}) {
  const number = index + 1;
  // useId, bukan `field.id`: id dari useFieldArray dibuat acak di server dan di browser, sehingga
  // berbeda saat hydration. Baris di-key `field.id`, jadi id tetap ikut barisnya saat diurutkan.
  const inputId = `plan-item-${React.useId()}`;
  return (
    <li className="flex flex-col gap-1" data-testid="checklist-row">
      <div className="flex items-center gap-1">
        <span
          className="w-6 shrink-0 text-right text-small text-ink-muted tabular-nums"
          aria-hidden
        >
          {number}.
        </span>
        <Input
          id={inputId}
          autoComplete="off"
          placeholder="Langkah pemeriksaan"
          aria-label={`Item checklist ${number}`}
          className="min-w-0 flex-1"
          {...form.register(`items.${index}.text`)}
          {...errorProps(inputId, error)}
        />
        <Button
          type="button"
          variant="ghost"
          aria-label="Naikkan item"
          title="Naikkan item"
          disabled={index === 0}
          onClick={() => onMove(index - 1)}
          className="size-touch-target shrink-0 px-0 md:size-control-height"
        >
          <ChevronUp aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          aria-label="Turunkan item"
          title="Turunkan item"
          disabled={index === count - 1}
          onClick={() => onMove(index + 1)}
          className="size-touch-target shrink-0 px-0 md:size-control-height"
        >
          <ChevronDown aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          aria-label="Hapus item"
          title="Hapus item"
          onClick={onRemove}
          className="size-touch-target shrink-0 px-0 md:size-control-height"
        >
          <Trash2 aria-hidden />
        </Button>
      </div>
      {error ? (
        <p id={`${inputId}-error`} className="pl-7 text-small text-status-red-text" role="alert">
          {error}
        </p>
      ) : null}
    </li>
  );
}
