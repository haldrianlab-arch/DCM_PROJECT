import { describe, expect, it } from "vitest";

import {
  contentsPhrase,
  deleteBlockedMessage,
  deleteBlockedTitle,
  duplicateNameMessage,
  moveNotice,
  rackTooShortMessage,
} from "@/domain/location-messages";

describe("kalimat isi lokasi", () => {
  it("menggabungkan bagian dengan 'dan' dan membuang bagian nol", () => {
    expect(contentsPhrase({ racks: 4, devices: 31 })).toBe("4 rack dan 31 device");
    expect(contentsPhrase({ racks: 4, devices: 0 })).toBe("4 rack");
    expect(contentsPhrase({ racks: 0, devices: 3 })).toBe("3 device");
    expect(contentsPhrase({})).toBeNull();
  });

  it("angka ribuan memakai format Indonesia", () => {
    expect(contentsPhrase({ devices: 1200 })).toBe("1.200 device");
  });
});

describe("US-LOC-01 penolakan hapus site dan room (BR-14)", () => {
  it("AC2: room berisi rack dan device → menyebut jumlah keduanya", () => {
    expect(deleteBlockedMessage("room", { racks: 4, devices: 31 })).toBe(
      "Room ini masih berisi 4 rack dan 31 device. Hapus atau pindahkan isinya terlebih dahulu.",
    );
  });

  it("AC2: room hanya berisi device tanpa rack → hanya jumlah device", () => {
    expect(deleteBlockedMessage("room", { racks: 0, devices: 3 })).toBe(
      "Room ini masih berisi 3 device. Hapus atau pindahkan isinya terlebih dahulu.",
    );
  });

  it("AC2: room kosong → boleh dihapus (null)", () => {
    expect(deleteBlockedMessage("room", { racks: 0, devices: 0 })).toBeNull();
  });

  it("AC3: site berisi room → menyebut jumlah room", () => {
    expect(deleteBlockedMessage("site", { rooms: 2 })).toBe(
      "Site ini masih berisi 2 room. Hapus atau pindahkan room-nya terlebih dahulu.",
    );
    expect(deleteBlockedMessage("site", { rooms: 0 })).toBeNull();
  });

  it("AC2: judul varian informasi menyebut nama objek", () => {
    expect(deleteBlockedTitle("Ruang Server Gedung A")).toBe(
      "Ruang Server Gedung A tidak dapat dihapus",
    );
  });

  it("AC6: keterangan isi yang ikut pindah", () => {
    expect(moveNotice({ racks: 4, devices: 31 })).toBe("4 rack dan 31 device ikut pindah.");
    expect(moveNotice({ racks: 0, devices: 0 })).toBeNull();
  });

  it("AC4: nama ganda", () => {
    expect(duplicateNameMessage("site")).toBe("Nama site sudah dipakai. Pakai nama lain.");
    expect(duplicateNameMessage("room", "Kampus Utama")).toBe(
      "Nama room sudah dipakai di site Kampus Utama. Pakai nama lain.",
    );
  });
});

describe("US-RAK-01 kalimat rack", () => {
  it("AC3: rack berisi device → menyebut jumlah device", () => {
    expect(deleteBlockedMessage("rack", { devices: 9 })).toBe(
      "Rack ini masih berisi 9 device. Pindahkan atau hapus device-nya terlebih dahulu.",
    );
    expect(deleteBlockedMessage("rack", { devices: 0 })).toBeNull();
  });

  it("AC2: nama rack ganda menyebut room-nya", () => {
    expect(duplicateNameMessage("rack", "Ruang Server Gedung A")).toBe(
      "Nama rack sudah dipakai di room Ruang Server Gedung A. Pakai nama lain.",
    );
  });

  it("AC4: tinggi di bawah U tertinggi terpakai (teks design.md MOD-03)", () => {
    expect(rackTooShortMessage(40)).toBe("Rack ini berisi device sampai U40. Tinggi minimal 40U.");
  });

  it("AC5: keterangan device yang ikut pindah", () => {
    expect(moveNotice({ devices: 9 })).toBe("9 device ikut pindah.");
  });
});
