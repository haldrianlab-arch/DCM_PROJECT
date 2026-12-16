import { describe, expect, it } from "vitest";

import {
  activateUserDescription,
  activateUserTitle,
  deactivateUserDescription,
  deactivateUserTitle,
  EMAIL_TAKEN_MESSAGE,
  resetPasswordDescription,
  resetPasswordTitle,
} from "@/domain/user-messages";

/** Kalimat MOD-06 dan MOD-12 untuk user (design.md §10; keputusan PR 8 P5). */
describe("pesan kelola user", () => {
  it("MOD-06 Nonaktifkan: tanpa WO terbuka, bagian WO tidak disebut", () => {
    expect(deactivateUserTitle("Rina")).toBe("Nonaktifkan Rina?");
    expect(deactivateUserDescription("Rina", 0)).toBe(
      "Rina tidak dapat login dan sesinya berakhir.",
    );
  });

  it("MOD-06 Nonaktifkan: WO terbuka disebut dengan jumlahnya", () => {
    expect(deactivateUserDescription("Rina", 3)).toBe(
      "Rina tidak dapat login dan sesinya berakhir. 3 WO terbuka miliknya perlu ditugaskan ulang.",
    );
  });

  it("MOD-06 Aktifkan", () => {
    expect(activateUserTitle("Budi")).toBe("Aktifkan Budi?");
    expect(activateUserDescription("Budi")).toBe(
      "Budi dapat login kembali dengan password yang sama.",
    );
  });

  it("MOD-12 Atur ulang password dan pesan email ganda (US-AUTH-02 AC2)", () => {
    expect(resetPasswordTitle("Rina")).toBe("Atur ulang password Rina?");
    expect(resetPasswordDescription("Rina")).toBe(
      "Password lama tidak berlaku dan Rina akan keluar dari semua perangkat.",
    );
    expect(EMAIL_TAKEN_MESSAGE).toBe("Email sudah dipakai. Pakai email lain.");
  });
});
