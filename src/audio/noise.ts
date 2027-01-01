// Seamless procedural noise buffers with anti-mud carving & silky 24 dB/oct tablet-speaker rolloff.
import type { AirColor, BrownTexture, LayerTuningState } from "./types";

export function createWhiteNoiseBuffer(ctx: AudioContext, seconds = 12): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }
  return buffer;
}

export function createPinkNoiseBuffer(ctx: AudioContext, seconds = 16): AudioBuffer {
  const sr = ctx.sampleRate;
  const loopLen = Math.floor(sr * seconds);
  const fadeLen = Math.min(Math.floor(sr * 2), Math.floor(loopLen * 0.25));
  const totalLen = loopLen + fadeLen;
  const buffer = ctx.createBuffer(2, loopLen, sr);

  for (let ch = 0; ch < 2; ch++) {
    const temp = new Float32Array(totalLen);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < totalLen; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      temp[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.068;
      b6 = white * 0.115926;
    }

    const out = buffer.getChannelData(ch);
    for (let i = 0; i < loopLen; i++) {
      if (i < fadeLen) {
        const t = i / fadeLen;
        out[i] = temp[i] * Math.sin(t * Math.PI * 0.5) + temp[loopLen + i] * Math.cos(t * Math.PI * 0.5);
      } else {
        out[i] = temp[i];
      }
    }
  }
  return buffer;
}

/**
 * Mean-reverting Ornstein-Uhlenbeck brown noise:
 * x[n] = alpha * x[n-1] + sigma * white[n], soft-bounded via Math.tanh.
 */
export function createOUBrownNoiseBuffer(
  ctx: AudioContext,
  seconds = 16,
  alpha = 0.998
): AudioBuffer {
  const sr = ctx.sampleRate;
  const loopLen = Math.floor(sr * seconds);
  const fadeLen = Math.min(Math.floor(sr * 2), Math.floor(loopLen * 0.25));
  const warmupLen = Math.floor(sr * 2);
  const totalLen = warmupLen + loopLen + fadeLen;
  const sigma = Math.sqrt(1 - alpha * alpha) * 1.45;
  const buffer = ctx.createBuffer(2, loopLen, sr);

  for (let ch = 0; ch < 2; ch++) {
    const temp = new Float32Array(loopLen + fadeLen);
    let x = 0;
    for (let i = 0; i < totalLen; i++) {
      const white = Math.random() * 2 - 1;
      x = alpha * x + sigma * white;
      if (i >= warmupLen) {
        temp[i - warmupLen] = Math.tanh(x * 0.85) * 0.58;
      }
    }

    const out = buffer.getChannelData(ch);
    for (let i = 0; i < loopLen; i++) {
      if (i < fadeLen) {
        const t = i / fadeLen;
        out[i] = temp[i] * Math.sin(t * Math.PI * 0.5) + temp[loopLen + i] * Math.cos(t * Math.PI * 0.5);
      } else {
        out[i] = temp[i];
      }
    }
  }
  return buffer;
}

const BROWN_TEXTURE_PROFILE: Record<BrownTexture, { hpfBias: number; lpfScale: number; q: number; midPeakDb: number; midHz: number }> = {
  velvet: { hpfBias: 0, lpfScale: 1.0, q: 0.62, midPeakDb: -1.5, midHz: 320 },
  "deep-blanket": { hpfBias: -10, lpfScale: 0.68, q: 0.55, midPeakDb: 1.2, midHz: 140 },
  "cabin-air": { hpfBias: 24, lpfScale: 1.35, q: 0.9, midPeakDb: 2.5, midHz: 260 },
  "soft-rumble": { hpfBias: -12, lpfScale: 0.54, q: 0.72, midPeakDb: 2.0, midHz: 110 },
  "warm-waterfall": { hpfBias: 36, lpfScale: 1.85, q: 0.58, midPeakDb: 1.5, midHz: 520 }
};

const AIR_COLOR_PROFILE: Record<AirColor, { pink: number; white: number; hpf: number; shelfDb: number; lpfScale: number; fanQ: number }> = {
  pink: { pink: 0.94, white: 0.02, hpf: 195, shelfDb: -4.5, lpfScale: 0.68, fanQ: 0.5 },
  white: { pink: 0.35, white: 0.38, hpf: 240, shelfDb: -3.0, lpfScale: 0.8, fanQ: 0.5 },
  "blue-soft": { pink: 0.45, white: 0.30, hpf: 420, shelfDb: -5.5, lpfScale: 0.85, fanQ: 0.6 },
  "box-fan": { pink: 0.85, white: 0.08, hpf: 155, shelfDb: -2.0, lpfScale: 0.52, fanQ: 1.15 },
  "tape-air": { pink: 0.68, white: 0.14, hpf: 320, shelfDb: -4.5, lpfScale: 0.72, fanQ: 0.75 }
};

export class NoiseEngine {
  private ctx: AudioContext;
  private brownGain: GainNode;
  private pinkWhiteGain: GainNode;
  private brownLPF: BiquadFilterNode;
  private brownHPF: BiquadFilterNode;
  private brownColor: BiquadFilterNode;
  private brownPan: StereoPannerNode;

  private pinkMix: GainNode;
  private whiteMix: GainNode;
  private airDeHarsh: BiquadFilterNode;
  private airLPF: BiquadFilterNode;
  private airLPF2: BiquadFilterNode;
  private airHPF: BiquadFilterNode;
  private airLowShelf: BiquadFilterNode;
  private airPan: StereoPannerNode;
  private airWidthL: StereoPannerNode;
  private airWidthR: StereoPannerNode;
  private airWidthSplit: ChannelSplitterNode;

  private sources: AudioBufferSourceNode[] = [];
  readonly whiteBuffer: AudioBuffer;
  readonly pinkBuffer: AudioBuffer;

  constructor(ctx: AudioContext, destination: AudioNode) {
    this.ctx = ctx;

    this.whiteBuffer = createWhiteNoiseBuffer(ctx, 12);
    this.pinkBuffer = createPinkNoiseBuffer(ctx, 16);
    const brownBuffer = createOUBrownNoiseBuffer(ctx, 16, 0.998);

    // Brown noise path: carved above 24–140 Hz, warmly tamed LP + texture peak + pan
    this.brownHPF = ctx.createBiquadFilter();
    this.brownHPF.type = "highpass";
    this.brownHPF.frequency.value = 38;
    this.brownHPF.Q.value = 0.65;

    this.brownLPF = ctx.createBiquadFilter();
    this.brownLPF.type = "lowpass";
    this.brownLPF.frequency.value = 360;
    this.brownLPF.Q.value = 0.62;

    this.brownColor = ctx.createBiquadFilter();
    this.brownColor.type = "peaking";
    this.brownColor.frequency.value = 320;
    this.brownColor.Q.value = 0.85;
    this.brownColor.gain.value = -1.5;

    this.brownPan = ctx.createStereoPanner();
    this.brownPan.pan.value = 0;

    this.brownGain = ctx.createGain();
    this.brownGain.gain.value = 0.0001;

    const brownSrc = ctx.createBufferSource();
    brownSrc.buffer = brownBuffer;
    brownSrc.loop = true;
    brownSrc.connect(this.brownHPF);
    this.brownHPF.connect(this.brownLPF);
    this.brownLPF.connect(this.brownColor);
    this.brownColor.connect(this.brownGain);
    this.brownGain.connect(this.brownPan);
    this.brownPan.connect(destination);
    brownSrc.start();
    this.sources.push(brownSrc);

    // Silky pink/white/blue/fan/tape soft-air path with 24 dB/oct rolloff & presence de-harsh dip
    this.pinkMix = ctx.createGain();
    this.pinkMix.gain.value = 0.94;
    this.whiteMix = ctx.createGain();
    this.whiteMix.gain.value = 0.02;

    const pinkSrc = ctx.createBufferSource();
    pinkSrc.buffer = this.pinkBuffer;
    pinkSrc.loop = true;
    pinkSrc.connect(this.pinkMix);
    pinkSrc.start();
    this.sources.push(pinkSrc);

    const whiteSrc = ctx.createBufferSource();
    whiteSrc.buffer = this.whiteBuffer;
    whiteSrc.loop = true;
    whiteSrc.connect(this.whiteMix);
    whiteSrc.start();
    this.sources.push(whiteSrc);

    this.airHPF = ctx.createBiquadFilter();
    this.airHPF.type = "highpass";
    this.airHPF.frequency.value = 195;
    this.airHPF.Q.value = 0.7;

    this.airLowShelf = ctx.createBiquadFilter();
    this.airLowShelf.type = "lowshelf";
    this.airLowShelf.frequency.value = 260;
    this.airLowShelf.gain.value = -4.5;

    // Gentle dip right where tablet speakers turn broadband noise into harsh static
    this.airDeHarsh = ctx.createBiquadFilter();
    this.airDeHarsh.type = "peaking";
    this.airDeHarsh.frequency.value = 3400;
    this.airDeHarsh.Q.value = 0.9;
    this.airDeHarsh.gain.value = -4.5;

    this.airLPF = ctx.createBiquadFilter();
    this.airLPF.type = "lowpass";
    this.airLPF.frequency.value = 2200;
    this.airLPF.Q.value = 0.5;

    // Cascaded second LPF yields smooth 24 dB/oct high-end rolloff
    this.airLPF2 = ctx.createBiquadFilter();
    this.airLPF2.type = "lowpass";
    this.airLPF2.frequency.value = 2530;
    this.airLPF2.Q.value = 0.5;

    this.pinkWhiteGain = ctx.createGain();
    this.pinkWhiteGain.gain.value = 0.0001;

    this.airWidthSplit = ctx.createChannelSplitter(2);
    this.airWidthL = ctx.createStereoPanner();
    this.airWidthL.pan.value = -0.75;
    this.airWidthR = ctx.createStereoPanner();
    this.airWidthR.pan.value = 0.75;

    this.airPan = ctx.createStereoPanner();
    this.airPan.pan.value = 0;

    this.pinkMix.connect(this.airHPF);
    this.whiteMix.connect(this.airHPF);
    this.airHPF.connect(this.airLowShelf);
    this.airLowShelf.connect(this.airDeHarsh);
    this.airDeHarsh.connect(this.airLPF);
    this.airLPF.connect(this.airLPF2);
    this.airLPF2.connect(this.pinkWhiteGain);
    this.pinkWhiteGain.connect(this.airWidthSplit);
    this.airWidthSplit.connect(this.airWidthL, 0);
    this.airWidthSplit.connect(this.airWidthR, 1);
    this.airWidthL.connect(this.airPan);
    this.airWidthR.connect(this.airPan);
    this.airPan.connect(destination);
  }

  setLevels(brown: number, pinkWhite: number, rampSec = 0.8): void {
    const now = this.ctx.currentTime;
    const tc = Math.max(0.03, rampSec / 3);
    this.brownGain.gain.setTargetAtTime(Math.max(0, brown) * 0.22, now, tc);
    this.pinkWhiteGain.gain.setTargetAtTime(Math.max(0, pinkWhite) * 0.105, now, tc);
  }

  setSpectralFilters(
    lpfHz: number,
    hpfHz: number,
    warmthBias: number,
    rampSec = 0.8,
    brownTuning?: LayerTuningState["brown"],
    airTuning?: LayerTuningState["pinkWhite"]
  ): void {
    const now = this.ctx.currentTime;
    const tc = Math.max(0.04, rampSec / 3);
    const tilt = Math.pow(2, -warmthBias * 0.65);

    const bProf = BROWN_TEXTURE_PROFILE[brownTuning?.texture ?? "velvet"];
    const baseBrownCut = brownTuning ? brownTuning.lpfHz : lpfHz * 0.08 * tilt;
    const brownCut = Math.min(760, Math.max(150, baseBrownCut * bProf.lpfScale));
    const baseBrownHpf = brownTuning ? brownTuning.hpfHz : hpfHz;
    const safeBrownHpf = Math.min(150, Math.max(24, baseBrownHpf + bProf.hpfBias));

    this.brownLPF.frequency.setTargetAtTime(brownCut, now, tc);
    this.brownLPF.Q.setTargetAtTime(bProf.q, now, tc);
    this.brownHPF.frequency.setTargetAtTime(safeBrownHpf, now, tc);
    this.brownColor.frequency.setTargetAtTime(bProf.midHz, now, tc);
    this.brownColor.gain.setTargetAtTime(bProf.midPeakDb, now, tc);
    this.brownPan.pan.setTargetAtTime(Math.max(-1, Math.min(1, brownTuning?.pan ?? 0)), now, tc);

    const aProf = AIR_COLOR_PROFILE[airTuning?.color ?? "pink"];
    this.pinkMix.gain.setTargetAtTime(aProf.pink, now, tc);
    this.whiteMix.gain.setTargetAtTime(aProf.white, now, tc);
    this.airHPF.frequency.setTargetAtTime(aProf.hpf, now, tc);
    this.airLowShelf.gain.setTargetAtTime(aProf.shelfDb, now, tc);

    const worldAirLimit = lpfHz * 0.52 * tilt;
    const baseAirCut = airTuning
      ? Math.min(airTuning.lpfHz, Math.max(1400, worldAirLimit))
      : worldAirLimit;
    const airCut = Math.min(5200, Math.max(850, baseAirCut * aProf.lpfScale));
    this.airLPF.frequency.setTargetAtTime(airCut, now, tc);
    this.airLPF.Q.setTargetAtTime(aProf.fanQ, now, tc);
    this.airLPF2.frequency.setTargetAtTime(Math.min(5800, airCut * 1.15), now, tc);

    const width = Math.max(0, Math.min(1, airTuning?.stereoWidth ?? 0.75));
    this.airWidthL.pan.setTargetAtTime(-width, now, tc);
    this.airWidthR.pan.setTargetAtTime(width, now, tc);
    this.airPan.pan.setTargetAtTime(Math.max(-1, Math.min(1, airTuning?.pan ?? 0)), now, tc);
  }

  dispose(): void {
    for (const s of this.sources) {
      try {
        s.stop();
        s.disconnect();
      } catch {
        // Ignore already-stopped source
      }
    }
    this.sources = [];
  }
}
