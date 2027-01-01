import { useState } from "react";
import { X } from "lucide-react";
import type { CalibrationState, MusicDensity, NeuralEffectLevel } from "../audio/types";

interface CalibrationModalProps {
  open: boolean;
  calibration: CalibrationState;
  uiSounds: boolean;
  onClose: () => void;
  onSave: (calibration: CalibrationState, uiSounds: boolean) => void;
}

export function CalibrationModal({
  open,
  calibration,
  uiSounds,
  onClose,
  onSave
}: CalibrationModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [level, setLevel] = useState<NeuralEffectLevel>(calibration.defaultNeuralLevel);
  const [warmth, setWarmth] = useState(calibration.warmthBias);
  const [density, setDensity] = useState<MusicDensity>(calibration.musicDensity);
  const [sounds, setSounds] = useState(uiSounds);

  if (!open) return null;

  return (
    <div className="backdrop" onClick={onClose}>
      <div
        className="modal-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Focus Profile Calibration"
      >
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Personalize Your Sound</h2>
            <p className="panel-subtitle tabular-nums">Step {step} of 3</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close calibration">
            <X size={17} />
          </button>
        </div>

        <div className="panel-body">
          {step === 1 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div className="mixer-label" style={{ fontSize: 15 }}>
                How noticeable should the focus pulse feel?
              </div>
              <div className="mixer-desc">
                You can change this anytime from the bottom bar.
              </div>
              {(
                [
                  { id: "low", title: "Subtle", desc: "Softly blended beneath the room" },
                  { id: "medium", title: "Balanced", desc: "Gentle steady lift for everyday work" },
                  { id: "high", title: "Pronounced", desc: "Clearer rhythm when your mind wanders" }
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`world-card${level === opt.id ? " active" : ""}`}
                  onClick={() => setLevel(opt.id)}
                >
                  <div className="world-card-meta">
                    <div className="world-card-name">{opt.title}</div>
                    <div className="world-card-tagline">{opt.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {step === 2 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="mixer-row">
                <div className="mixer-row-top">
                  <div className="mixer-label">Sound Character</div>
                  <span className="mixer-desc">
                    {warmth > 0.2 ? "Warm & mellow" : warmth < -0.2 ? "Crisp & bright" : "Natural"}
                  </span>
                </div>
                <input
                  type="range"
                  className="range-slider"
                  min={-1}
                  max={1}
                  step={0.05}
                  value={warmth}
                  onChange={(e) => setWarmth(parseFloat(e.target.value))}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div className="mixer-label">Musical Density</div>
                <div className="neural-seg" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)" }}>
                  {(["sparse", "balanced", "lush"] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      className={`neural-btn${density === d ? " active" : ""}`}
                      style={{ padding: "8px 10px", textTransform: "capitalize" }}
                      onClick={() => setDensity(d)}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="mixer-row" style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div className="mixer-label">Interface Sounds</div>
                <div className="mixer-desc">Quiet clicks on mode switches and soft slider ticks</div>
              </div>
              <button
                type="button"
                className={`dock-pill-btn${sounds ? " active" : ""}`}
                onClick={() => setSounds((s) => !s)}
                aria-pressed={sounds}
              >
                {sounds ? "On" : "Off"}
              </button>
            </div>
          )}
        </div>

        <div className="panel-footer">
          <div style={{ display: "flex", gap: 6 }}>
            {[1, 2, 3].map((dot) => (
              <span
                key={dot}
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: step === dot ? "var(--accent)" : "rgba(255,255,255,0.18)"
                }}
              />
            ))}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {step > 1 && (
              <button
                type="button"
                className="btn"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              >
                Back
              </button>
            )}
            {step < 3 ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  onSave(
                    {
                      defaultNeuralLevel: level,
                      warmthBias: warmth,
                      musicDensity: density,
                      completed: true
                    },
                    sounds
                  );
                  onClose();
                }}
              >
                Apply Profile
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
