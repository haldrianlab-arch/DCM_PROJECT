import { alias } from "drizzle-orm/pg-core";
import { asc, eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";

import { DEMO_CABLES } from "../../db/seed/cables";
import { DEMO_MODELS } from "../../db/seed/catalog";
import { DEMO_DEVICES } from "../../db/seed/devices";
import { DEMO_PLANS } from "../../db/seed/plans";
import { APP_TABLES, resetDemoData } from "../../db/seed/reset";
import { DEMO_USERS } from "../../db/seed/users";
import { planHistoryDues } from "../../db/seed/work-orders";
import { addDays, addInterval, todayWIB, warrantyState } from "@/domain/dates";
import { canAssignTechnician } from "@/domain/plan-rules";
import { isOverdue } from "@/domain/work-order-rules";
import { nextAssetTag, nextWoNumber } from "@/server/counters";
import { getDb } from "@/server/db/client";
import {
  auditLogs,
  cables,
  cronRuns,
  deviceFunctions,
  devices,
  maintenancePlanItems,
  maintenancePlans,
  manufacturers,
  models,
  ports,
  portTemplates,
  racks,
  rooms,
  sites,
  notifications,
  user,
  workOrderItems,
  workOrders,
} from "@/server/db/schema";
import { getRackDetail } from "@/server/queries/locations";
import { canRunAuthTests, SEED_PASSWORD } from "./helpers";

const EXPECTED_SUMMARY = {
  users: 4,
  sites: 1,
  rooms: 2,
  racks: 4,
  manufacturers: 6,
  deviceFunctions: 8,
  models: 11,
  devices: 35,
  ports: 664,
  cables: 61,
  plans: 20,
  workOrders: 16,
  notifications: 6,
};

/** NFR-08: `pnpm db:seed` mengembalikan database ke data demo dengan satu perintah. */
describe.skipIf(!canRunAuthTests)("seed data demo (NFR-08)", () => {
  const db = getDb();

  afterAll(async () => {
    await resetDemoData(db, SEED_PASSWORD);
    await db.$client.end();
  });

  it("NFR-08: mengosongkan semua tabel aplikasi, termasuk tabel PR 3", () => {
    for (const table of [
      "user",
      "session",
      "sites",
      "devices",
      "work_orders",
      "audit_logs",
      "counters",
    ]) {
      expect(APP_TABLES).toContain(table);
    }
  });

  it("NFR-08: berisi 4 akun demo, 1 site, 2 room, dan 4 rack", async () => {
    const summary = await resetDemoData(db, SEED_PASSWORD);
    expect(summary).toMatchObject({ users: 4, sites: 1, rooms: 2, racks: 4 });

    const users = await db.select({ email: user.email }).from(user);
    expect(users.map((u) => u.email).sort()).toEqual(DEMO_USERS.map((u) => u.email).sort());
  });

  it("NFR-08: lokasi sesuai PRD Lampiran A (Gedung A berisi RK-A01 s.d. RK-A04, Gedung B kosong)", async () => {
    await resetDemoData(db, SEED_PASSWORD);
    const [site] = await db.select().from(sites);
    expect(site.name).toBe("Kampus Utama");

    const roomRows = await db.select().from(rooms).orderBy(asc(rooms.name));
    expect(roomRows.map((r) => r.name)).toEqual(["Ruang Server Gedung A", "Ruang Server Gedung B"]);
    expect(roomRows.every((r) => r.siteId === site.id)).toBe(true);

    const rackRows = await db
      .select({
        name: racks.name,
        roomId: racks.roomId,
        heightU: racks.heightU,
        cap: racks.powerCapacityW,
      })
      .from(racks)
      .orderBy(asc(racks.name));
    expect(rackRows).toEqual([
      { name: "RK-A01", roomId: roomRows[0].id, heightU: 42, cap: 5000 },
      { name: "RK-A02", roomId: roomRows[0].id, heightU: 42, cap: null },
      { name: "RK-A03", roomId: roomRows[0].id, heightU: 42, cap: null },
      { name: "RK-A04", roomId: roomRows[0].id, heightU: 42, cap: null },
    ]);
  });

  it("NFR-08: dijalankan dua kali hasilnya sama, dan counter lanjut dari device seed terakhir", async () => {
    await resetDemoData(db, SEED_PASSWORD);
    await db.transaction(async (tx) => nextAssetTag(tx));
    const again = await resetDemoData(db, SEED_PASSWORD);
    expect(again).toEqual(EXPECTED_SUMMARY);
    expect(await db.transaction(async (tx) => nextAssetTag(tx))).toBe("DCM-0036");
  });

  it("NFR-08: 35 device demo (PRD Lampiran A): 28 di rack, 4 tanpa rack, 2 Stok, 1 Pensiun; asset tag DCM-0001 s.d. DCM-0035", async () => {
    await resetDemoData(db, SEED_PASSWORD);
    const rows = await db.select().from(devices);
    expect(rows).toHaveLength(DEMO_DEVICES.length);
    expect(rows.filter((d) => d.rackId !== null)).toHaveLength(28);
    expect(
      rows
        .filter((d) => d.status === "active" && d.rackId === null)
        .map((d) => d.name)
        .sort(),
    ).toEqual(["crac-01", "crac-02", "ups-01", "ups-02"]);
    expect(
      rows
        .filter((d) => d.status === "stock")
        .map((d) => d.name)
        .sort(),
    ).toEqual(["srv-app-03", "sw-spare-01"]);
    expect(rows.filter((d) => d.status === "retired").map((d) => d.name)).toEqual(["srv-old-01"]);
    for (const d of rows.filter((d) => d.status !== "active")) {
      expect([d.roomId, d.rackId, d.face, d.positionU]).toEqual([null, null, null, null]);
    }
    expect(rows.map((d) => d.assetTag).sort()).toEqual(
      Array.from({ length: 35 }, (_, i) => `DCM-${String(i + 1).padStart(4, "0")}`),
    );
    expect(rows.find((d) => d.name === "srv-web-01")?.assetTag).toBe("DCM-0001");
    // ups-02 ditambahkan PR 9 paling akhir agar asset tag device lain tidak bergeser.
    expect(rows.find((d) => d.name === "ups-02")?.assetTag).toBe("DCM-0035");
  });

  it("NFR-08: RK-A01 = 5,5U terpakai (13%), 4.300 / 5.000 W (86%), 2 PDU 0U tanpa data daya (wireframe 02)", async () => {
    await resetDemoData(db, SEED_PASSWORD);
    const [rack] = await db.select().from(racks).where(eq(racks.name, "RK-A01"));
    const detail = await getRackDetail(db, rack.id);
    expect(detail?.usage).toEqual({ usedU: 5.5, freeU: 36.5, percent: 13 });
    expect(detail?.power).toMatchObject({ totalW: 4300, withoutPowerData: 2 });
    expect(detail?.capacity).toEqual({ percent: 86, over: false });
    const byName = new Map(detail?.devices.map((d) => [d.name, d]));
    expect(byName.get("sw-tor-01")).toMatchObject({ face: "rear", positionU: 42 });
    expect(byName.get("srv-web-01")).toMatchObject({ face: "front", positionU: 40 });
    expect(byName.get("pdu-a01-a")).toMatchObject({ positionU: null, heightU: 0 });
  });

  it("NFR-08: garansi demo relatif terhadap hari ini: srv-db-01 habis, 3 device segera habis (30 hari)", async () => {
    await resetDemoData(db, SEED_PASSWORD);
    const today = todayWIB();
    const rows = await db.select().from(devices);
    const state = (name: string) =>
      warrantyState(rows.find((d) => d.name === name)!.warrantyEnd, today);
    expect(state("srv-db-01")).toBe("expired");
    expect(rows.find((d) => d.name === "srv-db-01")?.warrantyEnd).toBe(addDays(today, -7));
    expect(
      rows
        .filter((d) => warrantyState(d.warrantyEnd, today) === "soon")
        .map((d) => d.name)
        .sort(),
    ).toEqual(["srv-app-02", "srv-mail-01", "sw-tor-03"]);
    expect(rows.filter((d) => warrantyState(d.warrantyEnd, today) === "expired")).toHaveLength(1);
  });

  it("NFR-08: tetap berhasil walau audit log mereferensikan akun demo", async () => {
    await resetDemoData(db, SEED_PASSWORD);
    const [andi] = await db.select().from(user).where(eq(user.email, "andi@kampus.ac.id"));
    await db.insert(auditLogs).values({
      actorId: andi.id,
      action: "create",
      entityType: "site",
      entityId: crypto.randomUUID(),
      entityLabel: "Site uji",
    });
    await expect(resetDemoData(db, SEED_PASSWORD)).resolves.toMatchObject({ users: 4 });
    expect(await db.select().from(auditLogs)).toHaveLength(0);
  });

  it("NFR-08: katalog sesuai PRD Lampiran A (6 manufacturer, 8 device function, 11 model)", async () => {
    expect(await resetDemoData(db, SEED_PASSWORD)).toEqual(EXPECTED_SUMMARY);

    const makers = await db.select({ name: manufacturers.name }).from(manufacturers);
    expect(makers.map((m) => m.name).sort()).toEqual([
      "APC",
      "Cisco",
      "Dell",
      "Fortinet",
      "Panduit",
      "Vertiv",
    ]);

    const fns = await db
      .select({ name: deviceFunctions.name, category: deviceFunctions.category })
      .from(deviceFunctions);
    expect(
      fns
        .filter((f) => f.category === "facility")
        .map((f) => f.name)
        .sort(),
    ).toEqual(["CRAC", "PDU", "UPS"]);
    expect(fns).toHaveLength(8);

    const rows = await db
      .select({
        maker: manufacturers.name,
        name: models.name,
        id: models.id,
        heightU: models.heightU,
      })
      .from(models)
      .innerJoin(manufacturers, eq(manufacturers.id, models.manufacturerId));
    expect(rows).toHaveLength(DEMO_MODELS.length);

    const templates = await db.select().from(portTemplates);
    const portsOf = (maker: string, name: string) => {
      const id = rows.find((r) => r.maker === maker && r.name === name)?.id;
      return templates.filter((t) => t.modelId === id).sort((a, b) => a.position - b.position);
    };
    // US-CAT-03: pola rentang dijabarkan dengan fungsi yang sama dengan editor port template.
    const tor = portsOf("Cisco", "Catalyst C9300-48T");
    expect(tor).toHaveLength(54);
    expect(tor.map((p) => p.name).slice(0, 2)).toEqual(["port1", "port2"]);
    expect(tor.filter((p) => p.isUplink).map((p) => p.name)).toEqual([
      "uplink1",
      "uplink2",
      "uplink3",
      "uplink4",
    ]);
    expect(portsOf("APC", "AP8941").map((p) => p.kind)).toEqual([
      "power_inlet",
      ...Array<string>(24).fill("power_outlet"),
    ]);
    expect(portsOf("Dell", "PowerEdge R650").map((p) => [p.name, p.isUplink])).toEqual([
      ["eth0", true],
      ["eth1", true],
      ["PSU1", false],
      ["PSU2", false],
    ]);
    expect(rows.find((r) => r.name === "AP8941")?.heightU).toBe(0);
  });

  it("PR 9: 61 cable demo (Lampiran A, keputusan 46 dan 50); jalur daya A dari ups-01, jalur B dari ups-02; cable daya selalu outlet di port A (T8)", async () => {
    await resetDemoData(db, SEED_PASSWORD);
    const portA = alias(ports, "port_a");
    const portB = alias(ports, "port_b");
    const deviceA = alias(devices, "device_a");
    const deviceB = alias(devices, "device_b");
    const rows = await db
      .select({
        label: cables.label,
        type: cables.type,
        color: cables.color,
        lengthM: cables.lengthM,
        a: deviceA.name,
        aPort: portA.name,
        aKind: portA.kind,
        b: deviceB.name,
        bPort: portB.name,
        bKind: portB.kind,
      })
      .from(cables)
      .innerJoin(portA, eq(portA.id, cables.portAId))
      .innerJoin(portB, eq(portB.id, cables.portBId))
      .innerJoin(deviceA, eq(deviceA.id, portA.deviceId))
      .innerJoin(deviceB, eq(deviceB.id, portB.deviceId))
      .orderBy(asc(cables.label));

    expect(rows).toHaveLength(DEMO_CABLES.length);
    expect(rows.map((r) => r.label)).toEqual(
      Array.from({ length: 61 }, (_, i) => `C-${String(i + 1).padStart(4, "0")}`),
    );
    const count = (type: string) => rows.filter((r) => r.type === type).length;
    expect([count("cat6"), count("power"), count("fiber"), count("dac")]).toEqual([12, 45, 4, 0]);
    for (const row of rows.filter((r) => r.type === "power")) {
      expect([row.aKind, row.bKind], row.label).toEqual(["power_outlet", "power_inlet"]);
    }
    expect(rows[0]).toEqual({
      label: "C-0001",
      type: "cat6",
      color: "blue",
      lengthM: 1,
      a: "srv-web-01",
      aPort: "eth0",
      aKind: "data",
      b: "sw-tor-01",
      bPort: "port1",
      bKind: "data",
    });
    const racks = ["a01", "a02", "a03", "a04"];
    for (const [ups, side] of [
      ["ups-01", "a"],
      ["ups-02", "b"],
    ]) {
      expect(rows.filter((r) => r.a === ups).map((r) => [r.aPort, r.b, r.bPort])).toEqual(
        racks.map((rack, i) => [`outlet${i + 1}`, `pdu-${rack}-${side}`, "inlet"]),
      );
    }
    // Setiap device ber-PSU di rack dicolok ke PDU-A (PSU1) dan PDU-B (PSU2) rack-nya, kecuali
    // PSU2 srv-backup-01 yang sengaja kosong (contoh temuan panel dampak).
    const fed = rows.filter((r) => r.type === "power" && r.a.startsWith("pdu-"));
    const psu = (side: "a" | "b") =>
      fed
        .filter((r) => r.a.endsWith(`-${side}`))
        .map((r) => `${r.b} ${r.bPort} ${r.a.slice(4, 7)}`);
    const inRack = Object.entries({
      a01: ["srv-web-01", "srv-db-01", "srv-web-02", "sw-tor-01", "core-sw-01", "fw-01"],
      a02: ["srv-app-01", "srv-app-02", "srv-db-02", "sw-tor-02"],
      a03: ["srv-web-03", "srv-mail-01", "srv-file-01", "sw-tor-03"],
      a04: ["srv-backup-01", "srv-lms-01", "srv-lms-02", "sw-tor-04", "stor-01"],
    }).flatMap(([rack, names]) => names.map((name) => ({ rack, name })));
    expect(psu("a").sort()).toEqual(inRack.map((d) => `${d.name} PSU1 ${d.rack}`).sort());
    expect(psu("b").sort()).toEqual(
      inRack
        .filter((d) => d.name !== "srv-backup-01")
        .map((d) => `${d.name} PSU2 ${d.rack}`)
        .sort(),
    );
    expect(rows.filter((r) => r.a === "core-sw-01").map((r) => [r.aPort, r.b, r.bPort])).toEqual([
      ["eth1", "sw-tor-01", "uplink1"],
      ["eth2", "sw-tor-02", "uplink1"],
      ["eth3", "sw-tor-03", "uplink1"],
      ["eth4", "sw-tor-04", "uplink1"],
    ]);
  });

  it("PR 9, PR 10: 20 maintenance plan demo (Lampiran A, keputusan P1 PR 9 dan P2 PR 10): 19 aktif, 1 nonaktif, tenggat relatif hari ini, teknisi lolos BR-12", async () => {
    await resetDemoData(db, SEED_PASSWORD);
    const today = todayWIB();
    const rows = await db
      .select({
        id: maintenancePlans.id,
        title: maintenancePlans.title,
        device: devices.name,
        category: deviceFunctions.category,
        active: maintenancePlans.active,
        intervalValue: maintenancePlans.intervalValue,
        intervalUnit: maintenancePlans.intervalUnit,
        nextDue: maintenancePlans.nextDue,
        technician: user,
      })
      .from(maintenancePlans)
      .innerJoin(devices, eq(devices.id, maintenancePlans.deviceId))
      .innerJoin(deviceFunctions, eq(deviceFunctions.id, devices.functionId))
      .leftJoin(user, eq(user.id, maintenancePlans.defaultTechnicianId));
    expect(rows).toHaveLength(DEMO_PLANS.length);
    expect(rows.filter((r) => r.active)).toHaveLength(19);
    expect(rows.filter((r) => !r.active).map((r) => r.device)).toEqual(["srv-old-01"]);
    expect(rows.map((r) => r.device)).not.toContain("srv-lms-02");

    const byTitle = new Map(rows.map((r) => [r.title, r]));
    // Plan yang punya riwayat WO boleh bergeser paling banyak 3 hari di akhir bulan agar BR-09
    // tetap benar (db/seed/work-orders.ts): lebih lambat, kecuali srv-db-01 lebih awal.
    const near = (title: string, days: number, shift: 1 | -1 = 1) => {
      const due = byTitle.get(title)?.nextDue ?? "";
      const [from, to] = shift === 1 ? [days, days + 3] : [days - 3, days];
      expect(due >= addDays(today, from) && due <= addDays(today, to), `${title} ${due}`).toBe(
        true,
      );
    };
    expect(byTitle.get("Cek baterai ups-01")).toMatchObject({
      intervalValue: 3,
      intervalUnit: "month",
    });
    near("Cek baterai ups-01", 2);
    expect(byTitle.get("Bersihkan filter crac-01")).toMatchObject({
      intervalValue: 1,
      technician: null,
    });
    near("Bersihkan filter crac-01", 3);
    expect(byTitle.get("Update firmware sw-tor-01")).toMatchObject({
      intervalValue: 6,
      nextDue: addDays(today, 5),
    });
    near("Cek fisik server srv-db-01", -3, -1);
    expect(byTitle.get("Cek baterai ups-02")).toMatchObject({
      device: "ups-02",
      intervalValue: 3,
      nextDue: addDays(today, 47),
    });
    for (const row of rows) {
      if (!row.technician) continue;
      const tech = { ...row.technician, active: !row.technician.banned };
      expect(canAssignTechnician(tech, row.category), row.title).toBe(true);
    }

    const items = await db
      .select({ planId: maintenancePlanItems.planId, text: maintenancePlanItems.text })
      .from(maintenancePlanItems)
      .orderBy(asc(maintenancePlanItems.position));
    for (const row of rows) {
      expect(items.filter((i) => i.planId === row.id).length, row.title).toBeGreaterThan(0);
    }
    expect(
      items.filter((i) => i.planId === byTitle.get("Cek baterai ups-01")?.id).map((i) => i.text),
    ).toEqual(DEMO_PLANS[0].items);
  });

  it("PR 10: 16 work order demo (Lampiran A, keputusan P2): 7 terbuka, 1 Dikerjakan dan terlambat, 1 tanpa teknisi, nomor menurut waktu dibuat", async () => {
    const summary = await resetDemoData(db, SEED_PASSWORD);
    expect(summary.workOrders).toBe(16);
    const today = todayWIB();
    const rows = await db
      .select({
        wo: workOrders,
        device: devices.name,
        category: deviceFunctions.category,
        tech: user,
      })
      .from(workOrders)
      .innerJoin(devices, eq(devices.id, workOrders.deviceId))
      .innerJoin(deviceFunctions, eq(deviceFunctions.id, devices.functionId))
      .leftJoin(user, eq(user.id, workOrders.technicianId))
      .orderBy(asc(workOrders.number));
    const wos = rows.map((r) => r.wo);
    expect(wos.map((w) => w.number)).toEqual(
      Array.from({ length: 16 }, (_, i) => `WO-${String(i + 1).padStart(4, "0")}`),
    );
    // BR-15: nomor berurutan sama dengan urutan waktu dibuat.
    const byCreated = [...wos].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    expect(byCreated.map((w) => w.number)).toEqual(wos.map((w) => w.number));
    expect(await db.transaction((tx) => nextWoNumber(tx))).toBe("WO-0017");

    const count = (status: string) => wos.filter((w) => w.status === status).length;
    expect([count("scheduled"), count("in_progress"), count("done"), count("cancelled")]).toEqual([
      6, 1, 8, 1,
    ]);
    expect(wos.filter((w) => isOverdue(w, today)).map((w) => w.title)).toEqual([
      "Cek fisik server srv-db-01",
    ]);
    expect(wos.filter((w) => !w.technicianId).map((w) => [w.title, w.status])).toEqual([
      ["Bersihkan filter crac-01", "scheduled"],
    ]);
    expect(wos.filter((w) => w.type === "corrective")).toHaveLength(6);

    const andi = (await db.select().from(user).where(eq(user.email, "andi@kampus.ac.id")))[0];
    for (const { wo, category, tech } of rows) {
      // US-WO-06 AC2-AC3: preventif dibuat Sistem 7 hari sebelum tenggat pukul 07.00 WIB.
      if (wo.type === "preventive") {
        expect(wo.createdBy, wo.number).toBeNull();
        expect(wo.createdAt.toISOString(), wo.number).toBe(
          new Date(`${addDays(wo.due, -7)}T07:00:00+07:00`).toISOString(),
        );
      } else {
        expect(wo.createdBy, wo.number).toBe(andi.id);
        expect(wo.problem, wo.number).toBeTruthy();
      }
      if (tech) {
        expect(canAssignTechnician({ ...tech, active: !tech.banned }, category), wo.number).toBe(
          true,
        );
      }
    }

    // BR-11 dan Lampiran A: srv-db-01 satu-satunya device Maintenance.
    expect(rows.filter((r) => r.wo.status === "in_progress").map((r) => r.device)).toEqual([
      "srv-db-01",
    ]);

    // Checklist: WO Selesai semua tercentang oleh teknisinya, WO Dikerjakan 2 dari 4.
    const items = await db.select().from(workOrderItems).orderBy(asc(workOrderItems.position));
    for (const wo of wos) {
      const own = items.filter((i) => i.workOrderId === wo.id);
      if (wo.status === "done") {
        expect(
          own.every((i) => i.done && i.doneBy === wo.technicianId),
          wo.number,
        ).toBe(true);
        expect(wo.completedAt && wo.resultNote, wo.number).toBeTruthy();
      } else if (wo.status === "in_progress") {
        expect(own.map((i) => i.done)).toEqual([true, true, false, false]);
      } else {
        expect(
          own.some((i) => i.done),
          wo.number,
        ).toBe(false);
      }
    }
    expect(wos.find((w) => w.title === "Alarm kelembapan tinggi crac-02")).toBeDefined();
    expect(
      items.filter(
        (i) => i.workOrderId === wos.find((w) => w.title === "Alarm kelembapan tinggi crac-02")!.id,
      ),
    ).toEqual([]);
    const condensate = wos.find((w) => w.title === "Air kondensasi menetes dari crac-02")!;
    expect(wos.find((w) => w.status === "cancelled")?.cancelReason).toBe(
      `Filter sudah dibersihkan saat perbaikan ${condensate.number}.`,
    );

    expect(await db.select().from(auditLogs)).toEqual([]);
  });

  it("PR 10: riwayat setiap maintenance plan memenuhi BR-08, BR-09, dan BR-18", async () => {
    await resetDemoData(db, SEED_PASSWORD);
    const today = todayWIB();
    const plans = await db.select().from(maintenancePlans);
    const wos = await db.select().from(workOrders).orderBy(asc(workOrders.due));
    for (const plan of plans) {
      const own = wos.filter((w) => w.planId === plan.id);
      const open = own.filter((w) => w.status === "scheduled" || w.status === "in_progress");
      const closed = own.filter((w) => w.status === "done" || w.status === "cancelled");
      expect(open.length, plan.title).toBeLessThanOrEqual(1);
      // BR-09: setiap WO berikutnya = tenggat WO sebelumnya + interval.
      const step = (due: string) => addInterval(due, plan.intervalValue, plan.intervalUnit);
      for (let i = 1; i < own.length; i++) {
        expect(own[i].due, `${plan.title} ${own[i].number}`).toBe(step(own[i - 1].due));
      }
      if (closed.length > 0 && open.length === 0) {
        expect(plan.nextDue, plan.title).toBe(step(closed.at(-1)!.due));
      }
      if (open.length === 1) expect(open[0].due, plan.title).toBe(plan.nextDue);
      // BR-18: plan aktif yang tenggatnya 7 hari lagi atau kurang sudah punya WO terbuka.
      if (plan.active && plan.nextDue <= addDays(today, 7)) {
        expect(open.length, plan.title).toBe(1);
      }
    }
  });

  it("PR 11 (P5 = A): jadwal otomatis dijalankan sekali di akhir seed; 6 notifikasi belum dibaca, tanpa WO baru", async () => {
    const summary = await resetDemoData(db, SEED_PASSWORD);
    expect(summary.workOrders).toBe(16);
    expect(summary.notifications).toBe(6);
    const today = todayWIB();
    // WO-0010 bertenggat hari ini - 3, atau sedikit lebih awal di akhir bulan (`planHistoryDues`).
    const wo10Due = planHistoryDues(addDays(today, -3), 1, 3, "month", "early").next;
    const rows = await db
      .select({
        email: user.email,
        type: notifications.type,
        due: workOrders.due,
        readAt: notifications.readAt,
      })
      .from(notifications)
      .innerJoin(user, eq(user.id, notifications.userId))
      .innerJoin(workOrders, eq(workOrders.id, notifications.workOrderId))
      .orderBy(asc(user.email), asc(notifications.type), asc(workOrders.due));
    expect(rows.every((r) => r.readAt === null)).toBe(true);
    expect(rows.map((r) => [r.email, r.type, r.due])).toEqual([
      // Andi: WO-0012 crac-01 tanpa teknisi (+3) dan WO-0010 srv-db-01 terlambat (-3).
      ["andi@kampus.ac.id", "unassigned", addDays(today, 3)],
      ["andi@kampus.ac.id", "overdue", wo10Due],
      // Joko: pengingat WO-0016 (+1) dan WO-0011 (+2).
      ["joko@kampus.ac.id", "due_reminder", addDays(today, 1)],
      ["joko@kampus.ac.id", "due_reminder", addDays(today, 2)],
      // Rina: pengingat WO-0010 (sudah lewat, P4 = A) dan WO-0015 (hari ini).
      ["rina@kampus.ac.id", "due_reminder", wo10Due],
      ["rina@kampus.ac.id", "due_reminder", today],
    ]);
    const runs = await db.select().from(cronRuns);
    expect(runs).toHaveLength(1);
    expect(runs[0]).toMatchObject({ runDate: today, ok: true });
    expect(runs[0].summary).toMatchObject({ trigger: "seed", workOrdersCreated: [], errors: [] });
  });

  it("seed menolak password pendek", async () => {
    await expect(resetDemoData(db, "pendek")).rejects.toThrow(/minimal 8/);
  });
});
