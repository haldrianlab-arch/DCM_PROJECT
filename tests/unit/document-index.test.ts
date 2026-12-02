import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * DOKUMEN.md harus mencatat setiap dokumen markdown di repo, agar tidak ada dokumen yang
 * terlupa. Gagal bila ada berkas .md yang belum dicatat, atau bila indeks menyebut berkas
 * .md yang sudah tidak ada.
 */
const ROOT = process.cwd();
const SKIPPED_DIRS = new Set([
  "node_modules",
  ".next",
  ".git",
  ".vercel",
  ".claude",
  "playwright-report",
  "test-results",
  "coverage",
]);

function markdownFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return SKIPPED_DIRS.has(entry.name) ? [] : markdownFiles(path);
    return entry.name.endsWith(".md") ? [relative(ROOT, path).replaceAll("\\", "/")] : [];
  });
}

describe("indeks dokumen (DOKUMEN.md)", () => {
  const index = readFileSync(join(ROOT, "DOKUMEN.md"), "utf8");
  const listed = new Set(
    [...index.matchAll(/`([^`\s]+\.md)`/g)].map((m) => m[1]).filter((p) => !p.includes("*")),
  );

  it("setiap berkas .md di repo tercatat di DOKUMEN.md", () => {
    const missing = markdownFiles(ROOT).filter((file) => !listed.has(file));
    expect(missing, "tambahkan berkas ini ke DOKUMEN.md").toEqual([]);
  });

  it("setiap berkas .md yang disebut DOKUMEN.md benar-benar ada", () => {
    const gone = [...listed].filter((file) => !existsSync(join(ROOT, file)));
    expect(gone, "hapus atau perbaiki baris ini di DOKUMEN.md").toEqual([]);
  });
});
