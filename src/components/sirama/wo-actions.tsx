"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Ban, UserRoundPlus } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import * as React from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { FormDialog } from "@/components/sirama/form-dialog";
import { errorProps, useActionSubmit } from "@/components/sirama/use-action-submit";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { FormField } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import type { FunctionCategory, WoStatus } from "@/domain/enums";
import { hiddenTechniciansHint, technicianCategoryHint } from "@/domain/plan-messages";
import { technicianChoices } from "@/domain/plan-rules";
import { WO_TEXT_MAX } from "@/domain/schemas/work-orders";
import {
  assignTechnicianTitle,
  cancelWoDescription,
  cancelWoTitle,
  noEligibleTechniciansMessage,
  WO_TOAST,
} from "@/domain/work-order-messages";
import { canAssign, canCancel } from "@/domain/work-order-rules";
import { SKILL_LABEL } from "@/lib/labels";
import { assignTechnician, cancelWo } from "@/server/actions/work-orders";
import type { TechnicianOption } from "@/server/queries/work-orders";

type WoHeaderInfo = {
  id: string;
  number: string;
  status: WoStatus;
  technicianId: string | null;
  deviceCategory: FunctionCategory;
};

/**
 * Aksi Admin di header HAL-15 (design.md HAL-15): "Ganti teknisi" (MOD-08) dan "Batalkan"
 * (MOD-07), hanya untuk WO Terjadwal atau Dikerjakan. Halaman hanya merender komponen ini untuk
 * Admin; server memeriksa ulang.
 */
export function WoAdminActions({
  wo,
  technicians,
  cancelImpact,
}: {
  wo: WoHeaderInfo;
  technicians: TechnicianOption[];
  cancelImpact: Parameters<typeof cancelWoDescription>[0];
}) {
  const [dialog, setDialog] = React.useState<"assign" | "cancel" | null>(null);
  if (!canAssign(wo.status) && !canCancel(wo.status)) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {canAssign(wo.status) && wo.technicianId ? (
        <Button variant="secondary" onClick={() => setDialog("assign")}>
          <UserRoundPlus aria-hidden />
          Ganti teknisi
        </Button>
      ) : null}
      {canCancel(wo.status) ? (
        <Button variant="secondary" onClick={() => setDialog("cancel")}>
          <Ban aria-hidden />
          Batalkan
        </Button>
      ) : null}
      <AssignTechnicianDialog
        wo={wo}
        technicians={technicians}
        open={dialog === "assign"}
        onOpenChange={(open) => setDialog(open ? "assign" : null)}
      />
      <CancelWoDialog
        wo={wo}
        impact={cancelImpact}
        open={dialog === "cancel"}
        onOpenChange={(open) => setDialog(open ? "cancel" : null)}
      />
    </div>
  );
}

/**
 * Tombol "Tugaskan teknisi" di pemberitahuan "Belum ada teknisi" HAL-15 (Admin). `initialOpen`:
 * dibuka dari notifikasi WO tanpa teknisi (HAL-05), MOD-08 langsung terbuka; saat ditutup,
 * parameter `?tugaskan=1` dihapus dari URL agar tidak terbuka lagi ketika halaman dimuat ulang.
 */
export function AssignTechnicianButton({
  wo,
  technicians,
  initialOpen = false,
}: {
  wo: WoHeaderInfo;
  technicians: TechnicianOption[];
  initialOpen?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpenState] = React.useState(initialOpen);
  const setOpen = (next: boolean) => {
    setOpenState(next);
    if (!next && initialOpen) router.replace(pathname, { scroll: false });
  };
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <UserRoundPlus aria-hidden />
        Tugaskan teknisi
      </Button>
      <AssignTechnicianDialog
        wo={wo}
        technicians={technicians}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}

const assignFormSchema = z.object({ technicianId: z.string().min(1, "Pilih teknisi.") });

/**
 * MOD-08 Tugaskan atau ganti teknisi (US-WO-03 AC1-AC3): hanya teknisi aktif dengan keahlian
 * cocok (BR-12), keterangan kategori device di bawah kolom. Teknisi yang sedang ditugaskan
 * tidak ditawarkan. Teknisi baru menerima notifikasi (PR 10, P3).
 */
function AssignTechnicianDialog({
  wo,
  technicians,
  open,
  onOpenChange,
}: {
  wo: WoHeaderInfo;
  technicians: TechnicianOption[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const form = useForm({
    resolver: zodResolver(assignFormSchema),
    defaultValues: { technicianId: "" },
  });
  const { error, pending, run } = useActionSubmit(form, (key) => key === "technicianId");
  const technicianId = useWatch({ control: form.control, name: "technicianId" });

  React.useEffect(() => {
    if (!open) form.reset({ technicianId: "" });
  }, [open, form]);

  const choices = technicianChoices(technicians, wo.deviceCategory);
  const options = choices.eligible
    .filter((tech) => tech.id !== wo.technicianId)
    .map((tech) => ({
      value: tech.id,
      label: tech.name,
      description: tech.skill ? SKILL_LABEL[tech.skill] : undefined,
    }));
  const hint = [
    technicianCategoryHint(wo.deviceCategory),
    choices.hiddenBySkill > 0 ? hiddenTechniciansHint(choices.hiddenBySkill) : null,
  ]
    .filter(Boolean)
    .join(" ");
  const fieldError = form.formState.errors.technicianId?.message;
  const hasTechnician = wo.technicianId !== null;

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={assignTechnicianTitle(wo.number, hasTechnician)}
      dirty={technicianId !== ""}
      pending={pending}
      error={error}
      submitLabel="Simpan"
      requireChange
      onSubmit={form.handleSubmit((values) =>
        run(
          () => assignTechnician({ id: wo.id, technicianId: values.technicianId }),
          (data) => {
            onOpenChange(false);
            toast({ title: data.reassigned ? WO_TOAST.reassigned : WO_TOAST.assigned });
            router.refresh();
          },
        ),
      )}
    >
      <FormField
        label="Teknisi"
        htmlFor="wo-assign-technician"
        error={fieldError}
        hint={options.length === 0 ? noEligibleTechniciansMessage(wo.deviceCategory) : hint}
      >
        <Controller
          control={form.control}
          name="technicianId"
          render={({ field }) => (
            <Combobox
              id="wo-assign-technician"
              options={options}
              value={field.value || null}
              onChange={field.onChange}
              onBlur={field.onBlur}
              placeholder="Pilih teknisi"
              searchPlaceholder="Cari teknisi"
              emptyText="Tidak ada teknisi yang cocok."
              disabled={options.length === 0}
              {...errorProps("wo-assign-technician", fieldError)}
            />
          )}
        />
      </FormField>
    </FormDialog>
  );
}

const cancelFormSchema = z.object({
  reason: z.string().trim().min(1, "Isi alasan pembatalan.").max(WO_TEXT_MAX),
});

/**
 * MOD-07 Batalkan work order (US-WO-04 AC7, AC8): keterangan dampak (BR-09 tenggat plan
 * berikutnya; BR-11 device kembali Aktif), lalu alasan wajib. Tombol merah nonaktif sampai
 * alasan terisi; "Kembali" menutup.
 */
function CancelWoDialog({
  wo,
  impact,
  open,
  onOpenChange,
}: {
  wo: WoHeaderInfo;
  impact: Parameters<typeof cancelWoDescription>[0];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const form = useForm({
    resolver: zodResolver(cancelFormSchema),
    defaultValues: { reason: "" },
  });
  const { error, pending, run } = useActionSubmit(form, (key) => key === "reason");
  const reason = useWatch({ control: form.control, name: "reason" });
  const fieldError = form.formState.errors.reason?.message;

  React.useEffect(() => {
    if (!open) form.reset({ reason: "" });
  }, [open, form]);

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={cancelWoTitle(wo.number)}
      dirty={reason.trim() !== ""}
      pending={pending}
      error={error}
      submitLabel="Batalkan WO"
      submitVariant="danger"
      cancelLabel="Kembali"
      requireChange
      onSubmit={form.handleSubmit((values) =>
        run(
          () => cancelWo({ id: wo.id, reason: values.reason }),
          () => {
            onOpenChange(false);
            toast({ title: WO_TOAST.cancelled });
            router.refresh();
          },
        ),
      )}
    >
      <p className="text-body text-ink-muted">{cancelWoDescription(impact)}</p>
      <FormField label="Alasan pembatalan" htmlFor="wo-cancel-reason" error={fieldError}>
        <Textarea
          id="wo-cancel-reason"
          rows={3}
          maxLength={WO_TEXT_MAX}
          {...form.register("reason")}
          {...errorProps("wo-cancel-reason", fieldError)}
        />
      </FormField>
    </FormDialog>
  );
}
