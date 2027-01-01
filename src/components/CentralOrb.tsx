import { useEffect, useRef, type MutableRefObject } from "react";
import { Pause, Play } from "lucide-react";
import { audioEngine } from "../audio/engine";
import type { BreathingLiveState, MotionLevel, OrbStyleId, ThemeLightingRig } from "../audio/types";
import { hexToRgb, lerpRgb, rgba, type RgbTuple } from "../lib/colorHarmony";
import { seeded } from "../lib/scenePrimitives";

interface CentralOrbProps {
  isPlaying: boolean;
  lighting: ThemeLightingRig;
  beatHz: number;
  orbStyle: OrbStyleId;
  orbSize: number;
  glowIntensity: number;
  orbTextBloom: number;
  vibrancyBoost: number;
  noteRipples: boolean;
  motionIntensity: MotionLevel;
  timerProgress: number | null; // 0..1 for countdown/pomodoro/journey, null for infinite
  timerReadout: string;
  breathingRef: MutableRefObject<BreathingLiveState>;
  onTogglePlay: () => void;
}

const MOTION_SCALE: Record<MotionLevel, number> = {
  still: 0.14,
  gentle: 0.58,
  balanced: 1.0,
  vivid: 1.5
};

interface RippleSlot {
  active: boolean;
  bornAt: number;
  strength: number;
}

// Precomputed 96 angles for allocation-free plasma petal rendering
const PETAL_PTS = 96;
const PETAL_ANGLES = Float32Array.from({ length: PETAL_PTS }, (_, i) => (i / PETAL_PTS) * Math.PI * 2);
const PETAL_LOBES = [5, 6, 4, 7, 5, 6];

export function CentralOrb({
  isPlaying,
  lighting,
  beatHz,
  orbStyle,
  orbSize,
  glowIntensity,
  orbTextBloom,
  vibrancyBoost,
  noteRipples,
  motionIntensity,
  timerProgress,
  timerReadout,
  breathingRef,
  onTogglePlay
}: CentralOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);

  const playingRef = useRef(isPlaying);
  const targetTriadRef = useRef<[RgbTuple, RgbTuple, RgbTuple, RgbTuple, RgbTuple]>([
    hexToRgb(lighting.orbCore),
    hexToRgb(lighting.orbMid),
    hexToRgb(lighting.orbEdge),
    hexToRgb(lighting.bgBase),
    hexToRgb(lighting.rimGlow)
  ]);
  const beatRef = useRef(beatHz);
  const styleRef = useRef(orbStyle);
  const glowRef = useRef(glowIntensity);
  const bloomRef = useRef(orbTextBloom);
  const boostRef = useRef(vibrancyBoost);
  const rippleOptRef = useRef(noteRipples);
  const motionRef = useRef(motionIntensity);
  const progressRef = useRef(timerProgress);

  playingRef.current = isPlaying;
  targetTriadRef.current = [
    hexToRgb(lighting.orbCore),
    hexToRgb(lighting.orbMid),
    hexToRgb(lighting.orbEdge),
    hexToRgb(lighting.bgBase),
    hexToRgb(lighting.rimGlow)
  ];
  beatRef.current = beatHz;
  styleRef.current = orbStyle;
  glowRef.current = glowIntensity;
  bloomRef.current = orbTextBloom;
  boostRef.current = vibrancyBoost;
  rippleOptRef.current = noteRipples;
  motionRef.current = motionIntensity;
  progressRef.current = timerProgress;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let size = 460;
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

    const curColors: [RgbTuple, RgbTuple, RgbTuple, RgbTuple, RgbTuple] = [
      [...targetTriadRef.current[0]] as RgbTuple,
      [...targetTriadRef.current[1]] as RgbTuple,
      [...targetTriadRef.current[2]] as RgbTuple,
      [...targetTriadRef.current[3]] as RgbTuple,
      [...targetTriadRef.current[4]] as RgbTuple
    ];

    // Pre-allocated 6-slot ripple ring buffer
    const ripples: RippleSlot[] = Array.from({ length: 6 }, () => ({ active: false, bornAt: 0, strength: 0 }));
    let rippleWrite = 0;

    // Pre-allocated 56 deterministic halo sparks (R * 0.88–2.15)
    const rng = seeded(4411);
    const sparks = Array.from({ length: 56 }, (_, i) => ({
      angle: rng() * Math.PI * 2,
      radiusMult: 0.88 + rng() * 1.24,
      speed: (rng() > 0.5 ? 1 : -1) * (0.04 + rng() * 0.08),
      size: 0.9 + rng() * 2.1,
      phase: i * 0.77 + rng() * 2
    }));

    // Pre-allocated constellation nodes
    const starNodes = Array.from({ length: 24 }, (_, i) => ({
      angle: (i / 24) * Math.PI * 2,
      radiusMult: 0.94 + (i % 3) * 0.24,
      speed: 0.14 + (i % 5) * 0.04,
      phase: i * 1.1
    }));

    // Reusable scratch coordinate arrays for petal sheets (zero GC per frame)
    const pxArr = new Float32Array(PETAL_PTS);
    const pyArr = new Float32Array(PETAL_PTS);

    const spawnRipple = (now: number, strength: number) => {
      ripples[rippleWrite].active = true;
      ripples[rippleWrite].bornAt = now;
      ripples[rippleWrite].strength = strength;
      rippleWrite = (rippleWrite + 1) % ripples.length;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = Math.max(220, Math.floor(Math.min(rect.width || 460, rect.height || 460)));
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
        const mScale = prefersReduced ? 0 : MOTION_SCALE[motionRef.current];
        simTime += dt * mScale * (playingRef.current ? 1.18 : 0.72);

        const snap = audioEngine.getAnalyzerSnapshot();
        const isPlay = playingRef.current;

        smoothEnergy += ((isPlay && snap ? snap.energy : 0.08) - smoothEnergy) * 0.1;
        smoothBass += ((isPlay && snap ? snap.bass : 0.06) - smoothBass) * 0.12;
        smoothMid += ((isPlay && snap ? snap.mid : 0.05) - smoothMid) * 0.14;
        smoothHigh += ((isPlay && snap ? snap.high : 0.04) - smoothHigh) * 0.16;

        // Smooth 3-stop triad + shadow + rim color interpolation
        const fStep = prefersReduced ? 1 : Math.min(1, dt * 3.8);
        const tgt = targetTriadRef.current;
        for (let i = 0; i < 5; i++) {
          curColors[i][0] += (tgt[i][0] - curColors[i][0]) * fStep;
          curColors[i][1] += (tgt[i][1] - curColors[i][1]) * fStep;
          curColors[i][2] += (tgt[i][2] - curColors[i][2]) * fStep;
        }
        const [orbCore, orbMid, orbEdge, bgBase, rimGlow] = curColors;

        if (rippleOptRef.current && !prefersReduced && snap && snap.notePulseTime > lastNoteTime) {
          lastNoteTime = snap.notePulseTime;
          if (isPlay) spawnRipple(now, Math.max(0.38, snap.notePulseIntensity));
        }
        const breath = breathingRef.current;
        if (breath.active && breath.phase !== lastBreathPhase) {
          lastBreathPhase = breath.phase;
          if (rippleOptRef.current && !prefersReduced) spawnRipple(now, 0.75);
        } else if (!breath.active) {
          lastBreathPhase = "";
        }

        const targetBreath = prefersReduced
          ? 1
          : breath.active
            ? breath.scale
            : 1 + Math.sin(simTime * 0.92) * (isPlay ? 0.032 : 0.02);
        smoothBreath += (targetBreath - smoothBreath) * 0.1;

        const nextLabel = breath.active ? breath.label : isPlay ? "Pause" : "Play";
        if (labelRef.current && nextLabel !== lastLabel) {
          labelRef.current.textContent = nextLabel;
          lastLabel = nextLabel;
        }

        const cx = size * 0.5;
        const cy = size * 0.5;
        const R = size * 0.215 * smoothBreath;
        const glow = glowRef.current * boostRef.current * bloomRef.current * 0.76;
        const gAlpha = (base: number, max = 0.95) => Math.min(max, Math.max(0, base * glow));
        const amEnv = isPlay && snap ? snap.amEnvelope : 1.0;

        ctx.clearRect(0, 0, size, size);

        // ==================== LAYER 1 — AMBIENT ROOM-SPILL HALO ====================
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const spillR = R * (2.42 + smoothBass * 0.25 + (amEnv - 0.9) * 0.12);
        const halo = ctx.createRadialGradient(cx, cy, R * 0.15, cx, cy, spillR);
        halo.addColorStop(0, rgba(orbCore, gAlpha(isPlay ? 0.42 : 0.3, 0.72)));
        halo.addColorStop(0.32, rgba(orbMid, gAlpha(isPlay ? 0.28 : 0.2, 0.52)));
        halo.addColorStop(0.65, rgba(orbEdge, gAlpha(isPlay ? 0.14 : 0.09, 0.32)));
        halo.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, spillR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // ==================== LAYER 2 — OUTER ORBITAL RINGS & 56 HALO SPARKS ====================
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        for (let rIdx = 0; rIdx < 2; rIdx++) {
          const rx = R * (rIdx === 0 ? 1.18 : 1.32);
          const ry = rx * (rIdx === 0 ? 0.88 : 0.94);
          const rot = simTime * (rIdx === 0 ? 0.16 : -0.11) + rIdx * 1.1;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(rot);
          ctx.strokeStyle = rgba(rIdx === 0 ? orbCore : orbEdge, gAlpha(0.28, 0.55));
          ctx.lineWidth = rIdx === 0 ? 1.25 : 0.95;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        // 56 pre-allocated twinkling halo sparks
        const noteBoost = isPlay && snap ? snap.notePulseIntensity * 0.45 : 0;
        for (let i = 0; i < sparks.length; i++) {
          const sp = sparks[i];
          const a = sp.angle + simTime * sp.speed;
          const sr = R * (sp.radiusMult + smoothHigh * 0.12);
          const sx = cx + Math.cos(a) * sr;
          const sy = cy + Math.sin(a) * sr;
          const tw = prefersReduced ? 0.65 : 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(simTime * 2.1 + sp.phase), 2);
          const col = i % 3 === 0 ? orbCore : i % 3 === 1 ? orbMid : orbEdge;
          ctx.fillStyle = rgba(col, gAlpha((0.35 + noteBoost) * tw, 0.92));
          ctx.beginPath();
          ctx.arc(sx, sy, sp.size * (0.85 + smoothHigh * 0.4), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // ==================== LAYER 3 — VOLUMETRIC PLASMA SHELL (9 STYLES) ====================
        const style = styleRef.current;
        ctx.save();
        ctx.globalCompositeOperation = "screen";

        if (style === "liquid") {
          // 6 overlapping sinusoidal plasma petal sheets with smooth quadratic midpoints & dual-pass rim glow
          for (let l = 5; l >= 0; l--) {
            const col = l % 3 === 0 ? orbCore : l % 3 === 1 ? orbMid : orbEdge;
            const lobes = PETAL_LOBES[l];
            const layerR = R * (0.94 + l * 0.055 + smoothBass * 0.08);
            const speed = (l % 2 === 0 ? 1 : -1) * (0.55 + l * 0.14);
            const wobAmp = (4.5 + l * 1.4) + smoothMid * 9 + smoothHigh * 4;

            for (let s = 0; s < PETAL_PTS; s++) {
              const a = PETAL_ANGLES[s];
              const w1 = Math.sin(a * lobes + simTime * speed + l * 1.15);
              const w2 = Math.cos(a * (lobes - 2) - simTime * speed * 0.65 + l * 0.7);
              const rad = layerR + (w1 * 0.68 + w2 * 0.32) * wobAmp;
              pxArr[s] = cx + Math.cos(a) * rad;
              pyArr[s] = cy + Math.sin(a) * rad;
            }

            ctx.beginPath();
            const lastX = (pxArr[PETAL_PTS - 1] + pxArr[0]) * 0.5;
            const lastY = (pyArr[PETAL_PTS - 1] + pyArr[0]) * 0.5;
            ctx.moveTo(lastX, lastY);
            for (let s = 0; s < PETAL_PTS; s++) {
              const next = (s + 1) % PETAL_PTS;
              const mx = (pxArr[s] + pxArr[next]) * 0.5;
              const my = (pyArr[s] + pyArr[next]) * 0.5;
              ctx.quadraticCurveTo(pxArr[s], pyArr[s], mx, my);
            }
            ctx.closePath();

            ctx.fillStyle = rgba(col, gAlpha(0.11 - l * 0.01, 0.24));
            ctx.fill();
            // Dual-pass rim glow
            ctx.strokeStyle = rgba(col, gAlpha(0.2 - l * 0.018, 0.36));
            ctx.lineWidth = 4.2;
            ctx.stroke();
            ctx.strokeStyle = rgba(lerpRgb(col, [255, 255, 255], l === 0 ? 0.42 : 0.16), gAlpha(0.62 - l * 0.06, 0.92));
            ctx.lineWidth = l === 0 ? 1.85 : 1.15;
            ctx.stroke();
          }
        } else if (style === "rings") {
          for (let i = 0; i < 6; i++) {
            const col = i % 3 === 0 ? orbCore : i % 3 === 1 ? orbMid : orbEdge;
            const rx = R * (0.96 + i * 0.095 + smoothBass * 0.08);
            const ry = rx * (0.76 + 0.16 * Math.sin(simTime * 0.42 + i));
            const rot = simTime * (0.14 + i * 0.04) * (i % 2 === 0 ? 1 : -1) + i * 0.52;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(rot);
            ctx.strokeStyle = rgba(col, gAlpha(0.55 - i * 0.06, 0.88));
            ctx.lineWidth = i === 0 ? 2.2 : 1.3;
            ctx.beginPath();
            ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        } else if (style === "constellation") {
          const pts: Array<{ x: number; y: number }> = [];
          for (const n of starNodes) {
            const a = n.angle + simTime * n.speed;
            const r = R * (n.radiusMult + 0.08 + Math.sin(simTime + n.phase) * 0.06 + smoothMid * 0.12);
            pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
          }
          for (let i = 0; i < pts.length; i++) {
            for (let j = i + 1; j < pts.length; j++) {
              const dist = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
              if (dist < R * 0.92) {
                ctx.strokeStyle = rgba(orbMid, (1 - dist / (R * 0.92)) * gAlpha(0.36, 0.68));
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(pts[i].x, pts[i].y);
                ctx.lineTo(pts[j].x, pts[j].y);
                ctx.stroke();
              }
            }
          }
          for (let i = 0; i < pts.length; i++) {
            const col = i % 3 === 0 ? orbCore : i % 3 === 1 ? orbMid : orbEdge;
            ctx.fillStyle = rgba(col, gAlpha(0.84, 1));
            ctx.beginPath();
            ctx.arc(pts[i].x, pts[i].y, 2.2 + (i % 2) + smoothHigh * 2.1, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (style === "horizon") {
          const bars = 60;
          for (let i = 0; i < bars; i++) {
            const a = (i / bars) * Math.PI * 2 + simTime * 0.12;
            let mag = 0.16 + 0.12 * Math.sin(simTime * 2 + i * 0.5);
            if (isPlay && snap) {
              const bin = Math.floor(((i % (bars / 2)) / (bars / 2)) * (snap.freqData.length * 0.35));
              mag = Math.max(0.08, snap.freqData[bin] / 255);
            }
            const inner = R * 0.92;
            const len = mag * R * 0.54;
            const col = i % 3 === 0 ? orbCore : i % 3 === 1 ? orbMid : orbEdge;
            ctx.strokeStyle = rgba(col, gAlpha(0.42 + mag * 0.55, 0.92));
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
            ctx.lineTo(cx + Math.cos(a) * (inner + len), cy + Math.sin(a) * (inner + len));
            ctx.stroke();
          }
        } else if (style === "lotus") {
          const petals = 10;
          for (let layer = 0; layer < 2; layer++) {
            const col = layer === 0 ? orbCore : orbEdge;
            const rotBase = simTime * (layer === 0 ? 0.16 : -0.11);
            const petalLen = R * (1.28 + layer * 0.18 + smoothMid * 0.14);
            for (let p = 0; p < petals; p++) {
              const a = rotBase + (p / petals) * Math.PI * 2;
              ctx.save();
              ctx.translate(cx, cy);
              ctx.rotate(a);
              ctx.beginPath();
              ctx.moveTo(0, -R * 0.58);
              ctx.quadraticCurveTo(R * 0.32, -petalLen * 0.72, 0, -petalLen);
              ctx.quadraticCurveTo(-R * 0.32, -petalLen * 0.72, 0, -R * 0.58);
              ctx.fillStyle = rgba(layer === 0 ? orbMid : orbEdge, gAlpha(0.16, 0.32));
              ctx.fill();
              ctx.strokeStyle = rgba(col, gAlpha(0.56 - layer * 0.1, 0.88));
              ctx.lineWidth = 1.3;
              ctx.stroke();
              ctx.restore();
            }
          }
        } else if (style === "aurora-ribbon") {
          for (let rIdx = 0; rIdx < 4; rIdx++) {
            const col = rIdx % 3 === 0 ? orbCore : rIdx % 3 === 1 ? orbMid : orbEdge;
            ctx.beginPath();
            for (let s = 0; s <= PETAL_PTS; s++) {
              const a = (s / PETAL_PTS) * Math.PI * 2;
              const rad =
                R * (1.02 + rIdx * 0.11) +
                Math.sin(a * 4 + simTime * (1.0 + rIdx * 0.2) + rIdx * 1.8) * (10 + smoothMid * 14) +
                Math.cos(a * 2 - simTime * 0.55 + rIdx) * 6;
              const px = cx + Math.cos(a) * rad;
              const py = cy + Math.sin(a) * rad;
              if (s === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.strokeStyle = rgba(col, gAlpha(0.58 - rIdx * 0.08, 0.9));
            ctx.lineWidth = 3.0 - rIdx * 0.55;
            ctx.stroke();
          }
        } else if (style === "prism-bloom") {
          const sides = 6;
          for (let layer = 0; layer < 4; layer++) {
            const col = layer % 3 === 0 ? orbCore : layer % 3 === 1 ? orbMid : orbEdge;
            const r = R * (1.0 + layer * 0.15 + smoothBass * 0.09);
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
            ctx.fillStyle = rgba(col, gAlpha(0.1 - layer * 0.015, 0.24));
            ctx.fill();
            ctx.strokeStyle = rgba(col, gAlpha(0.62 - layer * 0.08, 0.9));
            ctx.lineWidth = 1.6;
            ctx.stroke();
          }
        } else if (style === "solar-flare") {
          const wisps = 16;
          for (let i = 0; i < wisps; i++) {
            const col = i % 3 === 0 ? orbCore : i % 3 === 1 ? orbMid : orbEdge;
            const a = (i / wisps) * Math.PI * 2 + simTime * 0.24;
            const reach = R * (1.28 + 0.24 * Math.sin(simTime * 1.9 + i * 1.3) + smoothBass * 0.2);
            const spread = 0.15;
            const grad = ctx.createRadialGradient(cx, cy, R * 0.72, cx, cy, reach);
            grad.addColorStop(0, rgba(col, gAlpha(0.46, 0.82)));
            grad.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a - spread) * R * 0.85, cy + Math.sin(a - spread) * R * 0.85);
            ctx.quadraticCurveTo(cx + Math.cos(a) * reach * 1.08, cy + Math.sin(a) * reach * 1.08, cx + Math.cos(a + spread) * R * 0.85, cy + Math.sin(a + spread) * R * 0.85);
            ctx.closePath();
            ctx.fill();
          }
          ctx.strokeStyle = rgba(orbCore, gAlpha(0.64, 0.92));
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(cx, cy, R * 0.98, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          // Minimal Core
          ctx.strokeStyle = rgba(orbCore, gAlpha(0.36, 0.68));
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cx, cy, R * (0.98 + smoothEnergy * 0.06), 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        // ==================== LAYER 4 — 6-SLOT NOTE & BREATH RIPPLE RING BUFFER ====================
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        for (let i = 0; i < ripples.length; i++) {
          const rp = ripples[i];
          if (!rp.active) continue;
          const age = (now - rp.bornAt) * 0.001;
          if (age > 1.8) {
            rp.active = false;
            continue;
          }
          const t = age / 1.8;
          const rr = R * (0.72 + t * 1.23);
          const alpha = (1 - t) * (1 - t) * gAlpha(0.5 * rp.strength, 0.78);
          ctx.strokeStyle = rgba(orbCore, alpha);
          ctx.lineWidth = 2.0 * (1 - t * 0.6);
          ctx.beginPath();
          ctx.arc(cx, cy, rr, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        // ==================== LAYER 5 — RECESSED SMOKED-GLASS INNER CORE CAVITY ====================
        const rInner = R * 0.56;
        ctx.save();
        const cavity = ctx.createRadialGradient(cx, cy - rInner * 0.25, rInner * 0.08, cx, cy, rInner);
        cavity.addColorStop(0, rgba(lerpRgb(bgBase, orbMid, 0.22), 0.74));
        cavity.addColorStop(0.7, rgba(bgBase, 0.84));
        cavity.addColorStop(1, rgba(lerpRgb(bgBase, [0, 0, 0], 0.45), 0.92));
        ctx.fillStyle = cavity;
        ctx.beginPath();
        ctx.arc(cx, cy, rInner, 0, Math.PI * 2);
        ctx.fill();
        // Crisp 1px glass bevel stroke + subtle top specular arc
        ctx.strokeStyle = rgba(rimGlow, 0.52);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,0.28)";
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.arc(cx, cy, rInner - 1.2, Math.PI * 1.18, Math.PI * 1.82);
        ctx.stroke();
        ctx.restore();

        // ==================== LAYER 6 — INNER LUMINOUS PROGRESS ARC ====================
        const rArc = R * 0.48;
        ctx.save();
        // Subtle track circle
        ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(cx, cy, rArc, 0, Math.PI * 2);
        ctx.stroke();

        // Exact progress for Countdown/Pomodoro/Journey; graceful 145°-195° sweep for Infinite
        const prog = progressRef.current;
        let startA = -Math.PI / 2;
        let endA = startA;
        if (prog !== null && Number.isFinite(prog)) {
          endA = startA + Math.max(0.02, Math.min(1, prog)) * Math.PI * 2;
        } else {
          const sweepDeg = 165 + Math.sin(simTime * 0.55) * 20;
          startA = -Math.PI / 2 + (prefersReduced ? 0 : simTime * 0.24);
          endA = startA + (sweepDeg * Math.PI) / 180;
        }
        ctx.lineCap = "round";
        ctx.globalCompositeOperation = "screen";
        ctx.strokeStyle = rgba(orbMid, 0.46 * Math.min(1.4, bloomRef.current));
        ctx.lineWidth = 7.5;
        ctx.beginPath();
        ctx.arc(cx, cy, rArc, startA, endA);
        ctx.stroke();

        ctx.strokeStyle = rgba(lerpRgb(orbCore, [255, 255, 255], 0.35), 0.94);
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(cx, cy, rArc, startA, endA);
        ctx.stroke();
        ctx.restore();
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
      {/* Layer 7 — Crisp HTML Center Readout Overlay */}
      <button
        type="button"
        className={`orb-button${isPlaying ? " is-playing" : ""}`}
        onClick={onTogglePlay}
        aria-label={isPlaying ? "Pause soundscape" : "Play soundscape"}
        aria-pressed={isPlaying}
        data-hint="Tap to play or pause (Space)"
      >
        {isPlaying ? <Pause size={26} strokeWidth={1.75} /> : <Play size={26} strokeWidth={1.75} style={{ marginLeft: 3 }} />}
        <span ref={labelRef} className="orb-status-label">
          {isPlaying ? "PAUSE" : "PLAY"}
        </span>
        <span className="orb-timer-readout tabular-nums">{timerReadout}</span>
      </button>
    </div>
  );
}
