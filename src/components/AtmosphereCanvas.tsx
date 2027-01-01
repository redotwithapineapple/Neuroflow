import { useEffect, useRef } from "react";
import { audioEngine } from "../audio/engine";
import type { AtmosphereSceneId, MotionLevel } from "../audio/types";

interface AtmosphereCanvasProps {
  scene: AtmosphereSceneId;
  palette: [[number, number, number], [number, number, number], [number, number, number]];
  bgBase: string;
  isPlaying: boolean;
  brightness: number;
  vibrancyBoost: number;
  bgTint: number;
  motionIntensity: MotionLevel;
  backdropUrl: string | null;
  backdropDim: number;
  backdropBlur: number;
  showVignette: boolean;
}

const MOTION_MULT: Record<MotionLevel, number> = {
  still: 0.08,
  gentle: 0.52,
  balanced: 1.0,
  vivid: 1.55
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function hexToRgbSafe(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return [7, 9, 20];
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [Number.isNaN(r) ? 7 : r, Number.isNaN(g) ? 9 : g, Number.isNaN(b) ? 20 : b];
}

export function AtmosphereCanvas({
  scene,
  palette,
  bgBase,
  isPlaying,
  brightness,
  vibrancyBoost,
  bgTint,
  motionIntensity,
  backdropUrl,
  backdropDim,
  backdropBlur,
  showVignette
}: AtmosphereCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef(scene);
  const targetPaletteRef = useRef(palette);
  const bgRef = useRef(bgBase);
  const playingRef = useRef(isPlaying);
  const brightRef = useRef(brightness);
  const boostRef = useRef(vibrancyBoost);
  const tintRef = useRef(bgTint);
  const motionRef = useRef(motionIntensity);

  sceneRef.current = scene;
  targetPaletteRef.current = palette;
  bgRef.current = bgBase;
  playingRef.current = isPlaying;
  brightRef.current = brightness;
  boostRef.current = vibrancyBoost;
  tintRef.current = bgTint;
  motionRef.current = motionIntensity;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let simTime = 0;
    let lastNow = performance.now();

    // Smooth interpolated RGB palette & background (fast ~0.6s crossfade — unmistakably responsive!)
    const curPal: [[number, number, number], [number, number, number], [number, number, number]] = [
      [...palette[0]] as [number, number, number],
      [...palette[1]] as [number, number, number],
      [...palette[2]] as [number, number, number]
    ];
    const curBg: [number, number, number] = [...hexToRgbSafe(bgBase)] as [number, number, number];

    const raindrops = Array.from({ length: 82 }, () => ({
      x: Math.random(),
      y: Math.random(),
      len: 18 + Math.random() * 48,
      speed: 0.45 + Math.random() * 0.65,
      alpha: 0.14 + Math.random() * 0.28
    }));
    const bokeh = Array.from({ length: 14 }, () => ({
      x: Math.random(),
      y: 0.15 + Math.random() * 0.72,
      r: 34 + Math.random() * 82,
      speed: 0.008 + Math.random() * 0.015,
      phase: Math.random() * Math.PI * 2,
      colIdx: Math.floor(Math.random() * 3)
    }));
    const embers = Array.from({ length: 74 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.3 + Math.random() * 2.9,
      speed: 0.035 + Math.random() * 0.08,
      drift: Math.random() * Math.PI * 2,
      alpha: 0.26 + Math.random() * 0.56
    }));
    const stars = Array.from({ length: 112 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.7 + Math.random() * 1.9,
      depth: 0.2 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2
    }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) * 0.001));
      lastNow = now;

      if (!document.hidden) {
        const motionMult = prefersReduced ? 0.15 : MOTION_MULT[motionRef.current];
        const energyBoost = playingRef.current ? 1.15 : 0.65;
        simTime += dt * motionMult * energyBoost;

        const snap = audioEngine.getAnalyzerSnapshot();
        const bass = playingRef.current && snap ? snap.bass : 0.1;
        const mid = playingRef.current && snap ? snap.mid : 0.08;
        const notePulse = playingRef.current && snap ? snap.notePulseIntensity : 0;
        const bright = brightRef.current;
        const boost = boostRef.current;
        const tint = tintRef.current;
        const vAlpha = (base: number, max = 0.85) => Math.min(max, Math.max(0, base * bright * boost));

        // Fast, silky RGB crossfade for palette and background base
        const fadeStep = Math.min(1, dt * 3.4);
        const target = targetPaletteRef.current;
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 3; j++) {
            curPal[i][j] = lerp(curPal[i][j], target[i][j], fadeStep);
          }
        }
        const targetBg = hexToRgbSafe(bgRef.current);
        curBg[0] = lerp(curBg[0], targetBg[0], fadeStep);
        curBg[1] = lerp(curBg[1], targetBg[1], fadeStep);
        curBg[2] = lerp(curBg[2], targetBg[2], fadeStep);

        const [c1, c2, c3] = curPal.map((c) => [Math.round(c[0]), Math.round(c[1]), Math.round(c[2])]);
        const bgR = Math.round(curBg[0]);
        const bgG = Math.round(curBg[1]);
        const bgB = Math.round(curBg[2]);
        const isPureBlackBase = targetBg[0] === 0 && targetBg[1] === 0 && targetBg[2] === 0;

        const activeScene = sceneRef.current;

        if (activeScene === "oled-black") {
          ctx.fillStyle = "#000000";
          ctx.fillRect(0, 0, width, height);
          const g = ctx.createRadialGradient(width * 0.5, height * 0.48, 0, width * 0.5, height * 0.48, Math.max(width, height) * 0.42);
          g.addColorStop(0, `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, ${vAlpha(0.14, 0.34)})`);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, width, height);
        } else {
          // Base theme surface
          ctx.fillStyle = `rgb(${bgR}, ${bgG}, ${bgB})`;
          ctx.fillRect(0, 0, width, height);

          // Rich ambient theme gradient wash so EVERY scene unmistakably carries the selected theme
          const washScale = isPureBlackBase ? tint * 0.58 : tint;
          ctx.globalCompositeOperation = "screen";
          const washA = ctx.createRadialGradient(
            width * 0.22,
            height * 0.18,
            0,
            width * 0.22,
            height * 0.18,
            Math.max(width, height) * 0.72
          );
          washA.addColorStop(0, `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, ${Math.min(0.62, washScale * bright)})`);
          washA.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = washA;
          ctx.fillRect(0, 0, width, height);

          const washB = ctx.createRadialGradient(
            width * 0.82,
            height * 0.82,
            0,
            width * 0.82,
            height * 0.82,
            Math.max(width, height) * 0.68
          );
          washB.addColorStop(0, `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${Math.min(0.54, washScale * 0.82 * bright)})`);
          washB.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = washB;
          ctx.fillRect(0, 0, width, height);

          const washCenter = ctx.createRadialGradient(
            width * 0.5,
            height * 0.48,
            0,
            width * 0.5,
            height * 0.48,
            Math.max(width, height) * 0.48
          );
          washCenter.addColorStop(0, `rgba(${c3[0]}, ${c3[1]}, ${c3[2]}, ${Math.min(0.38, washScale * 0.56 * bright)})`);
          washCenter.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = washCenter;
          ctx.fillRect(0, 0, width, height);
          ctx.globalCompositeOperation = "source-over";

          if (activeScene === "aurora") {
            ctx.globalCompositeOperation = "screen";
            for (let b = 0; b < 3; b++) {
              const col = b === 0 ? c1 : b === 1 ? c2 : c3;
              const yBase = height * (0.26 + b * 0.22);
              const amp = height * (0.095 + bass * 0.06);
              ctx.beginPath();
              ctx.moveTo(0, height);
              for (let x = 0; x <= width + 28; x += 28) {
                const wave =
                  Math.sin(x * 0.003 + simTime * (0.38 + b * 0.12) + b * 1.6) * amp +
                  Math.cos(x * 0.0055 - simTime * 0.24 + b) * (amp * 0.45);
                ctx.lineTo(x, yBase + wave);
              }
              ctx.lineTo(width + 28, height);
              ctx.closePath();
              const grad = ctx.createLinearGradient(0, yBase - amp, 0, yBase + height * 0.42);
              grad.addColorStop(0, `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${vAlpha(0.22 + notePulse * 0.08, 0.56)})`);
              grad.addColorStop(0.55, `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${vAlpha(0.1, 0.28)})`);
              grad.addColorStop(1, "rgba(0,0,0,0)");
              ctx.fillStyle = grad;
              ctx.fill();
            }
            ctx.globalCompositeOperation = "source-over";
          } else if (activeScene === "rain-glass") {
            ctx.globalCompositeOperation = "screen";
            for (const bk of bokeh) {
              const col = bk.colIdx === 0 ? c1 : bk.colIdx === 1 ? c2 : c3;
              const bx = bk.x * width + Math.sin(simTime * bk.speed * 18 + bk.phase) * 24;
              const by = bk.y * height + Math.cos(simTime * bk.speed * 14 + bk.phase) * 14;
              const r = bk.r * (1 + bass * 0.12);
              const g = ctx.createRadialGradient(bx, by, 0, bx, by, r);
              g.addColorStop(0, `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${vAlpha(0.24, 0.58)})`);
              g.addColorStop(0.65, `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${vAlpha(0.08, 0.22)})`);
              g.addColorStop(1, "rgba(0,0,0,0)");
              ctx.fillStyle = g;
              ctx.beginPath();
              ctx.arc(bx, by, r, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.globalCompositeOperation = "source-over";

            ctx.lineWidth = 1.1;
            for (const rd of raindrops) {
              rd.y += rd.speed * dt * (0.55 + motionMult * 0.65);
              rd.x -= rd.speed * dt * 0.08 * motionMult;
              if (rd.y > 1.1) {
                rd.y = -0.1;
                rd.x = Math.random() * 1.15;
              }
              const sx = rd.x * width;
              const sy = rd.y * height;
              ctx.strokeStyle = `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${vAlpha(rd.alpha, 0.68)})`;
              ctx.beginPath();
              ctx.moveTo(sx, sy);
              ctx.lineTo(sx - rd.len * 0.14, sy + rd.len);
              ctx.stroke();
            }
          } else if (activeScene === "embers") {
            ctx.globalCompositeOperation = "screen";
            const glow = ctx.createRadialGradient(width * 0.5, height * 0.92, 0, width * 0.5, height * 0.92, Math.max(width, height) * 0.72);
            glow.addColorStop(0, `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, ${vAlpha(0.32 + bass * 0.12, 0.65)})`);
            glow.addColorStop(0.5, `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${vAlpha(0.14, 0.34)})`);
            glow.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = glow;
            ctx.fillRect(0, 0, width, height);

            for (const em of embers) {
              em.y -= em.speed * dt * (0.55 + motionMult * 0.7);
              em.x += Math.sin(simTime * 0.9 + em.drift) * 0.008 * dt * 20;
              if (em.y < -0.04) {
                em.y = 1.04;
                em.x = Math.random();
              }
              const ex = em.x * width;
              const ey = em.y * height;
              const flicker = 0.65 + 0.35 * Math.sin(simTime * 3.5 + em.drift * 2);
              const r = em.r * (1 + notePulse * 0.6);
              ctx.fillStyle = `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${vAlpha(em.alpha * flicker, 0.92)})`;
              ctx.beginPath();
              ctx.arc(ex, ey, r, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.globalCompositeOperation = "source-over";
          } else if (activeScene === "stardust") {
            ctx.globalCompositeOperation = "screen";
            for (let n = 0; n < 2; n++) {
              const col = n === 0 ? c1 : c3;
              const nx = width * (n === 0 ? 0.32 + Math.sin(simTime * 0.18) * 0.08 : 0.72 + Math.cos(simTime * 0.15) * 0.08);
              const ny = height * (n === 0 ? 0.36 : 0.64);
              const nr = Math.max(width, height) * (0.48 + mid * 0.08);
              const ng = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr);
              ng.addColorStop(0, `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${vAlpha(0.24 + notePulse * 0.08, 0.56)})`);
              ng.addColorStop(1, "rgba(0,0,0,0)");
              ctx.fillStyle = ng;
              ctx.fillRect(0, 0, width, height);
            }
            for (const st of stars) {
              st.x = (st.x + dt * 0.004 * st.depth * motionMult + 1) % 1;
              const tw = 0.45 + 0.55 * Math.sin(simTime * 1.8 + st.phase);
              ctx.fillStyle = `rgba(${Math.round(lerp(245, c2[0], 0.35))}, ${Math.round(lerp(245, c2[1], 0.35))}, ${Math.round(lerp(245, c2[2], 0.35))}, ${Math.min(0.95, tw * (0.3 + st.depth * 0.5) * bright)})`;
              ctx.beginPath();
              ctx.arc(st.x * width, st.y * height, st.r * (0.9 + notePulse * 0.3), 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.globalCompositeOperation = "source-over";
          } else if (activeScene === "caustics") {
            ctx.globalCompositeOperation = "screen";
            const cx = width * 0.5;
            const cy = height * 0.48;
            const baseR = Math.max(width, height) * 0.64;
            const waterBg = ctx.createRadialGradient(cx, cy, 0, cx, cy, baseR);
            waterBg.addColorStop(0, `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${vAlpha(0.22, 0.48)})`);
            waterBg.addColorStop(0.55, `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, ${vAlpha(0.14, 0.34)})`);
            waterBg.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = waterBg;
            ctx.fillRect(0, 0, width, height);

            for (let i = 0; i < 6; i++) {
              const phase = (simTime * 0.14 + i / 6) % 1;
              const r = phase * baseR * 0.85;
              const alpha = (1 - phase) * vAlpha(0.22 * (1 + bass * 0.3), 0.52);
              ctx.strokeStyle = `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${alpha})`;
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.ellipse(cx + Math.sin(simTime * 0.3 + i) * 28, cy + Math.cos(simTime * 0.25 + i) * 18, r, r * 0.68, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
            ctx.globalCompositeOperation = "source-over";
          } else if (activeScene === "forest-mist") {
            ctx.globalCompositeOperation = "screen";
            for (let s = 0; s < 5; s++) {
              const sx = width * (0.1 + s * 0.2 + Math.sin(simTime * 0.2 + s) * 0.04);
              const grad = ctx.createLinearGradient(sx, 0, sx - width * 0.14, height);
              grad.addColorStop(0, `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${vAlpha(0.16 + mid * 0.06, 0.42)})`);
              grad.addColorStop(0.55, `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, ${vAlpha(0.08, 0.22)})`);
              grad.addColorStop(1, "rgba(0,0,0,0)");
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.moveTo(sx - 60, 0);
              ctx.lineTo(sx + 90, 0);
              ctx.lineTo(sx - width * 0.1 + 120, height);
              ctx.lineTo(sx - width * 0.22, height);
              ctx.closePath();
              ctx.fill();
            }
            for (const em of embers.slice(0, 36)) {
              em.y -= em.speed * dt * 0.35;
              em.x += Math.sin(simTime * 0.6 + em.drift) * 0.012 * dt * 16;
              if (em.y < -0.05) em.y = 1.05;
              ctx.fillStyle = `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${vAlpha(em.alpha * 0.62, 0.8)})`;
              ctx.beginPath();
              ctx.arc(em.x * width, em.y * height, em.r * 0.9, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.globalCompositeOperation = "source-over";
          } else if (activeScene === "prism-waves") {
            ctx.globalCompositeOperation = "screen";
            for (let i = 0; i < 6; i++) {
              const col = i % 3 === 0 ? c1 : i % 3 === 1 ? c2 : c3;
              const yMid = height * (0.18 + i * 0.13);
              ctx.beginPath();
              for (let x = 0; x <= width + 22; x += 22) {
                const y =
                  yMid +
                  Math.sin(x * 0.0042 + simTime * (0.55 + i * 0.08) + i * 1.1) * (28 + bass * 24) +
                  Math.cos(x * 0.002 - simTime * 0.3 + i) * 18;
                if (x === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
              }
              ctx.strokeStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${vAlpha(0.28 + notePulse * 0.08, 0.68)})`;
              ctx.lineWidth = 2.6 + (i % 2) * 1.4;
              ctx.stroke();
            }
            ctx.globalCompositeOperation = "source-over";
          } else if (activeScene === "neon-rain") {
            ctx.globalCompositeOperation = "screen";
            ctx.lineWidth = 1.6;
            for (const rd of raindrops) {
              rd.y += rd.speed * dt * (0.65 + motionMult * 0.72);
              rd.x -= rd.speed * dt * 0.2 * motionMult;
              if (rd.y > 1.12 || rd.x < -0.1) {
                rd.y = -0.1;
                rd.x = Math.random() * 1.3;
              }
              const sx = rd.x * width;
              const sy = rd.y * height;
              const col = rd.len > 42 ? c2 : rd.len > 28 ? c1 : c3;
              const g = ctx.createLinearGradient(sx, sy, sx - rd.len * 0.36, sy + rd.len * 1.4);
              g.addColorStop(0, `rgba(${col[0]}, ${col[1]}, ${col[2]}, 0)`);
              g.addColorStop(1, `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${vAlpha(rd.alpha * 1.25, 0.78)})`);
              ctx.strokeStyle = g;
              ctx.beginPath();
              ctx.moveTo(sx, sy);
              ctx.lineTo(sx - rd.len * 0.36, sy + rd.len * 1.4);
              ctx.stroke();
            }
            ctx.globalCompositeOperation = "source-over";
          } else if (activeScene === "solar-veil") {
            ctx.globalCompositeOperation = "screen";
            for (let c = 0; c < 4; c++) {
              const col = c % 3 === 0 ? c1 : c % 3 === 1 ? c2 : c3;
              const ox = width * (0.2 + c * 0.2 + Math.sin(simTime * (0.22 + c * 0.05) + c) * 0.1);
              const oy = height * (0.25 + (c % 2) * 0.42 + Math.cos(simTime * 0.18 + c) * 0.09);
              const r = Math.max(width, height) * (0.44 + bass * 0.08);
              const ng = ctx.createRadialGradient(ox, oy, 0, ox, oy, r);
              ng.addColorStop(0, `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${vAlpha(0.28 + notePulse * 0.08, 0.6)})`);
              ng.addColorStop(0.55, `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${vAlpha(0.11, 0.28)})`);
              ng.addColorStop(1, "rgba(0,0,0,0)");
              ctx.fillStyle = ng;
              ctx.fillRect(0, 0, width, height);
            }
            ctx.globalCompositeOperation = "source-over";
          } else {
            // Soft Gradient Drift
            ctx.globalCompositeOperation = "screen";
            const orbs = [
              { x: width * (0.28 + Math.sin(simTime * 0.35) * 0.14), y: height * (0.3 + Math.cos(simTime * 0.28) * 0.1), r: Math.max(width, height) * 0.58, c: c1, a: 0.28 },
              { x: width * (0.74 + Math.cos(simTime * 0.3) * 0.12), y: height * (0.64 + Math.sin(simTime * 0.24) * 0.12), r: Math.max(width, height) * 0.54, c: c2, a: 0.24 },
              { x: width * (0.5 + Math.sin(simTime * 0.22 + 2) * 0.16), y: height * (0.5 + Math.cos(simTime * 0.26 + 1) * 0.14), r: Math.max(width, height) * 0.48, c: c3, a: 0.2 }
            ];
            for (const o of orbs) {
              const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r * (1 + bass * 0.08));
              g.addColorStop(0, `rgba(${o.c[0]}, ${o.c[1]}, ${o.c[2]}, ${vAlpha(o.a, 0.62)})`);
              g.addColorStop(1, "rgba(0,0,0,0)");
              ctx.fillStyle = g;
              ctx.fillRect(0, 0, width, height);
            }
            ctx.globalCompositeOperation = "source-over";
          }
        }
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div className="atmosphere-stack" aria-hidden="true">
      <canvas ref={canvasRef} className="ambient-canvas" />
      {backdropUrl && (
        <div
          className="custom-backdrop-layer"
          style={{
            backgroundImage: `url(${backdropUrl})`,
            filter: `blur(${backdropBlur}px)`,
            opacity: Math.max(0.05, 1 - backdropDim * 0.72)
          }}
        />
      )}
      {showVignette && <div className="soft-vignette" />}
    </div>
  );
}
