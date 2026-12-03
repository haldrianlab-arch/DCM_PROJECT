import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ModelForm } from "@/components/sirama/model-form";
import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { requireRole } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { getManufacturerOptions } from "@/server/queries/catalog";
import { loadModel } from "../../load";

export async function generateMetadata({
  params,
}: PageProps<"/models/[id]/edit">): Promise<Metadata> {
  const model = await loadModel((await params).id);
  return { title: model ? `Ubah ${model.label}` : "Halaman tidak ditemukan" };
}

/**
 * HAL-23 Form model, mode ubah (design.md §9; US-CAT-02 AC4, AC6). Bila model sudah dipakai
 * device: tinggi dan full-depth tampil sebagai teks tetap, dan pemberitahuan port template
 * menyebut jumlah device yang tidak berubah. Hanya Admin; peran lain HAL-29.
 */
export default async function EditModelPage({ params }: PageProps<"/models/[id]/edit">) {
  await requireRole("admin");
  const model = await loadModel((await params).id);
  if (!model) notFound();
  const manufacturers = await getManufacturerOptions(getDb());

  return (
    <PageBody>
      <div className="flex flex-col gap-3">
        <Breadcrumb
          items={[
            { label: "Katalog" },
            { label: "Model", href: "/models" },
            { label: model.label, href: `/models/${model.id}` },
            { label: "Ubah" },
          ]}
        />
        <PageHeader title="Ubah model" />
      </div>
      <ModelForm
        manufacturers={manufacturers}
        initial={{
          manufacturerId: model.manufacturerId,
          name: model.name,
          heightU: model.heightU,
          fullDepth: model.fullDepth,
          maxPowerW: model.maxPowerW,
          portTemplates: model.portTemplates,
        }}
        model={{ id: model.id, label: model.label, deviceCount: model.deviceCount }}
      />
    </PageBody>
  );
}
