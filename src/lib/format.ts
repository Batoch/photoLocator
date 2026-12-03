/** "1/120 s" for fast shutter speeds, "2.5 s" for long exposures. */
export function formatExposure(seconds: number, formatNumber: (n: number) => string): string {
  if (seconds >= 0.3) return `${formatNumber(Math.round(seconds * 10) / 10)} s`;
  return `1/${Math.round(1 / seconds)} s`;
}

/** "f/1.8" */
export function formatAperture(fNumber: number): string {
  return `f/${Math.round(fNumber * 10) / 10}`;
}

/** "4032 × 3024 (12.2 MP)" */
export function formatDimensions(width: number, height: number, formatNumber: (n: number) => string): string {
  const mp = Math.round((width * height) / 100_000) / 10;
  return `${formatNumber(width)} × ${formatNumber(height)}${mp >= 0.1 ? ` (${formatNumber(mp)} MP)` : ""}`;
}

/** File size with a unit ("2.4 MB"), using the locale's number format. */
export function formatBytes(bytes: number, locale: string): string {
  const units = ["byte", "kilobyte", "megabyte", "gigabyte"] as const;
  let value = bytes;
  let unit = 0;
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000;
    unit++;
  }
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: units[unit],
    unitDisplay: "short",
    maximumFractionDigits: unit === 0 ? 0 : 1,
  }).format(value);
}
