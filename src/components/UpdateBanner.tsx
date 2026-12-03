import { useSyncExternalStore } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n";
import { updateStore } from "@/pwa";

export function UpdateBanner() {
  const { t } = useI18n();
  const available = useSyncExternalStore(updateStore.subscribe, updateStore.getSnapshot);
  if (!available) return null;
  return (
    <div className="border-b border-border bg-primary/10 px-4 py-2" aria-live="polite">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 text-sm">
        <span>{t("updateAvailable")}</span>
        <Button size="sm" onClick={updateStore.apply}>
          <RefreshCw />
          {t("reload")}
        </Button>
      </div>
    </div>
  );
}
