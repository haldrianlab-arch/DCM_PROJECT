import type { RackFace } from "@/domain/enums";
import { elevationLayout } from "@/domain/rack-elevation";
import { occupiedRange } from "@/domain/rack-placement";
import { FUNCTION_COLOR_CLASS, functionColorKey } from "@/lib/function-colors";
import { RACK_FACE_LABEL } from "@/lib/labels";
import { cn } from "@/lib/utils";

export type RackMiniDevice = {
  deviceId: string;
  name: string;
  functionName: string;
  positionU: number | null;
  face: RackFace | null;
  heightU: number;
  fullDepth: boolean;
};

/** Slot yang akan ditempati device di form (mode pratinjau). */
export type RackMiniPreview = { positionU: number; heightU: number; problem: boolean };

/**
 * KOM-33 Elevation mini (design.md §8.4): satu kolom rack (sisi yang relevan), slot 6 px per
 * U, blok berwarna device function tanpa teks.
 * - Mode tampil (HAL-10): device yang sedang dibahas (`highlightId`) bergaris tepi `air`.
 * - Mode pratinjau (HAL-09, `preview`): slot sasaran disorot `air` bila kosong, merah bila
 *   bertabrakan atau melebihi tinggi rack. Kalimat alasan dan estimasi daya ditulis
 *   pemanggil di bawahnya (`children`).
 */
export function RackMini({
  rackName,
  heightU,
  face,
  devices,
  highlightId,
  preview,
  children,
  className,
}: {
  rackName: string;
  heightU: number;
  face: RackFace;
  devices: readonly RackMiniDevice[];
  highlightId?: string;
  preview?: RackMiniPreview | null;
  children?: React.ReactNode;
  className?: string;
}) {
  const layout = elevationLayout(
    heightU,
    devices.map((device) => ({ ...device, id: device.deviceId })),
  );
  const column = face === "front" ? layout.front : layout.rear;
  const byId = new Map(devices.map((device) => [device.deviceId, device]));
  const row = (top: number, bottom: number) => ({
    gridRow: `${heightU - top + 1} / ${heightU - bottom + 2}`,
  });
  const target = preview ? occupiedRange(preview.positionU, Math.max(preview.heightU, 1)) : null;
  const sideLabel = RACK_FACE_LABEL[face].toLowerCase();

  return (
    <div className={cn("flex flex-col gap-2", className)} data-testid="rack-mini">
      <p className="text-label-xs text-ink-muted">
        <span className="sr-id">{rackName}</span> · sisi {sideLabel}
      </p>
      <div className="flex items-stretch gap-2">
        <div className="flex flex-col justify-between text-label-xs text-ink-muted" aria-hidden>
          <span>U{heightU}</span>
          <span>U1</span>
        </div>
        <div
          role="img"
          aria-label={`Elevation mini ${rackName} sisi ${sideLabel}`}
          className="grid w-24 rounded-rack border-x-4 border-y-2 border-line-strong bg-canvas"
          style={{ gridTemplateRows: `repeat(${heightU}, calc(var(--spacing) * 1.5))` }}
        >
          {column.blocks.map((block) => {
            const device = byId.get(block.deviceId);
            if (!device) return null;
            return (
              <div
                key={`${block.deviceId}-${face}`}
                title={device.name}
                data-testid={block.deviceId === highlightId ? "rack-mini-current" : undefined}
                className={cn(
                  "col-start-1 border-l-2",
                  FUNCTION_COLOR_CLASS[functionColorKey(device.functionName)],
                  block.ghost && "opacity-60",
                  block.deviceId === highlightId && "z-10 ring-2 ring-air",
                )}
                style={row(block.top, block.bottom)}
              />
            );
          })}
          {preview && target ? (
            <div
              data-testid="rack-mini-target"
              data-state={preview.problem ? "problem" : "free"}
              className={cn(
                "z-10 col-start-1 border-2",
                preview.problem ? "border-status-red bg-status-red-soft" : "border-air bg-air-soft",
              )}
              style={row(
                Math.min(target.top, heightU),
                Math.max(Math.min(target.bottom, heightU), 1),
              )}
            />
          ) : null}
        </div>
      </div>
      {children}
    </div>
  );
}
