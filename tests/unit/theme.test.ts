import { describe, expect, it } from "vitest";

import { DEFAULT_THEME, THEME_COOKIE, themeCookie, themeOf } from "@/domain/theme";

/** US-AUTH-05 (rencana PR 17): tema dari cookie per browser. */
describe("tema dari cookie", () => {
  it("AC3: belum pernah memilih atau isi tidak dikenal = Terang", () => {
    expect(DEFAULT_THEME).toBe("light");
    expect(themeOf(undefined)).toBe("light");
    expect(themeOf("")).toBe("light");
    expect(themeOf("DARK")).toBe("light");
    expect(themeOf("sepia")).toBe("light");
  });

  it("AC1, AC2: Terang, Gelap, dan Ikuti sistem dibaca apa adanya", () => {
    expect(themeOf("light")).toBe("light");
    expect(themeOf("dark")).toBe("dark");
    expect(themeOf("system")).toBe("system");
  });

  it("AC1: cookie berlaku di seluruh aplikasi selama setahun", () => {
    expect(themeCookie("dark")).toBe(
      `${THEME_COOKIE}=dark; path=/; max-age=31536000; samesite=lax`,
    );
  });
});
