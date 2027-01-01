import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Lock,
  Redo2,
  RotateCcw,
  Save,
  Shuffle,
  Sliders,
  Sparkles,
  Undo2,
  Unlock,
  Upload,
  X
} from "lucide-react";
import { audioEngine } from "../audio/engine";
import { ROOM_SPACE_DEFAULTS } from "../audio/music";
import {
  LAYER_ORDER,
  SFX_ORDER,
  type AirColor,
  type BrownTexture,
  type CustomMixPreset,
  type EntrainmentMode,
  type EntrainmentShape,
  type HearthStyle,
  type LayerKey,
  type LayerMuteSolo,
  type LayerTuningState,
  type LeadVoice,
  type LimiterPreset,
  type MasterRackState,
  type MixLevels,
  type MusicDensity,
  type OceanStyle,
  type PadTimbre,
  type RainStyle,
  type RoomSpaceId,
  type RootNoteName,
  type ScaleId,
  type SfxKey,
  type SfxState,
  type SubBassTexture,
  type WindStyle
} from "../audio/types";
import { MIXER_MACROS, type MixerMacro } from "../data/themes";
import { decodeMixShareCode, encodeShareCode } from "../lib/storage";

type StudioTab = "mix" | "sfx" | "master" | "presets";

interface MixerDrawerProps {
  open: boolean;
  isPlaying: boolean;
  pillarId: "focus" | "relax" | "sleep" | "meditate";
  beatHz: number;
  mix: MixLevels;
  muteSolo: LayerMuteSolo;
  lpfHz: number;
  binauralBlend: number;
  isochronicBlend: number;
  musicDensity: MusicDensity;
  layerTuning: LayerTuningState;
  sfx: SfxState;
  masterRack: MasterRackState;
  customPresets: CustomMixPreset[];
  canUndo: boolean;
  canRedo: boolean;
  activeSlot: "A" | "B";
  hasSlotB: boolean;
  onClose: () => void;
  onChangeLayer: (key: LayerKey, value: number) => void;
  onToggleMute: (key: LayerKey) => void;
  onToggleSolo: (key: LayerKey) => void;
  onToggleLock: (key: LayerKey) => void;
  onApplyMacro: (macro: MixerMacro) => void;
  onChangeLpf: (hz: number) => void;
  onChangeBinaural: (val: number) => void;
  onChangeIsochronic: (val: number) => void;
  onChangeDensity: (d: MusicDensity) => void;
  onChangeTuning: (next: LayerTuningState) => void;
  onChangeSfx: (key: SfxKey, patch: Partial<SfxState[SfxKey]>) => void;
  onChangeMasterRack: (patch: Partial<MasterRackState>) => void;
  onReset: () => void;
  onRandomize: (respectLocks: boolean) => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleAB: () => void;
  onSavePreset: (name: string) => void;
  onLoadPreset: (preset: CustomMixPreset) => void;
  onImportPreset: (preset: CustomMixPreset) => void;
  onNotify: (msg: string) => void;
}

function MiniSlider({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (val: number) => void;
}) {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  return (
    <div className="tune-slider-row">
      <div className="tune-slider-head">
        <span>{label}</span>
        <span className="tabular-nums">{display}</span>
      </div>
      <input
        type="range"
        className="range-slider range-slider-sm"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ ["--pct" as string]: `${pct}%` }}
        aria-label={label}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </div>
  );
}

const ROOM_SPACES: { id: RoomSpaceId; label: string }[] = (
  Object.entries(ROOM_SPACE_DEFAULTS) as [RoomSpaceId, { label: string; decaySec: number; mix: number }][]
).map(([id, def]) => ({ id, label: def.label }));

export function MixerDrawer({
  open,
  isPlaying,
  pillarId,
  beatHz,
  mix,
  muteSolo,
  lpfHz,
  binauralBlend,
  isochronicBlend,
  musicDensity,
  layerTuning,
  sfx,
  masterRack,
  customPresets,
  canUndo,
  canRedo,
  activeSlot,
  hasSlotB,
  onClose,
  onChangeLayer,
  onToggleMute,
  onToggleSolo,
  onToggleLock,
  onApplyMacro,
  onChangeLpf,
  onChangeBinaural,
  onChangeIsochronic,
  onChangeDensity,
  onChangeTuning,
  onChangeSfx,
  onChangeMasterRack,
  onReset,
  onRandomize,
  onUndo,
  onRedo,
  onToggleAB,
  onSavePreset,
  onLoadPreset,
  onImportPreset,
  onNotify
}: MixerDrawerProps) {
  const [tab, setTab] = useState<StudioTab>("mix");
  const [expanded, setExpanded] = useState<Partial<Record<LayerKey, boolean>>>({});
  const [presetName, setPresetName] = useState("");
  const [saving, setSaving] = useState(false);
  const [importCode, setImportCode] = useState("");
  const [showImport, setShowImport] = useState(false);
  const vuRefs = useRef<Partial<Record<LayerKey, HTMLDivElement | null>>>({});

  // Live VU activity meters driven strictly via ref/rAF (zero setState inside rAF!)
  useEffect(() => {
    if (!open || tab !== "mix") return;
    let rafId = 0;
    const tick = () => {
      const snap = audioEngine.getAnalyzerSnapshot();
      for (const layer of LAYER_ORDER) {
        const el = vuRefs.current[layer.key];
        if (!el) continue;
        const level = isPlaying && snap ? snap.stemLevels[layer.key] : 0;
        el.style.width = `${Math.round(Math.min(1, level) * 100)}%`;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [open, isPlaying, tab]);

  if (!open) return null;

  const toggleExpand = (k: LayerKey) => {
    setExpanded((prev) => ({ ...prev, [k]: !prev[k] }));
  };

  const patchTuning = <K extends keyof LayerTuningState>(
    key: K,
    patch: Partial<LayerTuningState[K]>
  ) => {
    onChangeTuning({
      ...layerTuning,
      [key]: { ...layerTuning[key], ...patch }
    });
  };

  const handleSave = () => {
    const trimmed = presetName.trim();
    if (!trimmed) return;
    onSavePreset(trimmed);
    setPresetName("");
    setSaving(false);
  };

  const handleCopyCurrent = async () => {
    const payload: CustomMixPreset = {
      id: `share-${Date.now()}`,
      name: presetName.trim() || "NeuroFlow Mix",
      pillar: pillarId,
      mix,
      lpfHz,
      binauralBlend,
      isochronicBlend,
      beatHz,
      createdAt: Date.now(),
      layerTuning,
      sfx,
      masterRack
    };
    try {
      await navigator.clipboard.writeText(encodeShareCode("nfmix", payload));
      onNotify("Mix share code copied (includes tuning & SFX)");
    } catch {
      onNotify("Copy blocked by browser");
    }
  };

  const handleImport = () => {
    const decoded = decodeMixShareCode(importCode);
    if (!decoded) {
      onNotify("Mix share code wasn't recognized");
      return;
    }
    onImportPreset(decoded);
    onLoadPreset(decoded);
    setImportCode("");
    setShowImport(false);
  };

  const renderLayerTunePanel = (key: LayerKey) => {
    if (key === "entrainment") {
      const t = layerTuning.entrainment;
      return (
        <div className="mixer-tune-panel">
          <div className="tune-select-row">
            <label className="tune-field">
              <span>Mode</span>
              <select
                className="studio-select"
                value={t.mode}
                onChange={(e) => patchTuning("entrainment", { mode: e.target.value as EntrainmentMode })}
              >
                <option value="am-smooth">AM Smooth</option>
                <option value="am-binaural">AM + Binaural</option>
                <option value="binaural-only">Binaural Only</option>
                <option value="isochronic-soft">Isochronic Soft</option>
                <option value="harmonic-pulse">Harmonic Pulse</option>
              </select>
            </label>
            <label className="tune-field">
              <span>Pulse Shape</span>
              <select
                className="studio-select"
                value={t.shape}
                onChange={(e) => patchTuning("entrainment", { shape: e.target.value as EntrainmentShape })}
              >
                <option value="sine">Sine</option>
                <option value="breath">Breath Curve</option>
                <option value="rounded-tri">Rounded Triangle</option>
              </select>
            </label>
          </div>
          <MiniSlider label="Carrier Pitch" value={t.carrierHz} min={100} max={360} step={2} display={`${Math.round(t.carrierHz)} Hz`} onChange={(v) => patchTuning("entrainment", { carrierHz: v })} />
          <MiniSlider label="AM Smoothness" value={t.smoothness} min={0} max={1} step={0.02} display={`${Math.round(t.smoothness * 100)}%`} onChange={(v) => patchTuning("entrainment", { smoothness: v })} />
          <div className="tune-inline-toggle">
            <label className="mixer-desc" style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={t.manualBeatEnabled}
                onChange={(e) => patchTuning("entrainment", { manualBeatEnabled: e.target.checked })}
              />
              <span>Manual Beat Override</span>
            </label>
            <span className="pct-readout tabular-nums" style={{ width: 56 }}>{(t.manualBeatEnabled ? t.manualBeatHz : beatHz).toFixed(1)} Hz</span>
          </div>
          {t.manualBeatEnabled && (
            <MiniSlider label="Target Beat" value={t.manualBeatHz} min={0.5} max={42} step={0.5} display={`${t.manualBeatHz.toFixed(1)} Hz`} onChange={(v) => patchTuning("entrainment", { manualBeatHz: v })} />
          )}
        </div>
      );
    }

    if (key === "brown") {
      const t = layerTuning.brown;
      return (
        <div className="mixer-tune-panel">
          <label className="tune-field">
            <span>Texture</span>
            <select className="studio-select" value={t.texture} onChange={(e) => patchTuning("brown", { texture: e.target.value as BrownTexture })}>
              <option value="velvet">Velvet</option>
              <option value="deep-blanket">Deep Blanket</option>
              <option value="cabin-air">Cabin Air</option>
              <option value="soft-rumble">Soft Rumble</option>
              <option value="warm-waterfall">Warm Waterfall</option>
            </select>
          </label>
          <MiniSlider label="Low-Cut (HPF)" value={t.hpfHz} min={24} max={140} step={2} display={`${Math.round(t.hpfHz)} Hz`} onChange={(v) => patchTuning("brown", { hpfHz: v })} />
          <MiniSlider label="Tone Cutoff (LPF)" value={t.lpfHz} min={150} max={900} step={10} display={`${Math.round(t.lpfHz)} Hz`} onChange={(v) => patchTuning("brown", { lpfHz: v })} />
          <MiniSlider label="Stereo Pan" value={t.pan} min={-1} max={1} step={0.05} display={t.pan === 0 ? "C" : t.pan < 0 ? `L${Math.round(-t.pan * 100)}` : `R${Math.round(t.pan * 100)}`} onChange={(v) => patchTuning("brown", { pan: v })} />
        </div>
      );
    }

    if (key === "pinkWhite") {
      const t = layerTuning.pinkWhite;
      return (
        <div className="mixer-tune-panel">
          <label className="tune-field">
            <span>Color</span>
            <select className="studio-select" value={t.color} onChange={(e) => patchTuning("pinkWhite", { color: e.target.value as AirColor })}>
              <option value="pink">Pink</option>
              <option value="white">White</option>
              <option value="blue-soft">Blue Soft</option>
              <option value="box-fan">Box Fan</option>
              <option value="tape-air">Tape Air</option>
            </select>
          </label>
          <MiniSlider label="Brightness" value={t.lpfHz} min={1000} max={6400} step={100} display={`${(t.lpfHz / 1000).toFixed(1)} kHz`} onChange={(v) => patchTuning("pinkWhite", { lpfHz: v })} />
          <MiniSlider label="Stereo Width" value={t.stereoWidth} min={0} max={1} step={0.02} display={`${Math.round(t.stereoWidth * 100)}%`} onChange={(v) => patchTuning("pinkWhite", { stereoWidth: v })} />
          <MiniSlider label="Stereo Pan" value={t.pan} min={-1} max={1} step={0.05} display={t.pan === 0 ? "C" : t.pan < 0 ? `L${Math.round(-t.pan * 100)}` : `R${Math.round(t.pan * 100)}`} onChange={(v) => patchTuning("pinkWhite", { pan: v })} />
        </div>
      );
    }

    if (key === "keys") {
      const t = layerTuning.keys;
      return (
        <div className="mixer-tune-panel">
          <label className="tune-field">
            <span>Instrument Voice</span>
            <select className="studio-select" value={t.voice} onChange={(e) => patchTuning("keys", { voice: e.target.value as LeadVoice })}>
              <option value="felt-piano">Felt Piano</option>
              <option value="warm-rhodes">Warm Rhodes</option>
              <option value="kalimba">Kalimba</option>
              <option value="music-box">Music Box</option>
              <option value="plucked-harp">Plucked Harp</option>
              <option value="soft-flute">Soft Flute Pad</option>
              <option value="glass-marimba">Glass Marimba</option>
            </select>
          </label>
          <div className="tune-select-row">
            <label className="tune-field">
              <span>Scale</span>
              <select className="studio-select" value={t.scaleOverride} onChange={(e) => patchTuning("keys", { scaleOverride: e.target.value as "auto" | ScaleId })}>
                <option value="auto">World Default</option>
                <option value="pentatonic">Pentatonic</option>
                <option value="lydian">Lydian</option>
                <option value="dorian">Dorian</option>
                <option value="minor9">Minor 9th</option>
                <option value="major7">Major 7th</option>
                <option value="hirajoshi">Hirajoshi</option>
              </select>
            </label>
            <label className="tune-field">
              <span>Root Key</span>
              <select className="studio-select" value={t.rootNoteOverride} onChange={(e) => patchTuning("keys", { rootNoteOverride: e.target.value as "auto" | RootNoteName })}>
                <option value="auto">Auto</option>
                {(["C", "D", "Eb", "F", "G", "A", "Bb"] as RootNoteName[]).map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </label>
          </div>
          <MiniSlider label="Decay / Sustain" value={t.decay} min={0.3} max={1.8} step={0.05} display={`${t.decay.toFixed(2)}×`} onChange={(v) => patchTuning("keys", { decay: v })} />
          <MiniSlider label="Reverb Send" value={t.reverbSend} min={0} max={1} step={0.02} display={`${Math.round(t.reverbSend * 100)}%`} onChange={(v) => patchTuning("keys", { reverbSend: v })} />
          <MiniSlider label="Humanize / Drift" value={t.humanize} min={0} max={1} step={0.02} display={`${Math.round(t.humanize * 100)}%`} onChange={(v) => patchTuning("keys", { humanize: v })} />
        </div>
      );
    }

    if (key === "pad") {
      const t = layerTuning.pad;
      return (
        <div className="mixer-tune-panel">
          <label className="tune-field">
            <span>Timbre</span>
            <select className="studio-select" value={t.timbre} onChange={(e) => patchTuning("pad", { timbre: e.target.value as PadTimbre })}>
              <option value="warm-analog">Warm Analog</option>
              <option value="choir-glass">Choir Glass</option>
              <option value="tape-strings">Tape Strings</option>
              <option value="soft-organ">Soft Organ</option>
              <option value="breath-drone">Breath Drone</option>
            </select>
          </label>
          <MiniSlider label="Filter Sweep" value={t.sweepSpeed} min={0.2} max={2.0} step={0.05} display={`${t.sweepSpeed.toFixed(2)}×`} onChange={(v) => patchTuning("pad", { sweepSpeed: v })} />
          <MiniSlider label="Shimmer" value={t.shimmer} min={0} max={1} step={0.02} display={`${Math.round(t.shimmer * 100)}%`} onChange={(v) => patchTuning("pad", { shimmer: v })} />
          <MiniSlider label="Detune Width" value={t.detuneWidth} min={0} max={1} step={0.02} display={`${Math.round(t.detuneWidth * 100)}%`} onChange={(v) => patchTuning("pad", { detuneWidth: v })} />
          <MiniSlider label="Reverb Send" value={t.reverbSend} min={0} max={1} step={0.02} display={`${Math.round(t.reverbSend * 100)}%`} onChange={(v) => patchTuning("pad", { reverbSend: v })} />
        </div>
      );
    }

    if (key === "rain") {
      const t = layerTuning.rain;
      return (
        <div className="mixer-tune-panel">
          <label className="tune-field">
            <span>Style</span>
            <select className="studio-select" value={t.style} onChange={(e) => patchTuning("rain", { style: e.target.value as RainStyle })}>
              <option value="soft-drizzle">Soft Drizzle</option>
              <option value="forest-canopy">Forest Canopy</option>
              <option value="tin-roof">Tin Roof</option>
              <option value="train-window">Train Window</option>
              <option value="greenhouse">Greenhouse</option>
              <option value="steady-downpour">Steady Downpour</option>
            </select>
          </label>
          <MiniSlider label="Droplet Density" value={t.dropletDensity} min={0} max={1} step={0.02} display={`${Math.round(t.dropletDensity * 100)}%`} onChange={(v) => patchTuning("rain", { dropletDensity: v })} />
          <MiniSlider label="Droplet Crispness" value={t.dropletCrispness} min={0} max={1} step={0.02} display={`${Math.round(t.dropletCrispness * 100)}%`} onChange={(v) => patchTuning("rain", { dropletCrispness: v })} />
          <MiniSlider label="Stereo Spread" value={t.stereoSpread} min={0} max={1} step={0.02} display={`${Math.round(t.stereoSpread * 100)}%`} onChange={(v) => patchTuning("rain", { stereoSpread: v })} />
        </div>
      );
    }

    if (key === "ocean") {
      const t = layerTuning.ocean;
      return (
        <div className="mixer-tune-panel">
          <label className="tune-field">
            <span>Style</span>
            <select className="studio-select" value={t.style} onChange={(e) => patchTuning("ocean", { style: e.target.value as OceanStyle })}>
              <option value="calm-surf">Calm Surf</option>
              <option value="deep-cove">Deep Cove</option>
              <option value="mountain-brook">Mountain Brook</option>
              <option value="harbor-lap">Harbor Lap</option>
              <option value="submerged-drift">Submerged Drift</option>
            </select>
          </label>
          <MiniSlider label="Wave Speed" value={t.waveSpeed} min={0.3} max={2.0} step={0.05} display={`${t.waveSpeed.toFixed(2)}×`} onChange={(v) => patchTuning("ocean", { waveSpeed: v })} />
          <MiniSlider label="Foam Brightness" value={t.foamBrightness} min={0} max={1} step={0.02} display={`${Math.round(t.foamBrightness * 100)}%`} onChange={(v) => patchTuning("ocean", { foamBrightness: v })} />
          <MiniSlider label="Stereo Pan" value={t.pan} min={-1} max={1} step={0.05} display={t.pan === 0 ? "C" : t.pan < 0 ? `L${Math.round(-t.pan * 100)}` : `R${Math.round(t.pan * 100)}`} onChange={(v) => patchTuning("ocean", { pan: v })} />
        </div>
      );
    }

    if (key === "wind") {
      const t = layerTuning.wind;
      return (
        <div className="mixer-tune-panel">
          <label className="tune-field">
            <span>Style</span>
            <select className="studio-select" value={t.style} onChange={(e) => patchTuning("wind", { style: e.target.value as WindStyle })}>
              <option value="pine-breeze">Pine Breeze</option>
              <option value="open-meadow">Open Meadow</option>
              <option value="bamboo-rustle">Bamboo Rustle</option>
              <option value="highland-gust">Highland Gust</option>
              <option value="desert-air">Desert Air</option>
            </select>
          </label>
          <MiniSlider label="Sway Speed" value={t.swaySpeed} min={0.3} max={2.0} step={0.05} display={`${t.swaySpeed.toFixed(2)}×`} onChange={(v) => patchTuning("wind", { swaySpeed: v })} />
          <MiniSlider label="Air Tone" value={t.airTone} min={0} max={1} step={0.02} display={`${Math.round(t.airTone * 100)}%`} onChange={(v) => patchTuning("wind", { airTone: v })} />
          <MiniSlider label="Stereo Spread" value={t.stereoSpread} min={0} max={1} step={0.02} display={`${Math.round(t.stereoSpread * 100)}%`} onChange={(v) => patchTuning("wind", { stereoSpread: v })} />
        </div>
      );
    }

    if (key === "hearth") {
      const t = layerTuning.hearth;
      return (
        <div className="mixer-tune-panel">
          <label className="tune-field">
            <span>Style</span>
            <select className="studio-select" value={t.style} onChange={(e) => patchTuning("hearth", { style: e.target.value as HearthStyle })}>
              <option value="fireplace-crackle">Fireplace Crackle</option>
              <option value="vinyl-static">Vinyl Static</option>
              <option value="cassette-hiss">Cassette Hiss</option>
              <option value="campfire">Campfire</option>
              <option value="dusty-room">Dusty Room</option>
            </select>
          </label>
          <MiniSlider label="Crackle Density" value={t.crackleDensity} min={0} max={1} step={0.02} display={`${Math.round(t.crackleDensity * 100)}%`} onChange={(v) => patchTuning("hearth", { crackleDensity: v })} />
          <MiniSlider label="Warmth" value={t.warmth} min={0} max={1} step={0.02} display={`${Math.round(t.warmth * 100)}%`} onChange={(v) => patchTuning("hearth", { warmth: v })} />
          <MiniSlider label="Stereo Pan" value={t.pan} min={-1} max={1} step={0.05} display={t.pan === 0 ? "C" : t.pan < 0 ? `L${Math.round(-t.pan * 100)}` : `R${Math.round(t.pan * 100)}`} onChange={(v) => patchTuning("hearth", { pan: v })} />
        </div>
      );
    }

    const t = layerTuning.subBass;
    return (
      <div className="mixer-tune-panel">
        <label className="tune-field">
          <span>Texture</span>
          <select className="studio-select" value={t.texture} onChange={(e) => patchTuning("subBass", { texture: e.target.value as SubBassTexture })}>
            <option value="pure-sine">Pure Warm Sine</option>
            <option value="deep-organ">Deep Organ</option>
            <option value="analog-hum">Analog Hum</option>
            <option value="cosmic-sub">Cosmic Sub</option>
          </select>
        </label>
        <MiniSlider label="Pitch" value={t.pitchHz} min={36} max={80} step={1} display={`${Math.round(t.pitchHz)} Hz`} onChange={(v) => patchTuning("subBass", { pitchHz: v })} />
        <MiniSlider label="Gentle Saturation" value={t.saturation} min={0} max={1} step={0.02} display={`${Math.round(t.saturation * 100)}%`} onChange={(v) => patchTuning("subBass", { saturation: v })} />
        <MiniSlider label="Movement" value={t.movement} min={0} max={1} step={0.02} display={`${Math.round(t.movement * 100)}%`} onChange={(v) => patchTuning("subBass", { movement: v })} />
      </div>
    );
  };

  return (
    <div className="backdrop drawer-mode" onClick={onClose}>
      <aside
        className="drawer-panel drawer-wide"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Sound Studio Mixer"
      >
        <div className="panel-header">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Sliders size={18} color="var(--accent-2)" />
            <div>
              <h2 className="panel-title">Sound Studio</h2>
              <p className="panel-subtitle">10 tuned stems, 12 acoustic accents &amp; master rack</p>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <button
              type="button"
              className="icon-btn"
              disabled={!canUndo}
              onClick={onUndo}
              aria-label="Undo mix change"
              title="Undo (Ctrl+Z)"
              style={{ opacity: canUndo ? 1 : 0.4 }}
            >
              <Undo2 size={15} />
            </button>
            <button
              type="button"
              className="icon-btn"
              disabled={!canRedo}
              onClick={onRedo}
              aria-label="Redo mix change"
              title="Redo (Ctrl+Shift+Z)"
              style={{ opacity: canRedo ? 1 : 0.4 }}
            >
              <Redo2 size={15} />
            </button>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close mixer">
              <X size={17} />
            </button>
          </div>
        </div>

        {/* Pinned 4 Studio Tabs */}
        <div className="studio-tabs-bar">
          <div className="studio-tabs" role="tablist" aria-label="Sound Studio sections">
            {(
              [
                { id: "mix", label: "Mix" },
                { id: "sfx", label: "SFX & Accents" },
                { id: "master", label: "Space & Master" },
                { id: "presets", label: "Presets & Macros" }
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                className={`studio-tab${tab === t.id ? " active" : ""}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="panel-body studio-scroll-body">
          {/* TAB A: MIX */}
          {tab === "mix" && (
            <>
              <div>
                <div className="mixer-desc" style={{ marginBottom: 6 }}>Quick Macros</div>
                <div className="macro-strip">
                  {MIXER_MACROS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className="filter-tab"
                      title={m.description}
                      onClick={() => onApplyMacro(m)}
                    >
                      {m.label}
                    </button>
                  ))}
                  <span className="macro-strip-spacer" aria-hidden="true" />
                </div>
              </div>

              <div className="mixer-grid">
                {LAYER_ORDER.map((layer) => {
                  const val = mix[layer.key];
                  const pct = Math.round(val * 100);
                  const isMuted = muteSolo.muted[layer.key];
                  const isSolo = muteSolo.soloed === layer.key;
                  const isLocked = muteSolo.locked[layer.key];
                  const isOpen = Boolean(expanded[layer.key]);
                  return (
                    <div className={`mixer-row${isOpen ? " expanded" : ""}`} key={layer.key}>
                      <div className="mixer-row-top">
                        <div style={{ minWidth: 0 }}>
                          <div className="mixer-label">{layer.label}</div>
                          <div className="mixer-desc">{layer.description}</div>
                        </div>
                        <div className="mixer-actions">
                          <button
                            type="button"
                            className={`ms-btn${isMuted ? " muted" : ""}`}
                            onClick={() => onToggleMute(layer.key)}
                            aria-label={`Mute ${layer.label}`}
                            aria-pressed={isMuted}
                            title="Mute"
                          >
                            M
                          </button>
                          <button
                            type="button"
                            className={`ms-btn${isSolo ? " solo" : ""}`}
                            onClick={() => onToggleSolo(layer.key)}
                            aria-label={`Solo ${layer.label}`}
                            aria-pressed={isSolo}
                            title="Solo"
                          >
                            S
                          </button>
                          <button
                            type="button"
                            className={`ms-btn${isLocked ? " locked" : ""}`}
                            onClick={() => onToggleLock(layer.key)}
                            aria-label={`Lock ${layer.label}`}
                            aria-pressed={isLocked}
                            title={isLocked ? "Locked from Macros, Shuffle & AI" : "Lock stem"}
                          >
                            {isLocked ? <Lock size={11} /> : <Unlock size={11} />}
                          </button>
                          <button
                            type="button"
                            className={`ms-btn ms-tune-btn${isOpen ? " active" : ""}`}
                            onClick={() => toggleExpand(layer.key)}
                            aria-label={`Tune ${layer.label}`}
                            aria-expanded={isOpen}
                            title="Shape sound"
                          >
                            {isOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                          </button>
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <input
                          type="range"
                          className="range-slider"
                          min={0}
                          max={1}
                          step={0.01}
                          value={val}
                          style={{ ["--pct" as string]: `${pct}%` }}
                          aria-label={`${layer.label} level`}
                          onChange={(e) => onChangeLayer(layer.key, parseFloat(e.target.value))}
                        />
                        <span className="pct-readout tabular-nums">{pct}%</span>
                      </div>
                      <div className="vu-track" aria-hidden="true">
                        <div
                          className="vu-fill"
                          ref={(el) => {
                            vuRefs.current[layer.key] = el;
                          }}
                        />
                      </div>
                      {isOpen && renderLayerTunePanel(layer.key)}
                    </div>
                  );
                })}
              </div>

              <div className="mixer-grid">
                <div className="mixer-row">
                  <div className="mixer-row-top">
                    <div>
                      <div className="mixer-label">Tone Warmth</div>
                      <div className="mixer-desc">Soften highs or open room air</div>
                    </div>
                    <span className="pct-readout tabular-nums" style={{ width: 62 }}>
                      {lpfHz >= 1000 ? `${(lpfHz / 1000).toFixed(1)} kHz` : `${Math.round(lpfHz)} Hz`}
                    </span>
                  </div>
                  <input
                    type="range"
                    className="range-slider"
                    min={900}
                    max={14000}
                    step={50}
                    value={lpfHz}
                    style={{ ["--pct" as string]: `${Math.round(((lpfHz - 900) / (14000 - 900)) * 100)}%` }}
                    aria-label="Tone warmth"
                    onChange={(e) => onChangeLpf(parseFloat(e.target.value))}
                  />
                </div>

                <div className="mixer-row">
                  <div className="mixer-row-top">
                    <div>
                      <div className="mixer-label">Stereo Blend</div>
                      <div className="mixer-desc">Subtle headphone focus balance</div>
                    </div>
                    <span className="pct-readout tabular-nums">{Math.round(binauralBlend * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    className="range-slider"
                    min={0}
                    max={1}
                    step={0.01}
                    value={binauralBlend}
                    style={{ ["--pct" as string]: `${Math.round(binauralBlend * 100)}%` }}
                    aria-label="Stereo blend"
                    onChange={(e) => onChangeBinaural(parseFloat(e.target.value))}
                  />
                </div>

                <div className="mixer-row">
                  <div className="mixer-row-top">
                    <div>
                      <div className="mixer-label">Rhythm Clarity</div>
                      <div className="mixer-desc">Rounded pulse depth beneath music</div>
                    </div>
                    <span className="pct-readout tabular-nums">{Math.round(isochronicBlend * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    className="range-slider"
                    min={0}
                    max={1}
                    step={0.01}
                    value={isochronicBlend}
                    style={{ ["--pct" as string]: `${Math.round(isochronicBlend * 100)}%` }}
                    aria-label="Rhythm clarity"
                    onChange={(e) => onChangeIsochronic(parseFloat(e.target.value))}
                  />
                </div>

                <div className="mixer-row">
                  <div className="mixer-label">Musical Density</div>
                  <div className="mixer-desc">How often piano &amp; bell phrases bloom</div>
                  <div className="neural-seg" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)" }}>
                    {(["sparse", "balanced", "lush"] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        className={`neural-btn${musicDensity === d ? " active" : ""}`}
                        style={{ textTransform: "capitalize" }}
                        onClick={() => onChangeDensity(d)}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* TAB B: 12 PROCEDURAL SFX & ACCENTS */}
          {tab === "sfx" && (
            <>
              <div className="mixer-desc" style={{ padding: "0 2px" }}>
                Layer gentle acoustic details over any world. Everything plays live with smooth fades.
              </div>
              <div className="mixer-grid">
                {SFX_ORDER.map((meta) => {
                  const cfg = sfx[meta.key];
                  return (
                    <div key={meta.key} className={`sfx-card${cfg.enabled ? " active" : ""}`}>
                      <div className="mixer-row-top">
                        <div style={{ minWidth: 0 }}>
                          <div className="mixer-label">{meta.label}</div>
                          <div className="mixer-desc">{meta.description}</div>
                        </div>
                        <button
                          type="button"
                          className={`dock-pill-btn${cfg.enabled ? " active" : ""}`}
                          aria-pressed={cfg.enabled}
                          onClick={() => onChangeSfx(meta.key, { enabled: !cfg.enabled })}
                        >
                          {cfg.enabled ? "On" : "Off"}
                        </button>
                      </div>
                      <MiniSlider
                        label="Volume"
                        value={cfg.volume}
                        min={0}
                        max={1}
                        step={0.02}
                        display={`${Math.round(cfg.volume * 100)}%`}
                        onChange={(v) => onChangeSfx(meta.key, { volume: v })}
                      />
                      <MiniSlider
                        label={meta.freqLabel}
                        value={cfg.frequency}
                        min={0}
                        max={1}
                        step={0.02}
                        display={`${Math.round(cfg.frequency * 100)}%`}
                        onChange={(v) => onChangeSfx(meta.key, { frequency: v })}
                      />
                      <MiniSlider
                        label="Tone"
                        value={cfg.tone}
                        min={0}
                        max={1}
                        step={0.02}
                        display={cfg.tone < 0.35 ? "Warm" : cfg.tone > 0.65 ? "Crisp" : "Balanced"}
                        onChange={(v) => onChangeSfx(meta.key, { tone: v })}
                      />
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* TAB C: SPACE & MASTER */}
          {tab === "master" && (
            <>
              <div className="mixer-row">
                <div className="mixer-label">Room / Reverb Space</div>
                <div className="mixer-desc">Shapes the physical room behind keys, pads &amp; chimes</div>
                <div className="room-grid">
                  {ROOM_SPACES.map((room) => (
                    <button
                      key={room.id}
                      type="button"
                      className={`filter-tab${masterRack.roomSpace === room.id ? " active" : ""}`}
                      onClick={() =>
                        onChangeMasterRack({
                          roomSpace: room.id,
                          reverbDecay: ROOM_SPACE_DEFAULTS[room.id].decaySec,
                          reverbMix: ROOM_SPACE_DEFAULTS[room.id].mix
                        })
                      }
                    >
                      {room.label}
                    </button>
                  ))}
                </div>
                <div className="mixer-grid" style={{ marginTop: 6 }}>
                  <MiniSlider label="Reverb Mix" value={masterRack.reverbMix} min={0} max={1} step={0.02} display={`${Math.round(masterRack.reverbMix * 100)}%`} onChange={(v) => onChangeMasterRack({ reverbMix: v })} />
                  <MiniSlider label="Decay Time" value={masterRack.reverbDecay} min={0.6} max={6.0} step={0.1} display={`${masterRack.reverbDecay.toFixed(1)}s`} onChange={(v) => onChangeMasterRack({ reverbDecay: v })} />
                </div>
              </div>

              <div className="mixer-row">
                <div className="mixer-label">Master EQ</div>
                <div className="mixer-desc">Keep low end clean and highs silky on any speaker</div>
                <div className="mixer-grid">
                  <MiniSlider label="Low-Cut Rumble" value={masterRack.lowCutHz} min={20} max={140} step={2} display={`${Math.round(masterRack.lowCutHz)} Hz`} onChange={(v) => onChangeMasterRack({ lowCutHz: v })} />
                  <MiniSlider label="Bass Warmth" value={masterRack.bassWarmthDb} min={-6} max={6} step={0.5} display={`${masterRack.bassWarmthDb > 0 ? "+" : ""}${masterRack.bassWarmthDb.toFixed(1)} dB`} onChange={(v) => onChangeMasterRack({ bassWarmthDb: v })} />
                  <MiniSlider label="Mud Dip (340 Hz)" value={masterRack.mudDipDb} min={-6} max={0} step={0.5} display={`${masterRack.mudDipDb.toFixed(1)} dB`} onChange={(v) => onChangeMasterRack({ mudDipDb: v })} />
                  <MiniSlider label="Air / Presence" value={masterRack.airDb} min={-6} max={6} step={0.5} display={`${masterRack.airDb > 0 ? "+" : ""}${masterRack.airDb.toFixed(1)} dB`} onChange={(v) => onChangeMasterRack({ airDb: v })} />
                </div>
              </div>

              <div className="mixer-row">
                <div className="mixer-label">Character &amp; Texture</div>
                <div className="mixer-grid">
                  <MiniSlider label="Tape Saturation" value={masterRack.tapeSaturation} min={0} max={1} step={0.02} display={`${Math.round(masterRack.tapeSaturation * 100)}%`} onChange={(v) => onChangeMasterRack({ tapeSaturation: v })} />
                  <MiniSlider label="Lo-Fi Wow / Drift" value={masterRack.lofiWow} min={0} max={1} step={0.02} display={`${Math.round(masterRack.lofiWow * 100)}%`} onChange={(v) => onChangeMasterRack({ lofiWow: v })} />
                  <MiniSlider label="Stereo Width" value={masterRack.stereoWidth} min={0} max={1.5} step={0.05} display={`${Math.round(masterRack.stereoWidth * 100)}%`} onChange={(v) => onChangeMasterRack({ stereoWidth: v })} />
                  <div className="tune-inline-toggle" style={{ alignSelf: "center" }}>
                    <div>
                      <div className="mixer-label" style={{ fontSize: 12.5 }}>Auto-Evolve</div>
                      <div className="mixer-desc">Subtle living drift across layers</div>
                    </div>
                    <button
                      type="button"
                      className={`dock-pill-btn${masterRack.autoEvolve ? " active" : ""}`}
                      onClick={() => onChangeMasterRack({ autoEvolve: !masterRack.autoEvolve })}
                    >
                      {masterRack.autoEvolve ? "On" : "Off"}
                    </button>
                  </div>
                </div>
              </div>

              <div className="mixer-row">
                <div className="mixer-label">Master Limiter Profile</div>
                <div className="mixer-desc">Night Volume gently levels loud peaks for sleeping</div>
                <div className="neural-seg" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)" }}>
                  {(
                    [
                      { id: "gentle", label: "Gentle" },
                      { id: "balanced", label: "Balanced" },
                      { id: "night-flat", label: "Night Volume" }
                    ] as { id: LimiterPreset; label: string }[]
                  ).map((lim) => (
                    <button
                      key={lim.id}
                      type="button"
                      className={`neural-btn${masterRack.limiterPreset === lim.id ? " active" : ""}`}
                      onClick={() => onChangeMasterRack({ limiterPreset: lim.id })}
                    >
                      {lim.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* TAB D: PRESETS & MACROS */}
          {tab === "presets" && (
            <>
              <div className="mixer-row">
                <div className="mixer-row-top">
                  <div>
                    <div className="mixer-label">Compare &amp; Explore</div>
                    <div className="mixer-desc">A/B compares your current sound with a quick snapshot</div>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button type="button" className="dock-pill-btn active" onClick={onToggleAB}>
                      {hasSlotB ? `Compare (${activeSlot})` : "Store Slot A/B"}
                    </button>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 4 }}>
                  <button type="button" className="btn" onClick={() => onRandomize(true)}>
                    <Shuffle size={13} />
                    <span>Randomize Unlocks</span>
                  </button>
                  <button type="button" className="btn" onClick={() => onRandomize(false)}>
                    <Sparkles size={13} />
                    <span>Randomize Whole Mix</span>
                  </button>
                  <button type="button" className="btn" onClick={handleCopyCurrent}>
                    <Copy size={13} />
                    <span>Copy Share Code</span>
                  </button>
                  <button type="button" className="btn" onClick={() => setShowImport((v) => !v)}>
                    <Upload size={13} />
                    <span>Import Code</span>
                  </button>
                </div>
                {showImport && (
                  <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                    <input
                      className="text-input"
                      placeholder="nfmix:..."
                      value={importCode}
                      onChange={(e) => setImportCode(e.target.value)}
                    />
                    <button type="button" className="btn btn-primary" onClick={handleImport}>Import</button>
                  </div>
                )}
              </div>

              <div>
                <div className="mixer-desc" style={{ marginBottom: 6 }}>
                  Full-Snapshot Macros (sets every unlocked layer coherently)
                </div>
                <div className="mixer-grid">
                  {MIXER_MACROS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className="macro-card"
                      onClick={() => {
                        onApplyMacro(m);
                        onNotify(`Applied "${m.label}"`);
                      }}
                    >
                      <div className="world-card-name" style={{ fontSize: 13 }}>{m.label}</div>
                      <div className="world-card-tagline" style={{ fontSize: 11.5 }}>{m.description}</div>
                    </button>
                  ))}
                </div>
              </div>

              {customPresets.length > 0 && (
                <div>
                  <div className="mixer-desc" style={{ marginBottom: 6 }}>Saved Custom Mixes</div>
                  <div className="mixer-grid">
                    {customPresets.slice(0, 12).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        className="macro-card"
                        onClick={() => onLoadPreset(p)}
                      >
                        <div className="world-card-name" style={{ fontSize: 13 }}>{p.name}</div>
                        <div className="world-card-tagline" style={{ fontSize: 11 }}>
                          {p.beatHz.toFixed(1)} Hz · {p.layerTuning ? "Includes Tuning" : "Core Mix"}
                          {p.sfx ? " + SFX" : ""}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {saving && (
            <div className="mixer-row">
              <label className="mixer-label" htmlFor="preset-name-input">Save current mix (includes tuning, SFX &amp; master rack)</label>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  id="preset-name-input"
                  className="text-input"
                  type="text"
                  maxLength={48}
                  placeholder="e.g. Rainy Midnight Rhodes"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSave();
                  }}
                />
                <button type="button" className="btn btn-primary" onClick={handleSave}>Save</button>
              </div>
            </div>
          )}
        </div>

        <div className="panel-footer">
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="btn" onClick={onReset}>
              <RotateCcw size={14} />
              <span>Reset</span>
            </button>
            <button type="button" className="btn" onClick={() => onRandomize(true)}>
              <Shuffle size={14} />
              <span>Shuffle</span>
            </button>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => setSaving((v) => !v)}>
            <Save size={14} />
            <span>Save Mix</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
