import { LAYER_KEYS, type AnalyzerSnapshot, type LayerKey, type MixLevels } from "./types";

const ENVELOPE_SIZE = 160;

const ZERO_STEMS: Record<LayerKey, number> = {
  entrainment: 0,
  brown: 0,
  pinkWhite: 0,
  keys: 0,
  pad: 0,
  rain: 0,
  ocean: 0,
  wind: 0,
  hearth: 0,
  subBass: 0
};

export class AudioAnalyzer {
  readonly node: AnalyserNode;
  private timeData: Uint8Array<ArrayBuffer>;
  private freqData: Uint8Array<ArrayBuffer>;
  private envelope: Float32Array<ArrayBuffer>;
  private writeIndex = 0;
  private sampleRate: number;
  private snapshot: AnalyzerSnapshot;
  private stemLevels: Record<LayerKey, number> = { ...ZERO_STEMS };
  private smoothBass = 0;
  private smoothMid = 0;
  private smoothHigh = 0;
  private smoothRms = 0;
  private notePulseTime = 0;
  private notePulseIntensity = 0;

  constructor(ctx: AudioContext) {
    this.sampleRate = ctx.sampleRate;
    this.node = ctx.createAnalyser();
    this.node.fftSize = 2048;
    this.node.smoothingTimeConstant = 0.82;

    this.timeData = new Uint8Array(new ArrayBuffer(this.node.fftSize));
    this.freqData = new Uint8Array(new ArrayBuffer(this.node.frequencyBinCount));
    this.envelope = new Float32Array(new ArrayBuffer(ENVELOPE_SIZE * 4));

    this.snapshot = {
      timeData: this.timeData,
      freqData: this.freqData,
      envelope: this.envelope,
      envelopeWriteIndex: 0,
      dominantHz: 0,
      modulationDepthPct: 0,
      configuredDepthPct: 0,
      peakDb: -60,
      rmsDb: -60,
      bass: 0,
      mid: 0,
      high: 0,
      rms: 0,
      peak: 0,
      amEnvelope: 1,
      stereoBalance: 0,
      stemLevels: this.stemLevels,
      notePulseTime: 0,
      notePulseIntensity: 0,
      energy: 0
    };
  }

  recordNotePulse(intensity: number): void {
    this.notePulseTime = performance.now();
    this.notePulseIntensity = Math.min(1, Math.max(0.15, intensity));
  }

  sample(
    fallbackBeatHz: number,
    fallbackDepthPct: number,
    configuredDepthPct: number,
    amEnvelope: number,
    isPlaying: boolean,
    effectiveMix?: MixLevels
  ): AnalyzerSnapshot {
    this.node.getByteTimeDomainData(this.timeData);
    this.node.getByteFrequencyData(this.freqData);

    let sumSq = 0;
    let peak = 0;
    let stereoAccum = 0;
    for (let i = 0; i < this.timeData.length; i++) {
      const v = (this.timeData[i] - 128) / 128;
      const abs = Math.abs(v);
      if (abs > peak) peak = abs;
      sumSq += v * v;
      stereoAccum += v * (i % 2 === 0 ? 1 : -1);
    }

    const rms = Math.sqrt(sumSq / this.timeData.length);
    const peakDb = peak > 0.0005 ? Math.max(-60, Math.min(0, 20 * Math.log10(peak))) : -60;
    const rmsDb = rms > 0.0005 ? Math.max(-60, Math.min(0, 20 * Math.log10(rms))) : -60;

    // Band energies: bass (20-200), mid (200-2000), high (2000-12000)
    const nyquist = this.sampleRate * 0.5;
    const bins = this.freqData.length;
    const binForHz = (hz: number) => Math.max(1, Math.min(bins - 1, Math.floor((hz / nyquist) * bins)));
    const b200 = binForHz(200);
    const b2000 = binForHz(2000);
    const b12000 = binForHz(12000);

    const avgRange = (start: number, end: number) => {
      let sum = 0;
      const count = Math.max(1, end - start);
      for (let i = start; i < end; i++) sum += this.freqData[i];
      return sum / (count * 255);
    };

    const rawBass = avgRange(1, b200);
    const rawMid = avgRange(b200, b2000);
    const rawHigh = avgRange(b2000, b12000);

    this.smoothBass += (rawBass - this.smoothBass) * 0.18;
    this.smoothMid += (rawMid - this.smoothMid) * 0.2;
    this.smoothHigh += (rawHigh - this.smoothHigh) * 0.22;
    this.smoothRms += (rms - this.smoothRms) * 0.18;

    // Envelope ring buffer
    this.envelope[this.writeIndex] = rms;
    this.writeIndex = (this.writeIndex + 1) % ENVELOPE_SIZE;

    let minEnv = 1;
    let maxEnv = 0;
    for (let i = 0; i < ENVELOPE_SIZE; i++) {
      const e = this.envelope[i];
      if (e > 0.0001) {
        if (e < minEnv) minEnv = e;
        if (e > maxEnv) maxEnv = e;
      }
    }
    const measuredDepth =
      isPlaying && maxEnv > minEnv && maxEnv > 0.004
        ? Math.min(100, Math.round(((maxEnv - minEnv) / maxEnv) * 100))
        : fallbackDepthPct;

    // Update per-stem live VU levels (allocation-free)
    const nowSec = performance.now() * 0.001;
    const noteAge = (performance.now() - this.notePulseTime) * 0.001;
    const noteDecay = noteAge < 1.8 ? Math.exp(-noteAge * 2.4) * this.notePulseIntensity : 0;

    if (effectiveMix && isPlaying) {
      for (let i = 0; i < LAYER_KEYS.length; i++) {
        const k = LAYER_KEYS[i];
        const base = effectiveMix[k];
        if (base <= 0.01) {
          this.stemLevels[k] *= 0.85;
          continue;
        }
        let mod = 0.55 + this.smoothRms * 2.2;
        if (k === "keys") mod = 0.25 + noteDecay * 0.85 + this.smoothMid * 1.4;
        else if (k === "subBass" || k === "brown") mod = 0.45 + this.smoothBass * 1.4;
        else if (k === "rain" || k === "pinkWhite") mod = 0.45 + this.smoothHigh * 1.8;
        else if (k === "ocean" || k === "wind") mod = 0.35 + 0.32 * (0.5 + 0.5 * Math.sin(nowSec * 0.8 + i));
        else if (k === "entrainment") mod = Math.max(0.2, (amEnvelope - 0.7) * 2.8);
        else if (k === "hearth") mod = 0.28 + Math.random() * 0.25 + this.smoothHigh * 0.9;
        const target = Math.min(1, base * Math.min(1.15, mod));
        this.stemLevels[k] += (target - this.stemLevels[k]) * 0.24;
      }
    } else {
      for (let i = 0; i < LAYER_KEYS.length; i++) {
        this.stemLevels[LAYER_KEYS[i]] *= 0.85;
      }
    }

    this.snapshot.envelopeWriteIndex = this.writeIndex;
    this.snapshot.dominantHz = fallbackBeatHz;
    this.snapshot.modulationDepthPct = isPlaying ? Math.max(fallbackDepthPct, Math.min(48, measuredDepth)) : 0;
    this.snapshot.configuredDepthPct = configuredDepthPct;
    this.snapshot.peakDb = isPlaying ? peakDb : -60;
    this.snapshot.rmsDb = isPlaying ? rmsDb : -60;
    this.snapshot.bass = isPlaying ? Math.min(1, this.smoothBass * 1.35) : 0;
    this.snapshot.mid = isPlaying ? Math.min(1, this.smoothMid * 1.6) : 0;
    this.snapshot.high = isPlaying ? Math.min(1, this.smoothHigh * 2.2) : 0;
    this.snapshot.rms = isPlaying ? Math.min(1, this.smoothRms * 3.2) : 0;
    this.snapshot.peak = isPlaying ? Math.min(1, peak) : 0;
    this.snapshot.amEnvelope = isPlaying ? amEnvelope : 1;
    this.snapshot.stereoBalance = Math.max(-1, Math.min(1, stereoAccum * 0.04));
    this.snapshot.notePulseTime = this.notePulseTime;
    this.snapshot.notePulseIntensity = noteDecay;
    this.snapshot.energy = isPlaying ? Math.min(1, this.smoothRms * 3.6 + noteDecay * 0.35) : 0;
    return this.snapshot;
  }
}
