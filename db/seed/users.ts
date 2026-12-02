import { hashPassword } from "better-auth/crypto";

import type { Role, Skill } from "../../src/domain/roles";
import type { Tx } from "../../src/server/db/client";
import { account, user } from "../../src/server/db/schema";

/**
 * Akun demo PRD Lampiran A: 1 Admin, 2 Teknisi (IT dan Fasilitas), 1 Viewer (persona PRD §5).
 * Email mengikuti pola wireframe HAL-01 (andi@kampus.ac.id).
 */
export const DEMO_USERS: ReadonlyArray<{
  name: string;
  email: string;
  role: Role;
  skill: Skill | null;
}> = [
  { name: "Andi", email: "andi@kampus.ac.id", role: "admin", skill: null },
  { name: "Rina", email: "rina@kampus.ac.id", role: "technician", skill: "it" },
  { name: "Joko", email: "joko@kampus.ac.id", role: "technician", skill: "facility" },
  { name: "Sari", email: "sari@kampus.ac.id", role: "viewer", skill: null },
];

/**
 * Buat akun demo di dalam transaksi seed (tabel sudah dikosongkan oleh `resetDemoData`).
 * Password di-hash dengan fungsi yang sama dengan Better Auth, jadi akun bisa langsung
 * dipakai login. Mengembalikan id user per email untuk dipakai bagian seed lain.
 */
export async function seedUsers(tx: Tx, password: string): Promise<Map<string, string>> {
  if (password.length < 8) throw new Error("SEED_PASSWORD minimal 8 karakter.");
  const hash = await hashPassword(password);

  // Sisip massal: dua perintah untuk semua akun, bukan dua perintah per akun.
  const created = await tx
    .insert(user)
    .values(DEMO_USERS.map((demo) => ({ ...demo, emailVerified: true })))
    .returning({ id: user.id, email: user.email });
  await tx.insert(account).values(
    created.map((u) => ({
      userId: u.id,
      accountId: u.id,
      providerId: "credential",
      password: hash,
    })),
  );
  return new Map(created.map((u) => [u.email, u.id]));
}
