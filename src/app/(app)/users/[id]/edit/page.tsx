import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { UserForm } from "@/components/sirama/user-form";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { requireRole } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { getUserForEdit } from "@/server/queries/users";

export const metadata: Metadata = { title: "Ubah user" };

/**
 * HAL-26 Form user, mode ubah (US-AUTH-02; AC5 lewat MOD-12). Hanya Admin; peran lain HAL-29.
 * Akun sendiri: peran terkunci dan tanpa atur ulang password (AC6).
 */
export default async function EditUserPage({ params }: PageProps<"/users/[id]/edit">) {
  const current = await requireRole("admin");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const target = await getUserForEdit(getDb(), id);
  if (!target) notFound();

  return (
    <PageBody>
      <div className="flex flex-col gap-3">
        <Breadcrumb
          items={[
            { label: "Administrasi" },
            { label: "User", href: "/users" },
            { label: `Ubah ${target.name}` },
          ]}
        />
        <PageHeader title="Ubah user" />
      </div>
      <UserForm
        isSelf={target.id === current.id}
        initial={{
          id: target.id,
          name: target.name,
          email: target.email,
          password: "",
          role: target.role,
          skill: target.skill,
        }}
      />
    </PageBody>
  );
}
