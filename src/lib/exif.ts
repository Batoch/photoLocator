import { createReader } from "exifreader/core";
import { avif, heic, jpeg, png, tiff, webp } from "exifreader/formats";
import { exif, gps, thumbnail } from "exifreader/groups";
import tzLookup from "@photostructure/tz-lookup";
import { captureTime, type CaptureTime } from "./captureTime";

export interface PhotoLocation {
  latitude: number;
  longitude: number;
  /** Metres above sea level (negative below). */
  altitude?: number;
  /** Direction the camera was pointing, in degrees clockwise from north. */
  heading?: number;
  /** Whether `heading` is relative to true or magnetic north. */
  headingRef?: "true" | "magnetic";
}

export interface PhotoMeta {
  /** Whether the file has any EXIF data at all (messaging apps and screenshots usually have none). */
  hasExif: boolean;
  location?: PhotoLocation;
  /**
   * The file has GPS fields but no usable position (empty, or zeroed to 0°, 0°): the location
   * was removed, typically by the Android photo picker.
   */
  locationRemoved?: boolean;
  /** Capture time, or the raw EXIF string when it can't be parsed. */
  takenAt?: CaptureTime | string;
  make?: string;
  model?: string;
  lens?: string;
  /** Real focal length, in mm. */
  focalLength?: number;
  /** 35 mm equivalent focal length, in mm. */
  focalLength35?: number;
  fNumber?: number;
  /** Exposure time in seconds. */
  exposureTime?: number;
  iso?: number;
  width?: number;
  height?: number;
  software?: string;
  /** Small JPEG preview embedded in the EXIF data, when there is one. */
  thumbnail?: Blob;
}

export type ReadResult = { ok: true; meta: PhotoMeta } | { ok: false };

// Only the formats and tag groups we use are bundled.
const reader = createReader({
  formats: [jpeg, png, heic, avif, webp, tiff],
  groups: [exif, gps, thumbnail],
});

type Tag = { value?: unknown; description?: unknown } | undefined;

function text(tag: Tag): string | undefined {
  const value = typeof tag?.description === "string" ? tag.description.trim() : "";
  return value || undefined;
}

/** A number, a [numerator, denominator] rational, or the first of a list of those. */
export function numberValue(tag: Tag): number | undefined {
  let value = tag?.value;
  if (Array.isArray(value) && Array.isArray(value[0])) value = value[0];
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
  if (Array.isArray(value) && value.length === 1 && typeof value[0] === "number") return value[0];
  if (Array.isArray(value) && value.length === 2) {
    const [num, den] = value as [unknown, unknown];
    if (typeof num === "number" && typeof den === "number" && den !== 0) return num / den;
  }
  return undefined;
}

/** IANA time zone at a point ("Europe/Paris"), from an offline map of the zones. */
export function timeZoneAt(latitude: number, longitude: number): string | undefined {
  try {
    return tzLookup(latitude, longitude);
  } catch {
    return undefined;
  }
}

const positive = (n: number | undefined) => (n !== undefined && n > 0 ? n : undefined);

export async function readPhoto(file: Blob): Promise<ReadResult> {
  let tags;
  try {
    tags = await reader.load(await file.arrayBuffer(), { expanded: true });
  } catch {
    return { ok: false };
  }
  const e = tags.exif ?? {};
  const { Latitude: latitude, Longitude: longitude, Altitude: altitude } = tags.gps ?? {};

  // 0°, 0° (open sea in the Gulf of Guinea) is what the Android photo picker leaves in place of the position.
  const zeroed = latitude === 0 && longitude === 0;
  let location: PhotoLocation | undefined;
  if (Number.isFinite(latitude) && Number.isFinite(longitude) && !zeroed) {
    const heading = numberValue(e.GPSImgDirection);
    location = {
      latitude: latitude!,
      longitude: longitude!,
      // GPSAltitude without GPSAltitudeRef (which ExifReader requires): assume above sea level, like most readers.
      altitude: Number.isFinite(altitude) ? altitude : numberValue(e.GPSAltitude),
      heading: heading !== undefined && heading >= 0 && heading <= 360 ? heading % 360 : undefined,
      headingRef:
        heading === undefined
          ? undefined
          : String((e.GPSImgDirectionRef?.value as string[] | undefined)?.[0]) === "M"
            ? "magnetic"
            : "true",
    };
  }

  const original = text(e.DateTimeOriginal);
  const rawDate = original ?? text(e.DateTime);
  const takenAt =
    rawDate &&
    (captureTime({
      dateTime: rawDate,
      offset: original ? text(e.OffsetTimeOriginal) : text(e.OffsetTime),
      gpsDate: text(e.GPSDateStamp),
      gpsTime: text(e.GPSTimeStamp),
      timeZone: location && timeZoneAt(location.latitude, location.longitude),
    }) ??
      rawDate);
  const thumb = tags.thumbnail;
  return {
    ok: true,
    meta: {
      hasExif: Object.keys(e).length > 0,
      location,
      locationRemoved: !location && (zeroed || "GPSLatitude" in e || "GPSLongitude" in e) ? true : undefined,
      takenAt: takenAt || undefined,
      make: text(e.Make),
      model: text(e.Model),
      lens: text(e.LensModel),
      focalLength: positive(numberValue(e.FocalLength)),
      focalLength35: positive(numberValue(e.FocalLengthIn35mmFilm)),
      fNumber: positive(numberValue(e.FNumber)),
      exposureTime: positive(numberValue(e.ExposureTime)),
      iso: positive(numberValue(e.ISOSpeedRatings)),
      width: positive(numberValue(e.PixelXDimension) ?? numberValue(e.ImageWidth)),
      height: positive(numberValue(e.PixelYDimension) ?? numberValue(e.ImageLength)),
      software: text(e.Software),
      thumbnail: thumb?.image ? new Blob([thumb.image as BlobPart], { type: "image/jpeg" }) : undefined,
    },
  };
}
