import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Clock, Compass, Sparkles, X } from "lucide-react";
import { audioEngine } from "./audio/engine";
import type {
  AiJourney,
  BackdropOverlayStrength,
  BreathingLiveState,
  BreathingPreset,
  CalibrationState,
  CustomMixPreset,
  CustomizationState,
  EngineParams,
  FocusPlanState,
  LayerKey,
  LayerMuteSolo,
  LayerTuningState,
  MasterRackState,
  MixLevels,
  MixSnapshot,
  NeuralEffectLevel,
  PillarId,
  SensoryWorld,
  SfxKey,
  SfxState,
  ThemeLightingRig
} from "./audio/types";
import { BREATHING_PRESETS } from "./data/breathing";
import { getBandName, getSubMode, PILLARS } from "./data/modes";
import { getThemeById, type MixerMacro } from "./data/themes";
import { getWorldById, SENSORY_WORLDS } from "./data/worlds";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { useLongPressHints } from "./hooks/useLongPressHints";
import type { ValidatedMoodMix } from "./lib/aiSchemas";
import {
  clearBackdropDataUrl,
  loadBackdropDataUrl,
  saveBackdropDataUrl
} from "./lib/backdropDb";
import {
  deriveCustomLightingRig,
  derivePillarLightingRig,
  hexToRgb
} from "./lib/colorHarmony";
import {
  APP_VERSION,
  defaultUnconfiguredStatus,
  fetchPublikStatus,
  hasStoredPublikSessionFlag,
  type Publik402Payload,
  type PublikClientStatus
} from "./lib/publik";
import {
  loadPersistedState,
  recordSessionMinutes,
  savePersistedState,
  type PersistedState
} from "./lib/storage";
import { AiStudioDrawer } from "./components/AiStudioDrawer";
import { AtmosphereCanvas } from "./components/AtmosphereCanvas";
import { BreathingModal } from "./components/BreathingModal";
import { BugReportModal } from "./components/BugReportModal";
import { CalibrationModal } from "./components/CalibrationModal";
import { CentralOrb } from "./components/CentralOrb";
import { CustomizeDrawer } from "./components/CustomizeDrawer";
import { Header } from "./components/Header";
import { HintToast } from "./components/HintToast";
import { MixerDrawer } from "./components/MixerDrawer";
import { PlayerDock } from "./components/PlayerDock";
import { PublikModal } from "./components/PublikModal";
import { SanctuaryOverlay } from "./components/SanctuaryOverlay";
import { SignalLabModal } from "./components/SignalLabModal";
import { StatsModal } from "./components/StatsModal";
import { SubModeBar } from "./components/SubModeBar";
import { TimerModal, type TimerConfig } from "./components/TimerModal";
import { WorldIcon } from "./components/WorldIcons";
import { WorldsDrawer } from "./components/WorldsDrawer";

type OverlayKind =
  | null
  | "mixer"
  | "worlds"
  | "customize"
  | "ai"
  | "publik"
  | "timer"
  | "signal"
  | "breathing"
  | "calibration"
  | "stats"
  | "bug";

const EMPTY_FLAGS: Record<LayerKey, boolean> = {
  entrainment: false,
  brown: false,
  pinkWhite: false,
  keys: false,
  pad: false,
  rain: false,
  ocean: false,
  wind: false,
  hearth: false,
  subBass: false
};

const VIBRANCY_CONFIG = {
  subtle: { uiAlpha: 0.78, glowMult: 0.78, bgTint: 0.14, canvasBoost: 0.88, washMult: 0.72 },
  balanced: { uiAlpha: 1.0, glowMult: 1.05, bgTint: 0.24, canvasBoost: 1.12, washMult: 1.0 },
  vivid: { uiAlpha: 1.28, glowMult: 1.32, bgTint: 0.36, canvasBoost: 1.42, washMult: 1.22 },
  ultra: { uiAlpha: 1.54, glowMult: 1.58, bgTint: 0.5, canvasBoost: 1.72, washMult: 1.42 }
} as const;

function formatClock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}

const BLUR_PX = { off: "0px", soft: "10px", frosted: "22px", heavy: "36px" };
const RADIUS_MAP = {
  crisp: { sm: "6px", md: "8px", lg: "12px" },
  balanced: { sm: "8px", md: "12px", lg: "16px" },
  soft: { sm: "10px", md: "14px", lg: "20px" },
  pill: { sm: "14px", md: "20px", lg: "28px" }
};
const DENSITY_MAP = { compact: "0.82", comfortable: "1", spacious: "1.18" };

export default function App() {
  const initialPersisted = useMemo(() => loadPersistedState(), []);
  const initialWorld = SENSORY_WORLDS[0];

  const [persisted, setPersisted] = useState<PersistedState>(initialPersisted);
  const [isPlaying, setIsPlaying] = useState(false);
  const [pillarId, setPillarId] = useState<PillarId>(initialWorld.pillar);
  const [subModeId, setSubModeId] = useState(initialWorld.subMode);
  const [worldId, setWorldId] = useState(initialWorld.id);
  const [activePresetName, setActivePresetName] = useState<string | null>(null);

  const [mix, setMix] = useState<MixLevels>({ ...initialWorld.mix });
  const [undoMixSnapshot, setUndoMixSnapshot] = useState<{ mix: MixLevels; lpfHz: number; beatHz: number } | null>(null);
  const [historyPast, setHistoryPast] = useState<MixSnapshot[]>([]);
  const [historyFuture, setHistoryFuture] = useState<MixSnapshot[]>([]);
  const [slotA, setSlotA] = useState<MixSnapshot | null>(null);
  const [slotB, setSlotB] = useState<MixSnapshot | null>(null);
  const [activeSlot, setActiveSlot] = useState<"A" | "B">("A");
  const [muteSolo, setMuteSolo] = useState<LayerMuteSolo>({
    muted: { ...EMPTY_FLAGS },
    soloed: null,
    locked: { ...EMPTY_FLAGS }
  });
  const [beatHz, setBeatHz] = useState(initialWorld.beatHz);
  const [carrierHz, setCarrierHz] = useState(initialWorld.carrierHz);
  const [neuralLevel, setNeuralLevel] = useState<NeuralEffectLevel>(initialPersisted.calibration.defaultNeuralLevel);
  const [lpfHz, setLpfHz] = useState(initialWorld.lpfHz);
  const [binauralBlend, setBinauralBlend] = useState(initialWorld.binauralBlend);
  const [isochronicBlend, setIsochronicBlend] = useState(initialWorld.isochronicBlend);
  const [muted, setMuted] = useState(false);
  const [sanctuary, setSanctuary] = useState(false);
  const [overlay, setOverlay] = useState<OverlayKind>(null);
  const [aiOpenByok, setAiOpenByok] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Publik account & AI state
  const [publikStatus, setPublikStatus] = useState<PublikClientStatus | null>(null);
  const [publikLoading, setPublikLoading] = useState(false);
  const [publikPaywall, setPublikPaywall] = useState<Publik402Payload | null>(null);
  const [backdropUrl, setBackdropUrl] = useState<string | null>(null);
  const [activeJourney, setActiveJourney] = useState<AiJourney | null>(null);
  const [focusPlan, setFocusPlan] = useState<FocusPlanState | null>(null);

  // Timer state
  const [timerConfig, setTimerConfig] = useState<TimerConfig>({
    mode: "infinite",
    countdownMins: 25,
    pomoFocusMins: 25,
    pomoBreakMins: 5
  });
  const [elapsedSec, setElapsedSec] = useState(0);
  const [pomoPhase, setPomoPhase] = useState<"focus" | "break">("focus");
  const sessionStartRef = useRef<number | null>(null);

  // Ref-driven breathing pacer (zero per-frame React setState)
  const [breathingActive, setBreathingActive] = useState(false);
  const [breathingPreset, setBreathingPreset] = useState<BreathingPreset>(BREATHING_PRESETS[0]);
  const breathingLiveRef = useRef<BreathingLiveState>({
    active: false,
    phase: "inhale",
    label: "Inhale",
    progress: 0,
    scale: 1,
    remainingSec: 0,
    cycle: 1
  });

  const touchHint = useLongPressHints();
  const activePillar = PILLARS[pillarId];
  const activeSubMode = getSubMode(pillarId, subModeId);
  const activeWorld = getWorldById(worldId);
  const custom = persisted.customization;
  const activeTheme = getThemeById(custom.themeId);
  const isMember = Boolean(publikStatus?.claimed);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 2400);
  }, []);

  // Load saved AI backdrop image from IndexedDB
  useEffect(() => {
    void loadBackdropDataUrl().then((url) => {
      if (url) setBackdropUrl(url);
    });
  }, []);

  // Only check Publik session automatically if the user has previously signed in
  const refreshPublik = useCallback(async (provision = false): Promise<PublikClientStatus> => {
    setPublikLoading(true);
    try {
      const next = await fetchPublikStatus(provision);
      setPublikStatus(next);
      return next;
    } catch {
      const fallback = defaultUnconfiguredStatus();
      setPublikStatus(fallback);
      return fallback;
    } finally {
      setPublikLoading(false);
    }
  }, []);

  useEffect(() => {
    if (hasStoredPublikSessionFlag()) {
      void refreshPublik(false);
    }
  }, [refreshPublik]);

  // Persist user settings, presets, favorites, customization & stats safely
  useEffect(() => {
    savePersistedState(persisted);
  }, [persisted]);

  // Compute active 12-slot ThemeLightingRig (Theme & Custom Color Builder always take full priority unless sync is ON)
  const vibrancy = VIBRANCY_CONFIG[custom.colorVibrancy] ?? VIBRANCY_CONFIG.vivid;
  const activeLighting: ThemeLightingRig = useMemo(() => {
    if (custom.useCustomColors) return deriveCustomLightingRig(custom.customColors);
    if (custom.syncColorsToPillar) return derivePillarLightingRig(activePillar, activeTheme);
    return activeTheme.lighting;
  }, [custom.useCustomColors, custom.customColors, custom.syncColorsToPillar, activePillar, activeTheme]);

  const resolvedVisuals = useMemo(() => {
    const orbCoreRgb = hexToRgb(activeLighting.orbCore);
    const orbMidRgb = hexToRgb(activeLighting.orbMid);
    const orbEdgeRgb = hexToRgb(activeLighting.orbEdge);
    return {
      baseHex: activeLighting.bgBase,
      surfaceHex: activeLighting.glassTint,
      accentHex: activeLighting.orbMid,
      accent2Hex: activeLighting.orbCore,
      orbCoreHex: activeLighting.orbCore,
      orbCoreRgb,
      orbMidRgb,
      orbEdgeRgb,
      orbPalette: [orbCoreRgb, orbMidRgb, orbEdgeRgb] as [
        [number, number, number],
        [number, number, number],
        [number, number, number]
      ]
    };
  }, [activeLighting]);

  // Apply dynamic 12-slot CSS variables smoothly
  useEffect(() => {
    const root = document.documentElement;
    const br = hexToRgb(activeLighting.bgBase);
    const gr = hexToRgb(activeLighting.glassTint);
    const coreR = hexToRgb(activeLighting.orbCore);
    const midR = hexToRgb(activeLighting.orbMid);
    const edgeR = hexToRgb(activeLighting.orbEdge);
    const rimR = hexToRgb(activeLighting.rimGlow);
    const txtR = hexToRgb(activeLighting.textGlow);
    const ua = vibrancy.uiAlpha;
    const gm = vibrancy.glowMult;
    const softAlpha = Math.min(0.46, 0.22 * ua);
    const strongAlpha = Math.min(0.74, 0.42 * ua);
    const borderAlpha = Math.min(0.86, 0.56 * ua);
    const glowAlpha = Math.min(0.8, 0.4 * gm);

    root.style.setProperty("--bg-base", activeLighting.bgBase);
    root.style.setProperty("--bg-base-rgb", br.join(", "));
    root.style.setProperty("--glass-tint", activeLighting.glassTint);
    root.style.setProperty("--glass-tint-rgb", gr.join(", "));
    root.style.setProperty("--surface-tint", activeLighting.glassTint);
    root.style.setProperty("--surface-rgb", gr.join(", "));

    root.style.setProperty("--orb-core", activeLighting.orbCore);
    root.style.setProperty("--orb-core-rgb", coreR.join(", "));
    root.style.setProperty("--orb-mid", activeLighting.orbMid);
    root.style.setProperty("--orb-mid-rgb", midR.join(", "));
    root.style.setProperty("--orb-edge", activeLighting.orbEdge);
    root.style.setProperty("--orb-edge-rgb", edgeR.join(", "));
    root.style.setProperty("--rim-glow", activeLighting.rimGlow);
    root.style.setProperty("--rim-glow-rgb", rimR.join(", "));
    root.style.setProperty("--text-glow", activeLighting.textGlow);
    root.style.setProperty("--text-glow-rgb", txtR.join(", "));

    // Keep legacy accent tokens strictly unified with active rig
    root.style.setProperty("--accent", activeLighting.orbMid);
    root.style.setProperty("--accent-rgb", midR.join(", "));
    root.style.setProperty("--accent-2", activeLighting.orbCore);
    root.style.setProperty("--accent-2-rgb", coreR.join(", "));
    root.style.setProperty("--accent-soft", `rgba(${midR.join(", ")}, ${softAlpha.toFixed(3)})`);
    root.style.setProperty("--accent-strong", `rgba(${midR.join(", ")}, ${strongAlpha.toFixed(3)})`);
    root.style.setProperty("--accent-border", `rgba(${rimR.join(", ")}, ${borderAlpha.toFixed(3)})`);
    root.style.setProperty("--accent-glow", `rgba(${rimR.join(", ")}, ${glowAlpha.toFixed(3)})`);

    root.style.setProperty("--bloom-mult", String(custom.orbTextBloom));
    root.style.setProperty("--wash-mult", String(vibrancy.washMult));
    root.style.setProperty("--vibrancy-bg-tint", String(vibrancy.bgTint));
    root.style.setProperty("--glass-blur", BLUR_PX[custom.glassBlur]);
    root.style.setProperty("--glass-opacity", String(custom.cardOpacity));
    root.style.setProperty("--glass-bg", `rgba(${gr.join(", ")}, ${custom.cardOpacity})`);
    root.style.setProperty("--glass-bg-strong", `rgba(${gr.join(", ")}, ${Math.min(0.95, custom.cardOpacity + 0.16)})`);
    root.style.setProperty("--glass-border", "rgba(255, 255, 255, 0.12)");
    root.style.setProperty("--glass-border-strong", `rgba(${rimR.join(", ")}, ${Math.min(0.62, 0.36 * ua).toFixed(3)})`);
    const rad = RADIUS_MAP[custom.cornerStyle];
    root.style.setProperty("--radius-sm", rad.sm);
    root.style.setProperty("--radius-md", rad.md);
    root.style.setProperty("--radius-lg", rad.lg);
    root.style.setProperty("--density-pad", DENSITY_MAP[custom.density]);
    root.style.setProperty(
      "--font-active",
      custom.fontStyle === "serif"
        ? "var(--font-serif)"
        : custom.fontStyle === "mono"
          ? "var(--font-mono)"
          : "var(--font-sans)"
    );
  }, [activeLighting, vibrancy, custom.orbTextBloom, custom.glassBlur, custom.cardOpacity, custom.cornerStyle, custom.density, custom.fontStyle]);

  const activeAtmosphere =
    custom.atmosphereOverride === "auto" ? activeWorld.atmosphere : custom.atmosphereOverride;

  const effectiveBeatHz = persisted.layerTuning.entrainment.manualBeatEnabled
    ? persisted.layerTuning.entrainment.manualBeatHz
    : beatHz;

  const currentParams: EngineParams = useMemo(
    () => ({
      mix,
      muteSolo,
      beatHz,
      carrierHz,
      rootHz: activeWorld.rootHz,
      noteCadenceMs: activeWorld.noteCadenceMs,
      neuralLevel,
      amDepthScale: activeWorld.amDepthScale ?? 1,
      binauralBlend,
      isochronicBlend,
      lpfHz,
      hpfHz: activeWorld.hpfHz,
      warmthBias: persisted.calibration.warmthBias,
      reverbSize: activeWorld.reverbSize,
      reverbWet: activeWorld.reverbWet,
      scale: activeWorld.scale,
      musicDensity: persisted.calibration.musicDensity,
      bowlMode: Boolean(activeSubMode.bowlMode || activeWorld.bowlMode),
      thunderChance: activeWorld.thunderChance,
      spatialDrift: persisted.prefs.spatialDrift,
      masterVolume: persisted.prefs.masterVolume,
      muted,
      uiSounds: persisted.prefs.uiSounds,
      uiSoundPack: custom.uiSoundPack,
      uiTickVolume: custom.uiTickVolume,
      chimeVoice: custom.chimeVoice,
      fadeSpeedSec: custom.fadeSpeedSec,
      layerTuning: persisted.layerTuning,
      sfx: persisted.sfx,
      masterRack: persisted.masterRack
    }),
    [
      mix,
      muteSolo,
      beatHz,
      carrierHz,
      activeWorld,
      activeSubMode.bowlMode,
      neuralLevel,
      binauralBlend,
      isochronicBlend,
      lpfHz,
      persisted.calibration.warmthBias,
      persisted.calibration.musicDensity,
      persisted.prefs.spatialDrift,
      persisted.prefs.masterVolume,
      persisted.prefs.uiSounds,
      persisted.layerTuning,
      persisted.sfx,
      persisted.masterRack,
      custom.uiSoundPack,
      custom.uiTickVolume,
      custom.chimeVoice,
      custom.fadeSpeedSec,
      muted
    ]
  );

  // Smooth ~1.1s crossfade for world/pillar switches; snappy ramps for slider drags
  useEffect(() => {
    audioEngine.applyParams(currentParams, isPlaying ? Math.max(0.45, custom.fadeSpeedSec * 0.65) : 0.2);
  }, [currentParams, isPlaying, custom.fadeSpeedSec]);

  const markWorldVisited = useCallback((id: string) => {
    setPersisted((prev) => ({
      ...prev,
      recentWorlds: [id, ...prev.recentWorlds.filter((w) => w !== id)].slice(0, 10),
      visitedWorlds: prev.visitedWorlds.includes(id)
        ? prev.visitedWorlds
        : [...prev.visitedWorlds, id].slice(0, 64)
    }));
  }, []);

  const applyWorld = useCallback(
    (world: SensoryWorld, keepCurrentSubMode = false) => {
      setWorldId(world.id);
      setActivePresetName(null);
      markWorldVisited(world.id);
      setMix((prev) => {
        const next = { ...world.mix };
        (Object.keys(next) as LayerKey[]).forEach((k) => {
          if (muteSolo.locked[k]) next[k] = prev[k];
        });
        return next;
      });
      setLpfHz(world.lpfHz);
      setBinauralBlend(world.binauralBlend);
      setIsochronicBlend(world.isochronicBlend);
      if (!keepCurrentSubMode) {
        setPillarId(world.pillar);
        setSubModeId(world.subMode);
        setBeatHz(world.beatHz);
        setCarrierHz(world.carrierHz);
        const sub = getSubMode(world.pillar, world.subMode);
        if (sub.defaultNeuralLevel) setNeuralLevel(sub.defaultNeuralLevel);
      }
      audioEngine.playModeClick();
    },
    [markWorldVisited, muteSolo.locked]
  );

  const selectPillar = useCallback(
    (id: PillarId) => {
      const targetPillar = PILLARS[id];
      const sub = targetPillar.subModes[0];
      const defaultWorld = getWorldById(sub.defaultWorldId);
      setPillarId(id);
      setSubModeId(sub.id);
      setBeatHz(sub.beatHz);
      setCarrierHz(sub.carrierHz);
      setNeuralLevel(sub.defaultNeuralLevel ?? persisted.calibration.defaultNeuralLevel);
      applyWorld(defaultWorld, true);
    },
    [persisted.calibration.defaultNeuralLevel, applyWorld]
  );

  const selectSubMode = useCallback(
    (subId: string) => {
      const sub = getSubMode(pillarId, subId);
      const nextWorld = getWorldById(sub.defaultWorldId);
      setSubModeId(sub.id);
      setBeatHz(sub.beatHz);
      setCarrierHz(sub.carrierHz);
      if (sub.defaultNeuralLevel) setNeuralLevel(sub.defaultNeuralLevel);
      applyWorld(nextWorld, true);
    },
    [pillarId, applyWorld]
  );

  const flushSessionStats = useCallback(() => {
    if (sessionStartRef.current === null) return;
    const elapsedMin = Math.floor((Date.now() - sessionStartRef.current) / 60000);
    sessionStartRef.current = null;
    if (elapsedMin >= 1) {
      setPersisted((prev) => ({
        ...prev,
        stats: recordSessionMinutes(prev.stats, elapsedMin)
      }));
    }
  }, []);

  const togglePlay = useCallback(async () => {
    if (isPlaying) {
      const playedMs = sessionStartRef.current ? Date.now() - sessionStartRef.current : 0;
      audioEngine.pause(custom.fadeSpeedSec);
      audioEngine.setWakeLock(false);
      flushSessionStats();
      setIsPlaying(false);
      if (playedMs < 1500 && timerConfig.mode === "infinite") {
        setElapsedSec(0);
      }
    } else {
      sessionStartRef.current = Date.now();
      setIsPlaying(true);
      await audioEngine.play(currentParams);
      if (custom.keepAwake) void audioEngine.setWakeLock(true);
    }
  }, [isPlaying, currentParams, flushSessionStats, custom.fadeSpeedSec, custom.keepAwake, timerConfig.mode]);

  const stepWorld = useCallback(
    (dir: -1 | 1) => {
      const idx = SENSORY_WORLDS.findIndex((w) => w.id === worldId);
      const next = (idx + dir + SENSORY_WORLDS.length) % SENSORY_WORLDS.length;
      applyWorld(SENSORY_WORLDS[next]);
    },
    [worldId, applyWorld]
  );

  const surpriseWorld = useCallback(() => {
    const others = SENSORY_WORLDS.filter((w) => w.id !== worldId);
    const chosen = others[Math.floor(Math.random() * others.length)] ?? SENSORY_WORLDS[0];
    applyWorld(chosen);
    showToast(`Drifted into ${chosen.name}`);
  }, [worldId, applyWorld, showToast]);

  const toggleFavorite = useCallback((id: string) => {
    setPersisted((prev) => {
      const exists = prev.favorites.includes(id);
      return {
        ...prev,
        favorites: exists ? prev.favorites.filter((f) => f !== id) : [id, ...prev.favorites].slice(0, 60)
      };
    });
  }, []);

  // MediaSession lock-screen controls
  useEffect(() => {
    audioEngine.updateMediaSession(
      activePresetName ?? activeWorld.name,
      activePillar.label,
      activeSubMode.name,
      isPlaying,
      {
        onPlay: () => { if (!isPlaying) void togglePlay(); },
        onPause: () => { if (isPlaying) void togglePlay(); },
        onPrevWorld: () => stepWorld(-1),
        onNextWorld: () => stepWorld(1)
      }
    );
  }, [activePresetName, activeWorld.name, activePillar.label, activeSubMode.name, isPlaying, togglePlay, stepWorld]);

  // Apply an AI Journey phase smoothly
  const applyJourneyPhase = useCallback(
    (journey: AiJourney, phaseIdx: number) => {
      const phase = journey.phases[phaseIdx];
      if (!phase) return;
      const world = getWorldById(phase.worldId);
      setPillarId(phase.pillar);
      setSubModeId(phase.subMode);
      setWorldId(world.id);
      setBeatHz(phase.beatHz);
      setNeuralLevel(phase.neuralLevel);
      setMix({ ...phase.mix });
      setActivePresetName(`${journey.title} · ${phase.label}`);
      audioEngine.playChime("start");
      showToast(`Phase ${phaseIdx + 1}: ${phase.label}`);
    },
    [showToast]
  );

  // Session timer, Pomodoro & AI Journey progression
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      if (activeJourney) {
        setActiveJourney((prev) => {
          if (!prev) return null;
          const phase = prev.phases[prev.activePhaseIndex];
          const nextElapsed = prev.phaseElapsedSec + 1;
          if (nextElapsed >= phase.durationMin * 60) {
            if (prev.activePhaseIndex < prev.phases.length - 1) {
              const nextIdx = prev.activePhaseIndex + 1;
              const updated = { ...prev, activePhaseIndex: nextIdx, phaseElapsedSec: 0 };
              window.setTimeout(() => applyJourneyPhase(updated, nextIdx), 0);
              return updated;
            }
            audioEngine.playChime("end");
            audioEngine.pause(custom.fadeSpeedSec);
            audioEngine.setWakeLock(false);
            flushSessionStats();
            setIsPlaying(false);
            showToast("Journey complete");
            return null;
          }
          return { ...prev, phaseElapsedSec: nextElapsed };
        });
        return;
      }

      setElapsedSec((prev) => {
        const next = prev + 1;
        if (timerConfig.mode === "countdown") {
          if (next >= timerConfig.countdownMins * 60) {
            audioEngine.playChime("end");
            audioEngine.pause(custom.fadeSpeedSec);
            audioEngine.setWakeLock(false);
            flushSessionStats();
            setIsPlaying(false);
            showToast("Session complete");
            return 0;
          }
        } else if (timerConfig.mode === "pomodoro") {
          const limit = (pomoPhase === "focus" ? timerConfig.pomoFocusMins : timerConfig.pomoBreakMins) * 60;
          if (next >= limit) {
            audioEngine.playChime(pomoPhase === "focus" ? "end" : "start");
            const nextPhase = pomoPhase === "focus" ? "break" : "focus";
            setPomoPhase(nextPhase);
            showToast(nextPhase === "break" ? "Time for a gentle break" : "Back to focus");
            return 0;
          }
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying, timerConfig, pomoPhase, activeJourney, custom.fadeSpeedSec, flushSessionStats, showToast, applyJourneyPhase]);

  // Ref-driven breathing pacer loop
  useEffect(() => {
    if (!breathingActive) {
      breathingLiveRef.current.active = false;
      breathingLiveRef.current.scale = 1;
      return;
    }

    const steps = breathingPreset.steps;
    let rafId = 0;
    let stepIdx = 0;
    let cycle = 1;
    let stepStart = performance.now();
    let lastCueIdx = -1;
    breathingLiveRef.current.active = true;

    const tick = (now: number) => {
      const step = steps[stepIdx];
      const elapsedStep = (now - stepStart) / 1000;
      const progress = Math.min(1, elapsedStep / Math.max(0.1, step.durationSec));
      if (stepIdx !== lastCueIdx) {
        lastCueIdx = stepIdx;
        if (persisted.prefs.breathingCueAudio) audioEngine.playBreathCue(step.kind);
      }
      const eased = 0.5 - Math.cos(progress * Math.PI) * 0.5;
      const scale =
        step.kind === "inhale" ? 0.84 + eased * 0.38 :
        step.kind === "hold" ? 1.22 :
        step.kind === "exhale" ? 1.22 - eased * 0.38 : 0.84;

      breathingLiveRef.current.phase = step.kind;
      breathingLiveRef.current.label = step.label;
      breathingLiveRef.current.progress = progress;
      breathingLiveRef.current.scale = scale;
      breathingLiveRef.current.remainingSec = Math.max(0, step.durationSec - elapsedStep);
      breathingLiveRef.current.cycle = cycle;

      if (elapsedStep >= step.durationSec) {
        stepIdx = (stepIdx + 1) % steps.length;
        if (stepIdx === 0) cycle += 1;
        stepStart = now;
        lastCueIdx = -1;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      breathingLiveRef.current.active = false;
      breathingLiveRef.current.scale = 1;
    };
  }, [breathingActive, breathingPreset, persisted.prefs.breathingCueAudio]);

  // Keyboard shortcuts
  const shortcutHandlers = useMemo(
    () => ({
      onTogglePlay: togglePlay,
      onToggleMute: () => setMuted((m) => !m),
      onSelectPillar: selectPillar,
      onToggleSanctuary: () => setSanctuary((s) => !s),
      onToggleMixer: () => setOverlay((o) => (o === "mixer" ? null : "mixer")),
      onToggleBreathing: () => setOverlay((o) => (o === "breathing" ? null : "breathing")),
      onToggleSignalLab: () => setOverlay((o) => (o === "signal" ? null : "signal")),
      onToggleCustomize: () => setOverlay((o) => (o === "customize" ? null : "customize")),
      onToggleAiStudio: () => setOverlay((o) => (o === "ai" ? null : "ai")),
      onEscape: () => {
        if (overlay !== null) setOverlay(null);
        else if (sanctuary) setSanctuary(false);
      }
    }),
    [togglePlay, selectPillar, overlay, sanctuary]
  );
  useKeyboardShortcuts(shortcutHandlers);

  const timerLabel = useMemo(() => {
    if (activeJourney) {
      const ph = activeJourney.phases[activeJourney.activePhaseIndex];
      return `${ph.label} ${formatClock(Math.max(0, ph.durationMin * 60 - activeJourney.phaseElapsedSec))}`;
    }
    if (timerConfig.mode === "infinite") {
      return !isPlaying && elapsedSec === 0 ? "Timer" : formatClock(elapsedSec);
    }
    if (timerConfig.mode === "countdown") {
      return formatClock(Math.max(0, timerConfig.countdownMins * 60 - elapsedSec));
    }
    const target = (pomoPhase === "focus" ? timerConfig.pomoFocusMins : timerConfig.pomoBreakMins) * 60;
    return `${pomoPhase === "focus" ? "Focus" : "Break"} ${formatClock(Math.max(0, target - elapsedSec))}`;
  }, [activeJourney, timerConfig, elapsedSec, pomoPhase, isPlaying]);

  const orbTimerReadout = useMemo(() => {
    if (activeJourney) {
      const ph = activeJourney.phases[activeJourney.activePhaseIndex];
      return formatClock(Math.max(0, ph.durationMin * 60 - activeJourney.phaseElapsedSec));
    }
    if (timerConfig.mode === "countdown") {
      return formatClock(Math.max(0, timerConfig.countdownMins * 60 - elapsedSec));
    }
    if (timerConfig.mode === "pomodoro") {
      const target = (pomoPhase === "focus" ? timerConfig.pomoFocusMins : timerConfig.pomoBreakMins) * 60;
      return formatClock(Math.max(0, target - elapsedSec));
    }
    return formatClock(elapsedSec);
  }, [activeJourney, timerConfig, elapsedSec, pomoPhase]);

  const timerProgress: number | null = useMemo(() => {
    if (activeJourney) {
      const ph = activeJourney.phases[activeJourney.activePhaseIndex];
      return Math.min(1, Math.max(0, activeJourney.phaseElapsedSec / Math.max(1, ph.durationMin * 60)));
    }
    if (timerConfig.mode === "countdown") {
      return Math.min(1, Math.max(0, elapsedSec / Math.max(1, timerConfig.countdownMins * 60)));
    }
    if (timerConfig.mode === "pomodoro") {
      const target = (pomoPhase === "focus" ? timerConfig.pomoFocusMins : timerConfig.pomoBreakMins) * 60;
      return Math.min(1, Math.max(0, elapsedSec / Math.max(1, target)));
    }
    return null;
  }, [activeJourney, timerConfig, elapsedSec, pomoPhase]);

  const handleUploadBackdropFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) {
      showToast("Please pick a PNG, JPEG, or WebP image");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      showToast("Wallpaper must be under 4 MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result.startsWith("data:image/")) {
        showToast("Could not read that image");
        return;
      }
      setBackdropUrl(result);
      void saveBackdropDataUrl(result);
      setPersisted((prev) => ({
        ...prev,
        customization: { ...prev.customization, useCustomBackdrop: true }
      }));
      showToast("Wallpaper applied with live scene overlay");
    };
    reader.onerror = () => showToast("Could not read that image");
    reader.readAsDataURL(file);
  }, [showToast]);

  const captureMixSnapshot = useCallback((): MixSnapshot => ({
    mix: { ...mix },
    lpfHz,
    binauralBlend,
    isochronicBlend,
    musicDensity: persisted.calibration.musicDensity,
    layerTuning: structuredClone(persisted.layerTuning),
    sfx: structuredClone(persisted.sfx),
    masterRack: structuredClone(persisted.masterRack)
  }), [mix, lpfHz, binauralBlend, isochronicBlend, persisted.calibration.musicDensity, persisted.layerTuning, persisted.sfx, persisted.masterRack]);

  const restoreMixSnapshot = useCallback((snap: MixSnapshot) => {
    setMix({ ...snap.mix });
    setLpfHz(snap.lpfHz);
    setBinauralBlend(snap.binauralBlend);
    setIsochronicBlend(snap.isochronicBlend);
    setPersisted((prev) => ({
      ...prev,
      calibration: { ...prev.calibration, musicDensity: snap.musicDensity },
      layerTuning: structuredClone(snap.layerTuning),
      sfx: structuredClone(snap.sfx),
      masterRack: structuredClone(snap.masterRack)
    }));
  }, []);

  const pushUndoSnapshot = useCallback(() => {
    const snap = captureMixSnapshot();
    setHistoryPast((prev) => [...prev.slice(-24), snap]);
    setHistoryFuture([]);
  }, [captureMixSnapshot]);

  const handleUndo = useCallback(() => {
    setHistoryPast((prev) => {
      if (prev.length === 0) return prev;
      const target = prev[prev.length - 1];
      setHistoryFuture((f) => [captureMixSnapshot(), ...f.slice(0, 24)]);
      restoreMixSnapshot(target);
      showToast("Undid mix change");
      return prev.slice(0, -1);
    });
  }, [captureMixSnapshot, restoreMixSnapshot, showToast]);

  const handleRedo = useCallback(() => {
    setHistoryFuture((prev) => {
      if (prev.length === 0) return prev;
      const target = prev[0];
      setHistoryPast((p) => [...p.slice(-24), captureMixSnapshot()]);
      restoreMixSnapshot(target);
      showToast("Redid mix change");
      return prev.slice(1);
    });
  }, [captureMixSnapshot, restoreMixSnapshot, showToast]);

  const handleToggleAB = useCallback(() => {
    if (!slotB) {
      setSlotA(captureMixSnapshot());
      setSlotB(captureMixSnapshot());
      setActiveSlot("B");
      showToast("Stored Snapshot A — tweak freely to compare");
      return;
    }
    if (activeSlot === "A") {
      setSlotA(captureMixSnapshot());
      restoreMixSnapshot(slotB);
      setActiveSlot("B");
      showToast("Switched to Snapshot B");
    } else {
      setSlotB(captureMixSnapshot());
      if (slotA) restoreMixSnapshot(slotA);
      setActiveSlot("A");
      showToast("Switched to Snapshot A");
    }
  }, [slotA, slotB, activeSlot, captureMixSnapshot, restoreMixSnapshot, showToast]);

  // Ctrl+Z / Ctrl+Shift+Z Undo/Redo (ignored inside text inputs)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        if (e.shiftKey) {
          e.preventDefault();
          handleRedo();
        } else {
          e.preventDefault();
          handleUndo();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo, handleRedo]);

  const handleApplyMacro = useCallback((macro: MixerMacro) => {
    pushUndoSnapshot();
    setMix((prev) => {
      const next: MixLevels = { ...prev };
      (Object.keys(macro.mix) as LayerKey[]).forEach((k) => {
        if (!muteSolo.locked[k]) {
          next[k] = macro.mix[k];
        }
      });
      return next;
    });
    setLpfHz(macro.lpfHz);
    setBinauralBlend(macro.binauralBlend);
    setIsochronicBlend(macro.isochronicBlend);
    setPersisted((prev) => ({
      ...prev,
      calibration: { ...prev.calibration, musicDensity: macro.musicDensity }
    }));
    setActivePresetName(macro.label);
    audioEngine.playModeClick();
  }, [pushUndoSnapshot, muteSolo.locked]);

  const quickWorlds = useMemo(() => {
    const matching = SENSORY_WORLDS.filter((w) => w.pillar === pillarId);
    const list = [...matching.slice(0, 3)];
    if (!list.some((w) => w.id === activeWorld.id)) {
      list[list.length - 1] = activeWorld;
    }
    return list;
  }, [pillarId, activeWorld]);

  const handleSavePreset = (name: string) => {
    if (!isMember && persisted.customPresets.length >= 3) {
      showToast("Guest limit: 3 saved mixes. Sign in free for unlimited saves!");
      setOverlay("publik");
      return;
    }
    const preset: CustomMixPreset = {
      id: `custom-${Date.now()}`,
      name,
      pillar: pillarId,
      mix: { ...mix },
      lpfHz,
      binauralBlend,
      isochronicBlend,
      beatHz,
      createdAt: Date.now(),
      layerTuning: structuredClone(persisted.layerTuning),
      sfx: structuredClone(persisted.sfx),
      masterRack: structuredClone(persisted.masterRack)
    };
    setPersisted((prev) => ({
      ...prev,
      customPresets: [preset, ...prev.customPresets].slice(0, 60)
    }));
    setActivePresetName(name);
    showToast(`Saved "${name}"`);
  };

  const handleLoadPreset = (preset: CustomMixPreset) => {
    pushUndoSnapshot();
    setPillarId(preset.pillar);
    setMix({ ...preset.mix });
    setLpfHz(preset.lpfHz);
    setBinauralBlend(preset.binauralBlend);
    setIsochronicBlend(preset.isochronicBlend);
    setBeatHz(preset.beatHz);
    if (preset.layerTuning || preset.sfx || preset.masterRack) {
      setPersisted((prev) => ({
        ...prev,
        layerTuning: preset.layerTuning ? structuredClone(preset.layerTuning) : prev.layerTuning,
        sfx: preset.sfx ? structuredClone(preset.sfx) : prev.sfx,
        masterRack: preset.masterRack ? structuredClone(preset.masterRack) : prev.masterRack
      }));
    }
    setActivePresetName(preset.name);
    audioEngine.playModeClick();
    showToast(`Loaded "${preset.name}"`);
  };

  const handleRandomizeMix = (respectLocks = true) => {
    pushUndoSnapshot();
    setMix((prev) => {
      const next: MixLevels = { ...prev };
      const cand: MixLevels = {
        entrainment: 0.3 + Math.random() * 0.4,
        brown: Math.random() * 0.24,
        pinkWhite: Math.random() * 0.22,
        keys: 0.25 + Math.random() * 0.55,
        pad: 0.25 + Math.random() * 0.45,
        rain: Math.random() > 0.4 ? Math.random() * 0.65 : 0,
        ocean: Math.random() > 0.65 ? Math.random() * 0.55 : 0,
        wind: Math.random() > 0.55 ? Math.random() * 0.48 : 0,
        hearth: Math.random() > 0.6 ? Math.random() * 0.48 : 0,
        subBass: 0.04 + Math.random() * 0.12
      };
      (Object.keys(cand) as LayerKey[]).forEach((k) => {
        if (!respectLocks || !muteSolo.locked[k]) next[k] = cand[k];
      });
      return next;
    });
    setActivePresetName("Custom Blend");
    audioEngine.playModeClick();
  };

  const handleApplyMoodMix = (res: ValidatedMoodMix) => {
    const world = getWorldById(res.worldId);
    setPillarId(res.pillar);
    setSubModeId(res.subMode);
    setWorldId(world.id);
    setBeatHz(res.beatHz);
    setNeuralLevel(res.neuralLevel);
    setMix(res.mix);
    setLpfHz(res.lpfHz);
    setBinauralBlend(res.binauralBlend);
    setTimerConfig((c) => ({ ...c, mode: "countdown", countdownMins: res.timerMins }));
    setElapsedSec(0);
    setPersisted((prev) => ({
      ...prev,
      calibration: { ...prev.calibration, musicDensity: res.musicDensity },
      customization: { ...prev.customization, atmosphereOverride: res.atmosphere }
    }));
    markWorldVisited(world.id);
    showToast("Custom mood mix applied");
  };

  const handleOpenPublik = useCallback((paywall?: Publik402Payload) => {
    if (paywall) setPublikPaywall(paywall);
    setOverlay("publik");
    if (!publikStatus) void refreshPublik(false);
  }, [publikStatus, refreshPublik]);

  return (
    <div className={`app-shell${sanctuary ? " sanctuary-active" : ""}${custom.compactHud ? " compact-hud" : ""}`}>
      <AtmosphereCanvas
        worldId={worldId}
        worldSceneMode={custom.worldSceneMode}
        abstractScene={activeAtmosphere}
        lighting={activeLighting}
        particleContrast={custom.particleContrast}
        worldLighting={custom.worldLighting}
        horizonWaves={custom.horizonWaves}
        orbTextBloom={custom.orbTextBloom}
        sceneParallax={custom.sceneParallax}
        parallaxStrength={custom.parallaxStrength}
        isPlaying={isPlaying}
        brightness={custom.atmosphereBrightness}
        vibrancyBoost={vibrancy.canvasBoost}
        motionIntensity={custom.motionIntensity}
        backdropUrl={custom.useCustomBackdrop ? backdropUrl : null}
        backdropDim={custom.backdropDim}
        backdropBlur={custom.backdropBlur}
        backdropOverlayStrength={custom.backdropOverlayStrength}
        showVignette={custom.softVignette}
      />
      {custom.filmGrain && <div className="film-grain" aria-hidden="true" />}

      <Header
        activePillar={pillarId}
        activeOverlay={overlay}
        publikStatus={publikStatus}
        onSelectPillar={selectPillar}
        onOpenPublik={() => handleOpenPublik()}
      />

      <SubModeBar
        subModes={activePillar.subModes}
        activeSubModeId={activeSubMode.id}
        activeOverlay={overlay}
        sanctuaryActive={sanctuary}
        onSelect={(sub) => selectSubMode(sub.id)}
        onOpenCustomize={() => setOverlay(overlay === "customize" ? null : "customize")}
        onOpenAiStudio={() => setOverlay(overlay === "ai" ? null : "ai")}
        onOpenSignalLab={() => setOverlay(overlay === "signal" ? null : "signal")}
        onOpenBreathing={() => setOverlay(overlay === "breathing" ? null : "breathing")}
        onOpenStats={() => setOverlay(overlay === "stats" ? null : "stats")}
        onToggleSanctuary={() => setSanctuary((s) => !s)}
        onOpenBugReport={() => setOverlay(overlay === "bug" ? null : "bug")}
      />

      {!persisted.dismissedWelcome && !isMember && !sanctuary && (
        <div className="welcome-banner" role="region" aria-label="Welcome to Flow Club">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 600, fontSize: 13.5 }}>
              <Sparkles size={15} color="var(--orb-core)" />
              <span>Unlock AI Studio &amp; Flow Club</span>
            </div>
            <button
              type="button"
              className="icon-btn"
              style={{ width: 24, height: 24 }}
              aria-label="Dismiss welcome banner"
              onClick={() => setPersisted((prev) => ({ ...prev, dismissedWelcome: true }))}
            >
              <X size={13} />
            </button>
          </div>
          <p className="mixer-desc" style={{ margin: "6px 0 10px" }}>
            All 48 worlds stay free forever. Sign in with Publik for Mood-to-Mix, Session Journeys, exclusive themes &amp; orb styles.
          </p>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 1, padding: "6px 10px", fontSize: 12 }}
              onClick={() => {
                setPersisted((prev) => ({ ...prev, dismissedWelcome: true }));
                handleOpenPublik();
              }}
            >
              Sign in with publik
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: "6px 10px", fontSize: 12 }}
              onClick={() => setPersisted((prev) => ({ ...prev, dismissedWelcome: true }))}
            >
              Maybe later
            </button>
          </div>
        </div>
      )}

      <main className="main-stage">
        <div className="stage-heading">
          <h1 className="stage-title">{activePresetName ?? activeWorld.name}</h1>
          <p className="stage-tagline">{activeWorld.tagline}</p>
        </div>

        <CentralOrb
          isPlaying={isPlaying}
          lighting={activeLighting}
          beatHz={effectiveBeatHz}
          orbStyle={custom.orbStyle}
          orbSize={custom.orbSize}
          glowIntensity={custom.glowIntensity}
          orbTextBloom={custom.orbTextBloom}
          vibrancyBoost={vibrancy.canvasBoost}
          noteRipples={custom.noteRipples}
          motionIntensity={custom.motionIntensity}
          timerProgress={timerProgress}
          timerReadout={orbTimerReadout}
          breathingRef={breathingLiveRef}
          onTogglePlay={() => void togglePlay()}
        />

        {activeJourney && (
          <div className="journey-bar">
            {activeJourney.phases.map((ph, idx) => {
              const pct =
                idx < activeJourney.activePhaseIndex
                  ? 100
                  : idx === activeJourney.activePhaseIndex
                    ? Math.min(100, (activeJourney.phaseElapsedSec / (ph.durationMin * 60)) * 100)
                    : 0;
              return (
                <button
                  key={ph.id}
                  type="button"
                  className="journey-seg"
                  title={`${ph.label} (${ph.durationMin}m)`}
                  onClick={() => {
                    const updated = { ...activeJourney, activePhaseIndex: idx, phaseElapsedSec: 0 };
                    setActiveJourney(updated);
                    applyJourneyPhase(updated, idx);
                  }}
                >
                  <div className="journey-seg-fill" style={{ width: `${pct}%` }} />
                </button>
              );
            })}
          </div>
        )}

        <div className="quick-world-bar">
          {quickWorlds.map((w) => {
            const isSelected = w.id === activeWorld.id && !activePresetName;
            return (
              <button
                key={w.id}
                type="button"
                className={`world-chip${isSelected ? " active" : ""}`}
                onClick={() => applyWorld(w, true)}
                data-hint={`${w.name}: ${w.tagline}`}
              >
                {custom.worldPillStyle === "icons" && (
                  <WorldIcon worldId={w.id} size={14} className="world-pill-icon" />
                )}
                {custom.worldPillStyle === "theme-dots" && (
                  <span className="world-dot" style={{ backgroundColor: "var(--orb-mid)" }} />
                )}
                <span>{w.name}</span>
              </button>
            );
          })}
          <button
            type="button"
            className="world-browse-btn"
            onClick={() => setOverlay("worlds")}
          >
            <Compass size={13} strokeWidth={1.75} />
            <span>All 48 Worlds ⌄</span>
          </button>
          <button
            type="button"
            className="timer-pill tabular-nums"
            onClick={() => setOverlay("timer")}
          >
            <Clock size={12.5} strokeWidth={1.75} />
            <span>{timerLabel}</span>
          </button>
        </div>
      </main>

      <PlayerDock
        isPlaying={isPlaying}
        worldName={activePresetName ?? activeWorld.name}
        pillarLabel={activePillar.label}
        beatHz={effectiveBeatHz}
        bandName={getBandName(effectiveBeatHz)}
        isFavorite={persisted.favorites.includes(activeWorld.id)}
        neuralLevel={neuralLevel}
        spatialDrift={persisted.prefs.spatialDrift}
        muted={muted}
        masterVolume={persisted.prefs.masterVolume}
        mixerOpen={overlay === "mixer"}
        aiOpen={overlay === "ai"}
        onTogglePlay={() => void togglePlay()}
        onToggleFavorite={() => toggleFavorite(activeWorld.id)}
        onToggleAi={() => setOverlay(overlay === "ai" ? null : "ai")}
        onSurprise={surpriseWorld}
        onChangeNeuralLevel={(lvl) => {
          setNeuralLevel(lvl);
          audioEngine.playModeClick();
        }}
        onToggleSpatial={() => {
          setPersisted((prev) => ({ ...prev, prefs: { ...prev.prefs, spatialDrift: !prev.prefs.spatialDrift } }));
          audioEngine.playModeClick();
        }}
        onToggleMixer={() => setOverlay(overlay === "mixer" ? null : "mixer")}
        onToggleMute={() => setMuted((m) => !m)}
        onChangeVolume={(val) => {
          setMuted(false);
          setPersisted((prev) => ({ ...prev, prefs: { ...prev.prefs, masterVolume: val } }));
          audioEngine.playUiTick(val);
        }}
      />

      <SanctuaryOverlay
        visible={sanctuary}
        isPlaying={isPlaying}
        timerText={timerLabel}
        worldName={activePresetName ?? activeWorld.name}
        activeJourney={activeJourney}
        focusPlan={focusPlan}
        onTogglePlay={() => void togglePlay()}
        onSkipPhase={() => {
          if (!activeJourney) return;
          const nextIdx = Math.min(activeJourney.phases.length - 1, activeJourney.activePhaseIndex + 1);
          const updated = { ...activeJourney, activePhaseIndex: nextIdx, phaseElapsedSec: 0 };
          setActiveJourney(updated);
          applyJourneyPhase(updated, nextIdx);
        }}
        onTogglePlanStep={(stepId) => {
          setFocusPlan((prev) =>
            prev
              ? { ...prev, steps: prev.steps.map((s) => (s.id === stepId ? { ...s, done: !s.done } : s)) }
              : null
          );
        }}
        onExit={() => setSanctuary(false)}
      />

      <MixerDrawer
        open={overlay === "mixer"}
        isPlaying={isPlaying}
        pillarId={pillarId}
        beatHz={effectiveBeatHz}
        mix={mix}
        muteSolo={muteSolo}
        lpfHz={lpfHz}
        binauralBlend={binauralBlend}
        isochronicBlend={isochronicBlend}
        musicDensity={persisted.calibration.musicDensity}
        layerTuning={persisted.layerTuning}
        sfx={persisted.sfx}
        masterRack={persisted.masterRack}
        customPresets={persisted.customPresets}
        canUndo={historyPast.length > 0}
        canRedo={historyFuture.length > 0}
        activeSlot={activeSlot}
        hasSlotB={Boolean(slotB)}
        onClose={() => setOverlay(null)}
        onChangeLayer={(key, value) => {
          setMix((prev) => ({ ...prev, [key]: value }));
          audioEngine.playUiTick(value);
        }}
        onToggleMute={(key) => {
          setMuteSolo((prev) => ({ ...prev, muted: { ...prev.muted, [key]: !prev.muted[key] } }));
          audioEngine.playModeClick();
        }}
        onToggleSolo={(key) => {
          setMuteSolo((prev) => ({ ...prev, soloed: prev.soloed === key ? null : key }));
          audioEngine.playModeClick();
        }}
        onToggleLock={(key) => {
          setMuteSolo((prev) => ({ ...prev, locked: { ...prev.locked, [key]: !prev.locked[key] } }));
          audioEngine.playModeClick();
        }}
        onApplyMacro={handleApplyMacro}
        onChangeLpf={setLpfHz}
        onChangeBinaural={setBinauralBlend}
        onChangeIsochronic={setIsochronicBlend}
        onChangeDensity={(d) =>
          setPersisted((prev) => ({ ...prev, calibration: { ...prev.calibration, musicDensity: d } }))
        }
        onChangeTuning={(next: LayerTuningState) =>
          setPersisted((prev) => ({ ...prev, layerTuning: next }))
        }
        onChangeSfx={(key: SfxKey, patch: Partial<SfxState[SfxKey]>) =>
          setPersisted((prev) => ({
            ...prev,
            sfx: { ...prev.sfx, [key]: { ...prev.sfx[key], ...patch } }
          }))
        }
        onChangeMasterRack={(patch: Partial<MasterRackState>) =>
          setPersisted((prev) => ({
            ...prev,
            masterRack: { ...prev.masterRack, ...patch }
          }))
        }
        onReset={() => {
          pushUndoSnapshot();
          setMix({ ...activeWorld.mix });
          setMuteSolo({ muted: { ...EMPTY_FLAGS }, soloed: null, locked: { ...EMPTY_FLAGS } });
          setLpfHz(activeWorld.lpfHz);
          setBinauralBlend(activeWorld.binauralBlend);
          setIsochronicBlend(activeWorld.isochronicBlend);
          setActivePresetName(null);
          showToast("Reset to world default");
        }}
        onRandomize={handleRandomizeMix}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onToggleAB={handleToggleAB}
        onSavePreset={handleSavePreset}
        onLoadPreset={handleLoadPreset}
        onImportPreset={(preset) =>
          setPersisted((prev) => ({
            ...prev,
            customPresets: [preset, ...prev.customPresets].slice(0, 60)
          }))
        }
        onNotify={showToast}
      />

      <WorldsDrawer
        open={overlay === "worlds"}
        worlds={SENSORY_WORLDS}
        activeWorldId={worldId}
        isPlaying={isPlaying}
        favorites={persisted.favorites}
        recentWorlds={persisted.recentWorlds}
        customPresets={persisted.customPresets}
        isMember={isMember}
        onClose={() => setOverlay(null)}
        onSelectWorld={(w) => applyWorld(w)}
        onToggleFavorite={toggleFavorite}
        onSurprise={surpriseWorld}
        onLoadPreset={handleLoadPreset}
        onRenamePreset={(id, name) =>
          setPersisted((prev) => ({
            ...prev,
            customPresets: prev.customPresets.map((p) => (p.id === id ? { ...p, name } : p))
          }))
        }
        onDuplicatePreset={(preset) => {
          const copy = { ...preset, id: `custom-${Date.now()}`, name: `${preset.name} Copy`, createdAt: Date.now() };
          setPersisted((prev) => ({ ...prev, customPresets: [copy, ...prev.customPresets].slice(0, 60) }));
          showToast(`Duplicated "${preset.name}"`);
        }}
        onDeletePreset={(id) =>
          setPersisted((prev) => ({
            ...prev,
            customPresets: prev.customPresets.filter((p) => p.id !== id)
          }))
        }
        onImportPreset={(preset) =>
          setPersisted((prev) => ({
            ...prev,
            customPresets: [preset, ...prev.customPresets].slice(0, 60)
          }))
        }
        onOpenPublik={() => handleOpenPublik()}
        onNotify={showToast}
      />

      <CustomizeDrawer
        open={overlay === "customize"}
        customization={custom}
        isMember={isMember}
        backdropUrl={backdropUrl}
        onClose={() => setOverlay(null)}
        onChange={(next: CustomizationState) =>
          setPersisted((prev) => ({ ...prev, customization: next }))
        }
        onUploadBackdropFile={handleUploadBackdropFile}
        onClearBackdrop={() => {
          setBackdropUrl(null);
          void clearBackdropDataUrl();
          setPersisted((prev) => ({
            ...prev,
            customization: { ...prev.customization, useCustomBackdrop: false }
          }));
        }}
        onOpenPublik={() => handleOpenPublik()}
        onNotify={showToast}
      />

      <AiStudioDrawer
        open={overlay === "ai"}
        initialShowByok={aiOpenByok}
        publikStatus={publikStatus}
        byok={persisted.byok}
        currentMix={mix}
        locked={muteSolo.locked}
        currentWorldId={worldId}
        currentPillar={pillarId}
        backdropUrl={backdropUrl}
        backdropDim={custom.backdropDim}
        backdropBlur={custom.backdropBlur}
        backdropOverlayStrength={custom.backdropOverlayStrength}
        useCustomBackdrop={custom.useCustomBackdrop}
        onClose={() => {
          setAiOpenByok(false);
          setOverlay(null);
        }}
        onOpenPublik={handleOpenPublik}
        onSaveByok={(next) => setPersisted((prev) => ({ ...prev, byok: next }))}
        onApplyMoodMix={handleApplyMoodMix}
        onApplyRemix={(nextMix, nextLpf, nextBeat) => {
          setUndoMixSnapshot({ mix: { ...mix }, lpfHz, beatHz });
          setMix(nextMix);
          if (typeof nextLpf === "number") setLpfHz(nextLpf);
          if (typeof nextBeat === "number") setBeatHz(nextBeat);
        }}
        onUndoRemix={() => {
          if (!undoMixSnapshot) return;
          setMix(undoMixSnapshot.mix);
          setLpfHz(undoMixSnapshot.lpfHz);
          setBeatHz(undoMixSnapshot.beatHz);
          setUndoMixSnapshot(null);
          showToast("Undid last remix");
        }}
        canUndoRemix={Boolean(undoMixSnapshot)}
        onStartJourney={(journey) => {
          setActiveJourney(journey);
          applyJourneyPhase(journey, 0);
          if (!isPlaying) void togglePlay();
        }}
        onLaunchFocusPlan={(plan, pillar, wId, mixPatch) => {
          const w = getWorldById(wId);
          setFocusPlan(plan);
          setPillarId(pillar);
          setWorldId(w.id);
          setMix({ ...w.mix, ...mixPatch });
          setTimerConfig((c) => ({ ...c, mode: "countdown", countdownMins: plan.timerMins }));
          setElapsedSec(0);
          setSanctuary(true);
          if (!isPlaying) void togglePlay();
        }}
        onSaveBackdrop={(dataUrl) => {
          setBackdropUrl(dataUrl);
          void saveBackdropDataUrl(dataUrl);
          setPersisted((prev) => ({
            ...prev,
            customization: { ...prev.customization, useCustomBackdrop: true }
          }));
        }}
        onUploadBackdropFile={handleUploadBackdropFile}
        onClearBackdrop={() => {
          setBackdropUrl(null);
          void clearBackdropDataUrl();
          setPersisted((prev) => ({
            ...prev,
            customization: { ...prev.customization, useCustomBackdrop: false }
          }));
        }}
        onUpdateBackdropStyle={(dim, blur, enabled, overlayStrength?: BackdropOverlayStrength) =>
          setPersisted((prev) => ({
            ...prev,
            customization: {
              ...prev.customization,
              backdropDim: dim,
              backdropBlur: blur,
              useCustomBackdrop: enabled,
              backdropOverlayStrength: overlayStrength ?? prev.customization.backdropOverlayStrength
            }
          }))
        }
        onNotify={showToast}
      />

      <PublikModal
        open={overlay === "publik"}
        status={publikStatus}
        loading={publikLoading}
        paywall={publikPaywall}
        byok={persisted.byok}
        onRefresh={refreshPublik}
        onOpenAiByok={() => {
          setAiOpenByok(true);
          setOverlay("ai");
        }}
        onClearPaywall={() => setPublikPaywall(null)}
        onClose={() => setOverlay(null)}
      />

      <TimerModal
        open={overlay === "timer"}
        config={timerConfig}
        pomoPhase={pomoPhase}
        remainingLabel={timerLabel}
        activeJourney={activeJourney}
        onClose={() => setOverlay(null)}
        onApply={(cfg) => {
          setTimerConfig(cfg);
          setElapsedSec(0);
          setPomoPhase("focus");
        }}
        onResetTimer={() => {
          setElapsedSec(0);
          setPomoPhase("focus");
        }}
        onJumpJourneyPhase={(idx) => {
          if (!activeJourney) return;
          const updated = { ...activeJourney, activePhaseIndex: idx, phaseElapsedSec: 0 };
          setActiveJourney(updated);
          applyJourneyPhase(updated, idx);
        }}
        onClearJourney={() => setActiveJourney(null)}
      />

      <SignalLabModal
        open={overlay === "signal"}
        isPlaying={isPlaying}
        beatHz={effectiveBeatHz}
        neuralLevel={neuralLevel}
        entrainmentMix={mix.entrainment}
        accentColor={resolvedVisuals.accentHex}
        accentSecondary={resolvedVisuals.accent2Hex}
        onClose={() => setOverlay(null)}
      />

      <BreathingModal
        open={overlay === "breathing"}
        active={breathingActive}
        activePresetId={breathingPreset.id}
        cueAudio={persisted.prefs.breathingCueAudio}
        accentColor={resolvedVisuals.accentHex}
        accentSecondary={resolvedVisuals.accent2Hex}
        breathingRef={breathingLiveRef}
        onClose={() => setOverlay(null)}
        onStart={(preset) => {
          setBreathingPreset(preset);
          setBreathingActive(true);
          showToast(`${preset.name} started`);
        }}
        onStop={() => {
          setBreathingActive(false);
          showToast("Breathing pacer stopped");
        }}
        onToggleCueAudio={() =>
          setPersisted((prev) => ({
            ...prev,
            prefs: { ...prev.prefs, breathingCueAudio: !prev.prefs.breathingCueAudio }
          }))
        }
      />

      <CalibrationModal
        open={overlay === "calibration"}
        calibration={persisted.calibration}
        uiSounds={persisted.prefs.uiSounds}
        onClose={() => setOverlay(null)}
        onSave={(nextCal: CalibrationState, nextUiSounds: boolean) => {
          setPersisted((prev) => ({
            ...prev,
            calibration: nextCal,
            prefs: { ...prev.prefs, uiSounds: nextUiSounds }
          }));
          setNeuralLevel(nextCal.defaultNeuralLevel);
          showToast("Sound profile updated");
        }}
      />

      <StatsModal
        open={overlay === "stats"}
        stats={persisted.stats}
        visitedCount={persisted.visitedWorlds.length}
        worldName={activePresetName ?? activeWorld.name}
        pillarLabel={activePillar.label}
        accentColor={resolvedVisuals.accentHex}
        accentSecondary={resolvedVisuals.accent2Hex}
        bgBase={resolvedVisuals.baseHex}
        isMember={isMember}
        memberHandle={publikStatus?.handle ?? null}
        backdropUrl={custom.useCustomBackdrop ? backdropUrl : null}
        onOpenPublik={() => handleOpenPublik()}
        onClose={() => setOverlay(null)}
      />

      {/* Protected Report a Bug modal — preserved untouched */}
      <BugReportModal
        open={overlay === "bug"}
        contextSummary={`v${APP_VERSION} · ${activePillar.label}/${activeSubMode.name} · ${activeWorld.name}`}
        onClose={() => setOverlay(null)}
      />

      <HintToast message={toast ?? touchHint} />
    </div>
  );
}
