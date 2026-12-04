import { describe, expect, it } from "vitest";
import { readPhoto, timeZoneAt, type PhotoMeta } from "./exif";
import { acceptFor, isSupportedImage } from "./files";
import { fixture } from "@/test/fixtures";

async function meta(name: string): Promise<PhotoMeta> {
  const result = await readPhoto(await fixture(name));
  if (!result.ok) throw new Error(`${name} could not be read`);
  return result.meta;
}

describe("readPhoto", () => {
  it("reads coordinates, altitude, date and camera", async () => {
    const m = await meta("paris.jpg");
    expect(m.hasExif).toBe(true);
    expect(m.location?.latitude).toBeCloseTo(48.8584, 4);
    expect(m.location?.longitude).toBeCloseTo(2.2945, 4);
    expect(m.location?.altitude).toBe(35);
    expect(m.location?.heading).toBeUndefined();
    // No offset in the file: the time zone of the place (Paris, summer time).
    expect(m.takenAt).toMatchObject({ timeZone: "Europe/Paris", instant: new Date("2024-07-14T13:30:00Z") });
    expect(m.make).toBe("Apple");
    expect(m.model).toBe("iPhone 15");
  });

  it("handles southern/western hemispheres and altitude below sea level", async () => {
    const m = await meta("rio.jpg");
    expect(m.location?.latitude).toBeCloseTo(-22.9519, 4);
    expect(m.location?.longitude).toBeCloseTo(-43.2105, 4);
    expect(m.location?.altitude).toBe(-12);
  });

  it("reads the altitude when GPSAltitudeRef is missing", async () => {
    expect((await meta("no-altitude-ref.jpg")).location?.altitude).toBe(35);
  });

  it("reads direction, technical details and the embedded thumbnail", async () => {
    const m = await meta("seoul.jpg");
    expect(m.location).toMatchObject({ heading: 225.5, headingRef: "true", altitude: 42 });
    // OffsetTimeOriginal "+09:00".
    expect(m.takenAt).toMatchObject({ timeZone: "Asia/Seoul", instant: new Date("2025-04-05T01:15:30.000Z") });
    expect(m).toMatchObject({
      lens: "iPhone 15 Pro back triple camera 6.765mm f/1.78",
      focalLength: 6.765,
      focalLength35: 24,
      fNumber: 1.78,
      exposureTime: 1 / 120,
      iso: 50,
      width: 96,
      height: 64,
      software: "17.5",
    });
    expect(m.thumbnail?.type).toBe("image/jpeg");
    expect(m.thumbnail?.size).toBeGreaterThan(100);
  });

  it("reads HEIC files", async () => {
    const m = await meta("seoul.heic");
    expect(m.location?.latitude).toBeCloseTo(37.5796, 4);
    expect(m.location?.heading).toBe(225.5);
  });

  it("distinguishes 'EXIF without GPS' from 'no EXIF at all'", async () => {
    const withExif = await meta("exif-no-gps.jpg");
    expect(withExif).toMatchObject({ hasExif: true, make: "Canon", location: undefined });
    const without = await meta("no-gps.jpg");
    expect(without).toMatchObject({ hasExif: false, location: undefined });
  });

  it("treats a position zeroed by the Android photo picker as removed", async () => {
    const m = await meta("android-picker.jpg");
    expect(m).toMatchObject({ hasExif: true, make: "samsung", location: undefined, locationRemoved: true });
    expect((await meta("exif-no-gps.jpg")).locationRemoved).toBeUndefined();
    expect((await meta("paris.jpg")).locationRemoved).toBeUndefined();
  });

  it("fails on a file that is not an image", async () => {
    expect(await readPhoto(await fixture("not-an-image.jpg"))).toEqual({ ok: false });
  });
});

describe("capture time", () => {
  it("uses the time zone of the place when there is no offset", async () => {
    // Clock 2024-12-31 23:30:00 in New York (UTC−5 in winter), as the GPS fix (04:29:58 UTC) agrees.
    const m = await meta("new-york.jpg");
    expect(m.takenAt).toMatchObject({ timeZone: "America/New_York", instant: new Date("2025-01-01T04:30:00Z") });
  });
  it("keeps the camera clock without location or offset", async () => {
    const m = await meta("exif-no-gps.jpg");
    expect(m.takenAt).toEqual({ wall: new Date("2023-01-02T03:04:05Z") });
  });
  it("finds the time zone of a place", () => {
    expect(timeZoneAt(48.8584, 2.2945)).toBe("Europe/Paris");
    expect(timeZoneAt(37.5796, 126.977)).toBe("Asia/Seoul");
    expect(timeZoneAt(200, 0)).toBeUndefined();
  });
});

describe("acceptFor", () => {
  it("adds a non-image type on Android, so Chrome doesn't open the photo picker that removes the location", () => {
    expect(acceptFor(false)).toBe(".jpg,.jpeg,.png,.heic,.heif,.avif,.webp,.tif,.tiff");
    expect(acceptFor(true)).toBe(".jpg,.jpeg,.png,.heic,.heif,.avif,.webp,.tif,.tiff,application/octet-stream");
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
