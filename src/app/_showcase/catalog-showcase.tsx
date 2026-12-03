"use client";

/**
 * Contoh komponen PR 5 untuk `/dev/components` (tech.md §10): kotak centang (KOM-08), pilihan
 * tersegmen (KOM-09), dan editor port template (KOM-39) dengan pola rentang.
 */
import { zodResolver } from "@hookform/resolvers/zod";
import * as React from "react";
import { useFieldArray, useForm } from "react-hook-form";

import { PortTemplateEditor } from "@/components/sirama/port-template-editor";
import { CheckboxField } from "@/components/ui/checkbox";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { modelSchema, type ModelFormValues } from "@/domain/schemas/catalog";

const CATEGORY_OPTIONS = [
  { value: "it", label: "IT" },
  { value: "facility", label: "Fasilitas" },
] as const;

export function CatalogShowcase() {
  const [fullDepth, setFullDepth] = React.useState(true);
  const [category, setCategory] = React.useState<"it" | "facility">("it");
  const form = useForm<ModelFormValues, unknown, unknown>({
    resolver: zodResolver(modelSchema),
    defaultValues: {
      manufacturerId: "",
      name: "",
      heightU: 1,
      fullDepth: true,
      maxPowerW: null,
      portTemplates: [
        { name: "port[1-48]", kind: "data", connector: "RJ45", isUplink: false },
        { name: "PSU1", kind: "power_inlet", connector: "C14", isUplink: false },
      ],
    },
  });
  const ports = useFieldArray({ control: form.control, name: "portTemplates" });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-6">
        <CheckboxField
          id="showcase-full-depth"
          label="Full-depth"
          checked={fullDepth}
          onCheckedChange={(checked) => setFullDepth(checked === true)}
        />
        <CheckboxField id="showcase-disabled" label="Uplink (nonaktif)" disabled />
        <SegmentedControl
          label="Kategori"
          options={[...CATEGORY_OPTIONS]}
          value={category}
          onChange={setCategory}
        />
      </div>
      <div className="max-w-form-max">
        <PortTemplateEditor form={form} ports={ports} />
      </div>
    </div>
  );
}
