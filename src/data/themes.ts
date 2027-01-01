import type {
  AtmosphereSceneId,
  ChimeVoice,
  MilestoneId,
  MixLevels,
  MusicDensity,
  OrbStyleId,
  SessionStats,
  ThemePreset,
  UiSoundPack
} from "../audio/types";

// 28 vivid visual themes: 14 free core + 14 Member · Free ($0 with Publik sign-in)
export const THEME_PRESETS: ThemePreset[] = [
  // ==================== 14 FREE CORE THEMES ====================
  {
    id: "obsidian-indigo",
    name: "Obsidian Indigo",
    description: "Deep midnight slate with crisp indigo glow",
    bgBase: "#070914",
    surfaceTint: "#10162c",
    accent: "#6366f1",
    accentSecondary: "#38bdf8",
    orbCore: "#818cf8",
    orbPalette: [[99, 102, 241], [56, 189, 248], [129, 140, 248]],
    gradient: ["#070914", "#4338ca", "#38bdf8"]
  },
  {
    id: "kyoto-jade",
    name: "Kyoto Jade",
    description: "Rich emerald sanctuary green and luminous jade",
    bgBase: "#041510",
    surfaceTint: "#08271d",
    accent: "#10b981",
    accentSecondary: "#34d399",
    orbCore: "#22c55e",
    orbPalette: [[16, 185, 129], [52, 211, 153], [5, 150, 105]],
    gradient: ["#041510", "#059669", "#34d399"]
  },
  {
    id: "midnight-rose",
    name: "Midnight Rose",
    description: "Unmistakable crimson velvet and vivid rose glow",
    bgBase: "#18060f",
    surfaceTint: "#2d0b1c",
    accent: "#f43f5e",
    accentSecondary: "#ff6b9d",
    orbCore: "#e11d48",
    orbPalette: [[244, 63, 94], [255, 107, 157], [190, 18, 60]],
    gradient: ["#18060f", "#be123c", "#ff6b9d"]
  },
  {
    id: "cyber-teal",
    name: "Cyber Teal",
    description: "Electric cyan clarity over deep carbon glass",
    bgBase: "#031418",
    surfaceTint: "#07262e",
    accent: "#06b6d4",
    accentSecondary: "#22d3ee",
    orbCore: "#00e5ff",
    orbPalette: [[6, 182, 212], [34, 211, 238], [0, 229, 255]],
    gradient: ["#031418", "#0891b2", "#22d3ee"]
  },
  {
    id: "nordic-slate",
    name: "Nordic Slate",
    description: "Cool stone minimalist slate with frosty silver",
    bgBase: "#0b1016",
    surfaceTint: "#16202b",
    accent: "#64748b",
    accentSecondary: "#cbd5e1",
    orbCore: "#94a3b8",
    orbPalette: [[100, 116, 139], [203, 213, 225], [71, 85, 105]],
    gradient: ["#0b1016", "#475569", "#94a3b8"]
  },
  {
    id: "matcha-calm",
    name: "Matcha Calm",
    description: "Botanical tea-leaf lime and sunlit moss",
    bgBase: "#0d1606",
    surfaceTint: "#18290b",
    accent: "#84cc16",
    accentSecondary: "#bef264",
    orbCore: "#a3e635",
    orbPalette: [[132, 204, 22], [190, 242, 100], [101, 163, 13]],
    gradient: ["#0d1606", "#4d7c0f", "#a3e635"]
  },
  {
    id: "deep-abyss",
    name: "Deep Abyss",
    description: "Ocean trench cobalt and bright marine shimmer",
    bgBase: "#030918",
    surfaceTint: "#081734",
    accent: "#3b82f6",
    accentSecondary: "#60a5fa",
    orbCore: "#2563eb",
    orbPalette: [[59, 130, 246], [96, 165, 250], [29, 78, 216]],
    gradient: ["#030918", "#1d4ed8", "#60a5fa"]
  },
  {
    id: "warm-sepia-night",
    name: "Warm Sepia Night",
    description: "Candlelit copper parchment for tired eyes",
    bgBase: "#160f07",
    surfaceTint: "#2a1c0e",
    accent: "#d97706",
    accentSecondary: "#f6bd78",
    orbCore: "#ea8c22",
    orbPalette: [[217, 119, 6], [246, 189, 120], [146, 64, 14]],
    gradient: ["#160f07", "#92400e", "#f6bd78"]
  },
  {
    id: "lavender-fog",
    name: "Lavender Fog",
    description: "Dreamy twilight violet and radiant lilac mist",
    bgBase: "#11081c",
    surfaceTint: "#211035",
    accent: "#a855f7",
    accentSecondary: "#d8b4fe",
    orbCore: "#9333ea",
    orbPalette: [[168, 85, 247], [216, 180, 254], [126, 34, 206]],
    gradient: ["#11081c", "#7e22ce", "#d8b4fe"]
  },
  {
    id: "pure-oled-black",
    name: "Pure OLED Black",
    description: "True zero-light black for battery & sleep",
    bgBase: "#000000",
    surfaceTint: "#0b0b0f",
    accent: "#a1a1aa",
    accentSecondary: "#f4f4f5",
    orbCore: "#71717a",
    orbPalette: [[161, 161, 170], [228, 228, 231], [82, 82, 91]],
    gradient: ["#000000", "#18181b", "#52525b"]
  },
  {
    id: "forest-canopy",
    name: "Forest Canopy",
    description: "Deep evergreen pine and warm fern radiance",
    bgBase: "#061409",
    surfaceTint: "#0d2812",
    accent: "#22c55e",
    accentSecondary: "#86efac",
    orbCore: "#16a34a",
    orbPalette: [[34, 197, 94], [134, 239, 172], [21, 128, 61]],
    gradient: ["#061409", "#15803d", "#4ade80"]
  },
  {
    id: "sunset-coral",
    name: "Sunset Coral",
    description: "Bright coral horizon fading into warm peach",
    bgBase: "#1a0907",
    surfaceTint: "#2f110d",
    accent: "#fb7185",
    accentSecondary: "#fdba74",
    orbCore: "#f97316",
    orbPalette: [[251, 113, 133], [253, 186, 116], [234, 88, 12]],
    gradient: ["#1a0907", "#e11d48", "#fb923c"]
  },
  {
    id: "monochrome-ink",
    name: "Monochrome Ink",
    description: "Crisp gallery silver and obsidian charcoal",
    bgBase: "#09090b",
    surfaceTint: "#18181b",
    accent: "#e4e4e7",
    accentSecondary: "#a1a1aa",
    orbCore: "#d4d4d8",
    orbPalette: [[228, 228, 231], [161, 161, 170], [113, 113, 122]],
    gradient: ["#09090b", "#3f3f46", "#d4d4d8"]
  },
  {
    id: "cobalt-electric",
    name: "Cobalt Electric",
    description: "Sharp royal sapphire and sky pulse clarity",
    bgBase: "#040a1a",
    surfaceTint: "#0b193b",
    accent: "#2563eb",
    accentSecondary: "#38bdf8",
    orbCore: "#3b82f6",
    orbPalette: [[37, 99, 235], [56, 189, 248], [29, 78, 216]],
    gradient: ["#040a1a", "#1d4ed8", "#38bdf8"]
  },

  // ==================== 14 MEMBER · FREE THEMES ($0 with Publik sign-in) ====================
  {
    id: "ember-velvet",
    name: "Ember Velvet",
    description: "Glowing hearth orange and rich amber sparks",
    memberOnly: true,
    bgBase: "#1a0803",
    surfaceTint: "#301006",
    accent: "#f97316",
    accentSecondary: "#fbbf24",
    orbCore: "#ea580c",
    orbPalette: [[249, 115, 22], [251, 191, 36], [194, 65, 12]],
    gradient: ["#1a0803", "#c2410c", "#fbbf24"]
  },
  {
    id: "sakura-dusk",
    name: "Sakura Dusk",
    description: "Bright blossom pink and twilight orchid",
    memberOnly: true,
    bgBase: "#1a0718",
    surfaceTint: "#300d2d",
    accent: "#ec4899",
    accentSecondary: "#f9a8d4",
    orbCore: "#f472b6",
    orbPalette: [[236, 72, 153], [249, 168, 212], [168, 85, 247]],
    gradient: ["#1a0718", "#be185d", "#c084fc"]
  },
  {
    id: "solar-gold",
    name: "Solar Gold",
    description: "Radiant sunlit gold over warm dark bronze",
    memberOnly: true,
    bgBase: "#181103",
    surfaceTint: "#2e2006",
    accent: "#f59e0b",
    accentSecondary: "#fde047",
    orbCore: "#eab308",
    orbPalette: [[245, 158, 11], [253, 224, 71], [217, 119, 6]],
    gradient: ["#181103", "#b45309", "#facc15"]
  },
  {
    id: "aurora-prism",
    name: "Aurora Prism",
    description: "Vivid polar teal melting into electric violet",
    memberOnly: true,
    bgBase: "#051214",
    surfaceTint: "#0b2429",
    accent: "#14b8a6",
    accentSecondary: "#c084fc",
    orbCore: "#2dd4bf",
    orbPalette: [[20, 184, 166], [192, 132, 252], [45, 212, 191]],
    gradient: ["#051214", "#0f766e", "#a855f7"]
  },
  {
    id: "crimson-noir",
    name: "Crimson Noir",
    description: "Dramatic ruby red over deep velvet obsidian",
    memberOnly: true,
    bgBase: "#180406",
    surfaceTint: "#2e080c",
    accent: "#ef4444",
    accentSecondary: "#fca5a5",
    orbCore: "#dc2626",
    orbPalette: [[239, 68, 68], [252, 165, 165], [185, 28, 28]],
    gradient: ["#180406", "#b91c1c", "#fb7185"]
  },
  {
    id: "tokyo-neon",
    name: "Tokyo Neon",
    description: "Rain-soaked hot magenta and electric cyan",
    memberOnly: true,
    bgBase: "#14051a",
    surfaceTint: "#260930",
    accent: "#ff2e93",
    accentSecondary: "#00f0ff",
    orbCore: "#f43f5e",
    orbPalette: [[255, 46, 147], [0, 240, 255], [192, 38, 211]],
    gradient: ["#14051a", "#db2777", "#00e5ff"]
  },
  {
    id: "amethyst-royal",
    name: "Amethyst Royal",
    description: "Rich jewel-tone plum and radiant magenta",
    memberOnly: true,
    bgBase: "#13061d",
    surfaceTint: "#240b36",
    accent: "#c026d3",
    accentSecondary: "#f0abfc",
    orbCore: "#a855f7",
    orbPalette: [[192, 38, 211], [240, 171, 252], [126, 34, 206]],
    gradient: ["#13061d", "#86198f", "#e879f9"]
  },
  {
    id: "sahara-amber",
    name: "Sahara Amber",
    description: "Desert dune terracotta and warm honey light",
    memberOnly: true,
    bgBase: "#1a0c05",
    surfaceTint: "#2f170a",
    accent: "#ea580c",
    accentSecondary: "#fdba74",
    orbCore: "#f59e0b",
    orbPalette: [[234, 88, 12], [253, 186, 116], [180, 83, 9]],
    gradient: ["#1a0c05", "#9a3412", "#fb923c"]
  },
  {
    id: "mint-vapor",
    name: "Mint Vapor",
    description: "Crisp spearmint radiance with bright seafoam",
    memberOnly: true,
    bgBase: "#041612",
    surfaceTint: "#082b23",
    accent: "#2dd4bf",
    accentSecondary: "#99f6e4",
    orbCore: "#10b981",
    orbPalette: [[45, 212, 191], [153, 246, 228], [20, 184, 166]],
    gradient: ["#041612", "#0d9488", "#5eead4"]
  },
  {
    id: "ultraviolet-pulse",
    name: "Ultraviolet Pulse",
    description: "Vibrant neon violet with bright orchid energy",
    memberOnly: true,
    bgBase: "#0f051c",
    surfaceTint: "#1e0b36",
    accent: "#8b5cf6",
    accentSecondary: "#e879f9",
    orbCore: "#a855f7",
    orbPalette: [[139, 92, 246], [232, 121, 249], [109, 40, 217]],
    gradient: ["#0f051c", "#6d28d9", "#d946ef"]
  },
  {
    id: "jade-oled",
    name: "Jade OLED",
    description: "Pure black display lit by vivid emerald lines",
    memberOnly: true,
    bgBase: "#000000",
    surfaceTint: "#04120c",
    accent: "#10b981",
    accentSecondary: "#6ee7b7",
    orbCore: "#059669",
    orbPalette: [[16, 185, 129], [110, 231, 183], [5, 150, 105]],
    gradient: ["#000000", "#065f46", "#34d399"]
  },
  {
    id: "rose-oled",
    name: "Rose OLED",
    description: "Pure black display lit by glowing ruby rose",
    memberOnly: true,
    bgBase: "#000000",
    surfaceTint: "#14040a",
    accent: "#f43f5e",
    accentSecondary: "#fda4af",
    orbCore: "#e11d48",
    orbPalette: [[244, 63, 94], [253, 164, 175], [190, 18, 60]],
    gradient: ["#000000", "#9f1239", "#fb7185"]
  },
  {
    id: "golden-hour",
    name: "Golden Hour",
    description: "Warm tangerine sunset melting into sunlit rose",
    memberOnly: true,
    bgBase: "#1a0b08",
    surfaceTint: "#30150e",
    accent: "#f59e0b",
    accentSecondary: "#fb7185",
    orbCore: "#fb923c",
    orbPalette: [[245, 158, 11], [251, 113, 133], [234, 88, 12]],
    gradient: ["#1a0b08", "#d97706", "#f43f5e"]
  },
  {
    id: "glacial-prism",
    name: "Glacial Prism",
    description: "Bright arctic turquoise with shimmering lime",
    memberOnly: true,
    bgBase: "#041416",
    surfaceTint: "#08272b",
    accent: "#06b6d4",
    accentSecondary: "#a3e635",
    orbCore: "#22d3ee",
    orbPalette: [[6, 182, 212], [163, 230, 53], [34, 211, 238]],
    gradient: ["#041416", "#0891b2", "#84cc16"]
  }
];

export const ORB_STYLES: { id: OrbStyleId; name: string; desc: string; memberOnly?: boolean }[] = [
  { id: "liquid", name: "Liquid Aura", desc: "Organic swirling plasma lobes" },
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

// Full coherent 10-layer macro snapshots (fixed: switching macros resets EVERY unlocked layer!)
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
