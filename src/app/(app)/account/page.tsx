import type { Metadata } from "next";

import { ChangePasswordForm } from "@/components/sirama/change-password-form";
import { ThemeSwitcher } from "@/components/sirama/theme-switcher";
import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { THEME_HINT, THEME_SECTION_TITLE } from "@/domain/theme";
import { ROLE_LABEL, SKILL_LABEL } from "@/lib/labels";
import { requireUser } from "@/server/authz";

export const metadata: Metadata = { title: "Akun saya" };

/**
 * HAL-31 Akun saya (design.md §9, TPL-02; US-AUTH-04, rencana PR 16): data akun sendiri yang
 * hanya dibaca (nama, email, peran, keahlian Teknisi), seksi Tampilan (tema, PR 17), lalu seksi
 * Ganti password. Semua peran.
 * Nama, email, peran, dan keahlian diubah Admin lewat HAL-26.
 */
export default async function AccountPage() {
  const user = await requireUser();

  return (
    <PageBody>
      <div className="flex flex-col gap-3">
        <Breadcrumb items={[{ label: "Akun saya" }]} />
        <PageHeader title="Akun saya" />
      </div>

      <section aria-labelledby="account-info" className="flex flex-col gap-3">
        <h2 id="account-info" className="text-section-title text-ink">
          Data akun
        </h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2 text-body">
          <dt className="text-ink-muted">Nama</dt>
          <dd className="text-ink">{user.name}</dd>
          <dt className="text-ink-muted">Email</dt>
          <dd className="break-all text-ink">{user.email}</dd>
          <dt className="text-ink-muted">Peran</dt>
          <dd className="text-ink">{ROLE_LABEL[user.role]}</dd>
          {user.role === "technician" && user.skill ? (
            <>
              <dt className="text-ink-muted">Keahlian</dt>
              <dd className="text-ink">{SKILL_LABEL[user.skill]}</dd>
            </>
          ) : null}
        </dl>
        <p className="text-small text-ink-muted">
          Nama, email, dan peran diubah oleh Admin di halaman User.
        </p>
      </section>

      <section aria-labelledby="appearance" className="flex flex-col gap-3 md:items-start">
        <h2 id="appearance" className="text-section-title text-ink">
          {THEME_SECTION_TITLE}
        </h2>
        <ThemeSwitcher />
        <p className="text-small text-ink-muted">{THEME_HINT}</p>
      </section>

      <section aria-labelledby="change-password" className="flex max-w-form-max flex-col gap-4">
        <h2 id="change-password" className="text-section-title text-ink">
          Ganti password
        </h2>
        <ChangePasswordForm />
      </section>
    </PageBody>
  );
}
