import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { parseExifDate, readPhotoLocation } from "./exif";
import { isSupportedImage } from "./files";

const fixture = async (name: string) => new Blob([await readFile(`tests/fixtures/${name}`)]);

describe("readPhotoLocation", () => {
  it("reads coordinates, altitude, date and camera", async () => {
    const result = await readPhotoLocation(await fixture("paris.jpg"));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { location } = result;
    expect(location.latitude).toBeCloseTo(48.8584, 4);
    expect(location.longitude).toBeCloseTo(2.2945, 4);
    expect(location.altitude).toBe(35);
    expect(location.takenAt).toEqual(new Date(2024, 6, 14, 15, 30, 0));
    expect(location.make).toBe("Apple");
    expect(location.model).toBe("iPhone 15");
  });

  it("handles southern/western hemispheres and altitude below sea level", async () => {
    const result = await readPhotoLocation(await fixture("rio.jpg"));
    expect(result.ok && result.location).toMatchObject({ altitude: -12 });
    if (!result.ok) return;
    expect(result.location.latitude).toBeCloseTo(-22.9519, 4);
    expect(result.location.longitude).toBeCloseTo(-43.2105, 4);
  });

  it("reads the altitude when GPSAltitudeRef is missing", async () => {
    const result = await readPhotoLocation(await fixture("no-altitude-ref.jpg"));
    expect(result.ok && result.location.altitude).toBe(35);
  });

  it("reports a photo without GPS data", async () => {
    expect(await readPhotoLocation(await fixture("no-gps.jpg"))).toEqual({ ok: false, error: "errNoGps" });
  });

  it("reports a file that is not an image", async () => {
    expect(await readPhotoLocation(await fixture("not-an-image.jpg"))).toEqual({ ok: false, error: "errRead" });
  });
});

describe("parseExifDate", () => {
  it("parses local time", () => {
    expect(parseExifDate("2024:07:14 15:30:00")).toEqual(new Date(2024, 6, 14, 15, 30, 0));
  });
  it("uses the offset when present", () => {
    expect(parseExifDate("2024:07:14 15:30:00", "+02:00")?.toISOString()).toBe("2024-07-14T13:30:00.000Z");
  });
  it("rejects garbage", () => {
    expect(parseExifDate("0000:00:00 00:00:00")).toBeUndefined();
    expect(parseExifDate("unknown")).toBeUndefined();
  });
});

describe("isSupportedImage", () => {
  it("accepts HEIC with an empty MIME type", () => {
    expect(isSupportedImage(new File([], "IMG_0001.HEIC", { type: "" }))).toBe(true);
  });
  it("rejects other files", () => {
    expect(isSupportedImage(new File([], "notes.txt", { type: "text/plain" }))).toBe(false);
  });
});
