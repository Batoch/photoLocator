import exifr from "exifr";

export interface PhotoLocation {
  latitude: number;
  longitude: number;
  altitude?: number;
  /** Capture date: a Date when exifr could parse it, the raw string otherwise. */
  takenAt?: Date | string;
  make?: string;
  model?: string;
}

export type ReadResult = { ok: true; location: PhotoLocation } | { ok: false; error: "errNoGps" | "errRead" };

/** Browsers often report an empty MIME type for HEIC/HEIF (and sometimes TIFF). */
export function isSupportedImage(file: File): boolean {
  return file.type.startsWith("image/") || /\.(hei[cf]|tiff?)$/i.test(file.name);
}

export async function readPhotoLocation(file: File): Promise<ReadResult> {
  try {
    const data = await exifr.parse(file, { gps: true, exif: true, ifd0: true } as never);
    if (!data || data.latitude === undefined || data.longitude === undefined) {
      return { ok: false, error: "errNoGps" };
    }
    const takenAt = data.DateTimeOriginal;
    return {
      ok: true,
      location: {
        latitude: data.latitude,
        longitude: data.longitude,
        altitude: data.GPSAltitude,
        takenAt: takenAt instanceof Date || typeof takenAt === "string" ? takenAt : undefined,
        make: data.Make,
        model: data.Model,
      },
    };
  } catch {
    return { ok: false, error: "errRead" };
  }
}
