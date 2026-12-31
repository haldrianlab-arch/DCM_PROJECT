/**
 * Impact analysis berantai (tech.md §5.2, T6; PRD US-IMP-01 s.d. US-IMP-05, BR-21, BR-22).
 *
 * Daya dan data memakai satu algoritma yang sama (`chainImpact`). Yang berbeda hanya cara
 * membentuk sisi hulu → hilir dari data cable (`impactEdges`):
 * - daya: device pemilik power outlet → device pemilik power inlet;
 * - data: device di ujung bukan uplink → device pemilik port uplink, hanya bila tepat satu
 *   ujung cable adalah uplink (BR-22). Cable data tanpa arah tidak menjadi sisi.
 *
 * Sisi dibentuk dari **jenis port**, bukan dari kolom A/B, sehingga hasilnya sama dari ujung
 * mana pun cable tercatat (US-IMP-01 AC3, risiko R4).
 *
 * Murni: tanpa database, Next.js, atau React.
 */
import type { PortKind } from "./enums";

export type ImpactGroup = "data" | "power";

/** Ujung cable seperti yang dibutuhkan impact analysis. */
export type ImpactPort = {
  id: string;
  deviceId: string;
  name: string;
  kind: PortKind;
  isUplink: boolean;
};

export type ImpactCable = { id: string; label: string; a: ImpactPort; b: ImpactPort };

/** Sisi hulu → hilir. `inletPortId` = power inlet atau port uplink di device hilir. */
export type Edge = { from: string; to: string; inletPortId: string };

/**
 * Akibat bila device yang dibahas dimatikan (US-IMP-03): ikut mati, tetap menyala lewat jalur
 * cadangan, atau punya jalur cadangan yang device-nya sedang Maintenance (keputusan PR 10, P1).
 */
export type ImpactOutcome = "down" | "backup" | "backup_maintenance";

export const IMPACT_OUTCOMES: readonly ImpactOutcome[] = ["down", "backup", "backup_maintenance"];

export type Impact = {
  deviceId: string;
  /** Device mati pertama yang menjadi sumbernya; `null` = langsung dari device yang dibahas. */
  via: string | null;
  /** 1 = terhubung langsung. */
  depth: number;
  outcome: ImpactOutcome;
  /**
   * Hanya untuk `backup_maintenance`: device Maintenance yang membuat jalur cadangannya tidak
   * dapat diandalkan.
   */
  causes?: string[];
};

const isPower = (kind: PortKind) => kind === "power_inlet" || kind === "power_outlet";

/** Kelompok cable menurut jenis port-nya; `null` bila jenis kedua ujung tidak cocok (BR-06). */
export function cableGroup(cable: Pick<ImpactCable, "a" | "b">): ImpactGroup | null {
  const { a, b } = cable;
  if (a.kind === "data" && b.kind === "data") return "data";
  if (isPower(a.kind) && isPower(b.kind) && a.kind !== b.kind) return "power";
  return null;
}

/**
 * Sisi berarah satu cable, atau `null` bila cable tidak punya arah: cable data dengan kedua
 * ujung uplink atau keduanya bukan uplink (BR-22), cable yang jenis port-nya tidak cocok, atau
 * cable yang kedua ujungnya di device yang sama.
 */
export function cableEdge(cable: Pick<ImpactCable, "a" | "b">): Edge | null {
  const { a, b } = cable;
  if (a.deviceId === b.deviceId) return null;
  const group = cableGroup(cable);
  if (group === "power") {
    const [outlet, inlet] = a.kind === "power_outlet" ? [a, b] : [b, a];
    return { from: outlet.deviceId, to: inlet.deviceId, inletPortId: inlet.id };
  }
  if (group === "data" && a.isUplink !== b.isUplink) {
    const [upstream, uplink] = a.isUplink ? [b, a] : [a, b];
    return { from: upstream.deviceId, to: uplink.deviceId, inletPortId: uplink.id };
  }
  return null;
}

/** Semua sisi berarah untuk satu kelompok (daya atau data). */
export function impactEdges(cables: readonly ImpactCable[], group: ImpactGroup): Edge[] {
  return cables.flatMap((cable) => {
    if (cableGroup(cable) !== group) return [];
    const edge = cableEdge(cable);
    return edge ? [edge] : [];
  });
}

/**
 * BR-21: device ikut mati bila **setiap** inlet-nya yang tersambung menerima dari device yang
 * sudah mati. Bila minimal satu inlet tersambung ke device mati tetapi inlet lain ke device
 * yang tidak mati, device itu `backup` (tetap menyala/terhubung lewat jalur cadangan) dan
 * penelusuran tidak diteruskan lewatnya. Inlet yang tidak tersambung tidak punya sisi, jadi
 * otomatis diabaikan.
 *
 * Himpunan mati dihitung sampai tidak berubah, sehingga device yang sempat `backup` berubah
 * menjadi `down` bila sumber lainnya ikut mati belakangan (tech.md §5.2 langkah 3), apa pun
 * urutan sisinya. Siklus (cable salah catat) tidak membuat loop karena device yang sudah mati
 * tidak diproses ulang. Hasil unik per device (US-IMP-04 AC3); root tidak termasuk.
 */
export function chainImpact(
  root: string,
  edges: readonly Edge[],
  maintenance: ReadonlySet<string> = new Set(),
): Impact[] {
  const inlets = new Map<string, Edge[]>();
  const downstream = new Map<string, Edge[]>();
  for (const edge of edges) {
    if (edge.from === edge.to) continue;
    inlets.set(edge.to, [...(inlets.get(edge.to) ?? []), edge]);
    downstream.set(edge.from, [...(downstream.get(edge.from) ?? []), edge]);
  }

  const dead = deadClosure([root], inlets);

  // Kedalaman dan `via` dari penelusuran melebar mulai root, hanya lewat device mati:
  // kedalaman terpendek, dan `via` = device mati pertama yang menjadi sumbernya.
  const result = new Map<string, Impact>();
  const queue: { device: string; depth: number }[] = [{ device: root, depth: 0 }];
  for (let index = 0; index < queue.length; index++) {
    const { device, depth } = queue[index];
    for (const edge of downstream.get(device) ?? []) {
      if (edge.to === root || result.has(edge.to)) continue;
      const outcome: ImpactOutcome = dead.has(edge.to) ? "down" : "backup";
      result.set(edge.to, {
        deviceId: edge.to,
        via: device === root ? null : device,
        depth: depth + 1,
        outcome,
      });
      if (outcome === "down") queue.push({ device: edge.to, depth: depth + 1 });
    }
  }

  // Keputusan PR 10, P1: jalur cadangan yang melewati device Maintenance (WO Dikerjakan).
  // Penelusuran kedua menganggap device Maintenance ikut mati; device yang tadinya "tetap
  // menyala" tetapi kini ikut mati diberi label tersendiri. Device Maintenance tidak dianggap
  // pasti mati (cek fisik server tidak mematikan server), jadi hasil pertama tetap dipakai
  // untuk semua device lain dan penelusuran tidak diteruskan lewat device ini.
  const others = [...maintenance].filter((id) => id !== root);
  if (others.length === 0) return [...result.values()];
  const backups = [...result.values()].filter((impact) => impact.outcome === "backup");
  if (backups.length === 0) return [...result.values()];
  const deadWithAll = deadClosure([root, ...others], inlets);
  const perCause = new Map(others.map((id) => [id, deadClosure([root, id], inlets)]));
  for (const impact of backups) {
    // Device yang dirinya sendiri sedang Maintenance tidak dihitung sebagai penyebabnya sendiri.
    const pool = others.filter((id) => id !== impact.deviceId);
    if (pool.length === 0) continue;
    const combined =
      pool.length === others.length ? deadWithAll : deadClosure([root, ...pool], inlets);
    if (!combined.has(impact.deviceId)) continue;
    const single = pool.filter((id) => perCause.get(id)!.has(impact.deviceId));
    // Bila hanya gabungan beberapa device Maintenance yang memutus jalurnya, semua disebut.
    impact.outcome = "backup_maintenance";
    impact.causes = (single.length > 0 ? single : pool).sort();
  }
  return [...result.values()];
}

/**
 * Himpunan device mati bila `seeds` dimatikan (BR-21): dihitung sampai tidak berubah, sehingga
 * urutan sisi tidak berpengaruh.
 */
function deadClosure(seeds: readonly string[], inlets: ReadonlyMap<string, Edge[]>): Set<string> {
  const dead = new Set(seeds);
  let changed = true;
  while (changed) {
    changed = false;
    for (const [device, incoming] of inlets) {
      if (dead.has(device)) continue;
      if (incoming.every((edge) => dead.has(edge.from))) {
        // Semua sumbernya mati; device tanpa sumber yang mati tidak pernah sampai di sini
        // karena `every` pada sumber hidup bernilai salah.
        dead.add(device);
        changed = true;
      }
    }
  }
  return dead;
}

// ---------------------------------------------------------------------------
// Panel dampak (KOM-36)
// ---------------------------------------------------------------------------

/** Arah device terhadap device yang dibahas: hilir (ikut terdampak), hulu, atau tanpa arah. */
export type PanelDirection = "downstream" | "upstream" | "undirected";

export type PanelRow = {
  deviceId: string;
  deviceName: string;
  /** 1 = terhubung langsung (dengan pasangan port); lebih dari 1 = lewat `via`. */
  depth: number;
  via: { id: string; name: string } | null;
  /** Pasangan port: port di device ini ⟷ port di device yang dibahas (hanya baris langsung). */
  links: { peerPort: string; rootPort: string; cableLabel: string }[];
  direction: PanelDirection;
  /** Hanya untuk device hilir; hulu dan tanpa arah tidak punya label. */
  outcome: ImpactOutcome | null;
  /** Device Maintenance penyebab label `backup_maintenance` (id). */
  causes: string[];
};

export type PanelGroup = {
  group: ImpactGroup;
  deviceCount: number;
  /** Jumlah device hilir per label (ringkasan di bawah judul kelompok). */
  outcomes: Record<ImpactOutcome, number>;
  /**
   * Device Maintenance yang membuat jalur cadangan di kelompok ini tidak dapat diandalkan,
   * beserta nomor WO Dikerjakan-nya (keputusan PR 10, P1); urut nama.
   */
  maintenanceCauses: { id: string; name: string; woNumbers: string[] }[];
  rows: PanelRow[];
};

export type ImpactPanelData = {
  /** Jumlah device unik di kedua kelompok, termasuk yang terdampak tidak langsung. */
  total: number;
  /** Jumlah device unik yang tersambung cable langsung ke device yang dibahas. */
  direct: number;
  /** Data lalu Daya; kelompok kosong tidak ada. */
  groups: PanelGroup[];
};

const byName = (a: { deviceName: string }, b: { deviceName: string }) =>
  a.deviceName.localeCompare(b.deviceName, "id", { numeric: true });

/** Urutan arah bila satu device tersambung lewat beberapa cable: hilir paling penting. */
const DIRECTION_RANK: Record<PanelDirection, number> = {
  downstream: 0,
  upstream: 1,
  undirected: 2,
};

function groupRows(
  root: string,
  group: ImpactGroup,
  cables: readonly ImpactCable[],
  deviceName: (id: string) => string,
  maintenance: ReadonlySet<string>,
): PanelRow[] {
  const direct = new Map<string, PanelRow>();
  for (const cable of cables) {
    if (cableGroup(cable) !== group) continue;
    const ends = [cable.a, cable.b];
    const rootEnd = ends.find((end) => end.deviceId === root);
    const peer = ends.find((end) => end.deviceId !== root);
    if (!rootEnd || !peer) continue;
    const edge = cableEdge(cable);
    const direction: PanelDirection = !edge
      ? "undirected"
      : edge.from === root
        ? "downstream"
        : "upstream";
    const link = { peerPort: peer.name, rootPort: rootEnd.name, cableLabel: cable.label };
    const existing = direct.get(peer.deviceId);
    if (existing) {
      existing.links.push(link);
      if (DIRECTION_RANK[direction] < DIRECTION_RANK[existing.direction]) {
        existing.direction = direction;
      }
      continue;
    }
    direct.set(peer.deviceId, {
      deviceId: peer.deviceId,
      deviceName: deviceName(peer.deviceId),
      depth: 1,
      via: null,
      links: [link],
      direction,
      outcome: null,
      causes: [],
    });
  }

  const impacts = chainImpact(root, impactEdges(cables, group), maintenance);
  const children = new Map<string, PanelRow[]>();
  for (const impact of impacts) {
    const row = direct.get(impact.deviceId);
    if (row) {
      if (row.direction === "downstream") {
        row.outcome = impact.outcome;
        row.causes = impact.causes ?? [];
      }
      continue;
    }
    if (impact.via === null) continue;
    const child: PanelRow = {
      deviceId: impact.deviceId,
      deviceName: deviceName(impact.deviceId),
      depth: impact.depth,
      via: { id: impact.via, name: deviceName(impact.via) },
      links: [],
      direction: "downstream",
      outcome: impact.outcome,
      causes: impact.causes ?? [],
    };
    children.set(impact.via, [...(children.get(impact.via) ?? []), child]);
  }
  for (const row of direct.values()) {
    row.links.sort((x, y) => x.rootPort.localeCompare(y.rootPort, "id", { numeric: true }));
  }

  // Susunan pohon: baris langsung urut nama, lalu device yang disuplainya di bawahnya.
  const ordered: PanelRow[] = [];
  const append = (row: PanelRow) => {
    ordered.push(row);
    for (const child of (children.get(row.deviceId) ?? []).sort(byName)) append(child);
  };
  for (const row of [...direct.values()].sort(byName)) append(row);
  return ordered;
}

/**
 * Isi panel dampak (KOM-36) untuk device `root`: device terhubung langsung beserta pasangan
 * port-nya (US-IMP-01), ditambah device di hilir rantai daya dan data (US-IMP-04, US-IMP-05)
 * dengan label jalur cadangan (US-IMP-03). Selalu dihitung dari data cable saat ini
 * (US-IMP-02 AC4). `cables` boleh berisi seluruh cable; yang tidak terkait diabaikan.
 * `maintenance` = device yang sedang Maintenance beserta nomor WO Dikerjakan-nya (P1 PR 10).
 */
export function impactPanel(
  root: string,
  cables: readonly ImpactCable[],
  deviceNames: ReadonlyMap<string, string>,
  maintenance: ReadonlyMap<string, readonly string[]> = new Map(),
): ImpactPanelData {
  const name = (id: string) => deviceNames.get(id) ?? id;
  // Urut label agar `via` sama setiap kali dibuka, apa pun urutan baris dari database: device
  // dengan dua penyuplai yang sama-sama mati tampil di bawah penyuplai dengan cable berlabel
  // terkecil.
  const sorted = [...cables].sort((x, y) =>
    x.label.localeCompare(y.label, "id", { numeric: true }),
  );
  const groups: PanelGroup[] = [];
  const all = new Set<string>();
  const direct = new Set<string>();
  for (const group of ["data", "power"] as const) {
    const rows = groupRows(root, group, sorted, name, new Set(maintenance.keys()));
    if (rows.length === 0) continue;
    const outcomes: Record<ImpactOutcome, number> = { down: 0, backup: 0, backup_maintenance: 0 };
    const causes = new Set<string>();
    for (const row of rows) {
      all.add(row.deviceId);
      if (row.depth === 1) direct.add(row.deviceId);
      if (row.outcome) outcomes[row.outcome] += 1;
      for (const cause of row.causes) causes.add(cause);
    }
    groups.push({
      group,
      deviceCount: new Set(rows.map((r) => r.deviceId)).size,
      outcomes,
      maintenanceCauses: [...causes]
        .map((id) => ({ id, name: name(id), woNumbers: [...(maintenance.get(id) ?? [])] }))
        .sort((a, b) => a.name.localeCompare(b.name, "id", { numeric: true })),
      rows,
    });
  }
  return { total: all.size, direct: direct.size, groups };
}
