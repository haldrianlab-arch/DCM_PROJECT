import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { CableForm } from "@/components/sirama/cable-form";
import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { paramOf } from "@/lib/list-params";
import { requireRole } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { getCableForEdit, getCableFormOptions } from "@/server/queries/cables";

export const metadata: Metadata = { title: "Ubah cable" };

/**
 * HAL-12 Form cable, mode ubah (design.md §9; US-CAB-02 AC1). Port yang sedang dipakai cable
 * ini ikut tampil sebagai pilihan. Dibuka dari HAL-11 (kembali ke daftar) atau dari "Ubah
 * cable" di HAL-10 (`?from=<device>`, kembali ke device itu). Hanya Admin; peran lain HAL-29.
 */
export default async function EditCablePage({
  params,
  searchParams,
}: PageProps<"/cables/[id]/edit">) {
  await requireRole("admin");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const db = getDb();
  const cable = await getCableForEdit(db, id);
  if (!cable) notFound();
  const options = await getCableFormOptions(db, cable.id);
  const from = paramOf(await searchParams, "from");
  const returnHref =
    from === cable.deviceAId || from === cable.deviceBId ? `/devices/${from}?tab=ports` : "/cables";

  return (
    <PageBody>
      <div className="flex flex-col gap-3">
        <Breadcrumb
          items={[
            { label: "Inventaris" },
            { label: "Cable", href: "/cables" },
            { label: `Ubah ${cable.label}` },
          ]}
        />
        <PageHeader title="Ubah cable" />
      </div>
      <CableForm
        options={options}
        cableId={cable.id}
        returnHref={returnHref}
        initial={{
          deviceAId: cable.deviceAId,
          portAId: cable.portAId,
          deviceBId: cable.deviceBId,
          portBId: cable.portBId,
          label: cable.label,
          type: cable.type,
          color: cable.color,
          lengthM: cable.lengthM,
        }}
      />
    </PageBody>
  );
}
