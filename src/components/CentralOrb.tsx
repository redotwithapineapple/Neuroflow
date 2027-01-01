import { useEffect, useRef, type MutableRefObject } from "react";
import { Pause, Play } from "lucide-react";
import { audioEngine } from "../audio/engine";
import type { BreathingLiveState } from "../audio/types";

interface CentralOrbProps {
  isPlaying: boolean;
  palette: [[number, number, number], [number, number, number], [number, number, number]];
  beatHz: number;
  breathingRef: MutableRefObject<BreathingLiveState>;
  onTogglePlay: () => void;
}

export function CentralOrb({
  isPlaying,
  palette,
  beatHz,
  breathingRef,
  onTogglePlay
}: CentralOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);
  const playingRef = useRef(isPlaying);
  const paletteRef = useRef(palette);
  const beatRef = useRef(beatHz);

  playingRef.current = isPlaying;
  paletteRef.current = palette;
  beatRef.current = beatHz;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let size = 320;
    let smoothEnergy = 0;
    let smoothBreath = 1;
    let lastLabel = "";

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = Math.max(120, Math.floor(Math.min(rect.width || 320, rect.height || 320)));
      canvas.width = Math.max(1, Math.floor(size * dpr));
      canvas.height = Math.max(1, Math.floor(size * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);
    window.addEventListener("resize", resize);

    const render = (now: number) => {
      if (!document.hidden) {
        const snap = audioEngine.getAnalyzerSnapshot();
        const targetEnergy = playingRef.current && snap ? snap.energy : 0;
        smoothEnergy += (targetEnergy - smoothEnergy) * 0.1;

        const breath = breathingRef.current;
        const targetBreath = breath.active ? breath.scale : 1;
        smoothBreath += (targetBreath - smoothBreath) * 0.12;

        // Update optional breathing text directly via ref (zero React setState in rAF)
        const nextLabel = breath.active ? breath.label : playingRef.current ? "Pause" : "Play";
        if (labelRef.current && nextLabel !== lastLabel) {
          labelRef.current.textContent = nextLabel;
          lastLabel = nextLabel;
        }

        const cx = size * 0.5;
        const cy = size * 0.5;
        const baseR = size * 0.255 * smoothBreath;
        const [c1, c2, c3] = paletteRef.current;
        const t = now * 0.001;

        // Subtle rhythmic entrainment halo pulse (clamped for visual calm)
        const visualPulseHz = Math.min(3.5, Math.max(0.35, beatRef.current * 0.14));
        const pulse = playingRef.current
          ? Math.sin(t * Math.PI * 2 * visualPulseHz) * 0.045 + smoothEnergy * 0.08
          : Math.sin(t * 0.9) * 0.022;

        ctx.clearRect(0, 0, size, size);

        // Outer ambient bloom
        const outerR = baseR * (1.88 + pulse);
        const halo = ctx.createRadialGradient(cx, cy, baseR * 0.3, cx, cy, outerR);
        halo.addColorStop(0, `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, ${playingRef.current ? 0.34 : 0.2})`);
        halo.addColorStop(0.55, `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${playingRef.current ? 0.15 : 0.08})`);
        halo.addColorStop(1, "rgba(7, 9, 19, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
        ctx.fill();

        // Living layered rings
        for (let i = 0; i < 3; i++) {
          const ringR = baseR * (1.06 + i * 0.16 + pulse * (1 + i * 0.25));
          const alpha = (playingRef.current ? 0.32 : 0.18) - i * 0.08;
          ctx.beginPath();
          const steps = 72;
          for (let s = 0; s <= steps; s++) {
            const ang = (s / steps) * Math.PI * 2;
            const wobble =
              Math.sin(ang * (3 + i) + t * (0.7 + i * 0.25)) *
              (playingRef.current ? 2.8 + smoothEnergy * 5 : 1.6);
            const rx = cx + Math.cos(ang) * (ringR + wobble);
            const ry = cy + Math.sin(ang) * (ringR + wobble);
            if (s === 0) ctx.moveTo(rx, ry);
            else ctx.lineTo(rx, ry);
          }
          ctx.closePath();
          const rc = i === 0 ? c2 : i === 1 ? c1 : c3;
          ctx.strokeStyle = `rgba(${rc[0]}, ${rc[1]}, ${rc[2]}, ${Math.max(0.05, alpha)})`;
          ctx.lineWidth = i === 0 ? 1.8 : 1.2;
          ctx.stroke();
        }
      }
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, [breathingRef]);

  return (
    <div className="orb-container">
      <canvas ref={canvasRef} className="orb-canvas" aria-hidden="true" />
      <button
        type="button"
        className="orb-button"
        onClick={onTogglePlay}
        aria-label={isPlaying ? "Pause soundscape" : "Play soundscape"}
        aria-pressed={isPlaying}
        data-hint="Tap to play or pause (Space)"
      >
        {isPlaying ? <Pause size={30} strokeWidth={1.75} /> : <Play size={30} strokeWidth={1.75} style={{ marginLeft: 3 }} />}
        <span ref={labelRef} className="orb-status-label">
          {isPlaying ? "Pause" : "Play"}
        </span>
      </button>
    </div>
  );
}
