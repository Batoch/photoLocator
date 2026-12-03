import { describe, expect, it } from "vitest";
import { formatAperture, formatBytes, formatDimensions, formatExposure } from "./format";

const n = (v: number) => new Intl.NumberFormat("en-US").format(v);

describe("format", () => {
  it("exposure", () => {
    expect(formatExposure(1 / 120, n)).toBe("1/120 s");
    expect(formatExposure(1 / 8000, n)).toBe("1/8000 s");
    expect(formatExposure(2.5, n)).toBe("2.5 s");
  });
  it("aperture", () => {
    expect(formatAperture(1.78)).toBe("f/1.8");
    expect(formatAperture(8)).toBe("f/8");
  });
  it("dimensions", () => {
    expect(formatDimensions(4032, 3024, n)).toBe("4,032 × 3,024 (12.2 MP)");
  });
  it("bytes", () => {
    expect(formatBytes(512, "en-US")).toBe("512 byte");
    expect(formatBytes(2_400_000, "en-US")).toBe("2.4 MB");
    expect(formatBytes(2_400_000, "fr-FR")).toMatch(/^2,4\s?Mo$/);
  });
});
