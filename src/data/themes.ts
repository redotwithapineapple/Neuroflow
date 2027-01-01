import type {
  AtmosphereSceneId,
  ChimeVoice,
  MilestoneId,
  MixLevels,
  MusicDensity,
  OrbStyleId,
  SessionStats,
  ThemePreset
} from "../audio/types";

// 4 Member-badged themes (100% FREE with Publik sign-in — $0, no card required):
// Ember Velvet, Sakura Dusk, Solar Gold, Aurora Prism
export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "obsidian-indigo",
    name: "Obsidian Indigo",
    description: "Deep midnight slate with crisp indigo glow",
    bgBase: "#070913",
    surfaceTint: "#0e1324",
    accent: "#6366f1",
    accentSecondary: "#38bdf8",
    orbCore: "#6366f1",
    orbPalette: [[99, 102, 241], [56, 189, 248], [67, 56, 202]],
    gradient: ["#070913", "#312e81", "#0284c7"]
  },
  {
    id: "ember-velvet",
    name: "Ember Velvet",
    description: "Warm hearth mahogany and amber radiance",
    memberOnly: true,
    bgBase: "#120907",
    surfaceTint: "#20100d",
    accent: "#f97316",
    accentSecondary: "#fbbf24",
    orbCore: "#fb923c",
    orbPalette: [[249, 115, 22], [251, 191, 36], [154, 52, 18]],
    gradient: ["#120907", "#7c2d12", "#d97706"]
  },
  {
    id: "kyoto-jade",
    name: "Kyoto Jade",
    description: "Mossy sanctuary green and soft teal mist",
    bgBase: "#06110e",
    surfaceTint: "#0c1e18",
    accent: "#10b981",
    accentSecondary: "#2dd4bf",
    orbCore: "#10b981",
    orbPalette: [[16, 185, 129], [45, 212, 191], [6, 95, 70]],
    gradient: ["#06110e", "#065f46", "#0d9488"]
  },
  {
    id: "sakura-dusk",
    name: "Sakura Dusk",
    description: "Twilight blossom rose and warm violet horizon",
    memberOnly: true,
    bgBase: "#140a14",
    surfaceTint: "#221224",
    accent: "#ec4899",
    accentSecondary: "#f9a8d4",
    orbCore: "#f472b6",
    orbPalette: [[236, 72, 153], [249, 168, 212], [126, 34, 206]],
    gradient: ["#140a14", "#831843", "#7c3aed"]
  },
  {
    id: "nordic-slate",
    name: "Nordic Slate",
    description: "Cool stone minimalist blue-grey calm",
    bgBase: "#0b0f14",
    surfaceTint: "#141b24",
    accent: "#64748b",
    accentSecondary: "#7dd3fc",
    orbCore: "#94a3b8",
    orbPalette: [[100, 116, 139], [125, 211, 252], [51, 65, 85]],
    gradient: ["#0b0f14", "#334155", "#0ea5e9"]
  },
  {
    id: "cyber-teal",
    name: "Cyber Teal",
    description: "Electric aqua clarity over dark carbon glass",
    bgBase: "#041014",
    surfaceTint: "#081b22",
    accent: "#06b6d4",
    accentSecondary: "#22d3ee",
    orbCore: "#06b6d4",
    orbPalette: [[6, 182, 212], [34, 211, 238], [99, 102, 241]],
    gradient: ["#041014", "#0e7490", "#22d3ee"]
  },
  {
    id: "midnight-rose",
    name: "Midnight Rose",
    description: "Deep wine velvet and soft coral warmth",
    bgBase: "#14080e",
    surfaceTint: "#23101a",
    accent: "#f43f5e",
    accentSecondary: "#fb7185",
    orbCore: "#fb7185",
    orbPalette: [[244, 63, 94], [251, 113, 133], [136, 19, 55]],
    gradient: ["#14080e", "#881337", "#f43f5e"]
  },
  {
    id: "solar-gold",
    name: "Solar Gold",
    description: "Luminous sunlit amber over obsidian bronze",
    memberOnly: true,
    bgBase: "#120e05",
    surfaceTint: "#20190a",
    accent: "#f59e0b",
    accentSecondary: "#fde047",
    orbCore: "#fbbf24",
    orbPalette: [[245, 158, 11], [253, 224, 71], [180, 83, 9]],
    gradient: ["#120e05", "#92400e", "#eab308"]
  },
  {
    id: "matcha-calm",
    name: "Matcha Calm",
    description: "Earthy green tea leaf and warm sage",
    bgBase: "#0b1109",
    surfaceTint: "#141f11",
    accent: "#84cc16",
    accentSecondary: "#bef264",
    orbCore: "#a3e635",
    orbPalette: [[132, 204, 22], [190, 242, 100], [63, 98, 18]],
    gradient: ["#0b1109", "#3f6212", "#84cc16"]
  },
  {
    id: "deep-abyss",
    name: "Deep Abyss",
    description: "Pure ocean trench cobalt and bioluminescent blue",
    bgBase: "#030712",
    surfaceTint: "#0a1228",
    accent: "#3b82f6",
    accentSecondary: "#60a5fa",
    orbCore: "#3b82f6",
    orbPalette: [[59, 130, 246], [96, 165, 250], [30, 58, 138]],
    gradient: ["#030712", "#1e3a8a", "#0284c7"]
  },
  {
    id: "warm-sepia-night",
    name: "Warm Sepia Night",
    description: "Candlelit parchment tones for tired late eyes",
    bgBase: "#14100b",
    surfaceTint: "#221b13",
    accent: "#d97706",
    accentSecondary: "#f5c28a",
    orbCore: "#e09f54",
    orbPalette: [[217, 119, 6], [245, 194, 138], [120, 53, 15]],
    gradient: ["#14100b", "#78350f", "#b45309"]
  },
  {
    id: "lavender-fog",
    name: "Lavender Fog",
    description: "Dreamy twilight violet and powdery lilac glow",
    bgBase: "#0e0a16",
    surfaceTint: "#1a1328",
    accent: "#a78bfa",
    accentSecondary: "#c4b5fd",
    orbCore: "#a78bfa",
    orbPalette: [[167, 139, 250], [196, 181, 253], [109, 40, 217]],
    gradient: ["#0e0a16", "#5b21b6", "#818cf8"]
  },
  {
    id: "aurora-prism",
    name: "Aurora Prism",
    description: "Shifting emerald, cyan, and violet polar light",
    memberOnly: true,
    bgBase: "#060b14",
    surfaceTint: "#0e1626",
    accent: "#2dd4bf",
    accentSecondary: "#a78bfa",
    orbCore: "#38bdf8",
    orbPalette: [[45, 212, 191], [167, 139, 250], [56, 189, 248]],
    gradient: ["#060b14", "#0d9488", "#7c3aed"]
  },
  {
    id: "pure-oled-black",
    name: "Pure OLED Black",
    description: "True zero-light black for battery & sleep",
    bgBase: "#000000",
    surfaceTint: "#0a0a0d",
    accent: "#6366f1",
    accentSecondary: "#94a3b8",
    orbCore: "#4f46e5",
    orbPalette: [[99, 102, 241], [71, 85, 105], [30, 27, 75]],
    gradient: ["#000000", "#09090b", "#1e1b4b"]
  }
];

export const ORB_STYLES: { id: OrbStyleId; name: string; desc: string; memberOnly?: boolean }[] = [
  { id: "liquid", name: "Liquid Aura", desc: "Organic swirling plasma lobes" },
  { id: "rings", name: "Harmonic Rings", desc: "Phase-offset wave ellipses" },
  { id: "constellation", name: "Constellation", desc: "Orbital star nodes & filaments", memberOnly: true },
  { id: "horizon", name: "Pulse Horizon", desc: "Circular spectrum wave ring", memberOnly: true },
  { id: "lotus", name: "Lotus Mandala", desc: "Blooming geometric petals", memberOnly: true },
  { id: "minimal", name: "Minimal Core", desc: "Ultra-dim sleep breathing halo" }
];

export const ATMOSPHERE_SCENES: { id: AtmosphereSceneId; name: string; desc: string }[] = [
  { id: "aurora", name: "Aurora Silk", desc: "Flowing translucent color ribbons" },
  { id: "rain-glass", name: "Rain on Glass", desc: "Rain streaks & soft bokeh lights" },
  { id: "embers", name: "Ember & Dust", desc: "Warm drifting sparks & motes" },
  { id: "stardust", name: "Stardust Drift", desc: "Deep-space parallax nebula" },
  { id: "caustics", name: "Water Caustics", desc: "Moonlit ripples & shimmer" },
  { id: "forest-mist", name: "Forest Mist", desc: "Soft shafts of canopy light" },
  { id: "gradient-drift", name: "Gradient Drift", desc: "Minimal morphing color mesh" },
  { id: "oled-black", name: "Pure OLED", desc: "Energy-saving true black" }
];

export const CHIME_VOICES: { id: ChimeVoice; name: string; memberOnly?: boolean }[] = [
  { id: "felt-bell", name: "Felt Bell" },
  { id: "glass-ping", name: "Glass Ping" },
  { id: "marimba", name: "Warm Marimba", memberOnly: true },
  { id: "bowl", name: "Bowl Resonance", memberOnly: true }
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
    description: "Crisp masking wash & rhythmic lift, no melody",
    mix: { entrainment: 0.72, brown: 0.42, pinkWhite: 0.44, keys: 0, pad: 0.12, rain: 0, ocean: 0, wind: 0.06, hearth: 0, subBass: 0.08 },
    lpfHz: 8400, binauralBlend: 0.34, isochronicBlend: 0.18, musicDensity: "sparse"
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
    mix: { entrainment: 0.24, brown: 0.04, pinkWhite: 0.2, keys: 0.36, pad: 0.38, rain: 0, ocean: 0.08, wind: 0.32, hearth: 0, subBass: 0.03 },
    lpfHz: 11200, binauralBlend: 0.18, isochronicBlend: 0, musicDensity: "sparse"
  },
  {
    id: "bass-blanket",
    label: "Bass Blanket",
    description: "Deep velvet brown noise & grounded drone",
    mix: { entrainment: 0.32, brown: 0.7, pinkWhite: 0.06, keys: 0.08, pad: 0.34, rain: 0, ocean: 0.12, wind: 0, hearth: 0, subBass: 0.46 },
    lpfHz: 3400, binauralBlend: 0.18, isochronicBlend: 0.02, musicDensity: "sparse"
  },
  {
    id: "late-study",
    label: "Late Study",
    description: "Balanced midnight piano, soft air & focus pulse",
    mix: { entrainment: 0.56, brown: 0.18, pinkWhite: 0.16, keys: 0.62, pad: 0.36, rain: 0.22, ocean: 0, wind: 0, hearth: 0.22, subBass: 0.08 },
    lpfHz: 8800, binauralBlend: 0.24, isochronicBlend: 0.06, musicDensity: "balanced"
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
