import { Archive, CircleCheck, Package, Wrench, type LucideIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { EffectiveDeviceStatus } from "@/domain/enums";
import { DEVICE_STATUS_LABEL } from "@/lib/labels";

/**
 * KOM-12 Lencana status device (design.md §4.2, §4.5): selalu warna + ikon + teks. Versi
 * ringkas (ikon saja, untuk ruang sempit seperti elevation di HP) tetap punya nama untuk
 * pembaca layar dan keterangan saat disorot.
 */
const STYLE: Record<
  EffectiveDeviceStatus,
  { tone: "green" | "amber" | "gray" | "gray-dark"; icon: LucideIcon }
> = {
  active: { tone: "green", icon: CircleCheck },
  maintenance: { tone: "amber", icon: Wrench },
  stock: { tone: "gray", icon: Package },
  retired: { tone: "gray-dark", icon: Archive },
};

export function DeviceStatusBadge({
  status,
  compact = false,
  className,
}: {
  status: EffectiveDeviceStatus;
  compact?: boolean;
  className?: string;
}) {
  const { tone, icon: Icon } = STYLE[status];
  const label = DEVICE_STATUS_LABEL[status];
  if (compact) {
    return (
      <Badge tone={tone} className={className} title={label} role="img" aria-label={label}>
        <Icon aria-hidden />
      </Badge>
    );
  }
  return (
    <Badge tone={tone} className={className}>
      <Icon aria-hidden />
      {label}
    </Badge>
  );
}
