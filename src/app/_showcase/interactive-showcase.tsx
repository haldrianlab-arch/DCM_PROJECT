"use client";

/**
 * Contoh komponen interaktif PR 4 untuk `/dev/components` (tech.md §10): modal, dialog
 * konfirmasi, menu baris, blok buka-tutup, pilihan dengan pencarian, input angka, toast.
 */
import { Pencil, Trash2 } from "lucide-react";
import * as React from "react";

import { ConfirmDialog } from "@/components/sirama/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Combobox } from "@/components/ui/combobox";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { RowMenu, RowMenuItem } from "@/components/ui/dropdown-menu";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { ToastProvider, useToast } from "@/components/ui/toast";

const ROOMS = [
  { value: "a", label: "Ruang Server Gedung A", description: "Kampus Utama" },
  { value: "b", label: "Ruang Server Gedung B", description: "Kampus Utama" },
];

function Demo() {
  const toast = useToast();
  const [modal, setModal] = React.useState(false);
  const [confirm, setConfirm] = React.useState<"danger" | "info" | null>(null);
  const [room, setRoom] = React.useState<string>("a");
  const [height, setHeight] = React.useState<number | null>(42);
  const [capacity, setCapacity] = React.useState<number | null>(5000);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => setModal(true)}>Modal (KOM-23)</Button>
        <Button variant="secondary" onClick={() => setConfirm("danger")}>
          Konfirmasi hapus (MOD-06)
        </Button>
        <Button variant="secondary" onClick={() => setConfirm("info")}>
          Varian informasi (MOD-06)
        </Button>
        <Button
          variant="secondary"
          onClick={() =>
            toast({ title: "Rack tersimpan", action: { label: "Buka rack", href: "#" } })
          }
        >
          Toast (KOM-22)
        </Button>
        <RowMenu label="Aksi untuk RK-A01">
          <RowMenuItem>
            <Pencil aria-hidden />
            Ubah
          </RowMenuItem>
          <RowMenuItem danger>
            <Trash2 aria-hidden />
            Hapus
          </RowMenuItem>
        </RowMenu>
      </div>

      <div className="grid max-w-md gap-4">
        <FormField label="Room" htmlFor="demo-room">
          <Combobox id="demo-room" options={ROOMS} value={room} onChange={setRoom} />
        </FormField>
        <FormField label="Tinggi" htmlFor="demo-height">
          <NumberInput id="demo-height" unit="U" value={height} onChange={setHeight} />
        </FormField>
        <FormField
          label="Kapasitas daya (opsional)"
          htmlFor="demo-capacity"
          hint="Dipakai untuk peringatan saat memasang device. Kosongkan bila tidak diketahui."
        >
          <NumberInput id="demo-capacity" unit="W" value={capacity} onChange={setCapacity} />
        </FormField>
      </div>

      <Collapsible defaultOpen className="rounded-card border border-line p-2">
        <CollapsibleTrigger>
          <span className="text-card-title">Kampus Utama</span>
          <span className="text-small text-ink-muted">· 2 room</span>
        </CollapsibleTrigger>
        <CollapsibleContent className="px-7 py-2 text-body text-ink-muted">
          Isi blok buka-tutup (KOM-21).
        </CollapsibleContent>
      </Collapsible>

      <Dialog open={modal} onOpenChange={setModal}>
        <DialogContent title="Tambah site">
          <DialogBody>
            <FormField label="Nama" htmlFor="demo-site">
              <Input id="demo-site" />
            </FormField>
          </DialogBody>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setModal(false)}>
              Batal
            </Button>
            <Button onClick={() => setModal(false)}>Simpan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {confirm === "info" ? (
        <ConfirmDialog
          open
          onOpenChange={() => setConfirm(null)}
          variant="info"
          title="Ruang Server Gedung A tidak dapat dihapus"
          description="Room ini masih berisi 4 rack dan 31 device. Hapus atau pindahkan isinya terlebih dahulu."
        />
      ) : null}
      {confirm === "danger" ? (
        <ConfirmDialog
          open
          onOpenChange={() => setConfirm(null)}
          variant="danger"
          title="Hapus room Ruang Server Gedung B?"
          description="Dihapus permanen."
          confirmLabel="Hapus"
          onConfirm={() => setConfirm(null)}
        />
      ) : null}
    </div>
  );
}

export function InteractiveShowcase() {
  return (
    <ToastProvider>
      <Demo />
    </ToastProvider>
  );
}
