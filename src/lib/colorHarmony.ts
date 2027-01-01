import type {
  CustomThemeColors,
  ParticleContrastMode,
  PillarConfig,
  ThemeLightingRig,
  ThemePreset
} from "../audio/types";

export type RgbTuple = [number, number, number];

export interface RgbLightingRig {
  orbCore: RgbTuple;
  orbMid: RgbTuple;
  orbEdge: RgbTuple;
  bgBase: RgbTuple;
  glassTint: RgbTuple;
  sceneKeyLight: RgbTuple;
  sceneAmbientShadow: RgbTuple;
  contrastWeather: RgbTuple;
  contrastBokeh: RgbTuple;
  dustTint: RgbTuple;
  rimGlow: RgbTuple;
  textGlow: RgbTuple;
}

export function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

export function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

export function hexToRgb(hex: string): RgbTuple {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return [99, 102, 241];
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [
    Number.isNaN(r) ? 99 : r,
    Number.isNaN(g) ? 102 : g,
    Number.isNaN(b) ? 241 : b
  ];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) => clampByte(v).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function lerpRgb(a: RgbTuple, b: RgbTuple, t: number): RgbTuple {
  const k = clamp01(t);
  return [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k
  ];
}

export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}

export function hslToRgb(h: number, s: number, l: number): RgbTuple {
  const hn = ((h % 360) + 360) % 360;
  const sn = clamp01(s);
  const ln = clamp01(l);
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let rn = 0;
  let gn = 0;
  let bn = 0;
  if (hn < 60) [rn, gn, bn] = [c, x, 0];
  else if (hn < 120) [rn, gn, bn] = [x, c, 0];
  else if (hn < 180) [rn, gn, bn] = [0, c, x];
  else if (hn < 240) [rn, gn, bn] = [0, x, c];
  else if (hn < 300) [rn, gn, bn] = [x, 0, c];
  else [rn, gn, bn] = [c, 0, x];
  return [clampByte((rn + m) * 255), clampByte((gn + m) * 255), clampByte((bn + m) * 255)];
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function hueDistance(hexA: string, hexB: string): number {
  const [ha] = rgbToHsl(...hexToRgb(hexA));
  const [hb] = rgbToHsl(...hexToRgb(hexB));
  const diff = Math.abs(ha - hb) % 360;
  return diff > 180 ? 360 - diff : diff;
}

export function ensureReadableTextGlow(hex: string): string {
  const [h, s, l] = rgbToHsl(...hexToRgb(hex));
  const nextL = Math.max(0.68, Math.min(0.92, l));
  const nextS = Math.min(0.92, s);
  const [r, g, b] = hslToRgb(h, nextS, nextL);
  return rgbToHex(r, g, b);
}

export function deriveCustomLightingRig(colors: CustomThemeColors): ThemeLightingRig {
  const primaryRgb = hexToRgb(colors.accent);
  const secondaryRgb = hexToRgb(colors.accentSecondary);
  const coreRgb = hexToRgb(colors.orbCore);
  const baseRgb = hexToRgb(colors.bgBase);
  const surfaceRgb = hexToRgb(colors.surfaceTint);

  const [ph, , pl] = rgbToHsl(...primaryRgb);
  const [sh, ss, sl] = rgbToHsl(...secondaryRgb);
  const [ch, cs, cl] = rgbToHsl(...coreRgb);
  const [bh, bs, bl] = rgbToHsl(...baseRgb);

  const orbMid = rgbToHex(...primaryRgb);
  // Keep meaningful multi-tone petal separation between orbMid and orbEdge
  const secHueDist = Math.abs(ph - sh) % 360;
  const minArc = secHueDist > 180 ? 360 - secHueDist : secHueDist;
  const orbEdgeRgb =
    minArc >= 16
      ? secondaryRgb
      : hslToRgb((ph + 36) % 360, clamp01(Math.max(0.68, ss)), clamp01(Math.max(0.54, sl)));

  // Bright silky orbCore
  const brightCoreRgb = hslToRgb(ch, clamp01(Math.min(0.92, Math.max(0.45, cs))), clamp01(Math.max(0.76, cl)));

  // Contrast weather: rotate primary hue ~165° for cinema split lighting
  const isWarmPrimary = ph <= 70 || ph >= 310;
  const weatherHue = (ph + 165) % 360;
  const weatherRgb = isWarmPrimary
    ? hslToRgb(weatherHue, 0.36, 0.74)
    : hslToRgb(weatherHue, 0.42, 0.84);

  // Scene key light: lifted orbCore with a gentle warm bias
  const warmRef: RgbTuple = [255, 224, 178];
  const keyRgb = lerpRgb(brightCoreRgb, warmRef, isWarmPrimary ? 0.28 : 0.16);

  // Distant bokeh lights
  const bokehRgb = isWarmPrimary
    ? hslToRgb(40, 0.92, 0.78)
    : hslToRgb((ph + 120) % 360, 0.72, 0.82);

  // Dust motes: warm ivory blended with orbCore
  const dustRgb = lerpRgb([255, 248, 236], brightCoreRgb, 0.35);

  // Rim glow: saturated crisp luminance
  const rimRgb = hslToRgb(ch, clamp01(Math.max(0.65, cs)), clamp01(Math.max(0.64, Math.min(0.78, pl + 0.12))));

  // Deep shadow & glass tint anchored to user's bgBase/surfaceTint
  const bgSafeRgb = bl > 0.1 ? hslToRgb(bh, bs, 0.045) : baseRgb;
  const glassRgb = lerpRgb(bgSafeRgb, surfaceRgb, 0.72);
  const ambientShadowRgb = lerpRgb(bgSafeRgb, surfaceRgb, 0.46);

  return {
    orbCore: rgbToHex(...brightCoreRgb),
    orbMid,
    orbEdge: rgbToHex(...orbEdgeRgb),
    bgBase: rgbToHex(...bgSafeRgb),
    glassTint: rgbToHex(...glassRgb),
    sceneKeyLight: rgbToHex(...keyRgb),
    sceneAmbientShadow: rgbToHex(...ambientShadowRgb),
    contrastWeather: rgbToHex(...weatherRgb),
    contrastBokeh: rgbToHex(...bokehRgb),
    dustTint: rgbToHex(...dustRgb),
    rimGlow: rgbToHex(...rimRgb),
    textGlow: ensureReadableTextGlow(rgbToHex(...rimRgb))
  };
}

export function derivePillarLightingRig(pillar: PillarConfig, baseTheme: ThemePreset): ThemeLightingRig {
  return deriveCustomLightingRig({
    accent: pillar.colors.accent,
    accentSecondary: pillar.colors.accentSecondary,
    orbCore: pillar.colors.accentSecondary,
    surfaceTint: baseTheme.surfaceTint,
    bgBase: baseTheme.bgBase
  });
}

export function lightingToRgbRig(lighting: ThemeLightingRig): RgbLightingRig {
  return {
    orbCore: hexToRgb(lighting.orbCore),
    orbMid: hexToRgb(lighting.orbMid),
    orbEdge: hexToRgb(lighting.orbEdge),
    bgBase: hexToRgb(lighting.bgBase),
    glassTint: hexToRgb(lighting.glassTint),
    sceneKeyLight: hexToRgb(lighting.sceneKeyLight),
    sceneAmbientShadow: hexToRgb(lighting.sceneAmbientShadow),
    contrastWeather: hexToRgb(lighting.contrastWeather),
    contrastBokeh: hexToRgb(lighting.contrastBokeh),
    dustTint: hexToRgb(lighting.dustTint),
    rimGlow: hexToRgb(lighting.rimGlow),
    textGlow: hexToRgb(lighting.textGlow)
  };
}

export function resolveWeatherColors(
  rig: RgbLightingRig,
  mode: ParticleContrastMode
): { weather: RgbTuple; bokeh: RgbTuple; dust: RgbTuple } {
  if (mode === "soft-white") {
    return {
      weather: [228, 236, 246],
      bokeh: [255, 242, 214],
      dust: [242, 244, 248]
    };
  }
  if (mode === "match-theme") {
    return {
      weather: rig.orbCore,
      bokeh: rig.orbEdge,
      dust: rig.dustTint
    };
  }
  if (mode === "complementary") {
    const [h, s] = rgbToHsl(...rig.orbMid);
    const comp = hslToRgb((h + 180) % 360, clamp01(Math.max(0.42, Math.min(0.75, s * 0.8))), 0.78);
    const compBokeh = hslToRgb((h + 150) % 360, 0.72, 0.8);
    return {
      weather: comp,
      bokeh: compBokeh,
      dust: lerpRgb([255, 250, 242], comp, 0.28)
    };
  }
  return {
    weather: rig.contrastWeather,
    bokeh: rig.contrastBokeh,
    dust: rig.dustTint
  };
}

export function rgba(rgb: RgbTuple, alpha: number): string {
  return `rgba(${Math.round(rgb[0])}, ${Math.round(rgb[1])}, ${Math.round(rgb[2])}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}
