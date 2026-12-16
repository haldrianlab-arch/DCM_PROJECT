"use client";

import { CircleCheck, CircleOff, Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";

import { ConfirmDialog } from "@/components/sirama/confirm-dialog";
import { RowMenu, RowMenuItem } from "@/components/ui/dropdown-menu";
import { useToast } from "@/components/ui/toast";
import {
  activateUserDescription,
  activateUserTitle,
  deactivateUserDescription,
  deactivateUserTitle,
} from "@/domain/user-messages";
import { activateUser, deactivateUser } from "@/server/actions/users";

const FAILED_TITLE = "Status user tidak dapat diubah";

/**
 * Menu baris user (HAL-25): Ubah (HAL-26) dan Nonaktifkan atau Aktifkan (MOD-06; US-AUTH-02
 * AC3). Baris akun sendiri tidak punya Nonaktifkan (AC6); server tetap menolaknya.
 */
export function UserRowMenu({
  user,
  isSelf,
}: {
  user: { id: string; name: string; active: boolean; openWorkOrders: number };
  isSelf: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [dialog, setDialog] = React.useState<"confirm" | { message: string } | null>(null);

  const change = async () => {
    const result = user.active
      ? await deactivateUser({ id: user.id })
      : await activateUser({ id: user.id });
    if (!result.ok) {
      setDialog({ message: result.message });
      return;
    }
    setDialog(null);
    toast({ title: user.active ? "User dinonaktifkan" : "User diaktifkan" });
    router.refresh();
  };

  const canToggle = !(isSelf && user.active);

  return (
    <>
      <RowMenu label={`Aksi untuk user ${user.name}`}>
        <RowMenuItem onSelect={() => router.push(`/users/${user.id}/edit`)}>
          <Pencil aria-hidden />
          Ubah
        </RowMenuItem>
        {canToggle ? (
          <RowMenuItem danger={user.active} onSelect={() => setDialog("confirm")}>
            {user.active ? <CircleOff aria-hidden /> : <CircleCheck aria-hidden />}
            {user.active ? "Nonaktifkan" : "Aktifkan"}
          </RowMenuItem>
        ) : null}
      </RowMenu>
      {dialog === "confirm" ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setDialog(null)}
          variant={user.active ? "danger" : "primary"}
          title={user.active ? deactivateUserTitle(user.name) : activateUserTitle(user.name)}
          description={
            user.active
              ? deactivateUserDescription(user.name, user.openWorkOrders)
              : activateUserDescription(user.name)
          }
          confirmLabel={user.active ? "Nonaktifkan" : "Aktifkan"}
          onConfirm={change}
        />
      ) : null}
      {dialog && dialog !== "confirm" ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setDialog(null)}
          variant="info"
          title={FAILED_TITLE}
          description={dialog.message}
        />
      ) : null}
    </>
  );
}
