import {
  Headphones,
  Heart,
  Pause,
  Play,
  Shuffle,
  Sliders,
  Sparkles,
  Volume2,
  VolumeX
} from "lucide-react";
import type { NeuralEffectLevel } from "../audio/types";

interface PlayerDockProps {
  isPlaying: boolean;
  worldName: string;
  pillarLabel: string;
  beatHz: number;
  bandName: string;
  isFavorite: boolean;
  neuralLevel: NeuralEffectLevel;
  spatialDrift: boolean;
  muted: boolean;
  masterVolume: number;
  mixerOpen: boolean;
  aiOpen: boolean;
  onTogglePlay: () => void;
  onToggleFavorite: () => void;
  onToggleAi: () => void;
  onSurprise: () => void;
  onChangeNeuralLevel: (level: NeuralEffectLevel) => void;
  onToggleSpatial: () => void;
  onToggleMixer: () => void;
  onToggleMute: () => void;
  onChangeVolume: (vol: number) => void;
}

const NEURAL_OPTIONS: { value: NeuralEffectLevel; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Med" },
  { value: "high", label: "High" }
];

export function PlayerDock({
  isPlaying,
  worldName,
  pillarLabel,
  beatHz,
  bandName,
  isFavorite,
  neuralLevel,
  spatialDrift,
  muted,
  masterVolume,
  mixerOpen,
  aiOpen,
  onTogglePlay,
  onToggleFavorite,
  onToggleAi,
  onSurprise,
  onChangeNeuralLevel,
  onToggleSpatial,
  onToggleMixer,
  onToggleMute,
  onChangeVolume
}: PlayerDockProps) {
  const displayVol = muted ? 0 : masterVolume;
  const volPct = Math.round(displayVol * 100);

  return (
    <footer className="player-dock-wrap">
      <div className="player-dock" role="region" aria-label="Playback controls">
        {/* Zone 1: 42x42 glowing Play/Pause circle */}
        <button
          type="button"
          className={`dock-play-circle${isPlaying ? " is-playing" : ""}`}
          onClick={onTogglePlay}
          aria-label={isPlaying ? "Pause" : "Play"}
          data-hint="Play or pause (Space)"
        >
          {isPlaying ? <Pause size={17} strokeWidth={2} /> : <Play size={17} strokeWidth={2} style={{ marginLeft: 2 }} />}
        </button>

        {/* Zone 2: Track Info */}
        <div className="dock-zone dock-zone-track">
          <div className="dock-title-row">
            <span className="dock-world-name">{worldName}</span>
            <button
              type="button"
              className="dock-mini-icon"
              onClick={onToggleFavorite}
              aria-label={isFavorite ? "Remove favorite" : "Favorite world"}
              aria-pressed={isFavorite}
            >
              <Heart
                size={12.5}
                fill={isFavorite ? "var(--orb-core)" : "none"}
                color={isFavorite ? "var(--orb-core)" : "currentColor"}
              />
            </button>
            <button
              type="button"
              className="dock-mini-icon dock-hide-mobile"
              onClick={onSurprise}
              aria-label="Surprise world"
              title="Surprise Me"
            >
              <Shuffle size={12} />
            </button>
          </div>
          <div className="dock-subline tabular-nums">
            {pillarLabel} · {beatHz.toFixed(1)} Hz · {bandName}
          </div>
        </div>

        <div className="dock-divider dock-hide-mobile" aria-hidden="true" />

        {/* Zone 3: Neural Effect segmented control */}
        <div className="dock-zone dock-zone-neural dock-hide-mobile">
          <span className="dock-micro-label">Neural Effect</span>
          <div className="dock-neural-seg" role="group" aria-label="Neural Effect intensity">
            {NEURAL_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`dock-neural-btn${neuralLevel === opt.value ? " active" : ""}`}
                onClick={() => onChangeNeuralLevel(opt.value)}
                title={`Neural Effect: ${opt.label}`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="dock-divider dock-hide-mobile" aria-hidden="true" />

        {/* Zone 4: Stacked icon+label controls (AI Studio, 3D Drift, Mixer) */}
        <div className="dock-zone dock-zone-actions">
          <button
            type="button"
            className={`dock-stack-btn dock-hide-mobile${aiOpen ? " active" : ""}`}
            onClick={onToggleAi}
            title="AI Studio (A)"
          >
            <Sparkles size={14} strokeWidth={1.75} />
            <span>AI Studio</span>
          </button>

          <button
            type="button"
            className={`dock-stack-btn dock-drift-btn${spatialDrift ? " active" : ""}`}
            onClick={onToggleSpatial}
            aria-pressed={spatialDrift}
            title="Gentle 3D stereo movement"
          >
            <Headphones size={14} strokeWidth={1.75} />
            <span>3D Drift</span>
          </button>

          <button
            type="button"
            className={`dock-stack-btn${mixerOpen ? " active" : ""}`}
            onClick={onToggleMixer}
            aria-expanded={mixerOpen}
            title="Sound Studio Mixer (S)"
          >
            <Sliders size={14} strokeWidth={1.75} />
            <span>Mixer</span>
          </button>
        </div>

        <div className="dock-divider dock-hide-mobile" aria-hidden="true" />

        {/* Zone 5: Volume mute + glowing pill slider + % */}
        <div className="dock-zone dock-zone-volume dock-hide-mobile">
          <button
            type="button"
            className="dock-mini-icon"
            onClick={onToggleMute}
            aria-label={muted ? "Unmute" : "Mute"}
            title="Mute (M)"
          >
            {muted || masterVolume <= 0.01 ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
          <input
            type="range"
            className="range-slider dock-vol-slider"
            min={0}
            max={1}
            step={0.01}
            value={displayVol}
            style={{ ["--pct" as string]: `${volPct}%` }}
            aria-label="Master volume"
            onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
          />
          <span className="dock-vol-pct tabular-nums">{volPct}%</span>
        </div>
      </div>
    </footer>
  );
}
