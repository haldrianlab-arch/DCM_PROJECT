import { Progress } from "@/components/ui/progress";
import type { PowerAgainstCapacity, PowerEstimate } from "@/domain/power-estimate";
import type { RackUsage } from "@/domain/rack-placement";
import { formatNumber, formatPercent, formatU, formatWatt } from "@/lib/format";

/** "3.450 W", atau "3.450 / 5.000 W (69%)" bila rack punya kapasitas daya (US-RAK-03). */
export function powerText(
  power: PowerEstimate,
  capacityW: number | null,
  capacity: PowerAgainstCapacity | null,
) {
  if (capacity && capacityW !== null) {
    return `${formatNumber(power.totalW)} / ${formatWatt(capacityW)} (${formatPercent(capacity.percent)})`;
  }
  return formatWatt(power.totalW);
}

/** "(2 device tanpa data daya)", atau kosong. */
export function withoutPowerText(power: PowerEstimate) {
  return power.withoutPowerData > 0 ? `(${power.withoutPowerData} device tanpa data daya)` : null;
}

/**
 * Baris ringkasan rack di atas elevation (KOM-32, US-RAK-02 AC3 dan AC6, US-RAK-03 AC1/AC3):
 * tinggi, U terpakai (per sisi), U kosong, utilisasi, dan estimasi daya.
 */
export function RackSummaryLine({
  heightU,
  usage,
  power,
  powerCapacityW,
  capacity,
}: {
  heightU: number;
  usage: RackUsage;
  power: PowerEstimate;
  powerCapacityW: number | null;
  capacity: PowerAgainstCapacity | null;
}) {
  const missing = withoutPowerText(power);
  return (
    <div className="flex flex-col gap-2" data-testid="rack-summary">
      <p className="text-body text-ink">
        {formatU(heightU)} · {formatU(usage.usedU)} terpakai · {formatU(usage.freeU)} kosong ·{" "}
        {formatPercent(usage.percent)}
      </p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className="text-body text-ink">
          Estimasi daya {powerText(power, powerCapacityW, capacity)}
          {missing ? <span className="text-ink-muted"> {missing}</span> : null}
        </p>
        {capacity ? (
          <Progress
            value={capacity.percent}
            warning={capacity.over}
            label="Estimasi daya terhadap kapasitas"
            className="max-w-40"
          />
        ) : null}
      </div>
    </div>
  );
}
