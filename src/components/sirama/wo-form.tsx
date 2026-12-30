"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { Controller, useFieldArray, useForm, useWatch, type Resolver } from "react-hook-form";

import { ChecklistEditor } from "@/components/sirama/checklist-editor";
import { ImpactPanel } from "@/components/sirama/impact-panel";
import { errorProps, useActionSubmit } from "@/components/sirama/use-action-submit";
import { useUnsavedGuard } from "@/components/sirama/use-unsaved-guard";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { DateInput } from "@/components/ui/date-input";
import { FormError, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import type { ImpactPanelData } from "@/domain/chain-impact";
import {
  hiddenDevicesHint,
  hiddenTechniciansHint,
  SELECT_DEVICE_FIRST_HINT,
  technicianCategoryHint,
  technicianNotEligibleMessage,
} from "@/domain/plan-messages";
import { technicianChoices } from "@/domain/plan-rules";
import { createWoSchema, WO_TEXT_MAX, type WoFormValues } from "@/domain/schemas/work-orders";
import {
  WO_DUE_PAST_MESSAGE,
  WO_PREVENTIVE_HINT,
  woSavedToast,
} from "@/domain/work-order-messages";
import { isWoDueAllowed } from "@/domain/work-order-rules";
import { SKILL_LABEL } from "@/lib/labels";
import { createCorrectiveWo, getWoDeviceImpact } from "@/server/actions/work-orders";
import type { PlanFormOptions } from "@/server/queries/plans";

const FIELDS = new Set(["title", "deviceId", "problem", "due", "technicianId", "items"]);

const NO_TECHNICIAN = "none";

/** Kerangka panel dampak selama dimuat (KOM-16). */
function ImpactSkeleton() {
  return (
    <div
      className="h-24 animate-pulse rounded-card bg-muted"
      role="status"
      aria-label="Memuat panel dampak"
    />
  );
}

/** Keterangan di bawah judul HAL-14, dengan tautan ke HAL-16. */
export function WoPreventiveHint() {
  return (
    <p className="text-body text-ink-muted">
      {WO_PREVENTIVE_HINT}{" "}
      <Link
        href="/maintenance-plans"
        className="rounded-control text-air outline-none hover:underline focus-visible:shadow-ring-focus"
      >
        Lihat maintenance plan
      </Link>
    </p>
  );
}

/**
 * HAL-14 Form work order korektif (design.md §9, TPL-03 mode tambah; US-WO-02, 03, US-IMP-02
 * AC1). Urutan: judul; device (hanya Aktif/Maintenance) lalu KOM-36 panel dampak; deskripsi
 * masalah; tenggat (tidak sebelum hari ini); teknisi opsional yang tersaring sesuai keahlian
 * (BR-12), nonaktif sampai device dipilih; checklist opsional (KOM-38). Setelah Simpan menuju
 * HAL-15 dengan toast nomor WO baru. Server memeriksa ulang semuanya.
 */
export function WoForm({
  options,
  initial,
  initialImpact,
  today,
  returnHref,
}: {
  options: PlanFormOptions;
  initial: WoFormValues;
  /** Panel dampak device yang sudah terisi (`?device=` dari HAL-10). */
  initialImpact: ImpactPanelData | null;
  /** Hari ini WIB dari server. */
  today: string;
  /** Tujuan Batal: HAL-10 tab Maintenance atau HAL-13. */
  returnHref: string;
}) {
  const router = useRouter();
  const toast = useToast();

  const schema = React.useMemo(
    () =>
      createWoSchema.superRefine((values, ctx) => {
        if (values.due && !isWoDueAllowed(values.due, today)) {
          ctx.addIssue({ code: "custom", path: ["due"], message: WO_DUE_PAST_MESSAGE });
        }
        const device = options.devices.find((d) => d.id === values.deviceId);
        const tech = options.technicians.find((t) => t.id === values.technicianId);
        if (device && tech && !technicianChoices([tech], device.category).eligible.length) {
          ctx.addIssue({
            code: "custom",
            path: ["technicianId"],
            message: technicianNotEligibleMessage(tech.name),
          });
        }
      }),
    [options, today],
  );

  const form = useForm<WoFormValues, unknown, unknown>({
    resolver: zodResolver(schema) as unknown as Resolver<WoFormValues, unknown, unknown>,
    defaultValues: initial,
    mode: "onTouched",
  });
  const items = useFieldArray({ control: form.control, name: "items" });
  const { error, pending, run } = useActionSubmit(
    form,
    (key) => FIELDS.has(key) || key.startsWith("items."),
  );
  const { leave, dialog } = useUnsavedGuard(form.formState.isDirty && !pending);
  const errors = form.formState.errors;

  const deviceId = useWatch({ control: form.control, name: "deviceId" });
  const device = options.devices.find((d) => d.id === deviceId);

  // KOM-36: diambil dari server setiap device berganti; jawaban lama diabaikan.
  const [impact, setImpact] = React.useState<{ deviceId: string; panel: ImpactPanelData } | null>(
    initialImpact && initial.deviceId ? { deviceId: initial.deviceId, panel: initialImpact } : null,
  );
  const latest = React.useRef(initial.deviceId);
  const loadImpact = (id: string) => {
    latest.current = id;
    setImpact(null);
    if (!id) return;
    void getWoDeviceImpact({ deviceId: id }).then((result) => {
      if (latest.current === id && result.ok) setImpact({ deviceId: id, panel: result.data });
    });
  };

  const choices = device
    ? technicianChoices(options.technicians, device.category)
    : { eligible: [], hiddenBySkill: 0 };
  const technicianOptions = [
    { value: NO_TECHNICIAN, label: "Tanpa teknisi" },
    ...choices.eligible.map((tech) => ({
      value: tech.id,
      label: tech.name,
      description: tech.skill ? SKILL_LABEL[tech.skill] : undefined,
    })),
  ];
  const technicianHint = device
    ? [
        technicianCategoryHint(device.category),
        choices.hiddenBySkill > 0 ? hiddenTechniciansHint(choices.hiddenBySkill) : null,
      ]
        .filter(Boolean)
        .join(" ")
    : SELECT_DEVICE_FIRST_HINT;

  const changeDevice = (id: string) => {
    form.setValue("deviceId", id, {
      shouldDirty: true,
      shouldValidate: form.formState.submitCount > 0,
    });
    loadImpact(id);
    // Teknisi yang tidak cocok dengan kategori device baru dikosongkan (BR-12).
    const next = options.devices.find((d) => d.id === id);
    const tech = options.technicians.find((t) => t.id === form.getValues("technicianId"));
    if (tech && (!next || !technicianChoices([tech], next.category).eligible.length)) {
      form.setValue("technicianId", "", { shouldDirty: true });
    }
  };

  const itemsError = errors.items?.message ?? errors.items?.root?.message;

  const onSubmit = form.handleSubmit(() => {
    run(
      () => createCorrectiveWo(form.getValues()),
      (data) => {
        toast({ title: woSavedToast(data.number) });
        router.push(`/work-orders/${data.id}`);
      },
    );
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex max-w-form-max flex-col gap-6">
      <FormError message={error} />

      <FormField label="Judul" htmlFor="wo-title" error={errors.title?.message}>
        <Input
          id="wo-title"
          autoComplete="off"
          {...form.register("title")}
          {...errorProps("wo-title", errors.title?.message)}
        />
      </FormField>

      <div className="flex flex-col gap-3">
        <FormField
          label="Device"
          htmlFor="wo-device"
          error={errors.deviceId?.message}
          hint={options.hiddenDevices > 0 ? hiddenDevicesHint(options.hiddenDevices) : undefined}
        >
          <Combobox
            id="wo-device"
            options={options.devices.map((d) => ({
              value: d.id,
              label: d.name,
              description: d.location,
            }))}
            value={deviceId}
            onChange={changeDevice}
            onBlur={() => form.trigger("deviceId")}
            placeholder="Pilih device"
            searchPlaceholder="Cari device"
            invalid={!!errors.deviceId}
            aria-describedby={errors.deviceId ? "wo-device-error" : undefined}
          />
        </FormField>
        {device ? (
          impact?.deviceId === device.id ? (
            <ImpactPanel deviceName={device.name} panel={impact.panel} />
          ) : (
            <ImpactSkeleton />
          )
        ) : null}
      </div>

      <FormField label="Deskripsi masalah" htmlFor="wo-problem" error={errors.problem?.message}>
        <Textarea
          id="wo-problem"
          rows={4}
          maxLength={WO_TEXT_MAX}
          {...form.register("problem")}
          {...errorProps("wo-problem", errors.problem?.message)}
        />
      </FormField>

      <FormField label="Tenggat" htmlFor="wo-due" error={errors.due?.message}>
        <DateInput
          id="wo-due"
          min={today}
          {...form.register("due")}
          {...errorProps("wo-due", errors.due?.message)}
        />
      </FormField>

      <FormField
        label="Teknisi (opsional)"
        htmlFor="wo-technician"
        error={errors.technicianId?.message}
        hint={technicianHint}
      >
        <Controller
          control={form.control}
          name="technicianId"
          render={({ field }) => (
            <Combobox
              id="wo-technician"
              options={technicianOptions}
              value={field.value || NO_TECHNICIAN}
              onChange={(value) => field.onChange(value === NO_TECHNICIAN ? "" : value)}
              onBlur={field.onBlur}
              disabled={!device}
              placeholder="Tanpa teknisi"
              searchPlaceholder="Cari teknisi"
              invalid={!!errors.technicianId}
              aria-describedby={errors.technicianId ? "wo-technician-error" : undefined}
            />
          )}
        />
      </FormField>

      <section aria-labelledby="wo-checklist-editor" className="flex flex-col gap-3">
        <h2 id="wo-checklist-editor" className="text-body-strong text-ink">
          Checklist (opsional)
        </h2>
        <ChecklistEditor form={form} items={items} error={itemsError} errorId="wo-items-error" />
      </section>

      <div className="sticky bottom-(--spacing-bottom-nav-height) z-20 -mx-4 flex justify-end gap-2 border-t border-line bg-surface px-4 py-3 md:static md:mx-0 md:border-0 md:bg-transparent md:p-0">
        <Button
          type="button"
          variant="secondary"
          size="lg"
          className="flex-1 md:h-control-height md:flex-none md:px-3"
          disabled={pending}
          onClick={() => leave(returnHref)}
        >
          Batal
        </Button>
        <Button
          type="submit"
          size="lg"
          className="flex-1 md:h-control-height md:flex-none md:px-3"
          loading={pending}
        >
          Simpan work order
        </Button>
      </div>
      {dialog}
    </form>
  );
}
