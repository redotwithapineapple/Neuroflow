import { useEffect, useRef, type MutableRefObject } from "react";
import { Pause, Play } from "lucide-react";
import { audioEngine } from "../audio/engine";
import type { BreathingLiveState, MotionLevel, OrbStyleId } from "../audio/types";

interface CentralOrbProps {
  isPlaying: boolean;
  palette: [[number, number, number], [number, number, number], [number, number, number]];
  beatHz: number;
  orbStyle: OrbStyleId;
  orbSize: number;
  glowIntensity: number;
  noteRipples: boolean;
  motionIntensity: MotionLevel;
  breathingRef: MutableRefObject<BreathingLiveState>;
  onTogglePlay: () => void;
}

const MOTION_SCALE: Record<MotionLevel, number> = {
  still: 0.14,
  gentle: 0.58,
  balanced: 1.0,
  vivid: 1.5
};

interface Ripple {
  bornAt: number;
  strength: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function CentralOrb({
  isPlaying,
  palette,
  beatHz,
  orbStyle,
  orbSize,
  glowIntensity,
  noteRipples,
  motionIntensity,
  breathingRef,
  onTogglePlay
}: CentralOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);

  const playingRef = useRef(isPlaying);
  const paletteRef = useRef(palette);
  const beatRef = useRef(beatHz);
  const styleRef = useRef(orbStyle);
  const glowRef = useRef(glowIntensity);
  const rippleOptRef = useRef(noteRipples);
  const motionRef = useRef(motionIntensity);

  playingRef.current = isPlaying;
  paletteRef.current = palette;
  beatRef.current = beatHz;
  styleRef.current = orbStyle;
  glowRef.current = glowIntensity;
  rippleOptRef.current = noteRipples;
  motionRef.current = motionIntensity;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let size = 360;
    let simTime = 0;
    let lastNow = performance.now();
    let smoothEnergy = 0;
    let smoothBass = 0;
    let smoothMid = 0;
    let smoothHigh = 0;
    let smoothBreath = 1;
    let lastLabel = "";
    let lastNoteTime = 0;
    let lastBreathPhase = "";

    const curPal: [[number, number, number], [number, number, number], [number, number, number]] = [
      [...palette[0]] as [number, number, number],
      [...palette[1]] as [number, number, number],
      [...palette[2]] as [number, number, number]
    ];

    const ripples: Ripple[] = [];
    const starNodes = Array.from({ length: 24 }, (_, i) => ({
      angle: (i / 24) * Math.PI * 2,
      radiusMult: 0.92 + (i % 3) * 0.24,
      speed: 0.14 + (i % 5) * 0.04,
      phase: i * 1.1
    }));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = Math.max(160, Math.floor(Math.min(rect.width || 360, rect.height || 360)));
      canvas.width = Math.max(1, Math.floor(size * dpr));
      canvas.height = Math.max(1, Math.floor(size * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);
    window.addEventListener("resize", resize);

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) * 0.001));
      lastNow = now;

      if (!document.hidden) {
        const mScale = MOTION_SCALE[motionRef.current];
        simTime += dt * mScale * (playingRef.current ? 1.25 : 0.72);

        const snap = audioEngine.getAnalyzerSnapshot();
        const isPlay = playingRef.current;

        smoothEnergy += ((isPlay && snap ? snap.energy : 0.08) - smoothEnergy) * 0.1;
        smoothBass += ((isPlay && snap ? snap.bass : 0.06) - smoothBass) * 0.12;
        smoothMid += ((isPlay && snap ? snap.mid : 0.05) - smoothMid) * 0.14;
        smoothHigh += ((isPlay && snap ? snap.high : 0.04) - smoothHigh) * 0.16;

        // Smooth RGB crossfade
        const fStep = Math.min(1, dt * 1.8);
        const target = paletteRef.current;
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 3; j++) {
            curPal[i][j] = lerp(curPal[i][j], target[i][j], fStep);
          }
        }
        const [c1, c2, c3] = curPal.map((c) => [Math.round(c[0]), Math.round(c[1]), Math.round(c[2])]);

        // Detect new musical note pulse or breathing phase change -> spawn delicate ripple
        if (rippleOptRef.current && snap && snap.notePulseTime > lastNoteTime) {
          lastNoteTime = snap.notePulseTime;
          if (isPlay) {
            ripples.push({ bornAt: now, strength: Math.max(0.35, snap.notePulseIntensity) });
          }
        }
        const breath = breathingRef.current;
        if (breath.active && breath.phase !== lastBreathPhase) {
          lastBreathPhase = breath.phase;
          if (rippleOptRef.current) ripples.push({ bornAt: now, strength: 0.72 });
        } else if (!breath.active) {
          lastBreathPhase = "";
        }

        const targetBreath = breath.active ? breath.scale : 1 + Math.sin(simTime * 0.95) * (isPlay ? 0.032 : 0.02);
        smoothBreath += (targetBreath - smoothBreath) * 0.1;

        const nextLabel = breath.active ? breath.label : isPlay ? "Pause" : "Play";
        if (labelRef.current && nextLabel !== lastLabel) {
          labelRef.current.textContent = nextLabel;
          lastLabel = nextLabel;
        }

        const cx = size * 0.5;
        const cy = size * 0.5;
        const baseR = size * 0.235 * smoothBreath;
        const glow = glowRef.current;
        const amPulse = isPlay && snap ? (snap.amEnvelope - 0.9) * 0.22 : 0;

        ctx.clearRect(0, 0, size, size);

        // Ambient radial bloom
        const outerR = baseR * (2.05 + smoothBass * 0.28 + amPulse);
        const halo = ctx.createRadialGradient(cx, cy, baseR * 0.2, cx, cy, outerR);
        halo.addColorStop(0, `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, ${Math.min(0.65, (isPlay ? 0.36 : 0.22) * glow)})`);
        halo.addColorStop(0.5, `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${Math.min(0.38, (isPlay ? 0.18 : 0.1) * glow)})`);
        halo.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
        ctx.fill();

        const style = styleRef.current;

        if (style === "liquid") {
          // Multi-layer organic morphing plasma lobes
          for (let l = 2; l >= 0; l--) {
            const col = l === 0 ? c2 : l === 1 ? c1 : c3;
            const layerR = baseR * (1.16 + l * 0.19 + smoothBass * 0.14);
            ctx.beginPath();
            const pts = 84;
            for (let s = 0; s <= pts; s++) {
              const a = (s / pts) * Math.PI * 2;
              const wobble =
                Math.sin(a * (3 + l) + simTime * (0.9 + l * 0.28)) * (5.5 + smoothMid * 12) +
                Math.cos(a * (5 - l) - simTime * 0.65) * (3.5 + smoothHigh * 8);
              const px = cx + Math.cos(a) * (layerR + wobble);
              const py = cy + Math.sin(a) * (layerR + wobble);
              if (s === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fillStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${Math.min(0.38, (0.22 - l * 0.05) * glow)})`;
            ctx.fill();
            ctx.strokeStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${Math.min(0.75, (0.48 - l * 0.12) * glow)})`;
            ctx.lineWidth = l === 0 ? 1.8 : 1.1;
            ctx.stroke();
          }
        } else if (style === "rings") {
          // 6 precessing elliptical harmonic wave rings
          for (let i = 0; i < 6; i++) {
            const col = i % 2 === 0 ? c2 : c1;
            const rx = baseR * (1.18 + i * 0.12 + smoothBass * 0.08);
            const ry = rx * (0.78 + 0.14 * Math.sin(simTime * 0.4 + i));
            const rot = simTime * (0.12 + i * 0.04) * (i % 2 === 0 ? 1 : -1) + i * 0.5;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(rot);
            ctx.strokeStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${Math.max(0.08, (0.42 - i * 0.055) * glow)})`;
            ctx.lineWidth = i === 0 ? 2 : 1.25;
            ctx.beginPath();
            ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        } else if (style === "constellation") {
          // Orbital glowing particle nodes connected by delicate filaments
          const pts: Array<{ x: number; y: number }> = [];
          for (const n of starNodes) {
            const a = n.angle + simTime * n.speed;
            const r = baseR * (n.radiusMult + 0.18 + Math.sin(simTime + n.phase) * 0.06 + smoothMid * 0.14);
            pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
          }
          for (let i = 0; i < pts.length; i++) {
            for (let j = i + 1; j < pts.length; j++) {
              const dx = pts[i].x - pts[j].x;
              const dy = pts[i].y - pts[j].y;
              const dist = Math.hypot(dx, dy);
              if (dist < baseR * 0.95) {
                const alpha = (1 - dist / (baseR * 0.95)) * 0.28 * glow;
                ctx.strokeStyle = `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${alpha})`;
                ctx.lineWidth = 0.9;
                ctx.beginPath();
                ctx.moveTo(pts[i].x, pts[i].y);
                ctx.lineTo(pts[j].x, pts[j].y);
                ctx.stroke();
              }
            }
          }
          for (let i = 0; i < pts.length; i++) {
            const col = i % 3 === 0 ? c2 : c1;
            ctx.fillStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${Math.min(1, 0.72 * glow)})`;
            ctx.beginPath();
            ctx.arc(pts[i].x, pts[i].y, 2 + (i % 2) + smoothHigh * 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (style === "horizon") {
          // Symmetric circular oscilloscope ring + radiating frequency bars
          const bars = 56;
          for (let i = 0; i < bars; i++) {
            const a = (i / bars) * Math.PI * 2 + simTime * 0.12;
            let mag = 0.15 + 0.12 * Math.sin(simTime * 2 + i * 0.5);
            if (isPlay && snap) {
              const bin = Math.floor(((i % (bars / 2)) / (bars / 2)) * (snap.freqData.length * 0.35));
              mag = Math.max(0.08, snap.freqData[bin] / 255);
            }
            const inner = baseR * 1.12;
            const len = mag * baseR * 0.55;
            ctx.strokeStyle = `rgba(${i % 2 === 0 ? c2[0] : c1[0]}, ${i % 2 === 0 ? c2[1] : c1[1]}, ${i % 2 === 0 ? c2[2] : c1[2]}, ${Math.min(0.85, (0.3 + mag * 0.6) * glow)})`;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
            ctx.lineTo(cx + Math.cos(a) * (inner + len), cy + Math.sin(a) * (inner + len));
            ctx.stroke();
          }
        } else if (style === "lotus") {
          // Layered blooming geometric petals
          const petals = 10;
          for (let layer = 0; layer < 2; layer++) {
            const col = layer === 0 ? c2 : c1;
            const rotBase = simTime * (layer === 0 ? 0.16 : -0.11);
            const petalLen = baseR * (1.42 + layer * 0.2 + smoothMid * 0.14);
            for (let p = 0; p < petals; p++) {
              const a = rotBase + (p / petals) * Math.PI * 2;
              ctx.save();
              ctx.translate(cx, cy);
              ctx.rotate(a);
              ctx.beginPath();
              ctx.moveTo(0, -baseR * 0.6);
              ctx.quadraticCurveTo(baseR * 0.34, -petalLen * 0.72, 0, -petalLen);
              ctx.quadraticCurveTo(-baseR * 0.34, -petalLen * 0.72, 0, -baseR * 0.6);
              ctx.fillStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${Math.min(0.24, (0.12 - layer * 0.03) * glow)})`;
              ctx.fill();
              ctx.strokeStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${Math.min(0.7, (0.42 - layer * 0.1) * glow)})`;
              ctx.lineWidth = 1.1;
              ctx.stroke();
              ctx.restore();
            }
          }
        } else {
          // Minimal Core (calm OLED breathing halo)
          const r = baseR * (1.14 + smoothEnergy * 0.08);
          ctx.strokeStyle = `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${Math.min(0.45, 0.24 * glow)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Expanding translucent ripples on musical notes & breath phase transitions
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          const age = (now - rp.bornAt) * 0.001;
          if (age > 2.4) {
            ripples.splice(i, 1);
            continue;
          }
          const t = age / 2.4;
          const r = baseR * (1.05 + t * 1.1);
          const alpha = (1 - t) * (1 - t) * 0.42 * rp.strength * glow;
          ctx.strokeStyle = `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${alpha})`;
          ctx.lineWidth = 1.8 * (1 - t * 0.6);
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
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
    <div
      className="orb-container"
      style={{ transform: `scale(${orbSize})`, transition: "transform 420ms var(--ease)" }}
    >
      <canvas ref={canvasRef} className="orb-canvas" aria-hidden="true" />
      <button
        type="button"
        className={`orb-button${isPlaying ? " is-playing" : ""}`}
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
