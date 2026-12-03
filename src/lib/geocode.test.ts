import { describe, expect, it } from "vitest";
import { toAddress } from "./geocode";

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
