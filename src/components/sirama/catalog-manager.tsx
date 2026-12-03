"use client";

import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";

import {
  DeviceFunctionDialog,
  ManufacturerDialog,
  type DeviceFunctionTarget,
  type ManufacturerTarget,
} from "@/components/sirama/catalog-forms";
import { ConfirmDialog } from "@/components/sirama/confirm-dialog";
import { Button } from "@/components/ui/button";
import { RowMenu, RowMenuItem } from "@/components/ui/dropdown-menu";
import { useToast } from "@/components/ui/toast";
import {
  CATALOG_LABEL,
  catalogDeleteBlockedMessage,
  deleteModelDescription,
  type CatalogKind,
} from "@/domain/catalog-messages";
import { deleteBlockedTitle } from "@/domain/location-messages";
import { deleteDeviceFunction, deleteManufacturer, deleteModel } from "@/server/actions/catalog";

/**
 * Pengelola modal katalog untuk Admin (HAL-20, HAL-21, HAL-24): membuka MOD-04/MOD-05 dalam
 * mode tambah atau ubah, dan alur hapus MOD-06 (konfirmasi, atau varian informasi bila masih
 * dipakai, BR-14). Tombol di halaman memanggil `useCatalogManager()`.
 */
type FormRequest =
  | { kind: "manufacturer"; manufacturer?: ManufacturerTarget }
  | { kind: "device_function"; deviceFunction?: DeviceFunctionTarget };

export type CatalogDeleteRequest = {
  kind: CatalogKind;
  id: string;
  name: string;
  /** Jumlah model (manufacturer) atau device (device function, model) yang memakai. */
  usedBy: number;
  /** Isi dialog konfirmasi; bawaan "Dihapus permanen." */
  description?: string;
  /** Setelah berhasil dihapus, pindah ke halaman ini (Hapus dari HAL-24 → HAL-22). */
  redirectTo?: string;
};

type Manager = {
  openForm: (request: FormRequest) => void;
  requestDelete: (request: CatalogDeleteRequest) => void;
};

const ManagerContext = React.createContext<Manager | null>(null);

function useCatalogManager() {
  const manager = React.useContext(ManagerContext);
  if (!manager) throw new Error("useCatalogManager harus di dalam CatalogManager.");
  return manager;
}

const DELETE_ACTION = {
  manufacturer: deleteManufacturer,
  device_function: deleteDeviceFunction,
  model: deleteModel,
};

type DeleteState =
  | { step: "confirm"; request: CatalogDeleteRequest }
  | { step: "blocked"; title: string; message: string };

export function CatalogManager({ children }: { children: React.ReactNode }) {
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
        // Pemakai sudah diketahui dari halaman: langsung varian informasi bila masih dipakai.
        const blocked = catalogDeleteBlockedMessage(request.kind, request.usedBy);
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

  const confirmDelete = async (request: CatalogDeleteRequest) => {
    const result = await DELETE_ACTION[request.kind]({ id: request.id });
    if (!result.ok) {
      // Dipakai orang lain sejak halaman dimuat: tampilkan alasan terbaru.
      setDeletion({
        step: "blocked",
        title: deleteBlockedTitle(request.name),
        message: result.message,
      });
      return;
    }
    setDeletionOpen(false);
    toast({ title: `${CATALOG_LABEL[request.kind]} dihapus` });
    if (request.redirectTo) router.push(request.redirectTo);
  };

  const request = form?.request;
  const formKey = form?.key ?? 0;

  return (
    <ManagerContext.Provider value={manager}>
      {children}

      {request?.kind === "manufacturer" ? (
        <ManufacturerDialog
          key={formKey}
          manufacturer={request.manufacturer}
          open={formOpen}
          onOpenChange={setFormOpen}
        />
      ) : null}
      {request?.kind === "device_function" ? (
        <DeviceFunctionDialog
          key={formKey}
          deviceFunction={request.deviceFunction}
          open={formOpen}
          onOpenChange={setFormOpen}
        />
      ) : null}

      {deletion?.step === "confirm" ? (
        <ConfirmDialog
          open={deletionOpen}
          onOpenChange={setDeletionOpen}
          variant="danger"
          title={`Hapus ${CATALOG_LABEL[deletion.request.kind].toLowerCase()} ${deletion.request.name}?`}
          description={deletion.request.description ?? "Dihapus permanen."}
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

/** Tombol "Tambah manufacturer" / "Tambah device function" (judul halaman dan keadaan kosong). */
export function CatalogAddButton({
  kind,
  variant = "primary",
}: {
  kind: "manufacturer" | "device_function";
  variant?: "primary" | "secondary";
}) {
  const { openForm } = useCatalogManager();
  return (
    <Button variant={variant} onClick={() => openForm({ kind })}>
      <Plus aria-hidden />
      Tambah {kind === "manufacturer" ? "manufacturer" : "device function"}
    </Button>
  );
}

/** Menu baris HAL-20: Ubah (MOD-04) dan Hapus (MOD-06). */
export function ManufacturerRowMenu({ manufacturer }: { manufacturer: ManufacturerTarget }) {
  const { openForm, requestDelete } = useCatalogManager();
  return (
    <RowMenu label={`Aksi untuk ${manufacturer.name}`}>
      <RowMenuItem onSelect={() => openForm({ kind: "manufacturer", manufacturer })}>
        <Pencil aria-hidden />
        Ubah
      </RowMenuItem>
      <RowMenuItem
        danger
        onSelect={() =>
          requestDelete({
            kind: "manufacturer",
            id: manufacturer.id,
            name: manufacturer.name,
            usedBy: manufacturer.modelCount,
          })
        }
      >
        <Trash2 aria-hidden />
        Hapus
      </RowMenuItem>
    </RowMenu>
  );
}

/** Menu baris HAL-21: Ubah (MOD-05) dan Hapus (MOD-06). */
export function DeviceFunctionRowMenu({
  deviceFunction,
}: {
  deviceFunction: DeviceFunctionTarget;
}) {
  const { openForm, requestDelete } = useCatalogManager();
  return (
    <RowMenu label={`Aksi untuk ${deviceFunction.name}`}>
      <RowMenuItem onSelect={() => openForm({ kind: "device_function", deviceFunction })}>
        <Pencil aria-hidden />
        Ubah
      </RowMenuItem>
      <RowMenuItem
        danger
        onSelect={() =>
          requestDelete({
            kind: "device_function",
            id: deviceFunction.id,
            name: deviceFunction.name,
            usedBy: deviceFunction.deviceCount,
          })
        }
      >
        <Trash2 aria-hidden />
        Hapus
      </RowMenuItem>
    </RowMenu>
  );
}

type ModelMenuTarget = { id: string; label: string; deviceCount: number; portCount: number };

/** Isi menu model: Duplikat model (Should, US-CAT-03 AC2) dan Hapus (MOD-06, US-CAT-02 AC5). */
function ModelMenuItems({ model, redirectTo }: { model: ModelMenuTarget; redirectTo?: string }) {
  const router = useRouter();
  const { requestDelete } = useCatalogManager();
  return (
    <>
      <RowMenuItem onSelect={() => router.push(`/models/new?from=${model.id}`)}>
        <Copy aria-hidden />
        Duplikat model
      </RowMenuItem>
      <RowMenuItem
        danger
        onSelect={() =>
          requestDelete({
            kind: "model",
            id: model.id,
            name: model.label,
            usedBy: model.deviceCount,
            description: deleteModelDescription(model.portCount),
            redirectTo,
          })
        }
      >
        <Trash2 aria-hidden />
        Hapus
      </RowMenuItem>
    </>
  );
}

/** Menu titik tiga HAL-24: Duplikat model dan Hapus (berhasil → kembali ke HAL-22). */
export function ModelDetailMenu({ model }: { model: ModelMenuTarget }) {
  return (
    <RowMenu
      label={`Aksi lain untuk ${model.label}`}
      className="border border-line bg-surface shadow-xs"
    >
      <ModelMenuItems model={model} redirectTo="/models" />
    </RowMenu>
  );
}

/**
 * Menu baris HAL-22: Duplikat model dan Hapus, sama seperti tabel katalog lain, agar model
 * bisa dihapus tanpa membuka detailnya dulu (keputusan tim saat meninjau PR 5).
 */
export function ModelRowMenu({ model }: { model: ModelMenuTarget }) {
  return (
    <RowMenu label={`Aksi untuk ${model.label}`}>
      <ModelMenuItems model={model} />
    </RowMenu>
  );
}
