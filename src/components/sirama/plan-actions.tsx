"use client";

import { CircleCheck, CircleOff, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";

import { ConfirmDialog } from "@/components/sirama/confirm-dialog";
import { Button } from "@/components/ui/button";
import { RowMenu, RowMenuItem } from "@/components/ui/dropdown-menu";
import { useToast } from "@/components/ui/toast";
import { resumeDue } from "@/domain/dates";
import type { DeviceStatus, IntervalUnit } from "@/domain/enums";
import { deleteBlockedTitle } from "@/domain/location-messages";
import {
  activateBlockedMessage,
  activateBlockedTitle,
  activatePlanDescription,
  activatePlanTitle,
  deactivatePlanDescription,
  deactivatePlanTitle,
  deletePlanDescription,
  deletePlanTitle,
  PLAN_TOAST,
  planHasWorkOrdersMessage,
} from "@/domain/plan-messages";
import { canDeletePlan, canHavePlan } from "@/domain/plan-rules";
import { activatePlan, deactivatePlan, deletePlan } from "@/server/actions/plans";

const STATUS_FAILED_TITLE = "Status maintenance plan tidak dapat diubah";

type Dialog =
  | { kind: "deactivate" }
  | { kind: "activate" }
  | { kind: "delete" }
  | { kind: "info"; title: string; message: string };

/**
 * Aksi Admin di header HAL-18 (design.md §9; US-MP-01 AC3, AC4): Ubah (HAL-17), dan di menu
 * titik tiga Nonaktifkan atau Aktifkan (MOD-06) serta Hapus (MOD-06 konfirmasi bila belum
 * punya WO, varian informasi bila sudah, BR-14). Aktifkan untuk device Stok/Pensiun langsung
 * memunculkan varian informasi (BR-16). Server tetap memeriksa semuanya ulang.
 */
export function PlanActions({
  plan,
  today,
}: {
  plan: {
    id: string;
    title: string;
    active: boolean;
    nextDue: string;
    intervalValue: number;
    intervalUnit: IntervalUnit;
    device: { name: string; status: DeviceStatus };
    itemCount: number;
    workOrderCount: number;
    openWos: string[];
  };
  /** Hari ini WIB dari server, untuk kalimat tenggat yang dimajukan (P4). */
  today: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [dialog, setDialog] = React.useState<Dialog | null>(null);
  const [open, setOpen] = React.useState(false);
  const show = (next: Dialog) => {
    setDialog(next);
    setOpen(true);
  };

  const fail = (title: string, message: string) => show({ kind: "info", title, message });

  const deactivate = async () => {
    const result = await deactivatePlan({ id: plan.id });
    if (!result.ok) return fail(STATUS_FAILED_TITLE, result.message);
    setOpen(false);
    toast({ title: PLAN_TOAST.deactivated });
    router.refresh();
  };

  const activate = async () => {
    const result = await activatePlan({ id: plan.id });
    if (!result.ok) return fail(activateBlockedTitle(plan.title), result.message);
    setOpen(false);
    toast({ title: PLAN_TOAST.activated });
    router.refresh();
  };

  const remove = async () => {
    const result = await deletePlan({ id: plan.id });
    if (!result.ok) return fail(deleteBlockedTitle(plan.title), result.message);
    setOpen(false);
    toast({ title: PLAN_TOAST.deleted });
    router.push("/maintenance-plans");
  };

  const openActivate = () =>
    canHavePlan(plan.device.status)
      ? show({ kind: "activate" })
      : fail(
          activateBlockedTitle(plan.title),
          activateBlockedMessage(plan.device.name, plan.device.status),
        );

  const openDelete = () =>
    canDeletePlan(plan.workOrderCount)
      ? show({ kind: "delete" })
      : fail(deleteBlockedTitle(plan.title), planHasWorkOrdersMessage(plan.workOrderCount));

  return (
    <>
      <Button variant="secondary" asChild>
        <Link href={`/maintenance-plans/${plan.id}/edit`}>
          <Pencil aria-hidden />
          Ubah
        </Link>
      </Button>
      <RowMenu
        label={`Aksi lain untuk ${plan.title}`}
        className="border border-line bg-surface shadow-xs"
      >
        {plan.active ? (
          <RowMenuItem onSelect={() => show({ kind: "deactivate" })}>
            <CircleOff aria-hidden />
            Nonaktifkan
          </RowMenuItem>
        ) : (
          <RowMenuItem onSelect={openActivate}>
            <CircleCheck aria-hidden />
            Aktifkan
          </RowMenuItem>
        )}
        <RowMenuItem danger onSelect={openDelete}>
          <Trash2 aria-hidden />
          Hapus
        </RowMenuItem>
      </RowMenu>

      {dialog?.kind === "deactivate" ? (
        <ConfirmDialog
          open={open}
          onOpenChange={setOpen}
          variant="danger"
          title={deactivatePlanTitle(plan.title)}
          description={deactivatePlanDescription(plan.openWos)}
          confirmLabel="Nonaktifkan"
          onConfirm={deactivate}
        />
      ) : null}
      {dialog?.kind === "activate" ? (
        <ConfirmDialog
          open={open}
          onOpenChange={setOpen}
          // design.md MOD-06: Aktifkan berwarna utama, bukan merah.
          variant="primary"
          title={activatePlanTitle(plan.title)}
          description={activatePlanDescription(
            plan.nextDue,
            resumeDue(plan.nextDue, plan.intervalValue, plan.intervalUnit, today),
          )}
          confirmLabel="Aktifkan"
          onConfirm={activate}
        />
      ) : null}
      {dialog?.kind === "delete" ? (
        <ConfirmDialog
          open={open}
          onOpenChange={setOpen}
          variant="danger"
          title={deletePlanTitle(plan.title)}
          description={deletePlanDescription(plan.itemCount)}
          confirmLabel="Hapus"
          onConfirm={remove}
        />
      ) : null}
      {dialog?.kind === "info" ? (
        <ConfirmDialog
          open={open}
          onOpenChange={setOpen}
          variant="info"
          title={dialog.title}
          description={dialog.message}
        />
      ) : null}
    </>
  );
}
