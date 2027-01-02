"use client";

import { useRouter } from "next/navigation";
import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Baris tabel yang bisa diklik (design.md §6.1: klik baris membuka halaman detail). Tautan
 * di sel pertama tetap ada untuk keyboard dan pembaca layar; klik pada tombol, tautan, atau
 * menu baris tidak ikut membuka detail.
 */
export function ClickableRow({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <tr
      className={cn("cursor-pointer", className)}
      onClick={(event) => {
        const target = event.target as Element;
        // Event dari dialog menu baris (portal) ikut naik lewat pohon React walau elemennya
        // tidak berada di dalam baris; klik di sana tidak boleh membuka detail.
        if (!event.currentTarget.contains(target)) return;
        if (target.closest("a, button, input, label, [role='menu'], [role='menuitem']")) return;
        router.push(href);
      }}
    >
      {children}
    </tr>
  );
}
