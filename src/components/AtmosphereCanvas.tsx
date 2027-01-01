import { useEffect, useRef } from "react";
import { audioEngine } from "../audio/engine";
import type {
  AtmosphereSceneId,
  BackdropOverlayStrength,
  MotionLevel,
  ParticleContrastMode,
  ThemeLightingRig,
  WorldLightingMode,
  WorldSceneMode
} from "../audio/types";
import { getSceneBlueprint } from "../data/scenes";
import {
  lerpRgb,
  lightingToRgbRig,
  resolveWeatherColors,
  rgba,
  type RgbLightingRig,
  type RgbTuple
} from "../lib/colorHarmony";
import {
  drawCornerVignette,
  drawDistantBokeh,
  drawDustMotes,
  drawGlowDisc,
  drawRainLayer,
  drawSilkDrapery,
  type SceneRenderContext
} from "../lib/scenePrimitives";
import { applyNaturalPalette } from "../lib/worldPalettes";
import { renderWorldScene } from "../lib/worldRenderers";

interface AtmosphereCanvasProps {
  worldId: string;
  worldSceneMode: WorldSceneMode;
  abstractScene: AtmosphereSceneId;
  lighting: ThemeLightingRig;
  particleContrast: ParticleContrastMode;
  worldLighting: WorldLightingMode;
  horizonWaves: boolean;
  orbTextBloom: number;
  sceneParallax: boolean;
  parallaxStrength: number;
  isPlaying: boolean;
  brightness: number;
  vibrancyBoost: number;
  motionIntensity: MotionLevel;
  backdropUrl: string | null;
  backdropDim: number;
  backdropBlur: number;
  backdropOverlayStrength: BackdropOverlayStrength;
  showVignette: boolean;
}

const MOTION_MULT: Record<MotionLevel, number> = {
  still: 0.08,
  gentle: 0.52,
  balanced: 1.0,
  vivid: 1.55
};

const OVERLAY_MULT: Record<BackdropOverlayStrength, number> = {
  subtle: 0.6,
  balanced: 1.0,
  vivid: 1.35
};

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function lerpRigInPlace(cur: RgbLightingRig, target: RgbLightingRig, step: number): void {
  const keys = Object.keys(cur) as Array<keyof RgbLightingRig>;
  for (const k of keys) {
    cur[k][0] += (target[k][0] - cur[k][0]) * step;
    cur[k][1] += (target[k][1] - cur[k][1]) * step;
    cur[k][2] += (target[k][2] - cur[k][2]) * step;
  }
}

export function AtmosphereCanvas({
  worldId,
  worldSceneMode,
  abstractScene,
  lighting,
  particleContrast,
  worldLighting,
  horizonWaves,
  orbTextBloom,
  sceneParallax,
  parallaxStrength,
  isPlaying,
  brightness,
  vibrancyBoost,
  motionIntensity,
  backdropUrl,
  backdropDim,
  backdropBlur,
  backdropOverlayStrength,
  showVignette
}: AtmosphereCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldIdRef = useRef(worldId);
  const sceneModeRef = useRef(worldSceneMode);
  const abstractSceneRef = useRef(abstractScene);
  const targetRigRef = useRef<RgbLightingRig>(lightingToRgbRig(lighting));
  const contrastRef = useRef(particleContrast);
  const worldLightingRef = useRef(worldLighting);
  const horizonWavesRef = useRef(horizonWaves);
  const bloomRef = useRef(orbTextBloom);
  const parallaxEnabledRef = useRef(sceneParallax);
  const parallaxStrengthRef = useRef(parallaxStrength);
  const playingRef = useRef(isPlaying);
  const brightRef = useRef(brightness);
  const boostRef = useRef(vibrancyBoost);
  const motionRef = useRef(motionIntensity);
  const hasBackdropRef = useRef(Boolean(backdropUrl));
  const overlayStrengthRef = useRef(backdropOverlayStrength);
  const vignetteRef = useRef(showVignette);

  worldIdRef.current = worldId;
  sceneModeRef.current = worldSceneMode;
  abstractSceneRef.current = abstractScene;
  targetRigRef.current = lightingToRgbRig(lighting);
  contrastRef.current = particleContrast;
  worldLightingRef.current = worldLighting;
  horizonWavesRef.current = horizonWaves;
  bloomRef.current = orbTextBloom;
  parallaxEnabledRef.current = sceneParallax;
  parallaxStrengthRef.current = parallaxStrength;
  playingRef.current = isPlaying;
  brightRef.current = brightness;
  boostRef.current = vibrancyBoost;
  motionRef.current = motionIntensity;
  hasBackdropRef.current = Boolean(backdropUrl);
  overlayStrengthRef.current = backdropOverlayStrength;
  vignetteRef.current = showVignette;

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

    // Offscreen crossfade layer for silky 1.4s world scene transitions
    const crossCanvas = document.createElement("canvas");
    const crossCtx = crossCanvas.getContext("2d");
    let currentWorld = worldIdRef.current;
    let prevWorld: string | null = null;
    let crossT = 1; // 1 = settled

    // Smooth pointer parallax (-1..1) — zero React setState!
    let targetPx = 0;
    let targetPy = 0;
    let curPx = 0;
    let curPy = 0;

    const onPointerMove = (e: PointerEvent) => {
      if (width <= 0 || height <= 0) return;
      targetPx = (e.clientX / width) * 2 - 1;
      targetPy = (e.clientY / height) * 2 - 1;
    };
    const onPointerLeave = () => {
      targetPx = 0;
      targetPy = 0;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave);

    // Pre-allocated live interpolated 12-slot lighting rig
    const initRig = targetRigRef.current;
    const curRig: RgbLightingRig = {
      orbCore: [...initRig.orbCore] as RgbTuple,
      orbMid: [...initRig.orbMid] as RgbTuple,
      orbEdge: [...initRig.orbEdge] as RgbTuple,
      bgBase: [...initRig.bgBase] as RgbTuple,
      glassTint: [...initRig.glassTint] as RgbTuple,
      sceneKeyLight: [...initRig.sceneKeyLight] as RgbTuple,
      sceneAmbientShadow: [...initRig.sceneAmbientShadow] as RgbTuple,
      contrastWeather: [...initRig.contrastWeather] as RgbTuple,
      contrastBokeh: [...initRig.contrastBokeh] as RgbTuple,
      dustTint: [...initRig.dustTint] as RgbTuple,
      rimGlow: [...initRig.rimGlow] as RgbTuple,
      textGlow: [...initRig.textGlow] as RgbTuple
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      crossCanvas.width = canvas.width;
      crossCanvas.height = canvas.height;
      crossCtx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const drawHorizonWaves = (
      g: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      orbR: number,
      timeData: Uint8Array | null,
      bass: number,
      amEnv: number,
      alphaMult: number
    ) => {
      const xStart = width * 0.03;
      const xEnd = width * 0.97;
      const span = Math.max(1, xEnd - xStart);
      const strands = 7;
      const steps = 112;
      const colors: RgbTuple[] = [curRig.orbCore, curRig.orbMid, curRig.orbEdge];
      const staticPose = prefersReduced || !playingRef.current;

      g.save();
      g.globalCompositeOperation = "screen";
      g.lineCap = "round";

      for (let s = 0; s < strands; s++) {
        const col = colors[s % 3];
        const phase = s * 0.88;
        const speed = prefersReduced ? 0 : (staticPose ? 0.36 : 0.72) + s * 0.14;
        const baseAmp = (10 + s * 3.8) * (staticPose ? 0.72 : 0.85 + bass * 0.92 + (amEnv - 0.9) * 0.45);
        const freq = 0.0086 + (s % 3) * 0.0022;

        // Build ribbon polyline with horizontal fade envelope (0 inside orb core, peaks 1.0 outside rim, smooth cubic fade at edges)
        const pathPts: Array<[number, number]> = [];
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const x = xStart + u * span;
          const dx = Math.abs(x - cx);
          const edgeFade = Math.pow(Math.sin(u * Math.PI), 1.9);
          let orbEnv = 0;
          if (dx >= orbR * 0.52) {
            const ramp = Math.min(1, (dx - orbR * 0.52) / (orbR * 0.85));
            orbEnv = ramp * ramp;
          }
          const env = edgeFade * orbEnv;
          let sample = 0;
          if (timeData && playingRef.current && !prefersReduced) {
            const idx = Math.floor(u * (timeData.length - 1));
            sample = ((timeData[idx] - 128) / 128) * 1.4;
          }
          const carrier =
            Math.sin(x * freq + simTime * speed + phase) * 0.62 +
            Math.cos(x * freq * 1.85 - simTime * speed * 0.72 + phase * 1.35) * 0.38;
          const y = cy + (carrier + sample * 0.62) * baseAmp * env;
          pathPts.push([x, y]);
        }

        const drawStroke = (lw: number, alpha: number) => {
          g.beginPath();
          for (let i = 0; i < pathPts.length; i++) {
            const [x, y] = pathPts[i];
            if (i === 0) g.moveTo(x, y);
            else g.lineTo(x, y);
          }
          g.strokeStyle = rgba(col, alpha * alphaMult);
          g.lineWidth = lw;
          g.stroke();
        };

        // Dual-pass stroke: soft wide bloom + crisp sharp silk core
        drawStroke(3.6, 0.16);
        drawStroke(s % 2 === 0 ? 1.35 : 0.92, 0.48 - s * 0.032);
      }

      g.restore();
    };

    const drawAbstractScene = (
      g: CanvasRenderingContext2D,
      scene: AtmosphereSceneId,
      resolved: { weather: RgbTuple; bokeh: RgbTuple; dust: RgbTuple },
      bright: number,
      boost: number,
      bass: number,
      notePulse: number
    ) => {
      const c1 = curRig.orbCore;
      const c2 = curRig.orbMid;
      const c3 = curRig.orbEdge;
      const bg = curRig.bgBase;
      const vAlpha = (base: number, max = 0.85) => Math.min(max, Math.max(0, base * bright * boost));

      if (scene === "oled-black") {
        g.fillStyle = "#000000";
        g.fillRect(0, 0, width, height);
        g.save();
        g.globalCompositeOperation = "screen";
        drawGlowDisc(g, width * 0.5, height * 0.47, Math.max(width, height) * 0.42, c2, vAlpha(0.18, 0.38));
        g.restore();
        return;
      }

      if (!hasBackdropRef.current) {
        g.fillStyle = rgba(bg, 1);
        g.fillRect(0, 0, width, height);
        g.save();
        g.globalCompositeOperation = "screen";
        drawGlowDisc(g, width * 0.24, height * 0.2, Math.max(width, height) * 0.62, c2, vAlpha(0.26, 0.56));
        drawGlowDisc(g, width * 0.78, height * 0.8, Math.max(width, height) * 0.6, c3, vAlpha(0.24, 0.52));
        drawGlowDisc(g, width * 0.5, height * 0.47, Math.max(width, height) * 0.46, c1, vAlpha(0.14, 0.34));
        g.restore();
      }

      if (scene === "aurora") {
        drawSilkDrapery(g, width, height, simTime, 4, c2, c3, c1, vAlpha(0.24 + notePulse * 0.06, 0.55));
      } else if (scene === "rain-glass") {
        drawDistantBokeh(g, width, height, simTime, 16, resolved.bokeh, c2, vAlpha(0.32, 0.58), 0.14, 0.82, 24, 68, 911);
        drawRainLayer(g, width, height, simTime, 11, 210, 82, resolved.weather, vAlpha(0.42, 0.7), 16, 46, 912);
      } else if (scene === "embers") {
        drawDustMotes(g, width, height, simTime, 64, c1, vAlpha(0.45, 0.78), 913, 1.35);
      } else if (scene === "stardust") {
        drawSilkDrapery(g, width, height, simTime * 0.4, 3, c3, resolved.weather, c2, vAlpha(0.14, 0.32));
        drawDustMotes(g, width, height, simTime, 82, resolved.dust, vAlpha(0.42, 0.72), 914, 0.4);
      } else if (scene === "caustics") {
        g.save();
        g.globalCompositeOperation = "screen";
        const cx = width * 0.5;
        const cy = height * 0.47;
        const baseR = Math.max(width, height) * 0.58;
        for (let i = 0; i < 6; i++) {
          const phase = (simTime * 0.14 + i / 6) % 1;
          const r = phase * baseR * 0.88;
          g.strokeStyle = rgba(c1, (1 - phase) * vAlpha(0.26 * (1 + bass * 0.25), 0.56));
          g.lineWidth = 1.8;
          g.beginPath();
          g.ellipse(cx, cy, r, r * 0.65, 0, 0, Math.PI * 2);
          g.stroke();
        }
        g.restore();
      } else if (scene === "forest-mist") {
        g.save();
        g.globalCompositeOperation = "screen";
        for (let s = 0; s < 5; s++) {
          const sx = width * (0.1 + s * 0.2 + Math.sin(simTime * 0.2 + s) * 0.04);
          const grad = g.createLinearGradient(sx, 0, sx - width * 0.14, height);
          grad.addColorStop(0, rgba(c1, vAlpha(0.16, 0.38)));
          grad.addColorStop(0.55, rgba(c2, vAlpha(0.08, 0.22)));
          grad.addColorStop(1, "rgba(0,0,0,0)");
          g.fillStyle = grad;
          g.beginPath();
          g.moveTo(sx - 60, 0);
          g.lineTo(sx + 90, 0);
          g.lineTo(sx - width * 0.1 + 120, height);
          g.lineTo(sx - width * 0.22, height);
          g.closePath();
          g.fill();
        }
        g.restore();
        drawDustMotes(g, width, height, simTime, 38, resolved.dust, vAlpha(0.32, 0.58), 915);
      } else if (scene === "prism-waves") {
        g.save();
        g.globalCompositeOperation = "screen";
        for (let i = 0; i < 6; i++) {
          const col = i % 3 === 0 ? c1 : i % 3 === 1 ? c2 : c3;
          const yMid = height * (0.16 + i * 0.13);
          g.beginPath();
          for (let x = 0; x <= width + 28; x += 28) {
            const y =
              yMid +
              Math.sin(x * 0.0042 + simTime * (0.52 + i * 0.08) + i * 1.1) * (26 + bass * 22) +
              Math.cos(x * 0.002 - simTime * 0.28 + i) * 16;
            if (x === 0) g.moveTo(x, y);
            else g.lineTo(x, y);
          }
          g.strokeStyle = rgba(col, vAlpha(0.28 + notePulse * 0.08, 0.64));
          g.lineWidth = 2.4 + (i % 2) * 1.2;
          g.stroke();
        }
        g.restore();
      } else if (scene === "neon-rain") {
        drawRainLayer(g, width, height, simTime, 18, 260, 96, resolved.weather, vAlpha(0.46, 0.72), 18, 52, 916);
        drawRainLayer(g, width, height, simTime, 18, 190, 42, c2, vAlpha(0.34, 0.62), 20, 46, 917);
      } else if (scene === "solar-veil") {
        drawSilkDrapery(g, width, height, simTime * 0.6, 5, c1, c2, c3, vAlpha(0.24, 0.56));
      } else {
        drawSilkDrapery(g, width, height, simTime * 0.35, 3, c2, c3, c1, vAlpha(0.16, 0.38));
      }
    };

    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) * 0.001));
      lastNow = now;

      if (!document.hidden) {
        const motionMult = prefersReduced ? 0.06 : MOTION_MULT[motionRef.current];
        const energyBoost = playingRef.current ? 1.12 : 0.72;
        simTime += dt * motionMult * energyBoost;

        // Detect world switch for smooth 1.4s easeInOutCubic crossfade
        if (worldIdRef.current !== currentWorld) {
          prevWorld = currentWorld;
          currentWorld = worldIdRef.current;
          crossT = prefersReduced ? 1 : 0;
        }
        if (crossT < 1) {
          crossT = Math.min(1, crossT + dt / 1.4);
        }

        // Smooth 12-slot ThemeLightingRig lerp
        lerpRigInPlace(curRig, targetRigRef.current, prefersReduced ? 1 : Math.min(1, dt * 3.8));

        // Smooth pointer parallax
        const pActive = !prefersReduced && parallaxEnabledRef.current;
        const pStrength = pActive ? parallaxStrengthRef.current : 0;
        curPx += ((pActive ? targetPx : 0) - curPx) * Math.min(1, dt * 4.5);
        curPy += ((pActive ? targetPy : 0) - curPy) * Math.min(1, dt * 4.5);

        const snap = audioEngine.getAnalyzerSnapshot();
        const bass = playingRef.current && snap ? snap.bass : 0.08;
        const mid = playingRef.current && snap ? snap.mid : 0.06;
        const high = playingRef.current && snap ? snap.high : 0.04;
        const amEnv = playingRef.current && snap ? snap.amEnvelope : 1.0;
        const notePulse = playingRef.current && snap ? snap.notePulseIntensity : 0;
        const noteAgeSec = playingRef.current && snap && snap.notePulseTime > 0 ? Math.max(0, (now - snap.notePulseTime) * 0.001) : 99;

        const bright = brightRef.current;
        const boost = boostRef.current;
        const overlayMult = hasBackdropRef.current ? OVERLAY_MULT[overlayStrengthRef.current] : 1;
        const resolved = resolveWeatherColors(curRig, contrastRef.current);

        const sceneRig = {
          orbCore: curRig.orbCore,
          orbMid: curRig.orbMid,
          orbEdge: curRig.orbEdge,
          bgBase: curRig.bgBase,
          glassTint: curRig.glassTint,
          sceneKeyLight: curRig.sceneKeyLight,
          sceneAmbientShadow: curRig.sceneAmbientShadow,
          rimGlow: curRig.rimGlow,
          textGlow: curRig.textGlow,
          weather: resolved.weather,
          bokeh: resolved.bokeh,
          dust: resolved.dust
        };

        const mode = sceneModeRef.current;
        const orbCenterX = width * 0.5;
        const orbCenterY = height * 0.47;
        const orbShellR = Math.max(82, Math.min(116, Math.min(width, height) * 0.105));

        ctx.clearRect(0, 0, width, height);

        if (hasBackdropRef.current && mode !== "oled") {
          // Composite Backdrop Mode: raster image sits UNDER this canvas.
          // Render live atmospheric weather, dust, orb room-bounce spill, and waves OVER TOP!
          const bp = getSceneBlueprint(currentWorld);
          if (bp.weatherKind === "rain" || bp.weatherKind === "heavy-rain" || bp.weatherKind === "drizzle") {
            drawRainLayer(
              ctx,
              width,
              height,
              simTime,
              bp.weatherAngle,
              bp.weatherKind === "heavy-rain" ? 260 : 195,
              Math.round(bp.weatherDensity * 0.85),
              resolved.weather,
              Math.min(0.75, 0.38 * bright * overlayMult),
              14,
              38,
              bp.seed
            );
          } else {
            drawDustMotes(ctx, width, height, simTime, Math.round(bp.dustCount * 0.85), resolved.dust, Math.min(0.72, 0.36 * bright * overlayMult), bp.seed);
          }
          drawDistantBokeh(ctx, width, height, simTime, Math.min(14, Math.max(6, bp.bokehCount)), resolved.bokeh, resolved.weather, Math.min(0.36, 0.18 * bright * overlayMult), 0.14, 0.8, 16, 42, bp.seed + 5);
        } else if (mode === "oled") {
          drawAbstractScene(ctx, "oled-black", resolved, bright, boost, bass, notePulse);
        } else if (mode === "abstract") {
          drawAbstractScene(ctx, abstractSceneRef.current, resolved, bright, boost, bass, notePulse);
        } else {
          // Full 48-World 3-Depth-Plane Painterly Engine with 1.4s easeInOutCubic crossfade
          const makeCtx = (g: CanvasRenderingContext2D, bpWorld: string): SceneRenderContext => {
            const bp = getSceneBlueprint(bpWorld);
            const nat = worldLightingRef.current === "natural" ? applyNaturalPalette(bpWorld, sceneRig) : null;
            return {
              natural: nat ? nat.amount : 0,
              ctx: g,
              w: width,
              h: height,
              t: simTime,
              dt,
              px: curPx,
              py: curPy,
              parallaxPx: 12 * pStrength * bp.parallaxScale,
              bass,
              mid,
              high,
              amEnv,
              notePulse,
              noteAgeSec,
              bright,
              overlayMult,
              reducedMotion: prefersReduced,
              isPlaying: playingRef.current,
              rig: nat ? nat.rig : sceneRig
            };
          };

          if (crossT < 1 && prevWorld && crossCtx) {
            crossCtx.clearRect(0, 0, width, height);
            renderWorldScene(prevWorld, makeCtx(crossCtx, prevWorld));
            renderWorldScene(currentWorld, makeCtx(ctx, currentWorld));
            const fadeOut = 1 - easeInOutCubic(crossT);
            ctx.save();
            ctx.globalAlpha = fadeOut;
            ctx.drawImage(crossCanvas, 0, 0, width, height);
            ctx.restore();
          } else {
            renderWorldScene(currentWorld, makeCtx(ctx, currentWorld));
          }
        }

        // Orb Room-Bounce Wash (soft screen spill illuminating nearby silhouettes in orbMid/orbCore)
        if (mode !== "oled") {
          ctx.save();
          ctx.globalCompositeOperation = "screen";
          const bloomMult = bloomRef.current * (hasBackdropRef.current ? overlayMult * 0.72 : 1);
          drawGlowDisc(
            ctx,
            orbCenterX,
            orbCenterY,
            orbShellR * (3.2 + bass * 0.35),
            lerpRgb(curRig.orbMid, curRig.orbCore, 0.35),
            Math.min(0.45, 0.2 * bright * bloomMult)
          );
          ctx.restore();
        }

        // Flanking Horizon Audio Wave Ribbons (behind orb shell, spanning edge-to-edge)
        if (horizonWavesRef.current && mode !== "oled") {
          drawHorizonWaves(
            ctx,
            orbCenterX,
            orbCenterY,
            orbShellR,
            snap?.timeData ?? null,
            bass,
            amEnv,
            Math.min(1.25, 0.88 * bright * bloomRef.current * overlayMult)
          );
        }

        // Seamless dark corner vignette (frames the stage cleanly in the active theme's shadow hue)
        if (vignetteRef.current) {
          const bp = getSceneBlueprint(currentWorld);
          drawCornerVignette(
            ctx,
            width,
            height,
            curRig.bgBase,
            mode === "oled" ? 0.5 : bp.vignetteStrength * (mode === "auto" && worldLightingRef.current === "natural" ? 0.4 : 1)
          );
        }
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  return (
    <div className="atmosphere-stack" aria-hidden="true">
      {/* Composite Backdrop Mode: raster wallpaper sits UNDER live canvas weather/dust/waves/orb spill */}
      {backdropUrl && (
        <>
          <div
            className="custom-backdrop-layer"
            style={{
              backgroundImage: `url(${backdropUrl})`,
              filter: `blur(${backdropBlur}px)`
            }}
          />
          <div
            className="custom-backdrop-scrim"
            style={{ opacity: backdropDim }}
          />
        </>
      )}
      <canvas ref={canvasRef} className="ambient-canvas" />
    </div>
  );
}
