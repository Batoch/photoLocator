import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type ReactNode,
} from "react";
import { Camera, Image as ImageIcon, Info, MapPin, Navigation, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LanguageSelect } from "@/components/LanguageSelect";
import { useI18n, type MessageKey } from "@/i18n";
import type { PhotoLocation } from "@/lib/exif";
import { ACCEPT, isSupportedImage } from "@/lib/files";
import { cn } from "@/lib/utils";

// MapLibre is large (~1 MB): only download it once a photo with GPS data is loaded.
const LocationMap = lazy(() => import("@/components/LocationMap"));

export default function App() {
  const { t, lang, formatDate } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [location, setLocation] = useState<PhotoLocation | null>(null);
  const [error, setError] = useState<MessageKey | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Free the preview's object URL when it is replaced or on unmount.
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFile = useCallback(async (f: File) => {
    setFile(f);
    setError(null);
    setLocation(null);
    setPreviewFailed(false);
    setPreviewUrl(URL.createObjectURL(f));
    setIsLoading(true);
    // The EXIF parser is loaded on first use to keep the initial page light.
    const { readPhotoLocation } = await import("@/lib/exif");
    const result = await readPhotoLocation(f);
    if (result.ok) setLocation(result.location);
    else setError(result.error);
    setIsLoading(false);
  }, []);

  const handleDrop = useCallback(
    (e: DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const f = e.dataTransfer.files[0];
      if (f && isSupportedImage(f)) handleFile(f);
    },
    [handleFile],
  );

  const handleInput = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (f) handleFile(f);
    },
    [handleFile],
  );

  const reset = useCallback(() => {
    setFile(null);
    setPreviewUrl(null);
    setLocation(null);
    setError(null);
    setIsLoading(false);
    if (inputRef.current) inputRef.current.value = "";
  }, []);

  const takenAt = location?.takenAt instanceof Date ? formatDate(location.takenAt) : location?.takenAt;
  const camera = [location?.make, location?.model].filter(Boolean).join(" ");

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border px-4 py-3">
        <div className="mx-auto flex max-w-6xl items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
            <MapPin className="h-4 w-4 text-primary-foreground" />
          </div>
          <h1 className="text-base font-semibold tracking-tight" data-testid="app-title">
            Photo Locator
          </h1>
          <LanguageSelect />
        </div>
      </header>

      <main className="flex-1 px-4 py-6">
        <div className="mx-auto max-w-6xl">
          {file ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <ImageIcon className="h-4 w-4" />
                  <span className="max-w-[250px] truncate" data-testid="filename">
                    {file.name}
                  </span>
                </div>
                <Button variant="outline" size="sm" onClick={reset} data-testid="button-reset">
                  <X className="mr-1.5 h-3.5 w-3.5" />
                  {t("newPhoto")}
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <div className="space-y-4">
                  {/* Browsers can't display HEIC/TIFF: hide the preview rather than show a broken image. */}
                  {previewUrl && !previewFailed && (
                    <Card className="overflow-hidden" data-testid="photo-preview">
                      <img
                        src={previewUrl}
                        alt={file.name}
                        className="h-48 w-full object-cover"
                        onError={() => setPreviewFailed(true)}
                      />
                    </Card>
                  )}

                  {location && (
                    <Card className="space-y-3 p-4" data-testid="location-info">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-primary" />
                        <span className="text-sm font-medium">{t("location")}</span>
                      </div>
                      <div className="space-y-2 text-sm">
                        <InfoRow icon={<Navigation className="h-3.5 w-3.5 text-muted-foreground" />} label={t("lat")}>
                          <span className="font-mono text-xs" data-testid="text-latitude">
                            {location.latitude.toFixed(6)}°
                          </span>
                        </InfoRow>
                        <InfoRow
                          icon={<Navigation className="h-3.5 w-3.5 rotate-90 text-muted-foreground" />}
                          label={t("lon")}
                        >
                          <span className="font-mono text-xs" data-testid="text-longitude">
                            {location.longitude.toFixed(6)}°
                          </span>
                        </InfoRow>
                        {location.altitude !== undefined && (
                          <InfoRow icon={<MapPin className="h-3.5 w-3.5 text-muted-foreground" />} label={t("alt")}>
                            <span className="font-mono text-xs" data-testid="text-altitude">
                              {Math.round(location.altitude)} m
                            </span>
                          </InfoRow>
                        )}
                      </div>

                      {(takenAt || camera) && (
                        <div className="space-y-2 border-t border-border pt-3">
                          {takenAt && (
                            <div className="flex items-center gap-2 text-sm">
                              <Camera className="h-3.5 w-3.5 text-muted-foreground" />
                              <span className="text-muted-foreground" data-testid="text-datetime">
                                {takenAt}
                              </span>
                            </div>
                          )}
                          {camera && (
                            <div className="flex items-center gap-2 text-sm">
                              <Camera className="h-3.5 w-3.5 text-muted-foreground" />
                              <span className="text-muted-foreground" data-testid="text-camera">
                                {camera}
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={() =>
                          window.open(
                            `https://www.google.com/maps?q=${location.latitude},${location.longitude}`,
                            "_blank",
                            "noopener,noreferrer",
                          )
                        }
                        data-testid="button-google-maps"
                      >
                        <MapPin className="mr-1.5 h-3.5 w-3.5" />
                        {t("openMaps")}
                      </Button>
                    </Card>
                  )}

                  {error && (
                    <Card className="border-destructive/50 bg-destructive/5 p-4" data-testid="error-message">
                      <div className="flex items-start gap-2">
                        <Info className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                        <p className="text-sm text-destructive">{t(error)}</p>
                      </div>
                    </Card>
                  )}

                  {isLoading && (
                    <Card className="p-4">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                        <span>{t("analyzing")}</span>
                      </div>
                    </Card>
                  )}
                </div>

                <div className="lg:col-span-2">
                  {location ? (
                    <Card className="overflow-hidden" data-testid="map-container">
                      <Suspense fallback={<div className="h-[300px] w-full lg:h-[500px]" />}>
                        <LocationMap
                          latitude={location.latitude}
                          longitude={location.longitude}
                          lang={lang}
                          className="h-[300px] w-full lg:h-[500px]"
                        />
                      </Suspense>
                    </Card>
                  ) : (
                    <Card className="flex h-[300px] items-center justify-center bg-muted/20 lg:h-[500px]">
                      <div className="space-y-2 text-center">
                        <MapPin className="mx-auto h-8 w-8 text-muted-foreground/40" />
                        <p className="text-sm text-muted-foreground">{error ? t("noLocation") : t("mapPlaceholder")}</p>
                      </div>
                    </Card>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex min-h-[70vh] flex-col items-center justify-center">
              <div className="w-full max-w-lg space-y-6 text-center">
                <div className="space-y-2">
                  <h2 className="text-xl font-semibold tracking-tight">{t("title")}</h2>
                  <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
                </div>

                {/* Hidden: the button below opens it. */}
                <input
                  ref={inputRef}
                  type="file"
                  accept={ACCEPT}
                  className="hidden"
                  aria-label={t("pick")}
                  onChange={handleInput}
                  data-testid="file-input"
                />
                <button
                  type="button"
                  className={cn(
                    "relative block w-full cursor-pointer rounded-xl border-2 border-dashed p-12 transition-all focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                    isDragging
                      ? "scale-[1.02] border-primary bg-primary/5"
                      : "border-border hover:border-primary/50 hover:bg-muted/30",
                  )}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => inputRef.current?.click()}
                  aria-label={t("pick")}
                  aria-describedby="upload-formats"
                  data-testid="upload-zone"
                >
                  <span className="flex flex-col items-center gap-4">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
                      <Upload className="h-6 w-6 text-muted-foreground" />
                    </span>
                    <span className="space-y-1">
                      <span className="block text-sm font-medium">{isDragging ? t("drop") : t("pick")}</span>
                      <span id="upload-formats" className="block text-xs text-muted-foreground">
                        {t("formats")}
                      </span>
                    </span>
                  </span>
                </button>

                <div className="flex items-start gap-2 rounded-lg bg-muted/40 p-3 text-left">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <p className="text-xs leading-relaxed text-muted-foreground">{t("privacy")}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="mt-auto border-t border-border px-4 py-4">
        <div className="mx-auto max-w-6xl text-xs text-muted-foreground">{t("footer")}</div>
      </footer>
    </div>
  );
}

function InfoRow({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      {icon}
      <span className="text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}
