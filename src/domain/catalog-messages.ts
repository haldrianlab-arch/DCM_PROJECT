/**
 * Kalimat untuk katalog (US-CAT-01, US-CAT-02, US-CAT-03; design.md MOD-04, MOD-05, HAL-23,
 * KOM-39, MOD-06): penolakan hapus yang menyebut jumlah pemakai (BR-14), nama ganda,
 * spesifikasi terkunci, dan pemberitahuan di form model.
 *
 * Murni: tanpa database, Next.js, atau React.
 */

export type CatalogKind = "manufacturer" | "device_function" | "model";

const count = (n: number) => n.toLocaleString("id-ID");

export const CATALOG_LABEL: Record<CatalogKind, string> = {
  manufacturer: "Manufacturer",
  device_function: "Device function",
  model: "Model",
};

/**
 * Alasan penolakan hapus (US-CAT-01 AC2, US-CAT-02 AC5), atau `null` bila boleh dihapus.
 * Manufacturer ditahan oleh model; device function dan model ditahan oleh device.
 */
export function catalogDeleteBlockedMessage(kind: CatalogKind, usedBy: number): string | null {
  if (usedBy <= 0) return null;
  if (kind === "manufacturer") {
    return `Manufacturer ini masih dipakai ${count(usedBy)} model. Hapus model-nya terlebih dahulu.`;
  }
  if (kind === "device_function") {
    return `Device function ini masih dipakai ${count(usedBy)} device. Ganti device function device tersebut terlebih dahulu.`;
  }
  return `Model ini masih dipakai ${count(usedBy)} device. Hapus device-nya terlebih dahulu.`;
}

/** Isi dialog hapus model (MOD-06): port template ikut terhapus bersama modelnya. */
export function deleteModelDescription(portTemplateCount: number): string {
  return portTemplateCount > 0
    ? `Model dan ${count(portTemplateCount)} port template-nya dihapus permanen.`
    : "Dihapus permanen.";
}

/** Nama ganda. Nama model unik per manufacturer (Lampiran C). */
export function catalogDuplicateMessage(kind: CatalogKind, manufacturerName?: string): string {
  if (kind === "manufacturer") return "Nama manufacturer sudah dipakai. Pakai nama lain.";
  if (kind === "device_function") return "Nama device function sudah dipakai. Pakai nama lain.";
  const where = manufacturerName ? `manufacturer ${manufacturerName}` : "manufacturer ini";
  return `Nama model sudah dipakai untuk ${where}. Pakai nama lain.`;
}

/** Nama port template ganda di model yang sama (US-CAT-02 AC3, wireframe 04). */
export const PORT_NAME_DUPLICATE_MESSAGE = "Nama sudah dipakai di model ini.";

/** Tinggi dan full-depth terkunci (US-CAT-02 AC6). */
export function specLockedMessage(deviceCount: number): string {
  return `Tinggi dan full-depth tidak dapat diubah karena model ini dipakai ${count(deviceCount)} device.`;
}

/** Pemberitahuan di atas port template pada mode ubah (US-CAT-02 AC4, design.md HAL-23). */
export function templateChangeNotice(deviceCount: number): string | null {
  if (deviceCount <= 0) return null;
  return `Perubahan port template hanya berlaku untuk device yang dibuat setelah ini. ${count(deviceCount)} device yang sudah ada tidak berubah.`;
}

/** Pemberitahuan form "Duplikat model" (US-CAT-03 AC2, design.md HAL-23). */
export function duplicateModelNotice(modelLabel: string): string {
  return `Salinan dari ${modelLabel}. Ganti nama sebelum menyimpan.`;
}

/** Jumlah port template di bawah editor (KOM-39). */
export function portTemplateTotal(n: number): string {
  return `Total: ${count(n)} port template.`;
}
