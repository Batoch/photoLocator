# 📍 Photo Locator

A small web tool that shows **where a photo was taken**: drop a picture, it reads the GPS coordinates from its EXIF metadata and displays the location on an interactive map.

👉 **Live: [photolocator.batoch.fr](https://photolocator.batoch.fr)**

## Features

- **Drag & drop** or click to pick a photo.
- **Supported formats**: JPEG, PNG, HEIC/HEIF, AVIF, WebP, TIFF (the photo must contain GPS data).
- **EXIF extraction**: latitude, longitude and altitude, read with [ExifReader](https://github.com/mattiasw/ExifReader).
- **Interactive map**: [MapLibre](https://maplibre.org/) with [OpenFreeMap](https://openfreemap.org/) tiles, centered on the photo's location.
- **Google Maps link** to open the spot directly.
- **3 languages**: English, French and Korean (UI and map labels). Picked automatically from the browser language, switchable from the header, remembered across visits; can be forced with `?lang=en|fr|ko`.
- **100% local**: the photo is never uploaded; metadata is read in your browser.

## Usage

1. Open the page.
2. Drag a photo onto the drop zone (or click to select one).
3. The coordinates appear and the map zooms to where the photo was taken.

> Note: many apps (messaging apps, social networks) strip GPS metadata when sharing. Use the original file from your phone or camera.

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
index.html                    HTML entry (title/description are set at runtime per language)
src/
  main.tsx                    React root
  App.tsx                     the page: upload zone, photo info, map
  components/
    LocationMap.tsx           MapLibre map, marker, localized place names (lazy-loaded)
    LanguageSelect.tsx        language picker
    ui/                       Button, Card
  i18n/
    messages.ts               all UI strings (en / fr / ko)
    I18nProvider.tsx          language detection and persistence
    context.ts                useI18n()
  lib/
    exif.ts                   GPS / EXIF extraction (lazy-loaded)
    files.ts                  accepted file types
  index.css                   Tailwind theme, colors (light and dark)
tests/
  fixtures/                   sample photos (with / without GPS)
  e2e/                        Playwright tests
public/CNAME                  custom domain
```

Unit tests live next to the code (`*.test.ts`).

### Performance

The first load only contains React and the page itself (~85 kB gzip). The EXIF parser is
downloaded when a photo is chosen, and MapLibre (~300 kB gzip) only when there is a
location to show.

### Adding a language

Add an entry to `LANGUAGES` and a matching block in `messages` in `src/i18n/messages.ts`; TypeScript and the unit tests flag any missing key.

## Hosting

The site is built and deployed to **GitHub Pages** by the GitHub Actions workflow in `.github/workflows/ci.yml` on every push to `main`, once formatting, lint, unit and e2e tests pass. Pull requests run the same checks without deploying. The custom domain comes from `public/CNAME`.

In the repository settings, **Pages → Build and deployment → Source** must be set to **GitHub Actions**.
