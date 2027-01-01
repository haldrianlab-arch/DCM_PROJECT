import { ArrowRight, CircleCheck, Circle } from "lucide-react";
import Link from "next/link";

import { DeviceStatusBadge } from "@/components/sirama/device-status-badge";
import { WoStatusWithOverdue } from "@/components/sirama/overdue-badge";
import { WarrantyBadge } from "@/components/sirama/warranty-badge";
import { Button } from "@/components/ui/button";
import { setupSteps, type SetupCounts, type SetupStep } from "@/domain/dashboard";
import { warrantyState } from "@/domain/dates";
import type { EffectiveDeviceStatus } from "@/domain/enums";
import { NO_TECHNICIAN_TEXT } from "@/domain/work-order-messages";
import { formatDate, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AttentionWo, Dashboard } from "@/server/queries/dashboard";

/** Urutan lencana ringkasan status (design.md HAL-02). */
const STATUS_ORDER: readonly EffectiveDeviceStatus[] = [
  "active",
  "maintenance",
  "stock",
  "retired",
];

const seeAllClass =
  "inline-flex min-h-touch-target items-center gap-1 self-end rounded-control text-body-strong text-air outline-none hover:underline focus-visible:shadow-ring-focus md:min-h-0";

const itemClass =
  "flex min-h-touch-target flex-col gap-1 rounded-control px-2 py-2 outline-none focus-visible:shadow-ring-focus md:hover:bg-canvas";

function Panel({
  id,
  title,
  className,
  children,
}: {
  id: string;
  title: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={cn("flex min-w-0 flex-col gap-3", className)}>
      <h2 id={id} className="text-section-title text-ink">
        {title}
      </h2>
      <div className="flex flex-1 flex-col gap-3 rounded-card border border-line bg-surface p-4">
        {children}
      </div>
    </section>
  );
}

/**
 * Ringkasan device per status (HAL-02, US-DASH-01 AC1-AC2): empat lencana dengan jumlahnya,
 * selalu tampil walau 0 agar posisinya tetap. Setiap lencana membuka HAL-08 terfilter.
 */
export function StatusSummary({
  counts,
  className,
}: {
  counts: Dashboard["statusCounts"];
  className?: string;
}) {
  return (
    <section aria-labelledby="status-summary" className={cn("flex flex-col gap-3", className)}>
      <h2 id="status-summary" className="text-section-title text-ink">
        Device per status
      </h2>
      <ul className="flex flex-wrap gap-2" data-testid="status-summary">
        {STATUS_ORDER.map((status) => (
          <li key={status}>
            <Link
              href={`/devices?status=${status}`}
              className="inline-flex min-h-touch-target items-center gap-2 rounded-control border border-line bg-surface py-1 pr-3 pl-1 outline-none hover:border-line-strong focus-visible:shadow-ring-focus md:min-h-control-height"
              data-status={status}
            >
              <DeviceStatusBadge status={status} />
              <span className="text-body-strong text-ink tabular-nums">
                {formatNumber(counts[status])}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function AttentionItem({ wo, today }: { wo: AttentionWo; today: string }) {
  return (
    <li>
      <Link href={`/work-orders/${wo.id}`} className={itemClass} data-testid="attention-item">
        <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span className="flex min-w-0 items-baseline gap-2">
            <span className="shrink-0 font-mono text-code text-ink">{wo.number}</span>
            <span className="text-body-strong text-ink">{wo.title}</span>
          </span>
          <WoStatusWithOverdue status={wo.status} due={wo.due} today={today} />
        </span>
        <span className="text-small text-ink-muted">
          Tenggat {formatDate(wo.due)} · {wo.technicianName ?? <em>{NO_TECHNICIAN_TEXT}</em>}
        </span>
      </Link>
    </li>
  );
}

function AttentionGroup({
  id,
  title,
  items,
  today,
}: {
  id: string;
  title: string;
  items: AttentionWo[];
  today: string;
}) {
  if (items.length === 0) return null;
  return (
    <div className="flex flex-col gap-1" data-testid={`attention-${id}`}>
      <h3 id={`attention-${id}-title`} className="px-2 text-small font-medium text-ink-muted">
        {title}
      </h3>
      <ul aria-labelledby={`attention-${id}-title`} className="flex flex-col">
        {items.map((wo) => (
          <AttentionItem key={wo.id} wo={wo} today={today} />
        ))}
      </ul>
    </div>
  );
}

/**
 * Perlu perhatian (HAL-02, US-DASH-01 AC1-AC2): WO terlambat, lalu WO bertenggat 7 hari ke
 * depan; paling banyak 8 item. "Lihat semua" membuka HAL-13 dengan filter Tenggat "7 hari ke
 * depan", yang isinya sama tanpa batas (keputusan PR 13 P1). Sama untuk semua peran (P2).
 */
export function AttentionPanel({
  attention,
  today,
  className,
}: {
  attention: Dashboard["attention"];
  today: string;
  className?: string;
}) {
  return (
    <Panel id="attention" title="Perlu perhatian" className={className}>
      {attention.total === 0 ? (
        <p className="text-body text-ink-muted">
          Tidak ada WO terlambat atau bertenggat 7 hari ke depan.
        </p>
      ) : (
        <>
          <AttentionGroup id="overdue" title="Terlambat" items={attention.overdue} today={today} />
          <AttentionGroup
            id="upcoming"
            title="Tenggat 7 hari ke depan"
            items={attention.upcoming}
            today={today}
          />
          <Link href="/work-orders?due=week" className={cn(seeAllClass, "mt-auto")}>
            Lihat semua
            <ArrowRight className="size-icon-inline" aria-hidden />
          </Link>
        </>
      )}
    </Panel>
  );
}

/**
 * Garansi (HAL-02, US-DASH-01 AC1-AC2): device dengan garansi habis atau habis dalam 30 hari,
 * paling banyak 8 item, yang paling lama habis di atas. "Lihat semua" membuka HAL-08 dengan
 * filter "Habis atau segera habis" (keputusan PR 13 P1).
 */
export function WarrantyPanel({
  warranty,
  today,
  className,
}: {
  warranty: Dashboard["warranty"];
  today: string;
  className?: string;
}) {
  return (
    <Panel id="warranty" title="Garansi" className={className}>
      {warranty.total === 0 ? (
        <p className="text-body text-ink-muted">
          Tidak ada garansi yang habis atau habis dalam 30 hari.
        </p>
      ) : (
        <>
          <ul className="flex flex-col">
            {warranty.items.map((device) => (
              <li key={device.id}>
                <Link
                  href={`/devices/${device.id}`}
                  className={itemClass}
                  data-testid="warranty-item"
                >
                  <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <span className="sr-id text-body-strong text-ink">{device.name}</span>
                    <WarrantyBadge state={warrantyState(device.warrantyEnd, today)} />
                  </span>
                  <span className="text-small text-ink-muted">
                    Berakhir {formatDate(device.warrantyEnd)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/devices?warranty=attention" className={cn(seeAllClass, "mt-auto")}>
            Lihat semua
            <ArrowRight className="size-icon-inline" aria-hidden />
          </Link>
        </>
      )}
    </Panel>
  );
}

const STEP_LABEL: Record<SetupStep, string> = {
  site: "Tambah site",
  room: "Tambah room",
  rack: "Tambah rack",
  catalog: "Isi katalog (manufacturer, device function, model)",
  device: "Tambah device",
};

/** Teks tombol langkah aktif (hanya Admin). */
const STEP_ACTION: Record<SetupStep, string> = {
  site: "Tambah site",
  room: "Tambah room",
  rack: "Tambah rack",
  catalog: "Isi katalog",
  device: "Tambah device",
};

/** Tujuan tombol langkah aktif: halaman yang sudah ada untuk mencatat data itu. */
function stepHref(step: SetupStep, counts: SetupCounts): string {
  if (step === "catalog") {
    if (counts.manufacturers === 0) return "/manufacturers";
    if (counts.deviceFunctions === 0) return "/device-functions";
    return "/models";
  }
  if (step === "device") return "/devices/new";
  return "/locations";
}

/**
 * Langkah awal saat database belum punya device (design.md §6.4): menggantikan seluruh isi
 * dashboard. Langkah yang datanya sudah ada dicentang; tombol hanya untuk Admin, peran lain
 * mendapat kalimat bahwa Admin yang mengisi data.
 */
export function SetupSteps({ counts, canManage }: { counts: SetupCounts; canManage: boolean }) {
  const steps = setupSteps(counts);
  return (
    <section
      aria-labelledby="setup"
      className="flex max-w-2xl flex-col gap-4 rounded-card border border-line bg-surface p-4 md:p-6"
      data-testid="setup-steps"
    >
      <h2 id="setup" className="text-section-title text-ink">
        Selamat datang di SIRAMA
      </h2>
      <p className="text-body text-ink-muted">
        {canManage
          ? "Mulai dengan mencatat lokasi dan katalog:"
          : "Data ruang server belum diisi. Admin mulai dari mencatat lokasi dan katalog."}
      </p>
      <ol className="flex flex-col gap-2">
        {steps.map(({ step, done, active }, index) => (
          <li
            key={step}
            className="flex min-h-touch-target flex-wrap items-center justify-between gap-2 md:min-h-control-height"
          >
            <span
              className={cn(
                "flex items-center gap-2 text-body",
                done ? "text-ink-muted" : "text-ink",
              )}
            >
              {done ? (
                <CircleCheck className="size-icon-inline text-status-green" aria-label="Selesai" />
              ) : (
                <Circle className="size-icon-inline text-ink-muted" aria-hidden />
              )}
              {index + 1}. {STEP_LABEL[step]}
            </span>
            {canManage && active ? (
              <Button asChild>
                <Link href={stepHref(step, counts)}>{STEP_ACTION[step]}</Link>
              </Button>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
