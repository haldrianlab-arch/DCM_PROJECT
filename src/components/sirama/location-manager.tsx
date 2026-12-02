"use client";

import { useRouter } from "next/navigation";
import * as React from "react";

import { ConfirmDialog } from "@/components/sirama/confirm-dialog";
import {
  RackDialog,
  RoomDialog,
  SiteDialog,
  type RackTarget,
  type RoomTarget,
  type SiteTarget,
} from "@/components/sirama/location-forms";
import { useToast } from "@/components/ui/toast";
import {
  deleteBlockedMessage,
  deleteBlockedTitle,
  type LocationContents,
  type LocationKind,
} from "@/domain/location-messages";
import { deleteRack, deleteRoom, deleteSite } from "@/server/actions/locations";
import type { RoomOption, SiteOption } from "@/server/queries/locations";

/**
 * Pengelola modal lokasi untuk Admin (HAL-06, HAL-07): satu tempat yang membuka MOD-01 s.d.
 * MOD-03 dalam mode tambah atau ubah, dan alur hapus MOD-06. Tombol di halaman cukup
 * memanggil `openForm` atau `requestDelete` lewat `useLocationManager()`.
 */
export type FormRequest =
  | { kind: "site"; site?: SiteTarget }
  | { kind: "room"; room?: RoomTarget; siteId?: string }
  | { kind: "rack"; rack?: RackTarget; roomId?: string };

export type DeleteRequest = {
  kind: LocationKind;
  id: string;
  name: string;
  contents: LocationContents;
  /** Setelah berhasil dihapus, pindah ke halaman ini (Hapus dari HAL-07 → HAL-06). */
  redirectTo?: string;
};

type Manager = {
  openForm: (request: FormRequest) => void;
  requestDelete: (request: DeleteRequest) => void;
};

const ManagerContext = React.createContext<Manager | null>(null);

export function useLocationManager() {
  const manager = React.useContext(ManagerContext);
  if (!manager) throw new Error("useLocationManager harus di dalam LocationManager.");
  return manager;
}

const KIND_LABEL: Record<LocationKind, string> = { site: "Site", room: "Room", rack: "Rack" };

const DELETE_ACTION = { site: deleteSite, room: deleteRoom, rack: deleteRack };

type DeleteState =
  { step: "confirm"; request: DeleteRequest } | { step: "blocked"; title: string; message: string };

export function LocationManager({
  sites,
  rooms,
  children,
}: {
  sites: SiteOption[];
  rooms: RoomOption[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = React.useState<{ request: FormRequest; key: number } | null>(null);
  const [formOpen, setFormOpen] = React.useState(false);
  const [deletion, setDeletion] = React.useState<DeleteState | null>(null);
  const [deletionOpen, setDeletionOpen] = React.useState(false);

  const manager = React.useMemo<Manager>(
    () => ({
      openForm: (request) => {
        setForm((current) => ({ request, key: (current?.key ?? 0) + 1 }));
        setFormOpen(true);
      },
      requestDelete: (request) => {
        // Isi yang menahan penghapusan sudah diketahui dari halaman: langsung varian informasi.
        const blocked = deleteBlockedMessage(request.kind, request.contents);
        setDeletion(
          blocked
            ? { step: "blocked", title: deleteBlockedTitle(request.name), message: blocked }
            : { step: "confirm", request },
        );
        setDeletionOpen(true);
      },
    }),
    [],
  );

  const confirmDelete = async (request: DeleteRequest) => {
    const result = await DELETE_ACTION[request.kind]({ id: request.id });
    if (!result.ok) {
      // Isi ditambahkan orang lain sejak halaman dimuat: tampilkan alasan terbaru.
      setDeletion({
        step: "blocked",
        title: deleteBlockedTitle(request.name),
        message: result.message,
      });
      return;
    }
    setDeletionOpen(false);
    toast({ title: `${KIND_LABEL[request.kind]} dihapus` });
    if (request.redirectTo) router.push(request.redirectTo);
  };

  const request = form?.request;
  const formKey = form?.key ?? 0;

  return (
    <ManagerContext.Provider value={manager}>
      {children}

      {request?.kind === "site" ? (
        <SiteDialog key={formKey} site={request.site} open={formOpen} onOpenChange={setFormOpen} />
      ) : null}
      {request?.kind === "room" ? (
        <RoomDialog
          key={formKey}
          room={request.room}
          siteId={request.siteId}
          sites={sites}
          open={formOpen}
          onOpenChange={setFormOpen}
        />
      ) : null}
      {request?.kind === "rack" ? (
        <RackDialog
          key={formKey}
          rack={request.rack}
          roomId={request.roomId}
          rooms={rooms}
          open={formOpen}
          onOpenChange={setFormOpen}
        />
      ) : null}

      {deletion?.step === "confirm" ? (
        <ConfirmDialog
          open={deletionOpen}
          onOpenChange={setDeletionOpen}
          variant="danger"
          title={`Hapus ${deletion.request.kind} ${deletion.request.name}?`}
          description="Dihapus permanen."
          confirmLabel="Hapus"
          onConfirm={() => confirmDelete(deletion.request)}
        />
      ) : null}
      {deletion?.step === "blocked" ? (
        <ConfirmDialog
          open={deletionOpen}
          onOpenChange={setDeletionOpen}
          variant="info"
          title={deletion.title}
          description={deletion.message}
        />
      ) : null}
    </ManagerContext.Provider>
  );
}
