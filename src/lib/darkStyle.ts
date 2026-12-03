import type { StyleSpecification } from "maplibre-gl";

/**
 * Dark version of a light map style, made by recoloring it: OpenFreeMap's own dark style is a
 * minimal one (no points of interest, no 3D buildings), while its detailed "liberty" style only
 * exists in light colors. Lightness is inverted and hues are kept, so water stays blue, parks
 * green, and labels become light on dark halos.
 */

type Rgba = [r: number, g: number, b: number, a: number];
type Hsla = [h: number, s: number, l: number, a: number];

const NAMED: Record<string, Rgba> = {
  white: [255, 255, 255, 1],
  black: [0, 0, 0, 1],
};

/** "#fea", "#ffeeaa80", "rgb(1, 2, 3)", "rgba(…)", "hsl(35,8%,85%)", "hsla(…)" → HSLA (0-360, 0-1, 0-1, 0-1). */
export function parseColor(value: string): Hsla | undefined {
  const s = value.trim().toLowerCase();
  if (NAMED[s]) return rgbToHsl(NAMED[s]);
  const hex = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/.exec(s);
  if (hex) {
    let h = hex[1];
    if (h.length <= 4) h = [...h].map((c) => c + c).join("");
    const n = (i: number) => parseInt(h.slice(i, i + 2), 16);
    return rgbToHsl([n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1]);
  }
  const fn = /^(rgba?|hsla?)\(\s*([^)]*)\)$/.exec(s);
  if (!fn) return undefined;
  const parts = fn[2].split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3 || parts.length > 4) return undefined;
  const nums = parts.map((p) => parseFloat(p));
  if (nums.some(Number.isNaN)) return undefined;
  const alpha = parts[3] === undefined ? 1 : parts[3].endsWith("%") ? nums[3] / 100 : nums[3];
  if (fn[1].startsWith("rgb")) return rgbToHsl([nums[0], nums[1], nums[2], alpha]);
  return [nums[0], nums[1] / 100, nums[2] / 100, alpha];
}

function rgbToHsl([r, g, b, a]: Rgba): Hsla {
  const [rr, gg, bb] = [r / 255, g / 255, b / 255];
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l, a];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === rr ? ((gg - bb) / d) % 6 : max === gg ? (bb - rr) / d + 2 : (rr - gg) / d + 4;
  return [(h * 60 + 360) % 360, s, l, a];
}

const round = (n: number, digits = 0) => Math.round(n * 10 ** digits) / 10 ** digits;

type Recolor = (hsla: Hsla) => Hsla;

/** Areas and labels: light colors become dark and dark ones light; hue kept, saturation toned down. */
const invert: Recolor = ([h, s, l, a]) => [h, s * 0.45, 0.09 + 0.8 * (1 - l), a];

/** Labels: same, but kept bright enough to read on the dark map. */
const invertText: Recolor = ([h, s, l, a]) => [h, s * 0.45, 0.35 + 0.6 * (1 - l), a];

/**
 * Roads: they are lighter than the land in light mode and stay so, as dimmer greys
 * (casings remain darker than the road they surround).
 */
const dimRoad: Recolor = ([h, s, l, a]) => [h, s * 0.4, 0.1 + 0.32 * l, a];

export function recolor(value: string, fn: Recolor = invert): string {
  const hsla = parseColor(value);
  if (!hsla) return value;
  const [h, s, l, a] = fn(hsla);
  return `hsla(${round(h)},${round(s * 100)}%,${round(l * 100)}%,${round(a, 3)})`;
}

/** Recolors every color in a paint value, including inside expressions. */
function recolorValue(value: unknown, fn: Recolor): unknown {
  if (typeof value === "string") return recolor(value, fn);
  if (Array.isArray(value)) return value.map((v) => recolorValue(v, fn));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, recolorValue(v, fn)]));
  }
  return value;
}

export function darkenStyle(style: StyleSpecification): StyleSpecification {
  return {
    ...style,
    layers: style.layers.map((layer) => {
      const paint: Record<string, unknown> = { ...(layer as { paint?: Record<string, unknown> }).paint };
      const road = layer.type === "line" && (layer as { "source-layer"?: string })["source-layer"] === "transportation";
      for (const [key, value] of Object.entries(paint)) {
        if (key.endsWith("-color")) {
          paint[key] = recolorValue(value, road ? dimRoad : key === "text-color" ? invertText : invert);
        }
      }
      // Images can't be recolored: dim the shaded relief and the patterns (wetlands, squares).
      if (layer.type === "raster") Object.assign(paint, { "raster-brightness-max": 0.35, "raster-saturation": -0.3 });
      if (layer.type === "fill" && "fill-pattern" in paint) paint["fill-opacity"] = 0.15;
      return { ...layer, paint } as typeof layer;
    }),
  };
}
