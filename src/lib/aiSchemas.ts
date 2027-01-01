import type {
  AiJourney,
  AtmosphereSceneId,
  FocusPlanState,
  JourneyPhase,
  LayerKey,
  MixLevels,
  MusicDensity,
  NeuralEffectLevel,
  PillarId
} from "../audio/types";
import { LAYER_KEYS } from "../audio/types";
import { getWorldById, SENSORY_WORLDS } from "../data/worlds";

const VALID_PILLARS: PillarId[] = ["focus", "relax", "sleep", "meditate"];
const VALID_NEURAL: NeuralEffectLevel[] = ["low", "medium", "high"];
const VALID_DENSITY: MusicDensity[] = ["sparse", "balanced", "lush"];
const VALID_ATMO: AtmosphereSceneId[] = [
  "aurora", "rain-glass", "embers", "stardust", "caustics", "forest-mist",
  "gradient-drift", "oled-black", "prism-waves", "neon-rain", "solar-veil"
];

function clamp(v: unknown, min: number, max: number, fallback: number): number {
  if (typeof v !== "number" || !Number.isFinite(v)) return fallback;
  return Math.min(max, Math.max(min, v));
}

function pick<T extends string>(v: unknown, list: readonly T[], fallback: T): T {
  return list.includes(v as T) ? (v as T) : fallback;
}

export function extractJsonObject(raw: string): Record<string, unknown> | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace < 0 || lastBrace <= firstBrace) return null;
  try {
    const parsed = JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export function clampMixRespectingLocks(
  rawMix: unknown,
  currentMix: MixLevels,
  locked: Record<LayerKey, boolean>
): MixLevels {
  const src = rawMix && typeof rawMix === "object" ? (rawMix as Record<string, unknown>) : {};
  const next = { ...currentMix };
  for (const key of LAYER_KEYS) {
    if (locked[key]) continue;
    if (typeof src[key] === "number" && Number.isFinite(src[key])) {
      next[key] = clamp(src[key], 0, 1, currentMix[key]);
    }
  }
  return next;
}

export interface ValidatedMoodMix {
  pillar: PillarId;
  subMode: string;
  worldId: string;
  beatHz: number;
  neuralLevel: NeuralEffectLevel;
  atmosphere: AtmosphereSceneId;
  mix: MixLevels;
  lpfHz: number;
  binauralBlend: number;
  musicDensity: MusicDensity;
  timerMins: number;
  intention: string;
}

export function validateMoodMixResponse(
  rawText: string,
  currentMix: MixLevels,
  locked: Record<LayerKey, boolean>
): ValidatedMoodMix | null {
  const obj = extractJsonObject(rawText);
  if (!obj) return null;

  const worldId = typeof obj.worldId === "string" && SENSORY_WORLDS.some((w) => w.id === obj.worldId)
    ? obj.worldId
    : "velvet-study";
  const world = getWorldById(worldId);
  const pillar = pick(obj.pillar, VALID_PILLARS, world.pillar);
  const subMode = typeof obj.subMode === "string" && obj.subMode.trim() ? obj.subMode.trim().slice(0, 40) : world.subMode;

  return {
    pillar,
    subMode,
    worldId,
    beatHz: clamp(obj.beatHz, 1, 40, world.beatHz),
    neuralLevel: pick(obj.neuralLevel, VALID_NEURAL, "medium"),
    atmosphere: pick(obj.atmosphere, VALID_ATMO, world.atmosphere),
    mix: clampMixRespectingLocks(obj.mix, { ...world.mix, ...currentMix }, locked),
    lpfHz: clamp(obj.lpfHz, 2200, 14000, world.lpfHz),
    binauralBlend: clamp(obj.binauralBlend, 0, 0.7, world.binauralBlend),
    musicDensity: pick(obj.musicDensity, VALID_DENSITY, "balanced"),
    timerMins: Math.round(clamp(obj.timerMins, 5, 180, 45)),
    intention: typeof obj.intention === "string" && obj.intention.trim()
      ? obj.intention.trim().slice(0, 140)
      : "Settling into a calm, steady rhythm."
  };
}

export interface ValidatedRemix {
  mix: MixLevels;
  lpfHz?: number;
  beatHz?: number;
  summary: string;
}

export function validateRemixResponse(
  rawText: string,
  currentMix: MixLevels,
  locked: Record<LayerKey, boolean>
): ValidatedRemix | null {
  const obj = extractJsonObject(rawText);
  if (!obj) return null;
  const mix = clampMixRespectingLocks(obj.mix, currentMix, locked);
  return {
    mix,
    lpfHz: typeof obj.lpfHz === "number" ? clamp(obj.lpfHz, 1800, 14000, 8200) : undefined,
    beatHz: typeof obj.beatHz === "number" ? clamp(obj.beatHz, 1, 40, 14) : undefined,
    summary: typeof obj.summary === "string" && obj.summary.trim()
      ? obj.summary.trim().slice(0, 140)
      : "Refined the balance smoothly around your current sound."
  };
}

export function validateJourneyResponse(rawText: string): AiJourney | null {
  const obj = extractJsonObject(rawText);
  if (!obj || !Array.isArray(obj.phases) || obj.phases.length < 2) return null;

  const phases: JourneyPhase[] = obj.phases.slice(0, 4).map((raw, idx) => {
    const p = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    const worldId = typeof p.worldId === "string" && SENSORY_WORLDS.some((w) => w.id === p.worldId)
      ? p.worldId
      : SENSORY_WORLDS[idx % SENSORY_WORLDS.length].id;
    const world = getWorldById(worldId);
    const noLocks = LAYER_KEYS.reduce((acc, k) => {
      acc[k] = false;
      return acc;
    }, {} as Record<LayerKey, boolean>);
    return {
      id: `phase-${Date.now()}-${idx}`,
      label: typeof p.label === "string" && p.label.trim() ? p.label.trim().slice(0, 36) : `Phase ${idx + 1}`,
      durationMin: Math.round(clamp(p.durationMin, 2, 90, 15)),
      pillar: pick(p.pillar, VALID_PILLARS, world.pillar),
      subMode: typeof p.subMode === "string" && p.subMode.trim() ? p.subMode.trim().slice(0, 40) : world.subMode,
      worldId,
      beatHz: clamp(p.beatHz, 1, 40, world.beatHz),
      neuralLevel: pick(p.neuralLevel, VALID_NEURAL, "medium"),
      atmosphere: pick(p.atmosphere, VALID_ATMO, world.atmosphere),
      mix: clampMixRespectingLocks(p.mix, world.mix, noLocks),
      note: typeof p.note === "string" ? p.note.trim().slice(0, 120) : world.tagline
    };
  });

  if (phases.length < 2) return null;

  return {
    id: `journey-${Date.now()}`,
    title: typeof obj.title === "string" && obj.title.trim() ? obj.title.trim().slice(0, 60) : "Custom Session Arc",
    summary: typeof obj.summary === "string" && obj.summary.trim() ? obj.summary.trim().slice(0, 140) : "Evolving phases tailored to your energy.",
    phases,
    activePhaseIndex: 0,
    phaseElapsedSec: 0
  };
}

export interface ValidatedBrainDump extends FocusPlanState {
  pillar: PillarId;
  worldId: string;
  mixPatch: Partial<MixLevels>;
}

export function validateBrainDumpResponse(rawText: string): ValidatedBrainDump | null {
  const obj = extractJsonObject(rawText);
  if (!obj) return null;
  const rawSteps = Array.isArray(obj.steps) ? obj.steps : [];
  const steps = rawSteps
    .map((s) => (typeof s === "string" ? s.trim().slice(0, 96) : ""))
    .filter(Boolean)
    .slice(0, 3);
  while (steps.length < 3) {
    steps.push(steps.length === 0 ? "Take one slow breath and pick the smallest opening move." : "Set a quiet pace and focus on one step at a time.");
  }

  const worldId = typeof obj.worldId === "string" && SENSORY_WORLDS.some((w) => w.id === obj.worldId)
    ? obj.worldId
    : "midnight-library";
  const world = getWorldById(worldId);

  const patch: Partial<MixLevels> = {};
  if (obj.mix && typeof obj.mix === "object") {
    const src = obj.mix as Record<string, unknown>;
    for (const k of LAYER_KEYS) {
      if (typeof src[k] === "number" && Number.isFinite(src[k])) {
        patch[k] = clamp(src[k], 0, 1, world.mix[k]);
      }
    }
  }

  return {
    groundingLine: typeof obj.groundingLine === "string" && obj.groundingLine.trim()
      ? obj.groundingLine.trim().slice(0, 140)
      : "You only need to take the very next small step.",
    steps: steps.map((text, idx) => ({ id: `step-${Date.now()}-${idx}`, text, done: false })),
    timerMins: Math.round(clamp(obj.timerMins, 5, 90, 25)),
    pillar: pick(obj.pillar, VALID_PILLARS, world.pillar),
    worldId,
    mixPatch: patch
  };
}
