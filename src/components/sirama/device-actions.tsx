"use client";

import { Archive, Download, Package, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";

import { ConfirmDialog } from "@/components/sirama/confirm-dialog";
import { Button } from "@/components/ui/button";
import { RowMenu, RowMenuItem } from "@/components/ui/dropdown-menu";
import { useToast } from "@/components/ui/toast";
import {
  ACTION_LOAD_FAILED_TITLE,
  DEVICE_HAS_WORK_ORDERS_MESSAGE,
  deleteDeviceDescription,
  leaveServiceConfirmLabel,
  leaveServiceDescription,
  leaveServiceTitle,
  leaveServiceToast,
  type LeaveTarget,
} from "@/domain/device-messages";
import { deviceDeleteBlocked } from "@/domain/device-rules";
import type { DeviceStatus } from "@/domain/enums";
import { labelFileName, labelImageUrl } from "@/domain/qr-label";
import { deleteBlockedTitle } from "@/domain/location-messages";
import { changeDeviceStatus, deleteDevice, getDeviceActionData } from "@/server/actions/devices";
import type { DeviceActionData } from "@/server/queries/devices";

/** Judul MOD-06 varian informasi bila perubahan status ditolak server (US-DEV-03 AC5). */
const STATUS_BLOCKED_TITLE = "Status tidak dapat diubah";

type Dialog =
  | { kind: "leave"; to: LeaveTarget; data: DeviceActionData }
  | { kind: "delete"; data: DeviceActionData }
  | { kind: "info"; title: string; message: string };

/** Yang dibutuhkan untuk menyusun isi menu; angka MOD-06 ada di `DeviceActionData`. */
type DeviceRef = { id: string; name: string; storedStatus: DeviceStatus; maintenance: boolean };

/**
 * Menu titik tiga device beserta MOD-06: Pindah ke stok, Pensiunkan (varian pindah status
 * dengan dampak nyata), dan Hapus (konfirmasi bila belum ada riwayat WO, varian informasi bila
 * sudah). Aksi pindah status nonaktif selama device Maintenance (US-DEV-03 AC5). Angka MOD-06
 * memakai `data` bila sudah dimuat (header HAL-10), selain itu dibaca dari server saat item
 * dipilih (baris HAL-08). Server tetap memeriksa semuanya ulang.
 */
function DeviceMenu({
  device,
  data,
  label,
  triggerClassName,
  editHref,
  afterDelete,
}: {
  device: DeviceRef;
  data?: DeviceActionData;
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

  const load = async (): Promise<DeviceActionData | null> => {
    if (data) return data;
    const result = await getDeviceActionData({ id: device.id });
    if (result.ok) return result.data;
    show({ kind: "info", title: ACTION_LOAD_FAILED_TITLE, message: result.message });
    return null;
  };

  const openLeave = async (to: LeaveTarget) => {
    const loaded = await load();
    if (loaded) show({ kind: "leave", to, data: loaded });
  };

  const openDelete = async () => {
    const loaded = await load();
    if (!loaded) return;
    if (deviceDeleteBlocked(loaded.deleteImpact.workOrders)) {
      show({
        kind: "info",
        title: deleteBlockedTitle(device.name),
        message: DEVICE_HAS_WORK_ORDERS_MESSAGE,
      });
      return;
    }
    show({ kind: "delete", data: loaded });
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
    if (afterDelete === "list") router.push("/devices");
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
        {device.storedStatus === "stock" ? null : (
          <RowMenuItem disabled={device.maintenance} onSelect={() => void openLeave("stock")}>
            <Package aria-hidden />
            Pindah ke stok
          </RowMenuItem>
        )}
        {device.storedStatus === "retired" ? null : (
          <RowMenuItem disabled={device.maintenance} onSelect={() => void openLeave("retired")}>
            <Archive aria-hidden />
            Pensiunkan
          </RowMenuItem>
        )}
        <RowMenuItem danger onSelect={() => void openDelete()}>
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
          description={leaveServiceDescription(dialog.data.leaveImpact)}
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
          description={deleteDeviceDescription(dialog.data.deleteImpact)}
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
 * Aksi Admin di header HAL-10 (design.md §9): Ubah (HAL-09), Unduh label (KOM-41 sebagai SVG,
 * US-QR-01; PR 12), lalu menu titik tiga berisi Pindah ke stok, Pensiunkan, dan Hapus. Setelah
 * Hapus kembali ke HAL-08.
 */
export function DeviceActions({
  device,
  assetTag,
}: {
  device: DeviceActionData;
  assetTag: string;
}) {
  return (
    <>
      <Button variant="secondary" asChild>
        <Link href={`/devices/${device.id}/edit`}>
          <Pencil aria-hidden />
          Ubah
        </Link>
      </Button>
      <Button variant="secondary" asChild>
        <a href={labelImageUrl(assetTag, { download: true })} download={labelFileName(assetTag)}>
          <Download aria-hidden />
          Unduh label
        </a>
      </Button>
      <DeviceMenu
        device={device}
        data={device}
        label={`Aksi lain untuk ${device.name}`}
        triggerClassName="border border-line bg-surface shadow-xs"
        afterDelete="list"
      />
    </>
  );
}

/**
 * Menu baris HAL-08 untuk Admin (tinjauan preview PR 9): Ubah, Pindah ke stok, Pensiunkan, dan
 * Hapus, sama dengan header HAL-10. Setelah Hapus daftar dimuat ulang.
 */
export function DeviceRowMenu({ device }: { device: DeviceRef }) {
  return (
    <DeviceMenu
      device={device}
      label={`Aksi untuk ${device.name}`}
      editHref={`/devices/${device.id}/edit`}
      afterDelete="refresh"
    />
  );
}
