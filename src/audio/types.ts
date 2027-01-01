export type PillarId = "focus" | "relax" | "sleep" | "meditate";

export type NeuralEffectLevel = "low" | "medium" | "high";

export type ScaleId = "pentatonic" | "lydian" | "dorian" | "minor9";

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
  | "oled-black";

export type OrbStyleId =
  | "liquid"
  | "rings"
  | "constellation"
  | "horizon"
  | "lotus"
  | "minimal";

export type UiSoundPack = "wood" | "glass" | "analog" | "muted";

export type ChimeVoice = "felt-bell" | "marimba" | "glass-ping" | "bowl";

export type MotionLevel = "still" | "gentle" | "balanced" | "vivid";

export type GlassBlurLevel = "off" | "soft" | "frosted" | "heavy";

export type CornerStyle = "crisp" | "balanced" | "soft" | "pill";

export type DensityStyle = "compact" | "comfortable" | "spacious";

export type FontStyle = "sans" | "serif" | "mono";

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
  { key: "entrainment", label: "Focus Pulse", description: "Gentle musical rhythm beneath the mix", group: "core" },
  { key: "brown", label: "Brown Noise", description: "Soft velvet rushing blanket", group: "core" },
  { key: "pinkWhite", label: "Soft Air", description: "Silky balanced room hush", group: "core" },
  { key: "keys", label: "Felt Piano", description: "Warm chords & delicate arpeggios", group: "music" },
  { key: "pad", label: "Ambient Pad", description: "Slow breathing harmonic bed", group: "music" },
  { key: "rain", label: "Rain", description: "Canopy rainfall with stereo droplets", group: "nature" },
  { key: "ocean", label: "Ocean", description: "Rolling shore waves & soft foam", group: "nature" },
  { key: "wind", label: "Wind & Trees", description: "Gentle breeze through leaves", group: "nature" },
  { key: "hearth", label: "Hearth & Vinyl", description: "Delicate wood crackle & warmth", group: "nature" },
  { key: "subBass", label: "Sub-Bass Drone", description: "Grounded low harmonic support", group: "music" }
];

export const LAYER_KEYS: LayerKey[] = LAYER_ORDER.map((l) => l.key);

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
  warmthBias: number; // -1 cool .. +1 warm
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
}

export interface AnalyzerSnapshot {
  timeData: Uint8Array;
  freqData: Uint8Array;
  envelope: Float32Array;
  envelopeWriteIndex: number;
  dominantHz: number;
  modulationDepthPct: number;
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
}

export interface CustomizationState {
  themeId: string;
  customColors: CustomThemeColors;
  useCustomColors: boolean;
  syncColorsToPillar: boolean;
  orbStyle: OrbStyleId;
  orbSize: number; // 0.75..1.25
  glowIntensity: number; // 0.2..1.5
  noteRipples: boolean;
  atmosphereOverride: "auto" | AtmosphereSceneId;
  atmosphereBrightness: number; // 0.25..1.4
  motionIntensity: MotionLevel;
  glassBlur: GlassBlurLevel;
  cardOpacity: number; // 0.35..0.95
  cornerStyle: CornerStyle;
  density: DensityStyle;
  fontStyle: FontStyle;
  filmGrain: boolean;
  softVignette: boolean;
  compactHud: boolean;
  uiSoundPack: UiSoundPack;
  uiTickVolume: number; // 0..1
  chimeVoice: ChimeVoice;
  fadeSpeedSec: number; // 0.4..2.0
  keepAwake: boolean;
  backdropDim: number; // 0.15..0.9
  backdropBlur: number; // 0..28 px
  useCustomBackdrop: boolean;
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

export interface ByokConfig {
  enabled: boolean;
  baseURL: string;
  apiKey: string;
  model: string;
}
