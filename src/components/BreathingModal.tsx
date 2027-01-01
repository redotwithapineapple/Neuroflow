import { useState } from "react";
import { Play, Square, X } from "lucide-react";
import { BREATHING_PRESETS, buildCustomBreathingPreset } from "../data/breathing";
import type { BreathingPreset } from "../audio/types";

interface BreathingModalProps {
  open: boolean;
  active: boolean;
  activePresetId: string;
  cueAudio: boolean;
  onClose: () => void;
  onStart: (preset: BreathingPreset) => void;
  onStop: () => void;
  onToggleCueAudio: () => void;
}

export function BreathingModal({
  open,
  active,
  activePresetId,
  cueAudio,
  onClose,
  onStart,
  onStop,
  onToggleCueAudio
}: BreathingModalProps) {
  const [selectedId, setSelectedId] = useState(activePresetId || "box");
  const [inhale, setInhale] = useState(4);
  const [hold, setHold] = useState(4);
  const [exhale, setExhale] = useState(6);
  const [rest, setRest] = useState(0);

  if (!open) return null;

  const currentPreset =
    selectedId === "custom"
      ? buildCustomBreathingPreset(inhale, hold, exhale, rest)
      : BREATHING_PRESETS.find((p) => p.id === selectedId) ?? BREATHING_PRESETS[0];

  return (
    <div className="backdrop" onClick={onClose}>
      <div
        className="modal-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Guided Breathing Pacer"
      >
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Guided Breathing</h2>
            <p className="panel-subtitle">Follow the orb as it expands and softens</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close breathing">
            <X size={17} />
          </button>
        </div>

        <div className="panel-body">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {BREATHING_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`world-card${selectedId === p.id ? " active" : ""}`}
                style={{ padding: "10px 12px" }}
                onClick={() => setSelectedId(p.id)}
              >
                <div className="world-card-meta">
                  <div className="world-card-name" style={{ fontSize: 13 }}>{p.name}</div>
                  <div className="world-card-tagline">{p.subtitle}</div>
                </div>
              </button>
            ))}
          </div>

          <button
            type="button"
            className={`world-card${selectedId === "custom" ? " active" : ""}`}
            style={{ padding: "10px 12px" }}
            onClick={() => setSelectedId("custom")}
          >
            <div className="world-card-meta">
              <div className="world-card-name" style={{ fontSize: 13 }}>Custom Timing</div>
              <div className="world-card-tagline tabular-nums">
                Inhale {inhale}s · Hold {hold}s · Exhale {exhale}s · Rest {rest}s
              </div>
            </div>
          </button>

          {selectedId === "custom" && (
            <div className="mixer-row" style={{ gap: 10 }}>
              {[
                { label: "Inhale", val: inhale, set: setInhale, min: 1, max: 12 },
                { label: "Hold", val: hold, set: setHold, min: 0, max: 12 },
                { label: "Exhale", val: exhale, set: setExhale, min: 1, max: 14 },
                { label: "Rest", val: rest, set: setRest, min: 0, max: 12 }
              ].map((item) => (
                <div key={item.label} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ width: 54, fontSize: 12.5 }}>{item.label}</span>
                  <input
                    type="range"
                    className="range-slider"
                    min={item.min}
                    max={item.max}
                    step={0.5}
                    value={item.val}
                    onChange={(e) => item.set(parseFloat(e.target.value))}
                  />
                  <span className="pct-readout tabular-nums">{item.val}s</span>
                </div>
              ))}
            </div>
          )}

          <div className="mixer-row" style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div className="mixer-label">Soft Audio Cues</div>
              <div className="mixer-desc">Gentle tone shifts on inhale and exhale</div>
            </div>
            <button
              type="button"
              className={`dock-pill-btn${cueAudio ? " active" : ""}`}
              onClick={onToggleCueAudio}
              aria-pressed={cueAudio}
            >
              {cueAudio ? "On" : "Off"}
            </button>
          </div>
        </div>

        <div className="panel-footer">
          <div className="mixer-desc">
            {active ? "Orb is pacing your breath now" : "Orb stays centered when you close"}
          </div>
          {active ? (
            <button type="button" className="btn btn-danger" onClick={onStop}>
              <Square size={14} />
              <span>Stop</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                onStart(currentPreset);
                onClose();
              }}
            >
              <Play size={14} />
              <span>Start Pacing</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
