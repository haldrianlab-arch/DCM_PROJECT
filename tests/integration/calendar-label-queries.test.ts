import { and, asc, eq, gte, isNotNull, lte } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import { addDays, addInterval, todayWIB } from "@/domain/dates";
import { devices, maintenancePlans, racks, workOrders } from "@/server/db/schema";
import { getCalendarItems } from "@/server/queries/calendar";
import { getLabelDevicesByIds, getRackLabelDevices } from "@/server/queries/labels";
import { canRunDbTests, withRollback } from "./db-helpers";

/**
 * Query HAL-19 Kalender (US-CAL-01) dan HAL-28 Cetak label (US-QR-03), rencana PR 16. Data uji
 * dibuat di dalam transaksi yang dibatalkan; data demo tidak berubah.
 */
const today = todayWIB();

describe.skipIf(!canRunDbTests)("query kalender dan cetak label", () => {
  it("US-CAL-01 AC1: semua WO bertenggat di rentang tampil; filter Jenis Korektif tanpa plan", async () => {
    await withRollback(async (tx) => {
      const from = addDays(today, -40);
      const to = addDays(today, 40);
      const expected = await tx
        .select({ number: workOrders.number, type: workOrders.type })
        .from(workOrders)
        .where(and(gte(workOrders.due, from), lte(workOrders.due, to)));
      expect(expected.length).toBeGreaterThan(0);

      const items = await getCalendarItems(tx, { from, to }, today);
      const numbers = items.flatMap((i) => (i.kind === "wo" ? [i.number] : []));
      expect(numbers.sort()).toEqual(expected.map((e) => e.number).sort());

      const corrective = await getCalendarItems(tx, { from, to, type: "corrective" }, today);
      expect(corrective.every((i) => i.kind === "wo")).toBe(true);
      expect(corrective.map((i) => (i.kind === "wo" ? i.number : "")).sort()).toEqual(
        expected
          .filter((e) => e.type === "corrective")
          .map((e) => e.number)
          .sort(),
      );
    });
  });

  it("US-CAL-01 AC2: tenggat plan tanpa WO tampil; setelah ada WO terbuka mulai interval berikutnya", async () => {
    await withRollback(async (tx) => {
      const [device] = await tx
        .select({ id: devices.id })
        .from(devices)
        .where(eq(devices.status, "active"))
        .orderBy(asc(devices.assetTag))
        .limit(1);
      const nextDue = addDays(today, 20);
      const [plan] = await tx
        .insert(maintenancePlans)
        .values({
          title: "Tes kalender bulanan",
          deviceId: device.id,
          intervalValue: 1,
          intervalUnit: "month",
          nextDue,
        })
        .returning({ id: maintenancePlans.id });
      const range = { from: today, to: addInterval(today, 2, "month") };
      const planDates = async () =>
        (await getCalendarItems(tx, range, today))
          .filter((i) => i.kind === "plan" && i.planId === plan.id)
          .map((i) => i.due);

      expect(await planDates()).toEqual(
        [nextDue, addInterval(nextDue, 1, "month")].filter((d) => d <= range.to),
      );

      await tx.insert(workOrders).values({
        number: "WO-9900",
        type: "preventive",
        title: "Tes kalender bulanan",
        deviceId: device.id,
        planId: plan.id,
        due: nextDue,
        status: "scheduled",
      });
      const dates = await planDates();
      expect(dates).not.toContain(nextDue);
      expect(dates[0]).toBe(addInterval(nextDue, 1, "month"));
      const items = await getCalendarItems(tx, range, today);
      expect(
        items.some((i) => i.kind === "wo" && i.number === "WO-9900" && i.due === nextDue),
      ).toBe(true);
    });
  });

  it("US-QR-03 AC1: device terpilih urut asset tag; semua device satu rack urut posisi dari atas", async () => {
    await withRollback(async (tx) => {
      const picked = await tx
        .select({ id: devices.id, assetTag: devices.assetTag })
        .from(devices)
        .orderBy(asc(devices.assetTag))
        .limit(3);
      const result = await getLabelDevicesByIds(tx, [picked[2].id, picked[0].id, picked[1].id]);
      expect(result.map((d) => d.assetTag)).toEqual(picked.map((d) => d.assetTag));

      const [rack] = await tx
        .select({ id: racks.id, name: racks.name })
        .from(racks)
        .innerJoin(devices, eq(devices.rackId, racks.id))
        .where(isNotNull(devices.positionU))
        .limit(1);
      const inRack = await tx
        .select({ positionU: devices.positionU })
        .from(devices)
        .where(eq(devices.rackId, rack.id));
      const labels = await getRackLabelDevices(tx, rack.id);
      expect(labels?.rackName).toBe(rack.name);
      expect(labels?.devices).toHaveLength(inRack.length);
      const positions = await Promise.all(
        (labels?.devices ?? []).map(
          async (d) =>
            (
              await tx
                .select({ positionU: devices.positionU })
                .from(devices)
                .where(eq(devices.id, d.id))
            )[0].positionU ?? 0,
        ),
      );
      expect(positions).toEqual([...positions].sort((a, b) => b - a));
      expect(await getRackLabelDevices(tx, "6f1c2b8e-4a5d-4c3b-9e7f-1a2b3c4d5e6f")).toBeNull();
    });
  });
});
