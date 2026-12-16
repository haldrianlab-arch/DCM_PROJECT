import { RotateCcwClock } from "lucide-react";
import type { Metadata } from "next";

import { AuditTable } from "@/components/sirama/audit-table";
import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { TablePagination } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterBar } from "@/components/ui/filter-bar";
import { isIsoDate } from "@/domain/dates";
import { AUDIT_ENTITIES } from "@/domain/enums";
import { AUDIT_ENTITY_LABEL, SYSTEM_ACTOR_LABEL } from "@/lib/labels";
import { listHref, pageSummary, paramOf, PAGE_SIZE } from "@/lib/list-params";
import { requireRole } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { listAuditLogs, SYSTEM_ACTOR } from "@/server/queries/audit";
import { getUserOptions } from "@/server/queries/users";

export const metadata: Metadata = { title: "Audit log" };

/**
 * HAL-27 Audit log (design.md §9, TPL-01 tanpa tombol tambah; US-AUD-01). Kolom waktu, pelaku
 * (nama user atau "Sistem"), aksi, jenis objek, nama objek; terbaru dulu. Filter pelaku, jenis
 * objek, dan rentang tanggal WIB (AC2). Klik baris membuka MOD-09. Tidak ada aksi ubah atau
 * hapus (AC3). Hanya Admin (PRD §5): peran lain melihat HAL-29.
 */
export default async function AuditLogPage({ searchParams }: PageProps<"/audit-log">) {
  await requireRole("admin");
  const raw = await searchParams;
  const db = getDb();
  const users = await getUserOptions(db);
  const actorParam = paramOf(raw, "actor");
  const actor =
    actorParam === SYSTEM_ACTOR || users.some((u) => u.id === actorParam) ? actorParam : undefined;
  const entityType = AUDIT_ENTITIES.find((entity) => entity === paramOf(raw, "entity"));
  const fromParam = paramOf(raw, "from");
  const toParam = paramOf(raw, "to");
  let from = fromParam && isIsoDate(fromParam) ? fromParam : undefined;
  let to = toParam && isIsoDate(toParam) ? toParam : undefined;
  // Tanggal akhir sebelum tanggal awal: filter tanggal diabaikan, pesannya tampil di bar filter.
  if (from && to && to < from) {
    from = undefined;
    to = undefined;
  }
  const page = Number(paramOf(raw, "page"));
  const result = await listAuditLogs(db, {
    page: Number.isInteger(page) && page >= 1 ? page : 1,
    actor,
    entityType,
    from,
    to,
  });
  const href = (target: number) =>
    listHref("/audit-log", { actor, entity: entityType, from, to, page: target });
  const filtered = !!actor || !!entityType || !!from || !!to;

  return (
    <PageBody>
      <div className="flex flex-col gap-3">
        <Breadcrumb items={[{ label: "Administrasi" }, { label: "Audit log" }]} />
        <PageHeader title="Audit log" />
      </div>
      <div className="flex flex-col gap-4">
        <FilterBar
          filters={[
            {
              key: "actor",
              label: "Pelaku",
              options: [
                { value: SYSTEM_ACTOR, label: SYSTEM_ACTOR_LABEL },
                ...users.map((u) => ({ value: u.id, label: u.name })),
              ],
            },
            {
              key: "entity",
              label: "Jenis objek",
              options: AUDIT_ENTITIES.map((entity) => ({
                value: entity,
                label: AUDIT_ENTITY_LABEL[entity],
              })),
            },
          ]}
          dateRange={{ label: "Tanggal", fromKey: "from", toKey: "to" }}
        />
        {result.total === 0 ? (
          <EmptyState
            icon={RotateCcwClock}
            message={filtered ? "Tidak ada catatan yang cocok." : "Belum ada perubahan tercatat."}
          />
        ) : (
          <>
            <AuditTable label="Audit log" entries={result.rows} />
            <TablePagination
              summary={pageSummary(result.page, result.total, "catatan")}
              prevHref={result.page > 1 ? href(result.page - 1) : undefined}
              nextHref={result.page * PAGE_SIZE < result.total ? href(result.page + 1) : undefined}
            />
          </>
        )}
      </div>
    </PageBody>
  );
}
