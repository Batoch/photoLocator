import { useEffect, useEffectEvent, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import type { ExpressionSpecification, GeoJSONSource, TransformStyleFunction } from "maplibre-gl";
import type { Feature, LineString } from "geojson";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import "maplibre-gl/dist/maplibre-gl.css";
import type { FocusRequest } from "@/hooks/usePhotos";
import { darkenStyle } from "@/lib/darkStyle";
import type { Lang } from "@/i18n";

// MapLibre looks for its worker next to its own module, which no longer exists once bundled.
maplibregl.setWorkerUrl(workerUrl);

/** Detailed style (points of interest, 3D buildings), recolored for dark mode. */
const STYLE = "https://tiles.openfreemap.org/styles/liberty";
const transformStyle =
  (dark: boolean): TransformStyleFunction =>
  (_previous, next) =>
    dark ? darkenStyle(next) : next;
const ROUTE_SOURCE = "photo-route";
const SINGLE_ZOOM = 14;

export interface MapPoint {
  id: string;
  latitude: number;
  longitude: number;
  /** Shown in the marker (matches the photo list). */
  label: string;
  /** Accessible name / tooltip. */
  title: string;
  /** Camera direction in degrees, drawn as a cone. */
  heading?: number;
  /** Capture time (ms), for joining dated points in chronological order. */
  time?: number;
}

interface Props {
  points: MapPoint[];
  selectedId: string | null;
  /** Fly to this photo; a new `seq` flies again, even to the photo already selected. */
  focus: FocusRequest | null;
  onSelect: (id: string) => void;
  lang: Lang;
  dark: boolean;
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

function routeData(points: MapPoint[]): Feature<LineString> {
  const dated = points.filter((p) => p.time !== undefined).toSorted((a, b) => a.time! - b.time!);
  return {
    type: "Feature",
    properties: {},
    geometry: { type: "LineString", coordinates: dated.length > 1 ? dated.map((p) => [p.longitude, p.latitude]) : [] },
  };
}

/** Adds the route layer under the labels; called again after every style change. */
function addRoute(map: maplibregl.Map, points: MapPoint[], color: string) {
  if (map.getSource(ROUTE_SOURCE)) return;
  map.addSource(ROUTE_SOURCE, { type: "geojson", data: routeData(points) });
  const firstSymbol = map.getStyle().layers.find((l) => l.type === "symbol")?.id;
  map.addLayer(
    {
      id: ROUTE_SOURCE,
      type: "line",
      source: ROUTE_SOURCE,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": color, "line-width": 3, "line-opacity": 0.8, "line-dasharray": [1, 2] },
    },
    firstSymbol,
  );
}

interface MarkerSet {
  marker: maplibregl.Marker;
  cone?: maplibregl.Marker;
}

function markerElement(onClick: () => void): HTMLButtonElement {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "pl-marker";
  el.addEventListener("click", (e) => {
    e.stopPropagation();
    onClick();
  });
  return el;
}

function coneElement(): HTMLDivElement {
  const el = document.createElement("div");
  el.className = "pl-cone";
  el.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 50 L28 2 A52 52 0 0 1 72 2 Z" /></svg>';
  return el;
}

function routeColor(): string {
  return getComputedStyle(document.documentElement).getPropertyValue("--marker").trim() || "#0c80b3";
}

export default function PhotoMap({ points, selectedId, focus, onSelect, lang, dark, className }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef(new Map<string, MarkerSet>());
  const fittedRef = useRef<{ ids: string; focusSeq: number } | null>(null);

  // Latest props for map callbacks, without re-creating the map.
  const onStyleLoad = useEffectEvent((map: maplibregl.Map) => {
    localizeLabels(map, lang);
    addRoute(map, points, routeColor());
  });
  const initialView = useEffectEvent(() => ({ first: points[0], dark }));
  const select = useEffectEvent((id: string) => onSelect(id));

  // Create the map once per mount.
  useEffect(() => {
    const { first, dark: initialDark } = initialView();
    const map = new maplibregl.Map({
      container: containerRef.current!,
      style: STYLE,
      transformStyle: transformStyle(initialDark),
      center: first ? [first.longitude, first.latitude] : [0, 20],
      zoom: first ? SINGLE_ZOOM : 1,
    });
    map.addControl(new maplibregl.NavigationControl(), "top-right");
    map.addControl(new maplibregl.FullscreenControl(), "top-right");
    map.on("style.load", () => onStyleLoad(map));
    mapRef.current = map;
    const markers = markersRef.current;
    return () => {
      markers.clear();
      fittedRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Sync markers with the points.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const markers = markersRef.current;
    const ids = new Set(points.map((p) => p.id));
    for (const [id, set] of markers) {
      if (ids.has(id)) continue;
      set.marker.remove();
      set.cone?.remove();
      markers.delete(id);
    }
    for (const point of points) {
      let set = markers.get(point.id);
      const lngLat: [number, number] = [point.longitude, point.latitude];
      if (!set) {
        // Cones are added first so they stay under the numbered markers.
        const cone =
          point.heading === undefined
            ? undefined
            : new maplibregl.Marker({
                element: coneElement(),
                rotation: point.heading,
                rotationAlignment: "map",
                pitchAlignment: "map",
              })
                .setLngLat(lngLat)
                .addTo(map);
        const marker = new maplibregl.Marker({ element: markerElement(() => select(point.id)) })
          .setLngLat(lngLat)
          .addTo(map);
        set = { marker, cone };
        markers.set(point.id, set);
      }
      const el = set.marker.getElement();
      const selected = point.id === selectedId;
      el.textContent = point.label;
      el.title = point.title;
      el.setAttribute("aria-label", point.title);
      el.setAttribute("aria-pressed", String(selected));
      el.dataset.testid = `marker-${point.label}`;
      el.classList.toggle("pl-marker-selected", selected);
      el.style.zIndex = selected ? "2" : "1";
      set.cone?.getElement().classList.toggle("pl-cone-selected", selected);
    }
    (map.getSource(ROUTE_SOURCE) as GeoJSONSource | undefined)?.setData(routeData(points));
  }, [points, selectedId]);

  // Frame all points when photos are added or removed; zoom on a photo when it is clicked.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || points.length === 0) return;
    const ids = points.map((p) => p.id).join(",");
    const focusSeq = focus?.seq ?? 0;
    const previous = fittedRef.current;
    fittedRef.current = { ids, focusSeq };
    const target = focus && points.find((p) => p.id === focus.id);

    if (previous?.ids !== ids) {
      if (points.length === 1) {
        map.flyTo({
          center: [points[0].longitude, points[0].latitude],
          zoom: SINGLE_ZOOM,
          duration: previous ? 1500 : 0,
        });
      } else {
        const bounds = new maplibregl.LngLatBounds();
        for (const p of points) bounds.extend([p.longitude, p.latitude]);
        map.fitBounds(bounds, { padding: 60, maxZoom: 15, duration: previous ? 1500 : 0 });
      }
    } else if (previous.focusSeq !== focusSeq && target) {
      map.flyTo({
        center: [target.longitude, target.latitude],
        zoom: Math.max(map.getZoom(), SINGLE_ZOOM),
        duration: 1000,
      });
    }
  }, [points, focus]);

  // Re-localize labels when the language changes (style.load handles new styles).
  useEffect(() => {
    const map = mapRef.current;
    if (map?.isStyleLoaded()) localizeLabels(map, lang);
  }, [lang]);

  // Switch between the light and dark map styles.
  const styleRef = useRef(dark);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || styleRef.current === dark) return;
    styleRef.current = dark;
    map.setStyle(STYLE, { diff: false, transformStyle: transformStyle(dark) });
  }, [dark]);

  return <div ref={containerRef} className={className} data-testid="map" />;
}
