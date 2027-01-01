import { Headphones, Pause, Play, Sliders, Volume2, VolumeX } from "lucide-react";
import type { NeuralEffectLevel } from "../audio/types";

interface PlayerDockProps {
  isPlaying: boolean;
  worldName: string;
  modeSubtitle: string;
  beatHz: number;
  bandName: string;
  neuralLevel: NeuralEffectLevel;
  spatialDrift: boolean;
  muted: boolean;
  masterVolume: number;
  mixerOpen: boolean;
  onTogglePlay: () => void;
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
  neuralLevel,
  spatialDrift,
  muted,
  masterVolume,
  mixerOpen,
  onTogglePlay,
  onChangeNeuralLevel,
  onToggleSpatial,
  onToggleMixer,
  onToggleMute,
  onChangeVolume
}: PlayerDockProps) {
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
            <div className="dock-world-name">{worldName}</div>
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
            className={`dock-pill-btn${spatialDrift ? " active" : ""}`}
            onClick={onToggleSpatial}
            aria-pressed={spatialDrift}
            title="Gentle 3D stereo movement"
            data-hint="Soft orbital left-to-right movement"
          >
            <Headphones size={14} />
            <span>3D Drift</span>
          </button>

          <button
            type="button"
            className={`dock-pill-btn${mixerOpen ? " active" : ""}`}
            onClick={onToggleMixer}
            aria-expanded={mixerOpen}
            title="Sound Studio Mixer (S)"
            data-hint="Blend all 10 sound layers"
          >
            <Sliders size={14} />
            <span>Mixer</span>
          </button>
        </div>

        <div className="dock-volume">
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleMute}
            aria-label={muted ? "Unmute" : "Mute"}
            title="Mute (M)"
            data-hint="Mute or unmute (M)"
          >
            {muted || masterVolume <= 0.01 ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <input
            type="range"
            className="range-slider dock-vol-slider"
            min={0}
            max={1}
            step={0.01}
            value={muted ? 0 : masterVolume}
            aria-label="Master volume"
            onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
          />
          <span className="pct-readout tabular-nums">
            {muted ? "0%" : `${Math.round(masterVolume * 100)}%`}
          </span>
        </div>
      </div>
    </footer>
  );
}
