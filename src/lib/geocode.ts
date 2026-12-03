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

interface Job {
  key: string;
  latitude: number;
  longitude: number;
  lang: string;
  /** Order of arrival, to keep the queue first-in first-out among equal priorities. */
  seq: number;
  /** Priority wanted by each caller still waiting for the result. */
  waiting: Set<{ priority: number }>;
  started: boolean;
  result: Deferred<Address | null>;
}

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason: unknown) => void;
}

function deferred<T>(): Deferred<T> {
  const d = {} as Deferred<T>;
  d.promise = new Promise<T>((resolve, reject) => Object.assign(d, { resolve, reject }));
  return d;
}

/** Requests not sent yet, and the requests by key (queued or in flight). */
const queued: Job[] = [];
const jobs = new Map<string, Job>();
let seq = 0;
let lastRequest = 0;
let running = false;
let scheduled = false;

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

const priorityOf = (job: Job) => Math.max(0, ...[...job.waiting].map((w) => w.priority));

function takeNext(): Job | undefined {
  let best = -1;
  for (let i = 0; i < queued.length; i++) {
    const a = queued[i];
    const b = queued[best];
    if (!b || priorityOf(a) > priorityOf(b) || (priorityOf(a) === priorityOf(b) && a.seq < b.seq)) best = i;
  }
  return best < 0 ? undefined : queued.splice(best, 1)[0];
}

async function fetchAddress({ latitude, longitude, lang }: Job): Promise<Address | null> {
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
  return toAddress((await response.json()) as NominatimResult);
}

/** Sends the queued requests one at a time, highest priority first. */
async function run() {
  scheduled = false;
  running = true;
  try {
    while (queued.length > 0) {
      const wait = lastRequest + MIN_INTERVAL_MS - Date.now();
      if (wait > 0) await sleep(wait);
      // Picked after the wait, so requests made meanwhile (e.g. a new selection) can jump the queue.
      const job = takeNext();
      if (!job) break;
      job.started = true;
      lastRequest = Date.now();
      try {
        const address = await fetchAddress(job);
        loadCache().set(job.key, address);
        saveCache();
        job.result.resolve(address);
      } catch (error) {
        job.result.reject(error);
      } finally {
        jobs.delete(job.key);
      }
    }
  } finally {
    running = false;
  }
}

function schedule() {
  if (running || scheduled) return;
  scheduled = true;
  // Wait for the current render's effects, so their priorities are all known before picking.
  queueMicrotask(run);
}

export interface GeocodeOptions {
  /** Higher goes first (e.g. the selected photo). Default 0. */
  priority?: number;
  /** Aborting drops the request from the queue if nobody else is waiting for it. */
  signal?: AbortSignal;
}

export function reverseGeocode(
  latitude: number,
  longitude: number,
  lang: string,
  { priority = 0, signal }: GeocodeOptions = {},
): Promise<Address | null> {
  // ~1 m precision: nearby photos share a cache entry.
  const key = `${latitude.toFixed(5)},${longitude.toFixed(5)},${lang}`;
  const cached = loadCache();
  if (cached.has(key)) return Promise.resolve(cached.get(key)!);
  if (signal?.aborted) return Promise.reject(signal.reason);

  let job = jobs.get(key);
  if (!job) {
    job = { key, latitude, longitude, lang, seq: seq++, waiting: new Set(), started: false, result: deferred() };
    jobs.set(key, job);
    queued.push(job);
  }
  const waiter = { priority };
  job.waiting.add(waiter);
  schedule();

  const current = job;
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      current.waiting.delete(waiter);
      if (!current.started && current.waiting.size === 0) {
        queued.splice(queued.indexOf(current), 1);
        jobs.delete(key);
      }
      reject(signal!.reason);
    };
    signal?.addEventListener("abort", onAbort, { once: true });
    current.result.promise.then(resolve, reject).finally(() => signal?.removeEventListener("abort", onAbort));
  });
}

/** For tests: forget the cache and the queue. */
export function resetGeocoder() {
  cache = new Map();
  queued.length = 0;
  jobs.clear();
  lastRequest = 0;
}
