"use client";

import * as React from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";

import type { ActionResult } from "@/server/actions/result";

/**
 * Kirim isi form ke server action, lalu tampilkan pesan error di kolomnya (tech.md §7):
 * kunci `fieldErrors` yang dikenali form (`isField`) dipasang ke kolom itu dan kolom pertama
 * difokuskan; selebihnya tampil sebagai pesan tingkat form.
 */
export function useActionSubmit<T extends FieldValues>(
  form: Pick<UseFormReturn<T>, "setError">,
  isField: (key: string) => boolean,
) {
  const [error, setError] = React.useState<string>();
  const [pending, startTransition] = React.useTransition();

  const run = <R>(action: () => Promise<ActionResult<R>>, onSuccess: (data: R) => void) => {
    setError(undefined);
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        onSuccess(result.data);
        return;
      }
      let shown = false;
      for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
        if (isField(field)) {
          form.setError(field as Path<T>, { message }, { shouldFocus: !shown });
          shown = true;
        }
      }
      if (!shown) setError(result.message);
    });
  };

  return { error, pending, run };
}

/** Atribut aksesibilitas kolom yang punya pesan error (`<id>-error` dari FormField). */
export const errorProps = (id: string, message?: string) =>
  message ? { "aria-invalid": true as const, "aria-describedby": `${id}-error` } : {};
