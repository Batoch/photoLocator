import { useState, type ReactNode } from "react";
import {
  AlertCircle,
  Calendar,
  Camera,
  Compass,
  Download,
  ExternalLink,
  ChevronDown,
  Loader2,
  MapPin,
  Mountain,
  Navigation,
  Share2,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/buttonVariants";
import { Card } from "@/components/ui/card";
import { CopyButton } from "@/components/CopyButton";
import { NoGpsHelp } from "@/components/NoGpsHelp";
import { useAddress } from "@/hooks/useAddress";
import type { PhotoEntry } from "@/hooks/usePhotos";
import { useI18n } from "@/i18n";
import type { PhotoLocation, PhotoMeta } from "@/lib/exif";
import { formatAperture, formatBytes, formatDimensions, formatExposure } from "@/lib/format";
import { buildShareUrl, compassIndex, formatDecimal, formatDMS, mapLinks } from "@/lib/geo";
import { formatCaptureTime } from "@/lib/captureTime";
import { cn } from "@/lib/utils";

interface Props {
  photo: PhotoEntry;
  addressesEnabled: boolean;
  onEnableAddresses: (enabled: boolean) => void;
}

/** Everything about the selected photo: preview, location, actions, technical details. */
export function PhotoPanel({ photo, addressesEnabled, onEnableAddresses }: Props) {
  const { t } = useI18n();
  return (
    <div className="space-y-4" data-testid="photo-panel">
      {photo.file && <PreviewCard photo={photo} />}

      {photo.status === "loading" && (
        <Card className="p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span>{t("analyzing")}</span>
          </div>
        </Card>
      )}

      {photo.status === "error" && (
        <Card className="border-destructive/50 bg-destructive/5 p-4">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
            <p className="text-sm text-destructive" data-testid="error-message">
              {t("errRead")}
            </p>
          </div>
        </Card>
      )}

      {photo.status === "noGps" && <NoGpsHelp meta={photo.meta} />}

      {photo.meta?.location && (
        <LocationCard
          photo={photo}
          location={photo.meta.location}
          addressesEnabled={addressesEnabled}
          onEnableAddresses={onEnableAddresses}
        />
      )}

      {photo.file && photo.meta?.hasExif && <TechDetails meta={photo.meta} file={photo.file} />}
    </div>
  );
}

function PreviewCard({ photo }: { photo: PhotoEntry }) {
  const { t } = useI18n();
  const name = photo.file!.name;
  if (photo.preview === undefined) {
    return (
      <Card className="flex h-48 items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        {t("previewLoading")}
      </Card>
    );
  }
  if (photo.preview === null) {
    return (
      <Card className="flex h-24 items-center justify-center text-sm text-muted-foreground" data-testid="no-preview">
        {t("previewUnavailable")}
      </Card>
    );
  }
  return (
    <Card className="relative overflow-hidden" data-testid="photo-preview">
      <img src={photo.preview.url} alt={name} className="h-48 w-full object-cover" />
      {photo.preview.source === "thumbnail" && (
        <span className="absolute right-2 bottom-2 rounded bg-black/60 px-1.5 py-0.5 text-[11px] text-white">
          {t("previewThumbnail")}
        </span>
      )}
    </Card>
  );
}

function Row({
  icon,
  label,
  children,
  testId,
}: {
  icon: ReactNode;
  label?: string;
  children: ReactNode;
  testId?: string;
}) {
  return (
    <div className="flex items-start gap-2">
      <span className="mt-0.5 shrink-0 text-muted-foreground [&_svg]:h-3.5 [&_svg]:w-3.5">{icon}</span>
      {label && <span className="shrink-0 text-muted-foreground">{label}</span>}
      <span className="min-w-0" data-testid={testId}>
        {children}
      </span>
    </div>
  );
}

function LocationCard({
  photo,
  location,
  addressesEnabled,
  onEnableAddresses,
}: {
  photo: PhotoEntry;
  location: PhotoLocation;
  addressesEnabled: boolean;
  onEnableAddresses: (enabled: boolean) => void;
}) {
  const { t, lang, locale, formatNumber } = useI18n();
  const meta = photo.meta!;
  const takenAt =
    typeof meta.takenAt === "string"
      ? { place: meta.takenAt }
      : meta.takenAt && formatCaptureTime(meta.takenAt, locale);
  const camera = [meta.make, meta.model].filter(Boolean).join(" ");
  const links = mapLinks(location);

  return (
    <Card className="space-y-3 p-4" data-testid="location-info">
      <div className="flex items-center gap-2">
        <MapPin className="h-4 w-4 text-primary" />
        <span className="text-sm font-medium">{t("location")}</span>
      </div>

      <AddressBlock location={location} enabled={addressesEnabled} lang={lang} onEnable={onEnableAddresses} />

      <div className="space-y-2 text-sm">
        <Row icon={<Navigation />} label={t("lat")}>
          <span className="font-mono text-xs" data-testid="text-latitude">
            {location.latitude.toFixed(6)}°
          </span>
        </Row>
        <Row icon={<Navigation className="rotate-90" />} label={t("lon")}>
          <span className="font-mono text-xs" data-testid="text-longitude">
            {location.longitude.toFixed(6)}°
          </span>
        </Row>
        {location.altitude !== undefined && (
          <Row icon={<Mountain />} label={t("alt")}>
            <span className="font-mono text-xs" data-testid="text-altitude">
              {Math.round(location.altitude)} m
            </span>
          </Row>
        )}
        {location.heading !== undefined && (
          <Row icon={<Compass />} label={t("heading")}>
            <span className="font-mono text-xs" data-testid="text-heading">
              {formatNumber(Math.round(location.heading))}° {t("cardinals").split(",")[compassIndex(location.heading)]}
              {location.headingRef === "magnetic" && ` (${t("headingMagnetic")})`}
            </span>
          </Row>
        )}
      </div>

      {(takenAt || camera) && (
        <div className="space-y-2 border-t border-border pt-3 text-sm text-muted-foreground">
          {takenAt && (
            <Row icon={<Calendar />} testId="text-datetime">
              {takenAt.place}
              {takenAt.yours && (
                <span className="text-xs" data-testid="text-datetime-yours">
                  {" "}
                  ({t("yourTime", { time: takenAt.yours })})
                </span>
              )}
            </Row>
          )}
          {camera && (
            <Row icon={<Camera />} testId="text-camera">
              {camera}
            </Row>
          )}
        </div>
      )}

      <div className="space-y-2 border-t border-border pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs text-muted-foreground">{t("copyCoords")}</span>
          <CopyButton value={formatDecimal(location)} testId="copy-decimal">
            {t("copyDecimal")}
          </CopyButton>
          <CopyButton value={formatDMS(location)} testId="copy-dms">
            {t("copyDMS")}
          </CopyButton>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs text-muted-foreground">{t("openIn")}</span>
          {(
            [
              ["google", t("googleMaps")],
              ["apple", t("appleMaps")],
              ["osm", t("osm")],
            ] as const
          ).map(([key, label]) => (
            <a
              key={key}
              href={links[key]}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "outline", size: "sm" })}
              data-testid={`link-${key}`}
            >
              <ExternalLink />
              {label}
            </a>
          ))}
        </div>
        <ShareButton location={location} />
        {photo.file && <StripGpsButton photo={photo} />}
      </div>
    </Card>
  );
}

function AddressBlock({
  location,
  enabled,
  lang,
  onEnable,
}: {
  location: PhotoLocation;
  enabled: boolean;
  lang: string;
  onEnable: (enabled: boolean) => void;
}) {
  const { t } = useI18n();
  // The selected photo's address goes before the list's (e.g. after a language change).
  const state = useAddress(location, enabled, lang, 1);

  if (state.status === "off") {
    return (
      <div className="rounded-lg bg-muted/40 p-2.5">
        <Button variant="outline" size="sm" onClick={() => onEnable(true)} data-testid="button-show-address">
          <MapPin />
          {t("showAddress")}
        </Button>
        <p className="mt-1.5 text-xs text-muted-foreground">{t("addressConsent")}</p>
      </div>
    );
  }
  return (
    <div className="space-y-1">
      <p className="text-sm" data-testid="text-address">
        {state.status === "loading" && (
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            {t("addressLoading")}
          </span>
        )}
        {state.status === "error" && <span className="text-muted-foreground">{t("addressError")}</span>}
        {state.status === "done" &&
          (state.address ? (
            <span title={state.address.full}>{state.address.full}</span>
          ) : (
            <span className="text-muted-foreground">{t("addressNone")}</span>
          ))}
      </p>
      <button
        type="button"
        className="text-xs text-muted-foreground underline-offset-2 hover:underline"
        onClick={() => onEnable(false)}
        data-testid="button-hide-addresses"
      >
        {t("hideAddresses")}
      </button>
    </div>
  );
}

function ShareButton({ location }: { location: PhotoLocation }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="outline"
      size="sm"
      className="w-full"
      data-testid="button-share"
      onClick={async () => {
        const url = buildShareUrl(location);
        // The native share sheet on phones; copy the link elsewhere.
        if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
          try {
            await navigator.share({ title: t("shareTitle"), url });
            return;
          } catch (e) {
            if ((e as Error).name === "AbortError") return;
          }
        }
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
    >
      <Share2 />
      <span aria-live="polite">{copied ? t("linkCopied") : t("share")}</span>
    </Button>
  );
}

const isJpegFile = (file: File) => file.type === "image/jpeg" || /\.jpe?g$/i.test(file.name);

function StripGpsButton({ photo }: { photo: PhotoEntry }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const file = photo.file!;
  const lossless = isJpegFile(file);
  // Other formats are re-encoded from the preview, so it must be the full image.
  const canReencode = photo.preview && photo.preview.source !== "thumbnail";
  if (!lossless && !canReencode) return null;

  const download = async () => {
    setBusy(true);
    try {
      const { stripGpsFromJpeg, reencodeAsJpeg, strippedName } = await import("@/lib/stripGps");
      let blob: Blob;
      let name: string;
      const stripped = lossless ? stripGpsFromJpeg(await file.arrayBuffer()) : null;
      if (stripped) {
        blob = new Blob([stripped], { type: "image/jpeg" });
        name = strippedName(file.name);
      } else {
        blob = await reencodeAsJpeg(photo.preview!.url);
        name = strippedName(file.name, ".jpg");
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <Button
        variant="outline"
        size="sm"
        className="w-full"
        disabled={busy}
        onClick={download}
        data-testid="button-strip-gps"
      >
        {busy ? <Loader2 className="animate-spin" /> : <Download />}
        {lossless ? t("stripGps") : t("stripGpsReencode")}
      </Button>
      <p className="mt-1 text-xs text-muted-foreground">{lossless ? t("stripGpsHint") : t("stripGpsReencodeHint")}</p>
    </div>
  );
}

function TechDetails({ meta, file }: { meta: PhotoMeta; file: File }) {
  const { t, locale, formatNumber } = useI18n();
  const n = (v: number) => formatNumber(v);
  const rows: Array<[string, string]> = [];
  const camera = [meta.make, meta.model].filter(Boolean).join(" ");
  if (camera) rows.push([t("camera"), camera]);
  if (meta.lens) rows.push([t("lens"), meta.lens]);
  if (meta.focalLength) {
    const real = `${formatNumber(Math.round(meta.focalLength * 10) / 10)} mm`;
    rows.push([
      t("focalLength"),
      meta.focalLength35 && Math.round(meta.focalLength35) !== Math.round(meta.focalLength)
        ? `${real} (${t("focalEquiv", { mm: n(meta.focalLength35) })})`
        : real,
    ]);
  }
  if (meta.fNumber) rows.push([t("aperture"), formatAperture(meta.fNumber)]);
  if (meta.exposureTime) rows.push([t("shutter"), formatExposure(meta.exposureTime, n)]);
  if (meta.iso) rows.push([t("iso"), `ISO ${n(meta.iso)}`]);
  if (meta.width && meta.height) rows.push([t("dimensions"), formatDimensions(meta.width, meta.height, n)]);
  rows.push([t("fileSize"), formatBytes(file.size, locale)]);
  if (meta.software) rows.push([t("software"), meta.software]);

  return (
    <Card className="p-0">
      <details className="group" data-testid="tech-details">
        <summary
          className={cn(
            "flex cursor-pointer list-none items-center gap-2 rounded-xl p-4 text-sm font-medium",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          )}
        >
          <SlidersHorizontal className="h-4 w-4 text-primary" />
          {t("details")}
          <ChevronDown className="ml-auto h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" />
        </summary>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 px-4 pb-4 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="min-w-0 break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </details>
    </Card>
  );
}
