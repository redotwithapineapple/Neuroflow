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
  vibrancyBoost: number;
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
  vibrancyBoost,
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
  const boostRef = useRef(vibrancyBoost);
  const rippleOptRef = useRef(noteRipples);
  const motionRef = useRef(motionIntensity);

  playingRef.current = isPlaying;
  paletteRef.current = palette;
  beatRef.current = beatHz;
  styleRef.current = orbStyle;
  glowRef.current = glowIntensity;
  boostRef.current = vibrancyBoost;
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

        // Smooth responsive RGB crossfade
        const fStep = Math.min(1, dt * 3.4);
        const target = paletteRef.current;
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 3; j++) {
            curPal[i][j] = lerp(curPal[i][j], target[i][j], fStep);
          }
        }
        const [c1, c2, c3] = curPal.map((c) => [Math.round(c[0]), Math.round(c[1]), Math.round(c[2])]);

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
        const glow = glowRef.current * boostRef.current;
        const gAlpha = (base: number, max = 0.9) => Math.min(max, Math.max(0, base * glow));
        const amPulse = isPlay && snap ? (snap.amEnvelope - 0.9) * 0.22 : 0;

        ctx.clearRect(0, 0, size, size);

        // Vivid ambient radial bloom
        const outerR = baseR * (2.2 + smoothBass * 0.3 + amPulse);
        const halo = ctx.createRadialGradient(cx, cy, baseR * 0.18, cx, cy, outerR);
        halo.addColorStop(0, `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, ${gAlpha(isPlay ? 0.44 : 0.32, 0.78)})`);
        halo.addColorStop(0.48, `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${gAlpha(isPlay ? 0.24 : 0.16, 0.5)})`);
        halo.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
        ctx.fill();

        const style = styleRef.current;

        if (style === "liquid") {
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
            ctx.fillStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${gAlpha(0.26 - l * 0.055, 0.46)})`;
            ctx.fill();
            ctx.strokeStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${gAlpha(0.56 - l * 0.12, 0.88)})`;
            ctx.lineWidth = l === 0 ? 2.1 : 1.3;
            ctx.stroke();
          }
        } else if (style === "rings") {
          for (let i = 0; i < 6; i++) {
            const col = i % 2 === 0 ? c2 : c1;
            const rx = baseR * (1.18 + i * 0.12 + smoothBass * 0.08);
            const ry = rx * (0.78 + 0.14 * Math.sin(simTime * 0.4 + i));
            const rot = simTime * (0.12 + i * 0.04) * (i % 2 === 0 ? 1 : -1) + i * 0.5;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(rot);
            ctx.strokeStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${gAlpha(Math.max(0.1, 0.46 - i * 0.055), 0.85)})`;
            ctx.lineWidth = i === 0 ? 2.2 : 1.4;
            ctx.beginPath();
            ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        } else if (style === "constellation") {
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
                const alpha = (1 - dist / (baseR * 0.95)) * gAlpha(0.32, 0.65);
                ctx.strokeStyle = `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${alpha})`;
                ctx.lineWidth = 1.0;
                ctx.beginPath();
                ctx.moveTo(pts[i].x, pts[i].y);
                ctx.lineTo(pts[j].x, pts[j].y);
                ctx.stroke();
              }
            }
          }
          for (let i = 0; i < pts.length; i++) {
            const col = i % 3 === 0 ? c2 : c1;
            ctx.fillStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${gAlpha(0.76, 1)})`;
            ctx.beginPath();
            ctx.arc(pts[i].x, pts[i].y, 2.2 + (i % 2) + smoothHigh * 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (style === "horizon") {
          const bars = 56;
          for (let i = 0; i < bars; i++) {
            const a = (i / bars) * Math.PI * 2 + simTime * 0.12;
            let mag = 0.18 + 0.14 * Math.sin(simTime * 2 + i * 0.5);
            if (isPlay && snap) {
              const bin = Math.floor(((i % (bars / 2)) / (bars / 2)) * (snap.freqData.length * 0.35));
              mag = Math.max(0.08, snap.freqData[bin] / 255);
            }
            const inner = baseR * 1.12;
            const len = mag * baseR * 0.58;
            ctx.strokeStyle = `rgba(${i % 2 === 0 ? c2[0] : c1[0]}, ${i % 2 === 0 ? c2[1] : c1[1]}, ${i % 2 === 0 ? c2[2] : c1[2]}, ${gAlpha(0.36 + mag * 0.6, 0.92)})`;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
            ctx.lineTo(cx + Math.cos(a) * (inner + len), cy + Math.sin(a) * (inner + len));
            ctx.stroke();
          }
        } else if (style === "lotus") {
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
              ctx.fillStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${gAlpha(0.16 - layer * 0.03, 0.34)})`;
              ctx.fill();
              ctx.strokeStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${gAlpha(0.48 - layer * 0.1, 0.85)})`;
              ctx.lineWidth = 1.25;
              ctx.stroke();
              ctx.restore();
            }
          }
        } else if (style === "aurora-ribbon") {
          for (let rIdx = 0; rIdx < 3; rIdx++) {
            const col = rIdx === 0 ? c1 : rIdx === 1 ? c2 : c3;
            ctx.beginPath();
            const pts = 110;
            for (let s = 0; s <= pts; s++) {
              const a = (s / pts) * Math.PI * 2;
              const rad =
                baseR * (1.28 + rIdx * 0.16) +
                Math.sin(a * 4 + simTime * (1.1 + rIdx * 0.22) + rIdx * 2) * (12 + smoothMid * 16) +
                Math.cos(a * 2 - simTime * 0.6 + rIdx) * 8;
              const px = cx + Math.cos(a) * rad;
              const py = cy + Math.sin(a) * rad;
              if (s === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.strokeStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${gAlpha(0.56 - rIdx * 0.1, 0.9)})`;
            ctx.lineWidth = 3.2 - rIdx * 0.7;
            ctx.stroke();
          }
        } else if (style === "prism-bloom") {
          const sides = 6;
          for (let layer = 0; layer < 4; layer++) {
            const col = layer % 3 === 0 ? c2 : layer % 3 === 1 ? c1 : c3;
            const r = baseR * (1.2 + layer * 0.18 + smoothBass * 0.09);
            const rot = simTime * (layer % 2 === 0 ? 0.22 : -0.18) + layer * 0.45;
            ctx.beginPath();
            for (let s = 0; s <= sides; s++) {
              const a = rot + (s / sides) * Math.PI * 2;
              const px = cx + Math.cos(a) * r;
              const py = cy + Math.sin(a) * r;
              if (s === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fillStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${gAlpha(0.1 - layer * 0.015, 0.26)})`;
            ctx.fill();
            ctx.strokeStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${gAlpha(0.58 - layer * 0.08, 0.9)})`;
            ctx.lineWidth = 1.6;
            ctx.stroke();
          }
        } else if (style === "solar-flare") {
          const wisps = 16;
          for (let i = 0; i < wisps; i++) {
            const col = i % 2 === 0 ? c2 : c1;
            const a = (i / wisps) * Math.PI * 2 + simTime * 0.25;
            const reach = baseR * (1.42 + 0.28 * Math.sin(simTime * 1.9 + i * 1.3) + smoothBass * 0.22);
            const spread = 0.14;
            const grad = ctx.createRadialGradient(cx, cy, baseR * 0.9, cx, cy, reach);
            grad.addColorStop(0, `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${gAlpha(0.42, 0.8)})`);
            grad.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a - spread) * baseR * 0.98, cy + Math.sin(a - spread) * baseR * 0.98);
            ctx.quadraticCurveTo(cx + Math.cos(a) * reach * 1.12, cy + Math.sin(a) * reach * 1.12, cx + Math.cos(a + spread) * baseR * 0.98, cy + Math.sin(a + spread) * baseR * 0.98);
            ctx.closePath();
            ctx.fill();
          }
          ctx.strokeStyle = `rgba(${c3[0]}, ${c3[1]}, ${c3[2]}, ${gAlpha(0.62, 0.92)})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(cx, cy, baseR * 1.12, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          // Minimal Core
          const r = baseR * (1.14 + smoothEnergy * 0.08);
          ctx.strokeStyle = `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${gAlpha(0.32, 0.65)})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
        }

        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          const age = (now - rp.bornAt) * 0.001;
          if (age > 2.4) {
            ripples.splice(i, 1);
            continue;
          }
          const t = age / 2.4;
          const r = baseR * (1.05 + t * 1.1);
          const alpha = (1 - t) * (1 - t) * gAlpha(0.45 * rp.strength, 0.72);
          ctx.strokeStyle = `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${alpha})`;
          ctx.lineWidth = 1.9 * (1 - t * 0.6);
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
