"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { errorProps, useActionSubmit } from "@/components/sirama/use-action-submit";
import { Button } from "@/components/ui/button";
import { FormError, FormField } from "@/components/ui/form-field";
import { PasswordInput } from "@/components/ui/password-input";
import { useToast } from "@/components/ui/toast";
import { changePasswordSchema, type ChangePasswordInput } from "@/domain/schemas/account";
import { PASSWORD_CHANGED_HINT, PASSWORD_CHANGED_TITLE } from "@/domain/user-messages";
import { changeOwnPassword } from "@/server/actions/account";

const EMPTY: ChangePasswordInput = { currentPassword: "", newPassword: "", confirmPassword: "" };
const FIELDS = new Set(Object.keys(EMPTY));

/**
 * Seksi Ganti password HAL-31 (US-AUTH-04): password lama, password baru, ulangi password baru,
 * tombol "Simpan password". Pesan di kolomnya; setelah berhasil form dikosongkan dan toast
 * menyebut sesi lain sudah diakhiri.
 */
export function ChangePasswordForm() {
  const toast = useToast();
  const form = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: EMPTY,
    mode: "onTouched",
  });
  const { error, pending, run } = useActionSubmit(form, (key) => FIELDS.has(key));
  const errors = form.formState.errors;

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={form.handleSubmit((values) =>
        run(
          () => changeOwnPassword(values),
          () => {
            form.reset(EMPTY);
            toast({ title: PASSWORD_CHANGED_TITLE, description: PASSWORD_CHANGED_HINT });
          },
        ),
      )}
    >
      <FormField
        label="Password lama"
        htmlFor="current-password"
        error={errors.currentPassword?.message}
      >
        <PasswordInput
          id="current-password"
          autoComplete="current-password"
          {...form.register("currentPassword")}
          {...errorProps("current-password", errors.currentPassword?.message)}
        />
      </FormField>
      <FormField label="Password baru" htmlFor="new-password" error={errors.newPassword?.message}>
        <PasswordInput
          id="new-password"
          autoComplete="new-password"
          {...form.register("newPassword")}
          {...errorProps("new-password", errors.newPassword?.message)}
        />
      </FormField>
      <FormField
        label="Ulangi password baru"
        htmlFor="confirm-password"
        error={errors.confirmPassword?.message}
      >
        <PasswordInput
          id="confirm-password"
          autoComplete="new-password"
          {...form.register("confirmPassword")}
          {...errorProps("confirm-password", errors.confirmPassword?.message)}
        />
      </FormField>
      {error ? <FormError message={error} /> : null}
      <div>
        <Button type="submit" disabled={pending}>
          Simpan password
        </Button>
      </div>
    </form>
  );
}
