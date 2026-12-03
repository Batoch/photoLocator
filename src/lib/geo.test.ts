import { describe, expect, it } from "vitest";
import { buildShareUrl, compassIndex, formatDecimal, formatDMS, mapLinks, parseShareHash } from "./geo";

const paris = { latitude: 48.8584, longitude: 2.2945 };
const rio = { latitude: -22.9519, longitude: -43.2105 };

describe("formatting", () => {
  it("decimal", () => {
    expect(formatDecimal(paris)).toBe("48.858400, 2.294500");
  });
  it("degrees, minutes, seconds with hemispheres", () => {
    expect(formatDMS(paris)).toBe(`48°51'30.2"N 2°17'40.2"E`);
    expect(formatDMS(rio)).toBe(`22°57'6.8"S 43°12'37.8"W`);
  });
  it("carries rounded seconds over", () => {
    expect(formatDMS({ latitude: 10.99999999, longitude: 0 })).toBe(`11°0'0.0"N 0°0'0.0"E`);
  });
  it("compass", () => {
    expect([0, 44, 46, 180, 225.5, 337, 359].map(compassIndex)).toEqual([0, 1, 1, 4, 5, 7, 0]);
  });
});

describe("links", () => {
  it("map services", () => {
    const links = mapLinks(paris);
    expect(links.google).toBe("https://www.google.com/maps/search/?api=1&query=48.858400,2.294500");
    expect(links.apple).toContain("ll=48.858400,2.294500");
    expect(links.osm).toContain("mlat=48.858400&mlon=2.294500");
  });

  it("share link round-trip", () => {
    const url = buildShareUrl(rio, "https://photolocator.batoch.fr/?lang=fr#old");
    expect(url).toBe("https://photolocator.batoch.fr/?lang=fr#lat=-22.951900&lon=-43.210500");
    expect(parseShareHash(new URL(url).hash)).toEqual({ latitude: -22.9519, longitude: -43.2105 });
  });

  it("rejects invalid share links", () => {
    expect(parseShareHash("")).toBeNull();
    expect(parseShareHash("#lat=91&lon=0")).toBeNull();
    expect(parseShareHash("#lat=abc&lon=2")).toBeNull();
    expect(parseShareHash("#lat=&lon=")).toBeNull();
  });
});
