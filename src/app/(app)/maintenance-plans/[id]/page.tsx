import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { PlanActions } from "@/components/sirama/plan-actions";
import { PlanStatus } from "@/components/sirama/plan-status";
import { WoStatusBadge } from "@/components/sirama/wo-status-badge";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { DataTable } from "@/components/ui/data-table";
import { todayWIB } from "@/domain/dates";
import { formatDate, formatInterval } from "@/lib/format";
import { requireUser } from "@/server/authz";
import { loadPlan } from "../load";

export async function generateMetadata({
  params,
}: PageProps<"/maintenance-plans/[id]">): Promise<Metadata> {
  const plan = await loadPlan((await params).id);
  return { title: plan?.title ?? "Halaman tidak ditemukan" };
}

const linkClass =
  "sr-id rounded-control text-air outline-none hover:underline focus-visible:shadow-ring-focus";

/**
 * HAL-18 Detail maintenance plan (design.md §9, TPL-02 seksi berurutan; US-MP-01): status,
 * device (tautan), interval, tenggat berikutnya, teknisi bawaan, checklist, lalu tabel WO yang
 * dihasilkan (terbaru dulu). Semua peran; Admin: Ubah, dan menu Nonaktifkan/Aktifkan serta
 * Hapus (MOD-06).
 */
export default async function PlanDetailPage({ params }: PageProps<"/maintenance-plans/[id]">) {
  const user = await requireUser();
  const plan = await loadPlan((await params).id);
  if (!plan) notFound();
  const canManage = user.role === "admin";

  return (
    <PageBody>
      <div className="flex flex-col gap-3">
        <Breadcrumb
          items={[
            { label: "Maintenance" },
            { label: "Maintenance plan", href: "/maintenance-plans" },
            { label: plan.title },
          ]}
        />
        <PageHeader
          title={plan.title}
          actions={
            canManage ? (
              <PlanActions
                today={todayWIB()}
                plan={{
                  id: plan.id,
                  title: plan.title,
                  active: plan.active,
                  nextDue: plan.nextDue,
                  intervalValue: plan.intervalValue,
                  intervalUnit: plan.intervalUnit,
                  device: { name: plan.device.name, status: plan.device.status },
                  itemCount: plan.items.length,
                  workOrderCount: plan.workOrders.length,
                  openWos: plan.openWos,
                }}
              />
            ) : null
          }
        >
          <div data-testid="plan-status">
            <PlanStatus active={plan.active} />
          </div>
        </PageHeader>
      </div>

      <section aria-labelledby="plan-info" className="flex flex-col gap-3">
        <h2 id="plan-info" className="sr-only">
          Info maintenance plan
        </h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2 text-body">
          <dt className="text-ink-muted">Device</dt>
          <dd>
            <Link href={`/devices/${plan.device.id}`} className={linkClass}>
              {plan.device.name}
            </Link>
          </dd>
          <dt className="text-ink-muted">Interval</dt>
          <dd className="text-ink">{formatInterval(plan.intervalValue, plan.intervalUnit)}</dd>
          <dt className="text-ink-muted">Tenggat berikutnya</dt>
          <dd className="text-ink">{formatDate(plan.nextDue)}</dd>
          <dt className="text-ink-muted">Teknisi bawaan</dt>
          <dd className="text-ink">{plan.technician?.name ?? "—"}</dd>
        </dl>
      </section>

      <section aria-labelledby="plan-checklist" className="flex flex-col gap-3">
        <h2 id="plan-checklist" className="text-section-title text-ink">
          Checklist
        </h2>
        <ol className="flex list-decimal flex-col gap-1 pl-6 text-body text-ink">
          {plan.items.map((item, index) => (
            <li key={`${index}-${item}`}>{item}</li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="plan-work-orders" className="flex flex-col gap-3">
        <h2 id="plan-work-orders" className="text-section-title text-ink">
          Work order yang dihasilkan
        </h2>
        {plan.workOrders.length === 0 ? (
          <p className="text-body text-ink-muted">
            Belum ada work order dari maintenance plan ini.
          </p>
        ) : (
          <DataTable
            label="Work order yang dihasilkan"
            columns={[
              { key: "number", header: "Nomor" },
              { key: "due", header: "Tenggat" },
              { key: "technician", header: "Teknisi" },
              { key: "status", header: "Status" },
            ]}
            rows={plan.workOrders.map((wo) => ({
              key: wo.id,
              cells: [
                <span key="number" className="font-mono text-code">
                  {wo.number}
                </span>,
                formatDate(wo.due),
                wo.technicianName ?? "—",
                <WoStatusBadge key="status" status={wo.status} />,
              ],
            }))}
          />
        )}
      </section>
    </PageBody>
  );
}
