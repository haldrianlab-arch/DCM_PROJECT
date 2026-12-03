"use client";

import { Tabs as TabsPrimitive } from "radix-ui";
import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * KOM-20 Tab (design.md §8.3): berpindah antarbagian di satu halaman tanpa pindah URL; tab
 * aktif bergaris bawah `ink` 2 px, jumlah isi tampil sebagai angka kecil. Dipakai TPL-02 di
 * desktop; di HP isinya menjadi blok buka-tutup (KOM-21). Panah kiri/kanan berpindah tab.
 */
const Tabs = TabsPrimitive.Root;

function TabsList({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List className={cn("flex gap-6 border-b border-line", className)} {...props} />
  );
}

function TabsTrigger({
  className,
  count,
  children,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger> & { count?: number }) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        "-mb-px flex h-control-height items-center gap-1.5 border-b-2 border-transparent text-body-strong text-ink-muted outline-none",
        "transition-colors duration-(--duration-fast) hover:text-ink focus-visible:shadow-ring-focus",
        "data-[state=active]:border-ink data-[state=active]:text-ink",
        className,
      )}
      {...props}
    >
      {children}
      {count === undefined ? null : (
        <span className="text-label-xs text-ink-muted">{count.toLocaleString("id-ID")}</span>
      )}
    </TabsPrimitive.Trigger>
  );
}

function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content className={cn("pt-6 outline-none", className)} {...props} />;
}

export { Tabs, TabsContent, TabsList, TabsTrigger };
