import { describe, expect, it } from "vitest";

import {
  cableEdge,
  cableGroup,
  chainImpact,
  impactEdges,
  impactPanel,
  type Edge,
  type ImpactCable,
  type ImpactPort,
} from "@/domain/chain-impact";
import type { PortKind } from "@/domain/enums";

/**
 * Impact analysis berantai (tech.md §5.2, PRD BR-21, BR-22, US-IMP-01 s.d. US-IMP-05). Area
 * rawan R4: arah cable dari ujung A maupun B, penelusuran berantai, dan jalur cadangan.
 */

const port = (deviceId: string, name: string, kind: PortKind, isUplink = false): ImpactPort => ({
  id: `${deviceId}:${name}`,
  deviceId,
  name,
  kind,
  isUplink,
});

let counter = 0;
const label = () => `C-${String(++counter).padStart(4, "0")}`;

/** Cable daya outlet → inlet; `swapped` = tersimpan terbalik (inlet di kolom A). */
function power(from: string, outlet: string, to: string, inlet: string, swapped = false) {
  const a = port(from, outlet, "power_outlet");
  const b = port(to, inlet, "power_inlet");
  return { id: label(), label: label(), a: swapped ? b : a, b: swapped ? a : b } as ImpactCable;
}

/** Cable data; `uplinkA`/`uplinkB` = port uplink di ujung itu. */
function data(
  devA: string,
  portA: string,
  uplinkA: boolean,
  devB: string,
  portB: string,
  uplinkB: boolean,
): ImpactCable {
  const id = label();
  return {
    id,
    label: id,
    a: port(devA, portA, "data", uplinkA),
    b: port(devB, portB, "data", uplinkB),
  };
}

/** Server ke switch: port eth server uplink, port switch bukan. */
const serverToSwitch = (
  server: string,
  eth: string,
  sw: string,
  swPort: string,
  swapped = false,
) =>
  swapped ? data(sw, swPort, false, server, eth, true) : data(server, eth, true, sw, swPort, false);

const byDevice = (impacts: ReturnType<typeof chainImpact>) =>
  Object.fromEntries(impacts.map((i) => [i.deviceId, i]));

describe("cableGroup dan cableEdge (BR-06, BR-22, T8)", () => {
  it("cable daya: sisi dari device outlet ke device inlet", () => {
    const cable = power("pdu-a", "outlet1", "srv", "PSU1");
    expect(cableGroup(cable)).toBe("power");
    expect(cableEdge(cable)).toEqual({ from: "pdu-a", to: "srv", inletPortId: "srv:PSU1" });
  });

  it("cable daya tersimpan terbalik (inlet di kolom A) menghasilkan arah yang sama (R4)", () => {
    const cable = power("pdu-a", "outlet1", "srv", "PSU1", true);
    expect(cableEdge(cable)).toEqual({ from: "pdu-a", to: "srv", inletPortId: "srv:PSU1" });
  });

  it("cable data dengan uplink di ujung A: hulu = device ujung B", () => {
    const cable = data("srv", "eth0", true, "tor", "port1", false);
    expect(cableEdge(cable)).toEqual({ from: "tor", to: "srv", inletPortId: "srv:eth0" });
  });

  it("cable data dengan uplink di ujung B: hulu = device ujung A", () => {
    const cable = data("tor", "port1", false, "srv", "eth0", true);
    expect(cableEdge(cable)).toEqual({ from: "tor", to: "srv", inletPortId: "srv:eth0" });
  });

  it("cable data dengan kedua ujung uplink tidak punya arah (BR-22)", () => {
    expect(cableEdge(data("a", "up1", true, "b", "up1", true))).toBeNull();
  });

  it("cable data tanpa uplink di kedua ujung tidak punya arah (BR-22)", () => {
    expect(cableEdge(data("a", "p1", false, "b", "p1", false))).toBeNull();
  });

  it("jenis port tidak cocok tidak masuk kelompok mana pun", () => {
    const mixed: ImpactCable = {
      id: "x",
      label: "x",
      a: port("a", "eth0", "data"),
      b: port("b", "PSU1", "power_inlet"),
    };
    const inletToInlet: ImpactCable = {
      id: "y",
      label: "y",
      a: port("a", "PSU1", "power_inlet"),
      b: port("b", "PSU1", "power_inlet"),
    };
    expect(cableGroup(mixed)).toBeNull();
    expect(cableGroup(inletToInlet)).toBeNull();
    expect(cableEdge(mixed)).toBeNull();
  });

  it("cable yang kedua ujungnya di device yang sama tidak menjadi sisi", () => {
    expect(cableEdge(power("pdu", "outlet1", "pdu", "inlet"))).toBeNull();
  });

  it("impactEdges memisahkan sisi daya dan data", () => {
    const cables = [
      power("pdu", "outlet1", "srv", "PSU1"),
      serverToSwitch("srv", "eth0", "tor", "port1"),
      data("x", "p1", false, "y", "p1", false),
    ];
    expect(impactEdges(cables, "power")).toEqual([
      { from: "pdu", to: "srv", inletPortId: "srv:PSU1" },
    ]);
    expect(impactEdges(cables, "data")).toEqual([
      { from: "tor", to: "srv", inletPortId: "srv:eth0" },
    ]);
  });
});

describe("chainImpact (BR-21)", () => {
  const edges = (cables: ImpactCable[], group: "power" | "data" = "power") =>
    impactEdges(cables, group);

  it("device tanpa cable: tidak ada dampak", () => {
    expect(chainImpact("srv", [])).toEqual([]);
  });

  it("PDU tunggal: server dengan satu PSU ikut mati", () => {
    const result = chainImpact("pdu-a", edges([power("pdu-a", "outlet1", "fw", "PSU1")]));
    expect(result).toEqual([{ deviceId: "fw", via: null, depth: 1, outcome: "down" }]);
  });

  it("server dua PSU ke PDU-A dan PDU-B: tetap menyala lewat jalur cadangan (US-IMP-03 AC1)", () => {
    const result = chainImpact(
      "pdu-a",
      edges([power("pdu-a", "outlet1", "srv", "PSU1"), power("pdu-b", "outlet1", "srv", "PSU2")]),
    );
    expect(result).toEqual([{ deviceId: "srv", via: null, depth: 1, outcome: "backup" }]);
  });

  it("server dua PSU ke PDU yang sama: ikut mati", () => {
    const result = chainImpact(
      "pdu-a",
      edges([power("pdu-a", "outlet1", "srv", "PSU1"), power("pdu-a", "outlet2", "srv", "PSU2")]),
    );
    expect(result).toEqual([{ deviceId: "srv", via: null, depth: 1, outcome: "down" }]);
  });

  it("inlet yang tidak tersambung diabaikan (BR-21)", () => {
    // Server punya PSU2, tetapi tidak ada cable ke sana: hanya PSU1 yang dihitung.
    const result = chainImpact("pdu-a", edges([power("pdu-a", "outlet1", "srv", "PSU1")]));
    expect(byDevice(result).srv.outcome).toBe("down");
  });

  it("UPS → dua PDU → server dua PSU: semuanya ikut mati (US-IMP-04 AC1)", () => {
    const result = byDevice(
      chainImpact(
        "ups",
        edges([
          power("ups", "outlet1", "pdu-a", "inlet"),
          power("ups", "outlet2", "pdu-b", "inlet"),
          power("pdu-a", "outlet1", "srv", "PSU1"),
          power("pdu-b", "outlet1", "srv", "PSU2"),
        ]),
      ),
    );
    expect(result["pdu-a"]).toEqual({ deviceId: "pdu-a", via: null, depth: 1, outcome: "down" });
    expect(result["pdu-b"]).toEqual({ deviceId: "pdu-b", via: null, depth: 1, outcome: "down" });
    expect(result.srv).toEqual({ deviceId: "srv", via: "pdu-a", depth: 2, outcome: "down" });
  });

  it("UPS → PDU-A saja: server dengan PSU2 di PDU-B tetap menyala, tidak diteruskan (AC2)", () => {
    const result = byDevice(
      chainImpact(
        "ups",
        edges([
          power("ups", "outlet1", "pdu-a", "inlet"),
          power("pdu-a", "outlet1", "srv", "PSU1"),
          power("pdu-b", "outlet1", "srv", "PSU2"),
          power("srv", "outlet1", "lamp", "inlet"),
        ]),
      ),
    );
    expect(result.srv).toEqual({ deviceId: "srv", via: "pdu-a", depth: 2, outcome: "backup" });
    // Penelusuran berhenti di device yang punya jalur cadangan.
    expect(result.lamp).toBeUndefined();
    expect(result["pdu-b"]).toBeUndefined();
  });

  it("rantai tiga tingkat: kedalaman dan via mengikuti device mati pertama", () => {
    const result = byDevice(
      chainImpact(
        "ups",
        edges([
          power("ups", "outlet1", "pdu", "inlet"),
          power("pdu", "outlet1", "ats", "inlet"),
          power("ats", "outlet1", "srv", "PSU1"),
        ]),
      ),
    );
    expect(result.pdu).toMatchObject({ depth: 1, via: null, outcome: "down" });
    expect(result.ats).toMatchObject({ depth: 2, via: "pdu", outcome: "down" });
    expect(result.srv).toMatchObject({ depth: 3, via: "ats", outcome: "down" });
  });

  it("backup berubah menjadi down saat sumber lain ikut mati belakangan, apa pun urutannya", () => {
    // srv dicek lebih dulu (sumber pdu-b belum mati), lalu pdu-b mati lewat rantai lebih panjang.
    const cables = [
      power("pdu-a", "outlet1", "srv", "PSU1"),
      power("pdu-b", "outlet1", "srv", "PSU2"),
      power("ups", "outlet1", "pdu-a", "inlet"),
      power("ups", "outlet2", "ats", "inlet"),
      power("ats", "outlet1", "pdu-b", "inlet"),
    ];
    const forward = byDevice(chainImpact("ups", edges(cables)));
    const reversed = byDevice(chainImpact("ups", edges([...cables].reverse())));
    for (const result of [forward, reversed]) {
      expect(result.srv.outcome).toBe("down");
      expect(result["pdu-b"]).toMatchObject({ outcome: "down", via: "ats", depth: 2 });
    }
  });

  it("device yang terdampak dari beberapa jalur hanya muncul sekali (US-IMP-04 AC3)", () => {
    const result = chainImpact(
      "ups",
      edges([
        power("ups", "outlet1", "pdu-a", "inlet"),
        power("ups", "outlet2", "pdu-b", "inlet"),
        power("pdu-a", "outlet1", "srv", "PSU1"),
        power("pdu-b", "outlet1", "srv", "PSU2"),
      ]),
    );
    expect(result.filter((impact) => impact.deviceId === "srv")).toHaveLength(1);
    expect(result).toHaveLength(3);
  });

  it("device yang menyuplai root (hulu) tidak termasuk dampak", () => {
    const result = chainImpact(
      "pdu-a",
      edges([power("ups", "outlet1", "pdu-a", "inlet"), power("pdu-a", "outlet1", "srv", "PSU1")]),
    );
    expect(result.map((impact) => impact.deviceId)).toEqual(["srv"]);
  });

  it("siklus cable salah catat tidak membuat loop dan root tidak muncul di hasil", () => {
    const cycle: Edge[] = [
      { from: "a", to: "b", inletPortId: "b:1" },
      { from: "b", to: "c", inletPortId: "c:1" },
      { from: "c", to: "a", inletPortId: "a:1" },
      { from: "c", to: "c", inletPortId: "c:2" },
    ];
    const result = byDevice(chainImpact("a", cycle));
    expect(Object.keys(result).sort()).toEqual(["b", "c"]);
    expect(result.c).toMatchObject({ outcome: "down", via: "b", depth: 2 });
  });

  it("siklus tanpa root: kedua device saling menjadi cadangan", () => {
    const result = byDevice(
      chainImpact("root", [
        { from: "root", to: "a", inletPortId: "a:1" },
        { from: "b", to: "a", inletPortId: "a:2" },
        { from: "a", to: "b", inletPortId: "b:1" },
      ]),
    );
    expect(result.a.outcome).toBe("backup");
    expect(result.b).toBeUndefined();
  });

  describe("data lewat port uplink (US-IMP-05)", () => {
    /** Data demo: core → 4 ToR (uplink1 ToR) → 3 server per ToR (eth0 server). */
    function demoNetwork() {
      const cables: ImpactCable[] = [];
      for (let rack = 1; rack <= 4; rack++) {
        const tor = `tor-${rack}`;
        cables.push(data(tor, "uplink1", true, "core", `eth${rack}`, false));
        for (let n = 1; n <= 3; n++) {
          cables.push(serverToSwitch(`srv-${rack}-${n}`, "eth0", tor, `port${n}`, n === 2));
        }
      }
      return cables;
    }

    it("core → 4 ToR → 12 server: semuanya ikut terputus (US-IMP-05 AC1)", () => {
      const result = chainImpact("core", impactEdges(demoNetwork(), "data"));
      expect(result).toHaveLength(16);
      const map = byDevice(result);
      expect(map["tor-2"]).toEqual({ deviceId: "tor-2", via: null, depth: 1, outcome: "down" });
      expect(map["srv-2-2"]).toEqual({
        deviceId: "srv-2-2",
        via: "tor-2",
        depth: 2,
        outcome: "down",
      });
    });

    it("ToR: hanya server di bawahnya; core (hulu) tidak termasuk", () => {
      const result = chainImpact("tor-3", impactEdges(demoNetwork(), "data"));
      expect(result.map((impact) => impact.deviceId).sort()).toEqual([
        "srv-3-1",
        "srv-3-2",
        "srv-3-3",
      ]);
    });

    it("server dengan dua uplink ke dua ToR berbeda: tetap terhubung lewat jalur cadangan", () => {
      const cables = [
        serverToSwitch("srv", "eth0", "tor-a", "port1"),
        serverToSwitch("srv", "eth1", "tor-b", "port1", true),
      ];
      expect(chainImpact("tor-a", impactEdges(cables, "data"))).toEqual([
        { deviceId: "srv", via: null, depth: 1, outcome: "backup" },
      ]);
    });

    it("cable tanpa arah tidak diteruskan (US-IMP-05 AC3)", () => {
      const cables = [
        data("core", "eth1", false, "tor", "port48", false),
        serverToSwitch("srv", "eth0", "tor", "port1"),
      ];
      expect(chainImpact("core", impactEdges(cables, "data"))).toEqual([]);
    });

    it("hasil sama dari ujung A atau B (US-IMP-01 AC3)", () => {
      const normal = [serverToSwitch("srv", "eth0", "tor", "port1")];
      const swapped = [serverToSwitch("srv", "eth0", "tor", "port1", true)];
      expect(chainImpact("tor", impactEdges(normal, "data"))).toEqual(
        chainImpact("tor", impactEdges(swapped, "data")),
      );
    });

    it("cable daya tidak dipakai untuk kelompok data, dan sebaliknya", () => {
      const cables = [
        power("tor", "outlet1", "srv", "PSU1"),
        serverToSwitch("srv", "eth0", "x", "p"),
      ];
      expect(chainImpact("tor", impactEdges(cables, "data"))).toEqual([]);
      expect(chainImpact("x", impactEdges(cables, "power"))).toEqual([]);
    });
  });
});

describe("impactPanel (KOM-36)", () => {
  const names = (ids: string[]) => new Map(ids.map((id) => [id, id]));

  it("device tanpa cable: total 0 dan tanpa kelompok (US-IMP-01 AC2)", () => {
    expect(impactPanel("srv", [power("pdu", "outlet1", "x", "PSU1")], names([]))).toEqual({
      total: 0,
      direct: 0,
      groups: [],
    });
  });

  it("server: kelompok Data lalu Daya, hulu tanpa label (wireframe srv-db-01)", () => {
    const cables = [
      power("pdu-a01-a", "outlet4", "srv-db-01", "PSU1"),
      power("pdu-a01-b", "outlet4", "srv-db-01", "PSU2", true),
      serverToSwitch("srv-db-01", "eth0", "sw-tor-01", "port3"),
    ];
    const panel = impactPanel("srv-db-01", cables, names([]));
    expect(panel.total).toBe(3);
    expect(panel.groups.map((g) => [g.group, g.deviceCount])).toEqual([
      ["data", 1],
      ["power", 2],
    ]);
    const [dataGroup, powerGroup] = panel.groups;
    expect(dataGroup.rows[0]).toMatchObject({
      deviceId: "sw-tor-01",
      direction: "upstream",
      outcome: null,
      links: [{ peerPort: "port3", rootPort: "eth0" }],
    });
    expect(powerGroup.rows.map((r) => [r.deviceId, r.links[0].peerPort, r.direction])).toEqual([
      ["pdu-a01-a", "outlet4", "upstream"],
      ["pdu-a01-b", "outlet4", "upstream"],
    ]);
  });

  it("PDU: setiap server hilir diberi label jalur cadangan atau ikut mati (US-IMP-03)", () => {
    const cables = [
      power("pdu-a", "outlet1", "srv-1", "PSU1"),
      power("pdu-b", "outlet1", "srv-1", "PSU2"),
      power("pdu-a", "outlet8", "fw", "PSU1"),
      power("ups", "outlet1", "pdu-a", "inlet"),
    ];
    const [group] = impactPanel("pdu-a", cables, names([])).groups;
    expect(group.rows.map((r) => [r.deviceId, r.direction, r.outcome])).toEqual([
      ["fw", "downstream", "down"],
      ["srv-1", "downstream", "backup"],
      ["ups", "upstream", null],
    ]);
  });

  it("UPS: device tidak langsung tampil di bawah penyuplainya dengan via (US-IMP-04 AC1)", () => {
    const cables = [
      power("ups", "outlet1", "pdu-a", "inlet"),
      power("ups", "outlet2", "pdu-b", "inlet"),
      power("pdu-a", "outlet1", "srv-2", "PSU1"),
      power("pdu-b", "outlet1", "srv-2", "PSU2"),
      power("pdu-a", "outlet2", "srv-1", "PSU1"),
      power("pdu-c", "outlet1", "srv-1", "PSU2"),
    ];
    const panel = impactPanel("ups", cables, new Map([["pdu-a", "pdu-a01-a"]]));
    expect(panel.total).toBe(4);
    const rows = panel.groups[0].rows;
    expect(rows.map((r) => [r.deviceId, r.depth, r.via?.name ?? null, r.outcome])).toEqual([
      ["pdu-a", 1, null, "down"],
      ["srv-1", 2, "pdu-a01-a", "backup"],
      ["srv-2", 2, "pdu-a01-a", "down"],
      ["pdu-b", 1, null, "down"],
    ]);
    expect(rows[0].deviceName).toBe("pdu-a01-a");
    expect(rows[1].links).toEqual([]);
  });

  it("ringkasan: jumlah device langsung dan jumlah per label (tinjauan preview PR 9)", () => {
    // Jalur A dan B terpisah: ups-a → pdu-a, ups-b → pdu-b; srv-1 dua PSU, srv-2 hanya PSU1.
    const cables = [
      power("ups-a", "outlet1", "pdu-a", "inlet"),
      power("ups-b", "outlet1", "pdu-b", "inlet"),
      power("pdu-a", "outlet1", "srv-1", "PSU1"),
      power("pdu-b", "outlet1", "srv-1", "PSU2"),
      power("pdu-a", "outlet2", "srv-2", "PSU1"),
    ];
    const panel = impactPanel("ups-a", cables, names([]));
    expect([panel.total, panel.direct]).toEqual([3, 1]);
    expect(panel.groups[0].outcomes).toEqual({ down: 2, backup: 1, backup_maintenance: 0 });
    // Server: semua tetangga di hulu, tanpa label hasil.
    const server = impactPanel("srv-1", cables, names([]));
    expect([server.total, server.direct]).toEqual([2, 2]);
    expect(server.groups[0].outcomes).toEqual({ down: 0, backup: 0, backup_maintenance: 0 });
  });

  it("satu device lewat dua cable tampil sekali dengan dua pasangan port", () => {
    const cables = [
      power("pdu", "outlet2", "srv", "PSU2"),
      power("pdu", "outlet1", "srv", "PSU1", true),
    ];
    const [group] = impactPanel("pdu", cables, names([])).groups;
    expect(group.rows).toHaveLength(1);
    expect(group.rows[0].links.map((l) => `${l.rootPort}-${l.peerPort}`)).toEqual([
      "outlet1-PSU1",
      "outlet2-PSU2",
    ]);
    expect(group.rows[0].outcome).toBe("down");
  });

  it("cable data tanpa arah tampil langsung tanpa label (US-IMP-05 AC3)", () => {
    const cables = [data("core", "eth1", false, "tor", "port48", false)];
    const [group] = impactPanel("core", cables, names([])).groups;
    expect(group.rows[0]).toMatchObject({
      deviceId: "tor",
      direction: "undirected",
      outcome: null,
    });
  });

  it("jumlah judul menghitung device unik di kedua kelompok", () => {
    const cables = [
      power("tor", "outlet1", "srv", "PSU1"),
      serverToSwitch("srv", "eth0", "tor", "port1"),
    ];
    const panel = impactPanel("tor", cables, names([]));
    expect(panel.groups.map((g) => g.deviceCount)).toEqual([1, 1]);
    expect(panel.total).toBe(1);
  });

  it("core: ToR langsung dan server di bawahnya lewat ToR (US-IMP-05 AC1)", () => {
    const cables = [
      data("tor-2", "uplink1", true, "core", "eth2", false),
      serverToSwitch("srv-b", "eth0", "tor-2", "port2"),
      serverToSwitch("srv-a", "eth0", "tor-2", "port1", true),
    ];
    const rows = impactPanel("core", cables, names([])).groups[0].rows;
    expect(rows.map((r) => [r.deviceId, r.via?.id ?? null, r.outcome])).toEqual([
      ["tor-2", null, "down"],
      ["srv-a", "tor-2", "down"],
      ["srv-b", "tor-2", "down"],
    ]);
  });
});

describe("jalur cadangan yang device-nya sedang Maintenance (keputusan PR 10, P1)", () => {
  const names = (ids: string[]) => new Map(ids.map((id) => [id, id]));
  // Data demo: ups-01 → PDU-A, ups-02 → PDU-B; srv-1 dua PSU, srv-2 hanya PSU1.
  const twoPaths = () => [
    power("ups-01", "outlet1", "pdu-a", "inlet"),
    power("ups-02", "outlet1", "pdu-b", "inlet"),
    power("pdu-a", "outlet1", "srv-1", "PSU1"),
    power("pdu-b", "outlet1", "srv-1", "PSU2"),
    power("pdu-a", "outlet2", "srv-2", "PSU1"),
  ];

  it("daya: ups-02 Maintenance → server di belakang PDU-A diberi label baru dengan penyebabnya", () => {
    const edges = impactEdges(twoPaths(), "power");
    const result = byDevice(chainImpact("ups-01", edges, new Set(["ups-02"])));
    expect(result["srv-1"]).toMatchObject({ outcome: "backup_maintenance", causes: ["ups-02"] });
    expect(result["srv-2"].outcome).toBe("down");
    expect(result["pdu-a"].outcome).toBe("down");
    // Tanpa device Maintenance hasilnya sama dengan PR 9.
    expect(byDevice(chainImpact("ups-01", edges))["srv-1"].outcome).toBe("backup");
  });

  it("device Maintenance di luar jalur cadangan tidak mengubah hasil", () => {
    const cables = [...twoPaths(), power("pdu-c", "outlet1", "srv-3", "PSU1")];
    const edges = impactEdges(cables, "power");
    const result = byDevice(chainImpact("ups-01", edges, new Set(["srv-3", "pdu-c"])));
    expect(result["srv-1"].outcome).toBe("backup");
    expect(result["srv-1"].causes).toBeUndefined();
  });

  it("root yang sedang Maintenance dan device yang dirinya sendiri Maintenance diabaikan", () => {
    const edges = impactEdges(twoPaths(), "power");
    const result = byDevice(chainImpact("ups-01", edges, new Set(["ups-01", "srv-1"])));
    expect(result["srv-1"].outcome).toBe("backup");
  });

  it("device dengan jalur lain yang tidak Maintenance tetap menyala", () => {
    // srv-1 punya PSU3 ke pdu-c yang disuplai ups-03 (tidak Maintenance).
    const cables = [
      ...twoPaths(),
      power("ups-03", "outlet1", "pdu-c", "inlet"),
      power("pdu-c", "outlet1", "srv-1", "PSU3"),
    ];
    const result = byDevice(
      chainImpact("ups-01", impactEdges(cables, "power"), new Set(["ups-02"])),
    );
    expect(result["srv-1"].outcome).toBe("backup");
  });

  it("dua device Maintenance yang hanya bersama-sama memutus jalur disebut keduanya", () => {
    // srv-1: PSU1 dari pdu-a (root), PSU2 dari pdu-b, PSU3 dari pdu-c.
    const cables = [
      power("pdu-a", "outlet1", "srv-1", "PSU1"),
      power("pdu-b", "outlet1", "srv-1", "PSU2"),
      power("pdu-c", "outlet1", "srv-1", "PSU3"),
    ];
    const edges = impactEdges(cables, "power");
    const result = byDevice(chainImpact("pdu-a", edges, new Set(["pdu-c", "pdu-b"])));
    expect(result["srv-1"]).toMatchObject({
      outcome: "backup_maintenance",
      causes: ["pdu-b", "pdu-c"],
    });
  });

  it("data: uplink cadangan ke ToR yang sedang Maintenance", () => {
    // srv punya dua uplink: eth0 ke tor-1 (root) dan eth1 ke tor-2.
    const cables = [
      serverToSwitch("srv", "eth0", "tor-1", "port1"),
      serverToSwitch("srv", "eth1", "tor-2", "port1"),
    ];
    const edges = impactEdges(cables, "data");
    expect(byDevice(chainImpact("tor-1", edges, new Set(["tor-2"])))["srv"].outcome).toBe(
      "backup_maintenance",
    );
  });

  it("panel: label, jumlah per label, dan penyebab beserta nomor WO", () => {
    const panel = impactPanel("ups-01", twoPaths(), names([]), new Map([["ups-02", ["WO-0017"]]]));
    const [group] = panel.groups;
    expect(group.outcomes).toEqual({ down: 2, backup: 0, backup_maintenance: 1 });
    expect(group.maintenanceCauses).toEqual([
      { id: "ups-02", name: "ups-02", woNumbers: ["WO-0017"] },
    ]);
    const srv = group.rows.find((row) => row.deviceId === "srv-1");
    expect(srv).toMatchObject({ outcome: "backup_maintenance", causes: ["ups-02"] });
    // Tanpa device Maintenance: tidak ada penyebab.
    expect(impactPanel("ups-01", twoPaths(), names([])).groups[0].maintenanceCauses).toEqual([]);
  });
});
