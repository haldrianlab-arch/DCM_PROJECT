import { ArrowLeft, Printer } from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PrintButton } from "@/components/sirama/label-print-controls";
import { PageHeader } from "@/components/sirama/page-header";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  LABEL_COLUMNS,
  LABEL_PRINT_EMPTY,
  LABEL_PRINT_TITLE,
  labelSelectionOf,
  labelSheets,
  labelSummary,
  RACK_NO_DEVICES,
  SHEET_MM,
} from "@/domain/label-sheet";
import { requireRole } from "@/server/authz";
import { resolveBaseUrl } from "@/server/base-url";
import { getDb } from "@/server/db/client";
import { renderDeviceLabel } from "@/server/qr";
import { getLabelDevicesByIds, getRackLabelDevices } from "@/server/queries/labels";

export const metadata: Metadata = { title: "Cetak label" };

const mm = (value: number) => `${value}mm`;

/** Asal URL untuk isi QR: sama dengan route gambar label (tech.md §9). */
async function baseUrl(): Promise<string> {
  const fromEnv = resolveBaseUrl();
  if (fromEnv) return fromEnv;
  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host") ?? "localhost:3000";
  const proto = list.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/**
 * HAL-28 Cetak label (design.md §9; US-QR-03 AC1, rencana PR 16). Admin saja. Device dari
 * HAL-08 (`?device=<id>` berulang) atau semua device di satu rack dari HAL-07 (`?rack=<id>`).
 * Pratinjau lembar A4 berisi label KOM-41 dalam grid 3 × 8 (24 per lembar), ukuran dan margin
 * kertas label A4 isi 24. Tampilan cetak hanya berisi lembar label: sidebar, header, bar bawah,
 * dan tombol disembunyikan (`print:hidden`), dan `@page label-sheet` tanpa margin (globals.css).
 * Lembar label selalu putih (token `paper`) walau tema gelap dipilih (PR 17).
 */
export default async function LabelPrintPage({ searchParams }: PageProps<"/labels/print">) {
  await requireRole("admin");
  const selection = labelSelectionOf(await searchParams);
  const db = getDb();

  let source: string | null = null;
  let devices: { assetTag: string; name: string }[] = [];
  if (selection && "rackId" in selection) {
    const rack = await getRackLabelDevices(db, selection.rackId);
    if (!rack) notFound();
    source = `Semua device di rack ${rack.rackName}`;
    devices = rack.devices;
  } else if (selection) {
    devices = await getLabelDevicesByIds(db, selection.deviceIds);
  }

  const backHref = selection && "rackId" in selection ? `/racks/${selection.rackId}` : "/devices";
  const origin = await baseUrl();
  const sheets = labelSheets(devices);

  return (
    <main className="flex flex-col gap-8 px-4 py-6 md:px-6 md:py-8 print:block print:p-0">
      <div className="flex flex-col gap-3 print:hidden">
        <Breadcrumb
          items={[
            { label: "Inventaris" },
            { label: "Device", href: "/devices" },
            { label: LABEL_PRINT_TITLE },
          ]}
        />
        <PageHeader
          title={LABEL_PRINT_TITLE}
          description={
            devices.length > 0
              ? [source, labelSummary(devices.length)].filter(Boolean).join(" · ")
              : undefined
          }
          actions={
            <>
              <Button variant="secondary" asChild>
                <Link href={backHref}>
                  <ArrowLeft aria-hidden />
                  Kembali
                </Link>
              </Button>
              {devices.length > 0 ? <PrintButton /> : null}
            </>
          }
        />
      </div>

      {devices.length === 0 ? (
        <div className="print:hidden">
          <EmptyState
            icon={Printer}
            message={selection && "rackId" in selection ? RACK_NO_DEVICES : LABEL_PRINT_EMPTY}
            action={
              <Button variant="secondary" asChild>
                <Link href="/devices">Buka daftar device</Link>
              </Button>
            }
          />
        </div>
      ) : (
        <div className="overflow-x-auto pb-2 print:overflow-visible print:pb-0">
          <div className="flex flex-col items-start gap-6 print:block">
            {sheets.map((sheet, index) => (
              <section
                key={index}
                aria-label={`Lembar ${index + 1} dari ${sheets.length}`}
                className="label-sheet shrink-0 border border-line bg-paper shadow-float print:border-0 print:shadow-none"
                style={{
                  width: mm(SHEET_MM.width),
                  height: mm(SHEET_MM.height),
                  paddingTop: mm(SHEET_MM.marginTop),
                  paddingLeft: mm(SHEET_MM.marginLeft),
                  display: "grid",
                  gridTemplateColumns: `repeat(${LABEL_COLUMNS}, ${mm(SHEET_MM.labelWidth)})`,
                  gridAutoRows: mm(SHEET_MM.labelHeight),
                  columnGap: mm(SHEET_MM.columnGap),
                  alignContent: "start",
                }}
              >
                {sheet.map((device) => (
                  <div
                    key={device.assetTag}
                    data-testid="label"
                    data-asset-tag={device.assetTag}
                    className="overflow-hidden"
                    // SVG buatan `domain/qr-label.ts`: nama device sudah di-escape (escapeXml).
                    dangerouslySetInnerHTML={{ __html: renderDeviceLabel(origin, device) }}
                  />
                ))}
              </section>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
