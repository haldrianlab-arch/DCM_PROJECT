import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { qrPath } from "@/domain/qr-label";
import { qrMatrix } from "@/server/qr";

/**
 * Route gambar label `/api/qr/[assetTag]` tanpa database (tech.md §9, keputusan PR 12): sesi
 * dan query device diganti tiruan agar tes memeriksa hak akses, kode jawaban, dan header.
 * Pencarian device sungguhan diuji di tes integrasi `device-queries.test.ts`.
 */
const userFromHeaders = vi.fn();
const findDeviceByAssetTag = vi.fn();
vi.mock("@/server/authz", () => ({ userFromHeaders }));
vi.mock("@/server/queries/devices", () => ({ findDeviceByAssetTag }));
vi.mock("@/server/db/client", () => ({ getDb: () => ({}) }));

const { GET } = await import("@/app/api/qr/[assetTag]/route");

const ADMIN = { id: "u1", name: "Andi", email: "andi@kampus.ac.id", role: "admin", skill: null };
const DEVICE = { id: "d1", assetTag: "DCM-0001", name: "srv-web-01" };

const call = (assetTag: string, query = "") =>
  GET(new NextRequest(`http://localhost:3000/api/qr/${assetTag}${query}`), {
    params: Promise.resolve({ assetTag }),
  });

describe("GET /api/qr/[assetTag]", () => {
  beforeEach(() => {
    userFromHeaders.mockReset().mockResolvedValue(ADMIN);
    findDeviceByAssetTag.mockReset().mockResolvedValue(DEVICE);
    vi.stubEnv("BETTER_AUTH_URL", "https://dcmproject.vercel.app");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("tanpa sesi (atau akun nonaktif) → 401 tanpa menyentuh database", async () => {
    userFromHeaders.mockResolvedValue(null);
    const response = await call("DCM-0001");
    expect(response.status).toBe(401);
    expect(findDeviceByAssetTag).not.toHaveBeenCalled();
  });

  it("semua peran yang login boleh melihat label (PRD §5 Lihat semua data)", async () => {
    for (const role of ["admin", "technician", "viewer"]) {
      userFromHeaders.mockResolvedValue({ ...ADMIN, role });
      expect((await call("DCM-0001")).status).toBe(200);
    }
  });

  it("format asset tag salah → 404 tanpa query", async () => {
    const response = await call("srv-web-01");
    expect(response.status).toBe(404);
    expect(findDeviceByAssetTag).not.toHaveBeenCalled();
  });

  it("asset tag tidak terdaftar → 404", async () => {
    findDeviceByAssetTag.mockResolvedValue(null);
    expect((await call("DCM-9999")).status).toBe(404);
    expect(findDeviceByAssetTag).toHaveBeenCalledWith({}, "DCM-9999");
  });

  it("huruf kecil dicari sebagai huruf besar", async () => {
    await call("dcm-0001");
    expect(findDeviceByAssetTag).toHaveBeenCalledWith({}, "DCM-0001");
  });

  it("label SVG dengan header keamanan dan tanpa cache bersama", async () => {
    const response = await call("DCM-0001");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/svg+xml; charset=utf-8");
    expect(response.headers.get("content-security-policy")).toBe(
      "default-src 'none'; style-src 'unsafe-inline'",
    );
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("cache-control")).toBe("private, no-cache");
    expect(response.headers.get("content-disposition")).toBeNull();
    const svg = await response.text();
    expect(svg).toContain(">DCM-0001</text>");
    expect(svg).toContain(">srv-web-01</text>");
  });

  it("domain di QR = alamat aplikasi, atau origin permintaan bila tidak diatur", async () => {
    const qrOf = (url: string) => qrPath(qrMatrix(url));
    expect(await (await call("DCM-0001")).text()).toContain(
      qrOf("https://dcmproject.vercel.app/a/DCM-0001"),
    );

    for (const name of [
      "BETTER_AUTH_URL",
      "VERCEL_ENV",
      "VERCEL_BRANCH_URL",
      "VERCEL_URL",
      "VERCEL_PROJECT_PRODUCTION_URL",
    ]) {
      vi.stubEnv(name, "");
    }
    expect(await (await call("DCM-0001")).text()).toContain(
      qrOf("http://localhost:3000/a/DCM-0001"),
    );
  });

  it("?unduh=1 menjadikannya berkas label-DCM-0001.svg (US-QR-01 AC2)", async () => {
    const response = await call("DCM-0001", "?unduh=1");
    expect(response.headers.get("content-disposition")).toBe(
      'attachment; filename="label-DCM-0001.svg"',
    );
  });
});
