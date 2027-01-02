/**
 * Kalimat pesan kelola user (design.md HAL-25, HAL-26, MOD-06, MOD-12; keputusan PR 8 P5).
 * Murni: tanpa database, Next.js, atau React.
 */

export const EMAIL_TAKEN_MESSAGE = "Email sudah dipakai. Pakai email lain.";
export const USER_NOT_FOUND_MESSAGE = "User tidak ditemukan. Muat ulang halaman.";
/** MOD-12: password baru sama dengan password yang sedang berlaku (keputusan PR 8). */
export const SAME_PASSWORD_MESSAGE = "Password baru harus berbeda dari password saat ini.";
/** Toast HAL-26 setelah Admin mengganti email akunnya sendiri; sesinya tetap berjalan. */
/** HAL-31 Ganti password (US-AUTH-04 AC2, design.md HAL-31). */
export const WRONG_CURRENT_PASSWORD_MESSAGE = "Password lama salah.";
export const PASSWORD_MISMATCH_MESSAGE = "Password baru tidak sama.";
export const CURRENT_PASSWORD_REQUIRED_MESSAGE = "Isi password lama.";
export const CONFIRM_PASSWORD_REQUIRED_MESSAGE = "Ulangi password baru.";
/** Toast HAL-31 setelah berhasil; sesi di perangkat lain diakhiri (keputusan PR 16, P4). */
export const PASSWORD_CHANGED_TITLE = "Password diganti";
export const PASSWORD_CHANGED_HINT = "Sesi di perangkat lain sudah diakhiri.";
/** Toast HAL-26 setelah Admin mengganti email akunnya sendiri; sesinya tetap berjalan. */
export const OWN_EMAIL_CHANGED_HINT = "Gunakan email baru saat login berikutnya.";

/** MOD-06 Nonaktifkan user: judul. */
export function deactivateUserTitle(name: string): string {
  return `Nonaktifkan ${name}?`;
}

/**
 * MOD-06 Nonaktifkan user: dampak. Bagian WO terbuka hanya disebut bila ada (bagian bernilai 0
 * tidak disebut, design.md MOD-06).
 */
export function deactivateUserDescription(name: string, openWorkOrders: number): string {
  const base = `${name} tidak dapat login dan sesinya berakhir.`;
  if (openWorkOrders <= 0) return base;
  return `${base} ${openWorkOrders} WO terbuka miliknya perlu ditugaskan ulang.`;
}

export function activateUserTitle(name: string): string {
  return `Aktifkan ${name}?`;
}

export function activateUserDescription(name: string): string {
  return `${name} dapat login kembali dengan password yang sama.`;
}

/** MOD-12 Atur ulang password. */
export function resetPasswordTitle(name: string): string {
  return `Atur ulang password ${name}?`;
}

export function resetPasswordDescription(name: string): string {
  return `Password lama tidak berlaku dan ${name} akan keluar dari semua perangkat.`;
}
