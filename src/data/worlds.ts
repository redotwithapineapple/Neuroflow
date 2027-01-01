import type {
  AtmosphereSceneId,
  MixLevels,
  PillarId,
  ScaleId,
  SensoryWorld,
  WorldCategory
} from "../audio/types";

export const WORLD_CATEGORIES: { id: WorldCategory; label: string }[] = [
  { id: "study", label: "Deep Study & Architecture" },
  { id: "rain", label: "Rain & Storm" },
  { id: "water", label: "Water & Shores" },
  { id: "forest", label: "Forest & Open Air" },
  { id: "cozy", label: "Warm Interiors & Cozy" },
  { id: "analog", label: "Analog, Vinyl & Cafe" },
  { id: "sanctuary", label: "Sanctuary & Acoustic" },
  { id: "cosmic", label: "Cosmic, Drone & Pure Noise" }
];

export const MOOD_TAGS = [
  "Musical",
  "No Melody",
  "Pure Rain",
  "Cozy",
  "Minimal",
  "Deep Bass",
  "Sleep-Safe",
  "Bright"
] as const;

type WorldSeed = {
  id: string;
  name: string;
  tagline: string;
  category: WorldCategory;
  moodTags: string[];
  pillar: PillarId;
  subMode: string;
  scale: ScaleId;
  rootHz: number;
  noteCadenceMs: number;
  reverbSize: number;
  reverbWet: number;
  lpfHz: number;
  hpfHz: number;
  beatHz: number;
  carrierHz: number;
  binauralBlend: number;
  isochronicBlend: number;
  thunderChance: number;
  atmosphere: AtmosphereSceneId;
  swatch: string;
  gradient: [string, string, string];
  symbol: string;
  orbPalette: [[number, number, number], [number, number, number], [number, number, number]];
  mix: MixLevels;
  bowlMode?: boolean;
  amDepthScale?: number;
};

// Rebalanced defaults: cozy/study/meditate keep brown 0.04–0.22 & subBass 0.04–0.14 so melody & texture shine.
// Higher brown/subBass reserved strictly for explicit Blanket / Pure Noise / Deep Submergence / Zero-G worlds.
const SEEDS: WorldSeed[] = [
  // ==================== 1. DEEP STUDY & ARCHITECTURE (6) ====================
  {
    id: "velvet-study", name: "Velvet Study", tagline: "Warm felt piano over a hushed velvet desk lamp",
    category: "study", moodTags: ["Musical", "Cozy"], pillar: "focus", subMode: "deep-work",
    scale: "minor9", rootHz: 220, noteCadenceMs: 2600, reverbSize: 2.9, reverbWet: 0.38, lpfHz: 9400, hpfHz: 42,
    beatHz: 16.0, carrierHz: 196, binauralBlend: 0.22, isochronicBlend: 0.06, thunderChance: 0,
    atmosphere: "aurora", swatch: "#6366f1", gradient: ["#1e1b4b", "#4f46e5", "#0ea5e9"], symbol: "◈",
    orbPalette: [[99, 102, 241], [56, 189, 248], [67, 56, 202]],
    mix: { entrainment: 0.56, brown: 0.16, pinkWhite: 0.14, keys: 0.68, pad: 0.44, rain: 0, ocean: 0, wind: 0.06, hearth: 0.14, subBass: 0.09 }
  },
  {
    id: "midnight-library", name: "Midnight Library", tagline: "Sparse felt chords, quiet air, gentle window rain",
    category: "study", moodTags: ["Musical", "Cozy", "Minimal"], pillar: "focus", subMode: "reading-study",
    scale: "dorian", rootHz: 196, noteCadenceMs: 3200, reverbSize: 3.3, reverbWet: 0.42, lpfHz: 7600, hpfHz: 45,
    beatHz: 14.0, carrierHz: 192, binauralBlend: 0.18, isochronicBlend: 0.04, thunderChance: 0,
    atmosphere: "rain-glass", swatch: "#818cf8", gradient: ["#1e1b4b", "#3730a3", "#38bdf8"], symbol: "▤",
    orbPalette: [[129, 140, 248], [56, 189, 248], [49, 46, 129]],
    mix: { entrainment: 0.48, brown: 0.14, pinkWhite: 0.16, keys: 0.64, pad: 0.36, rain: 0.24, ocean: 0, wind: 0, hearth: 0.16, subBass: 0.07 }
  },
  {
    id: "glass-observatory", name: "Glass Observatory", tagline: "Crystalline lydian sparkle and crisp high focus",
    category: "study", moodTags: ["Musical", "Bright"], pillar: "focus", subMode: "high-focus",
    scale: "lydian", rootHz: 261.63, noteCadenceMs: 2200, reverbSize: 3.6, reverbWet: 0.46, lpfHz: 12200, hpfHz: 52,
    beatHz: 38.0, carrierHz: 224, binauralBlend: 0.36, isochronicBlend: 0.22, thunderChance: 0, bowlMode: true,
    atmosphere: "stardust", swatch: "#0ea5e9", gradient: ["#082f49", "#0284c7", "#6366f1"], symbol: "✧",
    orbPalette: [[14, 165, 233], [99, 102, 241], [125, 211, 252]],
    mix: { entrainment: 0.84, brown: 0.1, pinkWhite: 0.28, keys: 0.72, pad: 0.46, rain: 0, ocean: 0, wind: 0.08, hearth: 0, subBass: 0.06 }
  },
  {
    id: "brutalist-quiet", name: "Brutalist Quiet", tagline: "Clean architectural hush with sparse stone echoes",
    category: "study", moodTags: ["Minimal", "No Melody"], pillar: "focus", subMode: "deep-work",
    scale: "dorian", rootHz: 174.61, noteCadenceMs: 5200, reverbSize: 3.9, reverbWet: 0.48, lpfHz: 6800, hpfHz: 55,
    beatHz: 15.0, carrierHz: 188, binauralBlend: 0.24, isochronicBlend: 0.08, thunderChance: 0,
    atmosphere: "gradient-drift", swatch: "#94a3b8", gradient: ["#0f172a", "#334155", "#64748b"], symbol: "▭",
    orbPalette: [[148, 163, 184], [100, 116, 139], [56, 189, 248]],
    mix: { entrainment: 0.58, brown: 0.2, pinkWhite: 0.32, keys: 0.12, pad: 0.3, rain: 0, ocean: 0, wind: 0.14, hearth: 0, subBass: 0.08 }
  },
  {
    id: "archival-reading", name: "Archival Reading Room", tagline: "Soft pages, subtle analog air, warm Rhodes notes",
    category: "study", moodTags: ["Musical", "Cozy"], pillar: "focus", subMode: "reading-study",
    scale: "pentatonic", rootHz: 220, noteCadenceMs: 3400, reverbSize: 2.6, reverbWet: 0.34, lpfHz: 8200, hpfHz: 46,
    beatHz: 13.5, carrierHz: 186, binauralBlend: 0.16, isochronicBlend: 0.04, thunderChance: 0,
    atmosphere: "embers", swatch: "#c084fc", gradient: ["#2e1065", "#6d28d9", "#d97706"], symbol: "▤",
    orbPalette: [[192, 132, 252], [245, 158, 11], [99, 102, 241]],
    mix: { entrainment: 0.44, brown: 0.12, pinkWhite: 0.18, keys: 0.62, pad: 0.38, rain: 0.1, ocean: 0, wind: 0, hearth: 0.24, subBass: 0.06 }
  },
  {
    id: "late-lab", name: "Late Lab", tagline: "Bright rhythmic lift for sharp late-night building",
    category: "study", moodTags: ["Musical", "Bright"], pillar: "focus", subMode: "coding-sprint",
    scale: "lydian", rootHz: 246.94, noteCadenceMs: 2100, reverbSize: 2.7, reverbWet: 0.36, lpfHz: 11400, hpfHz: 50,
    beatHz: 18.0, carrierHz: 204, binauralBlend: 0.3, isochronicBlend: 0.14, thunderChance: 0,
    atmosphere: "aurora", swatch: "#22d3ee", gradient: ["#083344", "#0891b2", "#6366f1"], symbol: "⌘",
    orbPalette: [[34, 211, 238], [99, 102, 241], [14, 165, 233]],
    mix: { entrainment: 0.72, brown: 0.12, pinkWhite: 0.24, keys: 0.66, pad: 0.48, rain: 0.12, ocean: 0, wind: 0, hearth: 0, subBass: 0.08 }
  },

  // ==================== 2. RAIN & STORM (6) ====================
  {
    id: "kyoto-rain", name: "Kyoto Rain", tagline: "Delicate courtyard rainfall and soft pentatonic keys",
    category: "rain", moodTags: ["Pure Rain", "Sleep-Safe", "Musical"], pillar: "sleep", subMode: "rainy-drift",
    scale: "pentatonic", rootHz: 220, noteCadenceMs: 3600, reverbSize: 3.8, reverbWet: 0.46, lpfHz: 7800, hpfHz: 42,
    beatHz: 2.4, carrierHz: 120, binauralBlend: 0.14, isochronicBlend: 0, thunderChance: 0.3, bowlMode: true,
    atmosphere: "rain-glass", swatch: "#38bdf8", gradient: ["#0c4a6e", "#0284c7", "#6366f1"], symbol: "⛆",
    orbPalette: [[56, 189, 248], [139, 92, 246], [14, 116, 144]],
    mix: { entrainment: 0.34, brown: 0.1, pinkWhite: 0.08, keys: 0.48, pad: 0.34, rain: 0.78, ocean: 0, wind: 0.1, hearth: 0.06, subBass: 0.08 }
  },
  {
    id: "tin-roof-downpour", name: "Tin Roof Downpour", tagline: "Crisp rhythmic rain on warm cabin metal",
    category: "rain", moodTags: ["Pure Rain", "No Melody", "Cozy"], pillar: "focus", subMode: "reading-study",
    scale: "dorian", rootHz: 196, noteCadenceMs: 4600, reverbSize: 2.8, reverbWet: 0.32, lpfHz: 8600, hpfHz: 48,
    beatHz: 13.0, carrierHz: 184, binauralBlend: 0.16, isochronicBlend: 0, thunderChance: 0.28,
    atmosphere: "rain-glass", swatch: "#0ea5e9", gradient: ["#0f172a", "#0369a1", "#475569"], symbol: "⋰",
    orbPalette: [[14, 165, 233], [148, 163, 184], [56, 189, 248]],
    mix: { entrainment: 0.38, brown: 0.18, pinkWhite: 0.12, keys: 0.14, pad: 0.18, rain: 0.88, ocean: 0, wind: 0.18, hearth: 0.1, subBass: 0.06 }
  },
  {
    id: "train-window-rain", name: "Train Window Rain", tagline: "Soft rushing rain streaks past twilight glass",
    category: "rain", moodTags: ["Pure Rain", "Cozy", "Sleep-Safe"], pillar: "relax", subMode: "quiet-evening",
    scale: "minor9", rootHz: 196, noteCadenceMs: 3800, reverbSize: 3.1, reverbWet: 0.38, lpfHz: 6800, hpfHz: 44,
    beatHz: 8.5, carrierHz: 162, binauralBlend: 0.14, isochronicBlend: 0, thunderChance: 0.15,
    atmosphere: "rain-glass", swatch: "#60a5fa", gradient: ["#172554", "#1d4ed8", "#0f766e"], symbol: "⌑",
    orbPalette: [[96, 165, 250], [20, 184, 166], [99, 102, 241]],
    mix: { entrainment: 0.36, brown: 0.2, pinkWhite: 0.1, keys: 0.42, pad: 0.34, rain: 0.72, ocean: 0, wind: 0.22, hearth: 0.14, subBass: 0.1 }
  },
  {
    id: "coastal-storm", name: "Coastal Storm", tagline: "Sea wind, steady downpour, distant rolling swells",
    category: "rain", moodTags: ["Pure Rain", "No Melody"], pillar: "sleep", subMode: "deep-rest",
    scale: "dorian", rootHz: 174.61, noteCadenceMs: 5200, reverbSize: 4.1, reverbWet: 0.44, lpfHz: 6400, hpfHz: 42,
    beatHz: 2.2, carrierHz: 118, binauralBlend: 0.14, isochronicBlend: 0, thunderChance: 0.65,
    atmosphere: "rain-glass", swatch: "#64748b", gradient: ["#0f172a", "#1e3a5f", "#475569"], symbol: "⚡",
    orbPalette: [[100, 116, 139], [56, 189, 248], [124, 58, 237]],
    mix: { entrainment: 0.3, brown: 0.22, pinkWhite: 0.1, keys: 0.08, pad: 0.2, rain: 0.8, ocean: 0.48, wind: 0.34, hearth: 0, subBass: 0.12 }
  },
  {
    id: "greenhouse-drizzle", name: "Greenhouse Drizzle", tagline: "Light droplets over glass, warm mossy chimes",
    category: "rain", moodTags: ["Pure Rain", "Musical", "Bright"], pillar: "relax", subMode: "recharge",
    scale: "lydian", rootHz: 261.63, noteCadenceMs: 3100, reverbSize: 3.4, reverbWet: 0.44, lpfHz: 9200, hpfHz: 52,
    beatHz: 10.5, carrierHz: 178, binauralBlend: 0.18, isochronicBlend: 0, thunderChance: 0, bowlMode: true,
    atmosphere: "forest-mist", swatch: "#34d399", gradient: ["#064e3b", "#059669", "#0ea5e9"], symbol: "❋",
    orbPalette: [[52, 211, 153], [56, 189, 248], [16, 185, 129]],
    mix: { entrainment: 0.4, brown: 0.08, pinkWhite: 0.1, keys: 0.56, pad: 0.42, rain: 0.64, ocean: 0, wind: 0.18, hearth: 0, subBass: 0.05 }
  },
  {
    id: "alleyway-neon-rain", name: "Alleyway Neon Rain", tagline: "After-hours shimmer, soft Rhodes, rain bokeh",
    category: "rain", moodTags: ["Pure Rain", "Musical", "Cozy"], pillar: "focus", subMode: "creative-flow",
    scale: "minor9", rootHz: 207.65, noteCadenceMs: 2500, reverbSize: 3.5, reverbWet: 0.45, lpfHz: 9000, hpfHz: 46,
    beatHz: 12.0, carrierHz: 190, binauralBlend: 0.22, isochronicBlend: 0.04, thunderChance: 0.18,
    atmosphere: "rain-glass", swatch: "#ec4899", gradient: ["#3b0764", "#be185d", "#0284c7"], symbol: "◐",
    orbPalette: [[236, 72, 153], [56, 189, 248], [139, 92, 246]],
    mix: { entrainment: 0.46, brown: 0.12, pinkWhite: 0.12, keys: 0.66, pad: 0.52, rain: 0.62, ocean: 0, wind: 0.08, hearth: 0.16, subBass: 0.1 }
  },

  // ==================== 3. WATER & SHORES (6) ====================
  {
    id: "driftwood-shore", name: "Driftwood Shore", tagline: "Unfurling waves, gentle foam, calm twilight keys",
    category: "water", moodTags: ["Musical", "Sleep-Safe"], pillar: "relax", subMode: "post-workout",
    scale: "pentatonic", rootHz: 220, noteCadenceMs: 3600, reverbSize: 3.7, reverbWet: 0.44, lpfHz: 7800, hpfHz: 44,
    beatHz: 9.5, carrierHz: 168, binauralBlend: 0.18, isochronicBlend: 0, thunderChance: 0,
    atmosphere: "caustics", swatch: "#14b8a6", gradient: ["#042f2e", "#0f766e", "#0284c7"], symbol: "≈",
    orbPalette: [[20, 184, 166], [56, 189, 248], [15, 118, 110]],
    mix: { entrainment: 0.38, brown: 0.1, pinkWhite: 0.08, keys: 0.46, pad: 0.42, rain: 0, ocean: 0.78, wind: 0.2, hearth: 0, subBass: 0.08 }
  },
  {
    id: "low-tide", name: "Low Tide", tagline: "Slow moonlit surf easing thoughts to sleep",
    category: "water", moodTags: ["Sleep-Safe", "Minimal"], pillar: "sleep", subMode: "fall-asleep",
    scale: "dorian", rootHz: 174.61, noteCadenceMs: 4200, reverbSize: 4.1, reverbWet: 0.48, lpfHz: 6200, hpfHz: 40,
    beatHz: 3.5, carrierHz: 132, binauralBlend: 0.18, isochronicBlend: 0, thunderChance: 0.08,
    atmosphere: "caustics", swatch: "#60a5fa", gradient: ["#0c192c", "#1e40af", "#312e81"], symbol: "☾",
    orbPalette: [[96, 165, 250], [124, 58, 237], [30, 58, 138]],
    mix: { entrainment: 0.36, brown: 0.16, pinkWhite: 0.06, keys: 0.32, pad: 0.38, rain: 0.12, ocean: 0.72, wind: 0.12, hearth: 0, subBass: 0.1 }
  },
  {
    id: "solstice-pond", name: "Solstice Pond", tagline: "Golden ripples, slow chimes, quiet breathing space",
    category: "water", moodTags: ["Musical", "Minimal"], pillar: "meditate", subMode: "breathwork",
    scale: "pentatonic", rootHz: 261.63, noteCadenceMs: 3800, reverbSize: 4.4, reverbWet: 0.56, lpfHz: 8400, hpfHz: 46,
    beatHz: 5.5, carrierHz: 144, binauralBlend: 0.24, isochronicBlend: 0, thunderChance: 0, bowlMode: true,
    atmosphere: "caustics", swatch: "#fbbf24", gradient: ["#451a03", "#d97706", "#7c3aed"], symbol: "◉",
    orbPalette: [[251, 191, 36], [251, 113, 133], [124, 58, 237]],
    mix: { entrainment: 0.4, brown: 0.06, pinkWhite: 0.06, keys: 0.48, pad: 0.52, rain: 0.08, ocean: 0.26, wind: 0.12, hearth: 0, subBass: 0.06 }
  },
  {
    id: "mountain-brook", name: "Mountain Brook", tagline: "Bright clear stream over smooth alpine stones",
    category: "water", moodTags: ["Bright", "No Melody"], pillar: "focus", subMode: "light-work",
    scale: "lydian", rootHz: 261.63, noteCadenceMs: 3400, reverbSize: 2.8, reverbWet: 0.36, lpfHz: 9600, hpfHz: 58,
    beatHz: 14.0, carrierHz: 196, binauralBlend: 0.18, isochronicBlend: 0, thunderChance: 0,
    atmosphere: "forest-mist", swatch: "#22d3ee", gradient: ["#083344", "#0d9488", "#38bdf8"], symbol: "∿",
    orbPalette: [[34, 211, 238], [52, 211, 153], [14, 165, 233]],
    mix: { entrainment: 0.42, brown: 0.08, pinkWhite: 0.18, keys: 0.18, pad: 0.24, rain: 0.32, ocean: 0.46, wind: 0.22, hearth: 0, subBass: 0.04 }
  },
  {
    id: "underwater-drift", name: "Underwater Drift", tagline: "Luminous submerged hush and slow floating chords",
    category: "water", moodTags: ["Sleep-Safe", "Minimal"], pillar: "sleep", subMode: "power-nap",
    scale: "lydian", rootHz: 196, noteCadenceMs: 4400, reverbSize: 4.8, reverbWet: 0.58, lpfHz: 4200, hpfHz: 38,
    beatHz: 3.8, carrierHz: 128, binauralBlend: 0.22, isochronicBlend: 0, thunderChance: 0,
    atmosphere: "caustics", swatch: "#0284c7", gradient: ["#082f49", "#1d4ed8", "#312e81"], symbol: "◎",
    orbPalette: [[2, 132, 199], [96, 165, 250], [76, 29, 149]],
    mix: { entrainment: 0.34, brown: 0.2, pinkWhite: 0.04, keys: 0.34, pad: 0.56, rain: 0, ocean: 0.42, wind: 0, hearth: 0, subBass: 0.12 }
  },
  {
    id: "harbor-fog", name: "Harbor Fog", tagline: "Calm distant water lapping against wooden piers",
    category: "water", moodTags: ["Cozy", "Minimal", "Sleep-Safe"], pillar: "relax", subMode: "unwind",
    scale: "minor9", rootHz: 185, noteCadenceMs: 4000, reverbSize: 3.9, reverbWet: 0.46, lpfHz: 6000, hpfHz: 42,
    beatHz: 9.0, carrierHz: 162, binauralBlend: 0.16, isochronicBlend: 0, thunderChance: 0,
    atmosphere: "aurora", swatch: "#64748b", gradient: ["#0f172a", "#1e3a5f", "#115e59"], symbol: "⏣",
    orbPalette: [[100, 116, 139], [20, 184, 166], [96, 165, 250]],
    mix: { entrainment: 0.34, brown: 0.14, pinkWhite: 0.1, keys: 0.38, pad: 0.4, rain: 0.12, ocean: 0.58, wind: 0.26, hearth: 0, subBass: 0.08 }
  },

  // ==================== 4. FOREST & OPEN AIR (6) ====================
  {
    id: "pine-canopy", name: "Pine Canopy", tagline: "High evergreen breeze and sunlit woodland notes",
    category: "forest", moodTags: ["Musical", "Bright"], pillar: "relax", subMode: "recharge",
    scale: "dorian", rootHz: 220, noteCadenceMs: 3100, reverbSize: 3.4, reverbWet: 0.44, lpfHz: 8600, hpfHz: 48,
    beatHz: 11.0, carrierHz: 180, binauralBlend: 0.18, isochronicBlend: 0, thunderChance: 0,
    atmosphere: "forest-mist", swatch: "#10b981", gradient: ["#052e16", "#059669", "#0d9488"], symbol: "▲",
    orbPalette: [[16, 185, 129], [45, 212, 191], [6, 95, 70]],
    mix: { entrainment: 0.4, brown: 0.08, pinkWhite: 0.14, keys: 0.54, pad: 0.42, rain: 0.12, ocean: 0, wind: 0.62, hearth: 0, subBass: 0.05 }
  },
  {
    id: "nordic-mist", name: "Nordic Mist", tagline: "Open silver fjords and expansive floating chords",
    category: "forest", moodTags: ["Musical", "Minimal", "Bright"], pillar: "relax", subMode: "unwind",
    scale: "lydian", rootHz: 246.94, noteCadenceMs: 3400, reverbSize: 4.2, reverbWet: 0.5, lpfHz: 8400, hpfHz: 48,
    beatHz: 10.0, carrierHz: 174, binauralBlend: 0.2, isochronicBlend: 0, thunderChance: 0,
    atmosphere: "aurora", swatch: "#2dd4bf", gradient: ["#042f2e", "#0d9488", "#38bdf8"], symbol: "◇",
    orbPalette: [[45, 212, 191], [56, 189, 248], [15, 118, 110]],
    mix: { entrainment: 0.4, brown: 0.08, pinkWhite: 0.18, keys: 0.52, pad: 0.54, rain: 0.06, ocean: 0.1, wind: 0.42, hearth: 0, subBass: 0.06 }
  },
  {
    id: "alpine-dusk", name: "Alpine Dusk", tagline: "Clear mountain air and light optimistic keys",
    category: "forest", moodTags: ["Musical", "Bright"], pillar: "focus", subMode: "light-work",
    scale: "lydian", rootHz: 261.63, noteCadenceMs: 2800, reverbSize: 3.5, reverbWet: 0.42, lpfHz: 9800, hpfHz: 50,
    beatHz: 14.5, carrierHz: 200, binauralBlend: 0.22, isochronicBlend: 0.04, thunderChance: 0,
    atmosphere: "forest-mist", swatch: "#34d399", gradient: ["#064e3b", "#0f766e", "#4f46e5"], symbol: "△",
    orbPalette: [[52, 211, 153], [99, 102, 241], [15, 118, 110]],
    mix: { entrainment: 0.5, brown: 0.08, pinkWhite: 0.16, keys: 0.58, pad: 0.44, rain: 0, ocean: 0, wind: 0.48, hearth: 0, subBass: 0.05 }
  },
  {
    id: "desert-night", name: "Desert Night", tagline: "Wide starlit silence with warm low wind",
    category: "forest", moodTags: ["Minimal", "Sleep-Safe"], pillar: "meditate", subMode: "open-awareness",
    scale: "pentatonic", rootHz: 196, noteCadenceMs: 4200, reverbSize: 4.5, reverbWet: 0.52, lpfHz: 7200, hpfHz: 44,
    beatHz: 6.2, carrierHz: 142, binauralBlend: 0.22, isochronicBlend: 0, thunderChance: 0,
    atmosphere: "stardust", swatch: "#f59e0b", gradient: ["#1c1917", "#78350f", "#312e81"], symbol: "✦",
    orbPalette: [[245, 158, 11], [124, 58, 237], [251, 146, 60]],
    mix: { entrainment: 0.36, brown: 0.1, pinkWhite: 0.08, keys: 0.38, pad: 0.44, rain: 0, ocean: 0, wind: 0.52, hearth: 0.08, subBass: 0.08 }
  },
  {
    id: "bamboo-grove", name: "Bamboo Grove", tagline: "Rustling leaves and hollow woody pentatonic tones",
    category: "forest", moodTags: ["Musical", "Minimal"], pillar: "meditate", subMode: "stillness",
    scale: "pentatonic", rootHz: 246.94, noteCadenceMs: 3600, reverbSize: 3.6, reverbWet: 0.46, lpfHz: 8800, hpfHz: 48,
    beatHz: 5.8, carrierHz: 148, binauralBlend: 0.2, isochronicBlend: 0, thunderChance: 0, bowlMode: true,
    atmosphere: "forest-mist", swatch: "#84cc16", gradient: ["#1a2e05", "#3f6212", "#0f766e"], symbol: "⫿",
    orbPalette: [[132, 204, 22], [20, 184, 166], [52, 211, 153]],
    mix: { entrainment: 0.38, brown: 0.06, pinkWhite: 0.1, keys: 0.5, pad: 0.38, rain: 0.1, ocean: 0, wind: 0.58, hearth: 0, subBass: 0.04 }
  },
  {
    id: "meadow-wind", name: "Meadow Wind", tagline: "Warm afternoon grass, drifting breeze, airy chords",
    category: "forest", moodTags: ["Bright", "Musical"], pillar: "relax", subMode: "decompress",
    scale: "lydian", rootHz: 261.63, noteCadenceMs: 3200, reverbSize: 3.2, reverbWet: 0.4, lpfHz: 9400, hpfHz: 50,
    beatHz: 9.8, carrierHz: 176, binauralBlend: 0.16, isochronicBlend: 0, thunderChance: 0,
    atmosphere: "forest-mist", swatch: "#4ade80", gradient: ["#064e3b", "#16a34a", "#0ea5e9"], symbol: "≋",
    orbPalette: [[74, 222, 128], [56, 189, 248], [20, 184, 166]],
    mix: { entrainment: 0.36, brown: 0.06, pinkWhite: 0.12, keys: 0.52, pad: 0.44, rain: 0, ocean: 0, wind: 0.6, hearth: 0, subBass: 0.04 }
  },

  // ==================== 5. WARM INTERIORS & COZY (6) ====================
  {
    id: "cedar-hearth", name: "Cedar Hearth", tagline: "Delicate crackling timber and golden evening chords",
    category: "cozy", moodTags: ["Cozy", "Musical", "Sleep-Safe"], pillar: "relax", subMode: "quiet-evening",
    scale: "pentatonic", rootHz: 196, noteCadenceMs: 3300, reverbSize: 2.6, reverbWet: 0.34, lpfHz: 7400, hpfHz: 46,
    beatHz: 8.5, carrierHz: 164, binauralBlend: 0.14, isochronicBlend: 0, thunderChance: 0,
    atmosphere: "embers", swatch: "#fb923c", gradient: ["#431407", "#c2410c", "#b45309"], symbol: "♨",
    orbPalette: [[251, 146, 60], [245, 158, 11], [154, 52, 18]],
    mix: { entrainment: 0.36, brown: 0.12, pinkWhite: 0.08, keys: 0.54, pad: 0.38, rain: 0.08, ocean: 0, wind: 0, hearth: 0.62, subBass: 0.06 }
  },
  {
    id: "amber-lounge", name: "Amber Lounge", tagline: "Lush warm chords for unhurried creative flow",
    category: "cozy", moodTags: ["Cozy", "Musical"], pillar: "focus", subMode: "creative-flow",
    scale: "minor9", rootHz: 220, noteCadenceMs: 2400, reverbSize: 3.1, reverbWet: 0.4, lpfHz: 8600, hpfHz: 44,
    beatHz: 12.5, carrierHz: 184, binauralBlend: 0.2, isochronicBlend: 0.04, thunderChance: 0,
    atmosphere: "embers", swatch: "#fb7185", gradient: ["#4c0519", "#be123c", "#d97706"], symbol: "◆",
    orbPalette: [[251, 113, 133], [245, 158, 11], [99, 102, 241]],
    mix: { entrainment: 0.46, brown: 0.1, pinkWhite: 0.1, keys: 0.74, pad: 0.5, rain: 0.14, ocean: 0, wind: 0, hearth: 0.26, subBass: 0.08 }
  },
  {
    id: "cabin-attic", name: "Cabin Attic", tagline: "Soft rafters rain, glowing embers, hushed felt piano",
    category: "cozy", moodTags: ["Cozy", "Pure Rain", "Sleep-Safe"], pillar: "sleep", subMode: "fall-asleep",
    scale: "dorian", rootHz: 185, noteCadenceMs: 3900, reverbSize: 2.9, reverbWet: 0.38, lpfHz: 6800, hpfHz: 44,
    beatHz: 3.2, carrierHz: 130, binauralBlend: 0.12, isochronicBlend: 0, thunderChance: 0.16,
    atmosphere: "embers", swatch: "#d97706", gradient: ["#27150a", "#92400e", "#3730a3"], symbol: "⌂",
    orbPalette: [[217, 119, 6], [139, 92, 246], [251, 146, 60]],
    mix: { entrainment: 0.32, brown: 0.14, pinkWhite: 0.06, keys: 0.44, pad: 0.34, rain: 0.52, ocean: 0, wind: 0.12, hearth: 0.44, subBass: 0.08 }
  },
  {
    id: "tea-house", name: "Tea House", tagline: "Calm steam warmth, ceramic stillness, delicate keys",
    category: "cozy", moodTags: ["Cozy", "Musical", "Minimal"], pillar: "relax", subMode: "decompress",
    scale: "pentatonic", rootHz: 246.94, noteCadenceMs: 3400, reverbSize: 2.8, reverbWet: 0.38, lpfHz: 8400, hpfHz: 48,
    beatHz: 9.0, carrierHz: 172, binauralBlend: 0.16, isochronicBlend: 0, thunderChance: 0, bowlMode: true,
    atmosphere: "embers", swatch: "#a3e635", gradient: ["#1a2e05", "#4d7c0f", "#b45309"], symbol: "☕",
    orbPalette: [[163, 230, 53], [245, 158, 11], [20, 184, 166]],
    mix: { entrainment: 0.36, brown: 0.08, pinkWhite: 0.08, keys: 0.58, pad: 0.4, rain: 0.18, ocean: 0, wind: 0.08, hearth: 0.24, subBass: 0.04 }
  },
  {
    id: "candlelit-vault", name: "Candlelit Vault", tagline: "Rich warm stone acoustics and slow amber shimmer",
    category: "cozy", moodTags: ["Cozy", "Musical", "Minimal"], pillar: "meditate", subMode: "mindful-pause",
    scale: "minor9", rootHz: 196, noteCadenceMs: 3800, reverbSize: 4.3, reverbWet: 0.52, lpfHz: 7400, hpfHz: 44,
    beatHz: 6.8, carrierHz: 148, binauralBlend: 0.2, isochronicBlend: 0, thunderChance: 0,
    atmosphere: "embers", swatch: "#f59e0b", gradient: ["#1c1008", "#78350f", "#6d28d9"], symbol: "✦",
    orbPalette: [[245, 158, 11], [217, 119, 6], [139, 92, 246]],
    mix: { entrainment: 0.38, brown: 0.08, pinkWhite: 0.06, keys: 0.56, pad: 0.52, rain: 0, ocean: 0, wind: 0, hearth: 0.28, subBass: 0.08 }
  },
  {
    id: "wool-blanket", name: "Wool Blanket", tagline: "Thick gentle hush wrapped around soft warm pads",
    category: "cozy", moodTags: ["Cozy", "Sleep-Safe", "No Melody"], pillar: "sleep", subMode: "night-reset",
    scale: "pentatonic", rootHz: 174.61, noteCadenceMs: 5200, reverbSize: 3.4, reverbWet: 0.42, lpfHz: 4800, hpfHz: 38,
    beatHz: 2.0, carrierHz: 112, binauralBlend: 0.14, isochronicBlend: 0, thunderChance: 0,
    atmosphere: "oled-black", swatch: "#a78bfa", gradient: ["#1e1b4b", "#5b21b6", "#312e81"], symbol: "◒",
    orbPalette: [[167, 139, 250], [124, 58, 237], [96, 165, 250]],
    mix: { entrainment: 0.3, brown: 0.48, pinkWhite: 0.12, keys: 0.14, pad: 0.36, rain: 0, ocean: 0, wind: 0, hearth: 0.16, subBass: 0.18 }
  },

  // ==================== 6. ANALOG, VINYL & CAFE (6) ====================
  {
    id: "warm-vinyl", name: "Warm Vinyl", tagline: "Delicate dust crackle and mellow late-night keys",
    category: "analog", moodTags: ["Cozy", "Musical"], pillar: "meditate", subMode: "mindful-pause",
    scale: "minor9", rootHz: 207.65, noteCadenceMs: 2600, reverbSize: 2.4, reverbWet: 0.32, lpfHz: 7800, hpfHz: 48,
    beatHz: 7.2, carrierHz: 148, binauralBlend: 0.16, isochronicBlend: 0, thunderChance: 0,
    atmosphere: "embers", swatch: "#f59e0b", gradient: ["#271506", "#b45309", "#7c2d12"], symbol: "◎",
    orbPalette: [[245, 158, 11], [251, 146, 60], [168, 85, 247]],
    mix: { entrainment: 0.38, brown: 0.1, pinkWhite: 0.1, keys: 0.72, pad: 0.44, rain: 0.12, ocean: 0, wind: 0, hearth: 0.56, subBass: 0.06 }
  },
  {
    id: "rainy-jazz-cafe", name: "Rainy Jazz Cafe", tagline: "Rich minor 9th chords, gentle rain, vinyl glow",
    category: "analog", moodTags: ["Musical", "Cozy", "Pure Rain"], pillar: "focus", subMode: "creative-flow",
    scale: "minor9", rootHz: 220, noteCadenceMs: 2100, reverbSize: 2.6, reverbWet: 0.34, lpfHz: 8800, hpfHz: 46,
    beatHz: 12.8, carrierHz: 186, binauralBlend: 0.14, isochronicBlend: 0, thunderChance: 0,
    atmosphere: "rain-glass", swatch: "#fb923c", gradient: ["#1c1917", "#9a3412", "#0369a1"], symbol: "♪",
    orbPalette: [[251, 146, 60], [245, 158, 11], [56, 189, 248]],
    mix: { entrainment: 0.42, brown: 0.08, pinkWhite: 0.12, keys: 0.76, pad: 0.44, rain: 0.44, ocean: 0, wind: 0, hearth: 0.38, subBass: 0.06 }
  },
  {
    id: "cassette-tape", name: "Cassette Tape", tagline: "Soft analog warmth and nostalgic floating chords",
    category: "analog", moodTags: ["Cozy", "Musical"], pillar: "relax", subMode: "quiet-evening",
    scale: "dorian", rootHz: 196, noteCadenceMs: 2900, reverbSize: 2.5, reverbWet: 0.34, lpfHz: 6600, hpfHz: 52,
    beatHz: 9.2, carrierHz: 168, binauralBlend: 0.14, isochronicBlend: 0, thunderChance: 0,
    atmosphere: "gradient-drift", swatch: "#f472b6", gradient: ["#3b0764", "#a21caf", "#ea580c"], symbol: "▭",
    orbPalette: [[244, 114, 182], [251, 146, 60], [167, 139, 250]],
    mix: { entrainment: 0.38, brown: 0.12, pinkWhite: 0.16, keys: 0.66, pad: 0.48, rain: 0, ocean: 0, wind: 0, hearth: 0.46, subBass: 0.06 }
  },
  {
    id: "late-bakery", name: "Late Bakery", tagline: "Gentle morning glow, light keys, quiet warm air",
    category: "analog", moodTags: ["Cozy", "Bright", "Musical"], pillar: "focus", subMode: "light-work",
    scale: "pentatonic", rootHz: 261.63, noteCadenceMs: 2700, reverbSize: 2.3, reverbWet: 0.3, lpfHz: 9200, hpfHz: 52,
    beatHz: 14.2, carrierHz: 196, binauralBlend: 0.14, isochronicBlend: 0, thunderChance: 0,
    atmosphere: "embers", swatch: "#fbbf24", gradient: ["#451a03", "#d97706", "#ca8a04"], symbol: "○",
    orbPalette: [[251, 191, 36], [251, 146, 60], [254, 240, 138]],
    mix: { entrainment: 0.4, brown: 0.08, pinkWhite: 0.12, keys: 0.68, pad: 0.36, rain: 0.12, ocean: 0, wind: 0, hearth: 0.32, subBass: 0.04 }
  },
  {
    id: "lofi-attic", name: "Lo-Fi Attic", tagline: "Muted dusty keys and soft rain above the street",
    category: "analog", moodTags: ["Cozy", "Musical", "Pure Rain"], pillar: "focus", subMode: "reading-study",
    scale: "minor9", rootHz: 196, noteCadenceMs: 2500, reverbSize: 2.7, reverbWet: 0.36, lpfHz: 7200, hpfHz: 48,
    beatHz: 13.5, carrierHz: 184, binauralBlend: 0.16, isochronicBlend: 0, thunderChance: 0,
    atmosphere: "rain-glass", swatch: "#a855f7", gradient: ["#2e1065", "#7e22ce", "#0284c7"], symbol: "♫",
    orbPalette: [[168, 85, 247], [244, 114, 182], [56, 189, 248]],
    mix: { entrainment: 0.42, brown: 0.1, pinkWhite: 0.12, keys: 0.72, pad: 0.42, rain: 0.36, ocean: 0, wind: 0, hearth: 0.48, subBass: 0.07 }
  },
  {
    id: "midnight-diner", name: "Midnight Diner", tagline: "Quiet late-night rain, neon glass, warm Rhodes",
    category: "analog", moodTags: ["Cozy", "Musical"], pillar: "relax", subMode: "unwind",
    scale: "dorian", rootHz: 207.65, noteCadenceMs: 3000, reverbSize: 2.8, reverbWet: 0.36, lpfHz: 7600, hpfHz: 46,
    beatHz: 10.2, carrierHz: 174, binauralBlend: 0.16, isochronicBlend: 0, thunderChance: 0,
    atmosphere: "aurora", swatch: "#f43f5e", gradient: ["#1e1b4b", "#be123c", "#0f766e"], symbol: "◇",
    orbPalette: [[244, 63, 94], [56, 189, 248], [245, 158, 11]],
    mix: { entrainment: 0.38, brown: 0.1, pinkWhite: 0.1, keys: 0.64, pad: 0.44, rain: 0.3, ocean: 0, wind: 0, hearth: 0.34, subBass: 0.06 }
  },

  // ==================== 7. SANCTUARY & ACOUSTIC (6) ====================
  {
    id: "lantern-courtyard", name: "Lantern Courtyard", tagline: "Glassy pentatonic chimes, soft breeze, warm night",
    category: "sanctuary", moodTags: ["Musical", "Minimal"], pillar: "meditate", subMode: "open-awareness",
    scale: "pentatonic", rootHz: 261.63, noteCadenceMs: 3100, reverbSize: 4.2, reverbWet: 0.54, lpfHz: 9600, hpfHz: 48,
    beatHz: 6.5, carrierHz: 136.1, binauralBlend: 0.2, isochronicBlend: 0, thunderChance: 0, bowlMode: true,
    atmosphere: "embers", swatch: "#f472b6", gradient: ["#3b0764", "#be185d", "#d97706"], symbol: "◈",
    orbPalette: [[244, 114, 182], [245, 158, 11], [109, 40, 217]],
    mix: { entrainment: 0.36, brown: 0.06, pinkWhite: 0.06, keys: 0.58, pad: 0.46, rain: 0.2, ocean: 0, wind: 0.26, hearth: 0.12, subBass: 0.05 }
  },
  {
    id: "temple-bells", name: "Temple Bells", tagline: "Luminous harmonic bells suspended in deep reverb",
    category: "sanctuary", moodTags: ["Musical", "Bright", "Minimal"], pillar: "meditate", subMode: "sound-bath",
    scale: "pentatonic", rootHz: 272.2, noteCadenceMs: 3400, reverbSize: 4.8, reverbWet: 0.62, lpfHz: 10200, hpfHz: 52,
    beatHz: 4.8, carrierHz: 136.1, binauralBlend: 0.24, isochronicBlend: 0, thunderChance: 0, bowlMode: true,
    atmosphere: "stardust", swatch: "#fbbf24", gradient: ["#451a03", "#b45309", "#4c1d95"], symbol: "◉",
    orbPalette: [[251, 191, 36], [245, 158, 11], [167, 139, 250]],
    mix: { entrainment: 0.36, brown: 0.04, pinkWhite: 0.04, keys: 0.52, pad: 0.56, rain: 0, ocean: 0, wind: 0.14, hearth: 0, subBass: 0.06 }
  },
  {
    id: "zen-garden", name: "Zen Garden", tagline: "Hushed courtyard air, sparse resonant water tones",
    category: "sanctuary", moodTags: ["Minimal", "Musical"], pillar: "meditate", subMode: "stillness",
    scale: "pentatonic", rootHz: 246.94, noteCadenceMs: 4000, reverbSize: 4.0, reverbWet: 0.5, lpfHz: 8800, hpfHz: 50,
    beatHz: 5.2, carrierHz: 140, binauralBlend: 0.2, isochronicBlend: 0, thunderChance: 0, bowlMode: true,
    atmosphere: "forest-mist", swatch: "#2dd4bf", gradient: ["#042f2e", "#115e59", "#4d7c0f"], symbol: "◯",
    orbPalette: [[45, 212, 191], [163, 230, 53], [245, 158, 11]],
    mix: { entrainment: 0.34, brown: 0.05, pinkWhite: 0.06, keys: 0.48, pad: 0.42, rain: 0.12, ocean: 0.16, wind: 0.32, hearth: 0, subBass: 0.04 }
  },
  {
    id: "tibetan-dawn", name: "Tibetan Dawn", tagline: "Warm singing-bowl overtones over mountain stillness",
    category: "sanctuary", moodTags: ["Musical", "Sleep-Safe"], pillar: "meditate", subMode: "sound-bath",
    scale: "lydian", rootHz: 256, noteCadenceMs: 3800, reverbSize: 4.9, reverbWet: 0.6, lpfHz: 8400, hpfHz: 46,
    beatHz: 5.0, carrierHz: 136.1, binauralBlend: 0.24, isochronicBlend: 0, thunderChance: 0, bowlMode: true,
    atmosphere: "aurora", swatch: "#fb7185", gradient: ["#4c0519", "#9f1239", "#d97706"], symbol: "☸",
    orbPalette: [[251, 113, 133], [245, 158, 11], [124, 58, 237]],
    mix: { entrainment: 0.38, brown: 0.05, pinkWhite: 0.04, keys: 0.46, pad: 0.6, rain: 0, ocean: 0, wind: 0.22, hearth: 0, subBass: 0.07 }
  },
  {
    id: "stone-cloister", name: "Stone Cloister", tagline: "Cathedral-calm reverberation and solemn soft chords",
    category: "sanctuary", moodTags: ["Musical", "Minimal"], pillar: "focus", subMode: "reading-study",
    scale: "dorian", rootHz: 196, noteCadenceMs: 3800, reverbSize: 5.0, reverbWet: 0.58, lpfHz: 7800, hpfHz: 48,
    beatHz: 11.5, carrierHz: 176, binauralBlend: 0.2, isochronicBlend: 0, thunderChance: 0, bowlMode: true,
    atmosphere: "stardust", swatch: "#c084fc", gradient: ["#1e1b4b", "#581c87", "#334155"], symbol: "⌒",
    orbPalette: [[192, 132, 252], [148, 163, 184], [99, 102, 241]],
    mix: { entrainment: 0.38, brown: 0.06, pinkWhite: 0.06, keys: 0.54, pad: 0.54, rain: 0.08, ocean: 0, wind: 0.14, hearth: 0, subBass: 0.06 }
  },
  {
    id: "wind-chime-porch", name: "Wind Chime Porch", tagline: "Gentle breeze touching bright porch chimes at dusk",
    category: "sanctuary", moodTags: ["Bright", "Musical"], pillar: "relax", subMode: "unwind",
    scale: "lydian", rootHz: 293.66, noteCadenceMs: 2800, reverbSize: 3.8, reverbWet: 0.48, lpfHz: 10800, hpfHz: 54,
    beatHz: 10.4, carrierHz: 182, binauralBlend: 0.16, isochronicBlend: 0, thunderChance: 0, bowlMode: true,
    atmosphere: "forest-mist", swatch: "#38bdf8", gradient: ["#082f49", "#0d9488", "#fbbf24"], symbol: "⌠",
    orbPalette: [[56, 189, 248], [251, 191, 36], [52, 211, 153]],
    mix: { entrainment: 0.36, brown: 0.04, pinkWhite: 0.08, keys: 0.58, pad: 0.38, rain: 0.1, ocean: 0, wind: 0.46, hearth: 0, subBass: 0.04 }
  },

  // ==================== 8. COSMIC, DRONE & PURE NOISE (6) ====================
  {
    id: "silent-orbit", name: "Silent Orbit", tagline: "Weightless drifting chords floating above deep space",
    category: "cosmic", moodTags: ["Minimal", "Sleep-Safe", "Musical"], pillar: "sleep", subMode: "power-nap",
    scale: "lydian", rootHz: 220, noteCadenceMs: 4200, reverbSize: 4.8, reverbWet: 0.58, lpfHz: 7400, hpfHz: 42,
    beatHz: 4.0, carrierHz: 138, binauralBlend: 0.24, isochronicBlend: 0, thunderChance: 0,
    atmosphere: "stardust", swatch: "#a78bfa", gradient: ["#09051d", "#4c1d95", "#0284c7"], symbol: "⋆",
    orbPalette: [[167, 139, 250], [96, 165, 250], [49, 46, 129]],
    mix: { entrainment: 0.38, brown: 0.12, pinkWhite: 0.06, keys: 0.4, pad: 0.62, rain: 0, ocean: 0, wind: 0.14, hearth: 0, subBass: 0.14 }
  },
  {
    id: "deep-submergence", name: "Deep Submergence", tagline: "Warm deep velvet blanket for unbroken overnight rest",
    category: "cosmic", moodTags: ["Deep Bass", "Sleep-Safe", "No Melody"], pillar: "sleep", subMode: "deep-rest",
    scale: "minor9", rootHz: 164.81, noteCadenceMs: 6000, reverbSize: 4.8, reverbWet: 0.5, lpfHz: 2600, hpfHz: 28,
    beatHz: 1.8, carrierHz: 108, binauralBlend: 0.2, isochronicBlend: 0, thunderChance: 0.12,
    atmosphere: "oled-black", swatch: "#7c3aed", gradient: ["#070414", "#3b0764", "#1e3a8a"], symbol: "●",
    orbPalette: [[124, 58, 237], [59, 130, 246], [30, 27, 75]],
    mix: { entrainment: 0.34, brown: 0.64, pinkWhite: 0.02, keys: 0.06, pad: 0.28, rain: 0, ocean: 0.18, wind: 0, hearth: 0, subBass: 0.46 }
  },
  {
    id: "pink-velvet", name: "Pink Velvet", tagline: "Silky balanced hush that gently masks distractions",
    category: "cosmic", moodTags: ["No Melody", "Minimal", "Sleep-Safe"], pillar: "focus", subMode: "deep-work",
    scale: "pentatonic", rootHz: 220, noteCadenceMs: 6000, reverbSize: 3.0, reverbWet: 0.28, lpfHz: 7200, hpfHz: 42,
    beatHz: 15.0, carrierHz: 196, binauralBlend: 0.2, isochronicBlend: 0.06, thunderChance: 0,
    atmosphere: "gradient-drift", swatch: "#f472b6", gradient: ["#1f1024", "#9d174d", "#6366f1"], symbol: "◌",
    orbPalette: [[244, 114, 182], [192, 132, 252], [99, 102, 241]],
    mix: { entrainment: 0.56, brown: 0.26, pinkWhite: 0.72, keys: 0, pad: 0.08, rain: 0, ocean: 0, wind: 0, hearth: 0, subBass: 0.08 }
  },
  {
    id: "pure-brown-blanket", name: "Pure Brown Blanket", tagline: "Smooth steady velvet wash with zero distracting melody",
    category: "cosmic", moodTags: ["No Melody", "Deep Bass", "Sleep-Safe"], pillar: "focus", subMode: "deep-work",
    scale: "dorian", rootHz: 174.61, noteCadenceMs: 6500, reverbSize: 2.6, reverbWet: 0.22, lpfHz: 3200, hpfHz: 34,
    beatHz: 14.0, carrierHz: 180, binauralBlend: 0.14, isochronicBlend: 0.04, thunderChance: 0,
    atmosphere: "oled-black", swatch: "#d97706", gradient: ["#17100c", "#78350f", "#27272a"], symbol: "■",
    orbPalette: [[217, 119, 6], [120, 53, 15], [168, 162, 158]],
    mix: { entrainment: 0.52, brown: 0.72, pinkWhite: 0.12, keys: 0, pad: 0, rain: 0, ocean: 0, wind: 0, hearth: 0, subBass: 0.26 }
  },
  {
    id: "zero-g-hum", name: "Zero-G Hum", tagline: "Hypnotic cabin resonance and wide deep-space calm",
    category: "cosmic", moodTags: ["Deep Bass", "No Melody", "Minimal"], pillar: "sleep", subMode: "deep-rest",
    scale: "lydian", rootHz: 164.81, noteCadenceMs: 5800, reverbSize: 4.7, reverbWet: 0.54, lpfHz: 4600, hpfHz: 30,
    beatHz: 3.0, carrierHz: 120, binauralBlend: 0.28, isochronicBlend: 0.06, thunderChance: 0,
    atmosphere: "stardust", swatch: "#818cf8", gradient: ["#020617", "#312e81", "#0f766e"], symbol: "◎",
    orbPalette: [[129, 140, 248], [45, 212, 191], [76, 29, 149]],
    mix: { entrainment: 0.44, brown: 0.52, pinkWhite: 0.08, keys: 0.04, pad: 0.42, rain: 0, ocean: 0, wind: 0, hearth: 0, subBass: 0.38 }
  },
  {
    id: "emerald-void", name: "Emerald Void", tagline: "Aurora-lit silence with deep velvet pads and shimmer",
    category: "cosmic", moodTags: ["Minimal", "Musical", "Sleep-Safe"], pillar: "meditate", subMode: "open-awareness",
    scale: "lydian", rootHz: 220, noteCadenceMs: 4200, reverbSize: 4.9, reverbWet: 0.58, lpfHz: 7800, hpfHz: 40,
    beatHz: 6.0, carrierHz: 140, binauralBlend: 0.26, isochronicBlend: 0, thunderChance: 0, bowlMode: true,
    atmosphere: "aurora", swatch: "#10b981", gradient: ["#022c22", "#065f46", "#312e81"], symbol: "✧",
    orbPalette: [[16, 185, 129], [56, 189, 248], [139, 92, 246]],
    mix: { entrainment: 0.4, brown: 0.14, pinkWhite: 0.06, keys: 0.34, pad: 0.58, rain: 0, ocean: 0, wind: 0.16, hearth: 0, subBass: 0.12 }
  }
];

export const SENSORY_WORLDS: SensoryWorld[] = SEEDS;

export function getWorldById(id: string): SensoryWorld {
  return SENSORY_WORLDS.find((w) => w.id === id) ?? SENSORY_WORLDS[0];
}
