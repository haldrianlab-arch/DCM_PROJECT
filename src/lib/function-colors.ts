/**
 * Warna blok device di elevation rack dan peta room menurut device function
 * (design.md §4.3): isian pucat + garis tepi kiri 4 px. Pemetaan dari nama device function
 * bawaan data seed; nama lain memakai warna "Lainnya".
 */

export const FUNCTION_COLOR_KEYS = [
  "server",
  "network",
  "storage",
  "patch",
  "power",
  "other",
] as const;
export type FunctionColorKey = (typeof FUNCTION_COLOR_KEYS)[number];

const BY_NAME: Record<string, FunctionColorKey> = {
  server: "server",
  switch: "network",
  router: "network",
  firewall: "network",
  storage: "storage",
  "patch panel": "patch",
  pdu: "power",
  ups: "power",
};

export function functionColorKey(functionName: string): FunctionColorKey {
  return BY_NAME[functionName.trim().toLowerCase()] ?? "other";
}

/** Kelas Tailwind lengkap (ditulis utuh agar ikut terbaca saat build). */
export const FUNCTION_COLOR_CLASS: Record<FunctionColorKey, string> = {
  server: "bg-fn-server-fill border-l-fn-server-edge",
  network: "bg-fn-network-fill border-l-fn-network-edge",
  storage: "bg-fn-storage-fill border-l-fn-storage-edge",
  patch: "bg-fn-patch-fill border-l-fn-patch-edge",
  power: "bg-fn-power-fill border-l-fn-power-edge",
  other: "bg-fn-other-fill border-l-fn-other-edge",
};
