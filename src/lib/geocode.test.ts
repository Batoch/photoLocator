import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetGeocoder, reverseGeocode, toAddress } from "./geocode";

describe("toAddress", () => {
  it("builds a short label from the city and country", () => {
    expect(
      toAddress({
        display_name: "Avenue Gustave Eiffel, Paris, Île-de-France, France",
        address: { road: "Avenue Gustave Eiffel", city: "Paris", country: "France" },
      }),
    ).toEqual({ label: "Paris, France", full: "Avenue Gustave Eiffel, Paris, Île-de-France, France" });
  });
  it("falls back to villages, then to the full name", () => {
    expect(toAddress({ display_name: "x", address: { village: "Giverny", country: "France" } })?.label).toBe(
      "Giverny, France",
    );
    expect(toAddress({ display_name: "Atlantic Ocean", address: {} })?.label).toBe("Atlantic Ocean");
  });
  it("returns null for errors (e.g. the middle of the ocean)", () => {
    expect(toAddress({ error: "Unable to geocode" })).toBeNull();
  });
});

describe("reverseGeocode queue", () => {
  let requested: string[];

  beforeEach(() => {
    vi.useFakeTimers();
    resetGeocoder();
    requested = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: URL) => {
        const lat = url.searchParams.get("lat")!;
        requested.push(`${lat} ${url.searchParams.get("accept-language")}`);
        return Response.json({ display_name: `place ${lat}`, address: {} });
      }),
    );
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("sends one request per second, higher priority first, and caches the answers", async () => {
    const a = reverseGeocode(1, 0, "en");
    const b = reverseGeocode(2, 0, "en");
    const c = reverseGeocode(3, 0, "en", { priority: 1 });
    await vi.advanceTimersByTimeAsync(0);
    expect(requested).toEqual(["3.000000 en"]);
    await vi.advanceTimersByTimeAsync(1100);
    expect(requested).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(1100);
    expect(requested).toEqual(["3.000000 en", "1.000000 en", "2.000000 en"]);
    expect((await a)?.label).toBe("place 1.000000");
    expect((await b)?.label).toBe("place 2.000000");
    expect((await c)?.label).toBe("place 3.000000");

    await expect(reverseGeocode(1, 0, "en")).resolves.toMatchObject({ label: "place 1.000000" });
    await vi.advanceTimersByTimeAsync(5000);
    expect(requested).toHaveLength(3);
  });

  it("lets a request made while waiting jump the queue", async () => {
    void reverseGeocode(1, 0, "en");
    void reverseGeocode(2, 0, "en");
    await vi.advanceTimersByTimeAsync(500);
    void reverseGeocode(3, 0, "en", { priority: 1 });
    await vi.advanceTimersByTimeAsync(2000);
    expect(requested).toEqual(["1.000000 en", "3.000000 en", "2.000000 en"]);
  });

  it("drops aborted requests nobody else waits for", async () => {
    const stale = new AbortController();
    const shared = new AbortController();
    void reverseGeocode(1, 0, "en");
    const dropped = reverseGeocode(2, 0, "en", { signal: stale.signal });
    const kept = reverseGeocode(3, 0, "en", { signal: shared.signal });
    void reverseGeocode(3, 0, "en");
    stale.abort();
    shared.abort();
    await expect(dropped).rejects.toMatchObject({ name: "AbortError" });
    await expect(kept).rejects.toMatchObject({ name: "AbortError" });
    await vi.advanceTimersByTimeAsync(3000);
    expect(requested).toEqual(["1.000000 en", "3.000000 en"]);
  });
});
