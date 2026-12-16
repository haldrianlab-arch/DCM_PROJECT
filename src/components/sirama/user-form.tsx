"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { Controller, useForm, useWatch, type Resolver } from "react-hook-form";

import { ResetPasswordDialog } from "@/components/sirama/reset-password-dialog";
import { errorProps, useActionSubmit } from "@/components/sirama/use-action-submit";
import { useUnsavedGuard } from "@/components/sirama/use-unsaved-guard";
import { Button } from "@/components/ui/button";
import { FormError, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useToast } from "@/components/ui/toast";
import { ROLES, SKILLS, type Role, type Skill } from "@/domain/roles";
import { createUserSchema, updateUserSchema } from "@/domain/schemas/users";
import { OWN_EMAIL_CHANGED_HINT } from "@/domain/user-messages";
import { SELF_ACTION_MESSAGE } from "@/domain/user-rules";
import { ROLE_LABEL, SKILL_LABEL } from "@/lib/labels";
import { createUser, updateUser } from "@/server/actions/users";

export type UserFormState = {
  id?: string;
  name: string;
  email: string;
  password: string;
  role: Role | "";
  skill: Skill | null;
};

const FIELDS = new Set(["name", "email", "password", "role", "skill"]);
const ROLE_OPTIONS = ROLES.map((value) => ({ value, label: ROLE_LABEL[value] }));
const SKILL_OPTIONS = SKILLS.map((value) => ({ value, label: SKILL_LABEL[value] }));
const RETURN_HREF = "/users";

/**
 * HAL-26 Form user (design.md §9, TPL-03; US-AUTH-02 AC1, AC2, AC5). Field: nama, email,
 * password awal (hanya mode tambah), peran (KOM-09), keahlian (KOM-09, hanya bila Teknisi).
 * Mode ubah: tombol sekunder "Atur ulang password" membuka MOD-12. Akun sendiri: peran terkunci
 * dan tanpa atur ulang password (US-AUTH-02 AC6). Server memeriksa ulang semuanya.
 */
export function UserForm({
  initial,
  isSelf = false,
}: {
  initial: UserFormState;
  /** Mode ubah untuk akun Admin yang sedang login. */
  isSelf?: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const editing = !!initial.id;
  const form = useForm<UserFormState, unknown, unknown>({
    // Peran boleh kosong di form (belum dipilih → "Pilih peran."), jadi tipe isian form lebih
    // longgar daripada masukan skema; skema tetap yang memvalidasi.
    resolver: zodResolver(editing ? updateUserSchema : createUserSchema) as unknown as Resolver<
      UserFormState,
      unknown,
      unknown
    >,
    defaultValues: initial,
    mode: "onTouched",
  });
  const { error, pending, run } = useActionSubmit(form, (key) => FIELDS.has(key));
  const { leave, dialog } = useUnsavedGuard(form.formState.isDirty && !pending);
  const [resetOpen, setResetOpen] = React.useState(false);
  const errors = form.formState.errors;
  const role = useWatch({ control: form.control, name: "role" });

  const onSubmit = form.handleSubmit(() => {
    const values = form.getValues();
    const fields = {
      name: values.name,
      email: values.email,
      role: values.role,
      skill: values.role === "technician" ? values.skill : null,
    };
    run<{ id: string }>(
      () =>
        editing
          ? updateUser({ ...fields, id: initial.id })
          : createUser({ ...fields, password: values.password }),
      () => {
        // Akun sendiri dengan email baru: sesi tetap berjalan, email baru dipakai saat login
        // berikutnya (keputusan PR 8).
        const ownEmailChanged =
          isSelf && fields.email.trim().toLowerCase() !== initial.email.toLowerCase();
        toast({
          title: "User tersimpan",
          description: ownEmailChanged ? OWN_EMAIL_CHANGED_HINT : undefined,
        });
        router.push(RETURN_HREF);
      },
    );
  });

  return (
    <>
      <form onSubmit={onSubmit} noValidate className="flex max-w-form-max flex-col gap-6">
        <FormError message={error} />

        <FormField label="Nama" htmlFor="user-name" error={errors.name?.message}>
          <Input
            id="user-name"
            autoComplete="off"
            {...form.register("name")}
            {...errorProps("user-name", errors.name?.message)}
          />
        </FormField>

        <FormField label="Email" htmlFor="user-email" error={errors.email?.message}>
          <Input
            id="user-email"
            type="email"
            autoComplete="off"
            {...form.register("email")}
            {...errorProps("user-email", errors.email?.message)}
          />
        </FormField>

        {editing ? null : (
          <FormField label="Password awal" htmlFor="user-password" error={errors.password?.message}>
            <PasswordInput
              id="user-password"
              autoComplete="new-password"
              {...form.register("password")}
              {...errorProps("user-password", errors.password?.message)}
            />
          </FormField>
        )}

        <FormField
          label="Peran"
          htmlFor="user-role"
          error={errors.role?.message}
          hint={isSelf ? SELF_ACTION_MESSAGE.change_role : undefined}
        >
          <Controller
            control={form.control}
            name="role"
            render={({ field }) => (
              <SegmentedControl
                id="user-role"
                label="Peran"
                options={ROLE_OPTIONS}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                disabled={isSelf}
                className="md:self-start"
                invalid={!!errors.role}
                aria-describedby={errors.role ? "user-role-error" : undefined}
              />
            )}
          />
        </FormField>

        {role === "technician" ? (
          <FormField label="Keahlian" htmlFor="user-skill" error={errors.skill?.message}>
            <Controller
              control={form.control}
              name="skill"
              render={({ field }) => (
                <SegmentedControl
                  id="user-skill"
                  label="Keahlian"
                  options={SKILL_OPTIONS}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  className="md:self-start"
                  invalid={!!errors.skill}
                  aria-describedby={errors.skill ? "user-skill-error" : undefined}
                />
              )}
            />
          </FormField>
        ) : null}

        {editing && !isSelf && initial.id ? (
          <div>
            <Button type="button" variant="secondary" onClick={() => setResetOpen(true)}>
              <KeyRound aria-hidden />
              Atur ulang password
            </Button>
          </div>
        ) : null}

        <div className="sticky bottom-(--spacing-bottom-nav-height) z-20 -mx-4 flex justify-end gap-2 border-t border-line bg-surface px-4 py-3 md:static md:mx-0 md:border-0 md:bg-transparent md:p-0">
          <Button
            type="button"
            variant="secondary"
            size="lg"
            className="flex-1 md:h-control-height md:flex-none md:px-3"
            disabled={pending}
            onClick={() => leave(RETURN_HREF)}
          >
            Batal
          </Button>
          <Button
            type="submit"
            size="lg"
            className="flex-1 md:h-control-height md:flex-none md:px-3"
            loading={pending}
            // Mode ubah: nonaktif sampai ada isian yang berubah (design.md §6.2).
            disabled={editing && !form.formState.isDirty}
          >
            Simpan user
          </Button>
        </div>
        {dialog}
      </form>
      {/* Di luar <form>: event submit dari portal modal ikut merambat lewat pohon React. */}
      {editing && !isSelf && initial.id ? (
        <ResetPasswordDialog
          user={{ id: initial.id, name: initial.name }}
          open={resetOpen}
          onOpenChange={setResetOpen}
        />
      ) : null}
    </>
  );
}
