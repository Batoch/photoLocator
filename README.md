# 📍 Photo Locator

A small web tool (a single, self-contained HTML page) that shows **where a photo was taken**: drop a picture, it reads the GPS coordinates from its EXIF metadata and displays the location on an interactive map.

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

## Offline use

The page itself works offline: just download `index.html` and open it locally. Only the map tiles (and the font) need an internet connection.

## Hosting

The site is served by **GitHub Pages** from the `main` branch (repository root), with the custom domain set in the `CNAME` file.
