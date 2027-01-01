import type {
  AppPreferences,
  AtmosphereSceneId,
  ByokConfig,
  CalibrationState,
  ChimeVoice,
  CornerStyle,
  CustomMixPreset,
  CustomizationState,
  DensityStyle,
  FontStyle,
  GlassBlurLevel,
  LayerKey,
  MixLevels,
  MotionLevel,
  MusicDensity,
  NeuralEffectLevel,
  OrbStyleId,
  PillarId,
  SessionStats,
  UiSoundPack
} from "../audio/types";

export const STORAGE_KEY = "neuroflow_v2_state";

export interface PersistedState {
  version: 2;
  customPresets: CustomMixPreset[];
  favorites: string[];
  recentWorlds: string[];
  visitedWorlds: string[];
  customization: CustomizationState;
  calibration: CalibrationState;
  prefs: AppPreferences;
  stats: SessionStats;
  dismissedWelcome: boolean;
  byok: ByokConfig;
}

const VALID_PILLARS: PillarId[] = ["focus", "relax", "sleep", "meditate"];
const VALID_NEURAL: NeuralEffectLevel[] = ["low", "medium", "high"];
const VALID_DENSITY: MusicDensity[] = ["sparse", "balanced", "lush"];
const VALID_ORB: OrbStyleId[] = ["liquid", "rings", "constellation", "horizon", "lotus", "minimal"];
const VALID_ATMO: ("auto" | AtmosphereSceneId)[] = [
  "auto", "aurora", "rain-glass", "embers", "stardust", "caustics", "forest-mist", "gradient-drift", "oled-black"
];
const VALID_MOTION: MotionLevel[] = ["still", "gentle", "balanced", "vivid"];
const VALID_BLUR: GlassBlurLevel[] = ["off", "soft", "frosted", "heavy"];
const VALID_CORNER: CornerStyle[] = ["crisp", "balanced", "soft", "pill"];
const VALID_UI_DENSITY: DensityStyle[] = ["compact", "comfortable", "spacious"];
const VALID_FONT: FontStyle[] = ["sans", "serif", "mono"];
const VALID_PACK: UiSoundPack[] = ["wood", "glass", "analog", "muted"];
const VALID_CHIME: ChimeVoice[] = ["felt-bell", "marimba", "glass-ping", "bowl"];

const MIX_KEYS: LayerKey[] = [
  "entrainment", "brown", "pinkWhite", "keys", "pad", "rain", "ocean", "wind", "hearth", "subBass"
];

export function todayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getDefaultCustomization(): CustomizationState {
  return {
    themeId: "obsidian-indigo",
    customColors: {
      accent: "#6366f1",
      accentSecondary: "#38bdf8",
      surfaceTint: "#0e1324",
      bgBase: "#070913",
      orbCore: "#6366f1"
    },
    useCustomColors: false,
    syncColorsToPillar: true,
    orbStyle: "liquid",
    orbSize: 1.0,
    glowIntensity: 1.0,
    noteRipples: true,
    atmosphereOverride: "auto",
    atmosphereBrightness: 0.95,
    motionIntensity: "balanced",
    glassBlur: "frosted",
    cardOpacity: 0.68,
    cornerStyle: "soft",
    density: "comfortable",
    fontStyle: "sans",
    filmGrain: true,
    softVignette: true,
    compactHud: false,
    uiSoundPack: "glass",
    uiTickVolume: 0.7,
    chimeVoice: "felt-bell",
    fadeSpeedSec: 1.2,
    keepAwake: true,
    backdropDim: 0.55,
    backdropBlur: 14,
    useCustomBackdrop: false
  };
}

export function getDefaultPersistedState(): PersistedState {
  return {
    version: 2,
    customPresets: [],
    favorites: ["velvet-study", "kyoto-rain", "lantern-courtyard"],
    recentWorlds: ["velvet-study"],
    visitedWorlds: ["velvet-study"],
    customization: getDefaultCustomization(),
    calibration: {
      defaultNeuralLevel: "medium",
      warmthBias: 0.05,
      musicDensity: "balanced",
      completed: false
    },
    prefs: {
      uiSounds: true,
      spatialDrift: true,
      breathingCueAudio: true,
      masterVolume: 0.72
    },
    stats: {
      totalMinutes: 0,
      sessions: 0,
      streak: 0,
      lastSessionDate: "",
      dailyMinutes: {}
    },
    dismissedWelcome: false,
    byok: {
      enabled: false,
      baseURL: "https://api.openai.com/v1",
      apiKey: "",
      model: "gpt-4o-mini"
    }
  };
}

function clamp(n: unknown, min: number, max: number, fallback: number): number {
  if (typeof n !== "number" || !Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function pick<T extends string>(val: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(val as T) ? (val as T) : fallback;
}

function safeHex(val: unknown, fallback: string): string {
  return typeof val === "string" && /^#[0-9a-fA-F]{6}$/.test(val) ? val : fallback;
}

export function sanitizeMix(raw: unknown): MixLevels | null {
  if (!raw || typeof raw !== "object") return null;
  const src = raw as Record<string, unknown>;
  const out = {} as MixLevels;
  for (const key of MIX_KEYS) {
    out[key] = clamp(src[key], 0, 1, 0);
  }
  return out;
}

function sanitizePreset(raw: unknown): CustomMixPreset | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== "string" || typeof obj.name !== "string") return null;
  const trimmed = obj.name.trim().slice(0, 48);
  if (!trimmed) return null;
  const mix = sanitizeMix(obj.mix);
  if (!mix) return null;
  const pillar = pick(obj.pillar, VALID_PILLARS, "focus");
  return {
    id: obj.id.slice(0, 64),
    name: trimmed,
    pillar,
    mix,
    lpfHz: clamp(obj.lpfHz, 900, 16000, 8800),
    binauralBlend: clamp(obj.binauralBlend, 0, 1, 0.2),
    isochronicBlend: clamp(obj.isochronicBlend, 0, 1, 0.05),
    beatHz: clamp(obj.beatHz, 0.5, 45, 14),
    createdAt: clamp(obj.createdAt, 0, Number.MAX_SAFE_INTEGER, Date.now())
  };
}

function sanitizeStringArray(raw: unknown, maxLen: number): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item === "string" && item.trim() && item.length <= 64 && !seen.has(item)) {
      seen.add(item);
      out.push(item);
      if (out.length >= maxLen) break;
    }
  }
  return out;
}

export function sanitizeCustomization(raw: unknown): CustomizationState {
  const def = getDefaultCustomization();
  if (!raw || typeof raw !== "object") return def;
  const o = raw as Record<string, unknown>;
  const cc = (o.customColors && typeof o.customColors === "object"
    ? o.customColors
    : {}) as Record<string, unknown>;

  return {
    themeId: typeof o.themeId === "string" && o.themeId.length <= 40 ? o.themeId : def.themeId,
    customColors: {
      accent: safeHex(cc.accent, def.customColors.accent),
      accentSecondary: safeHex(cc.accentSecondary, def.customColors.accentSecondary),
      surfaceTint: safeHex(cc.surfaceTint, def.customColors.surfaceTint),
      bgBase: safeHex(cc.bgBase, def.customColors.bgBase),
      orbCore: safeHex(cc.orbCore, def.customColors.orbCore)
    },
    useCustomColors: typeof o.useCustomColors === "boolean" ? o.useCustomColors : def.useCustomColors,
    syncColorsToPillar: typeof o.syncColorsToPillar === "boolean" ? o.syncColorsToPillar : def.syncColorsToPillar,
    orbStyle: pick(o.orbStyle, VALID_ORB, def.orbStyle),
    orbSize: clamp(o.orbSize, 0.75, 1.25, def.orbSize),
    glowIntensity: clamp(o.glowIntensity, 0.2, 1.5, def.glowIntensity),
    noteRipples: typeof o.noteRipples === "boolean" ? o.noteRipples : def.noteRipples,
    atmosphereOverride: pick(o.atmosphereOverride, VALID_ATMO, def.atmosphereOverride),
    atmosphereBrightness: clamp(o.atmosphereBrightness, 0.25, 1.4, def.atmosphereBrightness),
    motionIntensity: pick(o.motionIntensity, VALID_MOTION, def.motionIntensity),
    glassBlur: pick(o.glassBlur, VALID_BLUR, def.glassBlur),
    cardOpacity: clamp(o.cardOpacity, 0.35, 0.95, def.cardOpacity),
    cornerStyle: pick(o.cornerStyle, VALID_CORNER, def.cornerStyle),
    density: pick(o.density, VALID_UI_DENSITY, def.density),
    fontStyle: pick(o.fontStyle, VALID_FONT, def.fontStyle),
    filmGrain: typeof o.filmGrain === "boolean" ? o.filmGrain : def.filmGrain,
    softVignette: typeof o.softVignette === "boolean" ? o.softVignette : def.softVignette,
    compactHud: typeof o.compactHud === "boolean" ? o.compactHud : def.compactHud,
    uiSoundPack: pick(o.uiSoundPack, VALID_PACK, def.uiSoundPack),
    uiTickVolume: clamp(o.uiTickVolume, 0, 1, def.uiTickVolume),
    chimeVoice: pick(o.chimeVoice, VALID_CHIME, def.chimeVoice),
    fadeSpeedSec: clamp(o.fadeSpeedSec, 0.4, 2.0, def.fadeSpeedSec),
    keepAwake: typeof o.keepAwake === "boolean" ? o.keepAwake : def.keepAwake,
    backdropDim: clamp(o.backdropDim, 0.15, 0.9, def.backdropDim),
    backdropBlur: clamp(o.backdropBlur, 0, 28, def.backdropBlur),
    useCustomBackdrop: typeof o.useCustomBackdrop === "boolean" ? o.useCustomBackdrop : def.useCustomBackdrop
  };
}

function sanitizeDailyMinutes(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === "number" && Number.isFinite(v) && v >= 0) {
      out[k] = Math.min(1440, Math.round(v));
    }
  }
  return out;
}

export function parsePersistedStateString(raw: string | null): PersistedState {
  const defaults = getDefaultPersistedState();
  if (!raw) return defaults;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return defaults;
    const obj = parsed as Record<string, unknown>;

    const customPresets = Array.isArray(obj.customPresets)
      ? obj.customPresets.map(sanitizePreset).filter((p): p is CustomMixPreset => p !== null).slice(0, 60)
      : [];

    const favorites = Array.isArray(obj.favorites)
      ? sanitizeStringArray(obj.favorites, 60)
      : defaults.favorites;
    const recentWorlds = Array.isArray(obj.recentWorlds)
      ? sanitizeStringArray(obj.recentWorlds, 12)
      : defaults.recentWorlds;
    const visitedWorlds = Array.isArray(obj.visitedWorlds)
      ? sanitizeStringArray(obj.visitedWorlds, 64)
      : defaults.visitedWorlds;

    const rawCal = (obj.calibration && typeof obj.calibration === "object" ? obj.calibration : {}) as Record<string, unknown>;
    const calibration: CalibrationState = {
      defaultNeuralLevel: pick(rawCal.defaultNeuralLevel, VALID_NEURAL, defaults.calibration.defaultNeuralLevel),
      warmthBias: clamp(rawCal.warmthBias, -1, 1, defaults.calibration.warmthBias),
      musicDensity: pick(rawCal.musicDensity, VALID_DENSITY, defaults.calibration.musicDensity),
      completed: Boolean(rawCal.completed)
    };

    const rawPrefs = (obj.prefs && typeof obj.prefs === "object" ? obj.prefs : {}) as Record<string, unknown>;
    const prefs: AppPreferences = {
      uiSounds: typeof rawPrefs.uiSounds === "boolean" ? rawPrefs.uiSounds : defaults.prefs.uiSounds,
      spatialDrift: typeof rawPrefs.spatialDrift === "boolean" ? rawPrefs.spatialDrift : defaults.prefs.spatialDrift,
      breathingCueAudio: typeof rawPrefs.breathingCueAudio === "boolean" ? rawPrefs.breathingCueAudio : defaults.prefs.breathingCueAudio,
      masterVolume: clamp(rawPrefs.masterVolume, 0, 1, defaults.prefs.masterVolume)
    };

    const rawStats = (obj.stats && typeof obj.stats === "object" ? obj.stats : {}) as Record<string, unknown>;
    const stats: SessionStats = {
      totalMinutes: Math.round(clamp(rawStats.totalMinutes, 0, 10000000, 0)),
      sessions: Math.round(clamp(rawStats.sessions, 0, 1000000, 0)),
      streak: Math.round(clamp(rawStats.streak, 0, 100000, 0)),
      lastSessionDate: typeof rawStats.lastSessionDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(rawStats.lastSessionDate)
        ? rawStats.lastSessionDate
        : "",
      dailyMinutes: sanitizeDailyMinutes(rawStats.dailyMinutes)
    };

    const rawByok = (obj.byok && typeof obj.byok === "object" ? obj.byok : {}) as Record<string, unknown>;
    const byok: ByokConfig = {
      enabled: Boolean(rawByok.enabled),
      baseURL: typeof rawByok.baseURL === "string" && rawByok.baseURL.startsWith("https://")
        ? rawByok.baseURL.slice(0, 200)
        : defaults.byok.baseURL,
      apiKey: typeof rawByok.apiKey === "string" ? rawByok.apiKey.slice(0, 256) : "",
      model: typeof rawByok.model === "string" && rawByok.model.trim() ? rawByok.model.slice(0, 80) : defaults.byok.model
    };

    return {
      version: 2,
      customPresets,
      favorites,
      recentWorlds,
      visitedWorlds,
      customization: sanitizeCustomization(obj.customization),
      calibration,
      prefs,
      stats,
      dismissedWelcome: Boolean(obj.dismissedWelcome),
      byok
    };
  } catch {
    return defaults;
  }
}

export function loadPersistedState(): PersistedState {
  try {
    if (typeof window === "undefined" || !window.localStorage) return getDefaultPersistedState();
    return parsePersistedStateString(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return getDefaultPersistedState();
  }
}

export function savePersistedState(state: PersistedState): void {
  try {
    if (typeof window === "undefined" || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Gracefully ignore storage quota / private mode
  }
}

export function recordSessionMinutes(prev: SessionStats, minutesToAdd: number): SessionStats {
  const mins = Math.max(0, Math.round(minutesToAdd));
  if (mins <= 0) return prev;
  const today = todayKey();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = todayKey(yesterdayDate);

  let nextStreak = prev.streak;
  if (prev.lastSessionDate === today) nextStreak = Math.max(1, prev.streak);
  else if (prev.lastSessionDate === yesterday) nextStreak = prev.streak + 1;
  else nextStreak = 1;

  return {
    totalMinutes: prev.totalMinutes + mins,
    sessions: prev.sessions + 1,
    streak: nextStreak,
    lastSessionDate: today,
    dailyMinutes: {
      ...prev.dailyMinutes,
      [today]: (prev.dailyMinutes[today] ?? 0) + mins
    }
  };
}

// Safe Share Code encoders/decoders for Mixes & Themes
export function encodeShareCode(kind: "nfmix" | "nftheme", payload: unknown): string {
  const json = JSON.stringify({ k: kind, v: 2, d: payload });
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return `${kind}:${btoa(bin)}`;
}

export function decodeMixShareCode(code: string): CustomMixPreset | null {
  try {
    const trimmed = code.trim();
    if (!trimmed.startsWith("nfmix:")) return null;
    const raw = atob(trimmed.slice("nfmix:".length));
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as { k?: string; d?: Record<string, unknown> };
    if (parsed.k !== "nfmix" || !parsed.d) return null;
    return sanitizePreset({ ...parsed.d, id: `shared-${Date.now()}`, createdAt: Date.now() });
  } catch {
    return null;
  }
}

export function decodeThemeShareCode(code: string): CustomizationState | null {
  try {
    const trimmed = code.trim();
    if (!trimmed.startsWith("nftheme:")) return null;
    const raw = atob(trimmed.slice("nftheme:".length));
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as { k?: string; d?: unknown };
    if (parsed.k !== "nftheme" || !parsed.d) return null;
    return sanitizeCustomization(parsed.d);
  } catch {
    return null;
  }
}
