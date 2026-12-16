/**
 * Aturan kelola user (US-AUTH-02). Murni: tanpa database, Next.js, atau React.
 *
 * Akun sendiri (US-AUTH-02 AC6, keputusan PR 8 P2): Admin tidak dapat menonaktifkan,
 * mengubah peran, atau mengatur ulang password akunnya sendiri. Karena pelaku selalu tetap
 * Admin aktif, aplikasi tidak pernah kehilangan Admin aktif terakhir.
 */
import type { Role } from "./roles";

export type SelfAction = "deactivate" | "change_role" | "reset_password";

export const SELF_ACTION_MESSAGE: Record<SelfAction, string> = {
  deactivate: "Anda tidak dapat menonaktifkan akun sendiri.",
  change_role: "Anda tidak dapat mengubah peran akun sendiri.",
  reset_password: "Atur ulang password tidak tersedia untuk akun sendiri.",
};

/** Pesan penolakan bila aksi itu ditujukan ke akun pelaku sendiri; `null` bila boleh. */
export function selfActionProblem(
  actorId: string,
  targetId: string,
  action: SelfAction,
): string | null {
  return actorId === targetId ? SELF_ACTION_MESSAGE[action] : null;
}

/**
 * Pemeriksaan ubah user: peran akun sendiri tidak boleh berubah. Nama, email, dan keahlian
 * akun sendiri tetap boleh diubah.
 */
export function updateUserProblem(
  actorId: string,
  target: { id: string; role: Role },
  nextRole: Role,
): string | null {
  if (target.role === nextRole) return null;
  return selfActionProblem(actorId, target.id, "change_role");
}
