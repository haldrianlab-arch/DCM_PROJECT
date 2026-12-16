"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDown, CircleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

import { ConfirmDialog } from "@/components/sirama/confirm-dialog";
import { RackElevation } from "@/components/sirama/rack-elevation";
import { errorProps, useActionSubmit } from "@/components/sirama/use-action-submit";
import { useUnsavedGuard } from "@/components/sirama/use-unsaved-guard";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { DateInput } from "@/components/ui/date-input";
import { FormError, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useToast } from "@/components/ui/toast";
import {
  faceFieldText,
  leaveServiceConfirmLabel,
  leaveServiceDescription,
  leaveServiceTitle,
  leaveServiceToast,
  MAINTENANCE_STATUS_TEXT,
  MODEL_LOCKED_NOTE,
  placementProblemMessage,
  powerChangeText,
  powerOverCapacityText,
  ZERO_U_NOTE,
  type LeaveServiceImpact,
  type LeaveTarget,
} from "@/domain/device-messages";
import {
  hasPlacement,
  missingPlacementFields,
  needsLeaveConfirmation,
  normalizePlacement,
  powerAfterPlacement,
} from "@/domain/device-rules";
import type { DeviceStatus, RackFace } from "@/domain/enums";
import { checkPlacement } from "@/domain/rack-placement";
import { deviceSchema, type DeviceFormValues } from "@/domain/schemas/devices";
import { formatWatt } from "@/lib/format";
import { DEVICE_STATUS_LABEL, RACK_FACE_LABEL } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { createDevice, updateDevice } from "@/server/actions/devices";
import type { DeviceFormOptions } from "@/server/queries/devices";

const FIELDS = new Set<string>([
  "name",
  "modelId",
  "functionId",
  "serial",
  "status",
  "roomId",
  "rackId",
  "face",
  "positionU",
  "purchaseDate",
  "vendor",
  "warrantyEnd",
]);

/** Pilihan rack "Tanpa rack (berdiri di lantai room)" (design.md HAL-09). */
const NO_RACK = "none";

const STATUS_OPTIONS = (["stock", "active", "retired"] as const).map((value) => ({
  value,
  label: DEVICE_STATUS_LABEL[value],
}));
const FACE_OPTIONS = (["front", "rear"] as const).map((value) => ({
  value,
  label: RACK_FACE_LABEL[value],
}));

export type EditedDevice = {
  id: string;
  name: string;
  storedStatus: DeviceStatus;
  /** Ada WO Dikerjakan: status tampil sebagai teks tetap (BR-16). */
  maintenance: boolean;
  modelLabel: string;
  /** Dampak bila dipindah ke Stok atau Pensiun (MOD-06, data nyata dari server). */
  impact: LeaveServiceImpact;
};

/**
 * HAL-09 Form device (design.md §9, TPL-03; US-DEV-01 s.d. US-DEV-03, US-RAK-03 AC2):
 * Identitas, Penempatan (hanya bila Aktif), dan Pembelian & garansi.
 *
 * Pratinjau posisi (keputusan PR 6, P6): elevation rack dua sisi (KOM-32) di kolom kanan,
 * tetap terlihat saat halaman digulir; di HP di bawah kolom posisi, dibuka lewat tombol
 * "Lihat isi rack". Klik slot kosong mengisi sisi dan posisi. Slot sasaran dihitung di
 * browser dengan `checkPlacement` yang sama dengan server setiap kali model, rack, sisi,
 * atau posisi berubah; server tetap memeriksa ulang di dalam transaksi. Mengubah status dari
 * Aktif ke Stok atau Pensiun memunculkan MOD-06 dengan dampak nyata sebelum disimpan.
 */
export function DeviceForm({
  options,
  initial,
  device,
  cancelHref,
}: {
  options: DeviceFormOptions;
  initial: DeviceFormValues;
  /** Mode ubah. */
  device?: EditedDevice;
  /** Tujuan tombol Batal (detail device, daftar, atau rack asal slot). */
  cancelHref: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const form = useForm<DeviceFormValues, unknown, unknown>({
    resolver: zodResolver(deviceSchema),
    defaultValues: initial,
    mode: "onTouched",
  });
  const { error, pending, run } = useActionSubmit(form, (key) => FIELDS.has(key));
  const { leave, dialog } = useUnsavedGuard(form.formState.isDirty && !pending);
  const [confirm, setConfirm] = React.useState<{
    to: LeaveTarget;
    values: DeviceFormValues;
  } | null>(null);
  const errors = form.formState.errors;
  const [showRack, setShowRack] = React.useState(false);
  const rackScroll = React.useRef<HTMLDivElement>(null);

  const [status, modelId, roomId, rackId, face, positionU, name] = useWatch({
    control: form.control,
    name: ["status", "modelId", "roomId", "rackId", "face", "positionU", "name"],
  });
  const model = options.models.find((m) => m.id === modelId);
  const rack = options.racks.find((r) => r.id === rackId);
  const roomRacks = options.racks.filter((r) => r.roomId === roomId);
  const zeroU = !!model && model.heightU <= 0;
  const placed = hasPlacement(status);

  // Device lain di rack (device yang sedang diubah tidak dihitung, US-DEV-02 AC9).
  const residents = (rack?.residents ?? []).filter((r) => r.deviceId !== device?.id);
  const placement = React.useMemo(() => {
    if (!rack || !model || zeroU || !face || positionU === null || positionU === undefined) {
      return null;
    }
    const others = residents.flatMap((r) =>
      r.positionU !== null && r.face !== null && r.heightU > 0
        ? [{ ...r, positionU: r.positionU, face: r.face }]
        : [],
    );
    const candidate = { positionU, face, heightU: model.heightU, fullDepth: model.fullDepth };
    const check = checkPlacement(rack.heightU, candidate, others);
    if (check.ok) return { problem: null, positionU };
    const names = new Map(residents.map((r) => [r.deviceId, r.name]));
    return {
      positionU,
      problem: placementProblemMessage(check.reason, {
        positionU,
        heightU: model.heightU,
        rackHeightU: rack.heightU,
        collidingNames: check.withDeviceIds.map((id) => names.get(id) ?? id).sort(),
      }),
    };
  }, [rack, model, zeroU, face, positionU, residents]);
  const power =
    rack && model
      ? powerAfterPlacement(residents, { maxPowerW: model.maxPowerW }, rack.powerCapacityW)
      : null;

  const preview =
    placement && model && face
      ? {
          positionU: placement.positionU,
          heightU: model.heightU,
          fullDepth: model.fullDepth,
          face: face as RackFace,
          problem: !!placement.problem,
          label: name?.trim() || "Device baru",
        }
      : null;
  const faceText = faceFieldText(model ? model.fullDepth : null);

  // Gulir elevation di kolom kanan agar slot sasaran terlihat (rack 42U lebih tinggi dari layar).
  React.useEffect(() => {
    const box = rackScroll.current;
    const target = box?.querySelector<HTMLElement>('[data-testid="elevation-target"]');
    if (!box || !target || box.scrollHeight <= box.clientHeight) return;
    const outer = box.getBoundingClientRect();
    const inner = target.getBoundingClientRect();
    if (inner.top >= outer.top && inner.bottom <= outer.bottom) return;
    box.scrollTop += inner.top - outer.top - (outer.height - inner.height) / 2;
  }, [preview?.positionU, preview?.face, preview?.heightU, rack?.id]);

  const selectSlot = (slotFace: RackFace, unit: number) => {
    form.setValue("face", slotFace, { shouldDirty: true, shouldValidate: true });
    form.setValue("positionU", unit, { shouldDirty: true, shouldValidate: true });
  };

  const save = (values: DeviceFormValues, leaving?: LeaveTarget) =>
    run<{ id: string }>(
      () => (device ? updateDevice({ ...values, id: device.id }) : createDevice(values)),
      (data) => {
        toast({ title: leaving ? leaveServiceToast(leaving) : "Device tersimpan" });
        router.push(`/devices/${data.id}`);
      },
    );

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Kolom yang tersembunyi dikosongkan dulu (BR-05; 0U dan tanpa rack tanpa sisi dan U).
    const current = form.getValues();
    const tidy = normalizePlacement(
      current.status,
      {
        roomId: current.roomId ?? null,
        rackId: current.rackId ?? null,
        face: (current.face as RackFace | null) ?? null,
        positionU: current.positionU ?? null,
      },
      model?.heightU ?? 1,
    );
    for (const [key, value] of Object.entries(tidy)) {
      if (current[key as keyof typeof tidy] !== value) {
        form.setValue(key as keyof typeof tidy, value);
      }
    }
    void form.handleSubmit(() => {
      const values = form.getValues();
      const missing = missingPlacementFields(values.status, tidy, model?.heightU ?? 1);
      if (placement?.problem && !missing.positionU) missing.positionU = placement.problem;
      const first = Object.keys(missing);
      if (first.length > 0) {
        first.forEach((key, i) =>
          form.setError(
            key as "face" | "positionU",
            { message: missing[key] },
            { shouldFocus: i === 0 },
          ),
        );
        return;
      }
      if (device && needsLeaveConfirmation(device.storedStatus, values.status)) {
        setConfirm({ to: values.status as LeaveTarget, values });
        return;
      }
      save(values);
    })(event);
  };

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="grid gap-8 lg:grid-cols-[minmax(0,var(--spacing-form-max))_auto] lg:grid-rows-[auto_auto_auto_1fr]"
    >
      <div className="flex flex-col gap-8 lg:col-start-1">
        <FormError message={error} />

        <section aria-labelledby="device-identity" className="flex flex-col gap-4">
          <h2 id="device-identity" className="text-section-title text-ink">
            Identitas
          </h2>
          <FormField label="Nama" htmlFor="device-name" error={errors.name?.message}>
            <Input
              id="device-name"
              autoComplete="off"
              placeholder="srv-web-01"
              {...form.register("name")}
              {...errorProps("device-name", errors.name?.message)}
            />
          </FormField>
          {device ? (
            <div className="flex flex-col gap-1.5" data-testid="device-model-locked">
              <p className="text-body-strong text-ink">Model</p>
              <p className="sr-id text-body text-ink">{device.modelLabel}</p>
              <p className="text-small text-ink-muted">{MODEL_LOCKED_NOTE}</p>
            </div>
          ) : (
            <FormField label="Model" htmlFor="device-model" error={errors.modelId?.message}>
              <Controller
                control={form.control}
                name="modelId"
                render={({ field }) => (
                  <Combobox
                    id="device-model"
                    options={options.models.map((m) => ({
                      value: m.id,
                      label: m.label,
                      description: m.heightU <= 0 ? "0U" : `${m.heightU}U`,
                    }))}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    placeholder="Pilih model"
                    searchPlaceholder="Cari model"
                    invalid={!!errors.modelId}
                    aria-describedby={errors.modelId ? "device-model-error" : undefined}
                  />
                )}
              />
            </FormField>
          )}
          <FormField
            label="Device function"
            htmlFor="device-function"
            error={errors.functionId?.message}
          >
            <Controller
              control={form.control}
              name="functionId"
              render={({ field }) => (
                <Combobox
                  id="device-function"
                  options={options.functions.map((f) => ({ value: f.id, label: f.name }))}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="Pilih device function"
                  searchPlaceholder="Cari device function"
                  invalid={!!errors.functionId}
                  aria-describedby={errors.functionId ? "device-function-error" : undefined}
                />
              )}
            />
          </FormField>
          <FormField
            label="Serial number (opsional)"
            htmlFor="device-serial"
            error={errors.serial?.message}
          >
            <Input
              id="device-serial"
              autoComplete="off"
              {...form.register("serial")}
              {...errorProps("device-serial", errors.serial?.message)}
            />
          </FormField>
          {device?.maintenance ? (
            <div className="flex flex-col gap-1.5" data-testid="device-status-locked">
              <p className="text-body-strong text-ink">Status</p>
              <p className="text-body text-ink">{MAINTENANCE_STATUS_TEXT}</p>
              {errors.status?.message ? (
                <p className="flex items-center gap-1 text-small text-status-red-text" role="alert">
                  <CircleAlert className="size-icon-inline shrink-0" aria-hidden />
                  {errors.status.message}
                </p>
              ) : null}
            </div>
          ) : (
            <FormField label="Status" htmlFor="device-status" error={errors.status?.message}>
              <Controller
                control={form.control}
                name="status"
                render={({ field }) => (
                  <SegmentedControl
                    id="device-status"
                    label="Status"
                    options={STATUS_OPTIONS}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    invalid={!!errors.status}
                  />
                )}
              />
            </FormField>
          )}
        </section>
      </div>

      {placed ? (
        <section aria-labelledby="device-placement" className="flex flex-col gap-4 lg:col-start-1">
          <h2 id="device-placement" className="text-section-title text-ink">
            Penempatan
          </h2>
          <div className="flex min-w-0 flex-col gap-4">
            <FormField label="Room" htmlFor="device-room" error={errors.roomId?.message}>
              <Controller
                control={form.control}
                name="roomId"
                render={({ field }) => (
                  <Combobox
                    id="device-room"
                    options={options.rooms.map((r) => ({
                      value: r.id,
                      label: r.name,
                      description: r.siteName,
                    }))}
                    value={field.value}
                    onChange={(value) => {
                      field.onChange(value);
                      const current = options.racks.find((r) => r.id === form.getValues("rackId"));
                      if (current && current.roomId !== value) {
                        form.setValue("rackId", null, { shouldDirty: true });
                      }
                    }}
                    onBlur={field.onBlur}
                    placeholder="Pilih room"
                    searchPlaceholder="Cari room"
                    invalid={!!errors.roomId}
                    aria-describedby={errors.roomId ? "device-room-error" : undefined}
                  />
                )}
              />
            </FormField>
            <FormField label="Rack (opsional)" htmlFor="device-rack" error={errors.rackId?.message}>
              <Controller
                control={form.control}
                name="rackId"
                render={({ field }) => (
                  <Combobox
                    id="device-rack"
                    options={[
                      { value: NO_RACK, label: "Tanpa rack (berdiri di lantai room)" },
                      ...roomRacks.map((r) => ({
                        value: r.id,
                        label: r.name,
                        description: `${r.heightU}U`,
                      })),
                    ]}
                    value={field.value ?? NO_RACK}
                    onChange={(value) => field.onChange(value === NO_RACK ? null : value)}
                    onBlur={field.onBlur}
                    placeholder="Pilih rack"
                    searchPlaceholder="Cari rack"
                    disabled={!roomId}
                    invalid={!!errors.rackId}
                    aria-describedby={errors.rackId ? "device-rack-error" : undefined}
                  />
                )}
              />
            </FormField>
            {rack && zeroU ? <p className="text-small text-ink-muted">{ZERO_U_NOTE}</p> : null}
            {rack && !zeroU ? (
              <div className="grid gap-4 md:grid-cols-2">
                <FormField
                  label={faceText.label}
                  htmlFor="device-face"
                  error={errors.face?.message}
                  hint={faceText.hint}
                >
                  <Controller
                    control={form.control}
                    name="face"
                    render={({ field }) => (
                      <SegmentedControl
                        id="device-face"
                        label={faceText.label}
                        options={FACE_OPTIONS}
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        invalid={!!errors.face}
                        aria-describedby={errors.face ? "device-face-error" : undefined}
                      />
                    )}
                  />
                </FormField>
                <FormField
                  label="Posisi U"
                  htmlFor="device-position"
                  error={errors.positionU?.message}
                >
                  <Controller
                    control={form.control}
                    name="positionU"
                    render={({ field }) => (
                      <Combobox
                        id="device-position"
                        options={Array.from({ length: rack.heightU }, (_, i) => {
                          const u = rack.heightU - i;
                          return { value: String(u), label: `U${u}` };
                        })}
                        value={
                          field.value === null || field.value === undefined
                            ? ""
                            : String(field.value)
                        }
                        onChange={(value) => field.onChange(Number(value))}
                        onBlur={field.onBlur}
                        placeholder="Pilih posisi U"
                        searchPlaceholder="Cari U"
                        invalid={!!errors.positionU}
                        aria-describedby={errors.positionU ? "device-position-error" : undefined}
                      />
                    )}
                  />
                </FormField>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {placed && rack ? (
        <aside
          aria-labelledby="device-rack-preview"
          data-testid="rack-preview"
          className="flex min-w-0 flex-col gap-3 rounded-card border border-line bg-surface p-4 lg:sticky lg:top-[calc(var(--spacing-header-height)+var(--spacing)*6)] lg:col-start-2 lg:row-span-4 lg:row-start-1 lg:max-h-[calc(100dvh-var(--spacing-header-height)-var(--spacing)*12)] lg:self-start"
        >
          <h2 id="device-rack-preview" className="text-body-strong text-ink">
            Isi rack <span className="sr-id">{rack.name}</span>
            <span className="text-ink-muted"> · {rack.heightU}U</span>
          </h2>
          {placement?.problem ? (
            <p
              className="flex items-start gap-1 text-small text-status-red-text"
              data-testid="placement-problem"
            >
              <CircleAlert className="mt-px size-icon-inline shrink-0" aria-hidden />
              {placement.problem}
            </p>
          ) : null}
          {power ? (
            <p className="text-small text-ink-muted" data-testid="power-preview">
              {powerChangeText(
                formatWatt(power.beforeW),
                formatWatt(power.afterW),
                rack.powerCapacityW !== null,
              )}
            </p>
          ) : null}
          {power?.capacity?.over && rack.powerCapacityW !== null ? (
            <Notice variant="warning">
              {powerOverCapacityText(formatWatt(power.afterW), formatWatt(rack.powerCapacityW))}
            </Notice>
          ) : null}
          <Button
            type="button"
            variant="secondary"
            className="lg:hidden"
            aria-expanded={showRack}
            aria-controls="device-rack-elevation"
            onClick={() => setShowRack((open) => !open)}
          >
            <ChevronDown
              aria-hidden
              className={cn("transition-transform", showRack && "rotate-180")}
            />
            {showRack ? "Sembunyikan isi rack" : "Lihat isi rack"}
          </Button>
          <div
            id="device-rack-elevation"
            ref={rackScroll}
            className={cn(
              showRack ? "block" : "hidden",
              "min-h-0 lg:block lg:flex-1 lg:overflow-y-auto",
            )}
          >
            <RackElevation
              rackId={rack.id}
              heightU={rack.heightU}
              devices={residents.map((r) => ({ ...r, id: r.deviceId }))}
              onSelectSlot={zeroU ? undefined : selectSlot}
              preview={preview}
            />
          </div>
        </aside>
      ) : null}

      <section aria-labelledby="device-purchase" className="flex flex-col gap-4 lg:col-start-1">
        <div className="flex flex-col gap-1">
          <h2 id="device-purchase" className="text-section-title text-ink">
            Pembelian &amp; garansi
          </h2>
          <p className="text-small text-ink-muted">
            Boleh dikosongkan bila data pembelian tidak tersedia.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            label="Tanggal beli"
            htmlFor="device-purchase-date"
            error={errors.purchaseDate?.message}
          >
            <DateInput
              id="device-purchase-date"
              {...form.register("purchaseDate")}
              {...errorProps("device-purchase-date", errors.purchaseDate?.message)}
            />
          </FormField>
          <FormField
            label="Akhir garansi"
            htmlFor="device-warranty-end"
            error={errors.warrantyEnd?.message}
          >
            <DateInput
              id="device-warranty-end"
              {...form.register("warrantyEnd")}
              {...errorProps("device-warranty-end", errors.warrantyEnd?.message)}
            />
          </FormField>
        </div>
        <FormField label="Vendor" htmlFor="device-vendor" error={errors.vendor?.message}>
          <Input
            id="device-vendor"
            autoComplete="off"
            {...form.register("vendor")}
            {...errorProps("device-vendor", errors.vendor?.message)}
          />
        </FormField>
      </section>

      <div className="sticky bottom-(--spacing-bottom-nav-height) z-20 -mx-4 flex justify-end gap-2 self-start border-t border-line bg-surface px-4 py-3 md:static md:mx-0 md:border-0 md:bg-transparent md:p-0 lg:col-start-1">
        <Button
          type="button"
          variant="secondary"
          size="lg"
          className="flex-1 md:h-control-height md:flex-none md:px-3"
          disabled={pending}
          onClick={() => leave(cancelHref)}
        >
          Batal
        </Button>
        <Button
          type="submit"
          size="lg"
          className="flex-1 md:h-control-height md:flex-none md:px-3"
          loading={pending}
          // Mode ubah: nonaktif sampai ada isian yang berubah (design.md §6.2).
          disabled={!!device && !form.formState.isDirty}
        >
          Simpan device
        </Button>
      </div>
      {dialog}
      {device && confirm ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setConfirm(null)}
          variant="danger"
          title={leaveServiceTitle(name || device.name, confirm.to)}
          description={leaveServiceDescription(device.impact)}
          confirmLabel={leaveServiceConfirmLabel(confirm.to)}
          onConfirm={() => {
            const { values, to } = confirm;
            setConfirm(null);
            save(values, to);
          }}
        />
      ) : null}
    </form>
  );
}
