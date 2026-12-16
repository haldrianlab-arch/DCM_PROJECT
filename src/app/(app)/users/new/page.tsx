import type { Metadata } from "next";

import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { UserForm } from "@/components/sirama/user-form";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { requireRole } from "@/server/authz";

export const metadata: Metadata = { title: "Tambah user" };

/** HAL-26 Form user, mode tambah (US-AUTH-02 AC1). Hanya Admin; peran lain HAL-29. */
export default async function NewUserPage() {
  await requireRole("admin");
  return (
    <PageBody>
      <div className="flex flex-col gap-3">
        <Breadcrumb
          items={[
            { label: "Administrasi" },
            { label: "User", href: "/users" },
            { label: "Tambah user" },
          ]}
        />
        <PageHeader title="Tambah user" />
      </div>
      <UserForm initial={{ name: "", email: "", password: "", role: "", skill: null }} />
    </PageBody>
  );
}
