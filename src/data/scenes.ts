import type { WorldCategory } from "../audio/types";

export type WeatherKind =
  | "rain"
  | "heavy-rain"
  | "drizzle"
  | "snow"
  | "mist"
  | "stars"
  | "embers"
  | "dust"
  | "fireflies"
  | "bubbles"
  | "petals"
  | "leaves"
  | "none";

export interface SceneBlueprint {
  sceneId: string;
  category: WorldCategory;
  weatherKind: WeatherKind;
  weatherAngle: number;
  weatherDensity: number;
  dustCount: number;
  bokehCount: number;
  parallaxScale: number;
  seed: number;
  vignetteStrength: number;
  /** Optional subtle ambient mood balance 0 = cool exterior, 1 = warm interior */
  warmBias: number;
}

// Authoritative 1:1 registry of all 48 Sensory Worlds in src/data/worlds.ts
// Note exact IDs: "archival-reading" and "lofi-attic".
export const WORLD_SCENES: Record<string, SceneBlueprint> = {
  // 1. Deep Study & Architecture
  "velvet-study":       { sceneId: "velvet-study",       category: "study",     weatherKind: "rain",       weatherAngle: 11, weatherDensity: 44, dustCount: 70, bokehCount: 18, parallaxScale: 1.0,  seed: 101, vignetteStrength: 0.64, warmBias: 0.72 },
  "midnight-library":   { sceneId: "midnight-library",   category: "study",     weatherKind: "rain",       weatherAngle: 13, weatherDensity: 56, dustCount: 90, bokehCount: 22, parallaxScale: 1.0,  seed: 102, vignetteStrength: 0.68, warmBias: 0.78 },
  "glass-observatory":  { sceneId: "glass-observatory",  category: "study",     weatherKind: "stars",      weatherAngle: 0,  weatherDensity: 160, dustCount: 38, bokehCount: 6, parallaxScale: 0.9,  seed: 103, vignetteStrength: 0.56, warmBias: 0.2 },
  "brutalist-quiet":    { sceneId: "brutalist-quiet",    category: "study",     weatherKind: "dust",       weatherAngle: 0,  weatherDensity: 28, dustCount: 28, bokehCount: 0, parallaxScale: 0.85, seed: 104, vignetteStrength: 0.62, warmBias: 0.32 },
  "archival-reading":   { sceneId: "archival-reading",   category: "study",     weatherKind: "rain",       weatherAngle: 9,  weatherDensity: 24, dustCount: 65, bokehCount: 10, parallaxScale: 1.0,  seed: 105, vignetteStrength: 0.66, warmBias: 0.75 },
  "late-lab":           { sceneId: "late-lab",           category: "study",     weatherKind: "rain",       weatherAngle: 6,  weatherDensity: 34, dustCount: 32, bokehCount: 28, parallaxScale: 0.95, seed: 106, vignetteStrength: 0.58, warmBias: 0.26 },

  // 2. Rain & Storm
  "kyoto-rain":         { sceneId: "kyoto-rain",         category: "rain",      weatherKind: "rain",       weatherAngle: 14, weatherDensity: 88, dustCount: 34, bokehCount: 14, parallaxScale: 1.0,  seed: 201, vignetteStrength: 0.62, warmBias: 0.55 },
  "tin-roof-downpour":  { sceneId: "tin-roof-downpour",  category: "rain",      weatherKind: "heavy-rain", weatherAngle: 17, weatherDensity: 140, dustCount: 24, bokehCount: 8, parallaxScale: 1.05, seed: 202, vignetteStrength: 0.66, warmBias: 0.4 },
  "train-window-rain":  { sceneId: "train-window-rain",  category: "rain",      weatherKind: "rain",       weatherAngle: 22, weatherDensity: 68, dustCount: 28, bokehCount: 26, parallaxScale: 0.75, seed: 203, vignetteStrength: 0.6,  warmBias: 0.45 },
  "coastal-storm":      { sceneId: "coastal-storm",      category: "rain",      weatherKind: "heavy-rain", weatherAngle: 24, weatherDensity: 120, dustCount: 22, bokehCount: 6, parallaxScale: 1.0,  seed: 204, vignetteStrength: 0.68, warmBias: 0.22 },
  "greenhouse-drizzle": { sceneId: "greenhouse-drizzle", category: "rain",      weatherKind: "drizzle",    weatherAngle: 7,  weatherDensity: 54, dustCount: 44, bokehCount: 10, parallaxScale: 0.95, seed: 205, vignetteStrength: 0.55, warmBias: 0.52 },
  "alleyway-neon-rain": { sceneId: "alleyway-neon-rain", category: "rain",      weatherKind: "rain",       weatherAngle: 15, weatherDensity: 94, dustCount: 26, bokehCount: 30, parallaxScale: 1.05, seed: 206, vignetteStrength: 0.64, warmBias: 0.5 },

  // 3. Water & Shores
  "driftwood-shore":    { sceneId: "driftwood-shore",    category: "water",     weatherKind: "mist",       weatherAngle: 0,  weatherDensity: 18, dustCount: 30, bokehCount: 8, parallaxScale: 0.9,  seed: 301, vignetteStrength: 0.52, warmBias: 0.38 },
  "low-tide":           { sceneId: "low-tide",           category: "water",     weatherKind: "stars",      weatherAngle: 0,  weatherDensity: 110, dustCount: 22, bokehCount: 6, parallaxScale: 0.85, seed: 302, vignetteStrength: 0.6,  warmBias: 0.25 },
  "solstice-pond":      { sceneId: "solstice-pond",      category: "water",     weatherKind: "fireflies",  weatherAngle: 0,  weatherDensity: 22, dustCount: 26, bokehCount: 10, parallaxScale: 0.9,  seed: 303, vignetteStrength: 0.56, warmBias: 0.6 },
  "mountain-brook":     { sceneId: "mountain-brook",     category: "water",     weatherKind: "mist",       weatherAngle: 0,  weatherDensity: 24, dustCount: 36, bokehCount: 8, parallaxScale: 0.95, seed: 304, vignetteStrength: 0.5,  warmBias: 0.42 },
  "underwater-drift":   { sceneId: "underwater-drift",   category: "water",     weatherKind: "bubbles",    weatherAngle: 0,  weatherDensity: 46, dustCount: 42, bokehCount: 6, parallaxScale: 0.8,  seed: 305, vignetteStrength: 0.62, warmBias: 0.16 },
  "harbor-fog":         { sceneId: "harbor-fog",         category: "water",     weatherKind: "mist",       weatherAngle: 0,  weatherDensity: 32, dustCount: 28, bokehCount: 14, parallaxScale: 0.9,  seed: 306, vignetteStrength: 0.62, warmBias: 0.35 },

  // 4. Forest & Open Air
  "pine-canopy":        { sceneId: "pine-canopy",        category: "forest",    weatherKind: "dust",       weatherAngle: 0,  weatherDensity: 40, dustCount: 55, bokehCount: 6, parallaxScale: 1.0,  seed: 401, vignetteStrength: 0.58, warmBias: 0.46 },
  "nordic-mist":        { sceneId: "nordic-mist",        category: "forest",    weatherKind: "snow",       weatherAngle: 4,  weatherDensity: 34, dustCount: 30, bokehCount: 4, parallaxScale: 0.95, seed: 402, vignetteStrength: 0.54, warmBias: 0.22 },
  "alpine-dusk":        { sceneId: "alpine-dusk",        category: "forest",    weatherKind: "stars",      weatherAngle: 0,  weatherDensity: 110, dustCount: 24, bokehCount: 4, parallaxScale: 0.9,  seed: 403, vignetteStrength: 0.54, warmBias: 0.42 },
  "desert-night":       { sceneId: "desert-night",       category: "forest",    weatherKind: "stars",      weatherAngle: 0,  weatherDensity: 180, dustCount: 36, bokehCount: 0, parallaxScale: 0.85, seed: 404, vignetteStrength: 0.52, warmBias: 0.38 },
  "bamboo-grove":       { sceneId: "bamboo-grove",       category: "forest",    weatherKind: "leaves",     weatherAngle: 12, weatherDensity: 28, dustCount: 32, bokehCount: 6, parallaxScale: 1.05, seed: 405, vignetteStrength: 0.56, warmBias: 0.45 },
  "meadow-wind":        { sceneId: "meadow-wind",        category: "forest",    weatherKind: "fireflies",  weatherAngle: 0,  weatherDensity: 26, dustCount: 30, bokehCount: 4, parallaxScale: 0.95, seed: 406, vignetteStrength: 0.5,  warmBias: 0.5 },

  // 5. Warm Interiors & Cozy
  "cedar-hearth":       { sceneId: "cedar-hearth",       category: "cozy",      weatherKind: "embers",     weatherAngle: 0,  weatherDensity: 65, dustCount: 42, bokehCount: 6, parallaxScale: 1.0,  seed: 501, vignetteStrength: 0.66, warmBias: 0.88 },
  "amber-lounge":       { sceneId: "amber-lounge",       category: "cozy",      weatherKind: "dust",       weatherAngle: 0,  weatherDensity: 46, dustCount: 52, bokehCount: 22, parallaxScale: 0.95, seed: 502, vignetteStrength: 0.6,  warmBias: 0.8 },
  "cabin-attic":        { sceneId: "cabin-attic",        category: "cozy",      weatherKind: "rain",       weatherAngle: 14, weatherDensity: 48, dustCount: 50, bokehCount: 6, parallaxScale: 1.0,  seed: 503, vignetteStrength: 0.68, warmBias: 0.72 },
  "tea-house":          { sceneId: "tea-house",          category: "cozy",      weatherKind: "drizzle",    weatherAngle: 8,  weatherDensity: 28, dustCount: 38, bokehCount: 8, parallaxScale: 0.95, seed: 504, vignetteStrength: 0.58, warmBias: 0.68 },
  "candlelit-vault":    { sceneId: "candlelit-vault",    category: "cozy",      weatherKind: "embers",     weatherAngle: 0,  weatherDensity: 34, dustCount: 48, bokehCount: 14, parallaxScale: 0.95, seed: 505, vignetteStrength: 0.7,  warmBias: 0.84 },
  "wool-blanket":       { sceneId: "wool-blanket",       category: "cozy",      weatherKind: "dust",       weatherAngle: 0,  weatherDensity: 26, dustCount: 32, bokehCount: 10, parallaxScale: 0.5,  seed: 506, vignetteStrength: 0.64, warmBias: 0.58 },

  // 6. Analog, Vinyl & Cafe
  "warm-vinyl":         { sceneId: "warm-vinyl",         category: "analog",    weatherKind: "dust",       weatherAngle: 0,  weatherDensity: 54, dustCount: 58, bokehCount: 16, parallaxScale: 0.95, seed: 601, vignetteStrength: 0.64, warmBias: 0.76 },
  "rainy-jazz-cafe":    { sceneId: "rainy-jazz-cafe",    category: "analog",    weatherKind: "rain",       weatherAngle: 12, weatherDensity: 66, dustCount: 40, bokehCount: 24, parallaxScale: 1.0,  seed: 602, vignetteStrength: 0.62, warmBias: 0.72 },
  "cassette-tape":      { sceneId: "cassette-tape",      category: "analog",    weatherKind: "dust",       weatherAngle: 0,  weatherDensity: 36, dustCount: 42, bokehCount: 12, parallaxScale: 0.9,  seed: 603, vignetteStrength: 0.62, warmBias: 0.62 },
  "late-bakery":        { sceneId: "late-bakery",        category: "analog",    weatherKind: "drizzle",    weatherAngle: 8,  weatherDensity: 26, dustCount: 44, bokehCount: 16, parallaxScale: 0.95, seed: 604, vignetteStrength: 0.58, warmBias: 0.78 },
  "lofi-attic":         { sceneId: "lofi-attic",         category: "analog",    weatherKind: "rain",       weatherAngle: 14, weatherDensity: 54, dustCount: 48, bokehCount: 16, parallaxScale: 1.0,  seed: 605, vignetteStrength: 0.64, warmBias: 0.66 },
  "midnight-diner":     { sceneId: "midnight-diner",     category: "analog",    weatherKind: "rain",       weatherAngle: 12, weatherDensity: 52, dustCount: 28, bokehCount: 22, parallaxScale: 0.95, seed: 606, vignetteStrength: 0.62, warmBias: 0.62 },

  // 7. Sanctuary & Acoustic
  "lantern-courtyard":  { sceneId: "lantern-courtyard",  category: "sanctuary", weatherKind: "rain",       weatherAngle: 9,  weatherDensity: 58, dustCount: 38, bokehCount: 12, parallaxScale: 1.0,  seed: 701, vignetteStrength: 0.6,  warmBias: 0.64 },
  "temple-bells":       { sceneId: "temple-bells",       category: "sanctuary", weatherKind: "mist",       weatherAngle: 0,  weatherDensity: 22, dustCount: 34, bokehCount: 6, parallaxScale: 0.95, seed: 702, vignetteStrength: 0.58, warmBias: 0.56 },
  "zen-garden":         { sceneId: "zen-garden",         category: "sanctuary", weatherKind: "petals",     weatherAngle: 14, weatherDensity: 10, dustCount: 22, bokehCount: 4, parallaxScale: 0.85, seed: 703, vignetteStrength: 0.5,  warmBias: 0.48 },
  "tibetan-dawn":       { sceneId: "tibetan-dawn",       category: "sanctuary", weatherKind: "snow",       weatherAngle: 8,  weatherDensity: 30, dustCount: 26, bokehCount: 4, parallaxScale: 0.9,  seed: 704, vignetteStrength: 0.54, warmBias: 0.52 },
  "stone-cloister":     { sceneId: "stone-cloister",     category: "sanctuary", weatherKind: "dust",       weatherAngle: 0,  weatherDensity: 45, dustCount: 45, bokehCount: 6, parallaxScale: 1.0,  seed: 705, vignetteStrength: 0.64, warmBias: 0.55 },
  "wind-chime-porch":   { sceneId: "wind-chime-porch",   category: "sanctuary", weatherKind: "fireflies",  weatherAngle: 0,  weatherDensity: 22, dustCount: 28, bokehCount: 8, parallaxScale: 1.0,  seed: 706, vignetteStrength: 0.56, warmBias: 0.54 },

  // 8. Cosmic, Drone & Pure Noise
  "silent-orbit":       { sceneId: "silent-orbit",       category: "cosmic",    weatherKind: "stars",      weatherAngle: 0,  weatherDensity: 220, dustCount: 24, bokehCount: 0, parallaxScale: 0.8,  seed: 801, vignetteStrength: 0.54, warmBias: 0.14 },
  "deep-submergence":   { sceneId: "deep-submergence",   category: "cosmic",    weatherKind: "bubbles",    weatherAngle: 0,  weatherDensity: 36, dustCount: 40, bokehCount: 4, parallaxScale: 0.65, seed: 802, vignetteStrength: 0.68, warmBias: 0.1 },
  "pink-velvet":        { sceneId: "pink-velvet",        category: "cosmic",    weatherKind: "dust",       weatherAngle: 0,  weatherDensity: 28, dustCount: 34, bokehCount: 10, parallaxScale: 0.6,  seed: 803, vignetteStrength: 0.5,  warmBias: 0.5 },
  "pure-brown-blanket": { sceneId: "pure-brown-blanket", category: "cosmic",    weatherKind: "none",       weatherAngle: 0,  weatherDensity: 0,  dustCount: 18, bokehCount: 0, parallaxScale: 0.45, seed: 804, vignetteStrength: 0.66, warmBias: 0.6 },
  "zero-g-hum":         { sceneId: "zero-g-hum",         category: "cosmic",    weatherKind: "stars",      weatherAngle: 0,  weatherDensity: 130, dustCount: 32, bokehCount: 6, parallaxScale: 0.85, seed: 805, vignetteStrength: 0.58, warmBias: 0.2 },
  "emerald-void":       { sceneId: "emerald-void",       category: "cosmic",    weatherKind: "dust",       weatherAngle: 0,  weatherDensity: 36, dustCount: 40, bokehCount: 8, parallaxScale: 0.75, seed: 806, vignetteStrength: 0.56, warmBias: 0.26 }
};

export const WORLD_SCENE_KEYS = Object.keys(WORLD_SCENES);

export function getSceneBlueprint(worldId: string): SceneBlueprint {
  return WORLD_SCENES[worldId] ?? WORLD_SCENES["midnight-library"];
}
