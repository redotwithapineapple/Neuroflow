import { lerpRgb, rgba } from "./colorHarmony";
import {
  drawBambooStalk,
  drawBookshelfColumn,
  drawConiferTree,
  drawCrescentMoon,
  drawDistantBokeh,
  drawDuneRidge,
  drawDustMotes,
  drawFireflies,
  drawGlowDisc,
  drawGothicArchWindow,
  drawHangingLantern,
  drawMountainRange,
  drawPracticalLamp,
  drawRainLayer,
  drawSilhouetteCurtains,
  drawSkyWash,
  drawSlidingGlassDrops,
  drawStarfield,
  drawStoneTextureOverlay,
  drawVolumetricCone,
  drawWaterRipples,
  drawWoodTextureOverlay,
  seeded,
  type SceneRenderContext
} from "./scenePrimitives";

// Helper to draw parallax-shifted groups cleanly
function withParallax(s: SceneRenderContext, mult: number, fn: () => void): void {
  const ox = s.px * s.parallaxPx * mult;
  const oy = s.py * s.parallaxPx * mult * 0.6;
  s.ctx.save();
  s.ctx.translate(ox, oy);
  fn();
  s.ctx.restore();
}

export function renderCategoryA(worldId: string, s: SceneRenderContext): boolean {
  const { ctx, w, h, t, rig, bright, bass, amEnv } = s;
  const nat = s.natural;
  const darkBase = lerpRgb(rig.bgBase, [0, 0, 0], 0.38 * (1 - 0.8 * nat));
  const shadow = rig.sceneAmbientShadow;
  const key = rig.sceneKeyLight;
  const weather = rig.weather;
  const bokeh = rig.bokeh;
  const dust = rig.dust;
  const flk = 0.94 + Math.sin(t * 7.2) * 0.03 + Math.cos(t * 11.4) * 0.02;

  switch (worldId) {
    // 1. Velvet Study — single grand rounded window, gooseneck lamp, velvet curtains
    case "velvet-study": {
      drawSkyWash(ctx, w, h, darkBase, shadow, lerpRgb(shadow, darkBase, 0.5));
      withParallax(s, 0.2, () => {
        // Grand rounded-top paned window
        const wx = w * 0.38;
        const wy = h * 0.12;
        const ww = w * 0.44;
        const wh = h * 0.6;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(wx, wy, ww, wh, [ww * 0.42, ww * 0.42, 4, 4]);
        ctx.save();
        ctx.clip();
        const sg = ctx.createLinearGradient(0, wy, 0, wy + wh);
        sg.addColorStop(0, rgba(lerpRgb(darkBase, weather, 0.22 + 0.62 * nat), 0.95));
        sg.addColorStop(0.65, rgba(lerpRgb(shadow, weather, 0.34 + 0.5 * nat), 0.85));
        sg.addColorStop(1, rgba(lerpRgb(darkBase, weather, 0.34 * nat), 0.96));
        ctx.fillStyle = sg;
        ctx.fillRect(wx, wy, ww, wh);
        // Distant blurred skyline
        const rng = seeded(101);
        ctx.fillStyle = rgba(lerpRgb(darkBase, weather, 0.12), 0.72);
        for (let i = 0; i < 11; i++) {
          const bx = wx + i * (ww / 10.5);
          const bw = ww * (0.05 + rng() * 0.06);
          const bh = wh * (0.18 + rng() * 0.32);
          ctx.fillRect(bx, wy + wh - bh, bw, bh);
        }
        ctx.save();
        ctx.translate(wx, wy);
        drawDistantBokeh(ctx, ww, wh, t, 18, bokeh, weather, 0.38 * bright, 0.28, 0.88, 7, 22, 1011, 0, 1, 0);
        ctx.restore();
        drawRainLayer(ctx, w, h, t, 11, 180, 44, weather, 0.44 * bright, 16, 40, 1012, { x: wx, y: wy, w: ww, h: wh });
        ctx.restore();
        ctx.strokeStyle = rgba(lerpRgb(shadow, [0, 0, 0], 0.6), 0.95);
        ctx.lineWidth = 7;
        ctx.stroke();
        // Mullions
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(wx + ww * 0.5, wy);
        ctx.lineTo(wx + ww * 0.5, wy + wh);
        ctx.moveTo(wx, wy + wh * 0.42);
        ctx.lineTo(wx + ww, wy + wh * 0.42);
        ctx.moveTo(wx, wy + wh * 0.72);
        ctx.lineTo(wx + ww, wy + wh * 0.72);
        ctx.stroke();
        ctx.restore();
      });
      withParallax(s, 0.5, () => {
        // Wood-paneled wall left & desk surface
        ctx.fillStyle = rgba(lerpRgb(shadow, [12, 8, 6], 0.58 - 0.3 * nat), 0.94);
        ctx.fillRect(0, 0, w * 0.34, h);
        drawWoodTextureOverlay(ctx, 0, 0, w * 0.34, h, 0.28);
        // Desk ledge
        ctx.fillStyle = rgba(lerpRgb(shadow, [8, 5, 4], 0.64), 0.96);
        ctx.fillRect(0, h * 0.72, w * 0.48, h * 0.28);
        ctx.fillStyle = rgba(key, 0.14);
        ctx.fillRect(0, h * 0.72, w * 0.48, 2);
        // Subtle closed book stack
        ctx.fillStyle = rgba(lerpRgb(shadow, key, 0.18), 0.92);
        ctx.fillRect(w * 0.2, h * 0.695, 58, 12);
        ctx.fillRect(w * 0.21, h * 0.682, 48, 11);
        // Gooseneck brass lamp + warm beam
        const lx = w * 0.17;
        const ly = h * 0.61;
        drawVolumetricCone(ctx, lx, ly + 8, Math.PI * 0.36, 0.88, h * 0.42, key, Math.min(0.85, 0.34 * (1 + 1.2 * nat)) * bright);
        drawPracticalLamp(ctx, lx, ly, Math.min(1.15, h / 720), "gooseneck", key, shadow, flk, bright);
      });
      withParallax(s, 1.0, () => {
        drawSilhouetteCurtains(ctx, w, h, shadow, 0.085, rig.rimGlow);
        drawDustMotes(ctx, w, h, t, 70, dust, 0.38 * bright, 1013);
      });
      return true;
    }

    // 2. Midnight Library — authoritative reference composition!
    case "midnight-library": {
      drawSkyWash(ctx, w, h, darkBase, shadow, lerpRgb(shadow, darkBase, 0.55));
      withParallax(s, 0.22, () => {
        // Twin tall pointed gothic arched windows right
        const wy = h * 0.08;
        const wh = h * 0.65;
        drawGothicArchWindow(ctx, w * 0.67, wy, w * 0.145, wh, darkBase, shadow, weather, bokeh, t, 1021, nat);
        drawGothicArchWindow(ctx, w * 0.835, wy, w * 0.145, wh, darkBase, shadow, weather, bokeh, t, 1022, nat);
        // Rain haze spill just inside gothic sills
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        drawGlowDisc(ctx, w * 0.78, h * 0.5, w * 0.26, weather, (0.12 + 0.2 * nat) * bright);
        ctx.restore();
      });
      withParallax(s, 0.55, () => {
        // Symmetrical dark mahogany arched bookshelf bays left & inner pillar
        drawBookshelfColumn(ctx, 0, h * 0.04, w * 0.28, h * 0.74, 6, shadow, key, 1023);
        drawBookshelfColumn(ctx, w * 0.57, h * 0.04, w * 0.09, h * 0.72, 6, shadow, key, 1024);
        // Arched wooden trim crown over left bay
        ctx.strokeStyle = rgba(lerpRgb(shadow, key, 0.22), 0.45);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(w * 0.14, h * 0.14, w * 0.15, Math.PI, 0);
        ctx.stroke();

        // Library desks left & right
        ctx.fillStyle = rgba(lerpRgb(shadow, [10, 6, 4], 0.65), 0.97);
        ctx.beginPath();
        ctx.moveTo(0, h * 0.73);
        ctx.lineTo(w * 0.34, h * 0.78);
        ctx.lineTo(w * 0.38, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(w * 0.66, h * 0.72);
        ctx.lineTo(w, h * 0.72);
        ctx.lineTo(w, h);
        ctx.lineTo(w * 0.62, h);
        ctx.closePath();
        ctx.fill();
        drawWoodTextureOverlay(ctx, 0, h * 0.72, w, h * 0.28, 0.18);

        // Open book pages lit under left lamp
        ctx.fillStyle = rgba(lerpRgb(key, [255, 248, 232], 0.45), 0.52);
        ctx.beginPath();
        ctx.moveTo(w * 0.16, h * 0.77);
        ctx.lineTo(w * 0.23, h * 0.76);
        ctx.lineTo(w * 0.26, h * 0.8);
        ctx.lineTo(w * 0.18, h * 0.815);
        ctx.closePath();
        ctx.fill();

        // Left double-shaded brass reading lamp + volumetric beam
        const lx = w * 0.13;
        const ly = h * 0.62;
        drawVolumetricCone(ctx, lx, ly + 8, Math.PI * 0.38, 0.95, h * 0.46, key, Math.min(0.9, 0.42 * (1 + 1.1 * nat)) * bright * flk);
        drawPracticalLamp(ctx, lx, ly, Math.min(1.18, h / 700), "pleated", key, shadow, flk, bright);

        // Right banker lamp + tiny flickering votive candle
        const rx = w * 0.79;
        const ry = h * 0.63;
        drawVolumetricCone(ctx, rx, ry + 8, Math.PI * 0.56, 0.82, h * 0.34, key, Math.min(0.8, 0.3 * (1 + 1.1 * nat)) * bright * flk);
        drawPracticalLamp(ctx, rx, ry, Math.min(0.95, h / 760), "banker", key, shadow, flk, bright);
        drawPracticalLamp(ctx, w * 0.875, h * 0.71, Math.min(0.9, h / 780), "candle", key, shadow, 0.9 + Math.sin(t * 9.5) * 0.1, bright);
      });
      withParallax(s, 1.0, () => {
        // Subtle dark bentwood chair silhouette corner lower-left
        ctx.save();
        ctx.strokeStyle = rgba(lerpRgb(shadow, [0, 0, 0], 0.72), 0.94);
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(w * 0.08, h * 0.93, w * 0.075, Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();
        ctx.restore();
        drawDustMotes(ctx, w, h, t, 90, dust, 0.44 * bright, 1029);
      });
      return true;
    }

    // 3. Glass Observatory — panoramic stars, curved steel dome ribs, refractor telescope
    case "glass-observatory": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(darkBase, rig.orbEdge, 0.16), shadow);
      withParallax(s, 0.18, () => {
        drawStarfield(ctx, w, h, t, 160 + Math.round(120 * nat), weather, lerpRgb(rig.orbCore, [255, 240, 210], 0.5 * nat), Math.min(1, 0.82 + 0.3 * nat) * bright, 1031, 0.8);
        // Subtle diagonal Milky Way nebula veil
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.translate(w * 0.5, h * 0.34);
        ctx.rotate(-0.32);
        const ng = ctx.createLinearGradient(0, -h * 0.18, 0, h * 0.18);
        ng.addColorStop(0, "rgba(0,0,0,0)");
        ng.addColorStop(0.5, rgba(lerpRgb(rig.orbEdge, weather, 0.45 + 0.4 * nat), (0.14 + 0.2 * nat) * bright));
        ng.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = ng;
        ctx.fillRect(-w * 0.8, -h * 0.22, w * 1.6, h * 0.44);
        ctx.restore();
        // Sparse faint meteor glint
        const mPeriod = 16;
        const mp = (t % mPeriod) / 1.4;
        if (mp < 1) {
          const mx = w * (0.28 + mp * 0.42);
          const my = h * (0.12 + mp * 0.18);
          ctx.strokeStyle = rgba(weather, (1 - mp) * 0.72 * bright);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(mx - 42, my - 18);
          ctx.lineTo(mx, my);
          ctx.stroke();
        }
      });
      withParallax(s, 0.55, () => {
        // Curved steel observatory dome ribs converging at zenith
        ctx.save();
        const ribColor = lerpRgb(shadow, [12, 16, 26], 0.55);
        for (let i = -3; i <= 3; i++) {
          ctx.strokeStyle = rgba(ribColor, 0.82);
          ctx.lineWidth = i === 0 ? 5 : 4;
          ctx.beginPath();
          ctx.moveTo(w * 0.5, -h * 0.06);
          ctx.quadraticCurveTo(w * (0.5 + i * 0.18), h * 0.3, w * (0.5 + i * 0.22), h * 0.76);
          ctx.stroke();
          ctx.strokeStyle = rgba(weather, (0.18 + 0.5 * nat) * bright);
          ctx.lineWidth = 1 + 1.4 * nat;
          ctx.stroke();
        }
        // Catwalk deck balustrade
        ctx.fillStyle = rgba(ribColor, 0.94);
        ctx.fillRect(0, h * 0.74, w, h * 0.26);
        ctx.strokeStyle = rgba(rig.rimGlow, 0.22 * bright);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.74);
        ctx.lineTo(w, h * 0.74);
        ctx.stroke();
        // Console indicator glow on right railing
        drawGlowDisc(ctx, w * 0.78, h * 0.74, 48 + 30 * nat, key, (0.24 + 0.3 * nat) * bright);
        drawGlowDisc(ctx, w * 0.82, h * 0.74, 24, rig.orbCore, 0.32 * bright);

        // Refracting telescope silhouette left
        ctx.strokeStyle = rgba(lerpRgb(shadow, [8, 10, 14], 0.65), 0.96);
        ctx.lineWidth = 8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(w * 0.19, h * 0.78);
        ctx.lineTo(w * 0.14, h * 0.95);
        ctx.moveTo(w * 0.19, h * 0.78);
        ctx.lineTo(w * 0.24, h * 0.95);
        ctx.stroke();
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.moveTo(w * 0.15, h * 0.69);
        ctx.lineTo(w * 0.32, h * 0.44);
        ctx.stroke();
        ctx.strokeStyle = rgba(weather, 0.34 * bright);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(w * 0.145, h * 0.682);
        ctx.lineTo(w * 0.315, h * 0.432);
        ctx.stroke();
        ctx.restore();
      });
      withParallax(s, 1.0, () => {
        drawDustMotes(ctx, w, h, t, 38, dust, 0.28 * bright, 1039);
      });
      return true;
    }

    // 4. Brutalist Quiet — monumental concrete colonnade, diagonal skylight shaft, wet floor
    case "brutalist-quiet": {
      drawSkyWash(ctx, w, h, darkBase, shadow, lerpRgb(shadow, darkBase, 0.55));
      withParallax(s, 0.2, () => {
        // Tall skylight slit
        ctx.fillStyle = rgba(lerpRgb(weather, darkBase, 0.48), 0.88);
        ctx.fillRect(w * 0.62, 0, w * 0.22, h * 0.76);
      });
      withParallax(s, 0.55, () => {
        const conc = lerpRgb(shadow, [40, 42, 46], 0.42);
        // Back wall & wet slate floor
        ctx.fillStyle = rgba(conc, 0.88);
        ctx.fillRect(0, 0, w * 0.62, h * 0.76);
        ctx.fillRect(w * 0.84, 0, w * 0.16, h * 0.76);
        drawStoneTextureOverlay(ctx, 0, 0, w, h * 0.76, 0.36);

        // Receding square pillars
        for (let i = 0; i < 4; i++) {
          const px = w * (0.08 + i * 0.12);
          const pw = w * (0.075 - i * 0.01);
          const ph = h * (0.8 - i * 0.04);
          ctx.fillStyle = rgba(lerpRgb(conc, [0, 0, 0], 0.25 + i * 0.1), 0.92);
          ctx.fillRect(px, 0, pw, ph);
        }
        // Wet floor reflection
        const fg = ctx.createLinearGradient(0, h * 0.76, 0, h);
        fg.addColorStop(0, rgba(lerpRgb(darkBase, weather, 0.08), 0.95));
        fg.addColorStop(1, rgba(darkBase, 0.98));
        ctx.fillStyle = fg;
        ctx.fillRect(0, h * 0.76, w, h * 0.24);
        // Crisp diagonal skylight shaft
        drawVolumetricCone(ctx, w * 0.73, 0, Math.PI * 0.62, 0.42, h * 1.15, weather, 0.26 * bright);
        // Single hidden warm bench cove glow left
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        drawGlowDisc(ctx, w * 0.16, h * 0.76, 95, key, 0.24 * bright);
        ctx.restore();
      });
      withParallax(s, 1.0, () => {
        ctx.fillStyle = rgba(lerpRgb(darkBase, [0, 0, 0], 0.65), 0.94);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(w * 0.26, 0);
        ctx.lineTo(0, h * 0.2);
        ctx.closePath();
        ctx.fill();
        drawDustMotes(ctx, w, h, t, 28, dust, 0.3 * bright, 1044);
      });
      return true;
    }

    // 5. Archival Reading Room — barrel-vaulted ceiling, twin long tables, 6 receding banker lamps
    case "archival-reading": {
      drawSkyWash(ctx, w, h, darkBase, shadow, darkBase);
      withParallax(s, 0.2, () => {
        // High clerestory rain-streaked arches
        for (let i = 0; i < 5; i++) {
          const ax = w * (0.12 + i * 0.175);
          ctx.fillStyle = rgba(lerpRgb(darkBase, weather, 0.26), 0.78);
          ctx.beginPath();
          ctx.roundRect(ax, h * 0.08, w * 0.11, h * 0.22, [40, 40, 2, 2]);
          ctx.fill();
        }
        drawRainLayer(ctx, w, h, t, 9, 150, 24, weather, 0.32 * bright, 10, 24, 1051, { x: w * 0.1, y: h * 0.08, w: w * 0.8, h: h * 0.22 });
      });
      withParallax(s, 0.55, () => {
        // Barrel-vaulted coffered arches receding to center
        ctx.save();
        for (let i = 0; i < 5; i++) {
          const sc = 1 - i * 0.12;
          ctx.strokeStyle = rgba(lerpRgb(shadow, key, 0.12), 0.45 - i * 0.06);
          ctx.lineWidth = 10 * sc;
          ctx.beginPath();
          ctx.arc(w * 0.5, h * 0.48, w * 0.48 * sc, Math.PI, 0);
          ctx.stroke();
        }
        // Central aisle tables left & right
        ctx.fillStyle = rgba(lerpRgb(shadow, [10, 6, 4], 0.65), 0.96);
        ctx.beginPath();
        ctx.moveTo(w * 0.02, h);
        ctx.lineTo(w * 0.38, h * 0.58);
        ctx.lineTo(w * 0.44, h * 0.58);
        ctx.lineTo(w * 0.26, h);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(w * 0.98, h);
        ctx.lineTo(w * 0.62, h * 0.58);
        ctx.lineTo(w * 0.56, h * 0.58);
        ctx.lineTo(w * 0.74, h);
        ctx.closePath();
        ctx.fill();
        // 6 receding banker lamps (3 per side)
        for (let i = 0; i < 3; i++) {
          const f = i / 2;
          const sc = 0.95 - f * 0.38;
          const ly = h * (0.74 - f * 0.15);
          drawPracticalLamp(ctx, w * (0.14 + f * 0.22), ly, sc, "banker", key, shadow, flk, bright);
          drawPracticalLamp(ctx, w * (0.86 - f * 0.22), ly, sc, "banker", key, shadow, flk, bright);
        }
        ctx.restore();
      });
      withParallax(s, 1.0, () => {
        drawDustMotes(ctx, w, h, t, 65, dust, 0.36 * bright, 1058);
      });
      return true;
    }

    // 6. Late Lab — panoramic night city strip window, benchtop glassware, pendant light
    case "late-lab": {
      drawSkyWash(ctx, w, h, darkBase, shadow, darkBase);
      withParallax(s, 0.2, () => {
        // Horizontal panoramic window
        const wy = h * 0.16;
        const wh = h * 0.52;
        ctx.save();
        ctx.fillStyle = rgba(lerpRgb(darkBase, weather, 0.14), 0.92);
        ctx.fillRect(0, wy, w, wh);
        const rng = seeded(1061);
        for (let i = 0; i < 20; i++) {
          const bx = i * (w / 19);
          const bw = w * (0.03 + rng() * 0.045);
          const bh = wh * (0.28 + rng() * 0.55);
          ctx.fillStyle = rgba(lerpRgb(darkBase, [10, 14, 24], 0.55), 0.92);
          ctx.fillRect(bx, wy + wh - bh, bw, bh);
        }
        ctx.save();
        ctx.translate(0, wy);
        drawDistantBokeh(ctx, w, wh, t, 28, bokeh, weather, 0.36 * bright, 0.32, 0.94, 4, 15, 1062, 0, 1, 0);
        ctx.restore();
        drawRainLayer(ctx, w, h, t, 6, 160, 34, weather, 0.34 * bright, 14, 34, 1063, { x: 0, y: wy, w, h: wh });
        ctx.restore();
      });
      withParallax(s, 0.55, () => {
        // Benchtop
        ctx.fillStyle = rgba(lerpRgb(shadow, [8, 12, 18], 0.7), 0.98);
        ctx.fillRect(0, h * 0.72, w, h * 0.28);
        ctx.strokeStyle = rgba(weather, 0.2 * bright);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.72);
        ctx.lineTo(w, h * 0.72);
        ctx.stroke();

        // Translucent conical flask & beaker outlines left/right
        const drawFlask = (fx: number, fy: number, sc: number) => {
          ctx.save();
          ctx.strokeStyle = rgba(weather, 0.42 * bright);
          ctx.fillStyle = rgba(rig.orbCore, 0.08 * bright);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(fx - 7 * sc, fy - 42 * sc);
          ctx.lineTo(fx - 7 * sc, fy - 24 * sc);
          ctx.lineTo(fx - 22 * sc, fy + 8 * sc);
          ctx.lineTo(fx + 22 * sc, fy + 8 * sc);
          ctx.lineTo(fx + 7 * sc, fy - 24 * sc);
          ctx.lineTo(fx + 7 * sc, fy - 42 * sc);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        };
        drawFlask(w * 0.2, h * 0.71, 1.1);
        drawFlask(w * 0.255, h * 0.715, 0.75);
        drawFlask(w * 0.8, h * 0.71, 1.0);
        // Overhead pendant light cone
        drawVolumetricCone(ctx, w * 0.22, h * 0.14, Math.PI * 0.5, 0.65, h * 0.62, key, 0.26 * bright);
        drawPracticalLamp(ctx, w * 0.22, h * 0.14, 1.0, "pendant", key, shadow, 1, bright);
        // Steel window mullions
        ctx.fillStyle = rgba(lerpRgb(shadow, [0, 0, 0], 0.55), 0.9);
        ctx.fillRect(w * 0.34, h * 0.16, 6, h * 0.56);
        ctx.fillRect(w * 0.66, h * 0.16, 6, h * 0.56);
      });
      withParallax(s, 1.0, () => {
        drawDustMotes(ctx, w, h, t, 32, dust, 0.28 * bright, 1068);
      });
      return true;
    }

    // 7. Kyoto Rain — pagoda eaves, glowing shoji screen, hanging lanterns, stepping stones, puddle ripples
    case "kyoto-rain": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(shadow, weather, 0.18), lerpRgb(darkBase, weather, 0.12));
      withParallax(s, 0.2, () => {
        // Distant misty temple roof silhouette
        ctx.fillStyle = rgba(lerpRgb(shadow, darkBase, 0.5), 0.78);
        ctx.beginPath();
        ctx.moveTo(w * 0.44, h * 0.54);
        ctx.quadraticCurveTo(w * 0.6, h * 0.42, w * 0.76, h * 0.54);
        ctx.lineTo(w * 0.7, h * 0.56);
        ctx.lineTo(w * 0.7, h * 0.74);
        ctx.lineTo(w * 0.5, h * 0.74);
        ctx.lineTo(w * 0.5, h * 0.56);
        ctx.closePath();
        ctx.fill();
        drawRainLayer(ctx, w, h, t, 14, 240, 88, weather, 0.46 * bright, 18, 46, 2011);
      });
      withParallax(s, 0.55, () => {
        // Glowing shoji lattice screen left
        const sx = 0;
        const sy = h * 0.2;
        const sw = w * 0.22;
        const sh = h * 0.56;
        const sg = ctx.createLinearGradient(0, sy, sw, sy + sh);
        sg.addColorStop(0, rgba(key, 0.36 * bright));
        sg.addColorStop(0.6, rgba(key, 0.52 * bright));
        sg.addColorStop(1, rgba(lerpRgb(shadow, key, 0.3), 0.42 * bright));
        ctx.fillStyle = sg;
        ctx.fillRect(sx, sy, sw, sh);
        ctx.strokeStyle = rgba(lerpRgb(shadow, [0, 0, 0], 0.65), 0.9);
        ctx.lineWidth = 2.6;
        for (let r = 0; r <= 6; r++) {
          ctx.beginPath();
          ctx.moveTo(sx, sy + (sh * r) / 6);
          ctx.lineTo(sx + sw, sy + (sh * r) / 6);
          ctx.stroke();
        }
        for (let c = 0; c <= 4; c++) {
          ctx.beginPath();
          ctx.moveTo(sx + (sw * c) / 4, sy);
          ctx.lineTo(sx + (sw * c) / 4, sy + sh);
          ctx.stroke();
        }

        // Wet courtyard floor & stepping stones
        const fg = ctx.createLinearGradient(0, h * 0.73, 0, h);
        fg.addColorStop(0, rgba(lerpRgb(darkBase, weather, 0.14), 0.9));
        fg.addColorStop(1, rgba(darkBase, 0.98));
        ctx.fillStyle = fg;
        ctx.fillRect(0, h * 0.73, w, h * 0.27);
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = rgba(lerpRgb(shadow, key, 0.08 + i * 0.01), 0.72);
          ctx.beginPath();
          ctx.ellipse(w * (0.28 + i * 0.1), h * (0.86 - i * 0.016), 34 - i * 2, 10 - i * 0.6, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Stone toro lantern right
        drawPracticalLamp(ctx, w * 0.79, h * 0.66, Math.min(1.2, h / 650), "stone-lantern", key, shadow, flk, bright);

        // Sweeping pagoda eaves overhead
        ctx.fillStyle = rgba(lerpRgb(shadow, [0, 0, 0], 0.7), 0.96);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(w, 0);
        ctx.lineTo(w, h * 0.12);
        ctx.quadraticCurveTo(w * 0.5, h * 0.22, 0, h * 0.16);
        ctx.closePath();
        ctx.fill();

        // 3 softly swaying hanging chochin lanterns
        const lXs = [0.28, 0.42, 0.66];
        lXs.forEach((lx, i) => {
          const sway = Math.sin(t * 1.1 + i * 1.6) * 0.05;
          drawHangingLantern(ctx, w * lx, h * 0.22, Math.min(1.05, h / 700), key, shadow, flk, sway);
        });
      });
      withParallax(s, 1.0, () => {
        drawWaterRipples(ctx, w, h, t, 12, weather, 0.44 * bright, 0.76, 0.95, 2018);
        drawDustMotes(ctx, w, h, t, 34, dust, 0.26 * bright, 2019);
      });
      return true;
    }

    // 8. Tin Roof Downpour — corrugated angled roof, heavy cascading drips, warm cabin window
    case "tin-roof-downpour": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(shadow, weather, 0.22), darkBase);
      withParallax(s, 0.2, () => {
        // Distant wet treeline
        for (let i = 0; i < 16; i++) {
          drawConiferTree(ctx, (i / 15) * w, h * 0.8, 120 + (i % 3) * 40, 62, lerpRgb(darkBase, shadow, 0.5), Math.sin(t * 0.9 + i) * 0.015);
        }
        drawRainLayer(ctx, w, h, t, 17, 300, 140, weather, 0.52 * bright, 22, 54, 2021);
      });
      withParallax(s, 0.55, () => {
        // Glowing cabin window lower-left
        ctx.fillStyle = rgba(lerpRgb(shadow, [10, 6, 4], 0.68), 0.96);
        ctx.fillRect(0, h * 0.42, w * 0.22, h * 0.58);
        const wg = ctx.createRadialGradient(w * 0.1, h * 0.66, 4, w * 0.1, h * 0.66, w * 0.16);
        wg.addColorStop(0, rgba(key, 0.78 * bright));
        wg.addColorStop(0.65, rgba(key, 0.32 * bright));
        wg.addColorStop(1, rgba(shadow, 0.8));
        ctx.fillStyle = wg;
        ctx.fillRect(w * 0.04, h * 0.55, w * 0.13, h * 0.2);
        // Corrugated diagonal tin roof overhang
        ctx.save();
        ctx.fillStyle = rgba(lerpRgb(shadow, [24, 28, 36], 0.45), 0.96);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(w, 0);
        ctx.lineTo(w, h * 0.14);
        ctx.lineTo(0, h * 0.32);
        ctx.closePath();
        ctx.fill();
        // Corrugated flutes catching twilight sheen
        for (let i = 0; i < 28; i++) {
          const rx = (i / 27) * w;
          const ry = h * (0.32 - (i / 27) * 0.18);
          ctx.strokeStyle = rgba(weather, 0.16 * bright);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(rx, 0);
          ctx.lineTo(rx - 18, ry);
          ctx.stroke();
        }
        ctx.restore();
      });
      withParallax(s, 1.0, () => {
        // Cascading drips off the scalloped roof edge
        const rng = seeded(2028);
        for (let i = 0; i < 24; i++) {
          const u = rng();
          const dx = u * w;
          const startY = h * (0.32 - u * 0.18);
          const fall = ((t * (1.2 + rng() * 1.1) + rng() * 5) % 1);
          const dy = startY + fall * (h - startY);
          ctx.strokeStyle = rgba(weather, (1 - fall * 0.5) * 0.55 * bright);
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(dx, dy - 16);
          ctx.lineTo(dx, dy);
          ctx.stroke();
        }
        drawWaterRipples(ctx, w, h, t, 8, weather, 0.34 * bright, 0.84, 0.97, 2029);
      });
      return true;
    }

    // 9. Train Window Rain — rounded passenger bezel, fast streaking lights, sliding beads
    case "train-window-rain": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(shadow, weather, 0.16), darkBase);
      const swayY = s.reducedMotion ? 0 : Math.sin(t * 7.5) * 0.8;
      ctx.save();
      ctx.translate(0, swayY);
      // Window interior mask
      const padX = w * 0.04;
      const padY = h * 0.05;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(padX, padY, w - padX * 2, h - padY * 2, 28);
      ctx.clip();
      // Passing misty hills
      drawMountainRange(ctx, w, h, h * 0.68, 42, lerpRgb(darkBase, shadow, 0.45), weather, 0.1, 2031, 14);
      // Fast horizontally streaking station/town bokeh lights
      drawDistantBokeh(ctx, w, h, t, 26, bokeh, key, 0.55 * bright, 0.38, 0.78, 8, 28, 2032, 0, 1, -0.35);
      // Streak smears
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const rng = seeded(2033);
      for (let i = 0; i < 16; i++) {
        const y = h * (0.42 + rng() * 0.32);
        const sp = 0.25 + rng() * 0.45;
        const x = (1.3 - ((t * sp + rng() * 2) % 1.6)) * w;
        const len = 70 + rng() * 140;
        ctx.strokeStyle = rgba(i % 2 === 0 ? bokeh : weather, 0.3 * bright);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + len, y);
        ctx.stroke();
      }
      ctx.restore();
      drawRainLayer(ctx, w, h, t, 22, 260, 68, weather, 0.46 * bright, 16, 40, 2034);
      drawSlidingGlassDrops(ctx, w, h, t, 36, weather, 0.55 * bright, 2035);
      ctx.restore();

      // Thick rounded train window bezel
      ctx.strokeStyle = rgba(lerpRgb(shadow, [12, 14, 20], 0.7), 0.98);
      ctx.lineWidth = Math.max(26, w * 0.045);
      ctx.beginPath();
      ctx.roundRect(padX * 0.5, padY * 0.5, w - padX, h - padY, 34);
      ctx.stroke();
      ctx.strokeStyle = rgba(weather, 0.2 * bright);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(padX, padY, w - padX * 2, h - padY * 2, 28);
      ctx.stroke();
      ctx.restore();
      return true;
    }

    // 10. Coastal Storm — brooding sea horizon, rolling surf, distant lighthouse beam
    case "coastal-storm": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(shadow, weather, 0.24), darkBase);
      withParallax(s, 0.2, () => {
        // Rare subtle lightning horizon pulse
        const flash = Math.pow(Math.max(0, Math.sin(t * 0.41)), 28) * 0.35 * bright;
        if (flash > 0.01) {
          ctx.fillStyle = rgba(weather, flash);
          ctx.fillRect(0, 0, w, h * 0.68);
        }
        // Distant lighthouse silhouette + rotating beam
        const lhX = w * 0.82;
        const lhY = h * 0.56;
        ctx.fillStyle = rgba(lerpRgb(darkBase, [0, 0, 0], 0.6), 0.94);
        ctx.beginPath();
        ctx.moveTo(lhX - 8, lhY + 36);
        ctx.lineTo(lhX - 5, lhY);
        ctx.lineTo(lhX + 5, lhY);
        ctx.lineTo(lhX + 8, lhY + 36);
        ctx.closePath();
        ctx.fill();
        const beamAngle = Math.sin(t * 0.48) * 0.35;
        drawVolumetricCone(ctx, lhX, lhY + 2, Math.PI + beamAngle, 0.22, w * 0.65, key, 0.24 * bright);
        drawRainLayer(ctx, w, h, t, 24, 310, 120, weather, 0.46 * bright, 20, 48, 2041);
      });
      withParallax(s, 0.55, () => {
        for (let i = 0; i < 4; i++) {
          const yBase = h * (0.65 + i * 0.085);
          drawDuneRidge(ctx, w, h, yBase, 14 + i * 4, 2.5 + i * 0.4, t * (0.6 + i * 0.14) + i, lerpRgb(darkBase, weather, 0.08 + i * 0.03), weather, 0.22 * bright);
        }
      });
      return true;
    }

    // 11. Greenhouse Drizzle — glass botanical arches, lush leaf silhouettes, gentle droplets
    case "greenhouse-drizzle": {
      drawSkyWash(ctx, w, h, lerpRgb(darkBase, weather, 0.18), shadow, darkBase);
      withParallax(s, 0.2, () => {
        drawRainLayer(ctx, w, h, t, 7, 140, 54, weather, 0.34 * bright, 12, 28, 2051);
      });
      withParallax(s, 0.5, () => {
        // Glass conservatory arched mullions
        ctx.strokeStyle = rgba(lerpRgb(shadow, [16, 22, 18], 0.5), 0.78);
        ctx.lineWidth = 4;
        for (let i = 0; i < 7; i++) {
          const gx = (i / 6) * w;
          ctx.beginPath();
          ctx.moveTo(gx, h);
          ctx.lineTo(gx, h * 0.28);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.52, w * 0.56, Math.PI, 0);
        ctx.stroke();
        // Lush botanical leaf silhouettes flanking bottom corners
        const leafCol = lerpRgb(shadow, rig.orbMid, 0.16);
        const rng = seeded(2055);
        for (let i = 0; i < 16; i++) {
          const side = i < 8 ? 0 : 1;
          const bx = side === 0 ? rng() * w * 0.24 : w - rng() * w * 0.24;
          const by = h * (0.58 + rng() * 0.42);
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate((side === 0 ? 0.4 : -0.4) + Math.sin(t * 0.8 + i) * 0.06);
          ctx.fillStyle = rgba(leafCol, 0.82);
          ctx.beginPath();
          ctx.ellipse(0, -28, 12 + rng() * 8, 36 + rng() * 14, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      });
      withParallax(s, 1.0, () => {
        drawSlidingGlassDrops(ctx, w, h, t, 26, weather, 0.42 * bright, 2058);
        drawDustMotes(ctx, w, h, t, 44, dust, 0.34 * bright, 2059);
      });
      return true;
    }

    // 12. Alleyway Neon Rain — canyon walls, glowing vertical signs, wet asphalt reflections
    case "alleyway-neon-rain": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(shadow, rig.orbEdge, 0.14), darkBase);
      withParallax(s, 0.2, () => {
        drawDistantBokeh(ctx, w, h, t, 30, bokeh, rig.orbEdge, 0.4 * bright, 0.18, 0.72, 6, 26, 2061, 0.18, 0.82, 0);
        drawRainLayer(ctx, w, h, t, 15, 270, 94, weather, 0.46 * bright, 16, 42, 2062);
      });
      withParallax(s, 0.55, () => {
        // Flanking tall building facades converging softly
        const wall = lerpRgb(shadow, [10, 8, 14], 0.6);
        ctx.fillStyle = rgba(wall, 0.96);
        ctx.fillRect(0, 0, w * 0.2, h);
        ctx.fillRect(w * 0.8, 0, w * 0.2, h);
        // Glowing vertical theme-matched signage bars
        const signs = [
          { x: w * 0.17, y: h * 0.24, h: h * 0.2, col: rig.orbMid },
          { x: w * 0.21, y: h * 0.38, h: h * 0.14, col: weather },
          { x: w * 0.82, y: h * 0.22, h: h * 0.22, col: rig.orbEdge },
          { x: w * 0.78, y: h * 0.42, h: h * 0.12, col: key }
        ];
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        for (const sg of signs) {
          drawGlowDisc(ctx, sg.x, sg.y + sg.h * 0.5, 58, sg.col, 0.34 * bright);
          ctx.fillStyle = rgba(lerpRgb(sg.col, [255, 255, 255], 0.35), 0.85 * bright);
          ctx.fillRect(sg.x - 4, sg.y, 8, sg.h);
          // Wet asphalt mirrored reflection below
          ctx.fillStyle = rgba(sg.col, 0.14 * bright);
          ctx.fillRect(sg.x - 10, h * 0.75, 20, h * 0.25);
        }
        ctx.restore();
      });
      withParallax(s, 1.0, () => {
        drawWaterRipples(ctx, w, h, t, 10, weather, 0.32 * bright, 0.76, 0.96, 2068);
      });
      return true;
    }

    // 13. Driftwood Shore — calm twilight horizon, moon reflection, slow layered waves
    case "driftwood-shore": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(shadow, weather, 0.22), lerpRgb(darkBase, key, 0.14));
      withParallax(s, 0.2, () => {
        drawCrescentMoon(ctx, w * 0.74, h * 0.22, 22, weather, darkBase, bright);
        // Distant headland silhouette
        drawMountainRange(ctx, w, h, h * 0.58, 28, lerpRgb(shadow, darkBase, 0.45), weather, 0.14, 3011, 10);
      });
      withParallax(s, 0.55, () => {
        for (let i = 0; i < 4; i++) {
          const yBase = h * (0.62 + i * 0.08);
          drawDuneRidge(ctx, w, h, yBase, 8 + i * 3, 2.2, t * (0.35 + i * 0.08) + i * 1.4, lerpRgb(darkBase, rig.orbMid, 0.08 + i * 0.02), weather, 0.24 * bright);
        }
        // Subtle moonlight shimmer column on water
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        for (let i = 0; i < 12; i++) {
          const ry = h * (0.64 + i * 0.028);
          const rw = 18 + i * 7 + Math.sin(t * 2 + i) * 10;
          ctx.fillStyle = rgba(weather, (0.28 - i * 0.018) * bright);
          ctx.fillRect(w * 0.74 - rw / 2, ry, rw, 2.2);
        }
        ctx.restore();
      });
      return true;
    }

    // 14. Low Tide — quiet starry beach, receding surf ribbon, crescent moon
    case "low-tide": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(darkBase, rig.orbEdge, 0.12), shadow);
      withParallax(s, 0.18, () => {
        drawStarfield(ctx, w, h, t, 110, weather, dust, 0.72 * bright, 3021, 0.62);
        drawCrescentMoon(ctx, w * 0.26, h * 0.22, 20, key, darkBase, bright);
      });
      withParallax(s, 0.55, () => {
        for (let i = 0; i < 3; i++) {
          drawDuneRidge(ctx, w, h, h * (0.66 + i * 0.095), 7 + i * 2, 1.8, t * 0.28 + i * 2.1, lerpRgb(darkBase, shadow, 0.4 + i * 0.15), weather, 0.28 * bright);
        }
      });
      return true;
    }

    // 15. Solstice Pond — golden twilight reeds, water ripples, fireflies
    case "solstice-pond": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(shadow, key, 0.18), darkBase);
      withParallax(s, 0.25, () => {
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        drawGlowDisc(ctx, w * 0.5, h * 0.62, w * 0.36, key, 0.2 * bright);
        ctx.restore();
      });
      withParallax(s, 0.55, () => {
        const wg = ctx.createLinearGradient(0, h * 0.62, 0, h);
        wg.addColorStop(0, rgba(lerpRgb(darkBase, key, 0.16), 0.9));
        wg.addColorStop(1, rgba(darkBase, 0.98));
        ctx.fillStyle = wg;
        ctx.fillRect(0, h * 0.62, w, h * 0.38);
        drawWaterRipples(ctx, w, h, t, 10, key, 0.34 * bright, 0.66, 0.94, 3032);
        // Silhouetted lakeside reeds
        ctx.strokeStyle = rgba(lerpRgb(shadow, [0, 0, 0], 0.65), 0.92);
        ctx.lineWidth = 2.6;
        for (let i = 0; i < 14; i++) {
          const rx = i < 7 ? w * (0.03 + i * 0.025) : w * (0.8 + (i - 7) * 0.028);
          const sway = Math.sin(t * 0.9 + i * 0.8) * 8;
          ctx.beginPath();
          ctx.moveTo(rx, h);
          ctx.quadraticCurveTo(rx + sway * 0.5, h * 0.78, rx + sway, h * (0.58 + (i % 3) * 0.06));
          ctx.stroke();
        }
      });
      withParallax(s, 1.0, () => {
        drawFireflies(ctx, w, h, t, 22, key, 0.68 * bright, 0.38, 0.86, 3038);
      });
      return true;
    }

    // 16. Mountain Brook — terraced alpine valley, winding glowing stream, pine banks
    case "mountain-brook": {
      drawSkyWash(ctx, w, h, lerpRgb(darkBase, weather, 0.14), shadow, darkBase);
      withParallax(s, 0.2, () => {
        drawMountainRange(ctx, w, h, h * 0.48, 86, lerpRgb(shadow, weather, 0.18), weather, 0.22, 3041, 14);
      });
      withParallax(s, 0.55, () => {
        // Winding illuminated stream descending toward viewer
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(w * 0.48, h * 0.5);
        ctx.bezierCurveTo(w * 0.42, h * 0.64, w * 0.6, h * 0.78, w * 0.44, h);
        ctx.lineTo(w * 0.64, h);
        ctx.bezierCurveTo(w * 0.72, h * 0.78, w * 0.52, h * 0.64, w * 0.54, h * 0.5);
        ctx.closePath();
        const sg = ctx.createLinearGradient(0, h * 0.5, 0, h);
        sg.addColorStop(0, rgba(weather, 0.26 * bright));
        sg.addColorStop(1, rgba(rig.orbMid, 0.18 * bright));
        ctx.fillStyle = sg;
        ctx.fill();
        ctx.restore();
        for (let i = 0; i < 8; i++) {
          const left = i < 4;
          const tx = left ? w * (0.04 + i * 0.08) : w * (0.72 + (i - 4) * 0.08);
          drawConiferTree(ctx, tx, h * 0.86, 150 + (i % 3) * 40, 72, lerpRgb(darkBase, shadow, 0.5), Math.sin(t * 0.8 + i) * 0.015);
        }
      });
      withParallax(s, 1.0, () => {
        drawDustMotes(ctx, w, h, t, 36, dust, 0.34 * bright, 3048);
      });
      return true;
    }

    // 17. Underwater Drift — sunlit caustic rays from surface above, rising bubble streams
    case "underwater-drift": {
      drawSkyWash(ctx, w, h, lerpRgb(darkBase, weather, 0.28), lerpRgb(darkBase, rig.orbMid, 0.18), lerpRgb(darkBase, [0, 0, 0], 0.55));
      withParallax(s, 0.2, () => {
        for (let i = 0; i < 5; i++) {
          const rx = w * (0.14 + i * 0.18 + Math.sin(t * 0.3 + i) * 0.04);
          drawVolumetricCone(ctx, rx, -20, Math.PI * 0.5 + (i - 2) * 0.06, 0.26, h * 0.88, weather, 0.18 * bright);
        }
      });
      withParallax(s, 0.6, () => {
        // Rising soft bubbles
        const rng = seeded(3052);
        for (let i = 0; i < 46; i++) {
          const sp = 0.05 + rng() * 0.09;
          const by = 1.05 - ((rng() + t * sp) % 1.15);
          const bx = rng() * w + Math.sin(t * 1.4 + i) * 14;
          const r = 1.5 + rng() * 5.2;
          ctx.strokeStyle = rgba(weather, 0.28 * bright);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(bx, by * h, r, 0, Math.PI * 2);
          ctx.stroke();
        }
      });
      return true;
    }

    // 18. Harbor Fog — wooden pier pilings receding into mist, single warm dock lantern
    case "harbor-fog": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(shadow, weather, 0.24), darkBase);
      withParallax(s, 0.2, () => {
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        for (let i = 0; i < 3; i++) {
          drawGlowDisc(ctx, w * (0.2 + i * 0.3 + Math.sin(t * 0.16 + i) * 0.04), h * 0.56, w * 0.32, weather, 0.12 * bright);
        }
        ctx.restore();
      });
      withParallax(s, 0.55, () => {
        // Wooden pier pilings receding toward center
        const pilings = [
          { x: 0.14, w: 22, h: 0.42 },
          { x: 0.24, w: 16, h: 0.34 },
          { x: 0.32, w: 12, h: 0.26 },
          { x: 0.86, w: 22, h: 0.42 },
          { x: 0.76, w: 16, h: 0.34 }
        ];
        ctx.fillStyle = rgba(lerpRgb(shadow, [12, 10, 10], 0.6), 0.94);
        for (const p of pilings) {
          ctx.fillRect(w * p.x - p.w / 2, h * (1 - p.h), p.w, h * p.h);
        }
        // Single glowing harbor beacon lantern on left piling
        drawHangingLantern(ctx, w * 0.18, h * 0.62, 1.0, key, shadow, flk, Math.sin(t * 1.2) * 0.04);
      });
      withParallax(s, 1.0, () => {
        drawWaterRipples(ctx, w, h, t, 8, weather, 0.28 * bright, 0.72, 0.96, 3068);
      });
      return true;
    }

    // 19. Pine Canopy — 4 parallax tiers of conifers, diagonal canopy shafts, drifting pollen
    case "pine-canopy": {
      drawSkyWash(ctx, w, h, lerpRgb(darkBase, weather, 0.16), shadow, darkBase);
      withParallax(s, 0.2, () => {
        for (let i = 0; i < 4; i++) {
          drawVolumetricCone(ctx, w * (0.28 + i * 0.16), -20, Math.PI * 0.62, 0.22, h * 1.15, key, 0.22 * bright);
        }
      });
      withParallax(s, 0.5, () => {
        const tiers = [
          { y: 0.88, h: 260, col: lerpRgb(shadow, weather, 0.08), count: 8 },
          { y: 0.96, h: 340, col: lerpRgb(shadow, darkBase, 0.48), count: 7 }
        ];
        for (const tr of tiers) {
          for (let i = 0; i < tr.count; i++) {
            const left = i < tr.count / 2;
            const tx = left ? (i / (tr.count / 2)) * w * 0.34 : w - ((i - tr.count / 2) / (tr.count / 2)) * w * 0.34;
            drawConiferTree(ctx, tx, h * tr.y, tr.h + (i % 2) * 65, 110, tr.col, Math.sin(t * 0.7 + i) * 0.015);
          }
        }
      });
      withParallax(s, 1.0, () => {
        drawDustMotes(ctx, w, h, t, 55, dust, 0.4 * bright, 4019);
      });
      return true;
    }

    // 20. Nordic Mist — fjord walls, subtle aurora wisp, birch trunks flanking edges
    case "nordic-mist": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(darkBase, weather, 0.24), shadow);
      withParallax(s, 0.18, () => {
        // Subtle aurora wisp ribbon above peaks
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.beginPath();
        for (let x = 0; x <= w + 28; x += 28) {
          const y = h * 0.24 + Math.sin(x * 0.004 + t * 0.42) * 32;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = rgba(rig.orbEdge, 0.26 * bright);
        ctx.lineWidth = 42;
        ctx.stroke();
        ctx.restore();
        drawMountainRange(ctx, w, h, h * 0.62, 130, lerpRgb(shadow, darkBase, 0.35), weather, 0.26, 4021, 14);
        drawMountainRange(ctx, w, h, h * 0.68, 92, lerpRgb(shadow, darkBase, 0.6), weather, 0.16, 4022, 12);
      });
      withParallax(s, 0.55, () => {
        // Rolling luminous mist ribbons
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        for (let i = 0; i < 3; i++) {
          drawGlowDisc(ctx, w * (0.2 + i * 0.3 + Math.sin(t * 0.18 + i) * 0.08), h * (0.58 + i * 0.07), w * 0.34, weather, 0.14 * bright);
        }
        ctx.restore();
      });
      withParallax(s, 1.0, () => {
        // Slender birch trunks left & right
        const birches = [0.06, 0.1, 0.9, 0.94];
        birches.forEach((bx, i) => {
          const x = w * bx;
          const bw = i % 2 === 0 ? 14 : 9;
          ctx.fillStyle = rgba(lerpRgb(weather, [215, 222, 232], 0.4), 0.72);
          ctx.fillRect(x, 0, bw, h);
          ctx.fillStyle = rgba(darkBase, 0.7);
          for (let d = 0; d < 12; d++) {
            ctx.fillRect(x + 1, (d / 12) * h + (i * 19) % 40, bw * 0.62, 3);
          }
        });
      });
      return true;
    }

    // 21. Alpine Dusk — 4 jagged mountain ranges with alpenglow rims + 1 cozy cabin pinpoint
    case "alpine-dusk": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(rig.orbEdge, shadow, 0.58), lerpRgb(key, shadow, 0.52));
      withParallax(s, 0.18, () => {
        drawStarfield(ctx, w, h, t, 110, weather, dust, 0.72 * bright, 4031, 0.46);
      });
      withParallax(s, 0.35, () => {
        drawMountainRange(ctx, w, h, h * 0.58, 120, lerpRgb(shadow, weather, 0.14), key, 0.36, 4032, 16);
        drawMountainRange(ctx, w, h, h * 0.68, 96, lerpRgb(shadow, rig.orbMid, 0.12), key, 0.28, 4033, 14);
      });
      withParallax(s, 0.65, () => {
        drawMountainRange(ctx, w, h, h * 0.78, 74, lerpRgb(shadow, darkBase, 0.55), weather, 0.16, 4034, 14);
        // Tiny solitary alpine cabin window pinpoint
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        drawGlowDisc(ctx, w * 0.72, h * 0.74, 26, key, 0.55 * bright * flk);
        ctx.fillStyle = rgba(lerpRgb(key, [255, 250, 232], 0.55), 0.96);
        ctx.fillRect(w * 0.72 - 3, h * 0.74 - 2.5, 6, 5);
        ctx.restore();
      });
      return true;
    }

    // 22. Desert Night — 180 stars, crescent moon, 4 S-curved lit-crest sand dunes, dust streamers
    case "desert-night": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(darkBase, rig.orbEdge, 0.14), lerpRgb(shadow, darkBase, 0.45));
      withParallax(s, 0.16, () => {
        drawStarfield(ctx, w, h, t, 180, weather, dust, 0.85 * bright, 4041, 0.62);
        drawCrescentMoon(ctx, w * 0.76, h * 0.22, 26, weather, darkBase, bright);
        // Rare slow shooting star
        const sp = (t % 20) / 1.8;
        if (sp < 1) {
          const sx = w * (0.18 + sp * 0.36);
          const sy = h * (0.16 + sp * 0.12);
          ctx.strokeStyle = rgba(weather, (1 - sp) * 0.65 * bright);
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(sx - 38, sy - 12);
          ctx.lineTo(sx, sy);
          ctx.stroke();
        }
      });
      withParallax(s, 0.5, () => {
        drawDuneRidge(ctx, w, h, h * 0.58, 32, 2.1, 0.2, lerpRgb(shadow, rig.orbMid, 0.12), weather, 0.32 * bright);
        drawDuneRidge(ctx, w, h, h * 0.68, 36, 1.8, 1.6, lerpRgb(shadow, rig.orbMid, 0.08), rig.orbCore, 0.38 * bright);
        drawDuneRidge(ctx, w, h, h * 0.78, 28, 2.3, 3.1, lerpRgb(shadow, darkBase, 0.48), key, 0.32 * bright);
        drawDuneRidge(ctx, w, h, h * 0.88, 22, 1.6, 4.4, lerpRgb(darkBase, [0, 0, 0], 0.42), rig.rimGlow, 0.22 * bright);
      });
      withParallax(s, 1.0, () => {
        // Horizontal wind-blown glowing dust streamers across foreground ridge
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        for (let i = 0; i < 6; i++) {
          const sy = h * (0.76 + i * 0.032);
          const sx = ((t * (28 + i * 9) + i * 240) % (w + 240)) - 120;
          ctx.strokeStyle = rgba(dust, 0.16 * bright);
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + 130, sy - 4);
          ctx.stroke();
        }
        ctx.restore();
      });
      return true;
    }

    // 23. Bamboo Grove — misty backlighting, 3 planes of segmented bamboo culms, falling leaves
    case "bamboo-grove": {
      drawSkyWash(ctx, w, h, lerpRgb(darkBase, weather, 0.16), lerpRgb(shadow, rig.orbMid, 0.14), darkBase);
      withParallax(s, 0.2, () => {
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        drawGlowDisc(ctx, w * 0.5, h * 0.44, w * 0.38, weather, 0.22 * bright);
        ctx.restore();
      });
      withParallax(s, 0.5, () => {
        const rng = seeded(4052);
        for (let i = 0; i < 18; i++) {
          const side = i < 9 ? rng() * 0.34 : 0.66 + rng() * 0.34;
          const sway = Math.sin(t * 0.8 + i) * (5 + bass * 4);
          drawBambooStalk(ctx, side * w, h, h * (0.85 + rng() * 0.2), 6 + rng() * 10, lerpRgb(shadow, rig.orbMid, 0.12), weather, sway);
        }
      });
      withParallax(s, 1.0, () => {
        drawBambooStalk(ctx, w * 0.04, h, h * 1.05, 18, lerpRgb(darkBase, shadow, 0.6), rig.rimGlow, Math.sin(t * 0.6) * 6);
        drawBambooStalk(ctx, w * 0.96, h, h * 1.05, 18, lerpRgb(darkBase, shadow, 0.6), rig.rimGlow, Math.cos(t * 0.6) * 6);
        // Tumbling falling leaves
        const rng = seeded(4058);
        for (let i = 0; i < 20; i++) {
          const ly = ((rng() + t * 0.045) % 1.1) * h;
          const lx = ((rng() * w) + Math.sin(t * 1.2 + i) * 32 + w) % w;
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(t * 0.8 + i);
          ctx.fillStyle = rgba(lerpRgb(shadow, weather, 0.42), 0.55 * bright);
          ctx.beginPath();
          ctx.ellipse(0, 0, 7, 2.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      });
      return true;
    }

    // 24. Meadow Wind — starry horizon, rolling hill crest, swaying grass waves, fireflies
    case "meadow-wind": {
      drawSkyWash(ctx, w, h, darkBase, lerpRgb(darkBase, weather, 0.14), shadow);
      withParallax(s, 0.18, () => {
        drawStarfield(ctx, w, h, t, 80, weather, dust, 0.6 * bright, 4061, 0.56);
      });
      withParallax(s, 0.55, () => {
        drawDuneRidge(ctx, w, h, h * 0.66, 22, 1.5, 0.8, lerpRgb(shadow, darkBase, 0.45), weather, 0.16 * bright);
        // 120 curved swaying grass blades
        ctx.save();
        const bladeCol = lerpRgb(shadow, rig.orbMid, 0.22);
        const rng = seeded(4063);
        ctx.lineCap = "round";
        for (let i = 0; i < 120; i++) {
          const gx = (i / 119) * w;
          const gy = h * (0.72 + Math.sin(i * 0.18) * 0.03 + rng() * 0.18);
          const gh = 24 + rng() * 44;
          const bend = Math.sin(t * 1.4 - gx * 0.012) * (10 + amEnv * 8);
          ctx.strokeStyle = rgba(i % 4 === 0 ? weather : bladeCol, i % 4 === 0 ? 0.24 * bright : 0.72);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(gx, gy);
          ctx.quadraticCurveTo(gx + bend * 0.5, gy - gh * 0.55, gx + bend, gy - gh);
          ctx.stroke();
        }
        ctx.restore();
      });
      withParallax(s, 1.0, () => {
        drawFireflies(ctx, w, h, t, 26, key, 0.78 * bright, 0.48, 0.88, 4069);
      });
      return true;
    }

    default:
      return false;
  }
}
