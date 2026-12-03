import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Info, MapPin, Plus, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LanguageSelect } from "@/components/LanguageSelect";
import { PhotoList } from "@/components/PhotoList";
import { PhotoPanel } from "@/components/PhotoPanel";
import { ThemeToggle } from "@/components/ThemeToggle";
import { UpdateBanner } from "@/components/UpdateBanner";
import type { MapPoint } from "@/components/PhotoMap";
import { isBoolean, usePersistentState } from "@/hooks/usePersistentState";
import { usePhotos } from "@/hooks/usePhotos";
import { useI18n } from "@/i18n";
import { ACCEPT, isSupportedImage } from "@/lib/files";
import { parseShareHash } from "@/lib/geo";
import { sortTime } from "@/lib/captureTime";
import { cn } from "@/lib/utils";
import { useTheme } from "@/theme/context";

// MapLibre is large (~300 kB gzip): only download it once there is something to show.
const PhotoMap = lazy(() => import("@/components/PhotoMap"));

const MAP_HEIGHT = "h-[340px] lg:h-[calc(100vh-11rem)] lg:min-h-[480px]";

function hasFiles(e: DragEvent): boolean {
  return Array.from(e.dataTransfer?.types ?? []).includes("Files");
}

export default function App() {
  const { t, tn, lang } = useI18n();
  const { dark } = useTheme();
  const { photos, selected, focus, addFiles, addLocation, remove, clear, select } = usePhotos();
  const [addressesEnabled, setAddressesEnabled] = usePersistentState("addresses", false, isBoolean);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const addSupported = useCallback(
    (files: Iterable<File>) => addFiles(Array.from(files).filter(isSupportedImage)),
    [addFiles],
  );

  // Drop anywhere on the page; paste with Ctrl+V.
  useEffect(() => {
    let depth = 0;
    const onDragEnter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth++;
      setIsDragging(true);
    };
    const onDragLeave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setIsDragging(false);
    };
    const onDragOver = (e: DragEvent) => {
      if (hasFiles(e)) e.preventDefault();
    };
    const onDrop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0;
      setIsDragging(false);
      addSupported(e.dataTransfer!.files);
    };
    const onPaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []);
      if (!files.length) return;
      e.preventDefault();
      addSupported(files);
    };
    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("drop", onDrop);
    window.addEventListener("paste", onPaste);
    return () => {
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("drop", onDrop);
      window.removeEventListener("paste", onPaste);
    };
  }, [addSupported]);

  // Shared links: …/#lat=48.858400&lon=2.294500
  useEffect(() => {
    const open = () => {
      const point = parseShareHash(window.location.hash);
      if (point) addLocation(point);
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [addLocation]);

  const clearAll = () => {
    clear();
    if (window.location.hash) history.replaceState(null, "", window.location.pathname + window.location.search);
  };

  const points = useMemo<MapPoint[]>(
    () =>
      photos.flatMap((photo, index) => {
        const location = photo.meta?.location;
        if (!location) return [];
        return [
          {
            id: photo.id,
            latitude: location.latitude,
            longitude: location.longitude,
            heading: location.heading,
            label: String(index + 1),
            title: photo.file?.name ?? t("sharedLocation"),
            time: typeof photo.meta?.takenAt === "object" ? sortTime(photo.meta.takenAt) : undefined,
          },
        ];
      }),
    [photos, t],
  );
  const stillLoading = photos.some((p) => p.status === "loading");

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
          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
            <LanguageSelect />
          </div>
        </div>
      </header>

      <UpdateBanner />

      {/* Shared by the drop zone and the "Add photos" button. */}
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        multiple
        className="hidden"
        aria-label={t("pick")}
        onChange={(e) => {
          addSupported(e.target.files ?? []);
          e.target.value = "";
        }}
        data-testid="file-input"
      />

      <main className="flex-1 px-4 py-6">
        <div className="mx-auto max-w-6xl">
          {photos.length === 0 ? (
            <Landing isDragging={isDragging} onPick={() => inputRef.current?.click()} />
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-muted-foreground" data-testid="photo-count">
                  {tn("photoCount", photos.filter((p) => p.file).length || photos.length)}
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => inputRef.current?.click()}
                    data-testid="button-add"
                  >
                    <Plus />
                    {t("addPhotos")}
                  </Button>
                  <Button variant="outline" size="sm" onClick={clearAll} data-testid="button-reset">
                    <Trash2 />
                    {t("clearAll")}
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <div className="space-y-4">
                  {photos.length > 1 && (
                    <PhotoList
                      photos={photos}
                      selectedId={selected?.id ?? null}
                      onSelect={select}
                      onRemove={remove}
                      addressesEnabled={addressesEnabled}
                    />
                  )}
                  {selected && (
                    <PhotoPanel
                      key={selected.id}
                      photo={selected}
                      addressesEnabled={addressesEnabled}
                      onEnableAddresses={setAddressesEnabled}
                    />
                  )}
                </div>

                {/* On phones the map comes first, above the list and details. */}
                <div className="order-first lg:sticky lg:top-4 lg:order-none lg:col-span-2 lg:self-start">
                  {points.length > 0 ? (
                    <Card className="overflow-hidden" data-testid="map-container">
                      <Suspense fallback={<div className={MAP_HEIGHT} />}>
                        <PhotoMap
                          points={points}
                          selectedId={selected?.id ?? null}
                          focus={focus}
                          onSelect={select}
                          lang={lang}
                          dark={dark}
                          className={cn("w-full", MAP_HEIGHT)}
                        />
                      </Suspense>
                    </Card>
                  ) : (
                    <Card className={cn("flex items-center justify-center bg-muted/20", MAP_HEIGHT)}>
                      <div className="space-y-2 text-center">
                        <MapPin className="mx-auto h-8 w-8 text-muted-foreground/40" />
                        <p className="text-sm text-muted-foreground">
                          {stillLoading ? t("mapPlaceholder") : t("noLocation")}
                        </p>
                      </div>
                    </Card>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {isDragging && photos.length > 0 && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-background/70 backdrop-blur-sm">
          <div className="rounded-xl border-2 border-dashed border-primary bg-primary/5 px-10 py-8 text-sm font-medium">
            {t("drop")}
          </div>
        </div>
      )}

      <footer className="mt-auto border-t border-border px-4 py-4">
        <div className="mx-auto max-w-6xl text-xs text-muted-foreground">{t("footer")}</div>
      </footer>
    </div>
  );
}

function Landing({ isDragging, onPick }: { isDragging: boolean; onPick: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center">
      <div className="w-full max-w-lg space-y-6 text-center">
        <div className="space-y-2">
          <h2 className="text-xl font-semibold tracking-tight">{t("title")}</h2>
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>

        <button
          type="button"
          className={cn(
            "relative block w-full cursor-pointer rounded-xl border-2 border-dashed p-12 transition-all focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
            isDragging
              ? "scale-[1.02] border-primary bg-primary/5"
              : "border-border hover:border-primary/50 hover:bg-muted/30",
          )}
          onClick={onPick}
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
        <p className="text-xs text-muted-foreground">{t("pasteHint")}</p>

        <div className="flex items-start gap-2 rounded-lg bg-muted/40 p-3 text-left">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          <p className="text-xs leading-relaxed text-muted-foreground">{t("privacy")}</p>
        </div>
      </div>
    </div>
  );
}
