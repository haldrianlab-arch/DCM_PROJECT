import { and, eq } from "drizzle-orm";

import { getDb } from "@/server/db/client";
import { cables, devices, ports } from "@/server/db/schema";
import { createTestDevice, createTestRack, uniqueName } from "./devices";

/**
 * Data uji E2E cable (US-CAB-01, US-CAB-02). Setiap tes memakai rack dan device uji sendiri
 * (server R650, switch ToR C9300, PDU AP8941), sehingga 46 cable demo tidak berubah dan proyek
 * desktop serta HP tidak berebut port. Nama diawali `cablePrefix` (nama proyek dan nomor
 * worker); pembersihan lewat `removeDeviceTestData(prefix)`, yang menghapus cable lebih dulu.
 */
export const cablePrefix = (info: { project: { name: string }; workerIndex: number }) =>
  `tes-e2e-cab-${info.project.name}-w${info.workerIndex}-`;

/** Label cable uji unik (paling panjang 40 karakter, batas kolom label). */
export const cableLabel = (prefix: string) => uniqueName(prefix.replace("tes-e2e-cab-", "C-"), "c");

/** Rack uji berisi satu server, satu switch ToR, dan satu PDU 0U. */
export async function createCableTestDevices(prefix: string) {
  const rack = await createTestRack(prefix);
  const placement = { roomId: rack.roomId, rackId: rack.id, face: "front" as const };
  const server = await createTestDevice(prefix, { ...placement, positionU: 10 });
  const tor = await createTestDevice(
    prefix,
    { ...placement, positionU: 40 },
    { model: "Cisco Catalyst C9300-48T", fn: "Switch", label: "tor" },
  );
  const pdu = await createTestDevice(
    prefix,
    { roomId: rack.roomId },
    { model: "APC AP8941", fn: "PDU", label: "pdu" },
  );
  return { rack, server, tor, pdu };
}

async function portId(deviceId: string, name: string) {
  const [row] = await getDb()
    .select({ id: ports.id })
    .from(ports)
    .where(and(eq(ports.deviceId, deviceId), eq(ports.name, name)));
  return row.id;
}

/** Cable uji disisipkan langsung (untuk tes ubah dan lepas). */
export async function createTestCable(
  a: { deviceId: string; port: string },
  b: { deviceId: string; port: string },
  label: string,
) {
  const [cable] = await getDb()
    .insert(cables)
    .values({
      label,
      type: "cat6",
      color: "blue",
      lengthM: 1,
      portAId: await portId(a.deviceId, a.port),
      portBId: await portId(b.deviceId, b.port),
    })
    .returning();
  return cable;
}

/** Id device demo menurut nama (hanya dibaca). */
export async function demoDeviceId(name: string) {
  const [row] = await getDb()
    .select({ id: devices.id })
    .from(devices)
    .where(eq(devices.name, name));
  return row.id;
}
