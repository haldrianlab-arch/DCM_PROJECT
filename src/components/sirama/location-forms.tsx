"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import * as React from "react";
import {
  Controller,
  useForm,
  useWatch,
  type FieldValues,
  type Path,
  type UseFormReturn,
} from "react-hook-form";

import { FormDialog } from "@/components/sirama/form-dialog";
import { Combobox } from "@/components/ui/combobox";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { useToast } from "@/components/ui/toast";
import { moveNotice, rackTooShortMessage } from "@/domain/location-messages";
import {
  RACK_HEIGHT_DEFAULT,
  rackSchema,
  roomSchema,
  siteSchema,
} from "@/domain/schemas/locations";
import type { ActionResult } from "@/server/actions/result";
import {
  createRack,
  createRoom,
  createSite,
  updateRack,
  updateRoom,
  updateSite,
} from "@/server/actions/locations";
import type { RoomOption, SiteOption } from "@/server/queries/locations";

/**
 * MOD-01 Site, MOD-02 Room, MOD-03 Rack (design.md §10, US-LOC-01, US-RAK-01, US-RAK-03).
 * Satu form untuk tambah dan ubah (design.md §6.2). Skema Zod yang sama dipakai server
 * action; hasil `{ ok: false, fieldErrors }` dari server ditampilkan di kolom yang sama.
 */

export type SiteTarget = { id: string; name: string };
export type RoomTarget = {
  id: string;
  name: string;
  siteId: string;
  rackCount: number;
  deviceCount: number;
};
export type RackTarget = {
  id: string;
  name: string;
  roomId: string;
  heightU: number;
  powerCapacityW: number | null;
  deviceCount: number;
  highestU: number | null;
};

type DialogProps = { open: boolean; onOpenChange: (open: boolean) => void };

/** Kirim isi form ke server action, lalu tampilkan pesan error di kolomnya. */
function useSubmit<T extends FieldValues>(
  form: Pick<UseFormReturn<T>, "setError">,
  fields: readonly Path<T>[],
) {
  const [error, setError] = React.useState<string>();
  const [pending, startTransition] = React.useTransition();

  const run = <R,>(action: () => Promise<ActionResult<R>>, onSuccess: (data: R) => void) => {
    setError(undefined);
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        onSuccess(result.data);
        return;
      }
      let shown = false;
      for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
        if ((fields as readonly string[]).includes(field)) {
          form.setError(field as Path<T>, { message }, { shouldFocus: !shown });
          shown = true;
        }
      }
      if (!shown) setError(result.message);
    });
  };

  return { error, pending, run };
}

const errorProps = (id: string, message?: string) =>
  message ? { "aria-invalid": true, "aria-describedby": `${id}-error` } : {};

// ---------------------------------------------------------------------------
// MOD-01 Site
// ---------------------------------------------------------------------------

export function SiteDialog({ site, open, onOpenChange }: DialogProps & { site?: SiteTarget }) {
  const toast = useToast();
  const form = useForm({
    resolver: zodResolver(siteSchema),
    defaultValues: { name: site?.name ?? "" },
    mode: "onTouched",
  });
  const { error, pending, run } = useSubmit(form, ["name"]);
  const nameError = form.formState.errors.name?.message;

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={site ? "Ubah site" : "Tambah site"}
      dirty={form.formState.isDirty}
      pending={pending}
      error={error}
      submitLabel="Simpan site"
      onSubmit={form.handleSubmit((values) =>
        run<undefined | { id: string }>(
          () => (site ? updateSite({ ...values, id: site.id }) : createSite(values)),
          () => {
            onOpenChange(false);
            toast({ title: "Site tersimpan" });
          },
        ),
      )}
    >
      <FormField label="Nama" htmlFor="site-name" error={nameError}>
        <Input
          id="site-name"
          autoComplete="off"
          placeholder="Kampus Utama"
          {...form.register("name")}
          {...errorProps("site-name", nameError)}
        />
      </FormField>
    </FormDialog>
  );
}

// ---------------------------------------------------------------------------
// MOD-02 Room
// ---------------------------------------------------------------------------

export function RoomDialog({
  room,
  siteId,
  sites,
  open,
  onOpenChange,
}: DialogProps & {
  room?: RoomTarget;
  /** Site terisi bila dibuka dari baris site; tetap bisa diganti. */
  siteId?: string;
  sites: SiteOption[];
}) {
  const toast = useToast();
  const form = useForm({
    resolver: zodResolver(roomSchema),
    defaultValues: { name: room?.name ?? "", siteId: room?.siteId ?? siteId ?? "" },
    mode: "onTouched",
  });
  const { error, pending, run } = useSubmit(form, ["name", "siteId"]);
  const errors = form.formState.errors;
  const selectedSite = useWatch({ control: form.control, name: "siteId" });
  const notice =
    room && selectedSite && selectedSite !== room.siteId
      ? moveNotice({ racks: room.rackCount, devices: room.deviceCount })
      : null;

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={room ? "Ubah room" : "Tambah room"}
      dirty={form.formState.isDirty}
      pending={pending}
      error={error}
      submitLabel="Simpan room"
      onSubmit={form.handleSubmit((values) =>
        run<undefined | { id: string }>(
          () => (room ? updateRoom({ ...values, id: room.id }) : createRoom(values)),
          () => {
            onOpenChange(false);
            toast({ title: "Room tersimpan" });
          },
        ),
      )}
    >
      <FormField label="Nama" htmlFor="room-name" error={errors.name?.message}>
        <Input
          id="room-name"
          autoComplete="off"
          placeholder="Ruang Server Gedung A"
          {...form.register("name")}
          {...errorProps("room-name", errors.name?.message)}
        />
      </FormField>
      <FormField
        label="Site"
        htmlFor="room-site"
        error={errors.siteId?.message}
        hint={notice ?? undefined}
      >
        <Controller
          control={form.control}
          name="siteId"
          render={({ field }) => (
            <Combobox
              id="room-site"
              options={sites.map((site) => ({ value: site.id, label: site.name }))}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              placeholder="Pilih site"
              searchPlaceholder="Cari site"
              invalid={!!errors.siteId}
              aria-describedby={errors.siteId ? "room-site-error" : undefined}
            />
          )}
        />
      </FormField>
    </FormDialog>
  );
}

// ---------------------------------------------------------------------------
// MOD-03 Rack
// ---------------------------------------------------------------------------

export function RackDialog({
  rack,
  roomId,
  rooms,
  open,
  onOpenChange,
  onSaved,
}: DialogProps & {
  rack?: RackTarget;
  /** Room terisi bila dibuka dari baris room; tetap bisa diganti. */
  roomId?: string;
  rooms: RoomOption[];
  onSaved?: () => void;
}) {
  const toast = useToast();
  // Mode ubah: tinggi tidak boleh di bawah U tertinggi yang terpakai, langsung di kolomnya.
  const schema = React.useMemo(() => {
    const highest = rack?.highestU ?? null;
    return rackSchema.superRefine((values, ctx) => {
      if (highest !== null && values.heightU < highest) {
        ctx.addIssue({ code: "custom", path: ["heightU"], message: rackTooShortMessage(highest) });
      }
    });
  }, [rack?.highestU]);
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: rack?.name ?? "",
      roomId: rack?.roomId ?? roomId ?? "",
      heightU: rack?.heightU ?? RACK_HEIGHT_DEFAULT,
      powerCapacityW: rack?.powerCapacityW ?? null,
    },
    mode: "onTouched",
  });
  const { error, pending, run } = useSubmit(form, ["name", "roomId", "heightU", "powerCapacityW"]);
  const errors = form.formState.errors;
  const selectedRoom = useWatch({ control: form.control, name: "roomId" });
  const notice =
    rack && selectedRoom && selectedRoom !== rack.roomId
      ? moveNotice({ devices: rack.deviceCount })
      : null;

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={rack ? "Ubah rack" : "Tambah rack"}
      dirty={form.formState.isDirty}
      pending={pending}
      error={error}
      submitLabel="Simpan rack"
      onSubmit={form.handleSubmit((values) =>
        run<undefined | { id: string }>(
          () => (rack ? updateRack({ ...values, id: rack.id }) : createRack(values)),
          (data) => {
            onOpenChange(false);
            onSaved?.();
            toast(
              data
                ? {
                    title: "Rack tersimpan",
                    action: { label: "Buka rack", href: `/racks/${data.id}` },
                  }
                : { title: "Rack tersimpan" },
            );
          },
        ),
      )}
    >
      <FormField label="Nama" htmlFor="rack-name" error={errors.name?.message}>
        <Input
          id="rack-name"
          autoComplete="off"
          placeholder="RK-A01"
          className="sr-id"
          {...form.register("name")}
          {...errorProps("rack-name", errors.name?.message)}
        />
      </FormField>
      <FormField
        label="Room"
        htmlFor="rack-room"
        error={errors.roomId?.message}
        hint={notice ?? undefined}
      >
        <Controller
          control={form.control}
          name="roomId"
          render={({ field }) => (
            <Combobox
              id="rack-room"
              options={rooms.map((room) => ({
                value: room.id,
                label: room.name,
                description: room.siteName,
              }))}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              placeholder="Pilih room"
              searchPlaceholder="Cari room"
              invalid={!!errors.roomId}
              aria-describedby={errors.roomId ? "rack-room-error" : undefined}
            />
          )}
        />
      </FormField>
      <FormField label="Tinggi" htmlFor="rack-height" error={errors.heightU?.message}>
        <Controller
          control={form.control}
          name="heightU"
          render={({ field }) => (
            <NumberInput
              id="rack-height"
              unit="U"
              value={field.value}
              onChange={(value) => field.onChange(value)}
              onBlur={field.onBlur}
              {...errorProps("rack-height", errors.heightU?.message)}
            />
          )}
        />
      </FormField>
      <FormField
        label="Kapasitas daya (opsional)"
        htmlFor="rack-capacity"
        error={errors.powerCapacityW?.message}
        hint="Dipakai untuk peringatan saat memasang device. Kosongkan bila tidak diketahui."
      >
        <Controller
          control={form.control}
          name="powerCapacityW"
          render={({ field }) => (
            <NumberInput
              id="rack-capacity"
              unit="W"
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              {...errorProps("rack-capacity", errors.powerCapacityW?.message)}
            />
          )}
        />
      </FormField>
    </FormDialog>
  );
}
