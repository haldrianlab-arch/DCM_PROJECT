"use client";

import { Archive, Package, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";

import { ConfirmDialog } from "@/components/sirama/confirm-dialog";
import { Button } from "@/components/ui/button";
import { RowMenu, RowMenuItem } from "@/components/ui/dropdown-menu";
import { useToast } from "@/components/ui/toast";
import {
  DEVICE_HAS_WORK_ORDERS_MESSAGE,
  deleteDeviceDescription,
  leaveServiceConfirmLabel,
  leaveServiceDescription,
  leaveServiceTitle,
  leaveServiceToast,
  type LeaveServiceImpact,
  type LeaveTarget,
} from "@/domain/device-messages";
import { deviceDeleteBlocked } from "@/domain/device-rules";
import type { DeviceStatus } from "@/domain/enums";
import { deleteBlockedTitle } from "@/domain/location-messages";
import { changeDeviceStatus, deleteDevice } from "@/server/actions/devices";

/** Judul MOD-06 varian informasi bila perubahan status ditolak server (US-DEV-03 AC5). */
const STATUS_BLOCKED_TITLE = "Status tidak dapat diubah";

type Dialog =
  | { kind: "leave"; to: LeaveTarget }
  | { kind: "delete" }
  | { kind: "info"; title: string; message: string };

/**
 * Aksi Admin di header HAL-10 (design.md §9): Ubah (HAL-09), dan di menu titik tiga Pindah
 * ke stok, Pensiunkan (MOD-06 varian pindah status dengan dampak nyata), serta Hapus
 * (MOD-06 konfirmasi bila belum ada riwayat WO, atau varian informasi bila sudah). Aksi
 * pindah status nonaktif selama device Maintenance (US-DEV-03 AC5). Server tetap memeriksa
 * semuanya ulang.
 */
export function DeviceActions({
  device,
}: {
  device: {
    id: string;
    name: string;
    storedStatus: DeviceStatus;
    maintenance: boolean;
    leaveImpact: LeaveServiceImpact;
    deleteImpact: { ports: number; cables: number; plans: number; workOrders: number };
  };
}) {
  const router = useRouter();
  const toast = useToast();
  const [dialog, setDialog] = React.useState<Dialog | null>(null);
  const [open, setOpen] = React.useState(false);
  const show = (next: Dialog) => {
    setDialog(next);
    setOpen(true);
  };

  const leave = async (to: LeaveTarget) => {
    const result = await changeDeviceStatus({ id: device.id, status: to });
    if (!result.ok) {
      show({ kind: "info", title: STATUS_BLOCKED_TITLE, message: result.message });
      return;
    }
    setOpen(false);
    toast({ title: leaveServiceToast(to) });
    router.refresh();
  };

  const remove = async () => {
    const result = await deleteDevice({ id: device.id });
    if (!result.ok) {
      show({ kind: "info", title: deleteBlockedTitle(device.name), message: result.message });
      return;
    }
    setOpen(false);
    toast({ title: "Device dihapus" });
    router.push("/devices");
  };

  return (
    <>
      <Button variant="secondary" asChild>
        <Link href={`/devices/${device.id}/edit`}>
          <Pencil aria-hidden />
          Ubah
        </Link>
      </Button>
      <RowMenu
        label={`Aksi lain untuk ${device.name}`}
        className="border border-line bg-surface shadow-xs"
      >
        {device.storedStatus === "stock" ? null : (
          <RowMenuItem
            disabled={device.maintenance}
            onSelect={() => show({ kind: "leave", to: "stock" })}
          >
            <Package aria-hidden />
            Pindah ke stok
          </RowMenuItem>
        )}
        {device.storedStatus === "retired" ? null : (
          <RowMenuItem
            disabled={device.maintenance}
            onSelect={() => show({ kind: "leave", to: "retired" })}
          >
            <Archive aria-hidden />
            Pensiunkan
          </RowMenuItem>
        )}
        <RowMenuItem
          danger
          onSelect={() =>
            deviceDeleteBlocked(device.deleteImpact.workOrders)
              ? show({
                  kind: "info",
                  title: deleteBlockedTitle(device.name),
                  message: DEVICE_HAS_WORK_ORDERS_MESSAGE,
                })
              : show({ kind: "delete" })
          }
        >
          <Trash2 aria-hidden />
          Hapus
        </RowMenuItem>
      </RowMenu>

      {dialog?.kind === "leave" ? (
        <ConfirmDialog
          open={open}
          onOpenChange={setOpen}
          variant="danger"
          title={leaveServiceTitle(device.name, dialog.to)}
          description={leaveServiceDescription(device.leaveImpact)}
          confirmLabel={leaveServiceConfirmLabel(dialog.to)}
          onConfirm={() => leave(dialog.to)}
        />
      ) : null}
      {dialog?.kind === "delete" ? (
        <ConfirmDialog
          open={open}
          onOpenChange={setOpen}
          variant="danger"
          title={`Hapus ${device.name}?`}
          description={deleteDeviceDescription(device.deleteImpact)}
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
