"use client";

import { zodResolver } from "@hookform/resolvers/zod";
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
import { NumberInput } from "@/components/ui/number-input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useToast } from "@/components/ui/toast";
import type { ImpactPanelData } from "@/domain/chain-impact";
import { INTERVAL_UNITS, type IntervalUnit } from "@/domain/enums";
import {
  hiddenDevicesHint,
  hiddenTechniciansHint,
  NOT_ELIGIBLE_SUFFIX,
  PLAN_DEVICE_FIXED_HINT,
  PLAN_DUE_HINT,
  PLAN_TOAST,
  planDueLockedMessage,
  SELECT_DEVICE_FIRST_HINT,
  technicianCategoryHint,
  technicianNotEligibleMessage,
} from "@/domain/plan-messages";
import { checkPlanDue, technicianChoices } from "@/domain/plan-rules";
import { createPlanSchema, type PlanFormValues } from "@/domain/schemas/plans";
import { formatDate } from "@/lib/format";
import { SKILL_LABEL } from "@/lib/labels";
import { createPlan, getPlanDeviceImpact, updatePlan } from "@/server/actions/plans";
import type { PlanFormOptions } from "@/server/queries/plans";

const FIELDS = new Set([
  "title",
  "deviceId",
  "intervalValue",
  "intervalUnit",
  "nextDue",
  "defaultTechnicianId",
  "items",
]);

/** Satuan interval di KOM-09 (design.md HAL-17: Hari, Minggu, Bulan). */
const UNIT_OPTIONS: { value: IntervalUnit; label: string }[] = INTERVAL_UNITS.map((value) => ({
  value,
  label: { day: "Hari", week: "Minggu", month: "Bulan" }[value],
}));

const NO_TECHNICIAN = "none";

export type PlanFormPlan = {
  id: string;
  /** Tenggat tersimpan: tidak diubah = tidak diperiksa (keputusan PR 9, P3). */
  storedDue: string;
  /** WO terbuka: tenggat terkunci (P2). */
  openWo: string | null;
};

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

/**
 * HAL-17 Form maintenance plan (design.md §9, TPL-03; US-MP-01, US-IMP-02 AC3). Urutan: judul;
 * device (hanya Aktif/Maintenance) lalu KOM-36 panel dampak setelah device dipilih; interval;
 * tenggat; teknisi bawaan yang tersaring sesuai keahlian (BR-12); checklist (KOM-38). Mode
 * ubah: device tetap (P2), tenggat terkunci selama ada WO terbuka (P2). Server memeriksa ulang
 * semuanya.
 */
export function PlanForm({
  options,
  initial,
  initialImpact,
  today,
  plan,
  returnHref,
}: {
  options: PlanFormOptions;
  initial: PlanFormValues;
  /** Panel dampak device yang sudah terisi (mode ubah atau `?device=`). */
  initialImpact: ImpactPanelData | null;
  /** Hari ini WIB dari server (BR-13). */
  today: string;
  /** Mode ubah. */
  plan?: PlanFormPlan;
  /** Tujuan Batal: HAL-10 tab Maintenance, HAL-18, atau HAL-16. */
  returnHref: string;
}) {
  const router = useRouter();
  const toast = useToast();

  // Teknisi bawaan tersimpan yang sudah tidak memenuhi BR-12 (dinonaktifkan atau keahliannya
  // diganti) tetap tampil agar Admin sadar, tetapi tidak dapat disimpan lagi.
  const storedTechnician = plan
    ? options.technicians.find((tech) => tech.id === initial.defaultTechnicianId)
    : undefined;

  const schema = React.useMemo(
    () =>
      createPlanSchema.superRefine((values, ctx) => {
        const dueProblem = checkPlanDue({
          nextDue: values.nextDue,
          stored: plan?.storedDue ?? null,
          openWo: plan?.openWo ?? null,
          today,
        });
        if (dueProblem) ctx.addIssue({ code: "custom", path: ["nextDue"], message: dueProblem });
        const device = options.devices.find((d) => d.id === values.deviceId);
        const tech = options.technicians.find((t) => t.id === values.defaultTechnicianId);
        if (device && tech && !technicianChoices([tech], device.category).eligible.length) {
          ctx.addIssue({
            code: "custom",
            path: ["defaultTechnicianId"],
            message: technicianNotEligibleMessage(tech.name),
          });
        }
      }),
    [options, plan, today],
  );

  const form = useForm<PlanFormValues, unknown, unknown>({
    // Interval boleh kosong di form (belum diisi → "Isi interval."), jadi tipe isian form lebih
    // longgar daripada masukan skema; skema tetap yang memvalidasi.
    resolver: zodResolver(schema) as unknown as Resolver<PlanFormValues, unknown, unknown>,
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

  const [deviceId, technicianId] = useWatch({
    control: form.control,
    name: ["deviceId", "defaultTechnicianId"],
  });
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
    void getPlanDeviceImpact({ deviceId: id }).then((result) => {
      if (latest.current === id && result.ok) setImpact({ deviceId: id, panel: result.data });
    });
  };

  const choices = device
    ? technicianChoices(options.technicians, device.category)
    : { eligible: [], hiddenBySkill: 0 };
  const technicianOptions = [
    { value: NO_TECHNICIAN, label: "Tanpa teknisi bawaan" },
    ...choices.eligible.map((tech) => ({
      value: tech.id,
      label: tech.name,
      description: tech.skill ? SKILL_LABEL[tech.skill] : undefined,
    })),
    ...(storedTechnician &&
    technicianId === storedTechnician.id &&
    !choices.eligible.some((tech) => tech.id === storedTechnician.id)
      ? [{ value: storedTechnician.id, label: `${storedTechnician.name} ${NOT_ELIGIBLE_SUFFIX}` }]
      : []),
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
    const tech = options.technicians.find((t) => t.id === form.getValues("defaultTechnicianId"));
    if (tech && (!next || !technicianChoices([tech], next.category).eligible.length)) {
      form.setValue("defaultTechnicianId", "", { shouldDirty: true });
    }
  };

  const dueLocked = !!plan?.openWo;
  const itemsError = errors.items?.message ?? errors.items?.root?.message;

  const onSubmit = form.handleSubmit(() => {
    const values = form.getValues();
    run<{ id: string }>(
      () => (plan ? updatePlan({ ...values, id: plan.id }) : createPlan(values)),
      (data) => {
        toast({ title: PLAN_TOAST.saved });
        router.push(`/maintenance-plans/${data.id}`);
      },
    );
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex max-w-form-max flex-col gap-6">
      <FormError message={error} />

      <FormField label="Judul" htmlFor="plan-title" error={errors.title?.message}>
        <Input
          id="plan-title"
          autoComplete="off"
          {...form.register("title")}
          {...errorProps("plan-title", errors.title?.message)}
        />
      </FormField>

      <div className="flex flex-col gap-3">
        {plan ? (
          <div className="flex flex-col gap-1.5">
            <span className="text-body-strong text-ink">Device</span>
            <p className="sr-id text-body text-ink" data-testid="plan-device">
              {device?.name}
              {device ? <span className="text-ink-muted"> · {device.location}</span> : null}
            </p>
            <p className="text-small text-ink-muted">{PLAN_DEVICE_FIXED_HINT}</p>
          </div>
        ) : (
          <FormField
            label="Device"
            htmlFor="plan-device"
            error={errors.deviceId?.message}
            hint={options.hiddenDevices > 0 ? hiddenDevicesHint(options.hiddenDevices) : undefined}
          >
            <Combobox
              id="plan-device"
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
              aria-describedby={errors.deviceId ? "plan-device-error" : undefined}
            />
          </FormField>
        )}
        {device ? (
          impact?.deviceId === device.id ? (
            <ImpactPanel deviceName={device.name} panel={impact.panel} />
          ) : (
            <ImpactSkeleton />
          )
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <span id="plan-interval-label" className="text-body-strong text-ink">
          Interval
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <Controller
            control={form.control}
            name="intervalValue"
            render={({ field }) => (
              <NumberInput
                id="plan-interval"
                aria-labelledby="plan-interval-label"
                className="w-28"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                {...errorProps("plan-interval", errors.intervalValue?.message)}
              />
            )}
          />
          <Controller
            control={form.control}
            name="intervalUnit"
            render={({ field }) => (
              <SegmentedControl
                id="plan-interval-unit"
                label="Satuan interval"
                options={UNIT_OPTIONS}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                invalid={!!errors.intervalUnit}
              />
            )}
          />
        </div>
        {errors.intervalValue?.message || errors.intervalUnit?.message ? (
          <p id="plan-interval-error" className="text-small text-status-red-text" role="alert">
            {errors.intervalValue?.message ?? errors.intervalUnit?.message}
          </p>
        ) : null}
      </div>

      {dueLocked && plan?.openWo ? (
        // P2: tenggat ditampilkan sebagai teks tetap; BR-09 menghitungnya ulang saat WO ditutup.
        <div className="flex flex-col gap-1.5">
          <span className="text-body-strong text-ink">Tenggat berikutnya</span>
          <p className="text-body text-ink" data-testid="plan-due-locked">
            {formatDate(plan.storedDue)}
          </p>
          <p className="text-small text-ink-muted">{planDueLockedMessage(plan.openWo)}</p>
        </div>
      ) : (
        <FormField
          label={plan ? "Tenggat berikutnya" : "Tenggat pertama"}
          htmlFor="plan-due"
          error={errors.nextDue?.message}
          hint={PLAN_DUE_HINT}
        >
          <DateInput
            id="plan-due"
            min={today}
            {...form.register("nextDue")}
            {...errorProps("plan-due", errors.nextDue?.message)}
          />
        </FormField>
      )}

      <FormField
        label="Teknisi bawaan (opsional)"
        htmlFor="plan-technician"
        error={errors.defaultTechnicianId?.message}
        hint={technicianHint}
      >
        <Controller
          control={form.control}
          name="defaultTechnicianId"
          render={({ field }) => (
            <Combobox
              id="plan-technician"
              options={technicianOptions}
              value={field.value || NO_TECHNICIAN}
              onChange={(value) => field.onChange(value === NO_TECHNICIAN ? "" : value)}
              onBlur={field.onBlur}
              disabled={!device}
              placeholder="Tanpa teknisi bawaan"
              searchPlaceholder="Cari teknisi"
              invalid={!!errors.defaultTechnicianId}
              aria-describedby={errors.defaultTechnicianId ? "plan-technician-error" : undefined}
            />
          )}
        />
      </FormField>

      <section aria-labelledby="plan-checklist" className="flex flex-col gap-3">
        <h2 id="plan-checklist" className="text-body-strong text-ink">
          Checklist
        </h2>
        <ChecklistEditor form={form} items={items} error={itemsError} />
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
          // Mode ubah: nonaktif sampai ada isian yang berubah (design.md §6.2).
          disabled={!!plan && !form.formState.isDirty}
        >
          Simpan maintenance plan
        </Button>
      </div>
      {dialog}
    </form>
  );
}
