import {
  Clock,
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
  modeSubtitle: string;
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
  onOpenTimer: () => void;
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
  modeSubtitle,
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
  onOpenTimer,
  onToggleAi,
  onSurprise,
  onChangeNeuralLevel,
  onToggleSpatial,
  onToggleMixer,
  onToggleMute,
  onChangeVolume
}: PlayerDockProps) {
  const displayVol = muted ? 0 : masterVolume;
  return (
    <footer className="player-dock-wrap">
      <div className="player-dock" role="region" aria-label="Playback controls">
        <div className="dock-info">
          <button
            type="button"
            className="dock-play-mini"
            onClick={onTogglePlay}
            aria-label={isPlaying ? "Pause" : "Play"}
            data-hint="Play or pause (Space)"
          >
            {isPlaying ? <Pause size={16} /> : <Play size={16} style={{ marginLeft: 2 }} />}
          </button>
          <div className="dock-meta">
            <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
              <span className="dock-world-name">{worldName}</span>
              <button
                type="button"
                className="icon-btn"
                style={{ width: 22, height: 22, borderRadius: 6, background: "transparent" }}
                onClick={onToggleFavorite}
                aria-label={isFavorite ? "Remove favorite" : "Favorite world"}
                aria-pressed={isFavorite}
              >
                <Heart
                  size={13}
                  fill={isFavorite ? "#fb7185" : "none"}
                  color={isFavorite ? "#fb7185" : "currentColor"}
                />
              </button>
            </div>
            <div className="dock-subline">
              <span>{modeSubtitle}</span>
              <span className="hz-badge tabular-nums">
                {beatHz.toFixed(1)} Hz · {bandName}
              </span>
            </div>
          </div>
        </div>

        <div className="dock-controls">
          <div className="neural-seg" role="group" aria-label="Pulse intensity">
            {NEURAL_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`neural-btn${neuralLevel === opt.value ? " active" : ""}`}
                onClick={() => onChangeNeuralLevel(opt.value)}
                title={`Pulse intensity: ${opt.label}`}
                data-hint="Adjust how clearly the gentle rhythm comes through"
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="icon-btn"
            style={{ width: 32, height: 32 }}
            onClick={onOpenTimer}
            aria-label="Session timer"
            title="Timer"
          >
            <Clock size={14} />
          </button>

          <button
            type="button"
            className="icon-btn"
            style={{ width: 32, height: 32 }}
            onClick={onSurprise}
            aria-label="Surprise vibe"
            title="Surprise Me"
          >
            <Shuffle size={14} />
          </button>

          <button
            type="button"
            className={`dock-pill-btn${aiOpen ? " active" : ""}`}
            onClick={onToggleAi}
            title="AI Studio (A)"
          >
            <Sparkles size={13} />
            <span className="hide-label-mobile">AI</span>
          </button>

          <button
            type="button"
            className={`dock-pill-btn${spatialDrift ? " active" : ""}`}
            onClick={onToggleSpatial}
            aria-pressed={spatialDrift}
            title="Gentle 3D stereo movement"
          >
            <Headphones size={13} />
            <span className="hide-label-mobile">3D Drift</span>
          </button>

          <button
            type="button"
            className={`dock-pill-btn${mixerOpen ? " active" : ""}`}
            onClick={onToggleMixer}
            aria-expanded={mixerOpen}
            title="Sound Studio Mixer (S)"
          >
            <Sliders size={13} />
            <span className="hide-label-mobile">Mixer</span>
          </button>
        </div>

        <div className="dock-volume">
          <button
            type="button"
            className="icon-btn"
            style={{ width: 32, height: 32 }}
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
            style={{ ["--pct" as string]: `${Math.round(displayVol * 100)}%` }}
            aria-label="Master volume"
            onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
          />
          <span className="pct-readout tabular-nums">
            {Math.round(displayVol * 100)}%
          </span>
        </div>
      </div>
    </footer>
  );
}
