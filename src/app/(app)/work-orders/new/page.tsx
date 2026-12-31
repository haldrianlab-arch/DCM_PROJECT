import type { Metadata } from "next";

import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { WoForm, WoPreventiveHint } from "@/components/sirama/wo-form";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { todayWIB } from "@/domain/dates";
import { paramOf } from "@/lib/list-params";
import { requireRole } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { getImpactPanel } from "@/server/queries/cables";
import { getPlanFormOptions } from "@/server/queries/plans";

export const metadata: Metadata = { title: "Buat WO korektif" };

/**
 * HAL-14 Form work order korektif (design.md §9; US-WO-02). Dari HAL-13: kosong. Dari HAL-10
 * "Buat WO korektif" (`?device=`): device terisi beserta panel dampaknya, dan Batal kembali ke
 * tab Maintenance. Device yang bukan Aktif/Maintenance diabaikan (BR-16). Pilihan device dan
 * teknisi sama dengan HAL-17. Hanya Admin; peran lain HAL-29.
 */
export default async function NewWorkOrderPage({ searchParams }: PageProps<"/work-orders/new">) {
  await requireRole("admin");
  const db = getDb();
  const options = await getPlanFormOptions(db);
  const deviceParam = paramOf(await searchParams, "device");
  const device = options.devices.find((d) => d.id === deviceParam);
  const impact = device ? await getImpactPanel(db, device.id) : null;

  return (
    <PageBody>
      <div className="flex flex-col gap-3">
        <Breadcrumb
          items={[
            { label: "Maintenance" },
            { label: "Work order", href: "/work-orders" },
            { label: "Buat WO korektif" },
          ]}
        />
        <PageHeader title="Buat WO korektif">
          <WoPreventiveHint />
        </PageHeader>
      </div>
      <WoForm
        options={options}
        today={todayWIB()}
        initialImpact={impact}
        returnHref={device ? `/devices/${device.id}?tab=maintenance` : "/work-orders"}
        initial={{
          deviceId: device?.id ?? "",
          title: "",
          problem: "",
          due: "",
          technicianId: "",
          items: [],
        }}
      />
    </PageBody>
  );
}
