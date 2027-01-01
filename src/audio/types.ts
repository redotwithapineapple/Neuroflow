export type PillarId = "focus" | "relax" | "sleep" | "meditate";

export type NeuralEffectLevel = "low" | "medium" | "high";

export type ScaleId =
  | "pentatonic"
  | "lydian"
  | "dorian"
  | "minor9"
  | "major7"
  | "hirajoshi";

export type RootNoteName = "C" | "D" | "Eb" | "F" | "G" | "A" | "Bb";

export const ROOT_NOTE_HZ: Record<RootNoteName, number> = {
  C: 261.63,
  D: 293.66,
  Eb: 311.13,
  F: 174.61,
  G: 196.0,
  A: 220.0,
  Bb: 233.08
};

export type MusicDensity = "sparse" | "balanced" | "lush";

export type WorldCategory =
  | "study"
  | "rain"
  | "water"
  | "forest"
  | "cozy"
  | "analog"
  | "sanctuary"
  | "cosmic";

export type AtmosphereSceneId =
  | "aurora"
  | "rain-glass"
  | "embers"
  | "stardust"
  | "caustics"
  | "forest-mist"
  | "gradient-drift"
  | "oled-black"
  | "prism-waves"
  | "neon-rain"
  | "solar-veil";

export type OrbStyleId =
  | "liquid"
  | "rings"
  | "constellation"
  | "horizon"
  | "lotus"
  | "minimal"
  | "aurora-ribbon"
  | "prism-bloom"
  | "solar-flare";

export type UiSoundPack = "wood" | "glass" | "analog" | "muted" | "crystal" | "velvet";

export type ChimeVoice = "felt-bell" | "marimba" | "glass-ping" | "bowl" | "harp" | "kalimba";

export type ColorVibrancy = "subtle" | "balanced" | "vivid" | "ultra";

export type MotionLevel = "still" | "gentle" | "balanced" | "vivid";

export type GlassBlurLevel = "off" | "soft" | "frosted" | "heavy";

export type CornerStyle = "crisp" | "balanced" | "soft" | "pill";

export type DensityStyle = "compact" | "comfortable" | "spacious";

export type FontStyle = "sans" | "serif" | "mono";

export type WorldSceneMode = "auto" | "abstract" | "oled";

export type WorldLightingMode = "natural" | "full-tint";
export type ParticleContrastMode = "auto" | "complementary" | "soft-white" | "match-theme";

export type WorldPillStyle = "icons" | "theme-dots" | "text";

export type BackdropOverlayStrength = "subtle" | "balanced" | "vivid";

export interface ThemeLightingRig {
  orbCore: string;
  orbMid: string;
  orbEdge: string;
  bgBase: string;
  glassTint: string;
  sceneKeyLight: string;
  sceneAmbientShadow: string;
  contrastWeather: string;
  contrastBokeh: string;
  dustTint: string;
  rimGlow: string;
  textGlow: string;
}

export type LayerKey =
  | "entrainment"
  | "brown"
  | "pinkWhite"
  | "keys"
  | "pad"
  | "rain"
  | "ocean"
  | "wind"
  | "hearth"
  | "subBass";

export type MixLevels = Record<LayerKey, number>;

export interface LayerMeta {
  key: LayerKey;
  label: string;
  description: string;
  group: "core" | "music" | "nature";
}

export const LAYER_ORDER: LayerMeta[] = [
  { key: "entrainment", label: "Focus Pulse", description: "Gentle musical rhythm beneath", group: "core" },
  { key: "brown", label: "Brown Noise", description: "Soft velvet rushing blanket", group: "core" },
  { key: "pinkWhite", label: "Soft Air", description: "Silky balanced room hush", group: "core" },
  { key: "keys", label: "Felt Piano", description: "Chords & delicate arpeggios", group: "music" },
  { key: "pad", label: "Ambient Pad", description: "Slow breathing harmonic bed", group: "music" },
  { key: "rain", label: "Rain", description: "Canopy rain & stereo drops", group: "nature" },
  { key: "ocean", label: "Ocean", description: "Rolling waves & soft foam", group: "nature" },
  { key: "wind", label: "Wind & Trees", description: "Gentle breeze through leaves", group: "nature" },
  { key: "hearth", label: "Hearth & Vinyl", description: "Delicate crackle & warmth", group: "nature" },
  { key: "subBass", label: "Sub-Bass Drone", description: "Grounded harmonic support", group: "music" }
];

export const LAYER_KEYS: LayerKey[] = LAYER_ORDER.map((l) => l.key);

// ==================== DEEP PER-LAYER SOUND DESIGN TUNING ====================
export type EntrainmentMode = "am-smooth" | "am-binaural" | "binaural-only" | "isochronic-soft" | "harmonic-pulse";
export type EntrainmentShape = "sine" | "breath" | "rounded-tri";
export type BrownTexture = "velvet" | "deep-blanket" | "cabin-air" | "soft-rumble" | "warm-waterfall";
export type AirColor = "pink" | "white" | "blue-soft" | "box-fan" | "tape-air";
export type LeadVoice = "felt-piano" | "warm-rhodes" | "kalimba" | "music-box" | "plucked-harp" | "soft-flute" | "glass-marimba";
export type PadTimbre = "warm-analog" | "choir-glass" | "tape-strings" | "soft-organ" | "breath-drone";
export type RainStyle = "soft-drizzle" | "forest-canopy" | "tin-roof" | "train-window" | "greenhouse" | "steady-downpour";
export type OceanStyle = "calm-surf" | "deep-cove" | "mountain-brook" | "harbor-lap" | "submerged-drift";
export type WindStyle = "pine-breeze" | "open-meadow" | "bamboo-rustle" | "highland-gust" | "desert-air";
export type HearthStyle = "fireplace-crackle" | "vinyl-static" | "cassette-hiss" | "campfire" | "dusty-room";
export type SubBassTexture = "pure-sine" | "deep-organ" | "analog-hum" | "cosmic-sub";

export interface LayerTuningState {
  entrainment: {
    mode: EntrainmentMode;
    shape: EntrainmentShape;
    carrierHz: number; // 100..360
    manualBeatEnabled: boolean;
    manualBeatHz: number; // 0.5..42
    smoothness: number; // 0..1
  };
  brown: {
    texture: BrownTexture;
    hpfHz: number; // 24..140
    lpfHz: number; // 180..1200
    pan: number; // -1..1
  };
  pinkWhite: {
    color: AirColor;
    lpfHz: number; // 1200..11000
    stereoWidth: number; // 0..1
    pan: number; // -1..1
  };
  keys: {
    voice: LeadVoice;
    scaleOverride: "auto" | ScaleId;
    rootNoteOverride: "auto" | RootNoteName;
    decay: number; // 0.3..1.8
    reverbSend: number; // 0..1
    humanize: number; // 0..1
  };
  pad: {
    timbre: PadTimbre;
    sweepSpeed: number; // 0.2..2.0
    shimmer: number; // 0..1
    reverbSend: number; // 0..1
    detuneWidth: number; // 0..1
  };
  rain: {
    style: RainStyle;
    dropletDensity: number; // 0..1
    dropletCrispness: number; // 0..1
    stereoSpread: number; // 0..1
  };
  ocean: {
    style: OceanStyle;
    waveSpeed: number; // 0.3..2.0
    foamBrightness: number; // 0..1
    pan: number; // -1..1
  };
  wind: {
    style: WindStyle;
    swaySpeed: number; // 0.3..2.0
    airTone: number; // 0..1
    stereoSpread: number; // 0..1
  };
  hearth: {
    style: HearthStyle;
    crackleDensity: number; // 0..1
    warmth: number; // 0..1
    pan: number; // -1..1
  };
  subBass: {
    texture: SubBassTexture;
    pitchHz: number; // 36..80
    saturation: number; // 0..1
    movement: number; // 0..1
  };
}

// ==================== 12 PROCEDURAL SFX ACCENTS ====================
export type SfxKey =
  | "thunder"
  | "birds"
  | "crickets"
  | "windChimes"
  | "wallClock"
  | "pageTurns"
  | "keyboardTaps"
  | "distantTrain"
  | "cafeMurmur"
  | "singingBowl"
  | "eveningFrogs"
  | "glassPlinks";

export interface SfxChannelConfig {
  enabled: boolean;
  volume: number; // 0..1
  frequency: number; // 0..1 (rarity or tempo)
  tone: number; // 0..1 (warm/dark .. crisp/bright)
}

export type SfxState = Record<SfxKey, SfxChannelConfig>;

export interface SfxMeta {
  key: SfxKey;
  label: string;
  description: string;
  freqLabel: string;
}

export const SFX_ORDER: SfxMeta[] = [
  { key: "thunder", label: "Distant Thunder", description: "Soft rolling low-end swells", freqLabel: "Rarity" },
  { key: "birds", label: "Woodland Birds", description: "Gentle occasional distant chirps", freqLabel: "Frequency" },
  { key: "crickets", label: "Night Crickets", description: "Subtle warm rhythmic evening hum", freqLabel: "Pace" },
  { key: "windChimes", label: "Wind Chimes", description: "Delicate chimes in active scale", freqLabel: "Frequency" },
  { key: "wallClock", label: "Analog Wall Clock", description: "Soft wooden tick-tock pulse", freqLabel: "Tempo" },
  { key: "pageTurns", label: "Soft Page Turns", description: "Filtered paper rustle for study", freqLabel: "Frequency" },
  { key: "keyboardTaps", label: "Gentle Key Taps", description: "Muted cozy study typing thock", freqLabel: "Activity" },
  { key: "distantTrain", label: "Distant Train", description: "Faint rhythmic passing rail hush", freqLabel: "Rarity" },
  { key: "cafeMurmur", label: "Cafe Murmur", description: "Soft unintelligible room chatter", freqLabel: "Swirl" },
  { key: "singingBowl", label: "Singing Bowl", description: "Meditative harmonic resonance", freqLabel: "Frequency" },
  { key: "eveningFrogs", label: "Evening Pond Frogs", description: "Gentle distant lakeside pulses", freqLabel: "Frequency" },
  { key: "glassPlinks", label: "Rain-on-Glass Plinks", description: "Close-up window droplet pings", freqLabel: "Density" }
];

// ==================== SPACE & MASTER FINISHING RACK ====================
export type RoomSpaceId =
  | "dry"
  | "intimate-study"
  | "wooden-cabin"
  | "warm-hall"
  | "glass-conservatory"
  | "deep-cathedral";

export type LimiterPreset = "gentle" | "balanced" | "night-flat";

export interface MasterRackState {
  roomSpace: RoomSpaceId;
  reverbMix: number; // 0..1
  reverbDecay: number; // 0.6..6.0
  lowCutHz: number; // 20..140
  bassWarmthDb: number; // -6..6
  mudDipDb: number; // -6..0
  airDb: number; // -6..6
  tapeSaturation: number; // 0..1
  lofiWow: number; // 0..1
  stereoWidth: number; // 0..1.5
  autoEvolve: boolean;
  limiterPreset: LimiterPreset;
}

export interface LayerMuteSolo {
  muted: Record<LayerKey, boolean>;
  soloed: LayerKey | null;
  locked: Record<LayerKey, boolean>;
}

export interface PillarColors {
  accent: string;
  accentSecondary: string;
  soft: string;
  glow: string;
  rgb: [number, number, number];
  orbPalette: [[number, number, number], [number, number, number], [number, number, number]];
}

export interface SubMode {
  id: string;
  name: string;
  bandLabel: string;
  tagline: string;
  beatHz: number;
  carrierHz: number;
  defaultNeuralLevel?: NeuralEffectLevel;
  defaultWorldId: string;
  bowlMode?: boolean;
}

export interface PillarConfig {
  id: PillarId;
  label: string;
  bandSummary: string;
  tagline: string;
  colors: PillarColors;
  defaultSubModeId: string;
  subModes: SubMode[];
}

export interface SensoryWorld {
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
}

export interface CustomMixPreset {
  id: string;
  name: string;
  pillar: PillarId;
  mix: MixLevels;
  lpfHz: number;
  binauralBlend: number;
  isochronicBlend: number;
  beatHz: number;
  createdAt: number;
  layerTuning?: LayerTuningState;
  sfx?: SfxState;
  masterRack?: MasterRackState;
}

export interface EngineParams {
  mix: MixLevels;
  muteSolo: LayerMuteSolo;
  beatHz: number;
  carrierHz: number;
  rootHz: number;
  noteCadenceMs: number;
  neuralLevel: NeuralEffectLevel;
  amDepthScale: number;
  binauralBlend: number;
  isochronicBlend: number;
  lpfHz: number;
  hpfHz: number;
  warmthBias: number;
  reverbSize: number;
  reverbWet: number;
  scale: ScaleId;
  musicDensity: MusicDensity;
  bowlMode: boolean;
  thunderChance: number;
  spatialDrift: boolean;
  masterVolume: number;
  muted: boolean;
  uiSounds: boolean;
  uiSoundPack: UiSoundPack;
  uiTickVolume: number;
  chimeVoice: ChimeVoice;
  fadeSpeedSec: number;
  layerTuning: LayerTuningState;
  sfx: SfxState;
  masterRack: MasterRackState;
}

export interface AnalyzerSnapshot {
  timeData: Uint8Array;
  freqData: Uint8Array;
  envelope: Float32Array;
  envelopeWriteIndex: number;
  dominantHz: number;
  modulationDepthPct: number;
  configuredDepthPct: number;
  peakDb: number;
  rmsDb: number;
  bass: number;
  mid: number;
  high: number;
  rms: number;
  peak: number;
  amEnvelope: number;
  stereoBalance: number;
  stemLevels: Record<LayerKey, number>;
  notePulseTime: number;
  notePulseIntensity: number;
  energy: number;
}

export type BreathingPhaseKind = "inhale" | "hold" | "exhale" | "rest";

export interface BreathingStep {
  kind: BreathingPhaseKind;
  label: string;
  durationSec: number;
}

export interface BreathingPreset {
  id: string;
  name: string;
  subtitle: string;
  steps: BreathingStep[];
}

export interface BreathingLiveState {
  active: boolean;
  phase: BreathingPhaseKind;
  label: string;
  progress: number;
  scale: number;
  remainingSec: number;
  cycle: number;
}

export interface CalibrationState {
  defaultNeuralLevel: NeuralEffectLevel;
  warmthBias: number;
  musicDensity: MusicDensity;
  completed: boolean;
}

export interface AppPreferences {
  uiSounds: boolean;
  spatialDrift: boolean;
  breathingCueAudio: boolean;
  masterVolume: number;
}

export interface SessionStats {
  totalMinutes: number;
  sessions: number;
  streak: number;
  lastSessionDate: string;
  dailyMinutes: Record<string, number>;
}

export interface CustomThemeColors {
  accent: string;
  accentSecondary: string;
  surfaceTint: string;
  bgBase: string;
  orbCore: string;
}

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  memberOnly?: boolean;
  bgBase: string;
  surfaceTint: string;
  accent: string;
  accentSecondary: string;
  orbCore: string;
  orbPalette: [[number, number, number], [number, number, number], [number, number, number]];
  gradient: [string, string, string];
  lighting: ThemeLightingRig;
}

export interface CustomizationState {
  themeId: string;
  customColors: CustomThemeColors;
  useCustomColors: boolean;
  syncColorsToPillar: boolean;
  colorVibrancy: ColorVibrancy;
  orbStyle: OrbStyleId;
  orbSize: number;
  glowIntensity: number;
  noteRipples: boolean;
  atmosphereOverride: "auto" | AtmosphereSceneId;
  atmosphereBrightness: number;
  motionIntensity: MotionLevel;
  glassBlur: GlassBlurLevel;
  cardOpacity: number;
  cornerStyle: CornerStyle;
  density: DensityStyle;
  fontStyle: FontStyle;
  filmGrain: boolean;
  softVignette: boolean;
  compactHud: boolean;
  uiSoundPack: UiSoundPack;
  uiTickVolume: number;
  chimeVoice: ChimeVoice;
  fadeSpeedSec: number;
  keepAwake: boolean;
  backdropDim: number;
  backdropBlur: number;
  useCustomBackdrop: boolean;
  worldSceneMode: WorldSceneMode;
  particleContrast: ParticleContrastMode;
  worldLighting: WorldLightingMode;
  horizonWaves: boolean;
  orbTextBloom: number;
  sceneParallax: boolean;
  parallaxStrength: number;
  worldPillStyle: WorldPillStyle;
  backdropOverlayStrength: BackdropOverlayStrength;
}

export interface JourneyPhase {
  id: string;
  label: string;
  durationMin: number;
  pillar: PillarId;
  subMode: string;
  worldId: string;
  beatHz: number;
  neuralLevel: NeuralEffectLevel;
  atmosphere: AtmosphereSceneId;
  mix: MixLevels;
  note: string;
}

export interface AiJourney {
  id: string;
  title: string;
  summary: string;
  phases: JourneyPhase[];
  activePhaseIndex: number;
  phaseElapsedSec: number;
}

export interface FocusPlanStep {
  id: string;
  text: string;
  done: boolean;
}

export interface FocusPlanState {
  groundingLine: string;
  steps: FocusPlanStep[];
  timerMins: number;
}

export type MilestoneId =
  | "first-flow"
  | "one-hour"
  | "five-hours"
  | "twenty-hours"
  | "streak-3"
  | "streak-7"
  | "explorer-10"
  | "night-owl";

export type ByokProviderPreset = "gemini" | "groq" | "openrouter" | "custom";

export interface ByokConfig {
  enabled: boolean;
  activeEngine: "publik" | "byok";
  providerPreset: ByokProviderPreset;
  baseURL: string;
  apiKey: string;
  model: string;
}

export interface MixSnapshot {
  mix: MixLevels;
  lpfHz: number;
  binauralBlend: number;
  isochronicBlend: number;
  musicDensity: MusicDensity;
  layerTuning: LayerTuningState;
  sfx: SfxState;
  masterRack: MasterRackState;
}
