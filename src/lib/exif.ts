import { createReader } from "exifreader/core";
import { avif, heic, jpeg, png, tiff, webp } from "exifreader/formats";
import { exif, gps } from "exifreader/groups";

export interface PhotoLocation {
  latitude: number;
  longitude: number;
  /** Metres above sea level (negative below). */
  altitude?: number;
  /** Capture date as a Date, or the raw EXIF string when it can't be parsed. */
  takenAt?: Date | string;
  make?: string;
  model?: string;
}

export type ReadResult = { ok: true; location: PhotoLocation } | { ok: false; error: "errNoGps" | "errRead" };

// Only the formats and tag groups we use are bundled.
const reader = createReader({ formats: [jpeg, png, heic, avif, webp, tiff], groups: [exif, gps] });

/** "2024:07:14 15:30:00" (+ optional "+02:00" offset) → Date, read as local time when there is no offset. */
export function parseExifDate(value: string, offset?: string): Date | undefined {
  const m = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(value.trim());
  if (!m) return undefined;
  const [, y, mo, d, h, mi, s] = m;
  // Cameras without a set clock write "0000:00:00 00:00:00".
  if (+y < 1900 || +mo < 1 || +mo > 12 || +d < 1 || +d > 31) return undefined;
  const date = offset ? new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}${offset}`) : new Date(+y, +mo - 1, +d, +h, +mi, +s);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function text(tag: { description?: unknown } | undefined): string | undefined {
  const value = typeof tag?.description === "string" ? tag.description.trim() : "";
  return value || undefined;
}

/** GPSAltitude without GPSAltitudeRef (which ExifReader requires): assume above sea level, like most readers. */
function rationalAltitude(value: unknown): number | undefined {
  if (!Array.isArray(value) || value.length !== 2) return undefined;
  const [num, den] = value as [unknown, unknown];
  return typeof num === "number" && typeof den === "number" && den !== 0 ? num / den : undefined;
}

export async function readPhotoLocation(file: Blob): Promise<ReadResult> {
  let tags;
  try {
    tags = await reader.load(await file.arrayBuffer(), { expanded: true });
  } catch {
    return { ok: false, error: "errRead" };
  }
  const { Latitude: latitude, Longitude: longitude, Altitude: altitude } = tags.gps ?? {};
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return { ok: false, error: "errNoGps" };
  }
  const rawDate = text(tags.exif?.DateTimeOriginal);
  return {
    ok: true,
    location: {
      latitude: latitude!,
      longitude: longitude!,
      altitude: Number.isFinite(altitude) ? altitude : rationalAltitude(tags.exif?.GPSAltitude?.value),
      takenAt: rawDate ? (parseExifDate(rawDate, text(tags.exif?.OffsetTimeOriginal)) ?? rawDate) : undefined,
      make: text(tags.exif?.Make),
      model: text(tags.exif?.Model),
    },
  };
}
