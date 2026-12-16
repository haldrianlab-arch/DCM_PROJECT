"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import { FormDialog } from "@/components/sirama/form-dialog";
import { errorProps, useActionSubmit } from "@/components/sirama/use-action-submit";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useToast } from "@/components/ui/toast";
import { FUNCTION_CATEGORIES, type FunctionCategory } from "@/domain/enums";
import { deviceFunctionSchema, manufacturerSchema } from "@/domain/schemas/catalog";
import { FUNCTION_CATEGORY_LABEL } from "@/lib/labels";
import {
  createDeviceFunction,
  createManufacturer,
  updateDeviceFunction,
  updateManufacturer,
} from "@/server/actions/catalog";

/**
 * MOD-04 Manufacturer dan MOD-05 Device function (design.md §10, US-CAT-01). Satu form untuk
 * tambah dan ubah (design.md §6.2); skema Zod yang sama dipakai server action.
 */

export type ManufacturerTarget = { id: string; name: string; modelCount: number };
export type DeviceFunctionTarget = {
  id: string;
  name: string;
  category: FunctionCategory;
  deviceCount: number;
};

type DialogProps = { open: boolean; onOpenChange: (open: boolean) => void };

const CATEGORY_OPTIONS = FUNCTION_CATEGORIES.map((value) => ({
  value,
  label: FUNCTION_CATEGORY_LABEL[value],
}));

export function ManufacturerDialog({
  manufacturer,
  open,
  onOpenChange,
}: DialogProps & { manufacturer?: ManufacturerTarget }) {
  const toast = useToast();
  const form = useForm({
    resolver: zodResolver(manufacturerSchema),
    defaultValues: { name: manufacturer?.name ?? "" },
    mode: "onTouched",
  });
  const { error, pending, run } = useActionSubmit(form, (key) => key === "name");
  const nameError = form.formState.errors.name?.message;

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={manufacturer ? "Ubah manufacturer" : "Tambah manufacturer"}
      dirty={form.formState.isDirty}
      requireChange={!!manufacturer}
      pending={pending}
      error={error}
      submitLabel="Simpan manufacturer"
      onSubmit={form.handleSubmit((values) =>
        run<undefined | { id: string }>(
          () =>
            manufacturer
              ? updateManufacturer({ ...values, id: manufacturer.id })
              : createManufacturer(values),
          () => {
            onOpenChange(false);
            toast({ title: "Manufacturer tersimpan" });
          },
        ),
      )}
    >
      <FormField label="Nama" htmlFor="manufacturer-name" error={nameError}>
        <Input
          id="manufacturer-name"
          autoComplete="off"
          placeholder="Synology"
          {...form.register("name")}
          {...errorProps("manufacturer-name", nameError)}
        />
      </FormField>
    </FormDialog>
  );
}

export function DeviceFunctionDialog({
  deviceFunction,
  open,
  onOpenChange,
}: DialogProps & { deviceFunction?: DeviceFunctionTarget }) {
  const toast = useToast();
  const form = useForm({
    resolver: zodResolver(deviceFunctionSchema),
    // US-CAT-01 AC1: kategori wajib dipilih; tidak ada pilihan bawaan pada mode tambah.
    defaultValues: {
      name: deviceFunction?.name ?? "",
      category: deviceFunction?.category ?? ("" as FunctionCategory),
    },
    mode: "onTouched",
  });
  const { error, pending, run } = useActionSubmit(
    form,
    (key) => key === "name" || key === "category",
  );
  const errors = form.formState.errors;

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={deviceFunction ? "Ubah device function" : "Tambah device function"}
      dirty={form.formState.isDirty}
      requireChange={!!deviceFunction}
      pending={pending}
      error={error}
      submitLabel="Simpan device function"
      onSubmit={form.handleSubmit((values) =>
        run<undefined | { id: string }>(
          () =>
            deviceFunction
              ? updateDeviceFunction({ ...values, id: deviceFunction.id })
              : createDeviceFunction(values),
          () => {
            onOpenChange(false);
            toast({ title: "Device function tersimpan" });
          },
        ),
      )}
    >
      <FormField label="Nama" htmlFor="function-name" error={errors.name?.message}>
        <Input
          id="function-name"
          autoComplete="off"
          placeholder="Genset"
          {...form.register("name")}
          {...errorProps("function-name", errors.name?.message)}
        />
      </FormField>
      <FormField
        label="Kategori"
        htmlFor="function-category"
        error={errors.category?.message}
        hint="Menentukan teknisi yang dapat ditugaskan."
      >
        <Controller
          control={form.control}
          name="category"
          render={({ field }) => (
            <SegmentedControl
              id="function-category"
              label="Kategori"
              options={CATEGORY_OPTIONS}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              invalid={!!errors.category}
              aria-describedby={errors.category ? "function-category-error" : undefined}
            />
          )}
        />
      </FormField>
    </FormDialog>
  );
}
