import type { NeuralEffectLevel } from "./types";

// Musical sinusoidal AM modulation depths (never harsh choppy gating)
const NEURAL_AM_DEPTH: Record<NeuralEffectLevel, number> = {
  low: 0.06,
  medium: 0.14,
  high: 0.26
};

export interface EntrainmentMetrics {
  targetHz: number;
  amDepthPct: number;
  phase: number;
  amEnvelope: number;
}

export class EntrainmentEngine {
  private ctx: AudioContext;
  readonly amInput: GainNode;
  private amBus: GainNode;
  private amLfo: OscillatorNode;
  private amLfoGain: GainNode;

  // Optional gentle stereo binaural pair
  private leftOsc: OscillatorNode;
  private rightOsc: OscillatorNode;
  private binauralGain: GainNode;
  private binauralFilter: BiquadFilterNode;

  // Softened rhythmic pulse blend
  private isoCarrier: OscillatorNode;
  private isoModLfo: OscillatorNode;
  private isoModDepth: GainNode;
  private isoGate: GainNode;
  private isoGain: GainNode;

  private currentBeatHz = 16;
  private currentDepth = 0.09;
  private startTime: number;

  constructor(ctx: AudioContext, destination: AudioNode) {
    this.ctx = ctx;
    this.startTime = ctx.currentTime;

    // 1. Musical AM bus (works on speakers & tablets without headphones)
    this.amInput = ctx.createGain();
    this.amInput.gain.value = 1.0;

    this.amBus = ctx.createGain();
    this.amBus.gain.value = 1.0 - this.currentDepth * 0.5;

    this.amLfo = ctx.createOscillator();
    this.amLfo.type = "sine";
    this.amLfo.frequency.value = this.currentBeatHz;

    this.amLfoGain = ctx.createGain();
    this.amLfoGain.gain.value = this.currentDepth * 0.5;

    this.amLfo.connect(this.amLfoGain);
    this.amLfoGain.connect(this.amBus.gain);
    this.amInput.connect(this.amBus);
    this.amBus.connect(destination);
    this.amLfo.start();

    // 2. Subtle stereo binaural beats (softly low-passed so never piercing)
    this.binauralFilter = ctx.createBiquadFilter();
    this.binauralFilter.type = "lowpass";
    this.binauralFilter.frequency.value = 420;
    this.binauralFilter.Q.value = 0.55;

    this.binauralGain = ctx.createGain();
    this.binauralGain.gain.value = 0.0001;

    const leftPan = ctx.createStereoPanner();
    leftPan.pan.value = -1;
    const rightPan = ctx.createStereoPanner();
    rightPan.pan.value = 1;

    this.leftOsc = ctx.createOscillator();
    this.leftOsc.type = "sine";
    this.leftOsc.frequency.value = 188;

    this.rightOsc = ctx.createOscillator();
    this.rightOsc.type = "sine";
    this.rightOsc.frequency.value = 204;

    this.leftOsc.connect(leftPan).connect(this.binauralFilter);
    this.rightOsc.connect(rightPan).connect(this.binauralFilter);
    this.binauralFilter.connect(this.binauralGain).connect(destination);
    this.leftOsc.start();
    this.rightOsc.start();

    // 3. Soft rhythmic pulse carrier (isochronic-inspired, rounded sine)
    this.isoCarrier = ctx.createOscillator();
    this.isoCarrier.type = "sine";
    this.isoCarrier.frequency.value = 196;

    this.isoGate = ctx.createGain();
    this.isoGate.gain.value = 0.5;

    this.isoModLfo = ctx.createOscillator();
    this.isoModLfo.type = "sine";
    this.isoModLfo.frequency.value = 16;

    this.isoModDepth = ctx.createGain();
    this.isoModDepth.gain.value = 0.36;

    this.isoGain = ctx.createGain();
    this.isoGain.gain.value = 0.0001;

    const isoFilter = ctx.createBiquadFilter();
    isoFilter.type = "lowpass";
    isoFilter.frequency.value = 380;

    this.isoModLfo.connect(this.isoModDepth).connect(this.isoGate.gain);
    this.isoCarrier.connect(this.isoGate).connect(isoFilter).connect(this.isoGain).connect(destination);
    this.isoCarrier.start();
    this.isoModLfo.start();
  }

  update(
    beatHz: number,
    carrierHz: number,
    neuralLevel: NeuralEffectLevel,
    entrainmentMix: number,
    binauralBlend: number,
    isochronicBlend: number,
    amDepthScale = 1,
    rampSec = 0.8
  ): void {
    const now = this.ctx.currentTime;
    const tc = Math.max(0.04, rampSec / 3);
    const safeBeat = Math.min(44, Math.max(0.5, beatHz));
    const safeCarrier = Math.min(340, Math.max(88, carrierHz));
    const clampedMix = Math.min(1, Math.max(0, entrainmentMix));
    const scale = Math.min(1.3, Math.max(0.4, amDepthScale));

    const maxDepth = NEURAL_AM_DEPTH[neuralLevel] * scale;
    const targetDepth = Math.min(0.32, maxDepth * clampedMix);
    this.currentBeatHz = safeBeat;
    this.currentDepth = targetDepth;

    this.amLfo.frequency.setTargetAtTime(safeBeat, now, tc);
    this.amLfoGain.gain.setTargetAtTime(targetDepth * 0.5, now, tc);
    this.amBus.gain.setTargetAtTime(1.0 - targetDepth * 0.5, now, tc);

    this.leftOsc.frequency.setTargetAtTime(Math.max(55, safeCarrier - safeBeat * 0.5), now, tc);
    this.rightOsc.frequency.setTargetAtTime(safeCarrier + safeBeat * 0.5, now, tc);
    const binauralAmp = Math.max(0, binauralBlend) * clampedMix * 0.048;
    this.binauralGain.gain.setTargetAtTime(binauralAmp, now, tc);

    this.isoCarrier.frequency.setTargetAtTime(safeCarrier, now, tc);
    this.isoModLfo.frequency.setTargetAtTime(safeBeat, now, tc);
    const isoScale = neuralLevel === "high" ? 1.15 : neuralLevel === "medium" ? 0.78 : 0.4;
    const isoAmp = Math.max(0, isochronicBlend) * clampedMix * 0.036 * isoScale;
    this.isoGain.gain.setTargetAtTime(isoAmp, now, tc);
  }

  getMetrics(): EntrainmentMetrics {
    const elapsed = this.ctx.currentTime - this.startTime;
    const phase = (elapsed * this.currentBeatHz) % 1;
    const amEnvelope = 1 - this.currentDepth * 0.5 + Math.sin(phase * Math.PI * 2) * (this.currentDepth * 0.5);
    return {
      targetHz: this.currentBeatHz,
      amDepthPct: Math.round(this.currentDepth * 100),
      phase,
      amEnvelope
    };
  }

  dispose(): void {
    for (const o of [this.amLfo, this.leftOsc, this.rightOsc, this.isoCarrier, this.isoModLfo]) {
      try {
        o.stop();
        o.disconnect();
      } catch {
        // Ignore
      }
    }
  }
}
