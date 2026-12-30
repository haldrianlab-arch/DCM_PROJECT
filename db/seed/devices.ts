import { addDays, todayWIB } from "../../src/domain/dates";
import type { DeviceStatus, RackFace } from "../../src/domain/enums";
import { normalizePlacement } from "../../src/domain/device-rules";
import { checkPlacement, type PlacedOccupant } from "../../src/domain/rack-placement";
import { nextAssetTags } from "../../src/server/counters";
import type { Tx } from "../../src/server/db/client";
import { devices, ports, portTemplates, racks, rooms } from "../../src/server/db/schema";
import { portsFromTemplates } from "../../src/server/devices";
import { DEMO_MODELS, type CatalogIds } from "./catalog";

/**
 * Device demo (PRD Lampiran A, keputusan PR 6 dan PR 9): 35 device = 28 di rack, 4 tanpa
 * rack, dan 3 tanpa penempatan (2 Stok, 1 Pensiun). Setiap rack: 1 switch ToR (half-depth, sisi
 * belakang, U42), 2 PDU 0U, dan server full-depth; RK-A01 juga berisi core switch dan
 * firewall; RK-A04 berisi patch panel dan storage.
 *
 * RK-A01 = 3 × R650 (2.400 W) + C9300 (350 W) + Nexus (1.100 W) + FortiGate (450 W)
 * = 4.300 W dari kapasitas 5.000 W (86%), 2 PDU tanpa data daya; 5,5U terpakai (13%).
 * Posisi mengikuti wireframe 02 (sw-tor-01 belakang U42, srv-web-01 U40, srv-db-01 U38,
 * core-sw-01 U35, fw-01 U34, srv-web-02 U31).
 *
 * Dua UPS memisahkan jalur daya: ups-01 menyuplai keempat PDU-A (jalur A), ups-02 keempat PDU-B
 * (jalur B), sama seperti ruang server sungguhan (keputusan PR 9, tinjauan preview). ups-02
 * ditaruh paling akhir agar asset tag device lain tetap (ups-02 = DCM-0035).
 *
 * Status Maintenance srv-db-01 (Lampiran A) baru terjadi setelah WO Dikerjakan di-seed (PR 10).
 *
 * Aturan yang sama dengan aplikasi (tech.md §11): posisi diperiksa `checkPlacement`,
 * penempatan dirapikan `normalizePlacement`, asset tag diambil lewat `counters.ts`, dan port
 * disalin dari port template dengan `portsFromTemplates`. Bedanya hanya cara menyimpan:
 * sekaligus (beberapa perintah, bukan tujuh perintah per device), agar `pnpm db:seed` dan tes
 * yang mereset data tetap cepat walau database jauh (Neon us-east-2). Tanggal relatif
 * terhadap hari ini (WIB).
 */

const ROOM = "Ruang Server Gedung A";

type DemoDevice = {
  name: string;
  model: string;
  fn: string;
  status?: DeviceStatus;
  /** Nama rack; `null` = berdiri di lantai room; tidak diisi = tanpa penempatan (Stok/Pensiun). */
  rack?: string | null;
  face?: RackFace;
  u?: number;
  /** Akhir garansi = hari ini + n hari; `null` = tanpa data pembelian (US-DEV-01 AC5). */
  warrantyInDays: number | null;
};

const R650 = "Dell PowerEdge R650";
const R750 = "Dell PowerEdge R750";
const R640 = "Dell PowerEdge R640";
const C9300 = "Cisco Catalyst C9300-48T";
const PDU = "APC AP8941";

/** Switch ToR di belakang U42, dua PDU 0U, lalu device lain di sisi depan. */
function rackSet(rack: string, suffix: string, torWarranty: number, others: DemoDevice[]) {
  const pdu = (side: "a" | "b"): DemoDevice => ({
    name: `pdu-${suffix}-${side}`,
    model: PDU,
    fn: "PDU",
    rack,
    warrantyInDays: null,
  });
  const tor: DemoDevice = {
    name: `sw-tor-${suffix.slice(-2)}`,
    model: C9300,
    fn: "Switch",
    rack,
    face: "rear",
    u: 42,
    warrantyInDays: torWarranty,
  };
  return [
    tor,
    pdu("a"),
    pdu("b"),
    ...others.map((device) => ({ ...device, rack, face: device.face ?? ("front" as const) })),
  ];
}

export const DEMO_DEVICES: readonly DemoDevice[] = [
  // srv-web-01 = DCM-0001 (wireframe 02).
  {
    name: "srv-web-01",
    model: R650,
    fn: "Server",
    rack: "RK-A01",
    face: "front",
    u: 40,
    warrantyInDays: 520,
  },
  ...rackSet("RK-A01", "a01", 235, [
    {
      name: "core-sw-01",
      model: "Cisco Nexus 93180YC-FX",
      fn: "Switch",
      u: 35,
      warrantyInDays: 400,
    },
    { name: "fw-01", model: "Fortinet FortiGate 600F", fn: "Firewall", u: 34, warrantyInDays: 300 },
    // Garansi sudah habis (Lampiran A, wireframe 01).
    { name: "srv-db-01", model: R650, fn: "Server", u: 38, warrantyInDays: -7 },
    { name: "srv-web-02", model: R650, fn: "Server", u: 31, warrantyInDays: 520 },
  ]),
  ...rackSet("RK-A02", "a02", 235, [
    { name: "srv-app-01", model: R750, fn: "Server", u: 39, warrantyInDays: 700 },
    { name: "srv-app-02", model: R650, fn: "Server", u: 37, warrantyInDays: 25 },
    { name: "srv-db-02", model: R750, fn: "Server", u: 34, warrantyInDays: 700 },
  ]),
  ...rackSet("RK-A03", "a03", 19, [
    { name: "srv-web-03", model: R650, fn: "Server", u: 40, warrantyInDays: 600 },
    { name: "srv-mail-01", model: R650, fn: "Server", u: 38, warrantyInDays: 28 },
    { name: "srv-file-01", model: R750, fn: "Server", u: 35, warrantyInDays: 800 },
  ]),
  ...rackSet("RK-A04", "a04", 235, [
    // Patch panel half-depth di depan U42, switch ToR di belakang U42 (US-DEV-02 AC3).
    { name: "pp-a04-01", model: "Panduit CP48BLY", fn: "Patch panel", u: 42, warrantyInDays: null },
    { name: "stor-01", model: "Dell PowerVault ME5024", fn: "Storage", u: 38, warrantyInDays: 900 },
    { name: "srv-backup-01", model: R750, fn: "Server", u: 35, warrantyInDays: 900 },
    { name: "srv-lms-01", model: R650, fn: "Server", u: 33, warrantyInDays: 600 },
    { name: "srv-lms-02", model: R650, fn: "Server", u: 31, warrantyInDays: 600 },
  ]),
  // Tanpa rack, berdiri di lantai room (US-DEV-02 AC8).
  { name: "ups-01", model: "APC Smart-UPS SRT10K", fn: "UPS", rack: null, warrantyInDays: 88 },
  { name: "crac-01", model: "Vertiv Liebert CRV", fn: "CRAC", rack: null, warrantyInDays: 400 },
  { name: "crac-02", model: "Vertiv Liebert CRV", fn: "CRAC", rack: null, warrantyInDays: 400 },
  // Tanpa penempatan (BR-05).
  { name: "srv-app-03", model: R640, fn: "Server", status: "stock", warrantyInDays: 1046 },
  { name: "sw-spare-01", model: C9300, fn: "Switch", status: "stock", warrantyInDays: 700 },
  { name: "srv-old-01", model: R640, fn: "Server", status: "retired", warrantyInDays: null },
  // Jalur B (PR 9); berdiri di lantai room seperti ups-01.
  { name: "ups-02", model: "APC Smart-UPS SRT10K", fn: "UPS", rack: null, warrantyInDays: 700 },
];

const VENDORS = ["PT Mitra Solusi", "PT Data Prima"];
const SERIAL_PREFIX: Record<string, string> = {
  Dell: "DL",
  Cisco: "FOC",
  Fortinet: "FG",
  APC: "AS",
  Vertiv: "VT",
  Panduit: "PN",
};

/** Isi device demo beserta port-nya. Mengembalikan jumlah device dan port. */
export async function seedDevices(
  tx: Tx,
  catalog: CatalogIds,
  rackIds: Map<string, string>,
  today: string = todayWIB(),
): Promise<{ devices: number; ports: number }> {
  const roomRows = await tx.select({ id: rooms.id, name: rooms.name }).from(rooms);
  const roomId = roomRows.find((room) => room.name === ROOM)?.id;
  if (!roomId) throw new Error(`Room demo ${ROOM} belum ada.`);
  const rackHeight = new Map(
    (await tx.select({ id: racks.id, heightU: racks.heightU }).from(racks)).map((r) => [
      r.id,
      r.heightU,
    ]),
  );
  const specs = new Map(DEMO_MODELS.map((m) => [`${m.manufacturer} ${m.name}`, m]));
  const occupants = new Map<string, (PlacedOccupant & { name: string })[]>();
  const tags = await nextAssetTags(tx, DEMO_DEVICES.length);

  const values = DEMO_DEVICES.map((demo, index) => {
    const spec = specs.get(demo.model);
    const modelId = catalog.models.get(demo.model);
    const functionId = catalog.functions.get(demo.fn);
    if (!spec || !modelId || !functionId) throw new Error(`Katalog demo ${demo.name} tidak ada.`);
    const status = demo.status ?? "active";
    const rackId = demo.rack ? (rackIds.get(demo.rack) ?? null) : null;
    if (demo.rack && !rackId) throw new Error(`Rack demo ${demo.rack} tidak ada.`);

    const placement = normalizePlacement(
      status,
      { roomId, rackId, face: demo.face ?? null, positionU: demo.u ?? null },
      spec.heightU,
    );
    if (placement.rackId && placement.face && placement.positionU !== null) {
      const others = occupants.get(placement.rackId) ?? [];
      const candidate = {
        positionU: placement.positionU,
        face: placement.face,
        heightU: spec.heightU,
        fullDepth: spec.fullDepth,
      };
      const check = checkPlacement(rackHeight.get(placement.rackId) ?? 0, candidate, others);
      if (!check.ok) throw new Error(`Posisi demo ${demo.name} tidak sah (${check.reason}).`);
      occupants.set(placement.rackId, [
        ...others,
        { ...candidate, deviceId: demo.name, name: demo.name },
      ]);
    }

    const warrantyEnd = demo.warrantyInDays === null ? null : addDays(today, demo.warrantyInDays);
    const maker = demo.model.split(" ")[0];
    return {
      assetTag: tags[index],
      name: demo.name,
      modelId,
      functionId,
      status,
      ...placement,
      serial: demo.fn === "PDU" ? null : `${SERIAL_PREFIX[maker] ?? "SN"}${24001 + index}`,
      purchaseDate: warrantyEnd ? addDays(warrantyEnd, -3 * 365) : null,
      vendor: warrantyEnd ? VENDORS[index % VENDORS.length] : null,
      warrantyEnd,
    };
  });

  const created = await tx
    .insert(devices)
    .values(values)
    .returning({ id: devices.id, modelId: devices.modelId });
  const templates = await tx.select().from(portTemplates);
  const portRows = created.flatMap((device) =>
    portsFromTemplates(
      device.id,
      templates.filter((template) => template.modelId === device.modelId),
    ),
  );
  if (portRows.length > 0) await tx.insert(ports).values(portRows);
  return { devices: created.length, ports: portRows.length };
}
