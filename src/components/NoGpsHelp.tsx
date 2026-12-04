import { MapPinOff } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useI18n } from "@/i18n";
import type { PhotoMeta } from "@/lib/exif";
import { IS_ANDROID } from "@/lib/files";

/** Explains why a photo has no location and how to get one that does. */
export function NoGpsHelp({ meta }: { meta?: PhotoMeta }) {
  const { t } = useI18n();
  const camera = [meta?.make, meta?.model].filter(Boolean).join(" ");
  const explanation = !meta?.hasExif
    ? t("noExifExplain")
    : meta.locationRemoved
      ? t("locationRemovedExplain")
      : camera
        ? t("noGpsExplainCamera", { camera })
        : t("noGpsExplain");
  return (
    <Card className="space-y-3 border-destructive/40 bg-destructive/5 p-4" data-testid="no-gps-help">
      <div className="flex items-start gap-2">
        <MapPinOff className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
        <div className="space-y-1">
          <p className="text-sm font-medium text-destructive">{t("noGpsTitle")}</p>
          <p className="text-sm text-muted-foreground" data-testid="error-message">
            {explanation}
          </p>
        </div>
      </div>
      <div className="space-y-1.5 border-t border-border pt-3 text-sm">
        <p className="font-medium">{t("tipsTitle")}</p>
        <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
          {IS_ANDROID && <li data-testid="tip-android">{t("tipAndroid")}</li>}
          <li>{t("tipOriginal")}</li>
          <li>{t("tipWhatsapp")}</li>
          <li>{t("tipIphone")}</li>
          <li>{t("tipCamera")}</li>
        </ul>
      </div>
    </Card>
  );
}
