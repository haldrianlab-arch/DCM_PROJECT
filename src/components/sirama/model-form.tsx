"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import * as React from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";

import { PortTemplateEditor } from "@/components/sirama/port-template-editor";
import { errorProps, useActionSubmit } from "@/components/sirama/use-action-submit";
import { useUnsavedGuard } from "@/components/sirama/use-unsaved-guard";
import { Button } from "@/components/ui/button";
import { CheckboxField } from "@/components/ui/checkbox";
import { Combobox } from "@/components/ui/combobox";
import { FormError, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { NumberInput } from "@/components/ui/number-input";
import { useToast } from "@/components/ui/toast";
import {
  duplicateModelNotice,
  specLockedMessage,
  templateChangeNotice,
} from "@/domain/catalog-messages";
import { isSpecLocked } from "@/domain/catalog-rules";
import { expandPortRows, modelSchema, type ModelFormValues } from "@/domain/schemas/catalog";
import { formatModelSpec } from "@/lib/format";
import { createModel, updateModel } from "@/server/actions/catalog";

const SPEC_FIELDS = new Set(["manufacturerId", "name", "heightU", "fullDepth", "maxPowerW"]);

/**
 * HAL-23 Form model (design.md §9, TPL-03; US-CAT-02, US-CAT-03): bagian Spesifikasi dan
 * Port template (KOM-39). Tiga pintu masuk: tambah (kosong), ubah (`model`), dan duplikat
 * (`duplicateOf`: mode tambah berisi salinan, nama disorot agar diganti).
 */
export function ModelForm({
  manufacturers,
  initial,
  model,
  duplicateOf,
}: {
  manufacturers: { id: string; name: string }[];
  initial: ModelFormValues;
  /** Mode ubah: model yang diubah dan jumlah device yang memakainya. */
  model?: { id: string; label: string; deviceCount: number };
  /** Mode duplikat: nama model asal ("Dell PowerEdge R650"). */
  duplicateOf?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const form = useForm<ModelFormValues, unknown, unknown>({
    resolver: zodResolver(modelSchema),
    defaultValues: initial,
    mode: "onTouched",
  });
  const ports = useFieldArray({ control: form.control, name: "portTemplates" });
  const { error, pending, run } = useActionSubmit(
    form,
    (key) => SPEC_FIELDS.has(key) || key.startsWith("portTemplates."),
  );
  const { leave, dialog } = useUnsavedGuard(form.formState.isDirty && !pending);
  const errors = form.formState.errors;
  const heightU = useWatch({ control: form.control, name: "heightU" });
  const locked = !!model && isSpecLocked(model.deviceCount);
  const backHref = model ? `/models/${model.id}` : "/models";

  // Duplikat: nama disorot agar diganti sebelum disimpan (design.md HAL-23).
  const nameRef = React.useRef<HTMLInputElement | null>(null);
  React.useEffect(() => {
    if (duplicateOf) nameRef.current?.select();
  }, [duplicateOf]);
  const nameField = form.register("name");

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Pola yang belum dijabarkan (kolom belum ditinggalkan) dijabarkan dulu, agar pesan
    // error setiap port tampil di barisnya sendiri.
    const rows = form.getValues("portTemplates");
    const expanded = expandPortRows(rows);
    if (expanded.length !== rows.length) ports.replace(expanded);
    void form.handleSubmit((values) =>
      run<{ id: string }>(
        () => (model ? updateModel({ ...(values as object), id: model.id }) : createModel(values)),
        (data) => {
          toast({ title: "Model tersimpan" });
          router.push(`/models/${data.id}`);
        },
      ),
    )(event);
  };

  return (
    <form onSubmit={onSubmit} noValidate className="flex max-w-form-max flex-col gap-8">
      <FormError message={error} />
      {duplicateOf ? <Notice>{duplicateModelNotice(duplicateOf)}</Notice> : null}

      <section aria-labelledby="model-spec" className="flex flex-col gap-4">
        <h2 id="model-spec" className="text-section-title text-ink">
          Spesifikasi
        </h2>
        <FormField
          label="Manufacturer"
          htmlFor="model-manufacturer"
          error={errors.manufacturerId?.message}
        >
          <Controller
            control={form.control}
            name="manufacturerId"
            render={({ field }) => (
              <Combobox
                id="model-manufacturer"
                options={manufacturers.map((m) => ({ value: m.id, label: m.name }))}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                placeholder="Pilih manufacturer"
                searchPlaceholder="Cari manufacturer"
                invalid={!!errors.manufacturerId}
                aria-describedby={errors.manufacturerId ? "model-manufacturer-error" : undefined}
              />
            )}
          />
        </FormField>
        <FormField label="Nama" htmlFor="model-name" error={errors.name?.message}>
          <Input
            id="model-name"
            autoComplete="off"
            placeholder="PowerEdge R650"
            autoFocus={!!duplicateOf}
            {...nameField}
            ref={(element) => {
              nameField.ref(element);
              nameRef.current = element;
            }}
            {...errorProps("model-name", errors.name?.message)}
          />
        </FormField>

        {locked && model ? (
          <div className="flex flex-col gap-1.5" data-testid="model-spec-locked">
            <p className="text-body-strong text-ink">Tinggi dan full-depth</p>
            <p className="sr-id text-body text-ink">
              {formatModelSpec(initial.heightU, initial.fullDepth)}
            </p>
            <p className="text-small text-ink-muted">{specLockedMessage(model.deviceCount)}</p>
            {errors.heightU?.message ? (
              <p className="text-small text-status-red-text" role="alert">
                {errors.heightU.message}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            <FormField
              label="Tinggi"
              htmlFor="model-height"
              error={errors.heightU?.message}
              hint="Isi 0 untuk device 0U, misalnya PDU vertikal."
            >
              <Controller
                control={form.control}
                name="heightU"
                render={({ field }) => (
                  <NumberInput
                    id="model-height"
                    unit="U"
                    value={field.value}
                    onChange={(value) => field.onChange(value)}
                    onBlur={field.onBlur}
                    {...errorProps("model-height", errors.heightU?.message)}
                  />
                )}
              />
            </FormField>
            {heightU === 0 ? null : (
              <Controller
                control={form.control}
                name="fullDepth"
                render={({ field }) => (
                  <CheckboxField
                    id="model-full-depth"
                    label="Full-depth"
                    checked={field.value}
                    onCheckedChange={(checked) => field.onChange(checked === true)}
                    className="md:mt-7"
                  />
                )}
              />
            )}
          </div>
        )}

        <FormField
          label="Daya maksimum (opsional)"
          htmlFor="model-power"
          error={errors.maxPowerW?.message}
          className="md:w-1/2 md:pr-2"
        >
          <Controller
            control={form.control}
            name="maxPowerW"
            render={({ field }) => (
              <NumberInput
                id="model-power"
                unit="W"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                {...errorProps("model-power", errors.maxPowerW?.message)}
              />
            )}
          />
        </FormField>
      </section>

      <section aria-labelledby="model-ports" className="flex flex-col gap-4">
        <h2 id="model-ports" className="text-section-title text-ink">
          Port template
        </h2>
        {model && templateChangeNotice(model.deviceCount) ? (
          <Notice variant="warning">{templateChangeNotice(model.deviceCount)}</Notice>
        ) : null}
        <PortTemplateEditor form={form} ports={ports} />
      </section>

      <div className="sticky bottom-(--spacing-bottom-nav-height) z-20 -mx-4 flex justify-end gap-2 border-t border-line bg-surface px-4 py-3 md:static md:mx-0 md:border-0 md:bg-transparent md:p-0">
        <Button
          type="button"
          variant="secondary"
          size="lg"
          className="flex-1 md:h-control-height md:flex-none md:px-3"
          disabled={pending}
          onClick={() => leave(backHref)}
        >
          Batal
        </Button>
        <Button
          type="submit"
          size="lg"
          className="flex-1 md:h-control-height md:flex-none md:px-3"
          loading={pending}
          // Mode ubah: nonaktif sampai ada isian yang berubah (design.md §6.2).
          disabled={!!model && !form.formState.isDirty}
        >
          Simpan model
        </Button>
      </div>
      {dialog}
    </form>
  );
}
