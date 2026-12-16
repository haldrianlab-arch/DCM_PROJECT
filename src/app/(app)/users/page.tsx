import { Plus, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { UserRowMenu } from "@/components/sirama/user-actions";
import { UserStatusBadge } from "@/components/sirama/user-status-badge";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { CellLink, DataTable, TablePagination } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterBar } from "@/components/ui/filter-bar";
import { ROLES } from "@/domain/roles";
import { ROLE_LABEL, SKILL_LABEL, USER_STATUS_LABEL, type UserStatus } from "@/lib/labels";
import { listHref, listParams, pageSummary, paramOf, PAGE_SIZE } from "@/lib/list-params";
import { requireRole } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { listUsers } from "@/server/queries/users";

export const metadata: Metadata = { title: "User" };

const STATUSES: readonly UserStatus[] = ["active", "inactive"];

function AddUserButton() {
  return (
    <Button asChild>
      <Link href="/users/new">
        <Plus aria-hidden />
        Tambah user
      </Link>
    </Button>
  );
}

/**
 * HAL-25 Daftar user (design.md §9, TPL-01; US-AUTH-02). Kolom nama, email, peran, keahlian
 * (Teknisi), status. Cari nama atau email; filter peran dan status. Hanya Admin (AC4): peran
 * lain melihat HAL-29. Klik baris membuka form ubah (tidak ada halaman detail user).
 */
export default async function UsersPage({ searchParams }: PageProps<"/users">) {
  const current = await requireRole("admin");
  const raw = await searchParams;
  const params = listParams(raw);
  const filters = {
    role: ROLES.find((role) => role === paramOf(raw, "role")),
    status: STATUSES.find((status) => status === paramOf(raw, "status")),
  };
  const result = await listUsers(getDb(), { ...params, ...filters });
  const href = (page: number) =>
    listHref("/users", { q: params.q, role: filters.role, status: filters.status, page });
  const filtered = !!params.q || !!filters.role || !!filters.status;

  return (
    <PageBody>
      <div className="flex flex-col gap-3">
        <Breadcrumb items={[{ label: "Administrasi" }, { label: "User" }]} />
        <PageHeader title="User" actions={<AddUserButton />} />
      </div>
      <div className="flex flex-col gap-4">
        <FilterBar
          searchLabel="Cari nama atau email"
          filters={[
            {
              key: "role",
              label: "Peran",
              options: ROLES.map((role) => ({ value: role, label: ROLE_LABEL[role] })),
            },
            {
              key: "status",
              label: "Status",
              options: STATUSES.map((status) => ({
                value: status,
                label: USER_STATUS_LABEL[status],
              })),
            },
          ]}
        />
        {result.total === 0 ? (
          <EmptyState
            icon={Users}
            message={filtered ? "Tidak ada user yang cocok." : "Belum ada user."}
            action={filtered ? null : <AddUserButton />}
          />
        ) : (
          <>
            <DataTable
              label="Daftar user"
              withMenu
              columns={[
                { key: "name", header: "Nama" },
                { key: "email", header: "Email" },
                { key: "role", header: "Peran" },
                { key: "skill", header: "Keahlian" },
                { key: "status", header: "Status" },
              ]}
              rows={result.rows.map((row) => ({
                key: row.id,
                href: `/users/${row.id}/edit`,
                cells: [
                  <CellLink key="name" href={`/users/${row.id}/edit`}>
                    {row.name}
                  </CellLink>,
                  row.email,
                  ROLE_LABEL[row.role],
                  row.role === "technician" && row.skill ? SKILL_LABEL[row.skill] : "—",
                  <UserStatusBadge key="status" active={row.active} />,
                ],
                menu: <UserRowMenu user={row} isSelf={row.id === current.id} />,
              }))}
            />
            <TablePagination
              summary={pageSummary(result.page, result.total, "user")}
              prevHref={result.page > 1 ? href(result.page - 1) : undefined}
              nextHref={result.page * PAGE_SIZE < result.total ? href(result.page + 1) : undefined}
            />
          </>
        )}
      </div>
    </PageBody>
  );
}
