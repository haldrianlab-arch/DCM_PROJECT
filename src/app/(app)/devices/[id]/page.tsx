import { ClipboardPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AuditTable } from "@/components/sirama/audit-table";
import { DeviceActions } from "@/components/sirama/device-actions";
import { DeviceLabel } from "@/components/sirama/device-label";
import { DevicePlans } from "@/components/sirama/device-plans";
import { DevicePortTable } from "@/components/sirama/device-port-table";
import {
  DeviceOpenWorkOrders,
  DeviceWorkOrderHistory,
} from "@/components/sirama/device-work-orders";
import { ImpactPanel } from "@/components/sirama/impact-panel";
import { DeviceStatusBadge } from "@/components/sirama/device-status-badge";
import { LocationCard } from "@/components/sirama/location-card";
import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { RackElevation } from "@/components/sirama/rack-elevation";
import { WarrantyBadge } from "@/components/sirama/warranty-badge";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { todayWIB, warrantyState } from "@/domain/dates";
import { formatDate, formatUnitRange, formatU } from "@/lib/format";
import type { ImpactPanelData } from "@/domain/chain-impact";
import { canConnectDevice } from "@/domain/cable-rules";
import { canHavePlan } from "@/domain/plan-rules";
import { NO_ACTIVE_TASK } from "@/domain/work-order-messages";
import { canCreateWo } from "@/domain/work-order-rules";
import { DEVICE_STATUS_LABEL, RACK_FACE_LABEL } from "@/lib/labels";
import { paramOf } from "@/lib/list-params";
import { requireUser } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { getDeviceHistory, type AuditEntryView } from "@/server/queries/audit";
import { getImpactPanel } from "@/server/queries/cables";
import { deviceActionData, type DeviceDetail } from "@/server/queries/devices";
import { getDevicePlans, type DevicePlanRow } from "@/server/queries/plans";
import {
  getDeviceWorkOrders,
  type WoCardRow,
  type WoHistoryRow,
} from "@/server/queries/work-orders";
import { loadDevice } from "../load";

export async function generateMetadata({ params }: PageProps<"/devices/[id]">): Promise<Metadata> {
  const device = await loadDevice((await params).id);
  return { title: device?.name ?? "Halaman tidak ditemukan" };
}

const linkClass =
  "rounded-control text-air outline-none hover:underline focus-visible:shadow-ring-focus";

/** "U39-U40 · Depan", "0U", atau `null` bila tanpa rack. */
function positionText(device: DeviceDetail): string | null {
  if (!device.rack) return null;
  if (device.positionU === null || device.model.heightU <= 0) return "0U";
  const range = formatUnitRange(device.positionU, device.positionU + device.model.heightU - 1);
  return device.face ? `${range} · ${RACK_FACE_LABEL[device.face]}` : range;
}

/** Site dan room, atau keterangan device tanpa penempatan (BR-05). */
function placeText(device: DeviceDetail): string {
  if (!device.room) return `Tidak ditempatkan (status ${DEVICE_STATUS_LABEL[device.status]})`;
  return `${device.site?.name ?? ""} / ${device.room.name}`;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-ink-muted">{label}</dt>
      <dd className="min-w-0 text-ink">{children}</dd>
    </>
  );
}

/**
 * Tab Ringkasan (desktop) dan blok Detail (HP): lokasi, identitas, pembelian dan garansi, lalu
 * label QR (PR 12).
 */
function DeviceSummary({ device, today }: { device: DeviceDetail; today: string }) {
  const position = positionText(device);
  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="device-location" className="flex flex-col gap-3">
        <h2 id="device-location" className="text-section-title text-ink">
          Lokasi
        </h2>
        <div className="flex flex-col gap-6 md:flex-row md:items-start">
          <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2 text-body">
            {device.room ? (
              <>
                <Field label="Site">{device.site?.name}</Field>
                <Field label="Room">{device.room.name}</Field>
                <Field label="Rack">
                  {device.rack ? (
                    <Link href={`/racks/${device.rack.id}`} className={`sr-id ${linkClass}`}>
                      {device.rack.name}
                    </Link>
                  ) : (
                    "Tanpa rack (berdiri di lantai room)"
                  )}
                </Field>
                {position ? (
                  <Field label="Posisi">
                    <span className="sr-id">{position}</span>
                  </Field>
                ) : null}
              </>
            ) : (
              <Field label="Penempatan">{placeText(device)}</Field>
            )}
          </dl>
          {device.rack ? (
            // Keputusan PR 6, P7: kedua sisi dengan slot ringkas; device ini bergaris tepi
            // `air`, device lain menampilkan keterangan saat disorot.
            <div className="flex flex-col gap-2 md:w-80">
              <p className="text-label-xs text-ink-muted">
                <span className="sr-id">{device.rack.name}</span> · {device.rack.heightU}U
              </p>
              <RackElevation
                rackId={device.rack.id}
                heightU={device.rack.heightU}
                devices={device.rackResidents.map((r) => ({ ...r, id: r.deviceId }))}
                highlightId={device.id}
                size="compact"
              />
            </div>
          ) : null}
        </div>
      </section>

      <section aria-labelledby="device-identity" className="flex flex-col gap-3">
        <h2 id="device-identity" className="text-section-title text-ink">
          Identitas
        </h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2 text-body">
          <Field label="Model">
            <Link href={`/models/${device.model.id}`} className={linkClass}>
              {device.model.label}
            </Link>
            <span className="text-ink-muted"> · {formatU(device.model.heightU)}</span>
          </Field>
          <Field label="Device function">{device.function.name}</Field>
          <Field label="Serial number">
            <span className="sr-id">{device.serial ?? "—"}</span>
          </Field>
        </dl>
      </section>

      <section aria-labelledby="device-purchase" className="flex flex-col gap-3">
        <h2 id="device-purchase" className="text-section-title text-ink">
          Pembelian &amp; garansi
        </h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2 text-body">
          <Field label="Tanggal beli">{formatDate(device.purchaseDate)}</Field>
          <Field label="Vendor">{device.vendor ?? "—"}</Field>
          <Field label="Akhir garansi">
            <span className="flex flex-wrap items-center gap-2">
              {formatDate(device.warrantyEnd)}
              <WarrantyBadge state={warrantyState(device.warrantyEnd, today)} />
            </span>
          </Field>
        </dl>
      </section>

      <DeviceLabel assetTag={device.assetTag} />
    </div>
  );
}

/** Tab Port & cable (desktop) dan blok Port & cable (HP): tabel port lalu KOM-36. */
function DevicePorts({
  device,
  impact,
  canManage,
}: {
  device: DeviceDetail;
  impact: ImpactPanelData;
  canManage: boolean;
}) {
  return (
    <div className="flex flex-col gap-6">
      <DevicePortTable
        device={{
          id: device.id,
          name: device.name,
          canConnect: canConnectDevice(device.storedStatus),
        }}
        ports={device.ports}
        canManage={canManage}
      />
      <ImpactPanel deviceName={device.name} panel={impact} />
    </div>
  );
}

/**
 * Tab Maintenance (desktop) dan blok Maintenance (HP), design.md HAL-10: Admin "Buat WO
 * korektif" (HAL-14 dengan device terisi; hanya device Aktif/Maintenance, BR-16), WO terbuka
 * (KOM-42), maintenance plan aktif, lalu riwayat WO. Di HP WO terbuka sudah tampil di blok
 * tugas aktif, jadi tidak diulang di blok ini.
 */
function DeviceMaintenance({
  deviceId,
  open,
  history,
  plans,
  canAddPlan,
  canAddWo,
  showOpen,
  today,
}: {
  deviceId: string;
  open: WoCardRow[];
  history: WoHistoryRow[];
  plans: DevicePlanRow[];
  canAddPlan: boolean;
  canAddWo: boolean;
  showOpen: boolean;
  today: string;
}) {
  return (
    <div className="flex flex-col gap-6">
      {canAddWo ? (
        <div>
          <Button variant="secondary" asChild>
            <Link href={`/work-orders/new?device=${deviceId}`}>
              <ClipboardPlus aria-hidden />
              Buat WO korektif
            </Link>
          </Button>
        </div>
      ) : null}
      {showOpen ? (
        <section aria-labelledby="device-open-wo" className="flex flex-col gap-3">
          <h2 id="device-open-wo" className="text-body-strong text-ink">
            Work order terbuka
          </h2>
          <DeviceOpenWorkOrders workOrders={open} today={today} />
        </section>
      ) : null}
      <section
        aria-labelledby={`device-plans-${showOpen ? "tab" : "block"}`}
        className="flex flex-col gap-3"
      >
        <h2 id={`device-plans-${showOpen ? "tab" : "block"}`} className="text-body-strong text-ink">
          Maintenance plan aktif
        </h2>
        <DevicePlans deviceId={deviceId} plans={plans} canAdd={canAddPlan} />
      </section>
      <section
        aria-labelledby={`device-wo-history-${showOpen ? "tab" : "block"}`}
        className="flex flex-col gap-3"
      >
        <h2
          id={`device-wo-history-${showOpen ? "tab" : "block"}`}
          className="text-body-strong text-ink"
        >
          Riwayat work order
        </h2>
        <DeviceWorkOrderHistory history={history} today={today} />
      </section>
    </div>
  );
}

/** Tab Riwayat (desktop) dan blok Riwayat (HP): audit log device ini (US-AUD-01 AC4). */
function DeviceHistory({ entries }: { entries: AuditEntryView[] }) {
  if (entries.length === 0) {
    return (
      <p className="text-body text-ink-muted">Belum ada perubahan tercatat untuk device ini.</p>
    );
  }
  return <AuditTable label="Riwayat device" entries={entries} compact />;
}

/**
 * HAL-10 Detail device (design.md §9, TPL-02; US-DEV-04, US-DEV-05, US-RAK-02 AC5,
 * US-IMP-01). Desktop: tab Ringkasan dan Port & cable (sambungan setiap port, aksi cable
 * Admin, lalu panel dampak KOM-36), dan Maintenance (PR 9: maintenance plan aktif dan "Tambah
 * maintenance plan"). HP: kartu lokasi (KOM-43), lalu blok buka-tutup Detail, Port & cable,
 * dan Maintenance. `?tab=ports` dan `?tab=maintenance` membuka tab itu (kembali dari form
 * cable atau maintenance plan). Tab Riwayat (PR 8, US-AUD-01 AC4) berisi audit device ini;
 * hanya Admin yang boleh membuka audit log (PRD §5), jadi tab ini hanya tampil untuk Admin.
 * PR 10: tab Maintenance berisi WO terbuka, riwayat WO, dan "Buat WO korektif"; di HP blok
 * tugas aktif tampil di bawah kartu lokasi. PR 12: label QR di Ringkasan (semua peran) dan
 * "Unduh label" (Admin). Admin: Ubah, Unduh label, dan menu Pindah ke stok, Pensiunkan, Hapus.
 */
export default async function DeviceDetailPage({
  params,
  searchParams,
}: PageProps<"/devices/[id]">) {
  const user = await requireUser();
  const device = await loadDevice((await params).id);
  if (!device) notFound();
  const today = todayWIB();
  const canManage = user.role === "admin";
  const db = getDb();
  const [impact, plans, workOrders, history] = await Promise.all([
    getImpactPanel(db, device.id),
    getDevicePlans(db, device.id),
    getDeviceWorkOrders(db, device.id),
    canManage ? getDeviceHistory(db, device.id) : Promise.resolve(null),
  ]);
  const tabParam = paramOf(await searchParams, "tab");
  const tab = tabParam === "ports" || tabParam === "maintenance" ? tabParam : "summary";
  const canAddPlan = canManage && canHavePlan(device.storedStatus);
  const maintenance = {
    deviceId: device.id,
    open: workOrders.open,
    history: workOrders.history,
    plans,
    canAddPlan,
    canAddWo: canManage && canCreateWo(device.storedStatus),
    today,
  };
  const maintenanceCount = workOrders.open.length + plans.length;

  return (
    <PageBody>
      <div className="flex flex-col gap-3">
        <Breadcrumb
          items={[
            { label: "Inventaris" },
            { label: "Device", href: "/devices" },
            { label: device.name },
          ]}
        />
        <PageHeader
          title={device.name}
          actions={
            canManage ? (
              <DeviceActions device={deviceActionData(device)} assetTag={device.assetTag} />
            ) : null
          }
        >
          <div className="flex flex-wrap items-center gap-2" data-testid="device-identity">
            <span className="sr-id text-body text-ink-muted">{device.assetTag}</span>
            <DeviceStatusBadge status={device.status} />
            <WarrantyBadge state={warrantyState(device.warrantyEnd, today)} />
          </div>
        </PageHeader>
      </div>

      <div className="hidden md:block">
        <Tabs defaultValue={tab}>
          <TabsList aria-label="Bagian detail device">
            <TabsTrigger value="summary">Ringkasan</TabsTrigger>
            <TabsTrigger value="ports" count={device.ports.length}>
              Port &amp; cable
            </TabsTrigger>
            <TabsTrigger value="maintenance" count={maintenanceCount}>
              Maintenance
            </TabsTrigger>
            {history ? (
              <TabsTrigger value="history" count={history.length}>
                Riwayat
              </TabsTrigger>
            ) : null}
          </TabsList>
          <TabsContent value="summary">
            <DeviceSummary device={device} today={today} />
          </TabsContent>
          <TabsContent value="ports">
            <DevicePorts device={device} impact={impact} canManage={canManage} />
          </TabsContent>
          <TabsContent value="maintenance">
            <DeviceMaintenance {...maintenance} showOpen />
          </TabsContent>
          {history ? (
            <TabsContent value="history">
              <DeviceHistory entries={history} />
            </TabsContent>
          ) : null}
        </Tabs>
      </div>

      <div className="flex flex-col gap-4 md:hidden">
        <LocationCard location={device.location} place={placeText(device)} rack={device.rack} />
        <section aria-labelledby="device-active-tasks" className="flex flex-col gap-3">
          <h2 id="device-active-tasks" className="text-body-strong text-ink">
            Tugas aktif
          </h2>
          <DeviceOpenWorkOrders
            workOrders={workOrders.open}
            today={today}
            emptyText={NO_ACTIVE_TASK}
          />
        </section>
        <div className="flex flex-col divide-y divide-line border-y border-line">
          <Collapsible className="py-1">
            <CollapsibleTrigger className="w-full text-body-strong text-ink">
              Detail
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-2 pb-4">
              <DeviceSummary device={device} today={today} />
            </CollapsibleContent>
          </Collapsible>
          <Collapsible className="py-1" defaultOpen={tab === "ports"}>
            <CollapsibleTrigger className="w-full text-body-strong text-ink">
              Port &amp; cable ({device.ports.length})
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-2 pb-4">
              <DevicePorts device={device} impact={impact} canManage={canManage} />
            </CollapsibleContent>
          </Collapsible>
          <Collapsible className="py-1" defaultOpen={tab === "maintenance"}>
            <CollapsibleTrigger className="w-full text-body-strong text-ink">
              Maintenance ({maintenanceCount})
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-2 pb-4">
              <DeviceMaintenance {...maintenance} showOpen={false} />
            </CollapsibleContent>
          </Collapsible>
          {history ? (
            <Collapsible className="py-1">
              <CollapsibleTrigger className="w-full text-body-strong text-ink">
                Riwayat ({history.length})
              </CollapsibleTrigger>
              <CollapsibleContent className="pt-2 pb-4">
                <DeviceHistory entries={history} />
              </CollapsibleContent>
            </Collapsible>
          ) : null}
        </div>
      </div>
    </PageBody>
  );
}
