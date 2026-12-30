import type { Metadata } from "next";

import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { PlanForm } from "@/components/sirama/plan-form";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { todayWIB } from "@/domain/dates";
import { paramOf } from "@/lib/list-params";
import { requireRole } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { getImpactPanel } from "@/server/queries/cables";
import { getPlanFormOptions } from "@/server/queries/plans";

export const metadata: Metadata = { title: "Tambah maintenance plan" };

/**
 * HAL-17 Form maintenance plan, mode tambah (design.md §9; US-MP-01 AC1). Dari HAL-16: kosong.
 * Dari tab Maintenance HAL-10 (`?device=`): device terisi beserta panel dampaknya, dan Batal
 * kembali ke tab itu. Device yang bukan Aktif/Maintenance diabaikan (BR-16). Setelah Simpan
 * menuju HAL-18. Hanya Admin; peran lain HAL-29.
 */
export default async function NewPlanPage({ searchParams }: PageProps<"/maintenance-plans/new">) {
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
            { label: "Maintenance plan", href: "/maintenance-plans" },
            { label: "Tambah maintenance plan" },
          ]}
        />
        <PageHeader title="Tambah maintenance plan" />
      </div>
      <PlanForm
        options={options}
        today={todayWIB()}
        initialImpact={impact}
        returnHref={device ? `/devices/${device.id}?tab=maintenance` : "/maintenance-plans"}
        initial={{
          deviceId: device?.id ?? "",
          title: "",
          intervalValue: null,
          intervalUnit: "month",
          nextDue: "",
          defaultTechnicianId: "",
          items: [{ text: "" }],
        }}
      />
    </PageBody>
  );
}
