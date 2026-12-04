# 📍 Photo Locator

A small web tool that shows **where photos were taken**: drop pictures, it reads the GPS coordinates from their EXIF metadata and displays them on an interactive map. Everything happens in your browser.

👉 **Live: [photolocator.batoch.fr](https://photolocator.batoch.fr)**

## Features

- **Several photos at once**: a numbered marker per photo, a list next to the map, the map framing all of them, and a dashed line joining dated photos in chronological order (handy to look back at a trip).
- **Drag & drop** anywhere on the page, click to pick, or **paste** with `Ctrl` + `V`.
- **Formats**: JPEG, PNG, HEIC/HEIF, AVIF, WebP, TIFF. HEIC previews are decoded in the browser (libheif) when it can't display them; otherwise the embedded thumbnail is used.
- **Location**: latitude, longitude, altitude, and the **direction** the camera was pointing (drawn as a cone on the map).
- **Address** (opt-in): city, street and country from OpenStreetMap Nominatim. Off by default, as it sends the coordinates (never the photo); the choice is remembered.
- **Capture time in the local time of the place**, with your own time next to it when it differs (e.g. _December 31, 2024 at 11:30 PM GMT-5 (your time: January 1, 2025 at 05:30 AM GMT+1)_). The time zone comes from the offset saved by the camera, else from the location (offline time zone map, summer time included), else from the GPS clock.
- **Technical details**: camera, lens, focal length (and 35 mm equivalent), aperture, shutter speed, ISO, dimensions, file size, software.
- **Copy the coordinates** in decimal or degrees-minutes-seconds; open the spot in **Google Maps, Apple Maps or OpenStreetMap**.
- **Share a location**: a link like `…/#lat=48.858400&lon=2.294500` that opens the map on that spot, without the photo (native share sheet on phones).
- **Remove the GPS data**: download a copy of a JPEG without its location, losslessly (date, camera and orientation are kept). Other formats are converted to a JPEG without metadata.
- **Explains missing locations**: tells apart a photo stripped by a messaging app or a screenshot (no metadata at all), one whose position was removed (empty or zeroed GPS fields) and one taken with location turned off, with tips to get the original.
- **Keeps the location on Android**: Chrome's photo picker removes it from the photos it hands over, so on Android the file input also accepts a non-image type, which makes Chrome open the regular file chooser instead.
- **Full-screen map**, **dark mode** (system, light or dark). The map stays as detailed in dark mode (points of interest, 3D buildings): the light style is recolored on the fly.
- **Installable app (PWA)** that works offline after the first visit (previously viewed map areas are cached).
- **3 languages**: English, French and Korean (UI and map labels). Picked from the browser language, switchable from the header, remembered; can be forced with `?lang=en|fr|ko`.

## Usage

1. Open the page.
2. Drop photos onto the page (or click to select some, or paste one).
3. The photos appear on the map; select one in the list or on the map to see its details.

> Note: many apps (messaging apps, social networks) strip GPS metadata when sharing. Use the original file from your phone or camera.

## Privacy

Photos are read in the browser and never uploaded. The only data that leaves the device:

- map tiles and fonts (OpenFreeMap, Fontshare), like any web map;
- the coordinates, sent to OpenStreetMap Nominatim, **only if you turn on addresses**.

## Development

Stack: **React 19**, **TypeScript 7**, **Vite 8**, **Tailwind CSS 4**, [MapLibre GL 6](https://maplibre.org/), [ExifReader](https://github.com/mattiasw/ExifReader). Tooling: **oxlint**, **Prettier**, **Vitest**, **Playwright**. Requires Node.js 22+ (24 recommended, see `.nvmrc`).

```bash
npm install
npm run dev          # dev server with hot reload
npm run build        # type-check + production build in dist/
npm run preview      # serve the production build
npm run lint         # oxlint
npm run format       # Prettier
npm run test         # unit tests (Vitest)
npm run test:e2e     # browser tests (Playwright), builds and serves the app first
```

The first time, install the browser for the e2e tests with `npx playwright install chromium`
(or point `PW_CHROMIUM_PATH` to an existing Chromium binary).

### Project layout

```
index.html                    HTML entry (applies the saved theme before the first paint)
src/
  main.tsx                    React root, service worker registration
  App.tsx                     page layout, drop / paste / shared-link handling
  components/
    PhotoMap.tsx              MapLibre map: markers, direction cones, route, dark style (lazy-loaded)
    PhotoList.tsx             list of photos
    PhotoPanel.tsx            selected photo: preview, location, address, actions, technical details
    NoGpsHelp.tsx             why a photo has no location, and what to do
    ThemeToggle.tsx, LanguageSelect.tsx, UpdateBanner.tsx, CopyButton.tsx
    ui/                       Button, Card
  hooks/
    usePhotos.ts              photo list state and processing
    useAddress.ts             address lookup for a point (opt-in)
    usePersistentState.ts     useState saved in localStorage
  i18n/                       messages (en / fr / ko), provider, useI18n()
  theme/                      system / light / dark theme
  lib/
    exif.ts                   EXIF reading: GPS, direction, camera details, thumbnail, time zone (lazy-loaded)
    captureTime.ts            capture time: offset / time zone / GPS clock, display in the place's and your time
    darkStyle.ts              dark version of the map style (recolors the detailed light style)
    geo.ts                    coordinate formats, compass, map links, share links
    geocode.ts                Nominatim client (1 request/s, selected photo first, cached)
    preview.ts                displayable preview (native, HEIC decoding, thumbnail)
    stripGps.ts               lossless GPS removal from JPEGs
    format.ts                 shutter speed, aperture, sizes…
    files.ts                  accepted file types
  sw/sw.js                    service worker (precache list injected at build time)
  pwa.ts                      service worker registration, update prompt
  index.css                   Tailwind theme, colors (light and dark), map markers
public/
  manifest.webmanifest, icons/   PWA manifest and icons
  CNAME                       custom domain
tests/
  fixtures/                   sample photos (GPS, no GPS, HEIC, direction…)
  e2e/                        Playwright tests
```

Unit tests live next to the code (`*.test.ts`).

### Performance

The first load only contains React and the page (~95 kB gzip). The EXIF parser and the
time zone map (~60 kB gzip) are downloaded when a photo is chosen, MapLibre (~300 kB gzip) when there is a location to show,
and the HEIC decoder (~800 kB gzip) only for HEIC files the browser can't display.

### Offline

`src/sw/sw.js` precaches the app files (the list is injected by a small Vite plugin in
`vite.config.ts`), serves map tiles, styles and fonts stale-while-revalidate from a bounded
cache, and keeps the HEIC decoder once downloaded. A new version is installed in the
background and offered with a "Reload" banner.

### Adding a language

Add an entry to `LANGUAGES` and a matching block in `messages` in `src/i18n/messages.ts`; TypeScript and the unit tests flag any missing key.

## Hosting

The site is built and deployed to **GitHub Pages** by the GitHub Actions workflow in `.github/workflows/ci.yml` on every push to `main`, once formatting, lint, unit and e2e tests pass. Pull requests run the same checks without deploying. The custom domain comes from `public/CNAME`.

In the repository settings, **Pages → Build and deployment → Source** must be set to **GitHub Actions**.
