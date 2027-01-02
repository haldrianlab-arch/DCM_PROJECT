"use client";

import { ChevronDown, LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { DropdownMenu } from "radix-ui";

import { signOut } from "@/server/actions/auth";
import { ThemeMenuItems } from "./theme-switcher";

/**
 * Menu user di header desktop (design.md §5.3): nama dan peran, "Akun saya" (HAL-31, PR 16),
 * grup "Tema" (PR 17), lalu "Keluar".
 */
export function UserMenu({ name, roleLabel }: { name: string; roleLabel: string }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        className="flex h-control-height items-center gap-2 rounded-control px-2 text-left outline-none hover:bg-muted focus-visible:shadow-ring-focus data-[state=open]:bg-muted"
        aria-label={`Menu user: ${name}, ${roleLabel}`}
      >
        <span className="flex flex-col">
          <span className="text-body-strong text-ink">{name}</span>
          <span className="text-label-xs text-ink-muted">{roleLabel}</span>
        </span>
        <ChevronDown className="size-icon-inline text-ink-muted" aria-hidden />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          className="z-50 min-w-48 rounded-card border border-line bg-surface p-1 shadow-float"
        >
          <DropdownMenu.Item asChild>
            <Link
              href="/account"
              className="flex h-control-height w-full cursor-pointer items-center gap-2 rounded-control px-2 text-body text-ink outline-none data-[highlighted]:bg-muted"
            >
              <UserRound className="size-icon-inline" aria-hidden />
              Akun saya
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          <ThemeMenuItems />
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          {/* Server action dipanggil langsung saat item dipilih: menu tertutup (dan isinya
              dilepas dari halaman) begitu item dipilih, jadi form di dalamnya tidak sempat terkirim. */}
          <DropdownMenu.Item
            onSelect={() => {
              void signOut();
            }}
            className="flex h-control-height w-full cursor-pointer items-center gap-2 rounded-control px-2 text-body text-ink outline-none data-[highlighted]:bg-muted"
          >
            <LogOut className="size-icon-inline" aria-hidden />
            Keluar
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
