/**
 * Aturan katalog (US-CAT-02, US-CAT-03; PRD Lampiran C Model dan Port template).
 *
 * Murni: tanpa database, Next.js, atau React.
 */
import type { PortKind } from "./enums";

export type ModelSpec = { heightU: number; fullDepth: boolean };

export type PortTemplateDraft = {
  name: string;
  kind: PortKind;
  connector: string | null;
  isUplink: boolean;
};

export type ModelDraft = ModelSpec & {
  manufacturerId: string;
  name: string;
  maxPowerW: number | null;
  portTemplates: PortTemplateDraft[];
};

/**
 * Full-depth tidak berlaku untuk device 0U (Lampiran C): model setinggi 0 selalu disimpan
 * tidak full-depth.
 */
export function normalizeModelSpec<T extends ModelSpec>(spec: T): T {
  return spec.heightU === 0 ? { ...spec, fullDepth: false } : spec;
}

/**
 * Uplink hanya berlaku untuk port data (BR-22): port daya selalu bukan uplink.
 * Konektor kosong disimpan sebagai `null`.
 */
export function normalizePortTemplate(port: PortTemplateDraft): PortTemplateDraft {
  const connector = port.connector?.trim() || null;
  return { ...port, connector, isUplink: port.kind === "data" && port.isUplink };
}

/**
 * Baris dengan nama yang sudah dipakai baris sebelumnya di model yang sama (US-CAT-02 AC3).
 * Baris pertama dianggap benar; baris berikutnya yang namanya sama ditandai.
 * Pembandingan sama dengan constraint database (peka huruf besar-kecil, setelah di-trim).
 */
export function duplicateNameIndexes(names: readonly string[]): number[] {
  const seen = new Set<string>();
  const duplicates: number[] = [];
  names.forEach((raw, index) => {
    const name = raw.trim();
    if (name === "") return;
    if (seen.has(name)) duplicates.push(index);
    else seen.add(name);
  });
  return duplicates;
}

/**
 * Model yang sudah dipakai device tidak boleh berubah tinggi atau full-depth-nya
 * (US-CAT-02 AC6, keputusan PR 5): posisi device yang sudah terpasang bisa bertabrakan atau
 * melewati tinggi rack tanpa terdeteksi.
 */
export function isSpecLocked(deviceCount: number): boolean {
  return deviceCount > 0;
}

/** Perubahan spesifikasi yang ditolak untuk model yang dipakai `deviceCount` device. */
export function specChangeBlocked(
  before: ModelSpec,
  after: ModelSpec,
  deviceCount: number,
): boolean {
  if (!isSpecLocked(deviceCount)) return false;
  const a = normalizeModelSpec(before);
  const b = normalizeModelSpec(after);
  return a.heightU !== b.heightU || a.fullDepth !== b.fullDepth;
}

/**
 * Isi form "Duplikat model" (US-CAT-03 AC2, design.md HAL-23): salinan spesifikasi dan port
 * template dengan nama "[nama asal] (salinan)" yang harus diganti sebelum disimpan.
 */
export function duplicateModelDraft(model: ModelDraft): ModelDraft {
  return {
    ...model,
    name: `${model.name} (salinan)`,
    portTemplates: model.portTemplates.map((port) => ({ ...port })),
  };
}
