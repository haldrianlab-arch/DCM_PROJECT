import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { emptySummary } from "@/domain/cron-rules";
import { todayWIB } from "@/domain/dates";
import { isAuthorizedCron } from "@/server/cron/auth";

/**
 * Route cron tanpa database: `runDailyCron` diganti tiruan agar tes unit memeriksa hak akses,
 * tanggal WIB, dan kode jawaban. Isi langkah cron diuji di tes integrasi `cron-daily.test.ts`.
 */
const runDailyCron = vi.fn();
vi.mock("@/server/cron/daily", () => ({ runDailyCron }));
vi.mock("@/server/db/client", () => ({ getDb: () => ({}) }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const { GET } = await import("@/app/api/cron/daily/route");

const request = (authorization?: string) =>
  new Request("http://localhost/api/cron/daily", {
    headers: authorization ? { authorization } : {},
  });

describe("isAuthorizedCron", () => {
  it("menolak bila CRON_SECRET belum diisi, walau header ada", () => {
    expect(isAuthorizedCron("Bearer ", undefined)).toBe(false);
    expect(isAuthorizedCron("Bearer ", "")).toBe(false);
  });

  it("menolak tanpa header", () => {
    expect(isAuthorizedCron(null, "rahasia")).toBe(false);
  });

  it("menolak secret salah atau tanpa awalan Bearer", () => {
    expect(isAuthorizedCron("Bearer salah", "rahasia")).toBe(false);
    expect(isAuthorizedCron("rahasia", "rahasia")).toBe(false);
  });

  it("menerima header yang benar", () => {
    expect(isAuthorizedCron("Bearer rahasia", "rahasia")).toBe(true);
  });
});

describe("GET /api/cron/daily", () => {
  beforeEach(() => {
    vi.stubEnv("CRON_SECRET", "rahasia-tes");
    runDailyCron.mockReset();
    runDailyCron.mockResolvedValue({ ok: true, runId: "run", summary: emptySummary("schedule") });
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it("401 tanpa header Authorization, tanpa menjalankan cron", async () => {
    const res = await GET(request());
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ ok: false });
    expect(runDailyCron).not.toHaveBeenCalled();
  });

  it("401 bila CRON_SECRET belum diisi di server", async () => {
    vi.stubEnv("CRON_SECRET", "");
    const res = await GET(request("Bearer "));
    expect(res.status).toBe(401);
    expect(runDailyCron).not.toHaveBeenCalled();
  });

  it("401 dengan secret salah", async () => {
    const res = await GET(request("Bearer salah"));
    expect(res.status).toBe(401);
  });

  it("200 dengan secret benar: cron dijalankan dengan hari ini WIB dan pemicu jadwal", async () => {
    // Vercel memicu 00.10 UTC = 07.10 WIB tanggal yang sama (BR-13).
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-09T00:10:00Z"));
    const res = await GET(request("Bearer rahasia-tes"));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, summary: { trigger: "schedule" } });
    expect(runDailyCron).toHaveBeenCalledWith(expect.anything(), {
      today: "2026-10-09",
      trigger: "schedule",
    });
    expect(todayWIB()).toBe("2026-10-09");
  });

  it("500 bila ada langkah yang gagal, agar tampil di log Vercel", async () => {
    runDailyCron.mockResolvedValue({
      ok: false,
      runId: "run",
      summary: { ...emptySummary("schedule"), errors: ["koneksi putus"] },
    });
    const res = await GET(request("Bearer rahasia-tes"));
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ ok: false, summary: { errors: ["koneksi putus"] } });
  });
});
