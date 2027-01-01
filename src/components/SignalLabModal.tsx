import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { audioEngine } from "../audio/engine";
import { getBandName } from "../data/modes";

type LabTab = "waveform" | "spectrum" | "envelope";

interface SignalLabModalProps {
  open: boolean;
  isPlaying: boolean;
  beatHz: number;
  accentColor: string;
  onClose: () => void;
}

export function SignalLabModal({
  open,
  isPlaying,
  beatHz,
  accentColor,
  onClose
}: SignalLabModalProps) {
  const [tab, setTab] = useState<LabTab>("waveform");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hzRef = useRef<HTMLDivElement | null>(null);
  const depthRef = useRef<HTMLDivElement | null>(null);
  const peakRef = useRef<HTMLDivElement | null>(null);
  const tabRef = useRef<LabTab>(tab);
  const playingRef = useRef(isPlaying);
  const beatRef = useRef(beatHz);
  const accentRef = useRef(accentColor);

  tabRef.current = tab;
  playingRef.current = isPlaying;
  beatRef.current = beatHz;
  accentRef.current = accentColor;

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let w = 480;
    let h = 196;
    let lastMetricPaint = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(200, Math.floor(rect.width || 480));
      h = Math.max(120, Math.floor(rect.height || 196));
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = (now: number) => {
      const snap = audioEngine.getAnalyzerSnapshot();
      const mode = tabRef.current;
      const accent = accentRef.current;

      ctx.fillStyle = "rgba(4, 6, 13, 0.94)";
      ctx.fillRect(0, 0, w, h);

      // Subtle guide grid
      ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
      ctx.lineWidth = 1;
      for (let y = 1; y < 4; y++) {
        ctx.beginPath();
        ctx.moveTo(0, (h * y) / 4);
        ctx.lineTo(w, (h * y) / 4);
        ctx.stroke();
      }

      if (mode === "waveform") {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (snap && playingRef.current) {
          const data = snap.timeData;
          const step = w / data.length;
          for (let i = 0; i < data.length; i++) {
            const v = (data[i] - 128) / 128;
            const y = h * 0.5 + v * (h * 0.42);
            if (i === 0) ctx.moveTo(0, y);
            else ctx.lineTo(i * step, y);
          }
        } else {
          // Calm preview line while paused
          const t = now * 0.002;
          for (let x = 0; x <= w; x += 4) {
            const y = h * 0.5 + Math.sin(x * 0.025 + t) * 8;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      } else if (mode === "spectrum") {
        const bars = 48;
        const barW = (w - 24) / bars;
        for (let i = 0; i < bars; i++) {
          let mag = 0.06;
          if (snap && playingRef.current) {
            const binIdx = Math.floor(Math.pow(i / bars, 1.8) * (snap.freqData.length * 0.45));
            mag = Math.max(0.04, snap.freqData[binIdx] / 255);
          } else {
            mag = 0.08 + 0.04 * Math.sin(now * 0.002 + i * 0.3);
          }
          const bh = mag * (h - 24);
          ctx.fillStyle = accent;
          ctx.globalAlpha = 0.35 + mag * 0.65;
          ctx.fillRect(12 + i * barW + 1, h - 10 - bh, Math.max(2, barW - 3), bh);
        }
        ctx.globalAlpha = 1;
      } else {
        // Modulation envelope trace
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (snap && playingRef.current) {
          const env = snap.envelope;
          const len = env.length;
          for (let i = 0; i < len; i++) {
            const idx = (snap.envelopeWriteIndex + i) % len;
            const norm = Math.min(1, env[idx] * 4.5);
            const x = (i / (len - 1)) * w;
            const y = h - 16 - norm * (h - 32);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        } else {
          const t = now * 0.003;
          for (let x = 0; x <= w; x += 4) {
            const wave = 0.5 + 0.32 * Math.sin((x / w) * Math.PI * 8 + t);
            const y = h - 18 - wave * (h - 40);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }

      // Throttled direct DOM readouts (zero React setState inside rAF)
      if (now - lastMetricPaint > 120) {
        lastMetricPaint = now;
        const domHz = snap ? snap.dominantHz : beatRef.current;
        const depth = snap ? snap.modulationDepthPct : 0;
        const peak = snap ? snap.peakDb : -60;
        if (hzRef.current) hzRef.current.textContent = `${domHz.toFixed(1)} Hz`;
        if (depthRef.current) depthRef.current.textContent = `${Math.round(depth)}%`;
        if (peakRef.current) {
          peakRef.current.textContent = playingRef.current ? `${peak.toFixed(1)} dB` : "— dB";
        }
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
            <h2 className="panel-title">Signal Lab</h2>
            <p className="panel-subtitle">
              Live output view · {getBandName(beatHz)} range
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close Signal Lab">
            <X size={17} />
          </button>
        </div>

        <div className="panel-body">
          <div className="neural-seg" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)" }}>
            {(
              [
                { id: "waveform", label: "Waveform" },
                { id: "spectrum", label: "Spectrum" },
                { id: "envelope", label: "Pulse Shape" }
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`neural-btn${tab === opt.id ? " active" : ""}`}
                style={{ padding: "8px 10px", fontSize: 12.5 }}
                onClick={() => setTab(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <canvas ref={canvasRef} className="signal-canvas" />

          <div className="metric-grid">
            <div className="metric-card">
              <div className="metric-label">Target Pace</div>
              <div ref={hzRef} className="metric-value tabular-nums">
                {beatHz.toFixed(1)} Hz
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Pulse Depth</div>
              <div ref={depthRef} className="metric-value tabular-nums">
                {isPlaying ? "—" : "0%"}
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Peak Level</div>
              <div ref={peakRef} className="metric-value tabular-nums">
                — dB
              </div>
            </div>
          </div>

          {!isPlaying && (
            <div className="mixer-desc" style={{ textAlign: "center" }}>
              Press Play to inspect your live soundscape in real time.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
