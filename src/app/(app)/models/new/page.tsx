import type { Metadata } from "next";

import { ModelForm } from "@/components/sirama/model-form";
import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { duplicateModelDraft } from "@/domain/catalog-rules";
import type { ModelFormValues } from "@/domain/schemas/catalog";
import { paramOf } from "@/lib/list-params";
import { requireRole } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { getManufacturerOptions } from "@/server/queries/catalog";
import { loadModel } from "../load";

export const metadata: Metadata = { title: "Tambah model" };

const EMPTY: ModelFormValues = {
  manufacturerId: "",
  name: "",
  heightU: 1,
  fullDepth: true,
  maxPowerW: null,
  portTemplates: [],
};

/**
 * HAL-23 Form model, mode tambah (design.md §9). `?from=<id>` = "Duplikat model"
 * (US-CAT-03 AC2): berisi salinan spesifikasi dan port template model asal, dengan nama
 * "[nama asal] (salinan)". Hanya Admin; peran lain HAL-29.
 */
export default async function NewModelPage({ searchParams }: PageProps<"/models/new">) {
  await requireRole("admin");
  const source = await loadModel(paramOf(await searchParams, "from"));
  const manufacturers = await getManufacturerOptions(getDb());
  const initial: ModelFormValues = source
    ? duplicateModelDraft({
        manufacturerId: source.manufacturerId,
        name: source.name,
        heightU: source.heightU,
        fullDepth: source.fullDepth,
        maxPowerW: source.maxPowerW,
        portTemplates: source.portTemplates,
      })
    : EMPTY;

  return (
    <PageBody>
      <div className="flex flex-col gap-3">
        <Breadcrumb
          items={[
            { label: "Katalog" },
            { label: "Model", href: "/models" },
            { label: "Tambah model" },
          ]}
        />
        <PageHeader title="Tambah model" />
      </div>
      <ModelForm manufacturers={manufacturers} initial={initial} duplicateOf={source?.label} />
    </PageBody>
  );
}
