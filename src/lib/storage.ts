import type {
  AppPreferences,
  AtmosphereSceneId,
  BackdropOverlayStrength,
  ByokConfig,
  ByokProviderPreset,
  CalibrationState,
  ChimeVoice,
  CornerStyle,
  CustomMixPreset,
  CustomizationState,
  DensityStyle,
  FontStyle,
  GlassBlurLevel,
  LayerKey,
  LayerTuningState,
  LimiterPreset,
  MasterRackState,
  MixLevels,
  MotionLevel,
  MusicDensity,
  NeuralEffectLevel,
  OrbStyleId,
  ParticleContrastMode,
  WorldLightingMode,
  PillarId,
  RoomSpaceId,
  SessionStats,
  SfxKey,
  SfxState,
  UiSoundPack,
  WorldPillStyle,
  WorldSceneMode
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
  layerTuning: LayerTuningState;
  sfx: SfxState;
  masterRack: MasterRackState;
}

const VALID_PILLARS: PillarId[] = ["focus", "relax", "sleep", "meditate"];
const VALID_NEURAL: NeuralEffectLevel[] = ["low", "medium", "high"];
const VALID_DENSITY: MusicDensity[] = ["sparse", "balanced", "lush"];
const VALID_ORB: OrbStyleId[] = [
  "liquid", "rings", "constellation", "horizon", "lotus", "minimal",
  "aurora-ribbon", "prism-bloom", "solar-flare"
];
const VALID_ATMO: ("auto" | AtmosphereSceneId)[] = [
  "auto", "aurora", "rain-glass", "embers", "stardust", "caustics", "forest-mist",
  "gradient-drift", "oled-black", "prism-waves", "neon-rain", "solar-veil"
];
const VALID_VIBRANCY = ["subtle", "balanced", "vivid", "ultra"] as const;
const VALID_MOTION: MotionLevel[] = ["still", "gentle", "balanced", "vivid"];
const VALID_BLUR: GlassBlurLevel[] = ["off", "soft", "frosted", "heavy"];
const VALID_CORNER: CornerStyle[] = ["crisp", "balanced", "soft", "pill"];
const VALID_UI_DENSITY: DensityStyle[] = ["compact", "comfortable", "spacious"];
const VALID_FONT: FontStyle[] = ["sans", "serif", "mono"];
const VALID_PACK: UiSoundPack[] = ["wood", "glass", "analog", "muted", "crystal", "velvet"];
const VALID_CHIME: ChimeVoice[] = ["felt-bell", "marimba", "glass-ping", "bowl", "harp", "kalimba"];
const VALID_BYOK_PRESET: ByokProviderPreset[] = ["gemini", "groq", "openrouter", "custom"];
const VALID_ROOMS: RoomSpaceId[] = ["dry", "intimate-study", "wooden-cabin", "warm-hall", "glass-conservatory", "deep-cathedral"];
const VALID_LIMITERS: LimiterPreset[] = ["gentle", "balanced", "night-flat"];
const VALID_WORLD_SCENE_MODE: WorldSceneMode[] = ["auto", "abstract", "oled"];
const VALID_WORLD_LIGHTING: WorldLightingMode[] = ["natural", "full-tint"];
const VALID_PARTICLE_CONTRAST: ParticleContrastMode[] = ["auto", "complementary", "soft-white", "match-theme"];
const VALID_WORLD_PILL_STYLE: WorldPillStyle[] = ["icons", "theme-dots", "text"];
const VALID_OVERLAY_STRENGTH: BackdropOverlayStrength[] = ["subtle", "balanced", "vivid"];

const MIX_KEYS: LayerKey[] = [
  "entrainment", "brown", "pinkWhite", "keys", "pad", "rain", "ocean", "wind", "hearth", "subBass"
];

const SFX_KEYS: SfxKey[] = [
  "thunder", "birds", "crickets", "windChimes", "wallClock", "pageTurns",
  "keyboardTaps", "distantTrain", "cafeMurmur", "singingBowl", "eveningFrogs", "glassPlinks"
];

export function todayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getDefaultLayerTuning(): LayerTuningState {
  return {
    entrainment: { mode: "am-binaural", shape: "sine", carrierHz: 196, manualBeatEnabled: false, manualBeatHz: 16, smoothness: 0.65 },
    brown: { texture: "velvet", hpfHz: 38, lpfHz: 360, pan: 0 },
    pinkWhite: { color: "pink", lpfHz: 3200, stereoWidth: 0.75, pan: 0 },
    keys: { voice: "felt-piano", scaleOverride: "auto", rootNoteOverride: "auto", decay: 1.0, reverbSend: 0.55, humanize: 0.55 },
    pad: { timbre: "warm-analog", sweepSpeed: 0.85, shimmer: 0.35, reverbSend: 0.65, detuneWidth: 0.55 },
    rain: { style: "soft-drizzle", dropletDensity: 0.55, dropletCrispness: 0.5, stereoSpread: 0.8 },
    ocean: { style: "calm-surf", waveSpeed: 0.9, foamBrightness: 0.45, pan: 0 },
    wind: { style: "pine-breeze", swaySpeed: 0.9, airTone: 0.5, stereoSpread: 0.75 },
    hearth: { style: "fireplace-crackle", crackleDensity: 0.5, warmth: 0.65, pan: 0 },
    subBass: { texture: "pure-sine", pitchHz: 58, saturation: 0.15, movement: 0.3 }
  };
}

export function getDefaultSfxState(): SfxState {
  const base = (volume: number, frequency: number, tone: number) => ({ enabled: false, volume, frequency, tone });
  return {
    thunder: base(0.45, 0.35, 0.4),
    birds: base(0.28, 0.4, 0.55),
    crickets: base(0.22, 0.5, 0.5),
    windChimes: base(0.32, 0.42, 0.65),
    wallClock: base(0.2, 0.5, 0.45),
    pageTurns: base(0.26, 0.35, 0.55),
    keyboardTaps: base(0.22, 0.45, 0.42),
    distantTrain: base(0.3, 0.3, 0.38),
    cafeMurmur: base(0.28, 0.5, 0.5),
    singingBowl: base(0.35, 0.32, 0.55),
    eveningFrogs: base(0.24, 0.35, 0.42),
    glassPlinks: base(0.3, 0.5, 0.68)
  };
}

export function getDefaultMasterRack(): MasterRackState {
  return {
    roomSpace: "warm-hall",
    reverbMix: 0.42,
    reverbDecay: 3.0,
    lowCutHz: 28,
    bassWarmthDb: 1.0,
    mudDipDb: -2.2,
    airDb: 1.0,
    tapeSaturation: 0.18,
    lofiWow: 0.06,
    stereoWidth: 1.0,
    autoEvolve: false,
    limiterPreset: "balanced"
  };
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
    syncColorsToPillar: false,
    colorVibrancy: "vivid",
    orbStyle: "liquid",
    orbSize: 1.0,
    glowIntensity: 1.15,
    noteRipples: true,
    atmosphereOverride: "auto",
    atmosphereBrightness: 1.1,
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
    backdropDim: 0.35,
    backdropBlur: 1,
    useCustomBackdrop: false,
    worldSceneMode: "auto",
    particleContrast: "auto",
    worldLighting: "natural",
    horizonWaves: true,
    orbTextBloom: 1.0,
    sceneParallax: true,
    parallaxStrength: 0.7,
    worldPillStyle: "icons",
    backdropOverlayStrength: "balanced"
  };
}

export function getDefaultByok(): ByokConfig {
  return {
    enabled: false,
    activeEngine: "publik",
    providerPreset: "gemini",
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai",
    apiKey: "",
    model: "gemini-2.5-flash"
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
    byok: getDefaultByok(),
    layerTuning: getDefaultLayerTuning(),
    sfx: getDefaultSfxState(),
    masterRack: getDefaultMasterRack()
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
  for (const key of MIX_KEYS) out[key] = clamp(src[key], 0, 1, 0);
  return out;
}

export function sanitizeLayerTuning(raw: unknown): LayerTuningState {
  const def = getDefaultLayerTuning();
  if (!raw || typeof raw !== "object") return def;
  const o = raw as Record<string, Record<string, unknown> | undefined>;
  const e = o.entrainment ?? {};
  const b = o.brown ?? {};
  const p = o.pinkWhite ?? {};
  const k = o.keys ?? {};
  const pd = o.pad ?? {};
  const r = o.rain ?? {};
  const oc = o.ocean ?? {};
  const w = o.wind ?? {};
  const h = o.hearth ?? {};
  const s = o.subBass ?? {};

  return {
    entrainment: {
      mode: pick(e.mode, ["am-smooth", "am-binaural", "binaural-only", "isochronic-soft", "harmonic-pulse"] as const, def.entrainment.mode),
      shape: pick(e.shape, ["sine", "breath", "rounded-tri"] as const, def.entrainment.shape),
      carrierHz: clamp(e.carrierHz, 100, 360, def.entrainment.carrierHz),
      manualBeatEnabled: typeof e.manualBeatEnabled === "boolean" ? e.manualBeatEnabled : def.entrainment.manualBeatEnabled,
      manualBeatHz: clamp(e.manualBeatHz, 0.5, 42, def.entrainment.manualBeatHz),
      smoothness: clamp(e.smoothness, 0, 1, def.entrainment.smoothness)
    },
    brown: {
      texture: pick(b.texture, ["velvet", "deep-blanket", "cabin-air", "soft-rumble", "warm-waterfall"] as const, def.brown.texture),
      hpfHz: clamp(b.hpfHz, 24, 140, def.brown.hpfHz),
      lpfHz: clamp(b.lpfHz, 150, 900, def.brown.lpfHz),
      pan: clamp(b.pan, -1, 1, def.brown.pan)
    },
    pinkWhite: {
      color: pick(p.color, ["pink", "white", "blue-soft", "box-fan", "tape-air"] as const, def.pinkWhite.color),
      lpfHz: clamp(p.lpfHz, 1000, 6400, def.pinkWhite.lpfHz),
      stereoWidth: clamp(p.stereoWidth, 0, 1, def.pinkWhite.stereoWidth),
      pan: clamp(p.pan, -1, 1, def.pinkWhite.pan)
    },
    keys: {
      voice: pick(k.voice, ["felt-piano", "warm-rhodes", "kalimba", "music-box", "plucked-harp", "soft-flute", "glass-marimba"] as const, def.keys.voice),
      scaleOverride: pick(k.scaleOverride, ["auto", "pentatonic", "lydian", "dorian", "minor9", "major7", "hirajoshi"] as const, def.keys.scaleOverride),
      rootNoteOverride: pick(k.rootNoteOverride, ["auto", "C", "D", "Eb", "F", "G", "A", "Bb"] as const, def.keys.rootNoteOverride),
      decay: clamp(k.decay, 0.3, 1.8, def.keys.decay),
      reverbSend: clamp(k.reverbSend, 0, 1, def.keys.reverbSend),
      humanize: clamp(k.humanize, 0, 1, def.keys.humanize)
    },
    pad: {
      timbre: pick(pd.timbre, ["warm-analog", "choir-glass", "tape-strings", "soft-organ", "breath-drone"] as const, def.pad.timbre),
      sweepSpeed: clamp(pd.sweepSpeed, 0.2, 2.0, def.pad.sweepSpeed),
      shimmer: clamp(pd.shimmer, 0, 1, def.pad.shimmer),
      reverbSend: clamp(pd.reverbSend, 0, 1, def.pad.reverbSend),
      detuneWidth: clamp(pd.detuneWidth, 0, 1, def.pad.detuneWidth)
    },
    rain: {
      style: pick(r.style, ["soft-drizzle", "forest-canopy", "tin-roof", "train-window", "greenhouse", "steady-downpour"] as const, def.rain.style),
      dropletDensity: clamp(r.dropletDensity, 0, 1, def.rain.dropletDensity),
      dropletCrispness: clamp(r.dropletCrispness, 0, 1, def.rain.dropletCrispness),
      stereoSpread: clamp(r.stereoSpread, 0, 1, def.rain.stereoSpread)
    },
    ocean: {
      style: pick(oc.style, ["calm-surf", "deep-cove", "mountain-brook", "harbor-lap", "submerged-drift"] as const, def.ocean.style),
      waveSpeed: clamp(oc.waveSpeed, 0.3, 2.0, def.ocean.waveSpeed),
      foamBrightness: clamp(oc.foamBrightness, 0, 1, def.ocean.foamBrightness),
      pan: clamp(oc.pan, -1, 1, def.ocean.pan)
    },
    wind: {
      style: pick(w.style, ["pine-breeze", "open-meadow", "bamboo-rustle", "highland-gust", "desert-air"] as const, def.wind.style),
      swaySpeed: clamp(w.swaySpeed, 0.3, 2.0, def.wind.swaySpeed),
      airTone: clamp(w.airTone, 0, 1, def.wind.airTone),
      stereoSpread: clamp(w.stereoSpread, 0, 1, def.wind.stereoSpread)
    },
    hearth: {
      style: pick(h.style, ["fireplace-crackle", "vinyl-static", "cassette-hiss", "campfire", "dusty-room"] as const, def.hearth.style),
      crackleDensity: clamp(h.crackleDensity, 0, 1, def.hearth.crackleDensity),
      warmth: clamp(h.warmth, 0, 1, def.hearth.warmth),
      pan: clamp(h.pan, -1, 1, def.hearth.pan)
    },
    subBass: {
      texture: pick(s.texture, ["pure-sine", "deep-organ", "analog-hum", "cosmic-sub"] as const, def.subBass.texture),
      pitchHz: clamp(s.pitchHz, 36, 80, def.subBass.pitchHz),
      saturation: clamp(s.saturation, 0, 1, def.subBass.saturation),
      movement: clamp(s.movement, 0, 1, def.subBass.movement)
    }
  };
}

export function sanitizeSfxState(raw: unknown): SfxState {
  const def = getDefaultSfxState();
  if (!raw || typeof raw !== "object") return def;
  const o = raw as Record<string, Record<string, unknown> | undefined>;
  const out = {} as SfxState;
  for (const key of SFX_KEYS) {
    const ch = o[key];
    out[key] = {
      enabled: Boolean(ch?.enabled),
      volume: clamp(ch?.volume, 0, 1, def[key].volume),
      frequency: clamp(ch?.frequency, 0, 1, def[key].frequency),
      tone: clamp(ch?.tone, 0, 1, def[key].tone)
    };
  }
  return out;
}

export function sanitizeMasterRack(raw: unknown): MasterRackState {
  const def = getDefaultMasterRack();
  if (!raw || typeof raw !== "object") return def;
  const o = raw as Record<string, unknown>;
  return {
    roomSpace: pick(o.roomSpace, VALID_ROOMS, def.roomSpace),
    reverbMix: clamp(o.reverbMix, 0, 1, def.reverbMix),
    reverbDecay: clamp(o.reverbDecay, 0.6, 6.0, def.reverbDecay),
    lowCutHz: clamp(o.lowCutHz, 20, 140, def.lowCutHz),
    bassWarmthDb: clamp(o.bassWarmthDb, -6, 6, def.bassWarmthDb),
    mudDipDb: clamp(o.mudDipDb, -6, 0, def.mudDipDb),
    airDb: clamp(o.airDb, -6, 6, def.airDb),
    tapeSaturation: clamp(o.tapeSaturation, 0, 1, def.tapeSaturation),
    lofiWow: clamp(o.lofiWow, 0, 1, def.lofiWow),
    stereoWidth: clamp(o.stereoWidth, 0, 1.5, def.stereoWidth),
    autoEvolve: typeof o.autoEvolve === "boolean" ? o.autoEvolve : def.autoEvolve,
    limiterPreset: pick(o.limiterPreset, VALID_LIMITERS, def.limiterPreset)
  };
}

function sanitizePreset(raw: unknown): CustomMixPreset | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== "string" || typeof obj.name !== "string") return null;
  const trimmed = obj.name.trim().slice(0, 48);
  if (!trimmed) return null;
  const mix = sanitizeMix(obj.mix);
  if (!mix) return null;
  return {
    id: obj.id.slice(0, 64),
    name: trimmed,
    pillar: pick(obj.pillar, VALID_PILLARS, "focus"),
    mix,
    lpfHz: clamp(obj.lpfHz, 900, 16000, 8800),
    binauralBlend: clamp(obj.binauralBlend, 0, 1, 0.2),
    isochronicBlend: clamp(obj.isochronicBlend, 0, 1, 0.05),
    beatHz: clamp(obj.beatHz, 0.5, 45, 14),
    createdAt: clamp(obj.createdAt, 0, Number.MAX_SAFE_INTEGER, Date.now()),
    layerTuning: obj.layerTuning ? sanitizeLayerTuning(obj.layerTuning) : undefined,
    sfx: obj.sfx ? sanitizeSfxState(obj.sfx) : undefined,
    masterRack: obj.masterRack ? sanitizeMasterRack(obj.masterRack) : undefined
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
  const cc = (o.customColors && typeof o.customColors === "object" ? o.customColors : {}) as Record<string, unknown>;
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
    syncColorsToPillar:
      o.colorVibrancy === undefined
        ? false
        : typeof o.syncColorsToPillar === "boolean"
          ? o.syncColorsToPillar
          : def.syncColorsToPillar,
    colorVibrancy: pick(o.colorVibrancy, VALID_VIBRANCY, def.colorVibrancy),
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
    backdropDim: clamp(o.backdropDim, 0, 0.9, def.backdropDim),
    backdropBlur: clamp(o.backdropBlur, 0, 12, def.backdropBlur),
    useCustomBackdrop: typeof o.useCustomBackdrop === "boolean" ? o.useCustomBackdrop : def.useCustomBackdrop,
    worldSceneMode: pick(o.worldSceneMode, VALID_WORLD_SCENE_MODE, def.worldSceneMode),
    particleContrast: pick(o.particleContrast, VALID_PARTICLE_CONTRAST, def.particleContrast),
    worldLighting: pick(o.worldLighting, VALID_WORLD_LIGHTING, def.worldLighting),
    horizonWaves: typeof o.horizonWaves === "boolean" ? o.horizonWaves : def.horizonWaves,
    orbTextBloom: clamp(o.orbTextBloom, 0.4, 1.6, def.orbTextBloom),
    sceneParallax: typeof o.sceneParallax === "boolean" ? o.sceneParallax : def.sceneParallax,
    parallaxStrength: clamp(o.parallaxStrength, 0, 1, def.parallaxStrength),
    worldPillStyle: pick(o.worldPillStyle, VALID_WORLD_PILL_STYLE, def.worldPillStyle),
    backdropOverlayStrength: pick(o.backdropOverlayStrength, VALID_OVERLAY_STRENGTH, def.backdropOverlayStrength)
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

    const favorites = Array.isArray(obj.favorites) ? sanitizeStringArray(obj.favorites, 60) : defaults.favorites;
    const recentWorlds = Array.isArray(obj.recentWorlds) ? sanitizeStringArray(obj.recentWorlds, 12) : defaults.recentWorlds;
    const visitedWorlds = Array.isArray(obj.visitedWorlds) ? sanitizeStringArray(obj.visitedWorlds, 64) : defaults.visitedWorlds;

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
      activeEngine: rawByok.activeEngine === "byok" ? "byok" : "publik",
      providerPreset: pick(rawByok.providerPreset, VALID_BYOK_PRESET, "gemini"),
      baseURL: typeof rawByok.baseURL === "string" && rawByok.baseURL.startsWith("https://")
        ? rawByok.baseURL.slice(0, 200)
        : defaults.byok.baseURL,
      apiKey: typeof rawByok.apiKey === "string" ? rawByok.apiKey.slice(0, 256) : "",
      model: typeof rawByok.model === "string" && rawByok.model.trim() ? rawByok.model.slice(0, 100) : defaults.byok.model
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
      byok,
      layerTuning: sanitizeLayerTuning(obj.layerTuning),
      sfx: sanitizeSfxState(obj.sfx),
      masterRack: sanitizeMasterRack(obj.masterRack)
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
