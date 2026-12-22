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
  PLAN_LOAD_FAILED_TITLE,
  PLAN_TOAST,
  planHasWorkOrdersMessage,
} from "@/domain/plan-messages";
import { canDeletePlan, canHavePlan } from "@/domain/plan-rules";
import {
  activatePlan,
  deactivatePlan,
  deletePlan,
  getPlanActionData,
} from "@/server/actions/plans";
import type { PlanActionData } from "@/server/queries/plans";

const STATUS_FAILED_TITLE = "Status maintenance plan tidak dapat diubah";

/** Data plan beserta hari ini WIB dari server, untuk kalimat tenggat yang dimajukan (P4). */
type Loaded = { plan: PlanActionData; today: string };

type Dialog =
  | { kind: "deactivate"; loaded: Loaded }
  | { kind: "activate"; loaded: Loaded }
  | { kind: "delete"; loaded: Loaded }
  | { kind: "info"; title: string; message: string };

/** Yang dibutuhkan untuk menyusun isi menu; angka MOD-06 ada di `PlanActionData`. */
type PlanRef = { id: string; title: string; active: boolean };

/**
 * Menu titik tiga maintenance plan beserta MOD-06 (US-MP-01 AC3, AC4): Nonaktifkan atau
 * Aktifkan, dan Hapus (konfirmasi bila belum punya WO, varian informasi bila sudah, BR-14).
 * Aktifkan untuk device Stok/Pensiun langsung memunculkan varian informasi (BR-16). Data
 * MOD-06 memakai `loaded` bila sudah dimuat (header HAL-18), selain itu dibaca dari server saat
 * item dipilih (baris HAL-16). Server tetap memeriksa semuanya ulang.
 */
function PlanMenu({
  plan,
  loaded: preloaded,
  label,
  triggerClassName,
  editHref,
  afterDelete,
}: {
  plan: PlanRef;
  loaded?: Loaded;
  label: string;
  triggerClassName?: string;
  /** Item "Ubah" di menu (baris); header memakai tombol tersendiri. */
  editHref?: string;
  afterDelete: "list" | "refresh";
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

  const load = async (): Promise<Loaded | null> => {
    if (preloaded) return preloaded;
    const result = await getPlanActionData({ id: plan.id });
    if (result.ok) return result.data;
    fail(PLAN_LOAD_FAILED_TITLE, result.message);
    return null;
  };

  const openDeactivate = async () => {
    const loaded = await load();
    if (loaded) show({ kind: "deactivate", loaded });
  };

  const openActivate = async () => {
    const loaded = await load();
    if (!loaded) return;
    const { device } = loaded.plan;
    if (canHavePlan(device.status)) show({ kind: "activate", loaded });
    else fail(activateBlockedTitle(plan.title), activateBlockedMessage(device.name, device.status));
  };

  const openDelete = async () => {
    const loaded = await load();
    if (!loaded) return;
    if (canDeletePlan(loaded.plan.workOrderCount)) show({ kind: "delete", loaded });
    else fail(deleteBlockedTitle(plan.title), planHasWorkOrdersMessage(loaded.plan.workOrderCount));
  };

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
    if (afterDelete === "list") router.push("/maintenance-plans");
    else router.refresh();
  };

  return (
    <>
      <RowMenu label={label} className={triggerClassName}>
        {editHref ? (
          <RowMenuItem onSelect={() => router.push(editHref)}>
            <Pencil aria-hidden />
            Ubah
          </RowMenuItem>
        ) : null}
        {plan.active ? (
          <RowMenuItem onSelect={() => void openDeactivate()}>
            <CircleOff aria-hidden />
            Nonaktifkan
          </RowMenuItem>
        ) : (
          <RowMenuItem onSelect={() => void openActivate()}>
            <CircleCheck aria-hidden />
            Aktifkan
          </RowMenuItem>
        )}
        <RowMenuItem danger onSelect={() => void openDelete()}>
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
          description={deactivatePlanDescription(dialog.loaded.plan.openWos)}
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
            dialog.loaded.plan.nextDue,
            resumeDue(
              dialog.loaded.plan.nextDue,
              dialog.loaded.plan.intervalValue,
              dialog.loaded.plan.intervalUnit,
              dialog.loaded.today,
            ),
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
          description={deletePlanDescription(dialog.loaded.plan.itemCount)}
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

/**
 * Aksi Admin di header HAL-18 (design.md §9): Ubah (HAL-17), lalu menu titik tiga berisi
 * Nonaktifkan atau Aktifkan dan Hapus. Setelah Hapus kembali ke HAL-16.
 */
export function PlanActions({ plan, today }: { plan: PlanActionData; today: string }) {
  return (
    <>
      <Button variant="secondary" asChild>
        <Link href={`/maintenance-plans/${plan.id}/edit`}>
          <Pencil aria-hidden />
          Ubah
        </Link>
      </Button>
      <PlanMenu
        plan={plan}
        loaded={{ plan, today }}
        label={`Aksi lain untuk ${plan.title}`}
        triggerClassName="border border-line bg-surface shadow-xs"
        afterDelete="list"
      />
    </>
  );
}

/**
 * Menu baris HAL-16 untuk Admin (tinjauan preview PR 9): Ubah, Nonaktifkan atau Aktifkan, dan
 * Hapus, sama dengan header HAL-18. Setelah Hapus daftar dimuat ulang.
 */
export function PlanRowMenu({ plan }: { plan: PlanRef }) {
  return (
    <PlanMenu
      plan={plan}
      label={`Aksi untuk ${plan.title}`}
      editHref={`/maintenance-plans/${plan.id}/edit`}
      afterDelete="refresh"
    />
  );
}
