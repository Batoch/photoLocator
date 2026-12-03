import { useEffect, useEffectEvent, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import type { ExpressionSpecification } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Lang } from "@/i18n";

// MapLibre looks for its worker next to its own module, which no longer exists once bundled.
maplibregl.setWorkerUrl(workerUrl);

const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const MARKER_COLOR = "#0c80b3";

interface Props {
  latitude: number;
  longitude: number;
  lang: Lang;
  className?: string;
}

/** The style's original label expressions, per map, so they can be re-localized. */
const originalLabels = new WeakMap<maplibregl.Map, Map<string, ExpressionSpecification>>();

/**
 * Show place names in the UI language when OpenStreetMap has a translation
 * (name:fr, name:ko...), falling back to the style's original label.
 */
function localizeLabels(map: maplibregl.Map, lang: Lang) {
  let originals = originalLabels.get(map);
  if (!originals) originalLabels.set(map, (originals = new Map()));
  for (const layer of map.getStyle().layers) {
    if (layer.type !== "symbol") continue;
    if (!originals.has(layer.id)) {
      const field = map.getLayoutProperty(layer.id, "text-field");
      if (Array.isArray(field) && JSON.stringify(field).includes('"name:latin"')) {
        originals.set(layer.id, field as ExpressionSpecification);
      }
    }
    const original = originals.get(layer.id);
    if (original) {
      map.setLayoutProperty(layer.id, "text-field", ["coalesce", ["get", `name:${lang}`], original]);
    }
  }
}

export default function LocationMap({ latitude, longitude, lang, className }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);

  // Read the latest props from inside the map's own callbacks without re-creating the map.
  const initialCenter = useEffectEvent((): [number, number] => [longitude, latitude]);
  const onStyleLoad = useEffectEvent((map: maplibregl.Map) => localizeLabels(map, lang));

  // Create the map once per mount and destroy it on unmount.
  useEffect(() => {
    const center = initialCenter();
    const map = new maplibregl.Map({ container: containerRef.current!, style: STYLE_URL, center, zoom: 14 });
    map.addControl(new maplibregl.NavigationControl(), "top-right");
    map.on("style.load", () => onStyleLoad(map));
    markerRef.current = new maplibregl.Marker({ color: MARKER_COLOR }).setLngLat(center).addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  // Move to new coordinates.
  useEffect(() => {
    markerRef.current?.setLngLat([longitude, latitude]);
    mapRef.current?.flyTo({ center: [longitude, latitude], zoom: 14, duration: 1500 });
  }, [latitude, longitude]);

  // Re-localize labels when the language changes (style.load handles the first load).
  useEffect(() => {
    const map = mapRef.current;
    if (map?.isStyleLoaded()) localizeLabels(map, lang);
  }, [lang]);

  return <div ref={containerRef} className={className} data-testid="map" />;
}
