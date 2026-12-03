# 📍 Photo Locator

A small web tool that shows **where a photo was taken**: drop a picture, it reads the GPS coordinates from its EXIF metadata and displays the location on an interactive map.

👉 **Live: [photolocator.batoch.fr](https://photolocator.batoch.fr)**

## Features

- **Drag & drop** or click to pick a photo.
- **Supported formats**: JPEG, PNG, HEIC, TIFF (the photo must contain GPS data).
- **EXIF extraction**: latitude, longitude and altitude, read with [exifr](https://github.com/MikeKovarik/exifr).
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

Built with **React 18**, **TypeScript**, **Vite**, **Tailwind CSS**, [MapLibre GL](https://maplibre.org/) and [exifr](https://github.com/MikeKovarik/exifr). Requires Node.js 22+.

```bash
npm install
npm run dev        # dev server with hot reload
npm run build      # type-check + production build in dist/
npm run preview    # serve the production build
npm run format     # format with Prettier
```

### Project layout

```
index.html                    HTML entry (title/description are set at runtime per language)
src/
  main.tsx                    React root
  App.tsx                     the page: upload zone, photo info, map
  components/
    LocationMap.tsx           MapLibre map, marker, localized place names
    LanguageSelect.tsx        language picker
    ui/                       Button, Card
  i18n/
    messages.ts               all UI strings (en / fr / ko)
    index.tsx                 language detection, context, useI18n()
  lib/exif.ts                 GPS / EXIF extraction
  index.css                   Tailwind + theme colors (light and dark)
public/CNAME                  custom domain
```

### Adding a language

Add an entry to `LANGUAGES` and a matching block in `messages` in `src/i18n/messages.ts`; TypeScript flags any missing key.

## Offline use

The build produces a single self-contained `dist/index.html` (all JS and CSS inlined): download it and open it locally. Only the map tiles (and the font) need an internet connection.

## Hosting

The site is built and deployed to **GitHub Pages** by the GitHub Actions workflow in `.github/workflows/deploy.yml` on every push to `main` (pull requests are only built). The custom domain comes from `public/CNAME`.

In the repository settings, **Pages → Build and deployment → Source** must be set to **GitHub Actions**.
