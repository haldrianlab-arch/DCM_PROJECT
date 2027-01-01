/**
 * Aturan HAL-02 Dashboard (US-DASH-01): pengelompokan Perlu perhatian, urutan Garansi, room
 * bawaan peta room (KOM-34), blok elevation mini, dan langkah awal saat database kosong
 * (design.md §6.4).
 *
 * Murni: tanpa database, Next.js, atau React. Tanggal bisnis diterima sebagai `today` WIB.
 */
import { addDays, warrantyState, type IsoDate } from "./dates";
import type { RackFace, WoStatus } from "./enums";
import { occupiedFaces, occupiedRange } from "./rack-placement";
import { isOpenWo } from "./work-order-rules";

/** Kotak Perlu perhatian dan Garansi menampilkan paling banyak 8 item (design.md HAL-02). */
export const DASHBOARD_LIST_LIMIT = 8;

/** Perlu perhatian: WO bertenggat paling lambat 7 hari lagi (US-DASH-01 AC1). */
export const ATTENTION_DAYS = 7;

// ---------------------------------------------------------------------------
// Perlu perhatian
// ---------------------------------------------------------------------------

export type AttentionCandidate = { number: string; status: WoStatus; due: IsoDate };

/**
 * WO masuk Perlu perhatian bila masih terbuka (Terjadwal atau Dikerjakan) dan tenggatnya
 * paling lambat hari ini + 7. Yang sudah lewat tenggat termasuk (terlambat, BR-10).
 */
export function needsAttention(wo: AttentionCandidate, today: IsoDate): boolean {
  return isOpenWo(wo.status) && wo.due <= addDays(today, ATTENTION_DAYS);
}

export type AttentionGroups<T> = {
  /** Tenggat sebelum hari ini (BR-10). */
  overdue: T[];
  /** Tenggat hari ini sampai 7 hari lagi. */
  upcoming: T[];
  /** Jumlah semua WO yang memenuhi syarat, sebelum dibatasi 8. */
  total: number;
};

/**
 * Isi kotak Perlu perhatian: urut tenggat terdekat (lalu nomor WO), dibatasi `limit` item secara
 * keseluruhan, lalu dibagi dua: Terlambat dan Tenggat 7 hari ke depan. Karena yang terlambat
 * bertenggat paling awal, kelompok Terlambat selalu terisi lebih dulu.
 */
export function attentionGroups<T extends AttentionCandidate>(
  workOrders: readonly T[],
  today: IsoDate,
  limit = DASHBOARD_LIST_LIMIT,
): AttentionGroups<T> {
  const eligible = workOrders
    .filter((wo) => needsAttention(wo, today))
    .sort((a, b) => a.due.localeCompare(b.due) || a.number.localeCompare(b.number));
  const shown = eligible.slice(0, limit);
  return {
    overdue: shown.filter((wo) => wo.due < today),
    upcoming: shown.filter((wo) => wo.due >= today),
    total: eligible.length,
  };
}

// ---------------------------------------------------------------------------
// Garansi
// ---------------------------------------------------------------------------

export type WarrantyCandidate = { name: string; warrantyEnd: IsoDate | null };

/**
 * Isi kotak Garansi: device dengan garansi habis atau habis dalam 30 hari (aturan yang sama
 * dengan penanda garansi, US-DEV-04 AC2). Urut tanggal akhir garansi dari yang paling awal,
 * sehingga yang sudah habis paling lama berada di atas, lalu yang paling dekat habis.
 */
export function warrantyAttention<T extends WarrantyCandidate>(
  devices: readonly T[],
  today: IsoDate,
  limit = DASHBOARD_LIST_LIMIT,
): { items: T[]; total: number } {
  const eligible = devices
    .filter((device) => {
      const state = warrantyState(device.warrantyEnd, today);
      return state === "expired" || state === "soon";
    })
    .sort(
      (a, b) =>
        (a.warrantyEnd as string).localeCompare(b.warrantyEnd as string) ||
        a.name.localeCompare(b.name, "id", { numeric: true }),
    );
  return { items: eligible.slice(0, limit), total: eligible.length };
}

// ---------------------------------------------------------------------------
// Peta room: room bawaan
// ---------------------------------------------------------------------------

export type MapRoom = { id: string; rackCount: number };
export type MapSite = { id: string; rooms: readonly MapRoom[] };

/**
 * Room bawaan di satu site (KOM-34): room dengan rack terbanyak; bila sama banyak, yang lebih
 * dulu dalam urutan (urut nama). `null` bila site belum punya room.
 */
export function defaultRoomOf(rooms: readonly MapRoom[]): string | null {
  let best: MapRoom | null = null;
  for (const room of rooms) {
    if (!best || room.rackCount > best.rackCount) best = room;
  }
  return best?.id ?? null;
}

/**
 * Room yang ditampilkan saat dashboard dibuka (KOM-34): pilihan terakhir user bila room itu
 * masih ada; bila tidak, room dengan rack terbanyak di seluruh site (sama banyak: site dan room
 * yang lebih dulu). Tanpa room sama sekali: site pertama dengan room `null`.
 */
export function initialRoom(
  sites: readonly MapSite[],
  savedRoomId: string | null | undefined,
): { siteId: string; roomId: string | null } | null {
  if (sites.length === 0) return null;
  if (savedRoomId) {
    const site = sites.find((s) => s.rooms.some((room) => room.id === savedRoomId));
    if (site) return { siteId: site.id, roomId: savedRoomId };
  }
  let best: { siteId: string; room: MapRoom } | null = null;
  for (const site of sites) {
    for (const room of site.rooms) {
      if (!best || room.rackCount > best.room.rackCount) best = { siteId: site.id, room };
    }
  }
  return best
    ? { siteId: best.siteId, roomId: best.room.id }
    : { siteId: sites[0].id, roomId: null };
}

// ---------------------------------------------------------------------------
// Peta room: elevation mini
// ---------------------------------------------------------------------------

export type MiniRackDevice = {
  id: string;
  positionU: number | null;
  heightU: number;
  fullDepth: boolean;
  face: RackFace | null;
};

export type MiniBlock = {
  deviceId: string;
  /** Paruh kolom yang diisi: kiri = depan, kanan = belakang, `both` = device full-depth. */
  side: RackFace | "both";
  /** U teratas dan terbawah yang ditutupi blok, sudah dibatasi tinggi rack. */
  top: number;
  bottom: number;
};

/**
 * Blok elevation mini (KOM-34, gabungan sisi depan dan belakang): setiap U dibagi dua, kiri
 * sisi depan dan kanan sisi belakang; device full-depth mengisi keduanya (BR-03). Device 0U
 * dan device tanpa posisi tidak digambar (sama dengan elevation penuh). Urut dari U tertinggi.
 */
export function miniRackBlocks(heightU: number, devices: readonly MiniRackDevice[]): MiniBlock[] {
  const blocks: MiniBlock[] = [];
  for (const device of devices) {
    if (device.heightU <= 0 || device.positionU === null || device.face === null) continue;
    const range = occupiedRange(device.positionU, device.heightU);
    const bottom = Math.max(range.bottom, 1);
    const top = Math.min(range.top, heightU);
    if (top < bottom) continue;
    const faces = occupiedFaces(device.fullDepth, device.face);
    blocks.push({
      deviceId: device.id,
      side: faces.length === 2 ? "both" : faces[0],
      top,
      bottom,
    });
  }
  return blocks.sort((a, b) => b.top - a.top);
}

// ---------------------------------------------------------------------------
// Database kosong: langkah awal (design.md §6.4)
// ---------------------------------------------------------------------------

export const SETUP_STEPS = ["site", "room", "rack", "catalog", "device"] as const;
export type SetupStep = (typeof SETUP_STEPS)[number];

export type SetupCounts = {
  sites: number;
  rooms: number;
  racks: number;
  manufacturers: number;
  deviceFunctions: number;
  models: number;
  devices: number;
};

/** Dashboard diganti langkah awal selama belum ada device sama sekali (design.md §6.4). */
export function isEmptyDatabase(counts: Pick<SetupCounts, "devices">): boolean {
  return counts.devices === 0;
}

/**
 * Langkah awal berurutan: site → room → rack → katalog → device. Sebuah langkah selesai bila
 * datanya sudah ada (katalog: manufacturer, device function, dan model masing-masing minimal
 * satu). Langkah aktif = langkah pertama yang belum selesai.
 */
export function setupSteps(
  counts: SetupCounts,
): { step: SetupStep; done: boolean; active: boolean }[] {
  const done: Record<SetupStep, boolean> = {
    site: counts.sites > 0,
    room: counts.rooms > 0,
    rack: counts.racks > 0,
    catalog: counts.manufacturers > 0 && counts.deviceFunctions > 0 && counts.models > 0,
    device: counts.devices > 0,
  };
  const active = SETUP_STEPS.find((step) => !done[step]);
  return SETUP_STEPS.map((step) => ({ step, done: done[step], active: step === active }));
}
