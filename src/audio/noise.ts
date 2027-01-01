// Seamless procedural noise buffers with anti-mud frequency carving.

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

export class NoiseEngine {
  private ctx: AudioContext;
  private brownGain: GainNode;
  private pinkWhiteGain: GainNode;
  private brownLPF: BiquadFilterNode;
  private brownHPF: BiquadFilterNode;
  private airLPF: BiquadFilterNode;
  private airHPF: BiquadFilterNode;
  private airLowShelf: BiquadFilterNode;
  private sources: AudioBufferSourceNode[] = [];
  readonly whiteBuffer: AudioBuffer;
  readonly pinkBuffer: AudioBuffer;

  constructor(ctx: AudioContext, destination: AudioNode) {
    this.ctx = ctx;

    this.whiteBuffer = createWhiteNoiseBuffer(ctx, 12);
    this.pinkBuffer = createPinkNoiseBuffer(ctx, 16);
    const brownBuffer = createOUBrownNoiseBuffer(ctx, 16, 0.998);

    // Brown noise path: carved above 38 Hz and warmly tamed below 240–720 Hz
    this.brownHPF = ctx.createBiquadFilter();
    this.brownHPF.type = "highpass";
    this.brownHPF.frequency.value = 38;
    this.brownHPF.Q.value = 0.65;

    this.brownLPF = ctx.createBiquadFilter();
    this.brownLPF.type = "lowpass";
    this.brownLPF.frequency.value = 460;
    this.brownLPF.Q.value = 0.62;

    this.brownGain = ctx.createGain();
    this.brownGain.gain.value = 0.0001;

    const brownSrc = ctx.createBufferSource();
    brownSrc.buffer = brownBuffer;
    brownSrc.loop = true;
    brownSrc.connect(this.brownHPF);
    this.brownHPF.connect(this.brownLPF);
    this.brownLPF.connect(this.brownGain);
    this.brownGain.connect(destination);
    brownSrc.start();
    this.sources.push(brownSrc);

    // Silky pink/white soft-air path: HPF at 185 Hz clears mud, LPF tames static
    const pinkMix = ctx.createGain();
    pinkMix.gain.value = 0.88;
    const whiteMix = ctx.createGain();
    whiteMix.gain.value = 0.08;

    const pinkSrc = ctx.createBufferSource();
    pinkSrc.buffer = this.pinkBuffer;
    pinkSrc.loop = true;
    pinkSrc.connect(pinkMix);
    pinkSrc.start();
    this.sources.push(pinkSrc);

    const whiteSrc = ctx.createBufferSource();
    whiteSrc.buffer = this.whiteBuffer;
    whiteSrc.loop = true;
    whiteSrc.connect(whiteMix);
    whiteSrc.start();
    this.sources.push(whiteSrc);

    this.airHPF = ctx.createBiquadFilter();
    this.airHPF.type = "highpass";
    this.airHPF.frequency.value = 185;
    this.airHPF.Q.value = 0.7;

    this.airLowShelf = ctx.createBiquadFilter();
    this.airLowShelf.type = "lowshelf";
    this.airLowShelf.frequency.value = 260;
    this.airLowShelf.gain.value = -4.0;

    this.airLPF = ctx.createBiquadFilter();
    this.airLPF.type = "lowpass";
    this.airLPF.frequency.value = 5400;
    this.airLPF.Q.value = 0.55;

    this.pinkWhiteGain = ctx.createGain();
    this.pinkWhiteGain.gain.value = 0.0001;

    pinkMix.connect(this.airHPF);
    whiteMix.connect(this.airHPF);
    this.airHPF.connect(this.airLowShelf);
    this.airLowShelf.connect(this.airLPF);
    this.airLPF.connect(this.pinkWhiteGain);
    this.pinkWhiteGain.connect(destination);
  }

  setLevels(brown: number, pinkWhite: number, rampSec = 0.8): void {
    const now = this.ctx.currentTime;
    const tc = Math.max(0.03, rampSec / 3);
    // Rebalanced max gain prevents low-end roar while keeping blanket worlds lush
    this.brownGain.gain.setTargetAtTime(Math.max(0, brown) * 0.28, now, tc);
    this.pinkWhiteGain.gain.setTargetAtTime(Math.max(0, pinkWhite) * 0.18, now, tc);
  }

  setSpectralFilters(lpfHz: number, hpfHz: number, warmthBias: number, rampSec = 0.8): void {
    const now = this.ctx.currentTime;
    const tc = Math.max(0.04, rampSec / 3);
    const tilt = Math.pow(2, -warmthBias * 0.65);

    const brownCut = Math.min(720, Math.max(220, lpfHz * 0.08 * tilt));
    const airCut = Math.min(8200, Math.max(2200, lpfHz * 0.68 * tilt));
    const safeBrownHpf = Math.min(90, Math.max(38, hpfHz));

    this.brownLPF.frequency.setTargetAtTime(brownCut, now, tc);
    this.brownHPF.frequency.setTargetAtTime(safeBrownHpf, now, tc);
    this.airLPF.frequency.setTargetAtTime(airCut, now, tc);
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
