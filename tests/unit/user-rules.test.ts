import { describe, expect, it } from "vitest";

import { SELF_ACTION_MESSAGE, selfActionProblem, updateUserProblem } from "@/domain/user-rules";

/** Akun sendiri (US-AUTH-02 AC6, keputusan PR 8 P2). */

const ADMIN = "admin-id";
const OTHER = "other-id";

describe("aksi terhadap akun sendiri (US-AUTH-02 AC6)", () => {
  it.each(["deactivate", "change_role", "reset_password"] as const)(
    "%s pada akun sendiri ditolak",
    (action) => {
      expect(selfActionProblem(ADMIN, ADMIN, action)).toBe(SELF_ACTION_MESSAGE[action]);
    },
  );

  it.each(["deactivate", "change_role", "reset_password"] as const)(
    "%s pada akun lain diizinkan",
    (action) => {
      expect(selfActionProblem(ADMIN, OTHER, action)).toBeNull();
    },
  );

  it("ubah akun sendiri tanpa mengganti peran diizinkan (nama, email)", () => {
    expect(updateUserProblem(ADMIN, { id: ADMIN, role: "admin" }, "admin")).toBeNull();
  });

  it("mengganti peran akun sendiri ditolak; akun lain boleh", () => {
    expect(updateUserProblem(ADMIN, { id: ADMIN, role: "admin" }, "viewer")).toBe(
      "Anda tidak dapat mengubah peran akun sendiri.",
    );
    expect(updateUserProblem(ADMIN, { id: OTHER, role: "technician" }, "admin")).toBeNull();
  });
});
