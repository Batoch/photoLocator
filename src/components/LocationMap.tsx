import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import type { ExpressionSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Lang } from "@/i18n";

const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const MARKER_COLOR = "#0c80b3";

interface Props {
  latitude: number;
  longitude: number;
  lang: Lang;
  className?: string;
}

/**
 * Show place names in the UI language when OpenStreetMap has a translation
 * (name:fr, name:ko...), falling back to the style's original label.
 */
function localizeLabels(map: maplibregl.Map, originals: Map<string, ExpressionSpecification>, lang: Lang) {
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

export function LocationMap({ latitude, longitude, lang, className }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const originalsRef = useRef(new Map<string, ExpressionSpecification>());
  const langRef = useRef(lang);
  langRef.current = lang;

  // Create the map once per mount and destroy it on unmount.
  useEffect(() => {
    const map = new maplibregl.Map({
      container: containerRef.current!,
      style: STYLE_URL,
      center: [longitude, latitude],
      zoom: 14,
    });
    map.addControl(new maplibregl.NavigationControl(), "top-right");
    map.on("style.load", () => localizeLabels(map, originalsRef.current, langRef.current));
    markerRef.current = new maplibregl.Marker({ color: MARKER_COLOR }).setLngLat([longitude, latitude]).addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      originalsRef.current.clear();
    };
    // Initial position only; later changes are animated by the effect below.
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markerRef.current?.setLngLat([longitude, latitude]);
    map.flyTo({ center: [longitude, latitude], zoom: 14, duration: 1500 });
  }, [latitude, longitude]);

  useEffect(() => {
    const map = mapRef.current;
    if (map?.isStyleLoaded()) localizeLabels(map, originalsRef.current, lang);
  }, [lang]);

  return <div ref={containerRef} className={className} data-testid="map" />;
}
