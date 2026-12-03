import { Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n";
import { useTheme, type ThemePreference } from "@/theme/context";

const NEXT: Record<ThemePreference, ThemePreference> = { system: "light", light: "dark", dark: "system" };
const ICONS = { system: Monitor, light: Sun, dark: Moon };
const LABELS = { system: "themeSystem", light: "themeLight", dark: "themeDark" } as const;

/** Cycles system → light → dark. */
export function ThemeToggle() {
  const { t } = useI18n();
  const { preference, setPreference } = useTheme();
  const Icon = ICONS[preference];
  const label = t("themeLabel", { mode: t(LABELS[preference]) });
  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-8 w-8"
      title={label}
      aria-label={label}
      data-testid="button-theme"
      onClick={() => setPreference(NEXT[preference])}
    >
      <Icon />
    </Button>
  );
}
