import * as React from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * KOM-07 Pemilih tanggal (design.md §8.2): `<input type="date">` bawaan browser. Di HP
 * membuka pemilih tanggal bawaan sistem, tanpa paket kalender (keputusan PR 6). Nilai
 * `YYYY-MM-DD`; tampilan di halaman lain memakai format §6.5 (`formatDate`).
 */
function DateInput({ className, ...props }: Omit<React.ComponentProps<"input">, "type">) {
  return <Input type="date" className={cn("md:max-w-48", className)} {...props} />;
}

export { DateInput };
