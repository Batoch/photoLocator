import { describe, expect, it } from "vitest";
import { parseExifDate, readPhoto, type PhotoMeta } from "./exif";
import { isSupportedImage } from "./files";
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
    expect(m.takenAt).toEqual(new Date(2024, 6, 14, 15, 30, 0));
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
    expect(m.takenAt).toEqual(new Date("2025-04-05T01:15:30.000Z"));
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

  it("fails on a file that is not an image", async () => {
    expect(await readPhoto(await fixture("not-an-image.jpg"))).toEqual({ ok: false });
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
