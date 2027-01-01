import type {
  AppPreferences,
  CalibrationState,
  CustomMixPreset,
  LayerKey,
  MixLevels,
  MusicDensity,
  NeuralEffectLevel,
  PillarId,
  SessionStats
} from "../audio/types";

export const STORAGE_KEY = "neuroflow_v2_state";

export interface PersistedState {
  version: 2;
  customPresets: CustomMixPreset[];
  calibration: CalibrationState;
  prefs: AppPreferences;
  stats: SessionStats;
}

const VALID_PILLARS: PillarId[] = ["focus", "relax", "sleep", "meditate"];
const VALID_NEURAL: NeuralEffectLevel[] = ["low", "medium", "high"];
const VALID_DENSITY: MusicDensity[] = ["sparse", "balanced", "lush"];
const MIX_KEYS: LayerKey[] = [
  "entrainment",
  "brown",
  "pinkWhite",
  "keys",
  "pad",
  "rain",
  "ocean",
  "wind",
  "hearth",
  "subBass"
];

export function todayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getDefaultPersistedState(): PersistedState {
  return {
    version: 2,
    customPresets: [],
    calibration: {
      defaultNeuralLevel: "medium",
      warmthBias: 0.1,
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
    }
  };
}

function clamp(n: unknown, min: number, max: number, fallback: number): number {
  if (typeof n !== "number" || !Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function sanitizeMix(raw: unknown): MixLevels | null {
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
  const pillar = VALID_PILLARS.includes(obj.pillar as PillarId)
    ? (obj.pillar as PillarId)
    : "focus";
  return {
    id: obj.id.slice(0, 64),
    name: trimmed,
    pillar,
    mix,
    lpfHz: clamp(obj.lpfHz, 260, 18000, 6800),
    binauralBlend: clamp(obj.binauralBlend, 0, 1, 0.25),
    isochronicBlend: clamp(obj.isochronicBlend, 0, 1, 0.08),
    beatHz: clamp(obj.beatHz, 0.5, 45, 14),
    createdAt: clamp(obj.createdAt, 0, Number.MAX_SAFE_INTEGER, Date.now())
  };
}

function sanitizeDailyMinutes(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, number> = {};
  const entries = Object.entries(raw as Record<string, unknown>);
  for (const [k, v] of entries) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === "number" && Number.isFinite(v) && v >= 0) {
      out[k] = Math.min(1440, Math.round(v));
    }
  }
  return out;
}

export function loadPersistedState(): PersistedState {
  const defaults = getDefaultPersistedState();
  try {
    if (typeof window === "undefined" || !window.localStorage) return defaults;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return defaults;
    const obj = parsed as Record<string, unknown>;

    const customPresets = Array.isArray(obj.customPresets)
      ? obj.customPresets
          .map(sanitizePreset)
          .filter((p): p is CustomMixPreset => p !== null)
          .slice(0, 40)
      : [];

    const rawCal = (obj.calibration ?? {}) as Record<string, unknown>;
    const calibration: CalibrationState = {
      defaultNeuralLevel: VALID_NEURAL.includes(rawCal.defaultNeuralLevel as NeuralEffectLevel)
        ? (rawCal.defaultNeuralLevel as NeuralEffectLevel)
        : defaults.calibration.defaultNeuralLevel,
      warmthBias: clamp(rawCal.warmthBias, -1, 1, defaults.calibration.warmthBias),
      musicDensity: VALID_DENSITY.includes(rawCal.musicDensity as MusicDensity)
        ? (rawCal.musicDensity as MusicDensity)
        : defaults.calibration.musicDensity,
      completed: Boolean(rawCal.completed)
    };

    const rawPrefs = (obj.prefs ?? {}) as Record<string, unknown>;
    const prefs: AppPreferences = {
      uiSounds: typeof rawPrefs.uiSounds === "boolean" ? rawPrefs.uiSounds : defaults.prefs.uiSounds,
      spatialDrift:
        typeof rawPrefs.spatialDrift === "boolean"
          ? rawPrefs.spatialDrift
          : defaults.prefs.spatialDrift,
      breathingCueAudio:
        typeof rawPrefs.breathingCueAudio === "boolean"
          ? rawPrefs.breathingCueAudio
          : defaults.prefs.breathingCueAudio,
      masterVolume: clamp(rawPrefs.masterVolume, 0, 1, defaults.prefs.masterVolume)
    };

    const rawStats = (obj.stats ?? {}) as Record<string, unknown>;
    const stats: SessionStats = {
      totalMinutes: Math.round(clamp(rawStats.totalMinutes, 0, 10000000, 0)),
      sessions: Math.round(clamp(rawStats.sessions, 0, 1000000, 0)),
      streak: Math.round(clamp(rawStats.streak, 0, 100000, 0)),
      lastSessionDate:
        typeof rawStats.lastSessionDate === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(rawStats.lastSessionDate)
          ? rawStats.lastSessionDate
          : "",
      dailyMinutes: sanitizeDailyMinutes(rawStats.dailyMinutes)
    };

    return { version: 2, customPresets, calibration, prefs, stats };
  } catch {
    return defaults;
  }
}

export function savePersistedState(state: PersistedState): void {
  try {
    if (typeof window === "undefined" || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Gracefully ignore quota or privacy-mode errors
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
  if (prev.lastSessionDate === today) {
    nextStreak = Math.max(1, prev.streak);
  } else if (prev.lastSessionDate === yesterday) {
    nextStreak = prev.streak + 1;
  } else {
    nextStreak = 1;
  }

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
