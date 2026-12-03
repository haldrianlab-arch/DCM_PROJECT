import { Pencil } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CatalogManager, ModelDetailMenu } from "@/components/sirama/catalog-manager";
import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { formatModelSpec, formatWatt } from "@/lib/format";
import { PORT_KIND_LABEL } from "@/lib/labels";
import { requireUser } from "@/server/authz";
import { loadModel } from "../load";

export async function generateMetadata({ params }: PageProps<"/models/[id]">): Promise<Metadata> {
  const model = await loadModel((await params).id);
  return { title: model?.label ?? "Halaman tidak ditemukan" };
}

/**
 * HAL-24 Detail model (design.md §9, TPL-02 seksi berurutan; US-CAT-02, US-CAT-03):
 * spesifikasi, tabel port template, dan device yang memakai model ini. Admin: Ubah (HAL-23),
 * menu titik tiga berisi Duplikat model dan Hapus (MOD-06).
 */
export default async function ModelDetailPage({ params }: PageProps<"/models/[id]">) {
  const user = await requireUser();
  const model = await loadModel((await params).id);
  if (!model) notFound();
  const canManage = user.role === "admin";

  return (
    <CatalogManager>
      <PageBody>
        <div className="flex flex-col gap-3">
          <Breadcrumb
            items={[
              { label: "Katalog" },
              { label: "Model", href: "/models" },
              { label: model.label },
            ]}
          />
          <PageHeader
            title={model.label}
            actions={
              canManage ? (
                <>
                  <Button variant="secondary" asChild>
                    <Link href={`/models/${model.id}/edit`}>
                      <Pencil aria-hidden />
                      Ubah
                    </Link>
                  </Button>
                  <ModelDetailMenu
                    model={{
                      id: model.id,
                      label: model.label,
                      deviceCount: model.deviceCount,
                      portCount: model.portTemplates.length,
                    }}
                  />
                </>
              ) : null
            }
          />
        </div>

        <section aria-labelledby="spec" className="flex flex-col gap-3">
          <h2 id="spec" className="text-section-title text-ink">
            Spesifikasi
          </h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2 text-body">
            <dt className="text-ink-muted">Manufacturer</dt>
            <dd className="text-ink">{model.manufacturerName}</dd>
            <dt className="text-ink-muted">Tinggi</dt>
            <dd className="text-ink">{formatModelSpec(model.heightU, model.fullDepth)}</dd>
            <dt className="text-ink-muted">Daya maksimum</dt>
            <dd className="text-ink">
              {model.maxPowerW === null ? "Tidak diketahui" : formatWatt(model.maxPowerW)}
            </dd>
          </dl>
        </section>

        <section aria-labelledby="ports" className="flex flex-col gap-3">
          <h2 id="ports" className="text-section-title text-ink">
            Port template ({model.portTemplates.length})
          </h2>
          {model.portTemplates.length === 0 ? (
            <p className="text-body text-ink-muted">Belum ada port template.</p>
          ) : (
            <DataTable
              label="Port template"
              columns={[
                { key: "name", header: "Nama" },
                { key: "kind", header: "Jenis" },
                { key: "connector", header: "Konektor" },
              ]}
              rows={model.portTemplates.map((port) => ({
                key: port.name,
                cells: [
                  <span key="name" className="flex items-center gap-2">
                    <span className="sr-id text-body-strong">{port.name}</span>
                    {port.isUplink ? (
                      <span className="text-small text-ink-muted">uplink</span>
                    ) : null}
                  </span>,
                  PORT_KIND_LABEL[port.kind],
                  port.connector ?? "—",
                ],
              }))}
            />
          )}
        </section>

        <section aria-labelledby="devices" className="flex flex-col gap-3">
          <h2 id="devices" className="text-section-title text-ink">
            Device dengan model ini ({model.deviceCount})
          </h2>
          {model.devices.length === 0 ? (
            <p className="text-body text-ink-muted">Belum ada device dengan model ini.</p>
          ) : (
            <ul className="flex flex-wrap gap-x-4 gap-y-2">
              {model.devices.map((device) => (
                <li key={device.id}>
                  <Link
                    href={`/devices/${device.id}`}
                    className="rounded-control sr-id text-body text-air outline-none hover:underline focus-visible:shadow-ring-focus"
                  >
                    {device.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </PageBody>
    </CatalogManager>
  );
}
