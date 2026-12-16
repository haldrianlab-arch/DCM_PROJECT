"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import * as React from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { FormDialog } from "@/components/sirama/form-dialog";
import { errorProps, useActionSubmit } from "@/components/sirama/use-action-submit";
import { FormField } from "@/components/ui/form-field";
import { PasswordInput } from "@/components/ui/password-input";
import { useToast } from "@/components/ui/toast";
import { passwordSchema } from "@/domain/schemas/users";
import { resetPasswordDescription, resetPasswordTitle } from "@/domain/user-messages";
import { resetUserPassword } from "@/server/actions/users";

const formSchema = z.object({ password: passwordSchema });

/**
 * MOD-12 Atur ulang password (design.md §10; US-AUTH-02 AC5): modal bergaya konfirmasi dengan
 * kolom password baru dan tombol merah. Setelah berhasil, password lama tidak berlaku dan semua
 * sesi user itu berakhir.
 */
export function ResetPasswordDialog({
  user,
  open,
  onOpenChange,
}: {
  user: { id: string; name: string };
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const toast = useToast();
  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: { password: "" },
    mode: "onTouched",
  });
  const { error, pending, run } = useActionSubmit(form, (key) => key === "password");
  const passwordError = form.formState.errors.password?.message;

  React.useEffect(() => {
    if (!open) form.reset({ password: "" });
  }, [open, form]);

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={resetPasswordTitle(user.name)}
      dirty={form.formState.isDirty}
      pending={pending}
      error={error}
      submitLabel="Atur ulang password"
      submitVariant="danger"
      onSubmit={form.handleSubmit((values) =>
        run(
          () => resetUserPassword({ id: user.id, password: values.password }),
          () => {
            onOpenChange(false);
            toast({ title: "Password diatur ulang" });
          },
        ),
      )}
    >
      <p className="text-body text-ink-muted">{resetPasswordDescription(user.name)}</p>
      <FormField label="Password baru" htmlFor="reset-password" error={passwordError}>
        <PasswordInput
          id="reset-password"
          autoComplete="new-password"
          {...form.register("password")}
          {...errorProps("reset-password", passwordError)}
        />
      </FormField>
    </FormDialog>
  );
}
