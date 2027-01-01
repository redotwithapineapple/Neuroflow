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
  },
  "brutalist-quiet": {
    bg: [24, 26, 30],
    shadow: [74, 80, 88],
    key: [226, 232, 238],
    weather: [150, 170, 190],
    bokeh: [196, 208, 220],
    dust: [214, 222, 230]
  },
  "archival-reading": {
    bg: [36, 32, 22],
    shadow: [96, 84, 54],
    key: [255, 214, 140],
    weather: [176, 190, 210],
    bokeh: [232, 196, 132],
    dust: [236, 220, 178]
  },
  "late-lab": {
    bg: [6, 24, 32],
    shadow: [22, 72, 86],
    key: [152, 255, 236],
    weather: [72, 170, 200],
    bokeh: [90, 220, 235],
    dust: [170, 232, 240]
  },
  "kyoto-rain": {
    bg: [12, 32, 30],
    shadow: [34, 78, 66],
    key: [255, 190, 120],
    weather: [126, 196, 168],
    bokeh: [255, 176, 104],
    dust: [176, 214, 198]
  },
  "tin-roof-downpour": {
    bg: [16, 22, 32],
    shadow: [52, 66, 88],
    key: [255, 200, 128],
    weather: [132, 166, 206],
    bokeh: [255, 184, 110],
    dust: [190, 208, 226]
  },
  "train-window-rain": {
    bg: [14, 20, 44],
    shadow: [40, 58, 112],
    key: [255, 196, 120],
    weather: [120, 160, 220],
    bokeh: [255, 170, 96],
    dust: [178, 200, 236]
  },
  "coastal-storm": {
    bg: [14, 20, 24],
    shadow: [46, 62, 72],
    key: [200, 220, 230],
    weather: [120, 150, 170],
    bokeh: [140, 190, 214],
    dust: [180, 204, 216]
  },
  "greenhouse-drizzle": {
    bg: [8, 30, 22],
    shadow: [30, 80, 54],
    key: [255, 224, 150],
    weather: [150, 210, 180],
    bokeh: [120, 230, 170],
    dust: [200, 232, 200]
  },
  "alleyway-neon-rain": {
    bg: [26, 8, 34],
    shadow: [78, 26, 86],
    key: [255, 120, 196],
    weather: [120, 90, 220],
    bokeh: [255, 84, 168],
    dust: [230, 170, 236]
  },
  "driftwood-shore": {
    bg: [8, 26, 30],
    shadow: [26, 74, 78],
    key: [255, 206, 150],
    weather: [120, 196, 200],
    bokeh: [255, 190, 130],
    dust: [190, 224, 220]
  },
  "low-tide": {
    bg: [6, 12, 28],
    shadow: [22, 40, 92],
    key: [200, 220, 255],
    weather: [110, 150, 220],
    bokeh: [140, 180, 255],
    dust: [190, 212, 246]
  },
  "solstice-pond": {
    bg: [28, 14, 10],
    shadow: [92, 52, 20],
    key: [255, 186, 72],
    weather: [150, 130, 210],
    bokeh: [255, 150, 120],
    dust: [255, 220, 160]
  },
  "mountain-brook": {
    bg: [8, 28, 32],
    shadow: [28, 84, 80],
    key: [220, 250, 240],
    weather: [86, 200, 214],
    bokeh: [110, 230, 210],
    dust: [200, 240, 236]
  },
  "underwater-drift": {
    bg: [4, 28, 38],
    shadow: [14, 84, 96],
    key: [140, 240, 220],
    weather: [40, 180, 200],
    bokeh: [80, 220, 210],
    dust: [160, 236, 224]
  },
  "harbor-fog": {
    bg: [18, 26, 34],
    shadow: [58, 72, 84],
    key: [255, 170, 92],
    weather: [150, 168, 180],
    bokeh: [255, 150, 80],
    dust: [198, 212, 220]
  },
  "pine-canopy": {
    bg: [8, 26, 16],
    shadow: [26, 72, 42],
    key: [255, 232, 170],
    weather: [120, 200, 170],
    bokeh: [170, 240, 160],
    dust: [208, 236, 196]
  },
  "nordic-mist": {
    bg: [8, 22, 28],
    shadow: [30, 72, 86],
    key: [190, 240, 236],
    weather: [110, 190, 210],
    bokeh: [110, 230, 196],
    dust: [196, 232, 238]
  },
  "alpine-dusk": {
    bg: [18, 22, 40],
    shadow: [54, 58, 104],
    key: [255, 176, 120],
    weather: [140, 170, 230],
    bokeh: [255, 196, 170],
    dust: [206, 214, 242]
  },
  "desert-night": {
    bg: [12, 10, 34],
    shadow: [44, 38, 92],
    key: [220, 214, 236],
    weather: [80, 74, 170],
    bokeh: [255, 206, 150],
    dust: [206, 204, 236]
  },
  "bamboo-grove": {
    bg: [10, 28, 24],
    shadow: [28, 74, 54],
    key: [255, 236, 170],
    weather: [130, 198, 160],
    bokeh: [180, 230, 150],
    dust: [200, 230, 204]
  },
  "meadow-wind": {
    bg: [16, 28, 14],
    shadow: [52, 78, 30],
    key: [255, 228, 130],
    weather: [120, 190, 238],
    bokeh: [230, 240, 150],
    dust: [238, 238, 190]
  },
  "cedar-hearth": {
    bg: [26, 14, 10],
    shadow: [92, 42, 20],
    key: [255, 140, 56],
    weather: [128, 170, 224],
    bokeh: [255, 160, 70],
    dust: [255, 210, 160]
  },
  "amber-lounge": {
    bg: [30, 12, 18],
    shadow: [96, 32, 48],
    key: [255, 180, 104],
    weather: [160, 150, 210],
    bokeh: [255, 130, 140],
    dust: [255, 212, 178]
  },
  "cabin-attic": {
    bg: [22, 15, 11],
    shadow: [74, 48, 30],
    key: [255, 176, 96],
    weather: [112, 150, 204],
    bokeh: [255, 150, 80],
    dust: [236, 204, 166]
  },
  "tea-house": {
    bg: [14, 24, 12],
    shadow: [48, 64, 28],
    key: [255, 214, 130],
    weather: [120, 190, 170],
    bokeh: [190, 226, 120],
    dust: [230, 230, 180]
  },
  "candlelit-vault": {
    bg: [20, 13, 16],
    shadow: [74, 50, 46],
    key: [255, 190, 86],
    weather: [120, 120, 190],
    bokeh: [255, 170, 92],
    dust: [242, 212, 158]
  },
  "wool-blanket": {
    bg: [14, 12, 32],
    shadow: [50, 42, 92],
    key: [210, 190, 255],
    weather: [120, 136, 214],
    bokeh: [168, 150, 240],
    dust: [212, 206, 240]
  },
  "warm-vinyl": {
    bg: [28, 16, 8],
    shadow: [94, 54, 20],
    key: [255, 192, 104],
    weather: [150, 140, 180],
    bokeh: [255, 166, 80],
    dust: [242, 212, 164]
  },
  "cassette-tape": {
    bg: [26, 10, 28],
    shadow: [88, 30, 78],
    key: [255, 160, 150],
    weather: [140, 120, 210],
    bokeh: [255, 130, 190],
    dust: [240, 200, 226]
  },
  "late-bakery": {
    bg: [26, 18, 14],
    shadow: [88, 60, 32],
    key: [255, 214, 120],
    weather: [128, 156, 206],
    bokeh: [255, 226, 150],
    dust: [255, 232, 186]
  },
  "lofi-attic": {
    bg: [18, 12, 28],
    shadow: [58, 40, 84],
    key: [255, 180, 130],
    weather: [130, 140, 206],
    bokeh: [230, 150, 196],
    dust: [226, 206, 226]
  },
  "midnight-diner": {
    bg: [18, 12, 22],
    shadow: [70, 28, 44],
    key: [255, 110, 120],
    weather: [70, 160, 190],
    bokeh: [255, 90, 110],
    dust: [240, 196, 200]
  },
  "lantern-courtyard": {
    bg: [24, 12, 26],
    shadow: [82, 34, 68],
    key: [255, 186, 100],
    weather: [150, 140, 210],
    bokeh: [255, 140, 170],
    dust: [246, 214, 190]
  },
  "temple-bells": {
    bg: [22, 12, 20],
    shadow: [86, 48, 30],
    key: [255, 214, 120],
    weather: [150, 140, 220],
    bokeh: [255, 200, 110],
    dust: [250, 226, 176]
  },
  "zen-garden": {
    bg: [12, 24, 24],
    shadow: [42, 68, 64],
    key: [230, 226, 180],
    weather: [140, 190, 186],
    bokeh: [170, 216, 190],
    dust: [212, 228, 216]
  },
  "tibetan-dawn": {
    bg: [28, 16, 24],
    shadow: [98, 48, 52],
    key: [255, 192, 110],
    weather: [170, 150, 210],
    bokeh: [255, 164, 120],
    dust: [246, 220, 190]
  },
  "stone-cloister": {
    bg: [16, 16, 28],
    shadow: [56, 52, 88],
    key: [255, 206, 140],
    weather: [130, 150, 190],
    bokeh: [214, 190, 230],
    dust: [214, 214, 234]
  },
  "wind-chime-porch": {
    bg: [12, 22, 38],
    shadow: [36, 66, 96],
    key: [255, 214, 130],
    weather: [120, 180, 230],
    bokeh: [255, 204, 120],
    dust: [212, 230, 240]
  },
  "silent-orbit": {
    bg: [5, 7, 28],
    shadow: [24, 34, 96],
    key: [176, 200, 255],
    weather: [70, 170, 230],
    bokeh: [140, 180, 255],
    dust: [186, 208, 246]
  },
  "deep-submergence": {
    bg: [4, 4, 16],
    shadow: [26, 20, 72],
    key: [120, 100, 220],
    weather: [50, 70, 160],
    bokeh: [96, 120, 220],
    dust: [140, 150, 220]
  },
  "pink-velvet": {
    bg: [22, 10, 22],
    shadow: [82, 28, 60],
    key: [255, 170, 205],
    weather: [150, 120, 200],
    bokeh: [244, 140, 190],
    dust: [240, 200, 222]
  },
  "pure-brown-blanket": {
    bg: [16, 12, 10],
    shadow: [62, 42, 28],
    key: [212, 152, 80],
    weather: [128, 110, 110],
    bokeh: [190, 130, 70],
    dust: [214, 188, 160]
  },
  "zero-g-hum": {
    bg: [4, 7, 20],
    shadow: [20, 34, 74],
    key: [140, 220, 210],
    weather: [70, 100, 190],
    bokeh: [110, 170, 230],
    dust: [160, 196, 226]
  },
  "emerald-void": {
    bg: [4, 18, 16],
    shadow: [14, 64, 50],
    key: [110, 240, 190],
    weather: [100, 190, 160],
    bokeh: [90, 220, 180],
    dust: [170, 232, 206]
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
