export interface LatLon {
  latitude: number;
  longitude: number;
}

/** "48.858400, 2.294500" */
export function formatDecimal({ latitude, longitude }: LatLon): string {
  return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
}

function dms(value: number, positive: string, negative: string): string {
  const abs = Math.abs(value);
  let deg = Math.floor(abs);
  let min = Math.floor((abs - deg) * 60);
  let sec = Math.round(((abs - deg) * 60 - min) * 60 * 10) / 10;
  if (sec >= 60) {
    sec = 0;
    min += 1;
  }
  if (min >= 60) {
    min = 0;
    deg += 1;
  }
  return `${deg}°${min}'${sec.toFixed(1)}"${value < 0 ? negative : positive}`;
}

/** 48°51'30.2"N 2°17'40.2"E (the format Google Maps accepts in its search box). */
export function formatDMS({ latitude, longitude }: LatLon): string {
  return `${dms(latitude, "N", "S")} ${dms(longitude, "E", "W")}`;
}

/** Index 0-7 into N, NE, E, SE, S, SW, W, NW. */
export function compassIndex(degrees: number): number {
  return Math.round((((degrees % 360) + 360) % 360) / 45) % 8;
}

export function mapLinks({ latitude, longitude }: LatLon) {
  const ll = `${latitude.toFixed(6)},${longitude.toFixed(6)}`;
  return {
    google: `https://www.google.com/maps/search/?api=1&query=${ll}`,
    apple: `https://maps.apple.com/?ll=${ll}&q=${ll}`,
    osm: `https://www.openstreetmap.org/?mlat=${latitude.toFixed(6)}&mlon=${longitude.toFixed(6)}#map=17/${latitude.toFixed(6)}/${longitude.toFixed(6)}`,
  };
}

function isValid({ latitude, longitude }: LatLon): boolean {
  return (
    Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180
  );
}

/** Link that opens the app on a location, without the photo: …/#lat=48.858400&lon=2.294500 */
export function buildShareUrl(point: LatLon, base: string = window.location.href): string {
  const url = new URL(base);
  url.hash = `lat=${point.latitude.toFixed(6)}&lon=${point.longitude.toFixed(6)}`;
  return url.toString();
}

export function parseShareHash(hash: string): LatLon | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const lat = params.get("lat");
  const lon = params.get("lon");
  if (lat === null || lon === null || lat.trim() === "" || lon.trim() === "") return null;
  const point = { latitude: Number(lat), longitude: Number(lon) };
  return isValid(point) ? point : null;
}
