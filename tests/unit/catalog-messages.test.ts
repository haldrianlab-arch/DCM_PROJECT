import { describe, expect, it } from "vitest";

import {
  catalogDeleteBlockedMessage,
  catalogDuplicateMessage,
  deleteModelDescription,
  duplicateModelNotice,
  portTemplateTotal,
  specLockedMessage,
  templateChangeNotice,
} from "@/domain/catalog-messages";

describe("US-CAT-01 penolakan hapus manufacturer dan device function (BR-14)", () => {
  it("AC2: manufacturer yang masih dipakai model menyebut jumlah model", () => {
    expect(catalogDeleteBlockedMessage("manufacturer", 2)).toBe(
      "Manufacturer ini masih dipakai 2 model. Hapus model-nya terlebih dahulu.",
    );
  });

  it("AC2: device function yang masih dipakai device menyebut jumlah device", () => {
    expect(catalogDeleteBlockedMessage("device_function", 1200)).toBe(
      "Device function ini masih dipakai 1.200 device. Ganti device function device tersebut terlebih dahulu.",
    );
  });

  it("AC2: tidak dipakai → boleh dihapus", () => {
    expect(catalogDeleteBlockedMessage("manufacturer", 0)).toBeNull();
    expect(catalogDeleteBlockedMessage("device_function", 0)).toBeNull();
  });

  it("nama ganda manufacturer dan device function", () => {
    expect(catalogDuplicateMessage("manufacturer")).toBe(
      "Nama manufacturer sudah dipakai. Pakai nama lain.",
    );
    expect(catalogDuplicateMessage("device_function")).toBe(
      "Nama device function sudah dipakai. Pakai nama lain.",
    );
  });
});

describe("US-CAT-02 kalimat model", () => {
  it("AC5: model yang masih dipakai device menyebut jumlah device", () => {
    expect(catalogDeleteBlockedMessage("model", 8)).toBe(
      "Model ini masih dipakai 8 device. Hapus device-nya terlebih dahulu.",
    );
    expect(catalogDeleteBlockedMessage("model", 0)).toBeNull();
  });

  it("AC5: dialog hapus menyebut port template yang ikut terhapus", () => {
    expect(deleteModelDescription(4)).toBe("Model dan 4 port template-nya dihapus permanen.");
    expect(deleteModelDescription(0)).toBe("Dihapus permanen.");
  });

  it("nama model ganda menyebut manufacturer-nya", () => {
    expect(catalogDuplicateMessage("model", "Dell")).toBe(
      "Nama model sudah dipakai untuk manufacturer Dell. Pakai nama lain.",
    );
    expect(catalogDuplicateMessage("model")).toBe(
      "Nama model sudah dipakai untuk manufacturer ini. Pakai nama lain.",
    );
  });

  it("AC4: pemberitahuan port template hanya untuk model yang dipakai device", () => {
    expect(templateChangeNotice(8)).toBe(
      "Perubahan port template hanya berlaku untuk device yang dibuat setelah ini. 8 device yang sudah ada tidak berubah.",
    );
    expect(templateChangeNotice(0)).toBeNull();
  });

  it("AC6: keterangan tinggi dan full-depth terkunci", () => {
    expect(specLockedMessage(8)).toBe(
      "Tinggi dan full-depth tidak dapat diubah karena model ini dipakai 8 device.",
    );
  });

  it("jumlah port template di bawah editor", () => {
    expect(portTemplateTotal(54)).toBe("Total: 54 port template.");
  });
});

describe("US-CAT-03 duplikat model", () => {
  it("AC2: pemberitahuan salinan menyebut model asal", () => {
    expect(duplicateModelNotice("Dell PowerEdge R650")).toBe(
      "Salinan dari Dell PowerEdge R650. Ganti nama sebelum menyimpan.",
    );
  });
});
