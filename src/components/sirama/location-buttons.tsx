"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";

import { useLocationManager } from "@/components/sirama/location-manager";
import type { RackTarget } from "@/components/sirama/location-forms";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

/**
 * Tombol Admin di judul HAL-06: "Tambah site", "Tambah room", "Tambah rack". Tambah room
 * nonaktif bila belum ada site, tambah rack bila belum ada room, dengan keterangan alasannya
 * (design.md HAL-06).
 */
export function LocationAddButtons({ hasSite, hasRoom }: { hasSite: boolean; hasRoom: boolean }) {
  const { openForm } = useLocationManager();
  return (
    <TooltipProvider delayDuration={200}>
      <Button variant="secondary" onClick={() => openForm({ kind: "site" })}>
        <Plus aria-hidden />
        Tambah site
      </Button>
      <AddButton
        label="Tambah room"
        disabledReason={hasSite ? null : "Tambahkan site terlebih dahulu"}
        onClick={() => openForm({ kind: "room" })}
      />
      <AddButton
        label="Tambah rack"
        disabledReason={hasRoom ? null : "Tambahkan room terlebih dahulu"}
        onClick={() => openForm({ kind: "rack" })}
      />
    </TooltipProvider>
  );
}

function AddButton({
  label,
  disabledReason,
  onClick,
}: {
  label: string;
  disabledReason: string | null;
  onClick: () => void;
}) {
  const button = (
    <Button variant="secondary" disabled={!!disabledReason} onClick={onClick}>
      <Plus aria-hidden />
      {label}
    </Button>
  );
  if (!disabledReason) return button;
  // Tombol nonaktif tidak menerima sorotan; keterangan dipasang di pembungkusnya.
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} aria-label={`${label}: ${disabledReason}`} className="rounded-control">
          {button}
        </span>
      </TooltipTrigger>
      <TooltipContent>{disabledReason}</TooltipContent>
    </Tooltip>
  );
}

/** Tombol Admin di HAL-07: Ubah (MOD-03) dan Hapus (MOD-06, berhasil → HAL-06). */
export function RackActions({ rack }: { rack: RackTarget }) {
  const { openForm, requestDelete } = useLocationManager();
  return (
    <>
      <Button variant="secondary" onClick={() => openForm({ kind: "rack", rack })}>
        <Pencil aria-hidden />
        Ubah
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          requestDelete({
            kind: "rack",
            id: rack.id,
            name: rack.name,
            contents: { devices: rack.deviceCount },
            redirectTo: "/locations",
          })
        }
      >
        <Trash2 aria-hidden />
        Hapus
      </Button>
    </>
  );
}

/** Tombol "Tambah site" di keadaan kosong HAL-06. */
export function AddSiteButton() {
  const { openForm } = useLocationManager();
  return (
    <Button onClick={() => openForm({ kind: "site" })}>
      <Plus aria-hidden />
      Tambah site
    </Button>
  );
}
