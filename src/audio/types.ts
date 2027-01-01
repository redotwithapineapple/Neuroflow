export type PillarId = "focus" | "relax" | "sleep" | "meditate";

export type NeuralEffectLevel = "low" | "medium" | "high";

export type ScaleId = "pentatonic" | "lydian" | "dorian" | "minor9";

export type MusicDensity = "sparse" | "balanced" | "lush";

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
  { key: "entrainment", label: "Neural Pulse", description: "Gentle rhythmic focus pulse", group: "core" },
  { key: "brown", label: "Brown Noise", description: "Deep, warm rushing blanket", group: "core" },
  { key: "pinkWhite", label: "Soft Air", description: "Lighter balanced texture", group: "core" },
  { key: "keys", label: "Felt Piano", description: "Soft evolving key notes", group: "music" },
  { key: "pad", label: "Ambient Pad", description: "Slow breathing harmonic bed", group: "music" },
  { key: "rain", label: "Rain", description: "Steady rainfall with soft drops", group: "nature" },
  { key: "ocean", label: "Ocean", description: "Slow rolling shore waves", group: "nature" },
  { key: "wind", label: "Wind & Trees", description: "Gentle breeze through leaves", group: "nature" },
  { key: "hearth", label: "Hearth & Vinyl", description: "Warm crackle and room glow", group: "nature" },
  { key: "subBass", label: "Sub-Bass Drone", description: "Grounded low-end warmth", group: "music" }
];

export interface LayerMuteSolo {
  muted: Record<LayerKey, boolean>;
  soloed: LayerKey | null;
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
  pillar: PillarId;
  subMode: string;
  scale: ScaleId;
  reverbSize: number;
  reverbWet: number;
  lpfHz: number;
  hpfHz: number;
  beatHz: number;
  carrierHz: number;
  binauralBlend: number;
  isochronicBlend: number;
  thunderChance: number;
  swatch: string;
  orbPalette: [[number, number, number], [number, number, number], [number, number, number]];
  mix: MixLevels;
  bowlMode?: boolean;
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
  neuralLevel: NeuralEffectLevel;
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
}

export interface AnalyzerSnapshot {
  timeData: Uint8Array;
  freqData: Uint8Array;
  envelope: Float32Array;
  envelopeWriteIndex: number;
  dominantHz: number;
  modulationDepthPct: number;
  peakDb: number;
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
  progress: number; // 0..1 within current step
  scale: number; // orb radius multiplier ~0.78..1.28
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
