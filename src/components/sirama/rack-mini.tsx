import { FUNCTION_COLOR_CLASS } from "@/lib/function-colors";
import { cn } from "@/lib/utils";
import type { MapRack } from "@/server/queries/dashboard";

/** Tinggi satu U di elevation mini: 4 px, sehingga rack 42U setinggi 168 px. */
const UNIT = "var(--spacing)";

const units = (n: number) => `calc(${UNIT} * ${n})`;

/**
 * Elevation mini satu rack (KOM-34): kolom sempit, setiap U dibagi dua (kiri sisi depan, kanan
 * sisi belakang), blok berwarna device function; device full-depth mengisi kedua paruh. Nama
 * device tidak ditulis karena kolom terlalu sempit; nama muncul sebagai keterangan saat disorot.
 * Dekoratif untuk pembaca layar: tautan kolom sudah menyebut nama rack, utilisasi, dan daya.
 */
export function RackMini({ rack }: { rack: MapRack }) {
  return (
    <div
      aria-hidden
      data-testid="rack-mini"
      className="w-14 rounded-control border-x-4 border-y-2 border-line-strong bg-canvas"
    >
      <div className="relative" style={{ height: units(rack.heightU) }}>
        {rack.blocks.map((block) => (
          <div
            key={`${block.deviceId}-${block.side}`}
            title={block.deviceName}
            className={cn(
              "absolute rounded-rack border-l-(length:--spacing-function-edge)",
              FUNCTION_COLOR_CLASS[block.color],
              block.side === "front" && "left-0 w-1/2",
              block.side === "rear" && "right-0 w-1/2",
              block.side === "both" && "inset-x-0",
            )}
            style={{
              top: units(rack.heightU - block.top),
              height: `calc(${units(block.top - block.bottom + 1)} - 1px)`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
