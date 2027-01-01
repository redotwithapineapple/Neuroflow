import type {
  EntrainmentMode,
  EntrainmentShape,
  LayerTuningState,
  NeuralEffectLevel
} from "./types";

// Musical sinusoidal AM modulation depths (never harsh choppy gating)
const NEURAL_AM_DEPTH: Record<NeuralEffectLevel, number> = {
  low: 0.05,
  medium: 0.12,
  high: 0.2
};

export interface EntrainmentMetrics {
  targetHz: number;
  amDepthPct: number;
  configuredDepthPct: number;
  phase: number;
  amEnvelope: number;
}

function shapeToOscType(shape: EntrainmentShape): OscillatorType {
  if (shape === "rounded-tri") return "triangle";
  return "sine";
}

function makeBreathWave(ctx: AudioContext): PeriodicWave {
  // Smooth asymmetric rounded breath harmonic curve (gentle rise, soft linger)
  const real = new Float32Array([0, 0.08, -0.05, 0.01, 0]);
  const imag = new Float32Array([0, 1.0, 0.18, 0.04, 0]);
  return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
}

export class EntrainmentEngine {
  private ctx: AudioContext;
  readonly amInput: GainNode;
  private amBus: GainNode;
  private amWarmShelf: BiquadFilterNode;
  private amLfo: OscillatorNode;
  private amLfoGain: GainNode;
  private amShaperLP: BiquadFilterNode;
  private breathWave: PeriodicWave | null = null;

  // Optional gentle stereo binaural pair
  private leftOsc: OscillatorNode;
  private rightOsc: OscillatorNode;
  private binauralGain: GainNode;
  private binauralFilter: BiquadFilterNode;

  // Softened rhythmic pulse carrier (isochronic-inspired, rounded sine)
  private isoCarrier: OscillatorNode;
  private isoHarmonic: OscillatorNode;
  private isoHarmGain: GainNode;
  private isoModLfo: OscillatorNode;
  private isoModDepth: GainNode;
  private isoGate: GainNode;
  private isoGain: GainNode;

  private currentBeatHz = 16;
  private currentDepth = 0.09;
  private configuredDepth = 0.09;
  private currentShape: EntrainmentShape = "sine";
  private currentMode: EntrainmentMode = "am-binaural";
  private startTime: number;

  constructor(ctx: AudioContext, destination: AudioNode) {
    this.ctx = ctx;
    this.startTime = ctx.currentTime;

    try {
      this.breathWave = makeBreathWave(ctx);
    } catch {
      this.breathWave = null;
    }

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

    // Gentle low-pass smooths triangle/breath harmonics so AM never clicks
    this.amShaperLP = ctx.createBiquadFilter();
    this.amShaperLP.type = "lowpass";
    this.amShaperLP.frequency.value = 28;
    this.amShaperLP.Q.value = 0.5;

    this.amWarmShelf = ctx.createBiquadFilter();
    this.amWarmShelf.type = "highshelf";
    this.amWarmShelf.frequency.value = 2200;
    this.amWarmShelf.gain.value = -3.0;

    this.amLfo.connect(this.amShaperLP);
    this.amShaperLP.connect(this.amLfoGain);
    this.amLfoGain.connect(this.amBus.gain);
    this.amInput.connect(this.amBus);
    this.amBus.connect(this.amWarmShelf);
    this.amWarmShelf.connect(destination);
    this.amLfo.start();

    // 2. Subtle stereo binaural beats (softly low-passed so never piercing)
    this.binauralFilter = ctx.createBiquadFilter();
    this.binauralFilter.type = "lowpass";
    this.binauralFilter.frequency.value = 340;
    this.binauralFilter.Q.value = 0.5;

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

    // 3. Soft rhythmic pulse carrier (isochronic-inspired + optional harmonic fifth)
    this.isoCarrier = ctx.createOscillator();
    this.isoCarrier.type = "sine";
    this.isoCarrier.frequency.value = 196;

    this.isoHarmonic = ctx.createOscillator();
    this.isoHarmonic.type = "sine";
    this.isoHarmonic.frequency.value = 294;
    this.isoHarmGain = ctx.createGain();
    this.isoHarmGain.gain.value = 0.0001;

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
    isoFilter.frequency.value = 320;
    isoFilter.Q.value = 0.5;

    this.isoModLfo.connect(this.isoModDepth).connect(this.isoGate.gain);
    this.isoCarrier.connect(this.isoGate);
    this.isoHarmonic.connect(this.isoHarmGain).connect(this.isoGate);
    this.isoGate.connect(isoFilter).connect(this.isoGain).connect(destination);
    this.isoCarrier.start();
    this.isoHarmonic.start();
    this.isoModLfo.start();
  }

  private applyShape(shape: EntrainmentShape): void {
    if (this.currentShape === shape) return;
    this.currentShape = shape;
    if (shape === "breath" && this.breathWave) {
      this.amLfo.setPeriodicWave(this.breathWave);
      this.isoModLfo.setPeriodicWave(this.breathWave);
    } else {
      const t = shapeToOscType(shape);
      this.amLfo.type = t;
      this.isoModLfo.type = t;
    }
  }

  update(
    beatHz: number,
    carrierHz: number,
    neuralLevel: NeuralEffectLevel,
    entrainmentMix: number,
    binauralBlend: number,
    isochronicBlend: number,
    amDepthScale = 1,
    rampSec = 0.8,
    tuning?: LayerTuningState["entrainment"]
  ): void {
    const now = this.ctx.currentTime;
    const tc = Math.max(0.04, rampSec / 3);

    const mode: EntrainmentMode = tuning?.mode ?? "am-binaural";
    const shape: EntrainmentShape = tuning?.shape ?? "sine";
    const smoothness = tuning ? Math.min(1, Math.max(0, tuning.smoothness)) : 0.65;
    this.currentMode = mode;
    this.applyShape(shape);

    const chosenBeat = tuning?.manualBeatEnabled ? tuning.manualBeatHz : beatHz;
    const chosenCarrier = tuning ? tuning.carrierHz : carrierHz;
    const safeBeat = Math.min(44, Math.max(0.5, chosenBeat));
    const safeCarrier = Math.min(360, Math.max(88, chosenCarrier));
    const clampedMix = Math.min(1, Math.max(0, entrainmentMix));
    const scale = Math.min(1.3, Math.max(0.4, amDepthScale));

    // Mode routing flags
    const amEnabled = mode !== "binaural-only";
    const binEnabled = mode === "am-binaural" || mode === "binaural-only";
    const isoEnabled = mode === "isochronic-soft" || mode === "harmonic-pulse";
    const harmonicBoost = mode === "harmonic-pulse" ? 0.35 : 0.0001;

    // Smoothing filter cutoff for AM LFO envelope
    const smoothCut = Math.max(safeBeat * 1.4, 8 + (1 - smoothness) * 70);
    this.amShaperLP.frequency.setTargetAtTime(smoothCut, now, tc);

    const maxDepth = NEURAL_AM_DEPTH[neuralLevel] * scale * (mode === "harmonic-pulse" ? 1.1 : 1);
    const configured = Math.min(0.24, maxDepth * clampedMix);
    const targetDepth = amEnabled ? configured : 0;

    this.currentBeatHz = safeBeat;
    this.currentDepth = targetDepth;
    this.configuredDepth = configured;

    this.amLfo.frequency.setTargetAtTime(safeBeat, now, tc);
    this.amLfoGain.gain.setTargetAtTime(targetDepth * 0.5, now, tc);
    this.amBus.gain.setTargetAtTime(1.0 - targetDepth * 0.5, now, tc);

    // Warm high-shelf softens AM sidebands when intensity or beat rate climbs
    const shelfDb = Math.max(-7.5, Math.min(-1.5, -2.0 - targetDepth * 16 - (safeBeat > 20 ? 1.5 : 0)));
    this.amWarmShelf.gain.setTargetAtTime(shelfDb, now, tc);

    // Stereo binaural pair
    this.leftOsc.frequency.setTargetAtTime(Math.max(55, safeCarrier - safeBeat * 0.5), now, tc);
    this.rightOsc.frequency.setTargetAtTime(safeCarrier + safeBeat * 0.5, now, tc);
    const modeBinBoost = mode === "binaural-only" ? Math.max(0.45, binauralBlend) : binauralBlend;
    const binauralAmp = binEnabled ? Math.max(0, modeBinBoost) * clampedMix * 0.046 : 0.0001;
    this.binauralGain.gain.setTargetAtTime(binauralAmp, now, tc);

    // Soft rhythmic pulse carrier (isochronic / harmonic)
    this.isoCarrier.frequency.setTargetAtTime(safeCarrier, now, tc);
    this.isoHarmonic.frequency.setTargetAtTime(safeCarrier * 1.5, now, tc);
    this.isoHarmGain.gain.setTargetAtTime(harmonicBoost, now, tc);
    this.isoModLfo.frequency.setTargetAtTime(safeBeat, now, tc);
    const isoScale = neuralLevel === "high" ? 0.92 : neuralLevel === "medium" ? 0.68 : 0.36;
    const effectiveIsoBlend = isoEnabled ? Math.max(0.4, isochronicBlend) : isochronicBlend * 0.6;
    const isoAmp = Math.max(0, effectiveIsoBlend) * clampedMix * 0.028 * isoScale;
    this.isoGain.gain.setTargetAtTime(isoAmp, now, tc);
  }

  getMetrics(): EntrainmentMetrics {
    const elapsed = this.ctx.currentTime - this.startTime;
    const phase = (elapsed * this.currentBeatHz) % 1;
    const amEnvelope = 1 - this.currentDepth * 0.5 + Math.sin(phase * Math.PI * 2) * (this.currentDepth * 0.5);
    return {
      targetHz: this.currentBeatHz,
      amDepthPct: Math.round(this.currentDepth * 100),
      configuredDepthPct: Math.round(
        (this.currentMode === "binaural-only" ? this.configuredDepth : this.currentDepth) * 100
      ),
      phase,
      amEnvelope
    };
  }

  dispose(): void {
    for (const o of [this.amLfo, this.leftOsc, this.rightOsc, this.isoCarrier, this.isoHarmonic, this.isoModLfo]) {
      try {
        o.stop();
        o.disconnect();
      } catch {
        // Ignore
      }
    }
  }
}
