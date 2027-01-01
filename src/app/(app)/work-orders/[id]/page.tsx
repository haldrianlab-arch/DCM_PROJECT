import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ImpactPanel } from "@/components/sirama/impact-panel";
import { WoStatusWithOverdue } from "@/components/sirama/overdue-badge";
import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { AssignTechnicianButton, WoAdminActions } from "@/components/sirama/wo-actions";
import { WoChecklist } from "@/components/sirama/wo-checklist";
import { WoOrigin } from "@/components/sirama/wo-origin";
import { WoPhotos } from "@/components/sirama/wo-photos";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Notice } from "@/components/ui/notice";
import { todayWIB } from "@/domain/dates";
import { ASSIGN_PARAM } from "@/domain/notification-messages";
import {
  NO_TECHNICIAN_NOTICE,
  NO_TECHNICIAN_TEXT,
  startProblemMessage,
} from "@/domain/work-order-messages";
import { canWorkOn, nextDueAfterClose, startProblem } from "@/domain/work-order-rules";
import { formatDate } from "@/lib/format";
import { paramOf } from "@/lib/list-params";
import { WO_TYPE_LABEL } from "@/lib/labels";
import { requireUser } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { getImpactPanel } from "@/server/queries/cables";
import { getTechnicianOptions } from "@/server/queries/work-orders";
import { loadWorkOrder } from "../load";

export async function generateMetadata({
  params,
}: PageProps<"/work-orders/[id]">): Promise<Metadata> {
  const wo = await loadWorkOrder((await params).id);
  return { title: wo ? `${wo.number} ${wo.title}` : "Halaman tidak ditemukan" };
}

const linkClass =
  "sr-id rounded-control text-air outline-none hover:underline focus-visible:shadow-ring-focus";

/**
 * HAL-15 Detail work order (design.md §9, TPL-02 seksi berurutan; US-WO-03, 04, 06,
 * US-IMP-02 AC3). Semua peran membaca; Teknisi yang ditugaskan dan Admin mengerjakan lewat
 * KOM-37; Admin mengganti teknisi (MOD-08) dan membatalkan (MOD-07). Dibuka dari notifikasi
 * "WO belum punya teknisi" (`?tugaskan=1`), MOD-08 langsung terbuka bila WO masih tanpa teknisi
 * (design.md HAL-05; PR 11). Foto bukti (US-PHOTO-01, PR 14) tampil di antara checklist dan
 * catatan hasil.
 */
export default async function WorkOrderDetailPage({
  params,
  searchParams,
}: PageProps<"/work-orders/[id]">) {
  const user = await requireUser();
  const wo = await loadWorkOrder((await params).id);
  if (!wo) notFound();
  const db = getDb();
  const isAdmin = user.role === "admin";
  const [impact, technicians] = await Promise.all([
    getImpactPanel(db, wo.device.id),
    isAdmin ? getTechnicianOptions(db) : Promise.resolve([]),
  ]);
  const today = todayWIB();
  const canWork = canWorkOn(user, { technicianId: wo.technician?.id ?? null });
  const problem =
    wo.status === "scheduled"
      ? startProblem({ status: wo.status, technician: wo.technician, device: wo.device })
      : null;
  const startBlocked = problem
    ? startProblemMessage(problem, {
        number: wo.number,
        status: wo.status,
        technicianName: wo.technician?.name ?? null,
        device: wo.device,
      })
    : null;
  const header = {
    id: wo.id,
    number: wo.number,
    status: wo.status,
    technicianId: wo.technician?.id ?? null,
    deviceCategory: wo.device.category,
  };
  const cancelImpact = {
    plan: wo.plan ? { title: wo.plan.title, nextDue: nextDueAfterClose(wo.due, wo.plan) } : null,
    deviceBackToActive:
      wo.status === "in_progress" && wo.otherInProgress.length === 0 ? wo.device.name : null,
  };
  const noTechnician = !wo.technician && (wo.status === "scheduled" || wo.status === "in_progress");
  const openAssign = isAdmin && noTechnician && paramOf(await searchParams, ASSIGN_PARAM) === "1";

  return (
    <PageBody>
      <div className="flex flex-col gap-3">
        <Breadcrumb
          items={[
            { label: "Maintenance" },
            { label: "Work order", href: "/work-orders" },
            { label: wo.number },
          ]}
        />
        <PageHeader
          title={`${wo.number} ${wo.title}`}
          actions={
            isAdmin ? (
              <WoAdminActions wo={header} technicians={technicians} cancelImpact={cancelImpact} />
            ) : null
          }
        >
          <div className="flex flex-wrap items-center gap-2" data-testid="wo-status">
            <WoStatusWithOverdue status={wo.status} due={wo.due} today={today} />
            <span className="text-small text-ink-muted">{WO_TYPE_LABEL[wo.type]}</span>
          </div>
        </PageHeader>
      </div>

      <section aria-labelledby="wo-info" className="flex flex-col gap-3">
        <h2 id="wo-info" className="sr-only">
          Info work order
        </h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2 text-body">
          <dt className="text-ink-muted">Device</dt>
          <dd className="flex flex-wrap gap-x-2">
            <Link href={`/devices/${wo.device.id}`} className={linkClass}>
              {wo.device.name}
            </Link>
            <span className="sr-id text-ink-muted">{wo.device.location}</span>
          </dd>
          <dt className="text-ink-muted">Teknisi</dt>
          <dd className="text-ink" data-testid="wo-technician">
            {wo.technician ? wo.technician.name : <em>{NO_TECHNICIAN_TEXT}</em>}
          </dd>
          <dt className="text-ink-muted">Tenggat</dt>
          <dd className="text-ink">{formatDate(wo.due)}</dd>
          {wo.problem ? (
            <>
              <dt className="text-ink-muted">Deskripsi masalah</dt>
              <dd className="whitespace-pre-line text-ink">{wo.problem}</dd>
            </>
          ) : null}
        </dl>
      </section>

      {noTechnician ? (
        <div className="flex flex-col items-start gap-3">
          <Notice variant="warning">{NO_TECHNICIAN_NOTICE}</Notice>
          {isAdmin ? (
            <AssignTechnicianButton
              wo={header}
              technicians={technicians}
              initialOpen={openAssign}
            />
          ) : null}
        </div>
      ) : null}

      <ImpactPanel deviceName={wo.device.name} panel={impact} compact />

      <WoChecklist
        wo={{
          id: wo.id,
          status: wo.status,
          resultNote: wo.resultNote,
          cancelReason: wo.cancelReason,
          completedAt: wo.completedAt?.toISOString() ?? null,
          cancelledAt: wo.cancelledAt?.toISOString() ?? null,
        }}
        items={wo.items.map((item) => ({ id: item.id, text: item.text, done: item.done }))}
        canWork={canWork}
        startBlocked={startBlocked}
        photos={
          <WoPhotos
            wo={{ id: wo.id, number: wo.number, status: wo.status }}
            photos={wo.photos.map((photo) => ({ id: photo.id, fileName: photo.fileName }))}
            canWork={canWork}
          />
        }
      />

      <WoOrigin wo={wo} />
    </PageBody>
  );
}
