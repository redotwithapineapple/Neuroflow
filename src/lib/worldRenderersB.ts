import { lerpRgb, rgba } from "./colorHarmony";
import {
  drawDistantBokeh,
  drawDuneRidge,
  drawDustMotes,
  drawEmbers,
  drawFireflies,
  drawFlameCluster,
  drawGlowDisc,
  drawHangingLantern,
  drawMountainRange,
  drawPracticalLamp,
  drawRainLayer,
  drawSilkDrapery,
  drawSkyWash,
  drawStarfield,
  drawSteamCurl,
  drawStoneTextureOverlay,
  drawVolumetricCone,
  drawWaterRipples,
  drawWoodTextureOverlay,
  seeded,
  type SceneRenderContext
} from "./scenePrimitives";

function withParallax(s: SceneRenderContext, mult: number, fn: () => void): void {
  const ox = s.px * s.parallaxPx * mult;
  const oy = s.py * s.parallaxPx * mult * 0.6;
  s.ctx.save();
  s.ctx.translate(ox, oy);
  fn();
  s.ctx.restore();
}

export function renderCategoryB(worldId: string, s: SceneRenderContext): boolean {
  const { ctx, w, h, t, rig, bright, bass, noteAgeSec } = s;
  const nat = s.natural;
  const darkBase = lerpRgb(rig.bgBase, [0, 0, 0], 0.38 * (1 - 0.8 * nat));
  const shadow = rig.sceneAmbientShadow;
  const key = rig.sceneKeyLight;
  const weather = rig.weather;
  const bokeh = rig.bokeh;
  const dust = rig.dust;
  const flk = 0.9 + Math.sin(t * 7.8) * 0.06 + Math.cos(t * 13.1) * 0.04;

  switch (worldId) {
    // 25. Cedar Hearth — arched stone fireplace, organic flickering flames, icy window contrast, rising embers
    case "cedar-hearth": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(shadow, key, 0.08), darkBase);
      withParallax(s, 0.25, () => {
        // Cabin timber back wall
        drawWoodTextureOverlay(ctx, 0, 0, w, h, 0.24);
        // Frost-rimmed contrast window far-right revealing cool rain
        const wx = w * 0.78;
        const wy = h * 0.2;
        const ww = w * 0.14;
        const wh = h * 0.32;
        ctx.save();
        ctx.fillStyle = rgba(lerpRgb(darkBase, weather, 0.28), 0.9);
        ctx.fillRect(wx, wy, ww, wh);
        ctx.save();
        ctx.translate(wx, wy);
        drawRainLayer(ctx, ww, wh, t, 14, 180, 32, weather, 0.54 * bright, 14, 30, 5011, { x: 0, y: 0, w: ww, h: wh });
        ctx.restore();
        ctx.strokeStyle = rgba(lerpRgb(shadow, [0, 0, 0], 0.65), 0.95);
        ctx.lineWidth = 6;
        ctx.strokeRect(wx, wy, ww, wh);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wx + ww * 0.5, wy);
        ctx.lineTo(wx + ww * 0.5, wy + wh);
        ctx.moveTo(wx, wy + wh * 0.5);
        ctx.lineTo(wx + ww, wy + wh * 0.5);
        ctx.stroke();
        ctx.restore();
      });
      withParallax(s, 0.55, () => {
        // Fireplace stone arch low-left
        const fx = w * 0.07;
        const fy = h * 0.52;
        const fw = w * 0.3;
        const fh = h * 0.42;
        // Flickering firelight spill flooding room
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        drawGlowDisc(ctx, fx + fw * 0.5, fy + fh * 0.65, w * 0.44 * flk, key, 0.3 * bright * flk);
        ctx.restore();

        ctx.fillStyle = rgba(lerpRgb(shadow, [24, 18, 16], 0.55), 0.96);
        ctx.fillRect(fx, fy, fw, fh);
        drawStoneTextureOverlay(ctx, fx, fy, fw, fh, 0.32);
        // Mantel shelf
        ctx.fillStyle = rgba(lerpRgb(shadow, [0, 0, 0], 0.62), 0.98);
        ctx.fillRect(fx - 18, fy - 12, fw + 36, 16);
        // Dark arched firebox opening
        ctx.fillStyle = rgba(lerpRgb(darkBase, [0, 0, 0], 0.72), 0.96);
        ctx.beginPath();
        ctx.roundRect(fx + fw * 0.16, fy + fh * 0.22, fw * 0.68, fh * 0.72, [60, 60, 4, 4]);
        ctx.fill();
        // Charred logs + layered flickering flames
        ctx.fillStyle = rgba(lerpRgb(shadow, [12, 8, 6], 0.8), 0.98);
        ctx.fillRect(fx + fw * 0.24, fy + fh * 0.78, fw * 0.52, 12);
        drawFlameCluster(ctx, fx + fw * 0.5, fy + fh * 0.8, Math.min(1.25, h / 640), t, key, rig.orbMid, rig.orbCore, bass);
      });
      withParallax(s, 1.0, () => {
        drawEmbers(ctx, w, h, t, 65, key, rig.orbCore, 0.68 * bright, 0.22, 0.55, 5019);
      });
      return true;
    }

    // 26. Amber Lounge — panoramic twilight skyline window, walnut slat wall, brass arc floor lamp
    case "amber-lounge": {
      drawSkyWash(ctx, w, h, darkBase, shadow, darkBase);
      withParallax(s, 0.2, () => {
        const wx = w * 0.34;
        const wy = h * 0.14;
        const ww = w * 0.6;
        const wh = h * 0.52;
        ctx.fillStyle = rgba(lerpRgb(darkBase, weather, 0.14), 0.9);
        ctx.fillRect(wx, wy, ww, wh);
        ctx.save();
        ctx.translate(wx, wy);
        drawDistantBokeh(ctx, ww, wh, t, 22, bokeh, weather, 0.4 * bright, 0.3, 0.92, 6, 24, 5021, 0, 1, 0);
        ctx.restore();
        ctx.strokeStyle = rgba(lerpRgb(shadow, [0, 0, 0], 0.6), 0.92);
        ctx.lineWidth = 4;
        ctx.strokeRect(wx, wy, ww, wh);
        ctx.beginPath();
        ctx.moveTo(wx + ww * 0.33, wy);
        ctx.lineTo(wx + ww * 0.33, wy + wh);
        ctx.moveTo(wx + ww * 0.66, wy);
        ctx.lineTo(wx + ww * 0.66, wy + wh);
        ctx.stroke();
      });
      withParallax(s, 0.55, () => {
        // Walnut slat-panel accent wall left
        ctx.fillStyle = rgba(lerpRgb(shadow, [12, 8, 6], 0.55), 0.95);
        ctx.fillRect(0, 0, w * 0.3, h);
        for (let sx = 0; sx < w * 0.3; sx += 14) {
          ctx.fillStyle = rgba(lerpRgb(key, shadow, 0.8), 0.35);
          ctx.fillRect(sx, 0, 5, h);
        }
        // Mid-century brass arc floor lamp curving over left
        ctx.strokeStyle = rgba(lerpRgb(key, shadow, 0.3), 0.82);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(w * 0.06, h * 0.92);
        ctx.bezierCurveTo(w * 0.06, h * 0.46, w * 0.16, h * 0.28, w * 0.27, h * 0.42);
        ctx.stroke();
        drawVolumetricCone(ctx, w * 0.27, h * 0.44, Math.PI * 0.5, 0.92, h * 0.54, key, 0.36 * bright);
        drawPracticalLamp(ctx, w * 0.27, h * 0.42, 1.15, "gooseneck", key, shadow, 1, bright);
      });
      withParallax(s, 1.0, () => {
        drawDustMotes(ctx, w, h, t, 52, dust, 0.36 * bright, 5029);
      });
      return true;
    }

    // 27. Cabin Attic — symmetrical A-frame rafters, gable peak window, swaying Edison bulb
    case "cabin-attic": {
      drawSkyWash(ctx, w, h, darkBase, shadow, darkBase);
      withParallax(s, 0.2, () => {
        // Triangular gable window
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(w * 0.5, h * 0.12);
        ctx.lineTo(w * 0.65, h * 0.56);
        ctx.lineTo(w * 0.35, h * 0.56);
        ctx.closePath();
        ctx.save();
        ctx.clip();
        ctx.fillStyle = rgba(lerpRgb(darkBase, weather, 0.24), 0.92);
        ctx.fillRect(w * 0.34, h * 0.12, w * 0.32, h * 0.44);
        drawRainLayer(ctx, w, h, t, 14, 190, 48, weather, 0.48 * bright, 14, 34, 5031, { x: w * 0.34, y: h * 0.12, w: w * 0.32, h: h * 0.44 });
        ctx.restore();
        ctx.strokeStyle = rgba(lerpRgb(shadow, [0, 0, 0], 0.68), 0.95);
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.restore();
      });
      withParallax(s, 0.55, () => {
        // A-frame pitched timber rafters
        drawWoodTextureOverlay(ctx, 0, 0, w, h, 0.22);
        ctx.fillStyle = rgba(lerpRgb(shadow, [10, 6, 4], 0.72), 0.96);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(w * 0.5, 0);
        ctx.lineTo(0, h * 0.68);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(w, 0);
        ctx.lineTo(w * 0.5, 0);
        ctx.lineTo(w, h * 0.68);
        ctx.closePath();
        ctx.fill();
        // Gently swaying Edison bulb
        const sway = Math.sin(t * 0.85) * 6;
        drawPracticalLamp(ctx, w * 0.24 + sway, h * 0.34, 1.1, "edison", key, shadow, flk, bright);
      });
      withParallax(s, 1.0, () => {
        drawDustMotes(ctx, w, h, t, 50, dust, 0.38 * bright, 5039);
      });
      return true;
    }

    // 28. Tea House — translucent shoji lattice background, floor washi lamp, teapot + steam curls
    case "tea-house": {
      drawSkyWash(ctx, w, h, darkBase, shadow, darkBase);
      withParallax(s, 0.25, () => {
        // Wide translucent shoji grid wall
        const sg = ctx.createLinearGradient(0, h * 0.14, 0, h * 0.74);
        sg.addColorStop(0, rgba(lerpRgb(shadow, weather, 0.22), 0.45));
        sg.addColorStop(1, rgba(lerpRgb(shadow, key, 0.26), 0.35));
        ctx.fillStyle = sg;
        ctx.fillRect(0, h * 0.14, w, h * 0.6);
        ctx.strokeStyle = rgba(lerpRgb(shadow, [0, 0, 0], 0.6), 0.76);
        ctx.lineWidth = 3;
        for (let r = 0; r <= 5; r++) {
          ctx.beginPath();
          ctx.moveTo(0, h * (0.14 + (0.6 * r) / 5));
          ctx.lineTo(w, h * (0.14 + (0.6 * r) / 5));
          ctx.stroke();
        }
        for (let c = 0; c <= 10; c++) {
          ctx.beginPath();
          ctx.moveTo((w * c) / 10, h * 0.14);
          ctx.lineTo((w * c) / 10, h * 0.74);
          ctx.stroke();
        }
      });
      withParallax(s, 0.55, () => {
        // Tatami floor & low lacquered tea table right
        ctx.fillStyle = rgba(lerpRgb(shadow, [12, 8, 6], 0.68), 0.96);
        ctx.fillRect(0, h * 0.74, w, h * 0.26);
        ctx.fillRect(w * 0.66, h * 0.79, w * 0.24, 18);
        // Teapot silhouette & delicate rising steam curls
        ctx.fillStyle = rgba(lerpRgb(shadow, [0, 0, 0], 0.8), 0.96);
        ctx.beginPath();
        ctx.ellipse(w * 0.76, h * 0.77, 16, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        drawPracticalLamp(ctx, w * 0.18, h * 0.68, 1.25, "washi", key, shadow, flk, bright);
      });
      withParallax(s, 1.0, () => {
        for (let i = 0; i < 4; i++) {
          drawSteamCurl(ctx, w * (0.75 + i * 0.015), h * 0.74, 120 + i * 16, t, dust, 0.14 * bright, i * 1.3);
        }
      });
      return true;
    }

    // 29. Candlelit Vault — arched stone cellar, cluster of glowing flickering candles
    case "candlelit-vault": {
      drawSkyWash(ctx, w, h, darkBase, shadow, darkBase);
      withParallax(s, 0.35, () => {
        drawStoneTextureOverlay(ctx, 0, 0, w, h, 0.36);
        // Vaulted stone arches
        for (let i = 0; i < 4; i++) {
          ctx.strokeStyle = rgba(lerpRgb(shadow, key, 0.12), 0.45 - i * 0.08);
          ctx.lineWidth = 14;
          ctx.beginPath();
          ctx.arc(w * 0.5, h * 0.54, w * (0.48 - i * 0.09), Math.PI, 0);
          ctx.stroke();
        }
      });
      withParallax(s, 0.6, () => {
        const spots = [
          { x: 0.14, y: 0.76, sc: 1.0 },
          { x: 0.18, y: 0.79, sc: 0.8 },
          { x: 0.24, y: 0.77, sc: 1.1 },
          { x: 0.76, y: 0.77, sc: 0.95 },
          { x: 0.82, y: 0.79, sc: 1.15 },
          { x: 0.87, y: 0.75, sc: 0.85 }
        ];
        spots.forEach((sp, i) => {
          drawPracticalLamp(ctx, w * sp.x, h * sp.y, sp.sc, "candle", key, shadow, 0.86 + Math.sin(t * (7 + i) + i) * 0.14, bright);
        });
      });
      withParallax(s, 1.0, () => {
        drawEmbers(ctx, w, h, t, 34, key, dust, 0.42 * bright, 0.5, 0.85, 5059);
      });
      return true;
    }

    // 30. Wool Blanket — soft woven horizontal acoustic ripples, ultra-sleep-safe dim glow
    case "wool-blanket": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(shadow, darkBase, 0.55), lerpRgb(darkBase, [0, 0, 0], 0.5));
      withParallax(s, 0.35, () => {
        drawSilkDrapery(ctx, w, h, t * 0.45, 5, shadow, rig.orbMid, rig.orbEdge, 0.12 * bright);
      });
      withParallax(s, 0.8, () => {
        drawDustMotes(ctx, w, h, t, 26, dust, 0.22 * bright, 5069, 0.5);
      });
      return true;
    }

    // 31. Warm Vinyl — glowing turntable silhouette, slowly spinning vinyl platter, warm lamp
    case "warm-vinyl": {
      drawSkyWash(ctx, w, h, darkBase, shadow, darkBase);
      withParallax(s, 0.4, () => {
        drawWoodTextureOverlay(ctx, 0, h * 0.68, w, h * 0.32, 0.26);
        drawDistantBokeh(ctx, w, h, t, 16, bokeh, key, 0.28 * bright, 0.18, 0.62, 14, 34, 6011, 0, 1, 0);
      });
      withParallax(s, 0.6, () => {
        // Spinning vinyl record deck lower-left
        const vx = w * 0.2;
        const vy = h * 0.78;
        ctx.save();
        ctx.translate(vx, vy);
        ctx.scale(1, 0.42);
        ctx.fillStyle = rgba(lerpRgb(shadow, [0, 0, 0], 0.72), 0.96);
        ctx.beginPath();
        ctx.arc(0, 0, 96, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = rgba(rig.rimGlow, 0.22 * bright);
        ctx.lineWidth = 1.2;
        for (let r = 34; r <= 88; r += 10) {
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        // Center label rotating softly
        ctx.rotate(t * 0.9);
        ctx.fillStyle = rgba(key, 0.78 * bright);
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        drawPracticalLamp(ctx, w * 0.82, h * 0.64, 1.05, "pleated", key, shadow, flk, bright);
      });
      withParallax(s, 1.0, () => {
        drawDustMotes(ctx, w, h, t, 58, dust, 0.38 * bright, 6019);
      });
      return true;
    }

    // 32. Rainy Jazz Cafe — storefront rain window, glowing bokeh, pendant bulbs, steaming cup
    case "rainy-jazz-cafe": {
      drawSkyWash(ctx, w, h, darkBase, shadow, darkBase);
      if (nat > 0) {
        // Bright cool blue-slate dusk street seen through the storefront glass
        const sg = ctx.createLinearGradient(0, 0, 0, h * 0.76);
        sg.addColorStop(0, rgba(lerpRgb(darkBase, weather, 0.42), 0.8 * nat));
        sg.addColorStop(0.7, rgba(lerpRgb(weather, key, 0.22), 0.6 * nat));
        sg.addColorStop(1, rgba(lerpRgb(shadow, key, 0.3), 0.7 * nat));
        ctx.fillStyle = sg;
        ctx.fillRect(0, 0, w, h * 0.76);
      }
      withParallax(s, 0.22, () => {
        drawDistantBokeh(ctx, w, h, t, 24 + Math.round(8 * nat), bokeh, key, (0.42 + 0.4 * nat) * bright, 0.2, 0.68, 12, 34, 6021, 0, 1, 0);
        drawRainLayer(ctx, w, h, t, 12, 200, 66, weather, 0.4 * bright, 16, 38, 6022);
      });
      withParallax(s, 0.55, () => {
        // Hanging warm cafe pendant lights
        [0.18, 0.34, 0.68, 0.84].forEach((px, i) => {
          drawPracticalLamp(ctx, w * px, h * (0.2 + (i % 2) * 0.05), 0.88 + 0.22 * nat, "pendant", key, shadow, flk, bright * (1 + 0.5 * nat));
        });
        // Cafe counter sill bottom
        ctx.fillStyle = rgba(lerpRgb(shadow, [12, 8, 6], 0.7), 0.98);
        ctx.fillRect(0, h * 0.76, w, h * 0.24);
        drawSteamCurl(ctx, w * 0.22, h * 0.75, 92, t, dust, 0.16 * bright, 0.6);
      });
      withParallax(s, 1.0, () => {
        drawDustMotes(ctx, w, h, t, 40, dust, 0.34 * bright, 6029);
      });
      return true;
    }

    // 33. Cassette Tape — glowing vintage dual-reel deck silhouette rotating gently
    case "cassette-tape": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(shadow, rig.orbEdge, 0.12), darkBase);
      withParallax(s, 0.35, () => {
        drawDistantBokeh(ctx, w, h, t, 12, bokeh, rig.orbMid, 0.28 * bright, 0.16, 0.78, 18, 46, 6031, 0, 1, 0);
      });
      withParallax(s, 0.55, () => {
        // Oversized soft atmospheric dual tape reels flanking lower background
        const drawReel = (rx: number, ry: number, r: number, dir: number) => {
          ctx.save();
          ctx.translate(rx, ry);
          ctx.rotate(t * 0.45 * dir);
          ctx.strokeStyle = rgba(rig.rimGlow, 0.2 * bright);
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.stroke();
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * r * 0.35, Math.sin(a) * r * 0.35);
            ctx.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85);
            ctx.stroke();
          }
          ctx.restore();
        };
        drawReel(w * 0.2, h * 0.5, 64, 1);
        drawReel(w * 0.8, h * 0.5, 64, 1);
      });
      withParallax(s, 1.0, () => {
        drawDustMotes(ctx, w, h, t, 42, dust, 0.3 * bright, 6039);
      });
      return true;
    }

    // 34. Late Bakery — warm oven-glow morning haze, soft hanging bulbs, misty window
    case "late-bakery": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(shadow, key, 0.18), darkBase);
      withParallax(s, 0.25, () => {
        drawDistantBokeh(ctx, w, h, t, 16, key, bokeh, 0.36 * bright, 0.2, 0.72, 16, 40, 6041, 0, 1, 0);
        drawRainLayer(ctx, w, h, t, 8, 120, 26, weather, 0.28 * bright, 12, 26, 6042);
      });
      withParallax(s, 0.55, () => {
        drawPracticalLamp(ctx, w * 0.2, h * 0.24, 1.0, "pendant", key, shadow, 1, bright);
        drawPracticalLamp(ctx, w * 0.8, h * 0.24, 1.0, "pendant", key, shadow, 1, bright);
        // Warm rising steam puffs
        drawSteamCurl(ctx, w * 0.18, h * 0.86, 160, t, dust, 0.14 * bright, 0.2);
        drawSteamCurl(ctx, w * 0.82, h * 0.86, 150, t, dust, 0.14 * bright, 2.4);
      });
      return true;
    }

    // 35. Lo-Fi Attic — pitched roof window, desk lamp, soft rain & dusty study vibe
    case "lofi-attic": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(shadow, rig.orbEdge, 0.1), darkBase);
      withParallax(s, 0.2, () => {
        // Slanted skylight roof window
        const wx = w * 0.58;
        const wy = h * 0.12;
        const ww = w * 0.3;
        const wh = h * 0.44;
        ctx.save();
        ctx.fillStyle = rgba(lerpRgb(darkBase, weather, 0.22), 0.9);
        ctx.beginPath();
        ctx.moveTo(wx + 24, wy);
        ctx.lineTo(wx + ww, wy);
        ctx.lineTo(wx + ww - 24, wy + wh);
        ctx.lineTo(wx, wy + wh);
        ctx.closePath();
        ctx.save();
        ctx.clip();
        drawDistantBokeh(ctx, w, h, t, 14, bokeh, weather, 0.34 * bright, 0.16, 0.58, 8, 22, 6051, 0.56, 0.9, 0);
        drawRainLayer(ctx, w, h, t, 14, 200, 54, weather, 0.44 * bright, 14, 34, 6052, { x: wx, y: wy, w: ww, h: wh });
        ctx.restore();
        ctx.strokeStyle = rgba(lerpRgb(shadow, [0, 0, 0], 0.65), 0.94);
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.restore();
      });
      withParallax(s, 0.55, () => {
        drawPracticalLamp(ctx, w * 0.16, h * 0.64, 1.1, "gooseneck", key, shadow, flk, bright);
        ctx.fillStyle = rgba(lerpRgb(shadow, [10, 6, 6], 0.68), 0.96);
        ctx.fillRect(0, h * 0.75, w * 0.38, h * 0.25);
        // Tiny potted plant silhouette on desk
        ctx.fillStyle = rgba(lerpRgb(shadow, rig.orbMid, 0.22), 0.85);
        ctx.beginPath();
        ctx.ellipse(w * 0.28, h * 0.72, 14, 18, -0.25, 0, Math.PI * 2);
        ctx.ellipse(w * 0.3, h * 0.725, 12, 16, 0.3, 0, Math.PI * 2);
        ctx.fill();
      });
      withParallax(s, 1.0, () => {
        drawDustMotes(ctx, w, h, t, 48, dust, 0.38 * bright, 6059);
      });
      return true;
    }

    // 36. Midnight Diner — neon window strip, rain outside, sleek counter glow
    case "midnight-diner": {
      drawSkyWash(ctx, w, h, darkBase, shadow, darkBase);
      withParallax(s, 0.22, () => {
        drawDistantBokeh(ctx, w, h, t, 22, bokeh, rig.orbMid, 0.42 * bright, 0.22, 0.66, 8, 28, 6061, 0, 1, 0);
        drawRainLayer(ctx, w, h, t, 12, 190, 52, weather, 0.42 * bright, 14, 34, 6062);
      });
      withParallax(s, 0.55, () => {
        // Horizontal neon tube trim across top of diner window
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.strokeStyle = rgba(rig.orbMid, 0.72 * bright);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(w * 0.08, h * 0.16);
        ctx.lineTo(w * 0.92, h * 0.16);
        ctx.stroke();
        drawGlowDisc(ctx, w * 0.5, h * 0.16, w * 0.42, rig.orbMid, 0.12 * bright);
        ctx.restore();
        // Sleek chrome-trimmed counter
        ctx.fillStyle = rgba(lerpRgb(shadow, [10, 10, 14], 0.72), 0.98);
        ctx.fillRect(0, h * 0.74, w, h * 0.26);
        ctx.fillStyle = rgba(weather, 0.28 * bright);
        ctx.fillRect(0, h * 0.74, w, 2);
      });
      return true;
    }

    // 37. Lantern Courtyard — sweeping eaves, 8 suspended swaying paper lanterns, mirror courtyard reflections
    case "lantern-courtyard": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(shadow, weather, 0.14), darkBase);
      withParallax(s, 0.2, () => {
        drawRainLayer(ctx, w, h, t, 9, 175, 58, weather, 0.36 * bright, 14, 34, 7011);
      });
      withParallax(s, 0.55, () => {
        // Sweeping curved tiled courtyard eaves
        ctx.fillStyle = rgba(lerpRgb(shadow, [0, 0, 0], 0.72), 0.96);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(w * 0.32, 0);
        ctx.quadraticCurveTo(w * 0.18, h * 0.2, 0, h * 0.22);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(w, 0);
        ctx.lineTo(w * 0.68, 0);
        ctx.quadraticCurveTo(w * 0.82, h * 0.2, w, h * 0.22);
        ctx.closePath();
        ctx.fill();

        // Mirror courtyard stone basin
        const wg = ctx.createLinearGradient(0, h * 0.72, 0, h);
        wg.addColorStop(0, rgba(lerpRgb(darkBase, key, 0.12), 0.92));
        wg.addColorStop(1, rgba(darkBase, 0.98));
        ctx.fillStyle = wg;
        ctx.fillRect(0, h * 0.72, w, h * 0.28);

        // 8 swaying suspended lanterns + trembling inverted reflections
        const lanternCoords = [
          { x: 0.11, y: 0.3, s: 1.05 },
          { x: 0.21, y: 0.38, s: 0.9 },
          { x: 0.31, y: 0.26, s: 0.82 },
          { x: 0.42, y: 0.34, s: 0.68 },
          { x: 0.58, y: 0.34, s: 0.68 },
          { x: 0.69, y: 0.26, s: 0.82 },
          { x: 0.79, y: 0.38, s: 0.9 },
          { x: 0.89, y: 0.3, s: 1.05 }
        ];
        lanternCoords.forEach((lc, i) => {
          const sway = Math.sin(t * 0.95 + i * 1.1) * 0.05;
          const lx = w * lc.x;
          const ly = h * lc.y;
          drawHangingLantern(ctx, lx, ly, lc.s, key, shadow, flk, sway);
          // Inverted water reflection
          ctx.save();
          ctx.globalCompositeOperation = "screen";
          drawGlowDisc(ctx, lx, h * 0.78 + (1 - lc.y) * 40, 28 * lc.s, key, 0.22 * bright);
          ctx.restore();
        });
      });
      withParallax(s, 1.0, () => {
        drawWaterRipples(ctx, w, h, t, 10, weather, 0.34 * bright, 0.74, 0.96, 7018);
      });
      return true;
    }

    // 38. Temple Bells — belfry eaves, sculpted bronze bell, note-synced acoustic rings, incense smoke
    case "temple-bells": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(shadow, weather, 0.16), darkBase);
      withParallax(s, 0.22, () => {
        drawMountainRange(ctx, w, h, h * 0.68, 80, lerpRgb(shadow, weather, 0.14), key, 0.22, 7021, 12);
      });
      withParallax(s, 0.55, () => {
        const bx = w * 0.77;
        const by = h * 0.42;
        // Curved belfry beam upper-right
        ctx.fillStyle = rgba(lerpRgb(shadow, [0, 0, 0], 0.74), 0.96);
        ctx.fillRect(bx - 120, 0, 240, h * 0.08);
        ctx.fillRect(bx - 6, 0, 12, by - 46);
        // Sculpted bronze temple bell silhouette
        ctx.fillStyle = rgba(lerpRgb(shadow, [24, 20, 16], 0.55), 0.96);
        ctx.beginPath();
        ctx.moveTo(bx - 28, by - 42);
        ctx.quadraticCurveTo(bx - 42, by + 24, bx - 48, by + 56);
        ctx.lineTo(bx + 48, by + 56);
        ctx.quadraticCurveTo(bx + 42, by + 24, bx + 28, by - 42);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = rgba(key, 0.42 * bright);
        ctx.lineWidth = 2;
        ctx.stroke();

        // Acoustic ripple arc on chime/notePulse
        if (noteAgeSec < 2.2) {
          const p = noteAgeSec / 2.2;
          ctx.strokeStyle = rgba(key, (1 - p) * 0.48 * bright);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(bx, by + 24, 52 + p * 180, 0, Math.PI * 2);
          ctx.stroke();
        }
      });
      withParallax(s, 1.0, () => {
        drawSteamCurl(ctx, w * 0.17, h * 0.92, 260, t * 0.75, dust, 0.14 * bright, 0.3);
        drawSteamCurl(ctx, w * 0.21, h * 0.92, 220, t * 0.65, dust, 0.11 * bright, 2.1);
      });
      return true;
    }

    // 39. Zen Garden — sinusoidal raked sand grooves, 4 dark river boulders, drifting blossom petals
    case "zen-garden": {
      drawSkyWash(ctx, w, h, lerpRgb(darkBase, weather, 0.14), shadow, darkBase);
      withParallax(s, 0.5, () => {
        // Expansive raked gravel/sand bed
        const sg = ctx.createLinearGradient(0, h * 0.34, 0, h);
        sg.addColorStop(0, rgba(lerpRgb(shadow, weather, 0.08), 0.72));
        sg.addColorStop(1, rgba(lerpRgb(shadow, darkBase, 0.35), 0.96));
        ctx.fillStyle = sg;
        ctx.fillRect(0, h * 0.34, w, h * 0.66);
        // Parallel sinusoidal raked groove lines
        ctx.strokeStyle = rgba(key, 0.14 * bright);
        ctx.lineWidth = 1.6;
        for (let r = 0; r < 18; r++) {
          const ry = h * (0.38 + r * 0.036);
          ctx.beginPath();
          for (let x = 0; x <= w + 24; x += 24) {
            const y = ry + Math.sin(x * 0.008 + r * 0.45) * 6;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        // 4 asymmetrically balanced river stones with concentric sand rings
        const stones = [
          { x: 0.2, y: 0.68, rx: 42, ry: 22 },
          { x: 0.26, y: 0.76, rx: 24, ry: 14 },
          { x: 0.78, y: 0.62, rx: 48, ry: 26 },
          { x: 0.85, y: 0.74, rx: 22, ry: 13 }
        ];
        for (const st of stones) {
          for (let ring = 1; ring <= 3; ring++) {
            ctx.strokeStyle = rgba(weather, (0.2 - ring * 0.04) * bright);
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.ellipse(w * st.x, h * st.y, st.rx + ring * 14, st.ry + ring * 7, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.fillStyle = rgba(lerpRgb(darkBase, [22, 24, 28], 0.55), 0.96);
          ctx.beginPath();
          ctx.ellipse(w * st.x, h * st.y, st.rx, st.ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      withParallax(s, 1.0, () => {
        // 8 slow tumbling blossom/leaf petals
        const rng = seeded(7038);
        for (let i = 0; i < 8; i++) {
          const py = ((rng() + t * 0.03) % 1.08) * h;
          const px = ((rng() * w) + Math.sin(t * 0.8 + i * 2) * 36 + w) % w;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(t * 0.5 + i);
          ctx.fillStyle = rgba(lerpRgb(rig.orbCore, key, 0.4), 0.52 * bright);
          ctx.beginPath();
          ctx.ellipse(0, 0, 5.5, 3, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      });
      return true;
    }

    // 40. Tibetan Dawn — Himalayan peaks, rising dawn sun glow arc, prayer flag catenary
    case "tibetan-dawn": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(shadow, rig.orbMid, 0.24), lerpRgb(key, shadow, 0.45));
      withParallax(s, 0.16, () => {
        drawStarfield(ctx, w, h, t, 85, weather, dust, 0.65 * bright, 7041, 0.42);
        // Dawn sun glow bloom rising behind saddle
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        drawGlowDisc(ctx, w * 0.5, h * 0.58, w * 0.42, key, 0.38 * bright);
        ctx.restore();
      });
      withParallax(s, 0.45, () => {
        drawMountainRange(ctx, w, h, h * 0.64, 150, lerpRgb(shadow, darkBase, 0.35), key, 0.42, 7042, 16);
        drawMountainRange(ctx, w, h, h * 0.78, 96, lerpRgb(shadow, darkBase, 0.68), weather, 0.22, 7043, 14);
        // Delicate fluttering prayer-flag catenary string upper-left
        ctx.strokeStyle = rgba(weather, 0.42);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.16);
        ctx.quadraticCurveTo(w * 0.15, h * 0.26, w * 0.3, h * 0.3);
        ctx.stroke();
        for (let i = 1; i <= 7; i++) {
          const u = i / 8;
          const fx = w * 0.3 * u;
          const fy = h * (0.16 + 0.14 * u + Math.sin(u * Math.PI) * 0.04);
          const flutter = Math.sin(t * 3.8 + i) * 3;
          ctx.fillStyle = rgba(i % 2 === 0 ? weather : key, 0.5 * bright);
          ctx.fillRect(fx - 4, fy, 8, 12 + flutter * 0.4);
        }
      });
      return true;
    }

    // 41. Stone Cloister — repeating monastery rounded arches, diagonal light shafts across flagstones
    case "stone-cloister": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(shadow, weather, 0.18), darkBase);
      withParallax(s, 0.5, () => {
        drawStoneTextureOverlay(ctx, 0, 0, w, h, 0.32);
        const stoneCol = lerpRgb(shadow, [16, 14, 18], 0.56);
        // Left & right colonnade arches framing center garden glow
        for (let i = 0; i < 3; i++) {
          const aw = w * 0.11;
          const lx = w * (0.04 + i * 0.115);
          const rx = w - lx - aw;
          // Left light shaft + arch
          drawVolumetricCone(ctx, lx + aw * 0.5, h * 0.26, Math.PI * 0.34, 0.24, h * 0.72, key, 0.18 * bright);
          ctx.fillStyle = rgba(stoneCol, 0.92);
          ctx.fillRect(lx, 0, 18, h * 0.8);
          ctx.fillRect(rx + aw - 18, 0, 18, h * 0.8);
          ctx.strokeStyle = rgba(stoneCol, 0.95);
          ctx.lineWidth = 14;
          ctx.beginPath();
          ctx.arc(lx + aw * 0.5, h * 0.36, aw * 0.44, Math.PI, 0);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(rx + aw * 0.5, h * 0.36, aw * 0.44, Math.PI, 0);
          ctx.stroke();
        }
        // Flagstone perspective floor
        ctx.fillStyle = rgba(lerpRgb(darkBase, [0, 0, 0], 0.4), 0.94);
        ctx.fillRect(0, h * 0.76, w, h * 0.24);
      });
      withParallax(s, 1.0, () => {
        drawDustMotes(ctx, w, h, t, 45, dust, 0.36 * bright, 7059);
      });
      return true;
    }

    // 42. Wind Chime Porch — veranda eaves, 5 swaying vertical chime tubes glinting on notePulse
    case "wind-chime-porch": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(shadow, weather, 0.14), darkBase);
      withParallax(s, 0.2, () => {
        drawStarfield(ctx, w, h, t, 75, weather, dust, 0.62 * bright, 7061, 0.55);
        drawMountainRange(ctx, w, h, h * 0.68, 42, lerpRgb(shadow, darkBase, 0.48), weather, 0.16, 7062, 10);
      });
      withParallax(s, 0.55, () => {
        // Veranda eaves top + balcony railing bottom
        ctx.fillStyle = rgba(lerpRgb(shadow, [0, 0, 0], 0.72), 0.96);
        ctx.fillRect(0, 0, w, h * 0.1);
        ctx.fillRect(0, h * 0.76, w, 10);
        // 5 slender suspended wind-chime tubes upper-right
        for (let i = 0; i < 5; i++) {
          const cx = w * (0.72 + i * 0.032);
          const len = 72 + (i % 3) * 28;
          const sway = Math.sin(t * 1.4 + i * 0.9) * 5;
          ctx.strokeStyle = rgba(lerpRgb(weather, key, 0.45), 0.75 * bright);
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(cx, h * 0.1);
          ctx.lineTo(cx + sway, h * 0.1 + len);
          ctx.stroke();
          if (noteAgeSec < 0.9 && i === Math.floor(t) % 5) {
            drawGlowDisc(ctx, cx + sway, h * 0.1 + len * 0.55, 22, key, (1 - noteAgeSec / 0.9) * 0.72 * bright);
          }
        }
      });
      withParallax(s, 1.0, () => {
        drawFireflies(ctx, w, h, t, 22, key, 0.72 * bright, 0.52, 0.88, 7069);
      });
      return true;
    }

    // 43. Silent Orbit — 220 crisp stars, monumental curved planet limb with Fresnel atmospheric crescent
    case "silent-orbit": {
      drawSkyWash(ctx, w, h, lerpRgb(darkBase, [0, 0, 0], 0.58), darkBase, shadow);
      withParallax(s, 0.14, () => {
        drawStarfield(ctx, w, h, t, 220, weather, rig.orbCore, 0.88 * bright, 8011, 0.88);
        // Tilted Milky Way dust ribbon
        ctx.save();
        ctx.translate(w * 0.5, h * 0.36);
        ctx.rotate(-0.24);
        ctx.globalCompositeOperation = "screen";
        const ng = ctx.createLinearGradient(0, -h * 0.16, 0, h * 0.16);
        ng.addColorStop(0, "rgba(0,0,0,0)");
        ng.addColorStop(0.5, rgba(lerpRgb(rig.orbEdge, weather, 0.4), 0.14 * bright));
        ng.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = ng;
        ctx.fillRect(-w * 0.8, -h * 0.2, w * 1.6, h * 0.4);
        ctx.restore();
      });
      withParallax(s, 0.45, () => {
        // Monumental curved planet horizon limb lower canvas
        const pr = h * 1.24;
        const pcx = w * 0.5;
        const pcy = h * 1.9;
        // Atmospheric Fresnel crescent rim glow
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const ag = ctx.createRadialGradient(pcx, pcy, pr * 0.985, pcx, pcy, pr * 1.09);
        ag.addColorStop(0, rgba(rig.orbCore, 0.72 * bright));
        ag.addColorStop(0.26, rgba(weather, 0.42 * bright));
        ag.addColorStop(0.6, rgba(rig.orbEdge, 0.14 * bright));
        ag.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = ag;
        ctx.beginPath();
        ctx.arc(pcx, pcy, pr * 1.09, Math.PI * 1.15, Math.PI * 1.85);
        ctx.arc(pcx, pcy, pr * 0.985, Math.PI * 1.85, Math.PI * 1.15, true);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Dark shadowed night hemisphere body
        ctx.fillStyle = rgba(lerpRgb(darkBase, [0, 0, 0], 0.65), 0.99);
        ctx.beginPath();
        ctx.arc(pcx, pcy, pr, 0, Math.PI * 2);
        ctx.fill();
        // Crisp razor horizon edge highlight
        ctx.strokeStyle = rgba(lerpRgb(rig.orbCore, [255, 255, 255], 0.45), 0.75 * bright);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(pcx, pcy, pr, Math.PI * 1.16, Math.PI * 1.84);
        ctx.stroke();
      });
      return true;
    }

    // 44. Deep Submergence — abyssal vertical gradient, 5 bioluminescent current filaments, pelagic snow
    case "deep-submergence": {
      drawSkyWash(ctx, w, h, lerpRgb(darkBase, weather, 0.12), lerpRgb(darkBase, [0, 0, 0], 0.4), lerpRgb(darkBase, [0, 0, 0], 0.78));
      withParallax(s, 0.35, () => {
        drawSilkDrapery(ctx, w, h, t * 0.42, 5, rig.orbEdge, weather, rig.orbMid, 0.14 * bright);
      });
      withParallax(s, 0.85, () => {
        drawDustMotes(ctx, w, h, t, 42, weather, 0.28 * bright, 8029, 0.45);
      });
      return true;
    }

    // 45. Pink Velvet — sculpted billowing silk drapery folds + dreamy giant bokeh
    case "pink-velvet": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(shadow, rig.orbMid, 0.16), darkBase);
      withParallax(s, 0.3, () => {
        drawDistantBokeh(ctx, w, h, t, 10, rig.orbCore, key, 0.24 * bright, 0.16, 0.82, 42, 92, 8031, 0, 1, 0);
        drawSilkDrapery(ctx, w, h, t * 0.55, 5, rig.orbMid, rig.orbEdge, key, 0.2 * bright);
      });
      withParallax(s, 0.75, () => {
        drawDustMotes(ctx, w, h, t, 34, dust, 0.28 * bright, 8039);
      });
      return true;
    }

    // 46. Pure Brown Blanket — slow monumental layered acoustic dune horizons
    case "pure-brown-blanket": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(shadow, darkBase, 0.45), lerpRgb(darkBase, [0, 0, 0], 0.55));
      withParallax(s, 0.4, () => {
        for (let i = 0; i < 4; i++) {
          drawDuneRidge(ctx, w, h, h * (0.58 + i * 0.1), 16 + i * 4, 1.4, t * 0.12 + i * 1.8, lerpRgb(shadow, darkBase, 0.35 + i * 0.14), key, (0.18 - i * 0.03) * bright);
        }
      });
      return true;
    }

    // 47. Zero-G Hum — rotating weightless starfield + slow orbital ring arcs
    case "zero-g-hum": {
      drawSkyWash(ctx, w, h, lerpRgb(darkBase, [0, 0, 0], 0.52), darkBase, shadow);
      withParallax(s, 0.2, () => {
        ctx.save();
        ctx.translate(w * 0.5, h * 0.48);
        ctx.rotate(t * 0.015);
        drawStarfield(ctx, w, h, t, 130, weather, rig.orbCore, 0.78 * bright, 8051, 1.0);
        ctx.restore();
      });
      withParallax(s, 0.55, () => {
        ctx.save();
        ctx.translate(w * 0.5, h * 0.48);
        for (let i = 0; i < 3; i++) {
          ctx.rotate(0.45 + i * 0.7 + t * 0.03 * (i % 2 === 0 ? 1 : -1));
          ctx.strokeStyle = rgba(rig.rimGlow, (0.22 - i * 0.05) * bright);
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(0, 0, Math.min(w, h) * (0.38 + i * 0.14), Math.min(w, h) * (0.12 + i * 0.04), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      });
      return true;
    }

    // 48. Emerald Void — sweeping silent polar aurora curtains over deep void
    case "emerald-void": {
      drawSkyWash(ctx, w, h, lerpRgb(darkBase, [0, 0, 0], 0.45), lerpRgb(shadow, rig.orbMid, 0.12), darkBase);
      withParallax(s, 0.3, () => {
        drawSilkDrapery(ctx, w, h, t * 0.5, 4, rig.orbMid, rig.orbEdge, weather, 0.24 * bright);
        drawStarfield(ctx, w, h, t, 90, weather, rig.orbCore, 0.58 * bright, 8061, 0.65);
      });
      withParallax(s, 0.8, () => {
        drawDustMotes(ctx, w, h, t, 40, dust, 0.32 * bright, 8069);
      });
      return true;
    }

    default:
      return false;
  }
}
