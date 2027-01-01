import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Clock, Compass } from "lucide-react";
import { audioEngine } from "./audio/engine";
import type {
  BreathingLiveState,
  BreathingPreset,
  CalibrationState,
  CustomMixPreset,
  EngineParams,
  LayerKey,
  LayerMuteSolo,
  MixLevels,
  NeuralEffectLevel,
  PillarId,
  SensoryWorld
} from "./audio/types";
import { BREATHING_PRESETS } from "./data/breathing";
import { getBandName, getSubMode, PILLARS } from "./data/modes";
import { getWorldById, SENSORY_WORLDS } from "./data/worlds";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { useLongPressHints } from "./hooks/useLongPressHints";
import { APP_VERSION } from "./lib/publik";
import {
  loadPersistedState,
  recordSessionMinutes,
  savePersistedState,
  type PersistedState
} from "./lib/storage";
import { AmbientBackdrop } from "./components/AmbientBackdrop";
import { BreathingModal } from "./components/BreathingModal";
import { BugReportModal } from "./components/BugReportModal";
import { CalibrationModal } from "./components/CalibrationModal";
import { CentralOrb } from "./components/CentralOrb";
import { Header } from "./components/Header";
import { HintToast } from "./components/HintToast";
import { MixerDrawer } from "./components/MixerDrawer";
import { PlayerDock } from "./components/PlayerDock";
import { SanctuaryOverlay } from "./components/SanctuaryOverlay";
import { SignalLabModal } from "./components/SignalLabModal";
import { StatsModal } from "./components/StatsModal";
import { TimerModal, type TimerConfig } from "./components/TimerModal";
import { WorldsDrawer } from "./components/WorldsDrawer";
import { SubModeBar } from "./components/SubModeBar";

type OverlayKind =
  | null
  | "mixer"
  | "worlds"
  | "timer"
  | "signal"
  | "breathing"
  | "calibration"
  | "stats"
  | "bug";

const EMPTY_MUTE: Record<LayerKey, boolean> = {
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

function formatClock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}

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
  const [muteSolo, setMuteSolo] = useState<LayerMuteSolo>({
    muted: { ...EMPTY_MUTE },
    soloed: null
  });
  const [beatHz, setBeatHz] = useState(initialWorld.beatHz);
  const [carrierHz, setCarrierHz] = useState(initialWorld.carrierHz);
  const [neuralLevel, setNeuralLevel] = useState<NeuralEffectLevel>(
    initialPersisted.calibration.defaultNeuralLevel
  );
  const [lpfHz, setLpfHz] = useState(initialWorld.lpfHz);
  const [binauralBlend, setBinauralBlend] = useState(initialWorld.binauralBlend);
  const [isochronicBlend, setIsochronicBlend] = useState(initialWorld.isochronicBlend);
  const [muted, setMuted] = useState(false);
  const [sanctuary, setSanctuary] = useState(false);
  const [overlay, setOverlay] = useState<OverlayKind>(null);
  const [toast, setToast] = useState<string | null>(null);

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

  // Ref-driven breathing pacer (zero per-frame React re-renders)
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

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 2200);
  }, []);

  // Persist user settings, presets, calibration & stats safely
  useEffect(() => {
    savePersistedState(persisted);
  }, [persisted]);

  // Apply dynamic CSS theme variables for active pillar
  useEffect(() => {
    const root = document.documentElement;
    const { accent, accentSecondary, soft, glow, rgb } = activePillar.colors;
    root.style.setProperty("--accent", accent);
    root.style.setProperty("--accent-2", accentSecondary);
    root.style.setProperty("--accent-soft", soft);
    root.style.setProperty("--accent-glow", glow);
    root.style.setProperty("--accent-rgb", rgb.join(", "));
  }, [activePillar]);

  const currentParams: EngineParams = useMemo(
    () => ({
      mix,
      muteSolo,
      beatHz,
      carrierHz,
      neuralLevel,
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
      uiSounds: persisted.prefs.uiSounds
    }),
    [
      mix,
      muteSolo,
      beatHz,
      carrierHz,
      neuralLevel,
      binauralBlend,
      isochronicBlend,
      lpfHz,
      activeWorld,
      activeSubMode.bowlMode,
      persisted.calibration.warmthBias,
      persisted.calibration.musicDensity,
      persisted.prefs.spatialDrift,
      persisted.prefs.masterVolume,
      persisted.prefs.uiSounds,
      muted
    ]
  );

  useEffect(() => {
    audioEngine.applyParams(currentParams, 0.35);
  }, [currentParams]);

  const applyWorld = useCallback(
    (world: SensoryWorld, keepCurrentSubMode = false) => {
      setWorldId(world.id);
      setActivePresetName(null);
      setMix({ ...world.mix });
      setMuteSolo({ muted: { ...EMPTY_MUTE }, soloed: null });
      setLpfHz(world.lpfHz);
      setBinauralBlend(world.binauralBlend);
      setIsochronicBlend(world.isochronicBlend);
      if (!keepCurrentSubMode) {
        setPillarId(world.pillar);
        setSubModeId(world.subMode);
        setBeatHz(world.beatHz);
        setCarrierHz(world.carrierHz);
        const sub = getSubMode(world.pillar, world.subMode);
        if (sub.defaultNeuralLevel) {
          setNeuralLevel(sub.defaultNeuralLevel);
        }
      }
      audioEngine.playModeClick();
    },
    []
  );

  const selectPillar = useCallback(
    (id: PillarId) => {
      const targetPillar = PILLARS[id];
      const sub = targetPillar.subModes[0];
      setPillarId(id);
      setSubModeId(sub.id);
      setBeatHz(sub.beatHz);
      setCarrierHz(sub.carrierHz);
      setNeuralLevel(sub.defaultNeuralLevel ?? persisted.calibration.defaultNeuralLevel);
      const defaultWorld = getWorldById(sub.defaultWorldId);
      setWorldId(defaultWorld.id);
      setActivePresetName(null);
      setMix({ ...defaultWorld.mix });
      setMuteSolo({ muted: { ...EMPTY_MUTE }, soloed: null });
      setLpfHz(defaultWorld.lpfHz);
      setBinauralBlend(defaultWorld.binauralBlend);
      setIsochronicBlend(defaultWorld.isochronicBlend);
      audioEngine.playModeClick();
    },
    [persisted.calibration.defaultNeuralLevel]
  );

  const selectSubMode = useCallback(
    (subId: string) => {
      const sub = getSubMode(pillarId, subId);
      setSubModeId(sub.id);
      setBeatHz(sub.beatHz);
      setCarrierHz(sub.carrierHz);
      if (sub.defaultNeuralLevel) {
        setNeuralLevel(sub.defaultNeuralLevel);
      }
      const nextWorld = getWorldById(sub.defaultWorldId);
      setWorldId(nextWorld.id);
      setActivePresetName(null);
      setMix({ ...nextWorld.mix });
      setLpfHz(nextWorld.lpfHz);
      setBinauralBlend(nextWorld.binauralBlend);
      setIsochronicBlend(nextWorld.isochronicBlend);
      audioEngine.playModeClick();
    },
    [pillarId]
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
      audioEngine.pause();
      audioEngine.setWakeLock(false);
      flushSessionStats();
      setIsPlaying(false);
    } else {
      sessionStartRef.current = Date.now();
      setIsPlaying(true);
      await audioEngine.play(currentParams);
      audioEngine.setWakeLock(true);
    }
  }, [isPlaying, currentParams, flushSessionStats]);

  // Step through worlds via MediaSession prev/next
  const stepWorld = useCallback(
    (dir: -1 | 1) => {
      const idx = SENSORY_WORLDS.findIndex((w) => w.id === worldId);
      const next = (idx + dir + SENSORY_WORLDS.length) % SENSORY_WORLDS.length;
      applyWorld(SENSORY_WORLDS[next]);
    },
    [worldId, applyWorld]
  );

  // Sync MediaSession lock-screen metadata and controls
  useEffect(() => {
    audioEngine.updateMediaSession(
      activePresetName ?? activeWorld.name,
      activePillar.label,
      activeSubMode.name,
      isPlaying,
      {
        onPlay: () => {
          if (!isPlaying) togglePlay();
        },
        onPause: () => {
          if (isPlaying) togglePlay();
        },
        onPrevWorld: () => stepWorld(-1),
        onNextWorld: () => stepWorld(1)
      }
    );
  }, [
    activePresetName,
    activeWorld.name,
    activePillar.label,
    activeSubMode.name,
    isPlaying,
    togglePlay,
    stepWorld
  ]);

  // Session timer & Pomodoro auto-transition
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        if (timerConfig.mode === "countdown") {
          const target = timerConfig.countdownMins * 60;
          if (next >= target) {
            audioEngine.playChime("end");
            audioEngine.pause();
            audioEngine.setWakeLock(false);
            flushSessionStats();
            setIsPlaying(false);
            showToast("Session complete");
            return 0;
          }
        } else if (timerConfig.mode === "pomodoro") {
          const limit =
            (pomoPhase === "focus" ? timerConfig.pomoFocusMins : timerConfig.pomoBreakMins) * 60;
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
  }, [isPlaying, timerConfig, pomoPhase, flushSessionStats, showToast]);

  // Guided breathing pacer loop (pure ref updates, zero per-frame React setState)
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
      const elapsedSecStep = (now - stepStart) / 1000;
      const progress = Math.min(1, elapsedSecStep / Math.max(0.1, step.durationSec));

      if (stepIdx !== lastCueIdx) {
        lastCueIdx = stepIdx;
        if (persisted.prefs.breathingCueAudio) {
          audioEngine.playBreathCue(step.kind);
        }
      }

      let scale = 1;
      const eased = 0.5 - Math.cos(progress * Math.PI) * 0.5;
      if (step.kind === "inhale") scale = 0.84 + eased * 0.4;
      else if (step.kind === "hold") scale = 1.24;
      else if (step.kind === "exhale") scale = 1.24 - eased * 0.4;
      else scale = 0.84;

      breathingLiveRef.current.phase = step.kind;
      breathingLiveRef.current.label = step.label;
      breathingLiveRef.current.progress = progress;
      breathingLiveRef.current.scale = scale;
      breathingLiveRef.current.remainingSec = Math.max(0, step.durationSec - elapsedSecStep);
      breathingLiveRef.current.cycle = cycle;

      if (elapsedSecStep >= step.durationSec) {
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
      onEscape: () => {
        if (overlay !== null) setOverlay(null);
        else if (sanctuary) setSanctuary(false);
      }
    }),
    [togglePlay, selectPillar, overlay, sanctuary]
  );
  useKeyboardShortcuts(shortcutHandlers);

  // Timer readout string
  const timerLabel = useMemo(() => {
    if (timerConfig.mode === "infinite") return formatClock(elapsedSec);
    if (timerConfig.mode === "countdown") {
      return formatClock(Math.max(0, timerConfig.countdownMins * 60 - elapsedSec));
    }
    const target =
      (pomoPhase === "focus" ? timerConfig.pomoFocusMins : timerConfig.pomoBreakMins) * 60;
    return `${pomoPhase === "focus" ? "Focus" : "Break"} ${formatClock(Math.max(0, target - elapsedSec))}`;
  }, [timerConfig, elapsedSec, pomoPhase]);

  // Quick 3 world chips belonging to current pillar
  const quickWorlds = useMemo(() => {
    const matching = SENSORY_WORLDS.filter((w) => w.pillar === pillarId);
    const list = [...matching.slice(0, 3)];
    if (!list.some((w) => w.id === activeWorld.id)) {
      list[list.length - 1] = activeWorld;
    }
    return list;
  }, [pillarId, activeWorld]);

  const handleSavePreset = (name: string) => {
    const preset: CustomMixPreset = {
      id: `custom-${Date.now()}`,
      name,
      pillar: pillarId,
      mix: { ...mix },
      lpfHz,
      binauralBlend,
      isochronicBlend,
      beatHz,
      createdAt: Date.now()
    };
    setPersisted((prev) => ({
      ...prev,
      customPresets: [preset, ...prev.customPresets].slice(0, 40)
    }));
    setActivePresetName(name);
    showToast(`Saved "${name}"`);
  };

  const handleLoadPreset = (preset: CustomMixPreset) => {
    setPillarId(preset.pillar);
    setMix({ ...preset.mix });
    setLpfHz(preset.lpfHz);
    setBinauralBlend(preset.binauralBlend);
    setIsochronicBlend(preset.isochronicBlend);
    setBeatHz(preset.beatHz);
    setActivePresetName(preset.name);
    setMuteSolo({ muted: { ...EMPTY_MUTE }, soloed: null });
    audioEngine.playModeClick();
    showToast(`Loaded "${preset.name}"`);
  };

  const handleRenamePreset = (id: string, name: string) => {
    setPersisted((prev) => ({
      ...prev,
      customPresets: prev.customPresets.map((p) => (p.id === id ? { ...p, name } : p))
    }));
  };

  const handleDeletePreset = (id: string) => {
    setPersisted((prev) => ({
      ...prev,
      customPresets: prev.customPresets.filter((p) => p.id !== id)
    }));
  };

  const handleRandomizeMix = () => {
    const next: MixLevels = {
      entrainment: 0.35 + Math.random() * 0.45,
      brown: Math.random() * 0.65,
      pinkWhite: Math.random() * 0.35,
      keys: Math.random() * 0.65,
      pad: 0.2 + Math.random() * 0.55,
      rain: Math.random() > 0.45 ? Math.random() * 0.65 : 0,
      ocean: Math.random() > 0.65 ? Math.random() * 0.6 : 0,
      wind: Math.random() > 0.55 ? Math.random() * 0.55 : 0,
      hearth: Math.random() > 0.68 ? Math.random() * 0.55 : 0,
      subBass: 0.1 + Math.random() * 0.38
    };
    setMix(next);
    setActivePresetName("Custom Blend");
    audioEngine.playModeClick();
  };

  const handleSaveCalibration = (nextCal: CalibrationState, nextUiSounds: boolean) => {
    setPersisted((prev) => ({
      ...prev,
      calibration: nextCal,
      prefs: { ...prev.prefs, uiSounds: nextUiSounds }
    }));
    setNeuralLevel(nextCal.defaultNeuralLevel);
    showToast("Sound profile updated");
  };

  return (
    <div className={`app-shell${sanctuary ? " sanctuary-active" : ""}`}>
      <AmbientBackdrop palette={activeWorld.orbPalette} isPlaying={isPlaying} />
      <div className="film-grain" aria-hidden="true" />

      <Header
        activePillar={pillarId}
        activeOverlay={overlay}
        sanctuaryActive={sanctuary}
        onSelectPillar={selectPillar}
        onOpenTimer={() => setOverlay(overlay === "timer" ? null : "timer")}
        onOpenWorlds={() => setOverlay(overlay === "worlds" ? null : "worlds")}
        onOpenBreathing={() => setOverlay(overlay === "breathing" ? null : "breathing")}
        onOpenSignalLab={() => setOverlay(overlay === "signal" ? null : "signal")}
        onOpenCalibration={() => setOverlay(overlay === "calibration" ? null : "calibration")}
        onOpenStats={() => setOverlay(overlay === "stats" ? null : "stats")}
        onToggleSanctuary={() => setSanctuary((s) => !s)}
        onOpenBugReport={() => setOverlay(overlay === "bug" ? null : "bug")}
      />

      <SubModeBar
        subModes={activePillar.subModes}
        activeSubModeId={activeSubMode.id}
        onSelect={(sub) => selectSubMode(sub.id)}
      />

      <main className="main-stage">
        <div className="stage-heading">
          <h1 className="stage-title">{activeSubMode.name}</h1>
          <p className="stage-tagline">{activeSubMode.tagline}</p>
        </div>

        <CentralOrb
          isPlaying={isPlaying}
          palette={activeWorld.orbPalette}
          beatHz={beatHz}
          breathingRef={breathingLiveRef}
          onTogglePlay={togglePlay}
        />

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
                <span className="world-dot" style={{ backgroundColor: w.swatch }} />
                <span>{w.name}</span>
              </button>
            );
          })}
          <button
            type="button"
            className="world-browse-btn"
            onClick={() => setOverlay("worlds")}
            data-hint="Browse all 16 environments and saved mixes"
          >
            <Compass size={13} />
            <span>All 16 Worlds</span>
          </button>
          <button
            type="button"
            className="timer-pill tabular-nums"
            onClick={() => setOverlay("timer")}
            aria-label="Open session timer"
          >
            <Clock size={12} />
            <span>{timerLabel}</span>
          </button>
        </div>
      </main>

      <PlayerDock
        isPlaying={isPlaying}
        worldName={activePresetName ?? activeWorld.name}
        modeSubtitle={`${activePillar.label} · ${activeSubMode.name}`}
        beatHz={beatHz}
        bandName={getBandName(beatHz)}
        neuralLevel={neuralLevel}
        spatialDrift={persisted.prefs.spatialDrift}
        muted={muted}
        masterVolume={persisted.prefs.masterVolume}
        mixerOpen={overlay === "mixer"}
        onTogglePlay={togglePlay}
        onChangeNeuralLevel={(lvl) => {
          setNeuralLevel(lvl);
          audioEngine.playModeClick();
        }}
        onToggleSpatial={() => {
          setPersisted((prev) => ({
            ...prev,
            prefs: { ...prev.prefs, spatialDrift: !prev.prefs.spatialDrift }
          }));
          audioEngine.playModeClick();
        }}
        onToggleMixer={() => setOverlay(overlay === "mixer" ? null : "mixer")}
        onToggleMute={() => setMuted((m) => !m)}
        onChangeVolume={(val) => {
          setMuted(false);
          setPersisted((prev) => ({
            ...prev,
            prefs: { ...prev.prefs, masterVolume: val }
          }));
          audioEngine.playUiTick(val);
        }}
      />

      <SanctuaryOverlay
        visible={sanctuary}
        isPlaying={isPlaying}
        timerText={timerLabel}
        worldName={activePresetName ?? activeWorld.name}
        onTogglePlay={togglePlay}
        onExit={() => setSanctuary(false)}
      />

      <MixerDrawer
        open={overlay === "mixer"}
        mix={mix}
        muteSolo={muteSolo}
        lpfHz={lpfHz}
        binauralBlend={binauralBlend}
        isochronicBlend={isochronicBlend}
        onClose={() => setOverlay(null)}
        onChangeLayer={(key, value) => {
          setMix((prev) => ({ ...prev, [key]: value }));
          audioEngine.playUiTick(value);
        }}
        onToggleMute={(key) => {
          setMuteSolo((prev) => ({
            ...prev,
            muted: { ...prev.muted, [key]: !prev.muted[key] }
          }));
          audioEngine.playModeClick();
        }}
        onToggleSolo={(key) => {
          setMuteSolo((prev) => ({
            ...prev,
            soloed: prev.soloed === key ? null : key
          }));
          audioEngine.playModeClick();
        }}
        onChangeLpf={setLpfHz}
        onChangeBinaural={setBinauralBlend}
        onChangeIsochronic={setIsochronicBlend}
        onReset={() => {
          setMix({ ...activeWorld.mix });
          setMuteSolo({ muted: { ...EMPTY_MUTE }, soloed: null });
          setLpfHz(activeWorld.lpfHz);
          setBinauralBlend(activeWorld.binauralBlend);
          setIsochronicBlend(activeWorld.isochronicBlend);
          setActivePresetName(null);
          showToast("Reset to world default");
        }}
        onRandomize={handleRandomizeMix}
        onSavePreset={handleSavePreset}
      />

      <WorldsDrawer
        open={overlay === "worlds"}
        worlds={SENSORY_WORLDS}
        activeWorldId={worldId}
        customPresets={persisted.customPresets}
        onClose={() => setOverlay(null)}
        onSelectWorld={(w) => applyWorld(w)}
        onLoadPreset={handleLoadPreset}
        onRenamePreset={handleRenamePreset}
        onDeletePreset={handleDeletePreset}
      />

      <TimerModal
        open={overlay === "timer"}
        config={timerConfig}
        pomoPhase={pomoPhase}
        remainingLabel={timerLabel}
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
      />

      <SignalLabModal
        open={overlay === "signal"}
        isPlaying={isPlaying}
        beatHz={beatHz}
        accentColor={activePillar.colors.accentSecondary}
        onClose={() => setOverlay(null)}
      />

      <BreathingModal
        open={overlay === "breathing"}
        active={breathingActive}
        activePresetId={breathingPreset.id}
        cueAudio={persisted.prefs.breathingCueAudio}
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
        onSave={handleSaveCalibration}
      />

      <StatsModal
        open={overlay === "stats"}
        stats={persisted.stats}
        worldName={activePresetName ?? activeWorld.name}
        pillarLabel={activePillar.label}
        accentColor={activePillar.colors.accent}
        accentSecondary={activePillar.colors.accentSecondary}
        onClose={() => setOverlay(null)}
      />

      <BugReportModal
        open={overlay === "bug"}
        contextSummary={`v${APP_VERSION} · ${activePillar.label}/${activeSubMode.name} · ${activeWorld.name}`}
        onClose={() => setOverlay(null)}
      />

      <HintToast message={toast ?? touchHint} />
    </div>
  );
}
