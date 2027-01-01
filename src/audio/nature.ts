import type {
  HearthStyle,
  LayerTuningState,
  OceanStyle,
  RainStyle,
  WindStyle
} from "./types";

function createCrackleBuffer(ctx: AudioContext, seconds = 12): AudioBuffer {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * seconds);
  const buffer = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let dust = 0;
    for (let i = 0; i < len; i++) {
      dust = 0.88 * dust + (Math.random() * 2 - 1) * 0.008;
      let s = dust;
      if (Math.random() < 0.00048) {
        const amp = 0.22 + Math.random() * 0.44;
        s += amp * (Math.random() > 0.35 ? 1 : -1);
      } else if (Math.random() < 0.0014) {
        s += (Math.random() * 2 - 1) * 0.068;
      }
      data[i] = Math.max(-0.85, Math.min(0.85, s));
    }
  }
  return buffer;
}

const RAIN_PROFILES: Record<RainStyle, { hp: number; lp: number; q: number; dropBoost: number }> = {
  "soft-drizzle": { hp: 780, lp: 5800, q: 0.6, dropBoost: 0.8 },
  "forest-canopy": { hp: 580, lp: 6400, q: 0.65, dropBoost: 1.0 },
  "tin-roof": { hp: 920, lp: 8800, q: 1.35, dropBoost: 1.35 },
  "train-window": { hp: 460, lp: 4400, q: 0.85, dropBoost: 0.9 },
  greenhouse: { hp: 1050, lp: 7600, q: 1.25, dropBoost: 1.25 },
  "steady-downpour": { hp: 420, lp: 7400, q: 0.55, dropBoost: 1.15 }
};

const OCEAN_PROFILES: Record<OceanStyle, { hp: number; baseLP: number; lfoHz: number; foamBase: number }> = {
  "calm-surf": { hp: 120, baseLP: 620, lfoHz: 0.082, foamBase: 0.22 },
  "deep-cove": { hp: 95, baseLP: 440, lfoHz: 0.065, foamBase: 0.14 },
  "mountain-brook": { hp: 420, baseLP: 2200, lfoHz: 0.34, foamBase: 0.36 },
  "harbor-lap": { hp: 160, baseLP: 540, lfoHz: 0.16, foamBase: 0.18 },
  "submerged-drift": { hp: 65, baseLP: 310, lfoHz: 0.05, foamBase: 0.06 }
};

const WIND_PROFILES: Record<WindStyle, { hp: number; bp: number; q: number; lfoHz: number; depth: number }> = {
  "pine-breeze": { hp: 240, bp: 680, q: 1.45, lfoHz: 0.1, depth: 280 },
  "open-meadow": { hp: 310, bp: 920, q: 1.1, lfoHz: 0.08, depth: 360 },
  "bamboo-rustle": { hp: 820, bp: 2200, q: 1.75, lfoHz: 0.18, depth: 620 },
  "highland-gust": { hp: 180, bp: 480, q: 2.1, lfoHz: 0.14, depth: 420 },
  "desert-air": { hp: 360, bp: 1350, q: 1.35, lfoHz: 0.065, depth: 480 }
};

const HEARTH_PROFILES: Record<HearthStyle, { hp: number; lp: number; q: number; dustAmp: number }> = {
  "fireplace-crackle": { hp: 340, lp: 6200, q: 0.7, dustAmp: 1.0 },
  "vinyl-static": { hp: 1100, lp: 8400, q: 0.8, dustAmp: 0.78 },
  "cassette-hiss": { hp: 680, lp: 5200, q: 1.0, dustAmp: 0.55 },
  campfire: { hp: 260, lp: 5400, q: 0.65, dustAmp: 1.18 },
  "dusty-room": { hp: 460, lp: 3800, q: 0.9, dustAmp: 0.65 }
};

export class NatureEngine {
  private ctx: AudioContext;
  private destination: AudioNode;
  private pinkBuffer: AudioBuffer;
  private whiteBuffer: AudioBuffer;

  private rainGain: GainNode;
  private rainHP: BiquadFilterNode;
  private rainLP: BiquadFilterNode;
  private rainWidthSplit: ChannelSplitterNode;
  private rainWL: StereoPannerNode;
  private rainWR: StereoPannerNode;

  private oceanGain: GainNode;
  private oceanHP: BiquadFilterNode;
  private oceanFilter: BiquadFilterNode;
  private oceanFoamGain: GainNode;
  private oceanLfo: OscillatorNode;
  private oceanPan: StereoPannerNode;

  private windGain: GainNode;
  private windHP: BiquadFilterNode;
  private windBP: BiquadFilterNode;
  private windLfo: OscillatorNode;
  private windLfoGain: GainNode;
  private windWL: StereoPannerNode;
  private windWR: StereoPannerNode;

  private hearthGain: GainNode;
  private crackleHP: BiquadFilterNode;
  private crackleLP: BiquadFilterNode;
  private hearthPan: StereoPannerNode;

  private sources: AudioBufferSourceNode[] = [];
  private lfos: OscillatorNode[] = [];
  private dropletTimer: number | null = null;
  private thunderTimer: number | null = null;
  private crackleTimer: number | null = null;
  private active = false;
  private rainLevel = 0;
  private hearthLevel = 0;
  private thunderChance = 0;

  private rainTuning: LayerTuningState["rain"] | null = null;
  private hearthTuning: LayerTuningState["hearth"] | null = null;

  constructor(
    ctx: AudioContext,
    destination: AudioNode,
    pinkBuffer: AudioBuffer,
    whiteBuffer: AudioBuffer
  ) {
    this.ctx = ctx;
    this.destination = destination;
    this.pinkBuffer = pinkBuffer;
    this.whiteBuffer = whiteBuffer;

    // 1. Rain
    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = 0.0001;
    this.rainHP = ctx.createBiquadFilter();
    this.rainHP.type = "highpass";
    this.rainHP.frequency.value = 650;
    this.rainLP = ctx.createBiquadFilter();
    this.rainLP.type = "lowpass";
    this.rainLP.frequency.value = 6800;

    this.rainWidthSplit = ctx.createChannelSplitter(2);
    this.rainWL = ctx.createStereoPanner();
    this.rainWL.pan.value = -0.8;
    this.rainWR = ctx.createStereoPanner();
    this.rainWR.pan.value = 0.8;

    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = this.pinkBuffer;
    rainSrc.loop = true;
    rainSrc.connect(this.rainHP).connect(this.rainLP).connect(this.rainGain);
    this.rainGain.connect(this.rainWidthSplit);
    this.rainWidthSplit.connect(this.rainWL, 0);
    this.rainWidthSplit.connect(this.rainWR, 1);
    this.rainWL.connect(destination);
    this.rainWR.connect(destination);
    rainSrc.start();
    this.sources.push(rainSrc);

    // 2. Ocean Waves
    this.oceanGain = ctx.createGain();
    this.oceanGain.gain.value = 0.0001;

    this.oceanHP = ctx.createBiquadFilter();
    this.oceanHP.type = "highpass";
    this.oceanHP.frequency.value = 120;
    this.oceanFilter = ctx.createBiquadFilter();
    this.oceanFilter.type = "lowpass";
    this.oceanFilter.frequency.value = 620;
    this.oceanFilter.Q.value = 0.72;
    const oceanSwell = ctx.createGain();
    oceanSwell.gain.value = 0.62;

    const oceanFoamHP = ctx.createBiquadFilter();
    oceanFoamHP.type = "highpass";
    oceanFoamHP.frequency.value = 2400;
    const oceanFoamLP = ctx.createBiquadFilter();
    oceanFoamLP.type = "lowpass";
    oceanFoamLP.frequency.value = 7200;
    this.oceanFoamGain = ctx.createGain();
    this.oceanFoamGain.gain.value = 0.22;

    this.oceanLfo = ctx.createOscillator();
    this.oceanLfo.type = "sine";
    this.oceanLfo.frequency.value = 0.082;
    const oLfoGain = ctx.createGain();
    oLfoGain.gain.value = 0.34;
    const oFilterLfo = ctx.createGain();
    oFilterLfo.gain.value = 540;
    const oFoamLfo = ctx.createGain();
    oFoamLfo.gain.value = 0.18;
    this.oceanLfo.connect(oLfoGain).connect(oceanSwell.gain);
    this.oceanLfo.connect(oFilterLfo).connect(this.oceanFilter.frequency);
    this.oceanLfo.connect(oFoamLfo).connect(this.oceanFoamGain.gain);
    this.oceanLfo.start();
    this.lfos.push(this.oceanLfo);

    this.oceanPan = ctx.createStereoPanner();
    this.oceanPan.pan.value = 0;

    const oceanSrc = ctx.createBufferSource();
    oceanSrc.buffer = this.pinkBuffer;
    oceanSrc.loop = true;
    oceanSrc.connect(this.oceanHP).connect(this.oceanFilter).connect(oceanSwell).connect(this.oceanGain);
    oceanSrc.connect(oceanFoamHP).connect(oceanFoamLP).connect(this.oceanFoamGain).connect(this.oceanGain);
    this.oceanGain.connect(this.oceanPan).connect(destination);
    oceanSrc.start();
    this.sources.push(oceanSrc);

    // 3. Wind & Trees
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.0001;
    this.windHP = ctx.createBiquadFilter();
    this.windHP.type = "highpass";
    this.windHP.frequency.value = 240;
    this.windBP = ctx.createBiquadFilter();
    this.windBP.type = "bandpass";
    this.windBP.frequency.value = 680;
    this.windBP.Q.value = 1.45;

    this.windLfo = ctx.createOscillator();
    this.windLfo.type = "sine";
    this.windLfo.frequency.value = 0.1;
    this.windLfoGain = ctx.createGain();
    this.windLfoGain.gain.value = 280;
    this.windLfo.connect(this.windLfoGain).connect(this.windBP.frequency);
    this.windLfo.start();
    this.lfos.push(this.windLfo);

    const windSplit = ctx.createChannelSplitter(2);
    this.windWL = ctx.createStereoPanner();
    this.windWL.pan.value = -0.75;
    this.windWR = ctx.createStereoPanner();
    this.windWR.pan.value = 0.75;

    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.pinkBuffer;
    windSrc.loop = true;
    windSrc.connect(this.windHP).connect(this.windBP).connect(this.windGain);
    this.windGain.connect(windSplit);
    windSplit.connect(this.windWL, 0);
    windSplit.connect(this.windWR, 1);
    this.windWL.connect(destination);
    this.windWR.connect(destination);
    windSrc.start();
    this.sources.push(windSrc);

    // 4. Hearth & Vinyl
    this.hearthGain = ctx.createGain();
    this.hearthGain.gain.value = 0.0001;
    const crackleSrc = ctx.createBufferSource();
    crackleSrc.buffer = createCrackleBuffer(ctx, 12);
    crackleSrc.loop = true;

    this.crackleHP = ctx.createBiquadFilter();
    this.crackleHP.type = "highpass";
    this.crackleHP.frequency.value = 340;
    this.crackleLP = ctx.createBiquadFilter();
    this.crackleLP.type = "lowpass";
    this.crackleLP.frequency.value = 6200;

    this.hearthPan = ctx.createStereoPanner();
    this.hearthPan.pan.value = 0;

    crackleSrc.connect(this.crackleHP).connect(this.crackleLP).connect(this.hearthGain).connect(this.hearthPan).connect(destination);
    crackleSrc.start();
    this.sources.push(crackleSrc);
  }

  setActive(active: boolean): void {
    this.active = active;
    if (active) this.startTimers();
    else this.stopTimers();
  }

  setLevels(
    rain: number,
    ocean: number,
    wind: number,
    hearth: number,
    thunderChance: number,
    rampSec = 0.85,
    tuning?: Pick<LayerTuningState, "rain" | "ocean" | "wind" | "hearth">
  ): void {
    const now = this.ctx.currentTime;
    const tc = Math.max(0.04, rampSec / 3);
    this.rainLevel = Math.max(0, rain);
    this.hearthLevel = Math.max(0, hearth);
    this.thunderChance = Math.max(0, Math.min(1, thunderChance));
    this.rainTuning = tuning?.rain ?? null;
    this.hearthTuning = tuning?.hearth ?? null;

    const rProf = RAIN_PROFILES[tuning?.rain.style ?? "soft-drizzle"];
    const oProf = OCEAN_PROFILES[tuning?.ocean.style ?? "calm-surf"];
    const wProf = WIND_PROFILES[tuning?.wind.style ?? "pine-breeze"];
    const hProf = HEARTH_PROFILES[tuning?.hearth.style ?? "fireplace-crackle"];

    // Rain tuning
    this.rainGain.gain.setTargetAtTime(this.rainLevel * 0.19, now, tc);
    this.rainHP.frequency.setTargetAtTime(rProf.hp, now, tc);
    this.rainLP.frequency.setTargetAtTime(rProf.lp, now, tc);
    this.rainLP.Q.setTargetAtTime(rProf.q, now, tc);
    const rSpread = tuning?.rain.stereoSpread ?? 0.8;
    this.rainWL.pan.setTargetAtTime(-rSpread, now, tc);
    this.rainWR.pan.setTargetAtTime(rSpread, now, tc);

    // Ocean tuning
    this.oceanGain.gain.setTargetAtTime(Math.max(0, ocean) * 0.26, now, tc);
    this.oceanHP.frequency.setTargetAtTime(oProf.hp, now, tc);
    this.oceanFilter.frequency.setTargetAtTime(oProf.baseLP, now, tc);
    this.oceanLfo.frequency.setTargetAtTime(oProf.lfoHz * (tuning?.ocean.waveSpeed ?? 1), now, tc);
    this.oceanFoamGain.gain.setTargetAtTime(
      Math.max(0.04, oProf.foamBase * (0.4 + (tuning?.ocean.foamBrightness ?? 0.45) * 1.2)),
      now,
      tc
    );
    this.oceanPan.pan.setTargetAtTime(Math.max(-1, Math.min(1, tuning?.ocean.pan ?? 0)), now, tc);

    // Wind tuning
    const airTone = tuning?.wind.airTone ?? 0.5;
    this.windGain.gain.setTargetAtTime(Math.max(0, wind) * 0.16, now, tc);
    this.windHP.frequency.setTargetAtTime(wProf.hp, now, tc);
    this.windBP.frequency.setTargetAtTime(wProf.bp * (0.65 + airTone * 0.75), now, tc);
    this.windBP.Q.setTargetAtTime(wProf.q, now, tc);
    this.windLfo.frequency.setTargetAtTime(wProf.lfoHz * (tuning?.wind.swaySpeed ?? 1), now, tc);
    this.windLfoGain.gain.setTargetAtTime(wProf.depth, now, tc);
    const wSpread = tuning?.wind.stereoSpread ?? 0.75;
    this.windWL.pan.setTargetAtTime(-wSpread, now, tc);
    this.windWR.pan.setTargetAtTime(wSpread, now, tc);

    // Hearth tuning
    const hWarm = tuning?.hearth.warmth ?? 0.65;
    this.hearthGain.gain.setTargetAtTime(this.hearthLevel * 0.28 * hProf.dustAmp, now, tc);
    this.crackleHP.frequency.setTargetAtTime(hProf.hp, now, tc);
    this.crackleLP.frequency.setTargetAtTime(hProf.lp * (1.25 - hWarm * 0.48), now, tc);
    this.crackleLP.Q.setTargetAtTime(hProf.q, now, tc);
    this.hearthPan.pan.setTargetAtTime(Math.max(-1, Math.min(1, tuning?.hearth.pan ?? 0)), now, tc);
  }

  private spawnDroplet(): void {
    if (!this.active || this.rainLevel < 0.06) return;
    const density = this.rainTuning?.dropletDensity ?? 0.55;
    if (Math.random() > 0.2 + density * 0.8) return;
    const crisp = this.rainTuning?.dropletCrispness ?? 0.5;
    const spread = this.rainTuning?.stereoSpread ?? 0.8;
    const prof = RAIN_PROFILES[this.rainTuning?.style ?? "soft-drizzle"];

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.whiteBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1100 + crisp * 2400 + Math.random() * 2400;
    bp.Q.value = 2.8 + crisp * 3.0 + Math.random() * 1.8;

    const pan = this.ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * spread;

    const g = this.ctx.createGain();
    const peak = (0.016 + Math.random() * 0.036 * this.rainLevel) * prof.dropBoost;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.04 + Math.random() * 0.03);

    src.connect(bp).connect(g).connect(pan).connect(this.destination);
    src.onended = () => {
      try {
        src.disconnect(); bp.disconnect(); g.disconnect(); pan.disconnect();
      } catch {
        // Ignore
      }
    };
    const offset = Math.random() * Math.max(0.5, this.whiteBuffer.duration - 0.1);
    src.start(now, offset, 0.08);
  }

  private spawnExtraCrackle(): void {
    if (!this.active || this.hearthLevel < 0.1) return;
    const density = this.hearthTuning?.crackleDensity ?? 0.5;
    if (Math.random() > density * 0.72) return;
    const warmth = this.hearthTuning?.warmth ?? 0.65;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.whiteBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1800 - warmth * 750 + Math.random() * 2200;
    bp.Q.value = 2.4;
    const pan = this.ctx.createStereoPanner();
    pan.pan.value = Math.max(-1, Math.min(1, (this.hearthTuning?.pan ?? 0) + (Math.random() - 0.5) * 0.35));
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.06 * this.hearthLevel, now + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.022 + Math.random() * 0.02);
    src.connect(bp).connect(g).connect(pan).connect(this.destination);
    src.onended = () => {
      try { src.disconnect(); bp.disconnect(); g.disconnect(); pan.disconnect(); } catch { /* ignore */ }
    };
    src.start(now, Math.random() * Math.max(0.5, this.whiteBuffer.duration - 0.05), 0.05);
  }

  private spawnDistantThunder(): void {
    if (!this.active || this.thunderChance <= 0.02 || this.rainLevel < 0.08) return;
    if (Math.random() > this.thunderChance * 0.5) return;

    const now = this.ctx.currentTime;
    const dur = 5.4 + Math.random() * 3.2;
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer;

    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(110, now);
    lp.frequency.linearRampToValueAtTime(70, now + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14 * this.rainLevel, now + 0.9);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const pan = this.ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.55;

    src.connect(lp).connect(g).connect(pan).connect(this.destination);
    src.onended = () => {
      try { src.disconnect(); lp.disconnect(); g.disconnect(); pan.disconnect(); } catch { /* ignore */ }
    };
    src.start(now, Math.random() * 4, dur + 0.05);
  }

  private startTimers(): void {
    if (this.dropletTimer === null) {
      this.dropletTimer = window.setInterval(() => this.spawnDroplet(), 190);
    }
    if (this.crackleTimer === null) {
      this.crackleTimer = window.setInterval(() => this.spawnExtraCrackle(), 480);
    }
    if (this.thunderTimer === null) {
      this.thunderTimer = window.setInterval(() => this.spawnDistantThunder(), 19000);
    }
  }

  private stopTimers(): void {
    if (this.dropletTimer !== null) {
      window.clearInterval(this.dropletTimer);
      this.dropletTimer = null;
    }
    if (this.crackleTimer !== null) {
      window.clearInterval(this.crackleTimer);
      this.crackleTimer = null;
    }
    if (this.thunderTimer !== null) {
      window.clearInterval(this.thunderTimer);
      this.thunderTimer = null;
    }
  }

  dispose(): void {
    this.stopTimers();
    for (const s of [...this.sources, ...this.lfos]) {
      try { s.stop(); s.disconnect(); } catch { /* ignore */ }
    }
    this.sources = [];
    this.lfos = [];
  }
}
