import { describe, expect, it } from "vitest";
import { fixture } from "@/test/fixtures";
import { readPhoto } from "./exif";
import { stripGpsFromJpeg, strippedName } from "./stripGps";

const hex = (a: Uint8Array) => Buffer.from(a).toString("hex");

async function strip(name: string) {
  const out = stripGpsFromJpeg(await (await fixture(name)).arrayBuffer());
  if (!out) throw new Error("not a JPEG");
  return new Blob([out]);
}

describe("stripGpsFromJpeg", () => {
  it("removes the location and keeps the rest", async () => {
    const before = await readPhoto(await fixture("seoul.jpg"));
    const after = await readPhoto(await strip("seoul.jpg"));
    expect(before.ok && before.meta.location).toBeTruthy();
    expect(after.ok).toBe(true);
    if (!after.ok || !before.ok) return;
    expect(after.meta.location).toBeUndefined();
    expect(after.meta.make).toBe("Apple");
    // Same clock time and moment (from the offset); the time zone came from the removed location.
    expect(after.meta.takenAt).toMatchObject({
      wall: new Date("2025-04-05T10:15:30Z"),
      instant: new Date("2025-04-05T01:15:30Z"),
      offsetMinutes: 540,
    });
    expect(before.meta.takenAt).toMatchObject({ instant: new Date("2025-04-05T01:15:30Z") });
    expect(after.meta.lens).toBe(before.meta.lens);
    expect(after.meta.thumbnail?.size).toBe(before.meta.thumbnail?.size);
  });

  it("leaves no GPS bytes behind", async () => {
    const original = new Uint8Array(await (await fixture("seoul.jpg")).arrayBuffer());
    const stripped = new Uint8Array(await (await strip("seoul.jpg")).arrayBuffer());
    expect(stripped.length).toBe(original.length);
    // The latitude rational 37°34'46.56" is stored as 37/1, 34/1, 4656/100 (big- or little-endian).
    const latDegrees = hex(new Uint8Array([0, 0, 0, 37, 0, 0, 0, 1]));
    const latDegreesLE = hex(new Uint8Array([37, 0, 0, 0, 1, 0, 0, 0]));
    expect(hex(original).includes(latDegrees) || hex(original).includes(latDegreesLE)).toBe(true);
    expect(hex(stripped).includes(latDegrees) || hex(stripped).includes(latDegreesLE)).toBe(false);
  });

  it("is a no-op on a JPEG without GPS", async () => {
    const original = new Uint8Array(await (await fixture("exif-no-gps.jpg")).arrayBuffer());
    expect(new Uint8Array(await (await strip("exif-no-gps.jpg")).arrayBuffer())).toEqual(original);
  });

  it("refuses non-JPEG files", async () => {
    expect(stripGpsFromJpeg(await (await fixture("seoul.heic")).arrayBuffer())).toBeNull();
  });
});

describe("strippedName", () => {
  it("adds a suffix", () => {
    expect(strippedName("IMG_1.JPG")).toBe("IMG_1-no-gps.JPG");
    expect(strippedName("IMG_1.HEIC", ".jpg")).toBe("IMG_1-no-gps.jpg");
  });
});
