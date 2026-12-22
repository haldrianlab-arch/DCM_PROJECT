import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { PlanForm } from "@/components/sirama/plan-form";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { todayWIB } from "@/domain/dates";
import { requireRole } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { getImpactPanel } from "@/server/queries/cables";
import { getPlanFormOptions } from "@/server/queries/plans";
import { loadPlan } from "../../load";

export const metadata: Metadata = { title: "Ubah maintenance plan" };

/**
 * HAL-17 Form maintenance plan, mode ubah (design.md §9). Device tetap (keputusan PR 9, P2);
 * tenggat berlabel "Tenggat berikutnya" dan terkunci selama ada WO terbuka (P2). Batal dan
 * Simpan kembali ke HAL-18. Hanya Admin; peran lain HAL-29.
 */
export default async function EditPlanPage({ params }: PageProps<"/maintenance-plans/[id]/edit">) {
  await requireRole("admin");
  const plan = await loadPlan((await params).id);
  if (!plan) notFound();
  const db = getDb();
  const [options, impact] = await Promise.all([
    getPlanFormOptions(db, plan.device.id),
    getImpactPanel(db, plan.device.id),
  ]);

  return (
    <PageBody>
      <div className="flex flex-col gap-3">
        <Breadcrumb
          items={[
            { label: "Maintenance" },
            { label: "Maintenance plan", href: "/maintenance-plans" },
            { label: plan.title, href: `/maintenance-plans/${plan.id}` },
            { label: "Ubah" },
          ]}
        />
        <PageHeader title="Ubah maintenance plan" />
      </div>
      <PlanForm
        options={options}
        today={todayWIB()}
        initialImpact={impact}
        returnHref={`/maintenance-plans/${plan.id}`}
        plan={{ id: plan.id, storedDue: plan.nextDue, openWo: plan.openWos[0] ?? null }}
        initial={{
          deviceId: plan.device.id,
          title: plan.title,
          intervalValue: plan.intervalValue,
          intervalUnit: plan.intervalUnit,
          nextDue: plan.nextDue,
          defaultTechnicianId: plan.technician?.id ?? "",
          items: plan.items.map((text) => ({ text })),
        }}
      />
    </PageBody>
  );
}
