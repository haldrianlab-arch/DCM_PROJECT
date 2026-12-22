import { eq, inArray } from "drizzle-orm";

import { checkCableEnds, orientCable, type CableEnd } from "../../src/domain/cable-rules";
import type { CableColor, CableType } from "../../src/domain/enums";
import type { Tx } from "../../src/server/db/client";
import { cables, devices, ports } from "../../src/server/db/schema";

/**
 * Cable demo (PRD Lampiran A, keputusan PR 7 P1 dan PR 9): 61 cable.
 *
 * | Label           | Jumlah | Sambungan                                                       |
 * |-----------------|--------|-----------------------------------------------------------------|
 * | C-0001..C-0012  | 12     | `eth0` setiap server → switch ToR rack-nya `port1`-`port3`      |
 * | C-0013..C-0035  | 23     | PDU-A `outletN` → server `PSU1`; PDU-B `outletN` → `PSU2`, kecuali PSU2 srv-backup-01 |
 * | C-0036..C-0039  | 4      | `core-sw-01` `eth1`-`eth4` → `uplink1` setiap switch ToR        |
 * | C-0040..C-0047  | 8      | `ups-01` `outlet1`-`outlet4` → `inlet` PDU-A; `ups-02` → PDU-B   |
 * | C-0048..C-0061  | 14     | PDU-A → `PSU1`, PDU-B → `PSU2` switch ToR, core switch, firewall, storage |
 *
 * Jalur daya A dan B terpisah seperti ruang server sungguhan: ups-01 dimatikan → 4 PDU-A ikut
 * mati, semua device di belakangnya tetap menyala lewat PDU-B, kecuali srv-backup-01 yang PSU2-nya
 * sengaja tidak dicolok (contoh temuan impact analysis, US-IMP-03). core-sw-01 → 4 ToR dan
 * 12 server ikut terputus. Port uplink sudah benar dari katalog (`eth0` server dan `uplink1`
 * C9300 bertanda uplink, port Nexus tidak), sehingga arah data core → ToR → server terbentuk.
 *
 * Aturan yang sama dengan aplikasi: setiap cable dicek `checkCableEnds` dan diurutkan
 * `orientCable` (T8: port A = outlet). Disimpan dengan satu insert (seed tetap cepat walau
 * database jauh).
 */

type DemoCable = {
  a: [device: string, port: string];
  b: [device: string, port: string];
  type: CableType;
  color: CableColor;
  lengthM: number;
};

/** Server di setiap rack, urut posisi dari atas (sama dengan `DEMO_DEVICES`). */
export const RACK_SERVERS: Readonly<Record<string, readonly string[]>> = {
  a01: ["srv-web-01", "srv-db-01", "srv-web-02"],
  a02: ["srv-app-01", "srv-app-02", "srv-db-02"],
  a03: ["srv-web-03", "srv-mail-01", "srv-file-01"],
  a04: ["srv-backup-01", "srv-lms-01", "srv-lms-02"],
};

/** Device selain server yang dicolok ke kedua PDU rack-nya, mulai `outlet4`. */
export const RACK_OTHERS: Readonly<Record<string, readonly string[]>> = {
  a01: ["sw-tor-01", "core-sw-01", "fw-01"],
  a02: ["sw-tor-02"],
  a03: ["sw-tor-03"],
  a04: ["sw-tor-04", "stor-01"],
};

/** Device yang hanya dicolok ke PDU-A: PSU2 belum dipasang (temuan di panel dampak ups-01). */
export const SINGLE_FED = "srv-backup-01";

/** UPS per jalur: ups-01 → PDU-A, ups-02 → PDU-B. */
export const UPS_BY_SIDE = { a: "ups-01", b: "ups-02" } as const;

function powerPair(rack: string, device: string, outlet: number): DemoCable[] {
  return (["a", "b"] as const)
    .filter((side) => side === "a" || device !== SINGLE_FED)
    .map((side): DemoCable => ({
      a: [`pdu-${rack}-${side}`, `outlet${outlet}`],
      b: [device, side === "a" ? "PSU1" : "PSU2"],
      type: "power",
      color: "black",
      lengthM: 1.5,
    }));
}

function demoCables(): DemoCable[] {
  const racks = Object.entries(RACK_SERVERS);
  const dataCables = racks.flatMap(([rack, servers]) =>
    servers.map((server, i): DemoCable => ({
      a: [server, "eth0"],
      b: [`sw-tor-${rack.slice(1)}`, `port${i + 1}`],
      type: "cat6",
      color: "blue",
      lengthM: 1,
    })),
  );
  const serverPower = racks.flatMap(([rack, servers]) =>
    servers.flatMap((server, i) => powerPair(rack, server, i + 1)),
  );
  const uplinks = racks.map(([rack], i): DemoCable => ({
    a: ["core-sw-01", `eth${i + 1}`],
    b: [`sw-tor-${rack.slice(1)}`, "uplink1"],
    type: "fiber",
    color: "yellow",
    lengthM: 3,
  }));
  const ups = (["a", "b"] as const).flatMap((side) =>
    racks.map(([rack], i): DemoCable => ({
      a: [UPS_BY_SIDE[side], `outlet${i + 1}`],
      b: [`pdu-${rack}-${side}`, "inlet"],
      type: "power",
      color: "black",
      lengthM: 5,
    })),
  );
  const otherPower = racks.flatMap(([rack, servers]) =>
    (RACK_OTHERS[rack] ?? []).flatMap((device, i) =>
      powerPair(rack, device, servers.length + i + 1),
    ),
  );
  return [...dataCables, ...serverPower, ...uplinks, ...ups, ...otherPower];
}

export const DEMO_CABLES: readonly DemoCable[] = demoCables();

/** Isi cable demo. Mengembalikan jumlah cable. */
export async function seedCables(tx: Tx): Promise<number> {
  const names = [...new Set(DEMO_CABLES.flatMap((c) => [c.a[0], c.b[0]]))];
  const rows = await tx
    .select({
      portId: ports.id,
      portName: ports.name,
      kind: ports.kind,
      deviceId: devices.id,
      deviceName: devices.name,
      deviceStatus: devices.status,
    })
    .from(ports)
    .innerJoin(devices, eq(ports.deviceId, devices.id))
    .where(inArray(devices.name, names));
  const byKey = new Map(rows.map((row) => [`${row.deviceName}/${row.portName}`, row]));

  const used = new Set<string>();
  const values = DEMO_CABLES.map((demo, index) => {
    const label = `C-${String(index + 1).padStart(4, "0")}`;
    const end = ([device, port]: [string, string]): CableEnd => {
      const row = byKey.get(`${device}/${port}`);
      if (!row) throw new Error(`Port demo ${device} ${port} tidak ada.`);
      return { ...row, usedByCable: used.has(row.portId) ? "seed" : null };
    };
    const [endA, endB] = [end(demo.a), end(demo.b)];
    const problems = checkCableEnds(endA, endB, demo.type);
    if (problems.length > 0) {
      throw new Error(`Cable demo ${label} tidak sah (${problems.map((p) => p.code).join(", ")}).`);
    }
    used.add(endA.portId).add(endB.portId);
    const [a, b] = orientCable(endA, endB);
    return {
      label,
      type: demo.type,
      color: demo.color,
      lengthM: demo.lengthM,
      portAId: a.portId,
      portBId: b.portId,
    };
  });

  await tx.insert(cables).values(values);
  return values.length;
}
