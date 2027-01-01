import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { audioEngine } from "../audio/engine";
import { getBandName } from "../data/modes";
import type { NeuralEffectLevel } from "../audio/types";

type LabTab = "waveform" | "spectrum" | "envelope" | "stereo";

interface SignalLabModalProps {
  open: boolean;
  isPlaying: boolean;
  beatHz: number;
  neuralLevel: NeuralEffectLevel;
  entrainmentMix: number;
  accentColor: string;
  accentSecondary: string;
  onClose: () => void;
}

const TARGET_DEPTH_PCT: Record<NeuralEffectLevel, number> = {
  low: 6,
  medium: 14,
  high: 26
};

export function SignalLabModal({
  open,
  isPlaying,
  beatHz,
  neuralLevel,
  entrainmentMix,
  accentColor,
  accentSecondary,
  onClose
}: SignalLabModalProps) {
  const [tab, setTab] = useState<LabTab>("waveform");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hzRef = useRef<HTMLDivElement | null>(null);
  const depthRef = useRef<HTMLDivElement | null>(null);
  const rmsRef = useRef<HTMLDivElement | null>(null);
  const peakRef = useRef<HTMLDivElement | null>(null);
  const tabRef = useRef<LabTab>(tab);
  const playingRef = useRef(isPlaying);
  const beatRef = useRef(beatHz);
  const targetDepthRef = useRef(Math.round(TARGET_DEPTH_PCT[neuralLevel] * entrainmentMix));
  const accentRef = useRef(accentColor);
  const accent2Ref = useRef(accentSecondary);

  const fallbackTargetDepth = Math.round(TARGET_DEPTH_PCT[neuralLevel] * entrainmentMix);

  tabRef.current = tab;
  playingRef.current = isPlaying;
  beatRef.current = beatHz;
  targetDepthRef.current = fallbackTargetDepth;
  accentRef.current = accentColor;
  accent2Ref.current = accentSecondary;

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let w = 520;
    let h = 224;
    let lastMetricPaint = 0;
    const peakHold = new Float32Array(52);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(220, Math.floor(rect.width || 520));
      h = Math.max(160, Math.floor(rect.height || 224));
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = (now: number) => {
      const snap = audioEngine.getAnalyzerSnapshot();
      const mode = tabRef.current;
      const live = playingRef.current;
      const c1 = accentRef.current;
      const c2 = accent2Ref.current;

      ctx.fillStyle = "rgba(4, 6, 13, 0.96)";
      ctx.fillRect(0, 0, w, h);

      // Studio phosphor gridlines
      ctx.strokeStyle = "rgba(255, 255, 255, 0.055)";
      ctx.lineWidth = 1;
      for (let y = 1; y < 4; y++) {
        ctx.beginPath();
        ctx.moveTo(0, (h * y) / 4);
        ctx.lineTo(w, (h * y) / 4);
        ctx.stroke();
      }
      for (let x = 1; x < 8; x++) {
        ctx.beginPath();
        ctx.moveTo((w * x) / 8, 0);
        ctx.lineTo((w * x) / 8, h);
        ctx.stroke();
      }

      if (!live) {
        ctx.setLineDash([5, 5]);
        ctx.globalAlpha = 0.52;
      } else {
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }

      if (mode === "waveform") {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, c2 + (live ? "55" : "24"));
        grad.addColorStop(0.5, c1 + "18");
        grad.addColorStop(1, c2 + (live ? "44" : "1c"));

        ctx.beginPath();
        const step = snap ? w / snap.timeData.length : 4;
        if (snap && live) {
          for (let i = 0; i < snap.timeData.length; i++) {
            const v = (snap.timeData[i] - 128) / 128;
            const y = h * 0.5 + v * (h * 0.42);
            if (i === 0) ctx.moveTo(0, y);
            else ctx.lineTo(i * step, y);
          }
        } else {
          // Subtle calm target preview curve (dashed & dimmed)
          const t = now * 0.0012;
          const amp = 8 + (targetDepthRef.current / 32) * 18;
          for (let x = 0; x <= w; x += 4) {
            const y = h * 0.5 + Math.sin((x / w) * Math.PI * 6 + t) * amp;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        }
        ctx.strokeStyle = c2;
        ctx.lineWidth = live ? 2.2 : 1.6;
        ctx.stroke();
        ctx.lineTo(w, h * 0.5);
        ctx.lineTo(0, h * 0.5);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
      } else if (mode === "spectrum") {
        ctx.setLineDash([]);
        const bars = 52;
        const barW = (w - 24) / bars;
        for (let i = 0; i < bars; i++) {
          let mag = 0.04;
          if (snap && live) {
            const binIdx = Math.floor(Math.pow(i / bars, 1.75) * (snap.freqData.length * 0.45));
            mag = Math.max(0.04, snap.freqData[binIdx] / 255);
          } else {
            mag = 0.05 + 0.03 * Math.sin(i * 0.45);
          }
          peakHold[i] = live ? Math.max(mag, peakHold[i] - 0.008) : mag;
          const bh = mag * (h - 26);
          const grad = ctx.createLinearGradient(0, h - 10 - bh, 0, h - 10);
          grad.addColorStop(0, c2);
          grad.addColorStop(1, c1 + "55");
          ctx.fillStyle = grad;
          ctx.fillRect(12 + i * barW + 1, h - 10 - bh, Math.max(2, barW - 3), bh);
          if (live) {
            const py = h - 10 - peakHold[i] * (h - 26);
            ctx.fillStyle = "rgba(255,255,255,0.72)";
            ctx.fillRect(12 + i * barW + 1, py - 2, Math.max(2, barW - 3), 2);
          }
        }
      } else if (mode === "envelope") {
        ctx.beginPath();
        if (snap && live) {
          const env = snap.envelope;
          const len = env.length;
          for (let i = 0; i < len; i++) {
            const idx = (snap.envelopeWriteIndex + i) % len;
            const norm = Math.min(1, env[idx] * 4.8);
            const x = (i / (len - 1)) * w;
            const y = h - 18 - norm * (h - 38);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        } else {
          const t = now * 0.0014;
          const d = Math.max(0.12, targetDepthRef.current / 32);
          for (let x = 0; x <= w; x += 4) {
            const wave = 0.5 + d * 0.34 * Math.sin((x / w) * Math.PI * 8 + t);
            const y = h - 20 - wave * (h - 44);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        }
        ctx.strokeStyle = c2;
        ctx.lineWidth = live ? 2.2 : 1.6;
        ctx.stroke();
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, c2 + (live ? "44" : "1a"));
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.fill();
      } else {
        const cx = w * 0.5;
        const cy = h * 0.5;
        const rad = Math.min(w, h) * 0.38;
        ctx.strokeStyle = "rgba(255,255,255,0.12)";
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = c2;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        if (snap && live) {
          for (let i = 0; i < snap.timeData.length - 16; i += 4) {
            const l = (snap.timeData[i] - 128) / 128;
            const r = (snap.timeData[i + 16] - 128) / 128;
            const x = cx + (l - r) * rad * 0.9;
            const y = cy + (l + r) * rad * 0.65;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        } else {
          ctx.arc(cx, cy, rad * 0.48, 0, Math.PI * 2);
        }
        ctx.stroke();
      }

      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      if (now - lastMetricPaint > 120) {
        lastMetricPaint = now;
        const cfgDepth = snap?.configuredDepthPct ?? targetDepthRef.current;
        if (hzRef.current) hzRef.current.textContent = `${(snap?.dominantHz ?? beatRef.current).toFixed(1)} Hz`;
        if (depthRef.current) depthRef.current.textContent = `${Math.round(live ? snap?.modulationDepthPct ?? cfgDepth : cfgDepth)}%`;
        if (rmsRef.current) rmsRef.current.textContent = live && snap ? `${snap.rmsDb.toFixed(1)} dB` : "Paused";
        if (peakRef.current) peakRef.current.textContent = live && snap ? `${snap.peakDb.toFixed(1)} dB` : "Paused";
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="backdrop" onClick={onClose}>
      <div
        className="modal-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Signal Lab"
      >
        <div className="panel-header">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <h2 className="panel-title">Signal Lab</h2>
              <span className={`perk-badge${isPlaying ? " perk-live" : ""}`}>
                {isPlaying ? "Live Output" : "Preview (Paused)"}
              </span>
            </div>
            <p className="panel-subtitle">
              {isPlaying
                ? `Live phosphor scope · ${getBandName(beatHz)} range`
                : `Configured target curve · press Play for live meters`}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close Signal Lab">
            <X size={17} />
          </button>
        </div>

        <div className="panel-body">
          <div className="neural-seg" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)" }}>
            {(
              [
                { id: "waveform", label: "Waveform" },
                { id: "spectrum", label: "Spectrum" },
                { id: "envelope", label: "Pulse" },
                { id: "stereo", label: "Stereo Field" }
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`neural-btn${tab === opt.id ? " active" : ""}`}
                style={{ padding: "8px 8px", fontSize: 12 }}
                onClick={() => setTab(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <canvas ref={canvasRef} className="signal-canvas" />

          <div className="metric-grid">
            <div className="metric-card">
              <div className="metric-label">{isPlaying ? "Active Pace" : "Target Beat Hz"}</div>
              <div ref={hzRef} className="metric-value tabular-nums">{beatHz.toFixed(1)} Hz</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">{isPlaying ? "Pulse Depth" : "Target Depth"}</div>
              <div ref={depthRef} className="metric-value tabular-nums">{fallbackTargetDepth}%</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">RMS Level</div>
              <div ref={rmsRef} className="metric-value tabular-nums">{isPlaying ? "—" : "Paused"}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Peak Level</div>
              <div ref={peakRef} className="metric-value tabular-nums">{isPlaying ? "—" : "Paused"}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
