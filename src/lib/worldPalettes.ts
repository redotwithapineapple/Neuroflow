import { lerpRgb, type RgbTuple } from "./colorHarmony";
import type { SceneRenderContext } from "./scenePrimitives";

type SceneRig = SceneRenderContext["rig"];

interface NaturalPalette {
  bg: RgbTuple;
  shadow: RgbTuple;
  key: RgbTuple;
  weather: RgbTuple;
  bokeh: RgbTuple;
  dust: RgbTuple;
}

/**
 * Signature environmental palettes. In "World Natural Lighting" mode each world keeps its own
 * warm/cool vibe; the active theme only tints ~15% and still fully drives orb / waves / rims / pills.
 */
const PALETTES: Record<string, NaturalPalette> = {
  "midnight-library": {
    bg: [44, 32, 40],
    shadow: [92, 60, 44],
    key: [255, 184, 84],
    weather: [132, 184, 240],
    bokeh: [255, 206, 130],
    dust: [255, 226, 176]
  },
  "velvet-study": {
    bg: [58, 22, 38],
    shadow: [116, 44, 58],
    key: [255, 196, 96],
    weather: [122, 168, 232],
    bokeh: [255, 170, 120],
    dust: [255, 214, 170]
  },
  "glass-observatory": {
    bg: [6, 14, 44],
    shadow: [34, 58, 118],
    key: [255, 222, 160],
    weather: [200, 226, 255],
    bokeh: [150, 200, 255],
    dust: [190, 215, 255]
  },
  "rainy-jazz-cafe": {
    bg: [36, 16, 24],
    shadow: [84, 40, 34],
    key: [255, 168, 64],
    weather: [126, 176, 240],
    bokeh: [255, 120, 96],
    dust: [255, 206, 150]
  }
};

const NATURAL_AMOUNT = 0.86;

const cache = new Map<string, SceneRig>();

/** Returns a world-natural rig (theme keeps orb/rim/glass/text), or null if the world has no palette. */
export function applyNaturalPalette(worldId: string, base: SceneRig): { rig: SceneRig; amount: number } | null {
  const p = PALETTES[worldId];
  if (!p) return null;
  let out = cache.get(worldId);
  if (!out) {
    out = { ...base };
    cache.set(worldId, out);
  }
  const a = NATURAL_AMOUNT;
  out.orbCore = base.orbCore;
  out.orbMid = base.orbMid;
  out.orbEdge = base.orbEdge;
  out.glassTint = base.glassTint;
  out.rimGlow = base.rimGlow;
  out.textGlow = base.textGlow;
  out.bgBase = lerpRgb(base.bgBase, p.bg, a);
  out.sceneAmbientShadow = lerpRgb(base.sceneAmbientShadow, p.shadow, a);
  out.sceneKeyLight = lerpRgb(base.sceneKeyLight, p.key, a);
  out.weather = lerpRgb(base.weather, p.weather, a);
  out.bokeh = lerpRgb(base.bokeh, p.bokeh, a);
  out.dust = lerpRgb(base.dust, p.dust, a);
  return { rig: out, amount: a };
}
