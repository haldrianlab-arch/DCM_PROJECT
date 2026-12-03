/**
 * Isi halaman peninjauan token dan komponen (PR 1, sementara).
 * `/` memakai TokenShowcase + ComponentShowcase; `/dev/components` hanya ComponentShowcase.
 * Folder berawalan `_` tidak menjadi route.
 */
import {
  Archive,
  CalendarClock,
  CircleCheck,
  CircleSlash,
  Clock,
  Package,
  Plus,
  TriangleAlert,
  Wrench,
} from "lucide-react";

import tokens from "../../../specs/design-system/tokens.json";
import { DeviceStatusBadge } from "@/components/sirama/device-status-badge";
import { RackElevation, type ElevationDeviceView } from "@/components/sirama/rack-elevation";
import { RackSummaryLine } from "@/components/sirama/rack-summary";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { DataTable, TablePagination } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterBar } from "@/components/ui/filter-bar";
import { Notice } from "@/components/ui/notice";
import { Progress } from "@/components/ui/progress";
import { CatalogShowcase } from "./catalog-showcase";
import { InteractiveShowcase } from "./interactive-showcase";

// Kelas ditulis lengkap (bukan dirangkai) agar terdeteksi Tailwind.
const TEXT_CLASS: Record<string, string> = {
  "page-title": "text-page-title",
  "section-title": "text-section-title",
  "card-title": "text-card-title",
  body: "text-body",
  "body-strong": "text-body-strong",
  small: "text-small",
  "location-lg": "text-location-lg",
  "label-xs": "text-label-xs",
  code: "text-code font-mono",
  "code-strong": "text-code-strong font-mono",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-card border border-line bg-surface p-4 md:p-6">
      <h2 className="mb-4 text-section-title">{title}</h2>
      {children}
    </section>
  );
}

export function TokenShowcase() {
  const colors = tokens.color.tokens;
  return (
    <>
      <Section title="Warna">
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {colors.map((c) => (
            <li key={c.name} className="flex items-start gap-3">
              <span
                className="size-10 shrink-0 rounded-control border border-line"
                style={{ background: `var(--color-${c.name})` }}
              />
              <span className="min-w-0">
                <span className="block text-body-strong">{c.name}</span>
                <span className="block font-mono text-code break-all text-ink-muted">
                  {c.value}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Tipografi">
        <ul className="flex flex-col gap-4">
          {tokens.type.groups.flatMap((g) =>
            g.styles.map((s) => (
              <li key={s.name} className="flex flex-col gap-1">
                <span className="text-label-xs text-ink-muted">
                  {s.name} · {s.fontSize}/{s.lineHeight}, {s.fontWeight}
                </span>
                <span className={TEXT_CLASS[s.name]}>{s.sample}</span>
              </li>
            )),
          )}
        </ul>
      </Section>

      <Section title="Pengenal dengan nol bergaris">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
          <dt className="text-small text-ink-muted">Dengan .sr-id</dt>
          <dd className="sr-id text-body-strong">srv-db-01 · RK-A01 · U10-U11</dd>
          <dt className="text-small text-ink-muted">Tanpa .sr-id</dt>
          <dd className="text-body-strong">srv-db-01 · RK-A01 · U10-U11</dd>
          <dt className="text-small text-ink-muted">Kode (Geist Mono)</dt>
          <dd className="font-mono text-code">DCM-0001 · WO-0012 · CN7016-9XK2</dd>
        </dl>
      </Section>
    </>
  );
}

export function ComponentShowcase() {
  return (
    <>
      <Section title="Tombol (KOM-01)">
        <div className="flex flex-wrap items-center gap-2">
          <Button>
            <Plus aria-hidden />
            Tambah device
          </Button>
          <Button variant="secondary">Batal</Button>
          <Button variant="danger">Pensiunkan</Button>
          <Button variant="ghost">Lihat semua</Button>
          <Button variant="text">Ubah</Button>
          <Button loading>Simpan device</Button>
          <Button disabled>Mulai kerjakan</Button>
          <Button size="lg">Selesaikan WO</Button>
        </div>
      </Section>

      <Section title="Lencana status (KOM-12)">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="green">
            <CircleCheck aria-hidden />
            Aktif
          </Badge>
          <Badge tone="amber">
            <Wrench aria-hidden />
            Maintenance
          </Badge>
          <Badge tone="gray">
            <Package aria-hidden />
            Stok
          </Badge>
          <Badge tone="gray-dark">
            <Archive aria-hidden />
            Pensiun
          </Badge>
          <Badge tone="indigo">
            <CalendarClock aria-hidden />
            Terjadwal
          </Badge>
          <Badge tone="amber">
            <Wrench aria-hidden />
            Dikerjakan
          </Badge>
          <Badge tone="green">
            <CircleCheck aria-hidden />
            Selesai
          </Badge>
          <Badge tone="gray">
            <CircleSlash aria-hidden />
            Dibatalkan
          </Badge>
          <Badge tone="red-solid">
            <TriangleAlert aria-hidden />
            Terlambat
          </Badge>
          <Badge tone="amber">
            <Clock aria-hidden />
            Garansi segera habis
          </Badge>
          <Badge tone="red">
            <TriangleAlert aria-hidden />
            Garansi habis
          </Badge>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <DeviceStatusBadge status="active" />
          <DeviceStatusBadge status="maintenance" />
          <DeviceStatusBadge status="stock" compact />
          <DeviceStatusBadge status="retired" compact />
        </div>
      </Section>

      <Section title="Breadcrumb (KOM-29), batang kemajuan (KOM-15), keadaan kosong (KOM-25)">
        <div className="flex flex-col gap-4">
          <Breadcrumb
            items={[
              { label: "Inventaris" },
              { label: "Lokasi", href: "/locations" },
              { label: "RK-A01" },
            ]}
          />
          <Progress value={21} label="Utilisasi" className="max-w-48" />
          <Progress value={105} warning label="Daya terhadap kapasitas" className="max-w-48" />
          <EmptyState message="Belum ada rack di room ini." action={<Button>Tambah rack</Button>} />
        </div>
      </Section>

      <Section title="Modal, konfirmasi, menu, combobox, input angka, toast">
        <InteractiveShowcase />
      </Section>

      <Section title="Bar cari dan filter (KOM-18), tabel data (KOM-19), pemberitahuan">
        <div className="flex flex-col gap-4">
          <FilterBar
            searchLabel="Cari model"
            filters={[
              {
                key: "manufacturer",
                label: "Manufacturer",
                options: [
                  { value: "dell", label: "Dell" },
                  { value: "cisco", label: "Cisco" },
                ],
              },
            ]}
          />
          <DataTable
            label="Contoh tabel model"
            columns={[
              { key: "maker", header: "Manufacturer" },
              { key: "name", header: "Nama" },
              { key: "ports", header: "Port", numeric: true },
            ]}
            rows={[
              { key: "1", cells: ["Dell", "PowerEdge R650", "4"] },
              { key: "2", cells: ["Cisco", "Catalyst C9300-48T", "54"] },
            ]}
          />
          <TablePagination summary="Menampilkan 1-2 dari 2 model" />
          <Notice>Salinan dari Dell PowerEdge R650. Ganti nama sebelum menyimpan.</Notice>
          <Notice variant="warning">
            Perubahan port template hanya berlaku untuk device yang dibuat setelah ini. 8 device
            yang sudah ada tidak berubah.
          </Notice>
        </div>
      </Section>

      <Section title="Kotak centang (KOM-08), pilihan tersegmen (KOM-09), port template (KOM-39)">
        <CatalogShowcase />
      </Section>

      <Section title="Elevation rack (KOM-32) dengan data contoh">
        <ElevationShowcase />
      </Section>
    </>
  );
}

/** Contoh 16U: full-depth (berarsir di sisi lain), half-depth tiap sisi, Maintenance, 0U. */
const SAMPLE_DEVICES: ElevationDeviceView[] = [
  {
    name: "sw-core-01",
    functionName: "Switch",
    positionU: 16,
    heightU: 1,
    fullDepth: false,
    face: "front",
    status: "active",
  },
  {
    name: "pp-01",
    functionName: "Patch panel",
    positionU: 16,
    heightU: 1,
    fullDepth: false,
    face: "rear",
    status: "active",
  },
  {
    name: "srv-web-01",
    functionName: "Server",
    positionU: 12,
    heightU: 2,
    fullDepth: true,
    face: "front",
    status: "maintenance",
  },
  {
    name: "nas-01",
    functionName: "Storage",
    positionU: 4,
    heightU: 4,
    fullDepth: true,
    face: "rear",
    status: "active",
  },
  {
    name: "ups-rack-01",
    functionName: "UPS",
    positionU: 1,
    heightU: 2,
    fullDepth: true,
    face: "front",
    status: "active",
  },
  {
    name: "pdu-a",
    functionName: "PDU",
    positionU: null,
    heightU: 0,
    fullDepth: false,
    face: null,
    status: "active",
  },
].map((device, index) => ({
  ...device,
  id: `contoh-${index}`,
  assetTag: `AST-${String(index + 1).padStart(5, "0")}`,
  modelName: "Model contoh",
})) as ElevationDeviceView[];

function ElevationShowcase() {
  return (
    <div className="flex flex-col gap-4">
      <RackSummaryLine
        heightU={16}
        usage={{ usedU: 9, freeU: 7, percent: 56 }}
        power={{ totalW: 3450, withoutPowerData: 2 }}
        powerCapacityW={5000}
        capacity={{ percent: 69, over: false }}
      />
      <RackElevation rackId="contoh" heightU={16} devices={SAMPLE_DEVICES} canPlace />
    </div>
  );
}
