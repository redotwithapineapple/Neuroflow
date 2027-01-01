import { lerpRgb, rgba, type RgbTuple } from "./colorHarmony";

export type LampStyle =
  | "gooseneck"
  | "banker"
  | "pleated"
  | "arc"
  | "edison"
  | "washi"
  | "candle"
  | "lantern"
  | "pendant"
  | "stone-lantern";

export interface SceneRenderContext {
  /** 0..1 — how strongly the world keeps its own natural environmental palette (0 = full theme tint) */
  natural: number;
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  t: number;
  dt: number;
  px: number; // normalized pointer offset -1..1
  py: number; // normalized pointer offset -1..1
  parallaxPx: number; // scaled pixel amplitude (0 when reduced motion / disabled)
  bass: number;
  mid: number;
  high: number;
  amEnv: number;
  notePulse: number;
  noteAgeSec: number;
  bright: number;
  overlayMult: number;
  reducedMotion: boolean;
  isPlaying: boolean;
  rig: {
    orbCore: RgbTuple;
    orbMid: RgbTuple;
    orbEdge: RgbTuple;
    bgBase: RgbTuple;
    glassTint: RgbTuple;
    sceneKeyLight: RgbTuple;
    sceneAmbientShadow: RgbTuple;
    rimGlow: RgbTuple;
    textGlow: RgbTuple;
    weather: RgbTuple;
    bokeh: RgbTuple;
    dust: RgbTuple;
  };
}

// Deterministic seeded PRNG so every world scene looks cohesive and never jitters
export function seeded(seed: number): () => number {
  let s = Math.abs(Math.floor(seed)) || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Cached offscreen textures (allocated once per session)
let cachedWoodCanvas: HTMLCanvasElement | null = null;
let cachedStoneCanvas: HTMLCanvasElement | null = null;
let moonScratchCanvas: HTMLCanvasElement | null = null;
const glowSpriteCache = new Map<string, HTMLCanvasElement>();

function getWoodCanvas(): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  if (cachedWoodCanvas) return cachedWoodCanvas;
  const c = document.createElement("canvas");
  c.width = 160;
  c.height = 160;
  const g = c.getContext("2d");
  if (!g) return null;
  const rng = seeded(4207);
  g.clearRect(0, 0, 160, 160);
  for (let y = 0; y < 160; y += 2) {
    const shade = 0.04 + rng() * 0.07;
    g.fillStyle = `rgba(255,245,230,${shade.toFixed(3)})`;
    g.fillRect(0, y, 160, 1);
  }
  for (let i = 0; i < 18; i++) {
    const x = rng() * 160;
    g.strokeStyle = `rgba(0,0,0,${(0.12 + rng() * 0.14).toFixed(3)})`;
    g.lineWidth = 1 + rng() * 1.4;
    g.beginPath();
    g.moveTo(x, 0);
    g.bezierCurveTo(x + (rng() - 0.5) * 14, 52, x + (rng() - 0.5) * 14, 108, x, 160);
    g.stroke();
  }
  // Subtle plank seams
  for (let p = 0; p < 4; p++) {
    g.fillStyle = "rgba(0,0,0,0.2)";
    g.fillRect(0, p * 40, 160, 1);
  }
  cachedWoodCanvas = c;
  return c;
}

function getStoneCanvas(): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  if (cachedStoneCanvas) return cachedStoneCanvas;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d");
  if (!g) return null;
  const rng = seeded(9181);
  for (let i = 0; i < 420; i++) {
    const x = rng() * 128;
    const y = rng() * 128;
    const sz = 1 + rng() * 3.5;
    const light = rng() > 0.5;
    g.fillStyle = light
      ? `rgba(255,255,255,${(0.015 + rng() * 0.03).toFixed(3)})`
      : `rgba(0,0,0,${(0.04 + rng() * 0.07).toFixed(3)})`;
    g.fillRect(x, y, sz, sz * 0.8);
  }
  cachedStoneCanvas = c;
  return c;
}

export function drawWoodTextureOverlay(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, alpha = 0.28): void {
  const src = getWoodCanvas();
  if (!src) return;
  const pat = ctx.createPattern(src, "repeat");
  if (!pat) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = pat;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

export function drawStoneTextureOverlay(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, alpha = 0.35): void {
  const src = getStoneCanvas();
  if (!src) return;
  const pat = ctx.createPattern(src, "repeat");
  if (!pat) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = pat;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

export function getGlowSprite(rgb: RgbTuple): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  // Quantize to 8-step buckets so interpolation doesn't flood cache
  const r = Math.min(255, Math.round(rgb[0] / 8) * 8);
  const g = Math.min(255, Math.round(rgb[1] / 8) * 8);
  const b = Math.min(255, Math.round(rgb[2] / 8) * 8);
  const key = `${r},${g},${b}`;
  const hit = glowSpriteCache.get(key);
  if (hit) return hit;
  if (glowSpriteCache.size > 64) {
    const first = glowSpriteCache.keys().next().value;
    if (first) glowSpriteCache.delete(first);
  }
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, `rgba(${r},${g},${b},1)`);
  grad.addColorStop(0.28, `rgba(${r},${g},${b},0.55)`);
  grad.addColorStop(0.65, `rgba(${r},${g},${b},0.14)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  glowSpriteCache.set(key, c);
  return c;
}

export function drawGlowDisc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rgb: RgbTuple,
  alpha: number
): void {
  if (alpha <= 0.002 || radius <= 0.5) return;
  const sprite = getGlowSprite(rgb);
  if (!sprite) return;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
}

export function drawSkyWash(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  topColor: RgbTuple,
  midColor: RgbTuple,
  bottomColor: RgbTuple,
  alpha = 1
): void {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, rgba(topColor, alpha));
  g.addColorStop(0.54, rgba(midColor, alpha));
  g.addColorStop(1, rgba(bottomColor, alpha));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

export function drawCornerVignette(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  bgRgb: RgbTuple,
  strength = 0.62
): void {
  const dark = lerpRgb(bgRgb, [0, 0, 0], 0.58);
  const g = ctx.createRadialGradient(w * 0.5, h * 0.46, Math.min(w, h) * 0.24, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(0.68, rgba(dark, strength * 0.32));
  g.addColorStop(1, rgba(dark, strength));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

export function drawVolumetricCone(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  angleRad: number,
  spreadRad: number,
  length: number,
  rgb: RgbTuple,
  intensity: number
): void {
  if (intensity <= 0.005) return;
  const ex1 = ox + Math.cos(angleRad - spreadRad * 0.5) * length;
  const ey1 = oy + Math.sin(angleRad - spreadRad * 0.5) * length;
  const ex2 = ox + Math.cos(angleRad + spreadRad * 0.5) * length;
  const ey2 = oy + Math.sin(angleRad + spreadRad * 0.5) * length;
  const mx = ox + Math.cos(angleRad) * length;
  const my = oy + Math.sin(angleRad) * length;

  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const g = ctx.createLinearGradient(ox, oy, mx, my);
  g.addColorStop(0, rgba(rgb, Math.min(0.85, intensity)));
  g.addColorStop(0.32, rgba(rgb, Math.min(0.55, intensity * 0.42)));
  g.addColorStop(0.75, rgba(rgb, Math.min(0.28, intensity * 0.14)));
  g.addColorStop(1, rgba(rgb, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(ox, oy);
  ctx.lineTo(ex1, ey1);
  ctx.lineTo(ex2, ey2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawPracticalLamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  style: LampStyle,
  keyRgb: RgbTuple,
  shadowRgb: RgbTuple,
  flicker = 1,
  bright = 1
): void {
  const s = scale;
  const body = lerpRgb(shadowRgb, [18, 12, 10], 0.55);
  const metal = lerpRgb(shadowRgb, keyRgb, 0.35);

  ctx.save();
  ctx.globalCompositeOperation = "screen";
  drawGlowDisc(ctx, x, y, 105 * s * flicker, keyRgb, 0.32 * bright * flicker);
  drawGlowDisc(ctx, x, y, 36 * s * flicker, lerpRgb(keyRgb, [255, 252, 240], 0.45), 0.52 * bright * flicker);
  ctx.restore();

  if (style === "gooseneck" || style === "banker" || style === "pleated") {
    // Desk lamp silhouette
    ctx.save();
    ctx.fillStyle = rgba(body, 0.94);
    ctx.strokeStyle = rgba(metal, 0.55);
    ctx.lineWidth = 1.6 * s;
    // Base & stem
    const baseY = y + 58 * s;
    ctx.beginPath();
    ctx.ellipse(x - (style === "gooseneck" ? 28 * s : 0), baseY, 22 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    if (style === "gooseneck") {
      ctx.moveTo(x - 28 * s, baseY);
      ctx.quadraticCurveTo(x - 36 * s, y - 22 * s, x - 2 * s, y - 10 * s);
    } else {
      ctx.moveTo(x, baseY);
      ctx.lineTo(x, y - 4 * s);
    }
    ctx.stroke();

    // Shade
    ctx.fillStyle = rgba(lerpRgb(body, keyRgb, style === "banker" ? 0.38 : 0.22), 0.92);
    ctx.beginPath();
    if (style === "banker") {
      ctx.roundRect(x - 22 * s, y - 14 * s, 44 * s, 18 * s, [10 * s, 10 * s, 3 * s, 3 * s]);
    } else if (style === "pleated") {
      ctx.moveTo(x - 16 * s, y - 18 * s);
      ctx.lineTo(x + 16 * s, y - 18 * s);
      ctx.lineTo(x + 28 * s, y + 6 * s);
      ctx.lineTo(x - 28 * s, y + 6 * s);
      ctx.closePath();
    } else {
      ctx.arc(x, y - 2 * s, 18 * s, Math.PI, 0);
      ctx.lineTo(x + 20 * s, y + 6 * s);
      ctx.lineTo(x - 20 * s, y + 6 * s);
      ctx.closePath();
    }
    ctx.fill();
    ctx.strokeStyle = rgba(keyRgb, 0.55);
    ctx.lineWidth = 1.2 * s;
    ctx.stroke();

    // Glowing inner bulb lip
    ctx.fillStyle = rgba(lerpRgb(keyRgb, [255, 250, 235], 0.55), 0.9 * flicker);
    ctx.beginPath();
    ctx.ellipse(x, y + 6 * s, 16 * s, 3.6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (style === "candle") {
    ctx.save();
    ctx.fillStyle = rgba(lerpRgb(shadowRgb, [230, 215, 200], 0.35), 0.9);
    ctx.fillRect(x - 5 * s, y + 2 * s, 10 * s, 18 * s);
    // Tiny flame teardrop
    ctx.globalCompositeOperation = "screen";
    const fh = (10 + Math.sin(flicker * 12) * 1.6) * s;
    ctx.fillStyle = rgba(lerpRgb(keyRgb, [255, 252, 230], 0.5), 0.95);
    ctx.beginPath();
    ctx.moveTo(x, y - fh);
    ctx.quadraticCurveTo(x + 4.2 * s, y - 2 * s, x, y + 2 * s);
    ctx.quadraticCurveTo(x - 4.2 * s, y - 2 * s, x, y - fh);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (style === "washi") {
    ctx.save();
    const lw = 30 * s;
    const lh = 66 * s;
    const g = ctx.createRadialGradient(x, y, 2 * s, x, y, lh * 0.72);
    g.addColorStop(0, rgba(lerpRgb(keyRgb, [255, 248, 232], 0.65), 0.92 * flicker));
    g.addColorStop(0.6, rgba(keyRgb, 0.55 * flicker));
    g.addColorStop(1, rgba(lerpRgb(shadowRgb, keyRgb, 0.2), 0.78));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(x - lw / 2, y - lh / 2, lw, lh, 10 * s);
    ctx.fill();
    ctx.strokeStyle = rgba(body, 0.55);
    ctx.lineWidth = 1.2 * s;
    for (let i = 1; i < 4; i++) {
      const ry = y - lh / 2 + (lh * i) / 4;
      ctx.beginPath();
      ctx.moveTo(x - lw / 2, ry);
      ctx.lineTo(x + lw / 2, ry);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (style === "edison" || style === "pendant") {
    ctx.save();
    ctx.strokeStyle = rgba(body, 0.85);
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, y - 10 * s);
    ctx.stroke();
    if (style === "pendant") {
      ctx.fillStyle = rgba(body, 0.92);
      ctx.beginPath();
      ctx.moveTo(x - 10 * s, y - 14 * s);
      ctx.lineTo(x + 10 * s, y - 14 * s);
      ctx.lineTo(x + 30 * s, y + 6 * s);
      ctx.lineTo(x - 30 * s, y + 6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba(keyRgb, 0.48);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = rgba(lerpRgb(keyRgb, [255, 252, 236], 0.65), 0.95 * flicker);
    ctx.beginPath();
    ctx.ellipse(x, y + 6 * s, style === "edison" ? 6.5 * s : 12 * s, style === "edison" ? 10 * s : 4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (style === "stone-lantern") {
    ctx.save();
    ctx.fillStyle = rgba(lerpRgb(shadowRgb, [55, 58, 60], 0.35), 0.95);
    // Pedestal & body
    ctx.fillRect(x - 10 * s, y + 10 * s, 20 * s, 26 * s);
    ctx.fillRect(x - 16 * s, y + 34 * s, 32 * s, 8 * s);
    // Glowing firebox window
    const fg = ctx.createRadialGradient(x, y, 1, x, y, 13 * s);
    fg.addColorStop(0, rgba(lerpRgb(keyRgb, [255, 252, 235], 0.6), 0.96 * flicker));
    fg.addColorStop(1, rgba(keyRgb, 0.35 * flicker));
    ctx.fillStyle = fg;
    ctx.fillRect(x - 9 * s, y - 8 * s, 18 * s, 18 * s);
    // Roof cap
    ctx.fillStyle = rgba(lerpRgb(shadowRgb, [45, 48, 50], 0.35), 0.98);
    ctx.beginPath();
    ctx.moveTo(x - 28 * s, y - 6 * s);
    ctx.quadraticCurveTo(x, y - 22 * s, x + 28 * s, y - 6 * s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  // Hanging paper lantern (default)
  drawHangingLantern(ctx, x, y, scale, keyRgb, shadowRgb, flicker, 0);
}

export function drawHangingLantern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  keyRgb: RgbTuple,
  shadowRgb: RgbTuple,
  flicker = 1,
  swayRad = 0
): void {
  const s = scale;
  ctx.save();
  ctx.translate(x, y - 16 * s);
  ctx.rotate(swayRad);
  ctx.strokeStyle = rgba(shadowRgb, 0.72);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, -30 * s);
  ctx.lineTo(0, 0);
  ctx.stroke();

  const lw = 18 * s;
  const lh = 26 * s;
  ctx.globalCompositeOperation = "screen";
  drawGlowDisc(ctx, 0, lh * 0.5, 58 * s * flicker, keyRgb, 0.28 * flicker);
  ctx.globalCompositeOperation = "source-over";

  const g = ctx.createRadialGradient(0, lh * 0.5, 1, 0, lh * 0.5, lh * 0.7);
  g.addColorStop(0, rgba(lerpRgb(keyRgb, [255, 250, 232], 0.65), 0.95 * flicker));
  g.addColorStop(0.65, rgba(keyRgb, 0.62 * flicker));
  g.addColorStop(1, rgba(lerpRgb(shadowRgb, keyRgb, 0.25), 0.85));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, lh * 0.5, lw * 0.58, lh * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();

  // Horizontal ribs + caps
  ctx.strokeStyle = rgba(shadowRgb, 0.42);
  ctx.lineWidth = 0.8;
  for (let i = 1; i <= 3; i++) {
    const ry = lh * (i / 4);
    ctx.beginPath();
    ctx.moveTo(-lw * 0.5, ry);
    ctx.lineTo(lw * 0.5, ry);
    ctx.stroke();
  }
  ctx.fillStyle = rgba(shadowRgb, 0.92);
  ctx.fillRect(-lw * 0.3, -2 * s, lw * 0.6, 4 * s);
  ctx.fillRect(-lw * 0.25, lh - 1 * s, lw * 0.5, 3.5 * s);
  ctx.restore();
}

export function drawRainLayer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  angleDeg: number,
  speed: number,
  count: number,
  rgb: RgbTuple,
  alpha: number,
  minLen: number,
  maxLen: number,
  seed = 101,
  clipRect?: { x: number; y: number; w: number; h: number }
): void {
  if (count <= 0 || alpha <= 0.005) return;
  const rng = seeded(seed);
  const rad = (angleDeg * Math.PI) / 180;
  const dxUnit = -Math.sin(rad);
  const dyUnit = Math.cos(rad);

  ctx.save();
  if (clipRect) {
    ctx.beginPath();
    ctx.rect(clipRect.x, clipRect.y, clipRect.w, clipRect.h);
    ctx.clip();
  }
  ctx.lineCap = "round";
  for (let i = 0; i < count; i++) {
    const baseX = rng();
    const baseY = rng();
    const sp = speed * (0.75 + rng() * 0.65);
    const len = minLen + rng() * (maxLen - minLen);
    const lw = 0.7 + rng() * 0.9;
    const al = alpha * (0.45 + rng() * 0.65);

    const prog = (baseY + t * sp * 0.0022) % 1.2;
    const sx = ((baseX + prog * dxUnit * 0.35 + 2) % 1.25 - 0.12) * w;
    const sy = (prog - 0.1) * h;

    ctx.strokeStyle = rgba(rgb, al);
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + dxUnit * len, sy + dyUnit * len);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSlidingGlassDrops(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  count: number,
  tintRgb: RgbTuple,
  alpha: number,
  seed = 507
): void {
  const rng = seeded(seed);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const xBase = rng() * w;
    const yBase = rng() * h;
    const sp = 8 + rng() * 24;
    const r = 1.6 + rng() * 2.8;
    const y = (yBase + t * sp * 0.9) % (h + 40) - 20;
    const x = xBase + Math.sin(t * 0.8 + i * 2.1) * 3;
    // Wet trail behind moving bead
    ctx.strokeStyle = rgba(tintRgb, alpha * 0.22);
    ctx.lineWidth = r * 0.5;
    ctx.beginPath();
    ctx.moveTo(x, y - r * 7);
    ctx.lineTo(x, y);
    ctx.stroke();
    // Bead specular glint
    ctx.fillStyle = rgba(lerpRgb(tintRgb, [255, 255, 255], 0.55), alpha * 0.65);
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.72, r * 1.12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawDistantBokeh(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  count: number,
  rgb: RgbTuple,
  altRgb: RgbTuple,
  alpha: number,
  yMin = 0.14,
  yMax = 0.72,
  minR = 8,
  maxR = 34,
  seed = 313,
  xMin = 0.0,
  xMax = 1.0,
  scrollSpeed = 0
): void {
  const rng = seeded(seed);
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < count; i++) {
    const bx0 = rng();
    const by0 = yMin + rng() * (yMax - yMin);
    const r = minR + rng() * (maxR - minR);
    const col = rng() > 0.28 ? rgb : altRgb;
    const tw = 0.68 + 0.32 * Math.sin(t * (0.6 + rng() * 1.2) + i * 1.7);
    const driftX = scrollSpeed !== 0 ? ((bx0 + t * scrollSpeed * (0.6 + rng() * 0.8)) % 1.2 + 1.2) % 1.2 - 0.1 : xMin + bx0 * (xMax - xMin);
    const x = scrollSpeed !== 0 ? driftX * w : driftX * w + Math.sin(t * 0.25 + i) * 6;
    const y = by0 * h + Math.cos(t * 0.2 + i * 0.9) * 3;
    drawGlowDisc(ctx, x, y, r, col, alpha * tw * (0.45 + rng() * 0.55));
  }
  ctx.restore();
}

export function drawBookshelfColumn(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  rows: number,
  shadowRgb: RgbTuple,
  keyRgb: RgbTuple,
  seed = 77
): void {
  const rng = seeded(seed);
  const woodDark = lerpRgb(shadowRgb, [14, 8, 6], 0.62);
  const woodTrim = lerpRgb(shadowRgb, keyRgb, 0.14);

  ctx.save();
  ctx.fillStyle = rgba(woodDark, 0.94);
  ctx.fillRect(x, y, w, h);
  drawWoodTextureOverlay(ctx, x, y, w, h, 0.26);

  const rowH = h / rows;
  for (let r = 0; r < rows; r++) {
    const sy = y + r * rowH;
    // Recessed shadow bay
    ctx.fillStyle = rgba(lerpRgb(woodDark, [0, 0, 0], 0.52), 0.72);
    ctx.fillRect(x + 6, sy + 5, w - 12, rowH - 10);

    // Individual varied book spines
    let bx = x + 9;
    const endX = x + w - 10;
    while (bx < endX - 6) {
      const bw = 5 + rng() * 10;
      if (bx + bw > endX) break;
      const bh = (rowH - 13) * (0.68 + rng() * 0.28);
      const by = sy + rowH - 6 - bh;
      const tilt = rng() > 0.88 ? (rng() - 0.5) * 0.12 : 0;
      const spineTone = lerpRgb(woodDark, rng() > 0.65 ? keyRgb : shadowRgb, 0.08 + rng() * 0.22);
      ctx.save();
      ctx.translate(bx + bw / 2, by + bh);
      ctx.rotate(tilt);
      ctx.fillStyle = rgba(spineTone, 0.9);
      ctx.fillRect(-bw / 2, -bh, bw - 1, bh);
      // Tiny subtle spine band highlight
      if (rng() > 0.5) {
        ctx.fillStyle = rgba(keyRgb, 0.12 + rng() * 0.12);
        ctx.fillRect(-bw / 2 + 1, -bh + 4 + rng() * 10, bw - 3, 1.5);
      }
      ctx.restore();
      bx += bw + 1;
    }

    // Shelf plank ledge
    ctx.fillStyle = rgba(woodTrim, 0.7);
    ctx.fillRect(x, sy + rowH - 5, w, 5);
    ctx.fillStyle = rgba(keyRgb, 0.09);
    ctx.fillRect(x, sy + rowH - 5, w, 1);
  }

  // Outer carved frame pillars
  ctx.fillStyle = rgba(woodTrim, 0.55);
  ctx.fillRect(x, y, 5, h);
  ctx.fillRect(x + w - 5, y, 5, h);
  ctx.restore();
}

export function drawGothicArchWindow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  skyRgb: RgbTuple,
  frameRgb: RgbTuple,
  weatherRgb: RgbTuple,
  bokehRgb: RgbTuple,
  t: number,
  seed = 404,
  natural = 0
): void {
  const archTopY = y + w * 0.55;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, archTopY);
  ctx.quadraticCurveTo(x, y + w * 0.08, x + w * 0.5, y);
  ctx.quadraticCurveTo(x + w, y + w * 0.08, x + w, archTopY);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.save();
  ctx.clip();

  // Exterior twilight sky gradient
  const sg = ctx.createLinearGradient(0, y, 0, y + h);
  sg.addColorStop(0, rgba(lerpRgb(lerpRgb(skyRgb, [10, 14, 24], 0.45 * (1 - natural)), weatherRgb, 0.5 * natural), 0.94));
  sg.addColorStop(0.55, rgba(lerpRgb(skyRgb, weatherRgb, 0.32 + 0.6 * natural), 0.65 + 0.3 * natural));
  sg.addColorStop(1, rgba(lerpRgb(lerpRgb(skyRgb, [8, 10, 18], 0.6 * (1 - natural)), weatherRgb, 0.3 * natural), 0.95));
  ctx.fillStyle = sg;
  ctx.fillRect(x, y, w, h);

  // Soft distant bokeh & crisp diagonal exterior rain inside the arched glass
  ctx.save();
  ctx.translate(x, y);
  drawDistantBokeh(ctx, w, h, t, 8, bokehRgb, weatherRgb, 0.34, 0.25, 0.85, 8, 22, seed, 0.1, 0.9, 0);
  drawRainLayer(ctx, w, h, t, 13, 190, 26, weatherRgb, 0.46, 16, 42, seed + 9, { x: 0, y: 0, w, h });
  ctx.restore();
  // Soft glass reflection streak
  ctx.fillStyle = rgba(weatherRgb, 0.06);
  ctx.beginPath();
  ctx.moveTo(x + w * 0.12, y);
  ctx.lineTo(x + w * 0.34, y);
  ctx.lineTo(x + w * 0.14, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();

  // Leaded diamond/grid mullions
  ctx.strokeStyle = rgba(lerpRgb(frameRgb, [0, 0, 0], 0.6), 0.85);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.5, y);
  ctx.lineTo(x + w * 0.5, y + h);
  for (let i = 1; i <= 4; i++) {
    const gy = archTopY + ((y + h - archTopY) * i) / 5;
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
  }
  ctx.stroke();

  // Subtle trefoil tracery circle at arch crown
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(x + w * 0.5, y + w * 0.32, w * 0.16, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();

  // Thick stone/wood arch rim
  ctx.strokeStyle = rgba(lerpRgb(frameRgb, [10, 8, 8], 0.45), 0.96);
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.strokeStyle = rgba(weatherRgb, 0.18);
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

export function drawMountainRange(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  yBase: number,
  amp: number,
  fillRgb: RgbTuple,
  rimRgb: RgbTuple,
  rimAlpha: number,
  seed: number,
  segments = 18
): void {
  const rng = seeded(seed);
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= segments; i++) {
    const x = (i / segments) * (w + 60) - 30;
    const ridge = Math.sin(i * 0.9 + seed) * 0.5 + (rng() - 0.5) * 0.85;
    pts.push({ x, y: yBase - Math.abs(ridge) * amp });
  }
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-30, h + 20);
  for (const p of pts) ctx.lineTo(p.x, p.y);
  ctx.lineTo(w + 30, h + 20);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, yBase - amp, 0, h);
  g.addColorStop(0, rgba(fillRgb, 0.94));
  g.addColorStop(1, rgba(lerpRgb(fillRgb, [0, 0, 0], 0.45), 0.98));
  ctx.fillStyle = g;
  ctx.fill();

  if (rimAlpha > 0.01) {
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = rgba(rimRgb, rimAlpha);
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawDuneRidge(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  yBase: number,
  amp: number,
  freq: number,
  phase: number,
  fillRgb: RgbTuple,
  crestRgb: RgbTuple,
  crestAlpha: number
): void {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-40, h + 20);
  const steps = 42;
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const x = -40 + u * (w + 80);
    const y = yBase + Math.sin(u * Math.PI * freq + phase) * amp + Math.cos(u * Math.PI * freq * 0.55 - phase) * (amp * 0.32);
    pts.push({ x, y });
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w + 40, h + 20);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, yBase - amp, 0, h);
  g.addColorStop(0, rgba(fillRgb, 0.96));
  g.addColorStop(1, rgba(lerpRgb(fillRgb, [0, 0, 0], 0.55), 0.99));
  ctx.fillStyle = g;
  ctx.fill();

  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.strokeStyle = rgba(crestRgb, crestAlpha);
  ctx.lineWidth = 2.0;
  ctx.stroke();
  ctx.restore();
}

export function drawConiferTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  height: number,
  width: number,
  fillRgb: RgbTuple,
  swayRad: number
): void {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.rotate(swayRad);
  ctx.fillStyle = rgba(fillRgb, 0.95);
  ctx.beginPath();
  ctx.moveTo(0, -height);
  const tiers = 5;
  for (let i = 1; i <= tiers; i++) {
    const f = i / tiers;
    const ty = -height + f * height * 0.88;
    const tw = width * 0.5 * f;
    ctx.lineTo(tw, ty);
    ctx.lineTo(tw * 0.42, ty - height * 0.03);
  }
  ctx.lineTo(width * 0.06, 0);
  ctx.lineTo(-width * 0.06, 0);
  for (let i = tiers; i >= 1; i--) {
    const f = i / tiers;
    const ty = -height + f * height * 0.88;
    const tw = width * 0.5 * f;
    ctx.lineTo(-tw * 0.42, ty - height * 0.03);
    ctx.lineTo(-tw, ty);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawBambooStalk(
  ctx: CanvasRenderingContext2D,
  x: number,
  yBottom: number,
  height: number,
  thickness: number,
  fillRgb: RgbTuple,
  nodeRgb: RgbTuple,
  sway: number
): void {
  const segs = 7;
  const segH = height / segs;
  ctx.save();
  ctx.lineCap = "butt";
  for (let s = 0; s < segs; s++) {
    const t0 = s / segs;
    const t1 = (s + 1) / segs;
    const x0 = x + sway * t0 * t0;
    const y0 = yBottom - s * segH;
    const x1 = x + sway * t1 * t1;
    const y1 = yBottom - (s + 1) * segH;
    ctx.strokeStyle = rgba(fillRgb, 0.92);
    ctx.lineWidth = thickness * (1 - t0 * 0.16);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    // Node ring highlight
    ctx.strokeStyle = rgba(nodeRgb, 0.28);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x1 - thickness * 0.62, y1);
    ctx.lineTo(x1 + thickness * 0.62, y1);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawStarfield(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  count: number,
  rgb: RgbTuple,
  altRgb: RgbTuple,
  alpha: number,
  seed = 909,
  maxYRatio = 0.72
): void {
  const rng = seeded(seed);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = rng() * w;
    const y = rng() * h * maxYRatio;
    const r = 0.5 + Math.pow(rng(), 2.2) * 2.1;
    const tw = 0.45 + 0.55 * Math.sin(t * (0.7 + rng() * 2.0) + i * 2.3);
    const col = rng() > 0.35 ? rgb : altRgb;
    ctx.fillStyle = rgba(col, alpha * tw);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawCrescentMoon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rgb: RgbTuple,
  bgRgb: RgbTuple,
  bright = 1
): void {
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  drawGlowDisc(ctx, x, y, r * 4.2, rgb, 0.26 * bright);
  ctx.restore();

  ctx.save();
  const size = Math.ceil(r * 3);
  if (!moonScratchCanvas) {
    moonScratchCanvas = document.createElement("canvas");
  }
  if (moonScratchCanvas.width !== size || moonScratchCanvas.height !== size) {
    moonScratchCanvas.width = size;
    moonScratchCanvas.height = size;
  }
  const g = moonScratchCanvas.getContext("2d");
  if (g) {
    const mid = size / 2;
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, size, size);
    g.fillStyle = rgba(lerpRgb(rgb, [255, 252, 244], 0.45), 0.96);
    g.beginPath();
    g.arc(mid, mid, r, 0, Math.PI * 2);
    g.fill();
    g.globalCompositeOperation = "destination-out";
    g.beginPath();
    g.arc(mid + r * 0.42, mid - r * 0.16, r * 0.9, 0, Math.PI * 2);
    g.fill();
    g.globalCompositeOperation = "source-over";
    ctx.drawImage(moonScratchCanvas, x - mid, y - mid);
  } else {
    ctx.fillStyle = rgba(rgb, 0.9);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgba(bgRgb, 1);
    ctx.beginPath();
    ctx.arc(x + r * 0.4, y - r * 0.15, r * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawFlameCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  t: number,
  keyRgb: RgbTuple,
  midRgb: RgbTuple,
  coreRgb: RgbTuple,
  bass = 0
): void {
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  // Soft glowing ember bed at base of logs
  drawGlowDisc(ctx, cx, cy - 4 * scale, 58 * scale, midRgb, 0.48);
  drawGlowDisc(ctx, cx, cy - 12 * scale, 38 * scale, keyRgb, 0.42);
  const tongues = [
    { dx: -22, h: 52, w: 18, phase: 0.4, col: midRgb },
    { dx: 18, h: 46, w: 16, phase: 1.9, col: midRgb },
    { dx: -4, h: 74, w: 24, phase: 0.0, col: keyRgb },
    { dx: 8, h: 42, w: 14, phase: 3.1, col: coreRgb },
    { dx: -11, h: 36, w: 13, phase: 2.2, col: coreRgb }
  ];
  for (const tg of tongues) {
    const wob = Math.sin(t * 4.4 + tg.phase) * 7 + Math.cos(t * 7.2 + tg.phase) * 3.5;
    const h = (tg.h + Math.sin(t * 5.6 + tg.phase) * 7 + bass * 16) * scale;
    const w = tg.w * scale;
    const bx = cx + tg.dx * scale;
    const fg = ctx.createRadialGradient(bx, cy - h * 0.24, 1, bx, cy - h * 0.42, h * 0.95);
    fg.addColorStop(0, rgba(lerpRgb(tg.col, [255, 252, 236], 0.52), 0.78));
    fg.addColorStop(0.42, rgba(tg.col, 0.42));
    fg.addColorStop(1, rgba(tg.col, 0));
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(bx, cy + 4 * scale);
    ctx.bezierCurveTo(bx - w * 1.25, cy - h * 0.22, bx - w * 0.75 + wob * 0.5, cy - h * 0.72, bx + wob, cy - h);
    ctx.bezierCurveTo(bx + w * 0.75 + wob * 0.4, cy - h * 0.68, bx + w * 1.25, cy - h * 0.2, bx, cy + 4 * scale);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawDustMotes(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  count: number,
  rgb: RgbTuple,
  alpha: number,
  seed = 707,
  speedMult = 1
): void {
  const rng = seeded(seed);
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < count; i++) {
    const bx = rng();
    const by = rng();
    const r = 0.8 + rng() * 2.1;
    const drift = rng() * Math.PI * 2;
    const sp = (0.004 + rng() * 0.011) * speedMult;
    const x = ((bx + Math.sin(t * 0.35 + drift) * 0.025 + t * sp * 0.35) % 1.06 + 1.06) % 1.06 * w - 0.03 * w;
    const y = ((by - t * sp * 0.7) % 1.06 + 1.06) % 1.06 * h - 0.03 * h;
    const tw = 0.4 + 0.6 * Math.sin(t * (1.2 + rng() * 2.2) + drift);
    drawGlowDisc(ctx, x, y, r * 3.1, rgb, alpha * tw * 0.72);
  }
  ctx.restore();
}

export function drawEmbers(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  count: number,
  rgb: RgbTuple,
  altRgb: RgbTuple,
  alpha: number,
  xCenter = 0.5,
  xSpread = 0.9,
  seed = 811
): void {
  const rng = seeded(seed);
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < count; i++) {
    const bx = xCenter + (rng() - 0.5) * xSpread;
    const by = rng();
    const sp = 0.045 + rng() * 0.085;
    const life = (by + t * sp) % 1;
    const y = (1 - life) * h;
    const x = (bx + Math.sin(t * (1.1 + rng() * 1.4) + i * 2.3) * 0.045 * life) * w;
    const r = (1.1 + rng() * 2.2) * (1 - life * 0.5);
    const fade = Math.sin(life * Math.PI);
    drawGlowDisc(ctx, x, y, r * 3.4, i % 3 === 0 ? altRgb : rgb, alpha * fade);
  }
  ctx.restore();
}

export function drawFireflies(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  count: number,
  rgb: RgbTuple,
  alpha: number,
  yMin = 0.45,
  yMax = 0.88,
  seed = 613
): void {
  const rng = seeded(seed);
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < count; i++) {
    const bx = rng() * w;
    const by = (yMin + rng() * (yMax - yMin)) * h;
    const x = bx + Math.sin(t * (0.4 + rng() * 0.5) + i * 1.8) * 32;
    const y = by + Math.cos(t * (0.35 + rng() * 0.45) + i * 2.4) * 18;
    const pulse = Math.pow(Math.max(0, Math.sin(t * (1.1 + rng() * 1.4) + i * 3.1)), 2);
    if (pulse > 0.05) {
      drawGlowDisc(ctx, x, y, 10 + pulse * 10, rgb, alpha * pulse * 0.85);
    }
  }
  ctx.restore();
}

export function drawSteamCurl(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
  t: number,
  rgb: RgbTuple,
  alpha: number,
  phase = 0
): void {
  ctx.save();
  ctx.strokeStyle = rgba(rgb, alpha);
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const sy = y - u * height;
    const sx = x + Math.sin(u * 5.2 - t * 1.4 + phase) * (8 + u * 18);
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawWaterRipples(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  count: number,
  rgb: RgbTuple,
  alpha: number,
  yMin = 0.72,
  yMax = 0.96,
  seed = 229
): void {
  const rng = seeded(seed);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const rx = (0.08 + rng() * 0.84) * w;
    const ry = (yMin + rng() * (yMax - yMin)) * h;
    const period = 2.6 + rng() * 2.2;
    const phase = ((t + rng() * period) % period) / period;
    const r = 6 + phase * (38 + rng() * 28);
    const a = (1 - phase) * alpha;
    ctx.strokeStyle = rgba(rgb, a);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(rx, ry, r, r * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSilkDrapery(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  bands: number,
  rgbA: RgbTuple,
  rgbB: RgbTuple,
  rgbC: RgbTuple,
  alpha: number
): void {
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < bands; i++) {
    const col = i % 3 === 0 ? rgbA : i % 3 === 1 ? rgbB : rgbC;
    const yMid = h * (0.2 + (i / Math.max(1, bands - 1)) * 0.62);
    ctx.beginPath();
    ctx.moveTo(-20, h + 20);
    for (let x = -20; x <= w + 32; x += 28) {
      const y =
        yMid +
        Math.sin(x * 0.0028 + t * (0.35 + i * 0.08) + i * 1.4) * (h * 0.09) +
        Math.cos(x * 0.0052 - t * 0.22 + i * 0.7) * (h * 0.045);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w + 32, h + 20);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, yMid - h * 0.14, 0, yMid + h * 0.34);
    g.addColorStop(0, rgba(col, alpha * 0.85));
    g.addColorStop(0.45, rgba(col, alpha * 0.32));
    g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g;
    ctx.fill();
  }
  ctx.restore();
}

export function drawSilhouetteCurtains(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  shadowRgb: RgbTuple,
  edgeWidthRatio = 0.09,
  rimRgb?: RgbTuple
): void {
  const cw = w * edgeWidthRatio;
  const dark = lerpRgb(shadowRgb, [0, 0, 0], 0.68);
  ctx.save();
  // Left curtain drape
  const lg = ctx.createLinearGradient(0, 0, cw * 1.2, 0);
  lg.addColorStop(0, rgba(dark, 0.96));
  lg.addColorStop(0.75, rgba(dark, 0.68));
  lg.addColorStop(1, rgba(dark, 0));
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(cw, 0);
  ctx.quadraticCurveTo(cw * 0.72, h * 0.45, cw * 1.15, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Right curtain drape
  const rg = ctx.createLinearGradient(w, 0, w - cw * 1.2, 0);
  rg.addColorStop(0, rgba(dark, 0.96));
  rg.addColorStop(0.75, rgba(dark, 0.68));
  rg.addColorStop(1, rgba(dark, 0));
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.moveTo(w, 0);
  ctx.lineTo(w - cw, 0);
  ctx.quadraticCurveTo(w - cw * 0.72, h * 0.45, w - cw * 1.15, h);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  if (rimRgb) {
    ctx.strokeStyle = rgba(rimRgb, 0.14);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cw, 0);
    ctx.quadraticCurveTo(cw * 0.72, h * 0.45, cw * 1.15, h);
    ctx.moveTo(w - cw, 0);
    ctx.quadraticCurveTo(w - cw * 0.72, h * 0.45, w - cw * 1.15, h);
    ctx.stroke();
  }
  ctx.restore();
}
