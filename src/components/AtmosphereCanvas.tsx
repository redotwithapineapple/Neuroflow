import { useEffect, useRef } from "react";
import { audioEngine } from "../audio/engine";
import type { AtmosphereSceneId, MotionLevel } from "../audio/types";

interface AtmosphereCanvasProps {
  scene: AtmosphereSceneId;
  palette: [[number, number, number], [number, number, number], [number, number, number]];
  bgBase: string;
  isPlaying: boolean;
  brightness: number;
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

export function AtmosphereCanvas({
  scene,
  palette,
  bgBase,
  isPlaying,
  brightness,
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
  const motionRef = useRef(motionIntensity);

  sceneRef.current = scene;
  targetPaletteRef.current = palette;
  bgRef.current = bgBase;
  playingRef.current = isPlaying;
  brightRef.current = brightness;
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

    // Smooth interpolated RGB palette (1.4s crossfade — never snaps!)
    const curPal: [[number, number, number], [number, number, number], [number, number, number]] = [
      [...palette[0]] as [number, number, number],
      [...palette[1]] as [number, number, number],
      [...palette[2]] as [number, number, number]
    ];

    // Pre-allocated particles for rain streaks, embers, stars, and mist pollen
    const raindrops = Array.from({ length: 78 }, () => ({
      x: Math.random(),
      y: Math.random(),
      len: 18 + Math.random() * 44,
      speed: 0.45 + Math.random() * 0.65,
      alpha: 0.1 + Math.random() * 0.25
    }));
    const bokeh = Array.from({ length: 14 }, () => ({
      x: Math.random(),
      y: 0.15 + Math.random() * 0.72,
      r: 28 + Math.random() * 72,
      speed: 0.008 + Math.random() * 0.015,
      phase: Math.random() * Math.PI * 2,
      colIdx: Math.floor(Math.random() * 3)
    }));
    const embers = Array.from({ length: 68 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.2 + Math.random() * 2.8,
      speed: 0.035 + Math.random() * 0.08,
      drift: Math.random() * Math.PI * 2,
      alpha: 0.22 + Math.random() * 0.52
    }));
    const stars = Array.from({ length: 110 }, () => ({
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

        // Smooth palette crossfade
        const fadeStep = Math.min(1, dt * 1.6);
        const target = targetPaletteRef.current;
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 3; j++) {
            curPal[i][j] = lerp(curPal[i][j], target[i][j], fadeStep);
          }
        }
        const [c1, c2, c3] = curPal.map((c) => [Math.round(c[0]), Math.round(c[1]), Math.round(c[2])]);

        const activeScene = sceneRef.current;

        if (activeScene === "oled-black") {
          ctx.fillStyle = "#000000";
          ctx.fillRect(0, 0, width, height);
          const g = ctx.createRadialGradient(width * 0.5, height * 0.48, 0, width * 0.5, height * 0.48, Math.max(width, height) * 0.35);
          g.addColorStop(0, `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, ${0.07 * bright})`);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, width, height);
        } else {
          // Base obsidian gradient
          ctx.fillStyle = bgRef.current;
          ctx.fillRect(0, 0, width, height);

          if (activeScene === "aurora") {
            ctx.globalCompositeOperation = "screen";
            for (let b = 0; b < 3; b++) {
              const col = b === 0 ? c1 : b === 1 ? c2 : c3;
              const yBase = height * (0.28 + b * 0.22);
              const amp = height * (0.09 + bass * 0.06);
              ctx.beginPath();
              ctx.moveTo(0, height);
              for (let x = 0; x <= width; x += 28) {
                const wave =
                  Math.sin(x * 0.003 + simTime * (0.38 + b * 0.12) + b * 1.6) * amp +
                  Math.cos(x * 0.0055 - simTime * 0.24 + b) * (amp * 0.45);
                ctx.lineTo(x, yBase + wave);
              }
              ctx.lineTo(width, height);
              ctx.closePath();
              const grad = ctx.createLinearGradient(0, yBase - amp, 0, yBase + height * 0.38);
              grad.addColorStop(0, `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${(0.19 + notePulse * 0.08) * bright})`);
              grad.addColorStop(0.55, `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${0.08 * bright})`);
              grad.addColorStop(1, "rgba(0,0,0,0)");
              ctx.fillStyle = grad;
              ctx.fill();
            }
            ctx.globalCompositeOperation = "source-over";
          } else if (activeScene === "rain-glass") {
            // Soft warm/cool out-of-focus bokeh streetlights behind frosted glass
            ctx.globalCompositeOperation = "screen";
            for (const bk of bokeh) {
              const col = bk.colIdx === 0 ? c1 : bk.colIdx === 1 ? c2 : c3;
              const bx = bk.x * width + Math.sin(simTime * bk.speed * 18 + bk.phase) * 24;
              const by = bk.y * height + Math.cos(simTime * bk.speed * 14 + bk.phase) * 14;
              const r = bk.r * (1 + bass * 0.12);
              const g = ctx.createRadialGradient(bx, by, 0, bx, by, r);
              g.addColorStop(0, `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${0.22 * bright})`);
              g.addColorStop(0.65, `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${0.06 * bright})`);
              g.addColorStop(1, "rgba(0,0,0,0)");
              ctx.fillStyle = g;
              ctx.beginPath();
              ctx.arc(bx, by, r, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.globalCompositeOperation = "source-over";

            // Delicate angled rain streaks
            ctx.lineWidth = 1;
            for (const rd of raindrops) {
              rd.y += rd.speed * dt * (0.55 + motionMult * 0.65);
              rd.x -= rd.speed * dt * 0.08 * motionMult;
              if (rd.y > 1.1) {
                rd.y = -0.1;
                rd.x = Math.random() * 1.15;
              }
              const sx = rd.x * width;
              const sy = rd.y * height;
              ctx.strokeStyle = `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${rd.alpha * bright})`;
              ctx.beginPath();
              ctx.moveTo(sx, sy);
              ctx.lineTo(sx - rd.len * 0.14, sy + rd.len);
              ctx.stroke();
            }
          } else if (activeScene === "embers") {
            ctx.globalCompositeOperation = "screen";
            const glow = ctx.createRadialGradient(width * 0.5, height * 0.92, 0, width * 0.5, height * 0.92, Math.max(width, height) * 0.68);
            glow.addColorStop(0, `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, ${(0.28 + bass * 0.12) * bright})`);
            glow.addColorStop(0.5, `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${0.1 * bright})`);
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
              ctx.fillStyle = `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${em.alpha * flicker * bright})`;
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
              const nr = Math.max(width, height) * (0.46 + mid * 0.08);
              const ng = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr);
              ng.addColorStop(0, `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${(0.22 + notePulse * 0.08) * bright})`);
              ng.addColorStop(1, "rgba(0,0,0,0)");
              ctx.fillStyle = ng;
              ctx.fillRect(0, 0, width, height);
            }
            for (const st of stars) {
              st.x = (st.x + dt * 0.004 * st.depth * motionMult + 1) % 1;
              const tw = 0.45 + 0.55 * Math.sin(simTime * 1.8 + st.phase);
              ctx.fillStyle = `rgba(240, 249, 255, ${tw * (0.28 + st.depth * 0.48) * bright})`;
              ctx.beginPath();
              ctx.arc(st.x * width, st.y * height, st.r * (0.9 + notePulse * 0.3), 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.globalCompositeOperation = "source-over";
          } else if (activeScene === "caustics") {
            ctx.globalCompositeOperation = "screen";
            const cx = width * 0.5;
            const cy = height * 0.48;
            const baseR = Math.max(width, height) * 0.62;
            const waterBg = ctx.createRadialGradient(cx, cy, 0, cx, cy, baseR);
            waterBg.addColorStop(0, `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${0.18 * bright})`);
            waterBg.addColorStop(0.55, `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, ${0.12 * bright})`);
            waterBg.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = waterBg;
            ctx.fillRect(0, 0, width, height);

            for (let i = 0; i < 6; i++) {
              const phase = ((simTime * 0.14 + i / 6) % 1);
              const r = phase * baseR * 0.85;
              const alpha = (1 - phase) * 0.18 * bright * (1 + bass * 0.3);
              ctx.strokeStyle = `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${alpha})`;
              ctx.lineWidth = 1.6;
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
              grad.addColorStop(0, `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${(0.12 + mid * 0.06) * bright})`);
              grad.addColorStop(0.55, `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, ${0.06 * bright})`);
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
              ctx.fillStyle = `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${em.alpha * 0.55 * bright})`;
              ctx.beginPath();
              ctx.arc(em.x * width, em.y * height, em.r * 0.9, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.globalCompositeOperation = "source-over";
          } else {
            // Soft Gradient Drift
            ctx.globalCompositeOperation = "screen";
            const orbs = [
              { x: width * (0.28 + Math.sin(simTime * 0.35) * 0.14), y: height * (0.3 + Math.cos(simTime * 0.28) * 0.1), r: Math.max(width, height) * 0.56, c: c1, a: 0.26 },
              { x: width * (0.74 + Math.cos(simTime * 0.3) * 0.12), y: height * (0.64 + Math.sin(simTime * 0.24) * 0.12), r: Math.max(width, height) * 0.52, c: c2, a: 0.22 },
              { x: width * (0.5 + Math.sin(simTime * 0.22 + 2) * 0.16), y: height * (0.5 + Math.cos(simTime * 0.26 + 1) * 0.14), r: Math.max(width, height) * 0.45, c: c3, a: 0.18 }
            ];
            for (const o of orbs) {
              const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r * (1 + bass * 0.08));
              g.addColorStop(0, `rgba(${o.c[0]}, ${o.c[1]}, ${o.c[2]}, ${o.a * bright})`);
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
