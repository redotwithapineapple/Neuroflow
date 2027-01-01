import type {
  AtmosphereSceneId,
  ChimeVoice,
  MilestoneId,
  MixLevels,
  MusicDensity,
  OrbStyleId,
  SessionStats,
  ThemeLightingRig,
  ThemePreset,
  UiSoundPack
} from "../audio/types";
import { hexToRgb } from "../lib/colorHarmony";

function buildTheme(
  id: string,
  name: string,
  description: string,
  lighting: ThemeLightingRig,
  memberOnly?: boolean
): ThemePreset {
  return {
    id,
    name,
    description,
    memberOnly,
    bgBase: lighting.bgBase,
    surfaceTint: lighting.glassTint,
    accent: lighting.orbMid,
    accentSecondary: lighting.orbEdge,
    orbCore: lighting.orbCore,
    orbPalette: [
      hexToRgb(lighting.orbCore),
      hexToRgb(lighting.orbMid),
      hexToRgb(lighting.orbEdge)
    ],
    gradient: [lighting.bgBase, lighting.orbMid, lighting.orbEdge],
    lighting
  };
}

// 28 vivid visual themes: 14 free core + 14 Member · Free ($0 with Publik sign-in)
// Every theme carries a unique 12-slot ThemeLightingRig with cinema split lighting.
export const THEME_PRESETS: ThemePreset[] = [
  // ==================== 14 FREE CORE THEMES ====================
  buildTheme(
    "obsidian-indigo",
    "Obsidian Indigo",
    "Deep midnight slate with crisp indigo glow",
    {
      orbCore: "#c4b5fd",
      orbMid: "#6366f1",
      orbEdge: "#a855f7",
      bgBase: "#070713",
      glassTint: "#15142d",
      sceneKeyLight: "#ffd29d",
      sceneAmbientShadow: "#12112a",
      contrastWeather: "#bae6fd",
      contrastBokeh: "#fde68a",
      dustTint: "#e0e7ff",
      rimGlow: "#818cf8",
      textGlow: "#a5b4fc"
    }
  ),
  buildTheme(
    "kyoto-jade",
    "Kyoto Jade",
    "Rich emerald sanctuary green and luminous jade",
    {
      orbCore: "#a7f3d0",
      orbMid: "#10b981",
      orbEdge: "#22d3ee",
      bgBase: "#04110c",
      glassTint: "#0b241a",
      sceneKeyLight: "#fcd38d",
      sceneAmbientShadow: "#0c2119",
      contrastWeather: "#dbeafe",
      contrastBokeh: "#fde68a",
      dustTint: "#d1fae5",
      rimGlow: "#34d399",
      textGlow: "#6ee7b7"
    }
  ),
  buildTheme(
    "midnight-rose",
    "Midnight Rose",
    "Unmistakable crimson velvet and vivid rose glow",
    {
      orbCore: "#fecdd3",
      orbMid: "#e11d48",
      orbEdge: "#c026d3",
      bgBase: "#14050b",
      glassTint: "#2c0c18",
      sceneKeyLight: "#ff9cb8",
      sceneAmbientShadow: "#260a15",
      contrastWeather: "#99f6e4",
      contrastBokeh: "#ffd6a5",
      dustTint: "#ffe4e6",
      rimGlow: "#fb7185",
      textGlow: "#fda4af"
    }
  ),
  buildTheme(
    "cyber-teal",
    "Cyber Teal",
    "Electric cyan clarity over deep carbon glass",
    {
      orbCore: "#a5f3fc",
      orbMid: "#06b6d4",
      orbEdge: "#3b82f6",
      bgBase: "#030e14",
      glassTint: "#07212e",
      sceneKeyLight: "#67e8f9",
      sceneAmbientShadow: "#081e29",
      contrastWeather: "#f9a8d4",
      contrastBokeh: "#fde68a",
      dustTint: "#cffafe",
      rimGlow: "#22d3ee",
      textGlow: "#67e8f9"
    }
  ),
  buildTheme(
    "nordic-slate",
    "Nordic Slate",
    "Cool stone minimalist slate with frosty silver",
    {
      orbCore: "#e2e8f0",
      orbMid: "#64748b",
      orbEdge: "#38bdf8",
      bgBase: "#070b10",
      glassTint: "#141d28",
      sceneKeyLight: "#f7c98f",
      sceneAmbientShadow: "#131c26",
      contrastWeather: "#cbd5e1",
      contrastBokeh: "#fef08a",
      dustTint: "#e2e8f0",
      rimGlow: "#94a3b8",
      textGlow: "#cbd5e1"
    }
  ),
  buildTheme(
    "matcha-calm",
    "Matcha Calm",
    "Botanical tea-leaf lime and sunlit moss",
    {
      orbCore: "#ecfccb",
      orbMid: "#84cc16",
      orbEdge: "#14b8a6",
      bgBase: "#080f05",
      glassTint: "#15240d",
      sceneKeyLight: "#fde68a",
      sceneAmbientShadow: "#15210e",
      contrastWeather: "#cbd5e1",
      contrastBokeh: "#fed7aa",
      dustTint: "#ecfccb",
      rimGlow: "#a3e635",
      textGlow: "#bef264"
    }
  ),
  buildTheme(
    "deep-abyss",
    "Deep Abyss",
    "Ocean trench cobalt and bright marine shimmer",
    {
      orbCore: "#93c5fd",
      orbMid: "#2563eb",
      orbEdge: "#06b6d4",
      bgBase: "#020814",
      glassTint: "#071730",
      sceneKeyLight: "#7dd3fc",
      sceneAmbientShadow: "#061429",
      contrastWeather: "#e0f2fe",
      contrastBokeh: "#fed7aa",
      dustTint: "#bae6fd",
      rimGlow: "#60a5fa",
      textGlow: "#93c5fd"
    }
  ),
  buildTheme(
    "warm-sepia-night",
    "Warm Sepia Night",
    "Candlelit copper parchment for tired eyes",
    {
      orbCore: "#ffe1b5",
      orbMid: "#d97724",
      orbEdge: "#c2414c",
      bgBase: "#140b07",
      glassTint: "#2b1810",
      sceneKeyLight: "#ffc77a",
      sceneAmbientShadow: "#23140e",
      contrastWeather: "#7da3bf",
      contrastBokeh: "#ffd89b",
      dustTint: "#ffe4b5",
      rimGlow: "#e89852",
      textGlow: "#f8c88c"
    }
  ),
  buildTheme(
    "lavender-fog",
    "Lavender Fog",
    "Dreamy twilight violet and radiant lilac mist",
    {
      orbCore: "#f5d0fe",
      orbMid: "#a855f7",
      orbEdge: "#6366f1",
      bgBase: "#0d0716",
      glassTint: "#1e1033",
      sceneKeyLight: "#f0abfc",
      sceneAmbientShadow: "#1a0f2c",
      contrastWeather: "#a7f3d0",
      contrastBokeh: "#fef08a",
      dustTint: "#f3e8ff",
      rimGlow: "#c084fc",
      textGlow: "#d8b4fe"
    }
  ),
  buildTheme(
    "pure-oled-black",
    "Pure OLED Black",
    "True zero-light black for battery & sleep",
    {
      orbCore: "#e4e4e7",
      orbMid: "#71717a",
      orbEdge: "#3f3f46",
      bgBase: "#000000",
      glassTint: "#0a0a0c",
      sceneKeyLight: "#f4f4f5",
      sceneAmbientShadow: "#050507",
      contrastWeather: "#a1a1aa",
      contrastBokeh: "#fef3c7",
      dustTint: "#d4d4d8",
      rimGlow: "#a1a1aa",
      textGlow: "#e4e4e7"
    }
  ),
  buildTheme(
    "forest-canopy",
    "Forest Canopy",
    "Deep evergreen pine and warm fern radiance",
    {
      orbCore: "#bbf7d0",
      orbMid: "#16a34a",
      orbEdge: "#0d9488",
      bgBase: "#051107",
      glassTint: "#0c2310",
      sceneKeyLight: "#fde68a",
      sceneAmbientShadow: "#0a1f0e",
      contrastWeather: "#e0e7ff",
      contrastBokeh: "#fed7aa",
      dustTint: "#dcfce7",
      rimGlow: "#4ade80",
      textGlow: "#86efac"
    }
  ),
  buildTheme(
    "sunset-coral",
    "Sunset Coral",
    "Bright coral horizon fading into warm peach",
    {
      orbCore: "#ffd6cc",
      orbMid: "#f97352",
      orbEdge: "#e11d74",
      bgBase: "#150706",
      glassTint: "#2b100d",
      sceneKeyLight: "#ffbe8f",
      sceneAmbientShadow: "#240d0a",
      contrastWeather: "#93c5fd",
      contrastBokeh: "#fef08a",
      dustTint: "#ffe4d6",
      rimGlow: "#fb7185",
      textGlow: "#fda4af"
    }
  ),
  buildTheme(
    "monochrome-ink",
    "Monochrome Ink",
    "Crisp gallery silver and obsidian charcoal",
    {
      orbCore: "#f4f4f5",
      orbMid: "#9ca3af",
      orbEdge: "#64748b",
      bgBase: "#08080a",
      glassTint: "#16161b",
      sceneKeyLight: "#e5e7eb",
      sceneAmbientShadow: "#121217",
      contrastWeather: "#bae6fd",
      contrastBokeh: "#fef3c7",
      dustTint: "#f3f4f6",
      rimGlow: "#d4d4d8",
      textGlow: "#e4e4e7"
    }
  ),
  buildTheme(
    "cobalt-electric",
    "Cobalt Electric",
    "Sharp royal sapphire and sky pulse clarity",
    {
      orbCore: "#bfdbfe",
      orbMid: "#3b82f6",
      orbEdge: "#8b5cf6",
      bgBase: "#030816",
      glassTint: "#0a1634",
      sceneKeyLight: "#ffd6a5",
      sceneAmbientShadow: "#08122b",
      contrastWeather: "#fde68a",
      contrastBokeh: "#fed7aa",
      dustTint: "#dbeafe",
      rimGlow: "#38bdf8",
      textGlow: "#60a5fa"
    }
  ),

  // ==================== 14 MEMBER · FREE THEMES ($0 with Publik sign-in) ====================
  buildTheme(
    "ember-velvet",
    "Ember Velvet",
    "Glowing hearth orange and rich amber sparks",
    {
      orbCore: "#ffd296",
      orbMid: "#f97316",
      orbEdge: "#f43f5e",
      bgBase: "#130805",
      glassTint: "#2a130b",
      sceneKeyLight: "#ffb366",
      sceneAmbientShadow: "#24110b",
      contrastWeather: "#7fb2d9",
      contrastBokeh: "#ffd79a",
      dustTint: "#ffcf8f",
      rimGlow: "#fb923c",
      textGlow: "#fdba74"
    },
    true
  ),
  buildTheme(
    "sakura-dusk",
    "Sakura Dusk",
    "Bright blossom pink and twilight orchid",
    {
      orbCore: "#ffd1e8",
      orbMid: "#f472b6",
      orbEdge: "#a78bfa",
      bgBase: "#130711",
      glassTint: "#281123",
      sceneKeyLight: "#ffb8d9",
      sceneAmbientShadow: "#240f20",
      contrastWeather: "#a5f3fc",
      contrastBokeh: "#fde68a",
      dustTint: "#fce7f3",
      rimGlow: "#f472b6",
      textGlow: "#f9a8d4"
    },
    true
  ),
  buildTheme(
    "solar-gold",
    "Solar Gold",
    "Radiant sunlit gold over warm dark bronze",
    {
      orbCore: "#fef08a",
      orbMid: "#f59e0b",
      orbEdge: "#ef4444",
      bgBase: "#120b03",
      glassTint: "#2a1a07",
      sceneKeyLight: "#fcd34d",
      sceneAmbientShadow: "#231708",
      contrastWeather: "#93c5fd",
      contrastBokeh: "#fff3b0",
      dustTint: "#fef3c7",
      rimGlow: "#fbbf24",
      textGlow: "#fde047"
    },
    true
  ),
  buildTheme(
    "aurora-prism",
    "Aurora Prism",
    "Vivid polar teal melting into electric violet",
    {
      orbCore: "#a7f3d0",
      orbMid: "#38bdf8",
      orbEdge: "#e879f9",
      bgBase: "#050a14",
      glassTint: "#0e192e",
      sceneKeyLight: "#5eead4",
      sceneAmbientShadow: "#0c172b",
      contrastWeather: "#e0f2fe",
      contrastBokeh: "#f9a8d4",
      dustTint: "#ccfbf1",
      rimGlow: "#34d399",
      textGlow: "#7dd3fc"
    },
    true
  ),
  buildTheme(
    "crimson-noir",
    "Crimson Noir",
    "Dramatic ruby red over deep velvet obsidian",
    {
      orbCore: "#fecaca",
      orbMid: "#dc2626",
      orbEdge: "#db2777",
      bgBase: "#140305",
      glassTint: "#2a070b",
      sceneKeyLight: "#fca5a5",
      sceneAmbientShadow: "#220609",
      contrastWeather: "#a5f3fc",
      contrastBokeh: "#fde68a",
      dustTint: "#fee2e2",
      rimGlow: "#f87171",
      textGlow: "#fca5a5"
    },
    true
  ),
  buildTheme(
    "tokyo-neon",
    "Tokyo Neon",
    "Rain-soaked hot magenta and electric cyan",
    {
      orbCore: "#ffc4e5",
      orbMid: "#ff2e93",
      orbEdge: "#9333ea",
      bgBase: "#110416",
      glassTint: "#23092c",
      sceneKeyLight: "#ff7ac3",
      sceneAmbientShadow: "#1d0724",
      contrastWeather: "#22d3ee",
      contrastBokeh: "#fef08a",
      dustTint: "#fbcfe8",
      rimGlow: "#f43f5e",
      textGlow: "#f472b6"
    },
    true
  ),
  buildTheme(
    "amethyst-royal",
    "Amethyst Royal",
    "Rich jewel-tone plum and radiant magenta",
    {
      orbCore: "#f5d0fe",
      orbMid: "#c026d3",
      orbEdge: "#7c3aed",
      bgBase: "#100519",
      glassTint: "#210a32",
      sceneKeyLight: "#f0abfc",
      sceneAmbientShadow: "#1b0829",
      contrastWeather: "#86efac",
      contrastBokeh: "#fde68a",
      dustTint: "#fae8ff",
      rimGlow: "#e879f9",
      textGlow: "#f0abfc"
    },
    true
  ),
  buildTheme(
    "sahara-amber",
    "Sahara Amber",
    "Desert dune terracotta and warm honey light",
    {
      orbCore: "#fed7aa",
      orbMid: "#ea580c",
      orbEdge: "#ca8a04",
      bgBase: "#150a04",
      glassTint: "#2b1509",
      sceneKeyLight: "#fdba74",
      sceneAmbientShadow: "#241107",
      contrastWeather: "#7dd3fc",
      contrastBokeh: "#fef08a",
      dustTint: "#ffedd5",
      rimGlow: "#fb923c",
      textGlow: "#fdba74"
    },
    true
  ),
  buildTheme(
    "mint-vapor",
    "Mint Vapor",
    "Crisp spearmint radiance with bright seafoam",
    {
      orbCore: "#ccfbf1",
      orbMid: "#14b8a6",
      orbEdge: "#38bdf8",
      bgBase: "#03120f",
      glassTint: "#07251f",
      sceneKeyLight: "#fde68a",
      sceneAmbientShadow: "#061e19",
      contrastWeather: "#fecdd3",
      contrastBokeh: "#fef08a",
      dustTint: "#d1fae5",
      rimGlow: "#2dd4bf",
      textGlow: "#5eead4"
    },
    true
  ),
  buildTheme(
    "ultraviolet-pulse",
    "Ultraviolet Pulse",
    "Vibrant neon violet with bright orchid energy",
    {
      orbCore: "#ddd6fe",
      orbMid: "#7c3aed",
      orbEdge: "#d946ef",
      bgBase: "#0c0418",
      glassTint: "#1a0a30",
      sceneKeyLight: "#c4b5fd",
      sceneAmbientShadow: "#150828",
      contrastWeather: "#bef264",
      contrastBokeh: "#fde68a",
      dustTint: "#ede9fe",
      rimGlow: "#a78bfa",
      textGlow: "#c4b5fd"
    },
    true
  ),
  buildTheme(
    "jade-oled",
    "Jade OLED",
    "Pure black display lit by vivid emerald lines",
    {
      orbCore: "#a7f3d0",
      orbMid: "#059669",
      orbEdge: "#06b6d4",
      bgBase: "#000000",
      glassTint: "#04120c",
      sceneKeyLight: "#6ee7b7",
      sceneAmbientShadow: "#030e09",
      contrastWeather: "#fda4af",
      contrastBokeh: "#fef08a",
      dustTint: "#d1fae5",
      rimGlow: "#10b981",
      textGlow: "#34d399"
    },
    true
  ),
  buildTheme(
    "rose-oled",
    "Rose OLED",
    "Pure black display lit by glowing ruby rose",
    {
      orbCore: "#fecdd3",
      orbMid: "#f43f5e",
      orbEdge: "#a855f7",
      bgBase: "#000000",
      glassTint: "#14040a",
      sceneKeyLight: "#fda4af",
      sceneAmbientShadow: "#0f0308",
      contrastWeather: "#67e8f9",
      contrastBokeh: "#fde68a",
      dustTint: "#ffe4e6",
      rimGlow: "#fb7185",
      textGlow: "#fda4af"
    },
    true
  ),
  buildTheme(
    "golden-hour",
    "Golden Hour",
    "Warm tangerine sunset melting into sunlit rose",
    {
      orbCore: "#fde68a",
      orbMid: "#fb923c",
      orbEdge: "#f43f5e",
      bgBase: "#160906",
      glassTint: "#2d130d",
      sceneKeyLight: "#fcd34d",
      sceneAmbientShadow: "#250f0a",
      contrastWeather: "#818cf8",
      contrastBokeh: "#fef3c7",
      dustTint: "#fef3c7",
      rimGlow: "#f59e0b",
      textGlow: "#fbbf24"
    },
    true
  ),
  buildTheme(
    "glacial-prism",
    "Glacial Prism",
    "Bright arctic turquoise with shimmering lime",
    {
      orbCore: "#cffafe",
      orbMid: "#0891b2",
      orbEdge: "#22c55e",
      bgBase: "#031012",
      glassTint: "#072125",
      sceneKeyLight: "#67e8f9",
      sceneAmbientShadow: "#061b1e",
      contrastWeather: "#fbcfe8",
      contrastBokeh: "#fef08a",
      dustTint: "#e0f2fe",
      rimGlow: "#22d3ee",
      textGlow: "#67e8f9"
    },
    true
  )
];

export const ORB_STYLES: { id: OrbStyleId; name: string; desc: string; memberOnly?: boolean }[] = [
  { id: "liquid", name: "Liquid Aura", desc: "Layered morphing plasma petals" },
  { id: "rings", name: "Harmonic Rings", desc: "Phase-offset wave ellipses" },
  { id: "minimal", name: "Minimal Core", desc: "Ultra-dim sleep breathing halo" },
  { id: "constellation", name: "Constellation", desc: "Orbital star nodes & filaments", memberOnly: true },
  { id: "horizon", name: "Pulse Horizon", desc: "Circular spectrum wave ring", memberOnly: true },
  { id: "lotus", name: "Lotus Mandala", desc: "Blooming geometric petals", memberOnly: true },
  { id: "aurora-ribbon", name: "Aurora Ribbon", desc: "Flowing woven light ribbons", memberOnly: true },
  { id: "prism-bloom", name: "Prism Bloom", desc: "Faceted rotating crystal rings", memberOnly: true },
  { id: "solar-flare", name: "Solar Flare", desc: "Radiant corona wisps & glow", memberOnly: true }
];

export const ATMOSPHERE_SCENES: { id: AtmosphereSceneId; name: string; desc: string; memberOnly?: boolean }[] = [
  { id: "aurora", name: "Aurora Silk", desc: "Flowing translucent color ribbons" },
  { id: "rain-glass", name: "Rain on Glass", desc: "Rain streaks & soft bokeh lights" },
  { id: "embers", name: "Ember & Dust", desc: "Warm drifting sparks & motes" },
  { id: "stardust", name: "Stardust Drift", desc: "Deep-space parallax nebula" },
  { id: "caustics", name: "Water Caustics", desc: "Moonlit ripples & shimmer" },
  { id: "forest-mist", name: "Forest Mist", desc: "Soft shafts of canopy light" },
  { id: "gradient-drift", name: "Gradient Drift", desc: "Minimal morphing color mesh" },
  { id: "oled-black", name: "Pure OLED", desc: "Energy-saving true black" },
  { id: "prism-waves", name: "Prism Waves", desc: "Sweeping silky interference arcs", memberOnly: true },
  { id: "neon-rain", name: "Neon Horizon", desc: "Luminous angled drift lines & glow", memberOnly: true },
  { id: "solar-veil", name: "Velvet Nebula", desc: "Rich layered luminous clouds", memberOnly: true }
];

export const UI_SOUND_PACKS: { id: UiSoundPack; name: string; memberOnly?: boolean }[] = [
  { id: "wood", name: "Soft Wood" },
  { id: "glass", name: "Glass" },
  { id: "analog", name: "Analog" },
  { id: "muted", name: "Muted" },
  { id: "crystal", name: "Crystal", memberOnly: true },
  { id: "velvet", name: "Velvet", memberOnly: true }
];

export const CHIME_VOICES: { id: ChimeVoice; name: string; memberOnly?: boolean }[] = [
  { id: "felt-bell", name: "Felt Bell" },
  { id: "glass-ping", name: "Glass Ping" },
  { id: "marimba", name: "Warm Marimba", memberOnly: true },
  { id: "bowl", name: "Bowl Resonance", memberOnly: true },
  { id: "harp", name: "Celestial Harp", memberOnly: true },
  { id: "kalimba", name: "Kalimba Spark", memberOnly: true }
];

// Full coherent 10-layer macro snapshots
export interface MixerMacro {
  id: string;
  label: string;
  description: string;
  mix: MixLevels;
  lpfHz: number;
  binauralBlend: number;
  isochronicBlend: number;
  musicDensity: MusicDensity;
}

export const MIXER_MACROS: MixerMacro[] = [
  {
    id: "more-melody",
    label: "More Melody",
    description: "Forward felt piano & warm harmonic pads",
    mix: { entrainment: 0.28, brown: 0.08, pinkWhite: 0.06, keys: 0.84, pad: 0.62, rain: 0.1, ocean: 0, wind: 0.06, hearth: 0.08, subBass: 0.05 },
    lpfHz: 10800, binauralBlend: 0.16, isochronicBlend: 0.02, musicDensity: "lush"
  },
  {
    id: "pure-focus",
    label: "Pure Focus Noise",
    description: "Warm masking wash & smooth pulse, no melody",
    mix: { entrainment: 0.54, brown: 0.24, pinkWhite: 0.12, keys: 0, pad: 0.22, rain: 0, ocean: 0, wind: 0.05, hearth: 0, subBass: 0.08 },
    lpfHz: 3200, binauralBlend: 0.22, isochronicBlend: 0.06, musicDensity: "sparse"
  },
  {
    id: "rain-heavy",
    label: "Rain Heavy",
    description: "Rich canopy rainfall with sparse piano",
    mix: { entrainment: 0.26, brown: 0.12, pinkWhite: 0.08, keys: 0.34, pad: 0.26, rain: 0.9, ocean: 0, wind: 0.24, hearth: 0.08, subBass: 0.06 },
    lpfHz: 8600, binauralBlend: 0.14, isochronicBlend: 0, musicDensity: "sparse"
  },
  {
    id: "cozy-warmth",
    label: "Cozy Warmth",
    description: "Delicate hearth crackle, soft rain & Rhodes",
    mix: { entrainment: 0.28, brown: 0.12, pinkWhite: 0.06, keys: 0.64, pad: 0.46, rain: 0.28, ocean: 0, wind: 0, hearth: 0.7, subBass: 0.06 },
    lpfHz: 7400, binauralBlend: 0.14, isochronicBlend: 0, musicDensity: "balanced"
  },
  {
    id: "airy-minimal",
    label: "Airy Minimal",
    description: "Open sky breeze and light glass resonance",
    mix: { entrainment: 0.24, brown: 0.04, pinkWhite: 0.12, keys: 0.36, pad: 0.38, rain: 0, ocean: 0.08, wind: 0.32, hearth: 0, subBass: 0.03 },
    lpfHz: 6200, binauralBlend: 0.18, isochronicBlend: 0, musicDensity: "sparse"
  },
  {
    id: "bass-blanket",
    label: "Bass Blanket",
    description: "Deep velvet brown noise & grounded drone",
    mix: { entrainment: 0.32, brown: 0.52, pinkWhite: 0.02, keys: 0.08, pad: 0.34, rain: 0, ocean: 0.12, wind: 0, hearth: 0, subBass: 0.46 },
    lpfHz: 2400, binauralBlend: 0.18, isochronicBlend: 0.02, musicDensity: "sparse"
  },
  {
    id: "late-study",
    label: "Late Study",
    description: "Balanced midnight piano, soft air & focus pulse",
    mix: { entrainment: 0.52, brown: 0.16, pinkWhite: 0.1, keys: 0.62, pad: 0.36, rain: 0.22, ocean: 0, wind: 0, hearth: 0.22, subBass: 0.08 },
    lpfHz: 6200, binauralBlend: 0.24, isochronicBlend: 0.06, musicDensity: "balanced"
  },
  {
    id: "deep-sleep",
    label: "Deep Sleep",
    description: "Slow surf, soft brown hush & darkened tone",
    mix: { entrainment: 0.28, brown: 0.46, pinkWhite: 0.04, keys: 0.1, pad: 0.32, rain: 0.16, ocean: 0.42, wind: 0, hearth: 0, subBass: 0.24 },
    lpfHz: 3800, binauralBlend: 0.16, isochronicBlend: 0, musicDensity: "sparse"
  },
  {
    id: "forest-zen",
    label: "Forest Zen",
    description: "Leafy wind, clear chimes & open stillness",
    mix: { entrainment: 0.26, brown: 0.06, pinkWhite: 0.08, keys: 0.48, pad: 0.44, rain: 0.14, ocean: 0, wind: 0.62, hearth: 0, subBass: 0.04 },
    lpfHz: 9400, binauralBlend: 0.2, isochronicBlend: 0, musicDensity: "balanced"
  },
  {
    id: "thunderstorm",
    label: "Thunderstorm",
    description: "Heavy rain, coastal wind & low stormy bed",
    mix: { entrainment: 0.22, brown: 0.2, pinkWhite: 0.1, keys: 0.16, pad: 0.22, rain: 0.86, ocean: 0.36, wind: 0.42, hearth: 0, subBass: 0.14 },
    lpfHz: 7200, binauralBlend: 0.14, isochronicBlend: 0, musicDensity: "sparse"
  }
];

export interface MilestoneDef {
  id: MilestoneId;
  title: string;
  desc: string;
  check: (stats: SessionStats, visitedCount: number) => boolean;
}

export const MILESTONES: MilestoneDef[] = [
  { id: "first-flow", title: "First Flow", desc: "Complete your first session", check: (s) => s.sessions >= 1 },
  { id: "one-hour", title: "1 Hour", desc: "Log 60 focused minutes", check: (s) => s.totalMinutes >= 60 },
  { id: "five-hours", title: "5 Hours", desc: "Log 300 focused minutes", check: (s) => s.totalMinutes >= 300 },
  { id: "twenty-hours", title: "20 Hours", desc: "Log 1,200 focused minutes", check: (s) => s.totalMinutes >= 1200 },
  { id: "streak-3", title: "3-Day Streak", desc: "Show up 3 days in a row", check: (s) => s.streak >= 3 },
  { id: "streak-7", title: "7-Day Streak", desc: "One full week of rhythm", check: (s) => s.streak >= 7 },
  { id: "explorer-10", title: "World Explorer", desc: "Visit 10 sensory worlds", check: (_s, v) => v >= 10 },
  { id: "night-owl", title: "Night Owl", desc: "Complete a late-evening flow", check: (s) => s.sessions >= 3 }
];

export function getRankTitle(totalMinutes: number): string {
  if (totalMinutes >= 1200) return "Flow Architect";
  if (totalMinutes >= 300) return "Deep Diver";
  if (totalMinutes >= 60) return "Steady";
  return "Spark";
}

export function getThemeById(id: string): ThemePreset {
  return THEME_PRESETS.find((t) => t.id === id) ?? THEME_PRESETS[0];
}
