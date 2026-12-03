"use client";

import { Plus, Trash2 } from "lucide-react";
import * as React from "react";
import {
  Controller,
  useWatch,
  type FieldArrayWithId,
  type UseFieldArrayReturn,
  type UseFormReturn,
} from "react-hook-form";

import { errorProps } from "@/components/sirama/use-action-submit";
import { Button } from "@/components/ui/button";
import { CheckboxField } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { portTemplateTotal } from "@/domain/catalog-messages";
import { PORT_KINDS } from "@/domain/enums";
import { expandPortPattern, patternPreview } from "@/domain/port-pattern";
import type { ModelFormValues } from "@/domain/schemas/catalog";
import { PORT_KIND_LABEL } from "@/lib/labels";
import { cn } from "@/lib/utils";

const KIND_OPTIONS = PORT_KINDS.map((value) => ({ value, label: PORT_KIND_LABEL[value] }));

type Form = UseFormReturn<ModelFormValues, unknown, unknown>;
type PortFields = UseFieldArrayReturn<ModelFormValues, "portTemplates">;

/** Jumlah port template setelah setiap pola dijabarkan (pola tidak sah dihitung satu). */
function expandedCount(rows: readonly { name: string }[] | undefined): number {
  return (rows ?? []).reduce((sum, row) => {
    const result = expandPortPattern(row.name ?? "");
    return sum + (result.kind === "pattern" ? result.names.length : 1);
  }, 0);
}

/**
 * KOM-39 Editor port template (design.md §8.4, US-CAT-02 AC2-AC3, US-CAT-03 AC1). Setiap baris
 * berisi nama, jenis (Data, Power inlet, Power outlet), konektor (opsional), dan Uplink (hanya
 * untuk Data, BR-22). Kolom nama menerima pola rentang `port[1-48]`: saat diketik tampil
 * "Akan menjadi 48 port: port1 sampai port48", dan saat kolom ditinggalkan satu baris pola
 * dijabarkan menjadi baris-baris terpisah. Di HP setiap port tampil sebagai blok bertumpuk.
 */
export function PortTemplateEditor({ form, ports }: { form: Form; ports: PortFields }) {
  const rows = useWatch({ control: form.control, name: "portTemplates" });
  const errors = form.formState.errors.portTemplates;
  const touched = form.formState.touchedFields.portTemplates;

  /** Jabarkan pola di baris `index` (saat kolom nama ditinggalkan). */
  const expandRow = (index: number) => {
    const row = form.getValues(`portTemplates.${index}`);
    const result = expandPortPattern(row.name);
    if (result.kind !== "pattern") return;
    ports.remove(index);
    ports.insert(
      index,
      result.names.map((name) => ({ ...row, name })),
      { shouldFocus: false },
    );
  };

  const addRow = () => {
    // Baris baru meniru jenis dan konektor baris terakhir agar pengisian berulang cepat.
    const last = rows?.[rows.length - 1];
    ports.append({
      name: "",
      kind: last?.kind ?? "data",
      connector: last?.connector ?? null,
      isUplink: false,
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-small text-ink-muted">
        Tulis pola seperti port[1-48] untuk membuat banyak port sekaligus.
      </p>

      {ports.fields.length === 0 ? (
        <p className="rounded-card border border-dashed border-line px-4 py-6 text-center text-body text-ink-muted">
          Belum ada port template.
        </p>
      ) : (
        // Desktop: satu grid untuk kepala dan semua baris (subgrid), agar kolom sejajar.
        <div className="flex flex-col gap-2 md:grid md:grid-cols-[minmax(0,1.5fr)_auto_minmax(0,1fr)_auto_auto] md:gap-x-3 md:gap-y-0 md:rounded-card md:border md:border-line">
          <div
            aria-hidden
            className="hidden h-table-head items-center border-b border-line px-3 text-small font-medium text-ink-muted md:col-span-full md:grid md:grid-cols-subgrid"
          >
            <span>Nama</span>
            <span>Jenis</span>
            <span>Konektor (opsional)</span>
            <span>Uplink</span>
            <span className="sr-only">Hapus</span>
          </div>
          {ports.fields.map((field, index) => (
            <PortRow
              key={field.id}
              field={field}
              index={index}
              form={form}
              name={rows?.[index]?.name ?? ""}
              kind={rows?.[index]?.kind ?? "data"}
              // Error baris baru baru tampil setelah kolomnya disentuh atau form disimpan;
              // react-hook-form memvalidasi seluruh daftar setiap kali baris ditambah.
              error={
                touched?.[index]?.name || form.formState.isSubmitted
                  ? errors?.[index]?.name?.message
                  : undefined
              }
              onNameBlur={() => expandRow(index)}
              onRemove={() => ports.remove(index)}
            />
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button type="button" variant="secondary" onClick={addRow}>
          <Plus aria-hidden />
          Tambah port
        </Button>
        <p className="text-small text-ink-muted" data-testid="port-total">
          {portTemplateTotal(expandedCount(rows))}
        </p>
      </div>
    </div>
  );
}

function PortRow({
  field,
  index,
  form,
  name,
  kind,
  error,
  onNameBlur,
  onRemove,
}: {
  field: FieldArrayWithId<ModelFormValues, "portTemplates">;
  index: number;
  form: Form;
  name: string;
  kind: string;
  error?: string;
  onNameBlur: () => void;
  onRemove: () => void;
}) {
  const number = index + 1;
  const nameId = `port-${field.id}-name`;
  const nameField = form.register(`portTemplates.${index}.name`);
  const preview = error ? null : patternPreview(name);

  return (
    <div
      data-testid="port-row"
      className={cn(
        "flex flex-col gap-2 rounded-card border border-line p-3",
        "md:col-span-full md:grid md:grid-cols-subgrid md:items-start md:rounded-none md:border-0 md:border-b md:px-3 md:py-2 md:last:border-b-0",
      )}
    >
      <div className="flex flex-col gap-1">
        <label htmlFor={nameId} className="text-small text-ink-muted md:sr-only">
          Nama port {number}
        </label>
        <Input
          id={nameId}
          autoComplete="off"
          placeholder="eth0"
          className="sr-id"
          aria-label={`Nama port ${number}`}
          {...nameField}
          onBlur={(event) => {
            void nameField.onBlur(event);
            onNameBlur();
          }}
          {...errorProps(nameId, error)}
        />
        {error ? (
          <p id={`${nameId}-error`} className="text-small text-status-red-text" role="alert">
            {error}
          </p>
        ) : preview ? (
          <p className="text-small text-ink-muted" aria-live="polite">
            {preview}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-small text-ink-muted md:hidden" aria-hidden>
          Jenis
        </span>
        <Controller
          control={form.control}
          name={`portTemplates.${index}.kind`}
          render={({ field: kindField }) => (
            <SegmentedControl
              label={`Jenis port ${number}`}
              options={KIND_OPTIONS}
              value={kindField.value}
              onChange={(value) => {
                kindField.onChange(value);
                // Uplink hanya berlaku untuk port data (BR-22).
                if (value !== "data") form.setValue(`portTemplates.${index}.isUplink`, false);
              }}
              onBlur={kindField.onBlur}
            />
          )}
        />
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-small text-ink-muted md:hidden" aria-hidden>
          Konektor (opsional)
        </span>
        <Input
          autoComplete="off"
          placeholder="RJ45"
          aria-label={`Konektor port ${number}`}
          {...form.register(`portTemplates.${index}.connector`)}
        />
      </div>

      <div className="flex items-center justify-between gap-2 md:h-control-height">
        <Controller
          control={form.control}
          name={`portTemplates.${index}.isUplink`}
          render={({ field: uplink }) => (
            <CheckboxField
              id={`port-${field.id}-uplink`}
              label="Uplink"
              aria-label={`Uplink port ${number}`}
              checked={uplink.value}
              onCheckedChange={(checked) => uplink.onChange(checked === true)}
              disabled={kind !== "data"}
              className="md:[&>span]:sr-only"
            />
          )}
        />
        <Button
          type="button"
          variant="ghost"
          aria-label={`Hapus port ${name || number}`}
          onClick={onRemove}
          className="size-touch-target px-0 md:hidden"
        >
          <Trash2 aria-hidden />
        </Button>
      </div>

      <Button
        type="button"
        variant="ghost"
        aria-label={`Hapus port ${name || number}`}
        onClick={onRemove}
        className="hidden size-control-height px-0 md:inline-flex"
      >
        <Trash2 aria-hidden />
      </Button>
    </div>
  );
}
