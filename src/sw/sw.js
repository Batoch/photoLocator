/* Service worker: offline app shell + cache for map tiles and fonts.
 * Built by the `serviceWorker` plugin in vite.config.ts, which fills in the version and the file list. */
/* global self, caches, fetch, URL */

const VERSION = "__VERSION__";
/** App files (HTML, JS, CSS, icons) for this version. */
const PRECACHE = __PRECACHE__;
const APP_CACHE = `app-${VERSION}`;
/** Map tiles, map styles/fonts/sprites, web fonts, the HEIC decoder: kept across versions. */
const RUNTIME_CACHE = "runtime-v1";
const RUNTIME_MAX_ENTRIES = 800;
const RUNTIME_HOSTS = ["tiles.openfreemap.org", "api.fontshare.com", "cdn.fontshare.com"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(APP_CACHE).then((cache) => cache.addAll(PRECACHE)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith("app-") && key !== APP_CACHE) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});

// The page asks the waiting worker to take over when the user accepts the update.
self.addEventListener("message", (event) => {
  if (event.data === "skipWaiting") self.skipWaiting();
});

async function trim(cache) {
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - RUNTIME_MAX_ENTRIES; i++) await cache.delete(keys[i]);
}

async function staleWhileRevalidate(event) {
  const cache = await caches.open(RUNTIME_CACHE);
  const cached = await cache.match(event.request, MATCH);
  const network = fetch(event.request)
    .then(async (response) => {
      if (response.ok || response.type === "opaque") {
        await cache.put(event.request, response.clone());
        await trim(cache);
      }
      return response;
    })
    .catch(() => cached);
  if (cached) {
    event.waitUntil(network);
    return cached;
  }
  return network;
}

// Module scripts are requested with an Origin header and servers often answer `Vary: Origin`,
// which would make them miss the precached copies: ignore Vary (URLs are content-hashed anyway).
const MATCH = { ignoreVary: true };

async function cacheFirst(request) {
  const cached = await caches.match(request, MATCH);
  if (cached) return cached;
  const response = await fetch(request);
  // Lazy chunks that aren't precached (the HEIC decoder) are kept once downloaded.
  if (response.ok) {
    const cache = await caches.open(RUNTIME_CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    if (request.mode === "navigate") {
      // Network first so a new deploy is picked up; the cached shell when offline.
      event.respondWith(fetch(request).catch(() => caches.match("./", { ...MATCH, cacheName: APP_CACHE })));
    } else if (url.pathname.includes("/assets/")) {
      event.respondWith(cacheFirst(request));
    }
    return;
  }

  if (RUNTIME_HOSTS.includes(url.hostname)) event.respondWith(staleWhileRevalidate(event));
});
