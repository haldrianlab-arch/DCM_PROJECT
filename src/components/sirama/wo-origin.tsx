import Link from "next/link";

import { createdByText } from "@/domain/work-order-messages";
import { formatInterval } from "@/lib/format";
import type { WoDetail } from "@/server/queries/work-orders";

const linkClass =
  "rounded-control text-air outline-none hover:underline focus-visible:shadow-ring-focus";

/**
 * KOM-44 Info asal WO (design.md §8.4; US-WO-06 AC2, AC3). Preventif: plan asal (tautan ke
 * HAL-18) dan "Sistem (jadwal otomatis)"; korektif: nama Admin pembuat. Plan yang sudah dihapus
 * tidak mungkin, karena plan yang punya WO tidak dapat dihapus (US-MP-02 AC3).
 */
export function WoOrigin({ wo }: { wo: Pick<WoDetail, "plan" | "creatorName" | "createdAt"> }) {
  return (
    <section aria-labelledby="wo-origin" className="flex flex-col gap-1 text-small text-ink-muted">
      <h2 id="wo-origin" className="sr-only">
        Asal work order
      </h2>
      {wo.plan ? (
        <p>
          Dibuat dari maintenance plan:{" "}
          <Link href={`/maintenance-plans/${wo.plan.id}`} className={linkClass}>
            {wo.plan.title}
          </Link>{" "}
          ({formatInterval(wo.plan.intervalValue, wo.plan.intervalUnit)})
        </p>
      ) : null}
      <p data-testid="wo-created-by">{createdByText(wo.creatorName, wo.createdAt)}</p>
    </section>
  );
}
