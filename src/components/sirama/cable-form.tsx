"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import * as React from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { PortPicker } from "@/components/sirama/port-picker";
import { errorProps, useActionSubmit } from "@/components/sirama/use-action-submit";
import { useUnsavedGuard } from "@/components/sirama/use-unsaved-guard";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { FormError, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useToast } from "@/components/ui/toast";
import { END_B_CLEARED_DEVICE_MESSAGE, END_B_CLEARED_KIND_MESSAGE } from "@/domain/cable-messages";
import { forcedCableType, portKindsMatch } from "@/domain/cable-rules";
import {
  CABLE_COLORS,
  CABLE_TYPES,
  type CableColor,
  type CableType,
  type PortKind,
} from "@/domain/enums";
import { cableSchema } from "@/domain/schemas/cables";
import { CABLE_COLOR_LABEL, CABLE_TYPE_LABEL } from "@/lib/labels";
import { createCable, updateCable } from "@/server/actions/cables";
import type { CableFormOptions } from "@/server/queries/cables";

/** Form = dua kolom device (hanya untuk memilih port) + isian skema cable. */
const formSchema = z
  .object({
    deviceAId: z.string().min(1, { error: "Pilih device." }),
    deviceBId: z.string().min(1, { error: "Pilih device." }),
  })
  .and(cableSchema);

export type CableFormState = {
  deviceAId: string;
  portAId: string;
  deviceBId: string;
  portBId: string;
  label: string;
  type: CableType;
  color: CableColor | null;
  lengthM: number | null;
};

const FIELDS = new Set(["portAId", "portBId", "label", "type", "color", "lengthM"]);
const NO_COLOR = "none";

/**
 * HAL-12 Form cable (design.md §9, TPL-03; US-CAB-01, US-CAB-02 AC1). Bagian Sambungan berisi
 * KOM-40 Ujung A dan Ujung B; bagian Atribut berisi label (disarankan otomatis, keputusan PR 7
 * P2), tipe (Power terkunci untuk port daya dan tidak tersedia untuk port data, P4), warna dari
 * daftar (P3), dan panjang. Tidak ada aksi lepas di form ini. Server memeriksa ulang semuanya.
 */
export function CableForm({
  options,
  initial,
  cableId,
  returnHref,
}: {
  options: CableFormOptions;
  initial: CableFormState;
  /** Mode ubah. */
  cableId?: string;
  /** Tujuan setelah Simpan atau Batal: detail device asal atau daftar cable (alur F3). */
  returnHref: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const form = useForm<CableFormState, unknown, unknown>({
    resolver: zodResolver(formSchema),
    defaultValues: initial,
    mode: "onTouched",
  });
  const { error, pending, run } = useActionSubmit(form, (key) => FIELDS.has(key));
  const { leave, dialog } = useUnsavedGuard(form.formState.isDirty && !pending);
  const [notice, setNotice] = React.useState<string | null>(null);
  const errors = form.formState.errors;

  const [deviceAId, portAId, deviceBId, portBId] = useWatch({
    control: form.control,
    name: ["deviceAId", "portAId", "deviceBId", "portBId"],
  });
  const findPort = (deviceId: string, portId: string) =>
    options.devices.find((d) => d.id === deviceId)?.ports.find((p) => p.id === portId);
  const portA = findPort(deviceAId, portAId);
  const portB = findPort(deviceBId, portBId);
  const kind: PortKind | undefined = portA?.kind ?? portB?.kind;
  const forced = kind ? forcedCableType(kind) : null;
  const typeOptions = CABLE_TYPES.filter((type) =>
    !kind ? true : forced ? type === forced : type !== "power",
  ).map((value) => ({ value, label: CABLE_TYPE_LABEL[value] }));

  const set = <K extends keyof CableFormState>(name: K, value: CableFormState[K]) =>
    form.setValue(name, value as never, {
      shouldDirty: true,
      // Setelah Simpan pertama, pesan kolom diperbarui setiap pilihan berubah.
      shouldValidate: form.formState.submitCount > 0,
    });

  /** Tipe mengikuti jenis port (US-CAB-01 AC8): Power untuk daya, Cat6 bila sebelumnya Power. */
  const syncType = (portKind: PortKind | undefined) => {
    if (!portKind) return;
    const current = form.getValues("type");
    const required = forcedCableType(portKind);
    if (required && current !== required) set("type", required);
    if (!required && current === "power") set("type", "cat6");
  };

  const changeDeviceA = (id: string) => {
    set("deviceAId", id);
    set("portAId", "");
    if (id && id === form.getValues("deviceBId")) {
      set("deviceBId", "");
      set("portBId", "");
      setNotice(END_B_CLEARED_DEVICE_MESSAGE);
    }
  };

  const changePortA = (id: string) => {
    set("portAId", id);
    const port = findPort(form.getValues("deviceAId"), id);
    const other = findPort(form.getValues("deviceBId"), form.getValues("portBId"));
    if (port && other && !portKindsMatch(port.kind, other.kind)) {
      set("portBId", "");
      setNotice(END_B_CLEARED_KIND_MESSAGE);
    }
    syncType(port?.kind);
  };

  const changeDeviceB = (id: string) => {
    set("deviceBId", id);
    set("portBId", "");
    setNotice(null);
  };

  const changePortB = (id: string) => {
    set("portBId", id);
    setNotice(null);
    if (!form.getValues("portAId")) syncType(findPort(form.getValues("deviceBId"), id)?.kind);
  };

  const onSubmit = form.handleSubmit(() => {
    const values = form.getValues();
    const input = {
      portAId: values.portAId,
      portBId: values.portBId,
      label: values.label,
      type: values.type,
      color: values.color,
      lengthM: values.lengthM,
    };
    run<{ id: string }>(
      () => (cableId ? updateCable({ ...input, id: cableId }) : createCable(input)),
      () => {
        toast({ title: "Cable tersimpan" });
        router.push(returnHref);
      },
    );
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex max-w-form-max flex-col gap-8">
      <FormError message={error} />

      <section aria-labelledby="cable-connection" className="flex flex-col gap-4">
        <h2 id="cable-connection" className="text-section-title text-ink">
          Sambungan
        </h2>
        <div className="grid gap-8 md:grid-cols-2 md:gap-6">
          <PortPicker
            side="A"
            devices={options.devices}
            deviceId={deviceAId}
            portId={portAId}
            onDeviceChange={changeDeviceA}
            onPortChange={changePortA}
            deviceError={errors.deviceAId?.message}
            portError={errors.portAId?.message}
          />
          <PortPicker
            side="B"
            devices={options.devices}
            deviceId={deviceBId}
            portId={portBId}
            onDeviceChange={changeDeviceB}
            onPortChange={changePortB}
            excludeDeviceId={deviceAId || undefined}
            matchKind={portA?.kind ?? null}
            deviceError={errors.deviceBId?.message}
            portError={errors.portBId?.message}
            notice={notice}
          />
        </div>
      </section>

      <section aria-labelledby="cable-attributes" className="flex flex-col gap-4">
        <h2 id="cable-attributes" className="text-section-title text-ink">
          Atribut
        </h2>
        <FormField
          label="Label"
          htmlFor="cable-label"
          error={errors.label?.message}
          className="md:w-1/2 md:pr-3"
        >
          <Input
            id="cable-label"
            autoComplete="off"
            className="sr-id"
            {...form.register("label")}
            {...errorProps("cable-label", errors.label?.message)}
          />
        </FormField>
        <FormField
          label="Tipe"
          htmlFor="cable-type"
          error={errors.type?.message}
          hint={forced ? "Kedua ujung port daya, jadi tipe cable Power." : undefined}
        >
          <Controller
            control={form.control}
            name="type"
            render={({ field }) => (
              <SegmentedControl
                id="cable-type"
                label="Tipe"
                options={typeOptions}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                disabled={!!forced}
                className="md:self-start"
                invalid={!!errors.type}
                aria-describedby={errors.type ? "cable-type-error" : undefined}
              />
            )}
          />
        </FormField>
        <div className="grid gap-4 md:grid-cols-2 md:gap-6">
          <FormField label="Warna (opsional)" htmlFor="cable-color" error={errors.color?.message}>
            <Controller
              control={form.control}
              name="color"
              render={({ field }) => (
                <Combobox
                  id="cable-color"
                  options={[
                    { value: NO_COLOR, label: "Tanpa warna" },
                    ...CABLE_COLORS.map((color) => ({
                      value: color,
                      label: CABLE_COLOR_LABEL[color],
                    })),
                  ]}
                  value={field.value ?? NO_COLOR}
                  onChange={(value) =>
                    field.onChange(value === NO_COLOR ? null : (value as CableColor))
                  }
                  onBlur={field.onBlur}
                  placeholder="Pilih warna"
                  searchPlaceholder="Cari warna"
                  invalid={!!errors.color}
                />
              )}
            />
          </FormField>
          <FormField
            label="Panjang (opsional)"
            htmlFor="cable-length"
            error={errors.lengthM?.message}
          >
            <Controller
              control={form.control}
              name="lengthM"
              render={({ field }) => (
                <NumberInput
                  id="cable-length"
                  unit="m"
                  decimal
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  {...errorProps("cable-length", errors.lengthM?.message)}
                />
              )}
            />
          </FormField>
        </div>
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
          disabled={!!cableId && !form.formState.isDirty}
        >
          Simpan cable
        </Button>
      </div>
      {dialog}
    </form>
  );
}
