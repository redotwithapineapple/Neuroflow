import type { MusicDensity, ScaleId } from "./types";

const SCALES: Record<ScaleId, { notes: number[]; chords: number[][] }> = {
  pentatonic: {
    notes: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25],
    chords: [
      [130.81, 196.0, 261.63, 329.63],
      [146.83, 220.0, 261.63, 329.63],
      [110.0, 164.81, 220.0, 261.63],
      [130.81, 196.0, 293.66, 392.0]
    ]
  },
  lydian: {
    notes: [261.63, 293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 523.25],
    chords: [
      [130.81, 196.0, 246.94, 329.63],
      [146.83, 220.0, 293.66, 369.99],
      [110.0, 164.81, 246.94, 329.63],
      [130.81, 185.0, 246.94, 329.63]
    ]
  },
  dorian: {
    notes: [220.0, 246.94, 261.63, 293.66, 329.63, 369.99, 392.0, 440.0],
    chords: [
      [110.0, 164.81, 220.0, 261.63],
      [146.83, 220.0, 261.63, 329.63],
      [130.81, 196.0, 261.63, 329.63],
      [110.0, 164.81, 196.0, 261.63]
    ]
  },
  minor9: {
    notes: [196.0, 220.0, 233.08, 261.63, 293.66, 349.23, 392.0, 440.0],
    chords: [
      [110.0, 164.81, 196.0, 246.94],
      [146.83, 207.65, 261.63, 329.63],
      [130.81, 196.0, 233.08, 293.66],
      [116.54, 174.61, 220.0, 293.66]
    ]
  }
};

function createReverbImpulse(ctx: AudioContext, durationSec: number, decay = 2.6): AudioBuffer {
  const sr = ctx.sampleRate;
  const clamped = Math.min(6, Math.max(1.2, durationSec));
  const length = Math.floor(sr * clamped);
  const impulse = ctx.createBuffer(2, length, sr);

  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.pow(1 - t, decay);
      const white = Math.random() * 2 - 1;
      // Gentle high-frequency damping over tail
      const damp = 0.45 - t * 0.30;
      lp += damp * (white - lp);
      data[i] = lp * env * 0.85;
    }
  }
  return impulse;
}

export class MusicEngine {
  private ctx: AudioContext;
  private dryBus: GainNode;
  private reverbNode: ConvolverNode;
  private reverbWet: GainNode;
  private keysBus: GainNode;
  private padBus: GainNode;
  private padFilter: BiquadFilterNode;
  private padOscs: OscillatorNode[] = [];
  private padLfo: OscillatorNode;

  // Sub-bass drone (Layer 10)
  private subBus: GainNode;
  private subOsc1: OscillatorNode;
  private subOsc2: OscillatorNode;
  private subLfo: OscillatorNode;

  private active = false;
  private scale: ScaleId = "minor9";
  private density: MusicDensity = "balanced";
  private bowlMode = false;
  private currentReverbSize = 2.8;
  private chordIndex = 0;
  private keyLevel = 0.4;
  private noteTimer: number | null = null;
  private chordTimer: number | null = null;
  private bowlTimer: number | null = null;

  constructor(ctx: AudioContext, destination: AudioNode) {
    this.ctx = ctx;

    // Shared dry + convolution reverb FX bus
    this.dryBus = ctx.createGain();
    this.dryBus.gain.value = 0.88;
    this.dryBus.connect(destination);

    this.reverbNode = ctx.createConvolver();
    this.reverbNode.buffer = createReverbImpulse(ctx, this.currentReverbSize);

    this.reverbWet = ctx.createGain();
    this.reverbWet.gain.value = 0.34;
    this.reverbNode.connect(this.reverbWet).connect(destination);

    // Keys stem
    this.keysBus = ctx.createGain();
    this.keysBus.gain.value = 0.42;
    this.keysBus.connect(this.dryBus);
    this.keysBus.connect(this.reverbNode);

    // Evolving harmonic pad stem
    this.padBus = ctx.createGain();
    this.padBus.gain.value = 0.0001;

    this.padFilter = ctx.createBiquadFilter();
    this.padFilter.type = "lowpass";
    this.padFilter.frequency.value = 780;
    this.padFilter.Q.value = 0.7;

    this.padLfo = ctx.createOscillator();
    this.padLfo.type = "sine";
    this.padLfo.frequency.value = 0.08;
    const padLfoGain = ctx.createGain();
    padLfoGain.gain.value = 260;
    this.padLfo.connect(padLfoGain).connect(this.padFilter.frequency);
    this.padLfo.start();

    this.padFilter.connect(this.padBus);
    this.padBus.connect(this.dryBus);
    this.padBus.connect(this.reverbNode);

    const initialChord = SCALES[this.scale].chords[0];
    for (let i = 0; i < 4; i++) {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? "triangle" : "sine";
      osc.frequency.value = initialChord[i];
      osc.detune.value = (i - 1.5) * 4.5;

      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.14 : 0.095;

      const pan = ctx.createStereoPanner();
      pan.pan.value = (i - 1.5) * 0.32;

      osc.connect(g).connect(pan).connect(this.padFilter);
      osc.start();
      this.padOscs.push(osc);
    }

    // Sub-bass drone (Layer 10)
    this.subBus = ctx.createGain();
    this.subBus.gain.value = 0.0001;

    const subFilter = ctx.createBiquadFilter();
    subFilter.type = "lowpass";
    subFilter.frequency.value = 160;

    this.subOsc1 = ctx.createOscillator();
    this.subOsc1.type = "sine";
    this.subOsc1.frequency.value = 65.41;

    this.subOsc2 = ctx.createOscillator();
    this.subOsc2.type = "triangle";
    this.subOsc2.frequency.value = 130.81;
    const sub2Gain = ctx.createGain();
    sub2Gain.gain.value = 0.16;

    this.subLfo = ctx.createOscillator();
    this.subLfo.type = "sine";
    this.subLfo.frequency.value = 0.07;
    const subLfoDepth = ctx.createGain();
    subLfoDepth.gain.value = 0.12;
    const subBreath = ctx.createGain();
    subBreath.gain.value = 0.88;
    this.subLfo.connect(subLfoDepth).connect(subBreath.gain);

    this.subOsc1.connect(subBreath);
    this.subOsc2.connect(sub2Gain).connect(subBreath);
    subBreath.connect(subFilter).connect(this.subBus).connect(destination);
    this.subOsc1.start();
    this.subOsc2.start();
    this.subLfo.start();
  }

  setActive(active: boolean): void {
    this.active = active;
    if (active) {
      this.startSchedulers();
    } else {
      this.stopSchedulers();
    }
  }

  setLevels(keys: number, pad: number, subBass: number, rampSec = 0.4): void {
    const now = this.ctx.currentTime;
    const tc = Math.max(0.03, rampSec / 3);
    this.keyLevel = Math.max(0, keys);
    this.keysBus.gain.setTargetAtTime(this.keyLevel * 0.65, now, tc);
    this.padBus.gain.setTargetAtTime(Math.max(0, pad) * 0.46, now, tc);
    this.subBus.gain.setTargetAtTime(Math.max(0, subBass) * 0.24, now, tc);
  }

  setMusicalParams(
    scale: ScaleId,
    density: MusicDensity,
    bowlMode: boolean,
    reverbSize: number,
    reverbWet: number,
    carrierHz: number
  ): void {
    const scaleChanged = this.scale !== scale;
    this.scale = scale;
    this.density = density;
    this.bowlMode = bowlMode;

    const now = this.ctx.currentTime;
    this.reverbWet.gain.setTargetAtTime(Math.min(0.75, Math.max(0.1, reverbWet)), now, 0.35);

    if (Math.abs(reverbSize - this.currentReverbSize) > 0.65) {
      this.currentReverbSize = reverbSize;
      this.reverbNode.buffer = createReverbImpulse(this.ctx, reverbSize);
    }

    // Align sub-bass root gently inside 52–98 Hz
    let root = carrierHz * 0.5;
    while (root > 98) root *= 0.5;
    while (root < 52) root *= 2;
    this.subOsc1.frequency.setTargetAtTime(root, now, 0.6);
    this.subOsc2.frequency.setTargetAtTime(root * 2, now, 0.6);

    if (scaleChanged) {
      this.chordIndex = 0;
      this.applyCurrentChord(1.8);
    }
  }

  private applyCurrentChord(rampSec = 2.4): void {
    const chords = SCALES[this.scale].chords;
    const chord = chords[this.chordIndex % chords.length];
    const now = this.ctx.currentTime;
    const tc = Math.max(0.2, rampSec / 3);
    for (let i = 0; i < this.padOscs.length; i++) {
      this.padOscs[i].frequency.setTargetAtTime(chord[i % chord.length], now, tc);
    }
  }

  private playFeltNote(): void {
    if (!this.active || this.keyLevel < 0.03) return;
    const scaleDef = SCALES[this.scale];
    const freq = scaleDef.notes[Math.floor(Math.random() * scaleDef.notes.length)];
    const now = this.ctx.currentTime;
    const velocity = 0.28 + Math.random() * 0.42;
    const decay = 2.1 + Math.random() * 1.9;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.22 * velocity, now + 0.016);
    env.gain.exponentialRampToValueAtTime(0.0001, now + decay);

    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(freq * (2.6 + velocity * 1.8), now);
    lp.frequency.exponentialRampToValueAtTime(Math.max(240, freq * 1.15), now + decay * 0.7);

    const pan = this.ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.48;

    const fundamental = this.ctx.createOscillator();
    fundamental.type = "sine";
    fundamental.frequency.value = freq;

    const overtone = this.ctx.createOscillator();
    overtone.type = "triangle";
    overtone.frequency.value = freq * 2;
    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.value = 0.14 * velocity;

    fundamental.connect(lp);
    overtone.connect(overtoneGain).connect(lp);
    lp.connect(env).connect(pan).connect(this.keysBus);

    fundamental.onended = () => {
      try {
        fundamental.disconnect();
        overtone.disconnect();
        overtoneGain.disconnect();
        lp.disconnect();
        env.disconnect();
        pan.disconnect();
      } catch {
        // Ignore
      }
    };

    fundamental.start(now);
    overtone.start(now);
    fundamental.stop(now + decay + 0.08);
    overtone.stop(now + decay + 0.08);
  }

  private playChime(): void {
    if (!this.active || !this.bowlMode) return;
    const notes = SCALES[this.scale].chords[0];
    const base = notes[Math.floor(Math.random() * Math.min(3, notes.length))] * 2;
    const now = this.ctx.currentTime;
    const dur = 5.4;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.065, now + 0.045);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const o1 = this.ctx.createOscillator();
    o1.type = "sine";
    o1.frequency.value = base;

    const o2 = this.ctx.createOscillator();
    o2.type = "sine";
    o2.frequency.value = base * 2.756; // soft bowl partial
    const g2 = this.ctx.createGain();
    g2.gain.value = 0.18;

    o1.connect(env);
    o2.connect(g2).connect(env);
    env.connect(this.reverbNode);

    o1.onended = () => {
      try {
        o1.disconnect();
        o2.disconnect();
        g2.disconnect();
        env.disconnect();
      } catch {
        // Ignore
      }
    };

    o1.start(now);
    o2.start(now);
    o1.stop(now + dur + 0.1);
    o2.stop(now + dur + 0.1);
  }

  private scheduleNextNote(): void {
    if (!this.active) return;
    const baseDelay =
      this.density === "sparse" ? 4400 : this.density === "lush" ? 1900 : 3000;
    const jitter = Math.random() * baseDelay * 0.85;
    this.noteTimer = window.setTimeout(() => {
      this.playFeltNote();
      this.scheduleNextNote();
    }, baseDelay + jitter);
  }

  private startSchedulers(): void {
    if (this.noteTimer === null) this.scheduleNextNote();
    if (this.chordTimer === null) {
      this.chordTimer = window.setInterval(() => {
        if (!this.active) return;
        this.chordIndex = (this.chordIndex + 1) % SCALES[this.scale].chords.length;
        this.applyCurrentChord(2.8);
      }, 11500);
    }
    if (this.bowlTimer === null) {
      this.bowlTimer = window.setInterval(() => {
        this.playChime();
      }, 12500);
    }
  }

  private stopSchedulers(): void {
    if (this.noteTimer !== null) {
      window.clearTimeout(this.noteTimer);
      this.noteTimer = null;
    }
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    if (this.bowlTimer !== null) {
      window.clearInterval(this.bowlTimer);
      this.bowlTimer = null;
    }
  }

  dispose(): void {
    this.stopSchedulers();
    for (const o of [...this.padOscs, this.padLfo, this.subOsc1, this.subOsc2, this.subLfo]) {
      try {
        o.stop();
        o.disconnect();
      } catch {
        // Ignore
      }
    }
    this.padOscs = [];
  }
}
