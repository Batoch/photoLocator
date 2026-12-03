import { describe, expect, it } from "vitest";
import {
  captureTime,
  formatCaptureTime,
  parseOffset,
  parseWallClock,
  sortTime,
  wallToInstant,
  zoneOffset,
} from "./captureTime";

describe("parseWallClock", () => {
  it("reads the clock fields", () => {
    expect(parseWallClock("2024:07:14 15:30:00")).toEqual(new Date("2024-07-14T15:30:00Z"));
    expect(parseWallClock(" 2024-07-14T15:30:05 ")).toEqual(new Date("2024-07-14T15:30:05Z"));
  });
  it("rejects garbage", () => {
    expect(parseWallClock("0000:00:00 00:00:00")).toBeUndefined();
    expect(parseWallClock("2024:02:31 10:00:00")).toBeUndefined();
    expect(parseWallClock("unknown")).toBeUndefined();
  });
});

describe("parseOffset", () => {
  it("reads ±HH:MM", () => {
    expect(parseOffset("+09:00")).toBe(540);
    expect(parseOffset("-05:30")).toBe(-330);
    expect(parseOffset("+0545")).toBe(345);
    expect(parseOffset("Z")).toBe(0);
  });
  it("rejects garbage", () => {
    expect(parseOffset("   :  ")).toBeUndefined();
    expect(parseOffset("+25:00")).toBeUndefined();
    expect(parseOffset(undefined)).toBeUndefined();
  });
});

const at = (wall: string, tz: string) => wallToInstant(new Date(`${wall}Z`), tz).toISOString();

describe("time zones", () => {
  it("gives the offset of a zone, with daylight saving time", () => {
    expect(zoneOffset(new Date("2024-07-14T12:00:00Z"), "Europe/Paris")).toBe(120);
    expect(zoneOffset(new Date("2024-01-14T12:00:00Z"), "Europe/Paris")).toBe(60);
    expect(zoneOffset(new Date("2024-01-14T12:00:00Z"), "Asia/Kathmandu")).toBe(345);
  });
  it("turns a clock time of a zone into a moment, around DST changes too", () => {
    expect(at("2024-07-14T15:30:00", "Europe/Paris")).toBe("2024-07-14T13:30:00.000Z");
    expect(at("2024-03-31T01:30:00", "Europe/Paris")).toBe("2024-03-31T00:30:00.000Z");
    expect(at("2024-03-31T03:30:00", "Europe/Paris")).toBe("2024-03-31T01:30:00.000Z");
    expect(at("2024-11-03T12:00:00", "America/New_York")).toBe("2024-11-03T17:00:00.000Z");
  });
});

describe("captureTime", () => {
  const dateTime = "2024:07:14 15:30:00";
  it("prefers the offset saved in the file", () => {
    const t = captureTime({ dateTime, offset: "+09:00", timeZone: "Europe/Paris" });
    expect(t?.instant).toEqual(new Date("2024-07-14T06:30:00Z"));
    expect(t?.timeZone).toBe("Europe/Paris");
  });
  it("then the time zone of the place, with its summer time", () => {
    expect(captureTime({ dateTime, timeZone: "Europe/Paris" })?.instant).toEqual(new Date("2024-07-14T13:30:00Z"));
    expect(captureTime({ dateTime: "2024:01:14 15:30:00", timeZone: "Europe/Paris" })?.instant).toEqual(
      new Date("2024-01-14T14:30:00Z"),
    );
    expect(captureTime({ dateTime: "2024:01:14 15:30:00", timeZone: "Australia/Sydney" })?.instant).toEqual(
      new Date("2024-01-14T04:30:00Z"),
    );
  });
  it("rather than a GPS time, which can be an older fix", () => {
    const t = captureTime({ dateTime, gpsDate: "2024:07:14", gpsTime: "12:30:00", timeZone: "Europe/Paris" });
    expect(t?.instant).toEqual(new Date("2024-07-14T13:30:00Z"));
  });
  it("then the GPS time, rounded to a quarter of an hour", () => {
    const t = captureTime({ dateTime, gpsDate: "2024:07:14", gpsTime: "13:29:41" });
    expect(t).toEqual({
      wall: new Date("2024-07-14T15:30:00Z"),
      instant: new Date("2024-07-14T13:30:00Z"),
      offsetMinutes: 120,
    });
  });
  it("ignores a GPS time too far from the clock", () => {
    expect(captureTime({ dateTime, gpsDate: "2024:07:16", gpsTime: "13:30:00" })?.instant).toBeUndefined();
  });
  it("sorts by moment, or by clock time when unknown", () => {
    expect(sortTime(captureTime({ dateTime, offset: "+02:00" })!)).toBe(Date.parse("2024-07-14T13:30:00Z"));
    expect(sortTime(captureTime({ dateTime })!)).toBe(Date.parse("2024-07-14T15:30:00Z"));
  });
  it("returns undefined for an unreadable date", () => {
    expect(captureTime({ dateTime: "0000:00:00 00:00:00" })).toBeUndefined();
  });
});

describe("formatCaptureTime", () => {
  const paris = captureTime({ dateTime: "2024:07:14 15:30:00", timeZone: "Europe/Paris" })!;
  it("shows the time of the place and the time on this device", () => {
    expect(formatCaptureTime(paris, "fr-FR", "Asia/Seoul")).toEqual({
      place: "14 juillet 2024 à 15:30 UTC+2",
      yours: "22:30 UTC+9",
    });
    expect(formatCaptureTime(paris, "en-US", "America/New_York")).toEqual({
      place: "July 14, 2024 at 03:30 PM GMT+2",
      yours: "09:30 AM GMT-4",
    });
  });
  it("adds the date when it differs on this device", () => {
    const late = captureTime({ dateTime: "2024:12:31 23:30:00", timeZone: "Europe/Paris" })!;
    expect(formatCaptureTime(late, "fr-FR", "Asia/Seoul").yours).toBe("1 janvier 2025 à 07:30 UTC+9");
    expect(formatCaptureTime(paris, "ko-KR", "Asia/Seoul").yours).toBe("오후 10:30 GMT+9");
    expect(formatCaptureTime(paris, "en-US", "Pacific/Auckland").yours).toBe("July 15 at 01:30 AM GMT+12");
  });
  it("leaves out this device's time when it is the same", () => {
    expect(formatCaptureTime(paris, "fr-FR", "Europe/Berlin")).toEqual({ place: "14 juillet 2024 à 15:30 UTC+2" });
  });
  it("shows the offset when only the offset is known", () => {
    const t = captureTime({ dateTime: "2024:07:14 15:30:00", offset: "-03:30" })!;
    expect(formatCaptureTime(t, "en-US", "UTC")).toEqual({
      place: "July 14, 2024 at 03:30 PM UTC−3:30",
      yours: "07:00 PM GMT+0",
    });
  });
  it("shows the camera clock alone when nothing else is known", () => {
    const t = captureTime({ dateTime: "2024:07:14 15:30:00" })!;
    expect(formatCaptureTime(t, "en-US", "Asia/Seoul")).toEqual({ place: "July 14, 2024 at 03:30 PM" });
  });
});
