import type { AnalyzerSnapshot } from "./types";

const ENVELOPE_SIZE = 160;

export class AudioAnalyzer {
  readonly node: AnalyserNode;
  private timeData: Uint8Array<ArrayBuffer>;
  private freqData: Uint8Array<ArrayBuffer>;
  private envelope: Float32Array<ArrayBuffer>;
  private writeIndex = 0;
  private sampleRate: number;
  private snapshot: AnalyzerSnapshot;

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
      peakDb: -60,
      energy: 0
    };
  }

  sample(fallbackBeatHz: number, fallbackDepthPct: number, isPlaying: boolean): AnalyzerSnapshot {
    this.node.getByteTimeDomainData(this.timeData);
    this.node.getByteFrequencyData(this.freqData);

    let sumSq = 0;
    let peak = 0;
    for (let i = 0; i < this.timeData.length; i++) {
      const v = (this.timeData[i] - 128) / 128;
      const abs = Math.abs(v);
      if (abs > peak) peak = abs;
      sumSq += v * v;
    }

    const rms = Math.sqrt(sumSq / this.timeData.length);
    const db = peak > 0.0005 ? Math.max(-60, Math.min(0, 20 * Math.log10(peak))) : -60;

    // Record live RMS sample into envelope ring buffer
    this.envelope[this.writeIndex] = rms;
    this.writeIndex = (this.writeIndex + 1) % ENVELOPE_SIZE;

    // Measure live modulation spread from recent envelope values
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
      isPlaying && maxEnv > minEnv && maxEnv > 0.005
        ? Math.min(100, Math.round(((maxEnv - minEnv) / maxEnv) * 100))
        : fallbackDepthPct;

    // Find dominant FFT bin inside audible low-mid focus spectrum
    let maxBin = 0;
    let maxVal = 0;
    const nyquist = this.sampleRate * 0.5;
    const bins = this.freqData.length;
    const maxScan = Math.min(bins, Math.floor((2000 / nyquist) * bins));
    for (let i = 1; i < maxScan; i++) {
      const val = this.freqData[i];
      if (val > maxVal) {
        maxVal = val;
        maxBin = i;
      }
    }
    const binHz = maxVal > 12 ? (maxBin * nyquist) / bins : fallbackBeatHz;

    this.snapshot.envelopeWriteIndex = this.writeIndex;
    this.snapshot.dominantHz = isPlaying ? fallbackBeatHz || binHz : fallbackBeatHz;
    this.snapshot.modulationDepthPct = isPlaying ? Math.max(fallbackDepthPct, Math.min(60, measuredDepth)) : 0;
    this.snapshot.peakDb = isPlaying ? db : -60;
    this.snapshot.energy = isPlaying ? Math.min(1, rms * 3.8) : 0;
    return this.snapshot;
  }
}
