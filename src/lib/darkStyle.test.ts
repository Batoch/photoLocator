import { describe, expect, it } from "vitest";
import type { StyleSpecification } from "maplibre-gl";
import { darkenStyle, parseColor, recolor } from "./darkStyle";

describe("parseColor", () => {
  it("reads hex, rgb and hsl colors", () => {
    expect(parseColor("#fff")).toEqual([0, 0, 1, 1]);
    expect(parseColor("#ff000080")).toEqual([0, 1, 0.5, 128 / 255]);
    expect(parseColor("rgba(0, 0, 255, 0.5)")).toEqual([240, 1, 0.5, 0.5]);
    expect(parseColor("hsl(35,8%,85%)")).toEqual([35, 0.08, 0.85, 1]);
    expect(parseColor("black")).toEqual([0, 0, 0, 1]);
  });
  it("ignores anything else", () => {
    expect(parseColor("interpolate")).toBeUndefined();
    expect(parseColor("#ggg")).toBeUndefined();
    expect(parseColor("rgb(1,2)")).toBeUndefined();
  });
});

describe("recolor", () => {
  it("turns light colors dark and dark ones light, keeping hue and alpha", () => {
    expect(recolor("#ffffff")).toBe("hsla(0,0%,9%,1)");
    expect(recolor("hsla(210,100%,80%,0.5)")).toBe("hsla(210,45%,25%,0.5)");
    expect(recolor("#000")).toBe("hsla(0,0%,89%,1)");
  });
  it("leaves non-colors alone", () => {
    expect(recolor("zoom")).toBe("zoom");
  });
});

describe("darkenStyle", () => {
  const style = {
    version: 8,
    sources: {},
    layers: [
      { id: "background", type: "background", paint: { "background-color": "#f8f4f0" } },
      {
        id: "water",
        type: "fill",
        source: "omt",
        "source-layer": "water",
        paint: { "fill-color": ["interpolate", ["linear"], ["zoom"], 5, "#fff", 10, "rgb(158,189,255)"] },
      },
      { id: "road", type: "line", source: "omt", "source-layer": "transportation", paint: { "line-color": "#fff" } },
      { id: "label", type: "symbol", source: "omt", "source-layer": "place", paint: { "text-color": "#333" } },
      { id: "wetland", type: "fill", source: "omt", "source-layer": "landcover", paint: { "fill-pattern": "x" } },
      { id: "relief", type: "raster", source: "relief" },
      { id: "buildings", type: "fill-extrusion", source: "omt", "source-layer": "building" },
    ],
  } as StyleSpecification;
  const dark = darkenStyle(style);
  const paint = (id: string) => (dark.layers.find((l) => l.id === id) as { paint: Record<string, unknown> }).paint;

  it("keeps every layer (points of interest, 3D buildings...)", () => {
    expect(dark.layers.map((l) => l.id)).toEqual(style.layers.map((l) => l.id));
  });
  it("recolors colors, inside expressions too", () => {
    expect(paint("background")["background-color"]).toBe("hsla(30,16%,12%,1)");
    expect(paint("water")["fill-color"]).toEqual([
      "interpolate",
      ["linear"],
      ["zoom"],
      5,
      "hsla(0,0%,9%,1)",
      10,
      "hsla(221,45%,24%,1)",
    ]);
  });
  it("keeps roads lighter than the land and labels readable", () => {
    expect(paint("road")["line-color"]).toBe("hsla(0,0%,42%,1)");
    expect(paint("label")["text-color"]).toBe("hsla(0,0%,83%,1)");
  });
  it("dims images", () => {
    expect(paint("wetland")["fill-opacity"]).toBe(0.15);
    expect(paint("relief")["raster-brightness-max"]).toBe(0.35);
  });
  it("does not modify the original style", () => {
    expect((style.layers[0] as { paint: Record<string, unknown> }).paint["background-color"]).toBe("#f8f4f0");
  });
});
