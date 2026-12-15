import type { Metadata } from "next";

import { CableForm, type CableFormState } from "@/components/sirama/cable-form";
import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { forcedCableType, nextCableLabel } from "@/domain/cable-rules";
import { paramOf } from "@/lib/list-params";
import { requireRole } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { getCableFormOptions } from "@/server/queries/cables";

export const metadata: Metadata = { title: "Tambah cable" };

/**
 * HAL-12 Form cable, mode tambah (design.md §9). Dari HAL-11: kosong. Dari "Sambungkan" di
 * HAL-10 (`?portA=`): Ujung A terisi, dan setelah Simpan atau Batal kembali ke detail device
 * itu (tab Port & cable). Port yang tidak sah (sudah tersambung, device Stok/Pensiun)
 * diabaikan. Label disarankan otomatis (keputusan PR 7, P2). Hanya Admin; peran lain HAL-29.
 */
export default async function NewCablePage({ searchParams }: PageProps<"/cables/new">) {
  await requireRole("admin");
  const raw = await searchParams;
  const options = await getCableFormOptions(getDb());
  const portAParam = paramOf(raw, "portA");
  const owner = options.devices.find((device) =>
    device.ports.some((port) => port.id === portAParam && !port.usedBy),
  );
  const portA = owner?.ports.find((port) => port.id === portAParam);
  const initial: CableFormState = {
    deviceAId: owner?.id ?? "",
    portAId: portA?.id ?? "",
    deviceBId: "",
    portBId: "",
    label: nextCableLabel(options.labels),
    type: (portA && forcedCableType(portA.kind)) ?? "cat6",
    color: null,
    lengthM: null,
  };

  return (
    <PageBody>
      <div className="flex flex-col gap-3">
        <Breadcrumb
          items={[
            { label: "Inventaris" },
            { label: "Cable", href: "/cables" },
            { label: "Tambah cable" },
          ]}
        />
        <PageHeader title="Tambah cable" />
      </div>
      <CableForm
        options={options}
        initial={initial}
        returnHref={owner ? `/devices/${owner.id}?tab=ports` : "/cables"}
      />
    </PageBody>
  );
}
