"use client";

import { Check, Monitor, Moon, Sun } from "lucide-react";
import { DropdownMenu } from "radix-ui";

import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  THEME_GROUP_LABEL,
  THEME_LABEL,
  THEME_SHORT_LABEL,
  THEMES,
  type Theme,
} from "@/domain/theme";
import { useTheme } from "@/lib/use-theme";

const OPTIONS = THEMES.map((value) => ({ value, label: THEME_LABEL[value] }));
const SHORT_OPTIONS = THEMES.map((value) => ({ value, label: THEME_SHORT_LABEL[value] }));
const ICON: Record<Theme, typeof Sun> = { light: Sun, dark: Moon, system: Monitor };

/**
 * Pilihan tema sebagai KOM-09 pilihan tersegmen: HAL-31 Akun saya, dan menu HP (MOD-10) dengan
 * label pendek (`compact`: "Sistem") karena panel menu hanya 240 px.
 */
export function ThemeSwitcher({ compact = false }: { compact?: boolean }) {
  const [theme, setTheme] = useTheme();
  return (
    <SegmentedControl
      label={THEME_GROUP_LABEL}
      value={theme}
      onChange={setTheme}
      options={compact ? SHORT_OPTIONS : OPTIONS}
    />
  );
}

/** Grup "Tema" di menu user desktop: tiga pilihan radio, yang terpilih bertanda centang. */
export function ThemeMenuItems() {
  const [theme, setTheme] = useTheme();
  return (
    <DropdownMenu.Group>
      <DropdownMenu.Label className="px-2 pt-2 pb-1 text-label-xs text-ink-muted">
        {THEME_GROUP_LABEL}
      </DropdownMenu.Label>
      <DropdownMenu.RadioGroup value={theme ?? ""} onValueChange={(v) => setTheme(v as Theme)}>
        {THEMES.map((value) => {
          const Icon = ICON[value];
          return (
            <DropdownMenu.RadioItem
              key={value}
              value={value}
              className="flex h-control-height w-full cursor-pointer items-center gap-2 rounded-control px-2 text-body text-ink outline-none data-[highlighted]:bg-muted"
            >
              <Icon className="size-icon-inline" aria-hidden />
              <span className="flex-1">{THEME_LABEL[value]}</span>
              <DropdownMenu.ItemIndicator>
                <Check className="size-icon-inline text-air" aria-hidden />
              </DropdownMenu.ItemIndicator>
            </DropdownMenu.RadioItem>
          );
        })}
      </DropdownMenu.RadioGroup>
    </DropdownMenu.Group>
  );
}
