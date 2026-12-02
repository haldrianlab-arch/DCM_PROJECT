/**
 * Kalimat untuk lokasi (US-LOC-01, US-RAK-01, design.md MOD-02, MOD-03, MOD-06): penolakan
 * hapus yang menyebut jumlah isi (BR-14), keterangan isi yang ikut pindah, dan nama ganda.
 * Jumlah device di room = semua device di room, di dalam rack maupun tanpa rack
 * (keputusan PR 4). Bagian yang bernilai nol tidak ditulis.
 *
 * Murni: tanpa database, Next.js, atau React.
 */

export type LocationKind = "site" | "room" | "rack";

export type LocationContents = {
  rooms?: number;
  racks?: number;
  devices?: number;
};

const count = (n: number) => n.toLocaleString("id-ID");

/** "4 rack dan 31 device", "2 room", atau `null` bila semuanya nol. */
export function contentsPhrase({ rooms = 0, racks = 0, devices = 0 }: LocationContents) {
  const parts: string[] = [];
  if (rooms > 0) parts.push(`${count(rooms)} room`);
  if (racks > 0) parts.push(`${count(racks)} rack`);
  if (devices > 0) parts.push(`${count(devices)} device`);
  if (parts.length === 0) return null;
  if (parts.length === 1) return parts[0];
  return `${parts.slice(0, -1).join(", ")} dan ${parts[parts.length - 1]}`;
}

/** Judul varian informasi MOD-06. */
export function deleteBlockedTitle(name: string): string {
  return `${name} tidak dapat dihapus`;
}

/**
 * Alasan penolakan hapus (US-LOC-01 AC2, AC3; US-RAK-01 AC3), atau `null` bila boleh dihapus.
 * Hanya isi yang benar-benar menahan penghapusan yang dihitung: site → room, room → rack dan
 * device, rack → device.
 */
export function deleteBlockedMessage(kind: LocationKind, contents: LocationContents) {
  if (kind === "site") {
    const phrase = contentsPhrase({ rooms: contents.rooms });
    return phrase
      ? `Site ini masih berisi ${phrase}. Hapus atau pindahkan room-nya terlebih dahulu.`
      : null;
  }
  if (kind === "room") {
    const phrase = contentsPhrase({ racks: contents.racks, devices: contents.devices });
    return phrase
      ? `Room ini masih berisi ${phrase}. Hapus atau pindahkan isinya terlebih dahulu.`
      : null;
  }
  const phrase = contentsPhrase({ devices: contents.devices });
  return phrase
    ? `Rack ini masih berisi ${phrase}. Pindahkan atau hapus device-nya terlebih dahulu.`
    : null;
}

/** Keterangan di bawah kolom induk saat induk diganti (MOD-02, MOD-03), atau `null`. */
export function moveNotice(contents: LocationContents): string | null {
  const phrase = contentsPhrase(contents);
  return phrase ? `${phrase} ikut pindah.` : null;
}

/** Nama ganda (US-LOC-01 AC4, US-RAK-01 AC2). `parentName` = site untuk room, room untuk rack. */
export function duplicateNameMessage(kind: LocationKind, parentName?: string): string {
  if (kind === "site") return "Nama site sudah dipakai. Pakai nama lain.";
  const where = kind === "room" ? "site" : "room";
  const parent = parentName ? ` di ${where} ${parentName}` : ` di ${where} ini`;
  return `Nama ${kind} sudah dipakai${parent}. Pakai nama lain.`;
}

/** Tinggi rack di bawah U tertinggi yang terpakai (US-RAK-01 AC4, design.md MOD-03). */
export function rackTooShortMessage(highestU: number): string {
  return `Rack ini berisi device sampai U${highestU}. Tinggi minimal ${highestU}U.`;
}
