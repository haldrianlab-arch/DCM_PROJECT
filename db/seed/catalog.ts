import { normalizePortTemplate, type PortTemplateDraft } from "../../src/domain/catalog-rules";
import type { FunctionCategory, PortKind } from "../../src/domain/enums";
import { expandPortRows } from "../../src/domain/schemas/catalog";
import type { Tx } from "../../src/server/db/client";
import { deviceFunctions, manufacturers, models, portTemplates } from "../../src/server/db/schema";

/**
 * Katalog demo (PRD Lampiran A v0.10, keputusan PR 5): 6 manufacturer, 8 device function,
 * 11 model. Port template ditulis dengan pola rentang yang sama dengan editor port template
 * (US-CAT-03), lalu dijabarkan oleh fungsi domain yang sama.
 *
 * Daya maksimum dipilih agar estimasi daya RK-A01 setelah device dipasang (PR 6) = 4.300 W:
 * 3 × PowerEdge R650 (2.400) + Catalyst C9300-48T (350) + Nexus 93180YC-FX (1.100) +
 * FortiGate 600F (450). PDU AP8941 tanpa data daya dilaporkan terpisah (BR-19).
 */

type DemoPort = { name: string; kind: PortKind; connector?: string; isUplink?: boolean };
type DemoModel = {
  manufacturer: string;
  name: string;
  heightU: number;
  fullDepth: boolean;
  maxPowerW: number | null;
  ports: DemoPort[];
};

export const DEMO_MANUFACTURERS = ["APC", "Cisco", "Dell", "Fortinet", "Panduit", "Vertiv"];

export const DEMO_FUNCTIONS: ReadonlyArray<{ name: string; category: FunctionCategory }> = [
  { name: "Server", category: "it" },
  { name: "Switch", category: "it" },
  { name: "Firewall", category: "it" },
  { name: "Storage", category: "it" },
  { name: "Patch panel", category: "it" },
  { name: "PDU", category: "facility" },
  { name: "UPS", category: "facility" },
  { name: "CRAC", category: "facility" },
];

/** Port server: dua port data ke switch ToR (uplink, BR-22) dan dua power inlet. */
const SERVER_PORTS: DemoPort[] = [
  { name: "eth[0-1]", kind: "data", connector: "RJ45", isUplink: true },
  { name: "PSU[1-2]", kind: "power_inlet", connector: "C14" },
];
const DUAL_PSU: DemoPort = { name: "PSU[1-2]", kind: "power_inlet", connector: "C14" };

export const DEMO_MODELS: readonly DemoModel[] = [
  {
    manufacturer: "Dell",
    name: "PowerEdge R650",
    heightU: 1,
    fullDepth: true,
    maxPowerW: 800,
    ports: SERVER_PORTS,
  },
  {
    manufacturer: "Dell",
    name: "PowerEdge R750",
    heightU: 2,
    fullDepth: true,
    maxPowerW: 1100,
    ports: SERVER_PORTS,
  },
  {
    manufacturer: "Dell",
    name: "PowerEdge R640",
    heightU: 1,
    fullDepth: true,
    maxPowerW: 750,
    ports: SERVER_PORTS,
  },
  {
    manufacturer: "Dell",
    name: "PowerVault ME5024",
    heightU: 2,
    fullDepth: true,
    maxPowerW: 580,
    ports: [{ name: "data[1-4]", kind: "data", connector: "SFP+", isUplink: true }, DUAL_PSU],
  },
  {
    manufacturer: "Cisco",
    name: "Catalyst C9300-48T",
    heightU: 1,
    fullDepth: false,
    maxPowerW: 350,
    ports: [
      { name: "port[1-48]", kind: "data", connector: "RJ45" },
      { name: "uplink[1-4]", kind: "data", connector: "SFP+", isUplink: true },
      DUAL_PSU,
    ],
  },
  {
    manufacturer: "Cisco",
    name: "Nexus 93180YC-FX",
    heightU: 1,
    fullDepth: true,
    maxPowerW: 1100,
    ports: [{ name: "eth[1-48]", kind: "data", connector: "SFP28" }, DUAL_PSU],
  },
  {
    manufacturer: "Fortinet",
    name: "FortiGate 600F",
    heightU: 1,
    fullDepth: true,
    maxPowerW: 450,
    ports: [{ name: "port[1-16]", kind: "data", connector: "RJ45" }, DUAL_PSU],
  },
  {
    manufacturer: "APC",
    name: "AP8941",
    heightU: 0,
    fullDepth: false,
    maxPowerW: null,
    ports: [
      { name: "inlet", kind: "power_inlet", connector: "IEC 60309" },
      { name: "outlet[1-24]", kind: "power_outlet", connector: "C13" },
    ],
  },
  {
    manufacturer: "APC",
    name: "Smart-UPS SRT10K",
    heightU: 6,
    fullDepth: true,
    maxPowerW: null,
    ports: [
      { name: "inlet", kind: "power_inlet" },
      { name: "outlet[1-6]", kind: "power_outlet", connector: "C19" },
    ],
  },
  {
    manufacturer: "Vertiv",
    name: "Liebert CRV",
    heightU: 42,
    fullDepth: true,
    maxPowerW: 4500,
    ports: [{ name: "inlet", kind: "power_inlet" }],
  },
  {
    manufacturer: "Panduit",
    name: "CP48BLY",
    heightU: 1,
    fullDepth: false,
    maxPowerW: null,
    ports: [{ name: "port[1-48]", kind: "data", connector: "RJ45" }],
  },
];

/** Port template satu model demo setelah pola dijabarkan. */
export function demoPortTemplates(model: DemoModel): PortTemplateDraft[] {
  return expandPortRows(
    model.ports.map((port) => ({
      name: port.name,
      kind: port.kind,
      connector: port.connector ?? null,
      isUplink: port.isUplink ?? false,
    })),
  ).map(normalizePortTemplate);
}

export type CatalogIds = {
  functions: Map<string, string>;
  /** Kunci "Dell PowerEdge R650". */
  models: Map<string, string>;
};

/** Isi katalog demo. Mengembalikan id device function dan model untuk seed device (PR 6). */
export async function seedCatalog(tx: Tx): Promise<CatalogIds> {
  const makers = await tx
    .insert(manufacturers)
    .values(DEMO_MANUFACTURERS.map((name) => ({ name })))
    .returning({ id: manufacturers.id, name: manufacturers.name });
  const makerId = new Map(makers.map((m) => [m.name, m.id]));

  const fns = await tx
    .insert(deviceFunctions)
    .values([...DEMO_FUNCTIONS])
    .returning({ id: deviceFunctions.id, name: deviceFunctions.name });

  const created = await tx
    .insert(models)
    .values(
      DEMO_MODELS.map((model) => ({
        manufacturerId: makerId.get(model.manufacturer) as string,
        name: model.name,
        heightU: model.heightU,
        fullDepth: model.fullDepth,
        maxPowerW: model.maxPowerW,
      })),
    )
    .returning({ id: models.id, name: models.name, manufacturerId: models.manufacturerId });

  const modelIds = new Map<string, string>();
  const templateRows = DEMO_MODELS.flatMap((model) => {
    const row = created.find(
      (c) => c.name === model.name && c.manufacturerId === makerId.get(model.manufacturer),
    );
    if (!row) throw new Error(`Model demo ${model.name} tidak tersimpan.`);
    modelIds.set(`${model.manufacturer} ${model.name}`, row.id);
    return demoPortTemplates(model).map((port, index) => ({
      ...port,
      modelId: row.id,
      position: index + 1,
    }));
  });
  await tx.insert(portTemplates).values(templateRows);

  return { functions: new Map(fns.map((f) => [f.name, f.id])), models: modelIds };
}
