/**
 * Reverse geocoding with OpenStreetMap Nominatim (https://nominatim.org).
 * Usage policy: at most 1 request per second, cache results. Only coordinates are sent.
 */

export interface Address {
  /** Short label, e.g. "Paris, France". */
  label: string;
  /** Full address as returned by Nominatim. */
  full: string;
}

const ENDPOINT = "https://nominatim.openstreetmap.org/reverse";
const MIN_INTERVAL_MS = 1100;
const CACHE_KEY = "geocode-cache-v1";
const CACHE_MAX = 300;

let cache: Map<string, Address | null> | null = null;
const inFlight = new Map<string, Promise<Address | null>>();
let queue: Promise<unknown> = Promise.resolve();
let lastRequest = 0;

function loadCache(): Map<string, Address | null> {
  if (cache) return cache;
  try {
    cache = new Map(JSON.parse(localStorage.getItem(CACHE_KEY) ?? "[]"));
  } catch {
    cache = new Map();
  }
  return cache;
}

function saveCache() {
  const entries = [...loadCache()].slice(-CACHE_MAX);
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(entries));
  } catch {
    // storage full or unavailable: keep the in-memory cache only
  }
}

interface NominatimResult {
  display_name?: string;
  address?: Record<string, string>;
  error?: string;
}

export function toAddress(result: NominatimResult): Address | null {
  if (!result.display_name) return null;
  const a = result.address ?? {};
  const place = a.city ?? a.town ?? a.village ?? a.municipality ?? a.hamlet ?? a.suburb ?? a.county ?? a.state;
  const parts = [place, a.country].filter(Boolean);
  return { label: parts.length ? parts.join(", ") : result.display_name, full: result.display_name };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function reverseGeocode(latitude: number, longitude: number, lang: string): Promise<Address | null> {
  // ~1 m precision: nearby photos share a cache entry.
  const key = `${latitude.toFixed(5)},${longitude.toFixed(5)},${lang}`;
  const cached = loadCache();
  if (cached.has(key)) return Promise.resolve(cached.get(key)!);
  const pending = inFlight.get(key);
  if (pending) return pending;

  const request = (queue = queue
    .catch(() => undefined)
    .then(async () => {
      const wait = lastRequest + MIN_INTERVAL_MS - Date.now();
      if (wait > 0) await sleep(wait);
      lastRequest = Date.now();
      const url = new URL(ENDPOINT);
      url.search = new URLSearchParams({
        format: "jsonv2",
        lat: latitude.toFixed(6),
        lon: longitude.toFixed(6),
        zoom: "18",
        addressdetails: "1",
        "accept-language": lang,
      }).toString();
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Nominatim ${response.status}`);
      const address = toAddress((await response.json()) as NominatimResult);
      cached.set(key, address);
      saveCache();
      return address;
    })
    .finally(() => inFlight.delete(key))) as Promise<Address | null>;
  inFlight.set(key, request);
  return request;
}
