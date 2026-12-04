"use client";

import { Pencil, Unplug } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";

import { ConfirmDialog } from "@/components/sirama/confirm-dialog";
import { RowMenu, RowMenuItem } from "@/components/ui/dropdown-menu";
import { useToast } from "@/components/ui/toast";
import { detachCableDescription, detachCableTitle } from "@/domain/cable-messages";
import { deleteCable } from "@/server/actions/cables";

/** Judul MOD-06 varian informasi bila lepas cable ditolak server (misalnya sudah dilepas). */
const DETACH_FAILED_TITLE = "Cable tidak dapat dilepas";

/**
 * Menu baris cable (design.md HAL-10 tab Port & cable dan HAL-11): Ubah (HAL-12) dan "Lepas
 * cable" (MOD-06, US-CAB-02 AC2). Hanya dirender untuk Admin; server tetap memeriksa hak akses.
 */
export function CableRowMenu({
  cable,
  editHref,
  editLabel = "Ubah",
}: {
  cable: { id: string; label: string; endA: string; endB: string };
  editHref: string;
  editLabel?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [dialog, setDialog] = React.useState<"confirm" | { message: string } | null>(null);

  const detach = async () => {
    const result = await deleteCable({ id: cable.id });
    if (!result.ok) {
      setDialog({ message: result.message });
      return;
    }
    setDialog(null);
    toast({ title: "Cable dilepas" });
    router.refresh();
  };

  return (
    <>
      <RowMenu label={`Aksi untuk cable ${cable.label}`}>
        <RowMenuItem onSelect={() => router.push(editHref)}>
          <Pencil aria-hidden />
          {editLabel}
        </RowMenuItem>
        <RowMenuItem danger onSelect={() => setDialog("confirm")}>
          <Unplug aria-hidden />
          Lepas cable
        </RowMenuItem>
      </RowMenu>
      {dialog === "confirm" ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setDialog(null)}
          variant="danger"
          title={detachCableTitle(cable.label)}
          description={detachCableDescription(cable.endA, cable.endB)}
          confirmLabel="Lepas cable"
          onConfirm={detach}
        />
      ) : null}
      {dialog && dialog !== "confirm" ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setDialog(null)}
          variant="info"
          title={DETACH_FAILED_TITLE}
          description={dialog.message}
        />
      ) : null}
    </>
  );
}
