import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { Play, Square, X } from "lucide-react";
import { BREATHING_PRESETS, buildCustomBreathingPreset } from "../data/breathing";
import type { BreathingLiveState, BreathingPreset } from "../audio/types";

interface BreathingModalProps {
  open: boolean;
  active: boolean;
  activePresetId: string;
  cueAudio: boolean;
  accentColor: string;
  accentSecondary: string;
  breathingRef: MutableRefObject<BreathingLiveState>;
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
  accentColor,
  accentSecondary,
  breathingRef,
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

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseLabelRef = useRef<HTMLDivElement | null>(null);
  const countRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 210;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    const render = (now: number) => {
      const live = breathingRef.current;
      const cx = size * 0.5;
      const cy = size * 0.5;
      ctx.clearRect(0, 0, size, size);

      // Outer progress track
      ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, 86, 0, Math.PI * 2);
      ctx.stroke();

      const progress = live.active ? live.progress : (Math.sin(now * 0.0012) * 0.5 + 0.5);
      const scale = live.active ? live.scale : 0.92 + Math.sin(now * 0.0012) * 0.08;

      ctx.strokeStyle = accentSecondary;
      ctx.lineWidth = 4.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(cx, cy, 86, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
      ctx.stroke();

      const r = 56 * scale;
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r * 1.25);
      grad.addColorStop(0, accentSecondary + "aa");
      grad.addColorStop(0.6, accentColor + "66");
      grad.addColorStop(1, "rgba(7,9,19,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.strokeStyle = "rgba(255,255,255,0.34)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(22, r * 0.72), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (phaseLabelRef.current) {
        phaseLabelRef.current.textContent = live.active ? live.label : "Ready";
      }
      if (countRef.current) {
        countRef.current.textContent = live.active
          ? `${Math.ceil(live.remainingSec)}s · Cycle ${live.cycle}`
          : "Tap Start Pacing to sync the orb";
      }
      rafId = window.requestAnimationFrame(render);
    };
    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [open, accentColor, accentSecondary, breathingRef]);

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
            <p className="panel-subtitle">Follow the expanding orb &amp; gentle acoustic cues</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close breathing">
            <X size={17} />
          </button>
        </div>

        <div className="panel-body">
          <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
            <canvas ref={canvasRef} className="breath-orb-canvas" />
            <div ref={phaseLabelRef} style={{ fontSize: 16, fontWeight: 600, letterSpacing: "-0.01em" }}>Ready</div>
            <div ref={countRef} className="mixer-desc tabular-nums">Tap Start Pacing to sync the orb</div>
          </div>

          <div className="theme-grid">
            {BREATHING_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`world-card${selectedId === p.id ? " active" : ""}`}
                onClick={() => setSelectedId(p.id)}
              >
                <div className="world-card-meta">
                  <div className="world-card-name" style={{ fontSize: 12.5 }}>{p.name}</div>
                  <div className="world-card-tagline">{p.subtitle}</div>
                </div>
              </button>
            ))}
            <button
              type="button"
              className={`world-card${selectedId === "custom" ? " active" : ""}`}
              onClick={() => setSelectedId("custom")}
            >
              <div className="world-card-meta">
                <div className="world-card-name" style={{ fontSize: 12.5 }}>Custom Timing</div>
                <div className="world-card-tagline tabular-nums">{inhale}-{hold}-{exhale}-{rest}s</div>
              </div>
            </button>
          </div>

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
                    style={{ ["--pct" as string]: `${Math.round(((item.val - item.min) / (item.max - item.min)) * 100)}%` }}
                    onChange={(e) => item.set(parseFloat(e.target.value))}
                  />
                  <span className="pct-readout tabular-nums">{item.val}s</span>
                </div>
              ))}
            </div>
          )}

          <div className="mixer-row" style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div className="mixer-label">Soft Tone Cues</div>
              <div className="mixer-desc">Subtle bell shifts for eyes-closed pacing</div>
            </div>
            <button type="button" className={`dock-pill-btn${cueAudio ? " active" : ""}`} onClick={onToggleCueAudio} aria-pressed={cueAudio}>
              {cueAudio ? "On" : "Off"}
            </button>
          </div>
        </div>

        <div className="panel-footer">
          <div className="mixer-desc">{active ? "Central orb is synced to your breath" : "Works with or without soundscape playing"}</div>
          {active ? (
            <button type="button" className="btn btn-danger" onClick={onStop}>
              <Square size={14} />
              <span>Stop</span>
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => onStart(currentPreset)}>
              <Play size={14} />
              <span>Start Pacing</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
