"use client";

import { Combobox } from "@/components/ui/combobox";
import { FormField } from "@/components/ui/form-field";
import { Notice } from "@/components/ui/notice";
import { hiddenPortsText, type HiddenPortReason } from "@/domain/cable-messages";
import { portKindsMatch } from "@/domain/cable-rules";
import type { PortKind } from "@/domain/enums";
import { PORT_KIND_LABEL } from "@/lib/labels";
import type { CableDeviceOption, CablePortOption } from "@/server/queries/cables";

/**
 * Port yang ditampilkan dan yang disembunyikan beserta alasannya (KOM-40): port yang sudah
 * tersambung, dan untuk Ujung B port yang jenisnya tidak cocok dengan port Ujung A (BR-06).
 */
export function splitPorts(ports: readonly CablePortOption[], matchKind: PortKind | null) {
  const shown: CablePortOption[] = [];
  const hidden: { name: string; reason: HiddenPortReason }[] = [];
  for (const port of ports) {
    if (port.usedBy) hidden.push({ name: port.name, reason: "used" });
    else if (matchKind && !portKindsMatch(matchKind, port.kind)) {
      hidden.push({ name: port.name, reason: "kind" });
    } else shown.push(port);
  }
  return { shown, hidden };
}

/**
 * KOM-40 Pemilih port (design.md §8.4; US-CAB-01): judul "Ujung A" atau "Ujung B", lalu kolom
 * Device (dengan lokasi singkat) dan Port (aktif setelah device dipilih; nama, jenis, tipe
 * konektor). Hanya port yang belum tersambung yang ditampilkan; untuk Ujung B, device Ujung A
 * tidak dapat dipilih dan hanya port yang jenisnya cocok. Di bawah daftar tertulis port yang
 * disembunyikan dan alasannya.
 */
export function PortPicker({
  side,
  devices,
  deviceId,
  portId,
  onDeviceChange,
  onPortChange,
  onBlur,
  excludeDeviceId,
  matchKind,
  deviceError,
  portError,
  notice,
}: {
  side: "A" | "B";
  devices: readonly CableDeviceOption[];
  deviceId: string;
  portId: string;
  onDeviceChange: (deviceId: string) => void;
  onPortChange: (portId: string) => void;
  onBlur?: () => void;
  /** Device Ujung A (tidak dapat dipilih untuk Ujung B). */
  excludeDeviceId?: string;
  /** Jenis port Ujung A; port Ujung B yang tidak cocok disembunyikan. */
  matchKind?: PortKind | null;
  deviceError?: string;
  portError?: string;
  /** Keterangan bila Ujung B baru saja dikosongkan. */
  notice?: string | null;
}) {
  const prefix = `cable-end-${side.toLowerCase()}`;
  const device = devices.find((d) => d.id === deviceId);
  const { shown, hidden } = splitPorts(device?.ports ?? [], matchKind ?? null);
  const hiddenText = device ? hiddenPortsText(hidden) : null;

  return (
    <fieldset className="flex min-w-0 flex-col gap-4" data-testid={`port-picker-${side}`}>
      <legend className="mb-3 text-body-strong text-ink">Ujung {side}</legend>
      <FormField label="Device" htmlFor={`${prefix}-device`} error={deviceError}>
        <Combobox
          id={`${prefix}-device`}
          options={devices
            .filter((d) => d.id !== excludeDeviceId)
            .map((d) => ({ value: d.id, label: d.name, description: d.location }))}
          value={deviceId || null}
          onChange={onDeviceChange}
          onBlur={onBlur}
          placeholder="Pilih device"
          searchPlaceholder="Cari device"
          invalid={!!deviceError}
          aria-describedby={deviceError ? `${prefix}-device-error` : undefined}
        />
      </FormField>
      <FormField label="Port" htmlFor={`${prefix}-port`} error={device ? portError : undefined}>
        <Combobox
          id={`${prefix}-port`}
          options={shown.map((port) => ({
            value: port.id,
            label: port.name,
            description: [
              PORT_KIND_LABEL[port.kind],
              port.connector,
              port.isUplink ? "uplink" : null,
            ]
              .filter(Boolean)
              .join(" · "),
          }))}
          value={portId || null}
          onChange={onPortChange}
          onBlur={onBlur}
          placeholder="Pilih port"
          searchPlaceholder="Cari port"
          emptyText="Tidak ada port kosong yang cocok."
          disabled={!device}
          invalid={!!device && !!portError}
          aria-describedby={device && portError ? `${prefix}-port-error` : undefined}
        />
      </FormField>
      {hiddenText ? (
        <p className="text-small text-ink-muted" data-testid={`hidden-ports-${side}`}>
          {hiddenText}
        </p>
      ) : null}
      {notice ? <Notice variant="warning">{notice}</Notice> : null}
    </fieldset>
  );
}
