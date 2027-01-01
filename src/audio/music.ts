import type { MusicDensity, ScaleId } from "./types";

// Intervals in semitones relative to world rootHz — tasteful 7th, 9th, sus2, and add9 voicings
const SCALE_INTERVALS: Record<ScaleId, { melody: number[]; chords: number[][] }> = {
  pentatonic: {
    melody: [0, 2, 4, 7, 9, 12, 14, 16, 19],
    chords: [
      [0, 7, 12, 14],     // sus2
      [2, 9, 14, 16],     // add9 color
      [-3, 4, 9, 12],     // vi7
      [-5, 2, 7, 11]      // maj7
    ]
  },
  lydian: {
    melody: [0, 2, 4, 6, 7, 9, 11, 12, 14, 18],
    chords: [
      [0, 7, 11, 14],     // maj9
      [2, 9, 14, 18],     // II add#4 feel
      [-3, 4, 11, 14],    // vi add9
      [-5, 2, 6, 11]      // V7 color
    ]
  },
  dorian: {
    melody: [0, 2, 3, 5, 7, 9, 10, 12, 14, 15],
    chords: [
      [0, 7, 10, 14],     // m9
      [5, 9, 12, 14],     // IV add9
      [-2, 5, 10, 14],    // VII sus2
      [0, 3, 7, 10]       // m7
    ]
  },
  minor9: {
    melody: [0, 2, 3, 7, 10, 12, 14, 15, 19],
    chords: [
      [0, 7, 10, 14],     // i9
      [-4, 3, 7, 10],     // bVI maj7
      [-2, 5, 10, 14],    // bVII add9
      [3, 7, 10, 14]      // bIII maj9
    ]
  }
};

function semiToHz(rootHz: number, semis: number): number {
  return rootHz * Math.pow(2, semis / 12);
}

function createReverbImpulse(ctx: AudioContext, durationSec: number, decay = 2.4): AudioBuffer {
  const sr = ctx.sampleRate;
  const clamped = Math.min(5.8, Math.max(1.4, durationSec));
  const length = Math.floor(sr * clamped);
  const impulse = ctx.createBuffer(2, length, sr);

  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.pow(1 - t, decay);
      const white = Math.random() * 2 - 1;
      const damp = 0.56 - t * 0.34;
      lp += damp * (white - lp);
      data[i] = lp * env * 0.9;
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
  private chimeBus: GainNode;
  private padBus: GainNode;
  private padHPF: BiquadFilterNode;
  private padFilter: BiquadFilterNode;
  private padOscs: OscillatorNode[] = [];
  private padLfo: OscillatorNode;
  private padLfoGain: GainNode;

  // Grounded sub-bass drone (Layer 10)
  private subBus: GainNode;
  private subOsc1: OscillatorNode;
  private subOsc2: OscillatorNode;
  private subLfo: OscillatorNode;

  private active = false;
  private scale: ScaleId = "minor9";
  private rootHz = 220;
  private noteCadenceMs = 3000;
  private density: MusicDensity = "balanced";
  private bowlMode = false;
  private currentReverbSize = 3.0;
  private chordIndex = 0;
  private keyLevel = 0.55;
  private padLevel = 0.4;

  private noteTimer: number | null = null;
  private chordTimer: number | null = null;
  private bowlTimer: number | null = null;
  private onNotePulse: ((intensity: number) => void) | null;

  constructor(
    ctx: AudioContext,
    destination: AudioNode,
    onNotePulse?: (intensity: number) => void
  ) {
    this.ctx = ctx;
    this.onNotePulse = onNotePulse ?? null;

    // Lush shared stereo convolution reverb bus
    this.dryBus = ctx.createGain();
    this.dryBus.gain.value = 0.9;
    this.dryBus.connect(destination);

    this.reverbNode = ctx.createConvolver();
    this.reverbNode.buffer = createReverbImpulse(ctx, this.currentReverbSize);

    const revHPF = ctx.createBiquadFilter();
    revHPF.type = "highpass";
    revHPF.frequency.value = 160; // Keep reverb tails crystal-clear, never muddy

    this.reverbWet = ctx.createGain();
    this.reverbWet.gain.value = 0.4;
    this.reverbNode.connect(revHPF).connect(this.reverbWet).connect(destination);

    // Felt Piano / Rhodes stem (forward & clear)
    this.keysBus = ctx.createGain();
    this.keysBus.gain.value = 0.55;
    const keysHPF = ctx.createBiquadFilter();
    keysHPF.type = "highpass";
    keysHPF.frequency.value = 120;
    this.keysBus.connect(keysHPF);
    keysHPF.connect(this.dryBus);
    keysHPF.connect(this.reverbNode);

    // Resonant chimes & harmonic bell stem
    this.chimeBus = ctx.createGain();
    this.chimeBus.gain.value = 0.72;
    this.chimeBus.connect(this.dryBus);
    this.chimeBus.connect(this.reverbNode);

    // Evolving warm harmonic pads (carved above 85 Hz so never muddy)
    this.padBus = ctx.createGain();
    this.padBus.gain.value = 0.0001;

    this.padHPF = ctx.createBiquadFilter();
    this.padHPF.type = "highpass";
    this.padHPF.frequency.value = 85;
    this.padHPF.Q.value = 0.65;

    this.padFilter = ctx.createBiquadFilter();
    this.padFilter.type = "lowpass";
    this.padFilter.frequency.value = 880;
    this.padFilter.Q.value = 0.75;

    this.padLfo = ctx.createOscillator();
    this.padLfo.type = "sine";
    this.padLfo.frequency.value = 0.055; // ~18s slow breath cycle
    this.padLfoGain = ctx.createGain();
    this.padLfoGain.gain.value = 420;
    this.padLfo.connect(this.padLfoGain).connect(this.padFilter.frequency);
    this.padLfo.start();

    this.padHPF.connect(this.padFilter).connect(this.padBus);
    this.padBus.connect(this.dryBus);
    this.padBus.connect(this.reverbNode);

    const initialChord = SCALE_INTERVALS[this.scale].chords[0];
    for (let i = 0; i < 4; i++) {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? "triangle" : "sine";
      osc.frequency.value = semiToHz(this.rootHz * 0.5, initialChord[i]);
      osc.detune.value = (i - 1.5) * 4.2;

      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.11 : 0.075;

      const pan = ctx.createStereoPanner();
      pan.pan.value = (i - 1.5) * 0.36;

      osc.connect(g).connect(pan).connect(this.padHPF);
      osc.start();
      this.padOscs.push(osc);
    }

    // Grounded Sub-Bass Drone (clean sine support, kept gentle)
    this.subBus = ctx.createGain();
    this.subBus.gain.value = 0.0001;

    const subFilter = ctx.createBiquadFilter();
    subFilter.type = "lowpass";
    subFilter.frequency.value = 125;

    this.subOsc1 = ctx.createOscillator();
    this.subOsc1.type = "sine";
    this.subOsc1.frequency.value = 65.41;

    this.subOsc2 = ctx.createOscillator();
    this.subOsc2.type = "sine";
    this.subOsc2.frequency.value = 130.81;
    const sub2Gain = ctx.createGain();
    sub2Gain.gain.value = 0.18;

    this.subLfo = ctx.createOscillator();
    this.subLfo.type = "sine";
    this.subLfo.frequency.value = 0.06;
    const subLfoDepth = ctx.createGain();
    subLfoDepth.gain.value = 0.1;
    const subBreath = ctx.createGain();
    subBreath.gain.value = 0.9;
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
      // Gently greet playback with one soft opening chord after 180ms
      window.setTimeout(() => {
        if (this.active) this.playMusicalPhrase();
      }, 180);
    } else {
      this.stopSchedulers();
    }
  }

  setLevels(keys: number, pad: number, subBass: number, rampSec = 0.85): void {
    const now = this.ctx.currentTime;
    const tc = Math.max(0.04, rampSec / 3);
    this.keyLevel = Math.max(0, keys);
    this.padLevel = Math.max(0, pad);
    this.keysBus.gain.setTargetAtTime(this.keyLevel * 0.92, now, tc);
    this.padBus.gain.setTargetAtTime(this.padLevel * 0.42, now, tc);
    this.subBus.gain.setTargetAtTime(Math.max(0, subBass) * 0.16, now, tc);
  }

  setMusicalParams(
    scale: ScaleId,
    rootHz: number,
    noteCadenceMs: number,
    density: MusicDensity,
    bowlMode: boolean,
    reverbSize: number,
    reverbWet: number,
    carrierHz: number
  ): void {
    const changedHarmony = this.scale !== scale || Math.abs(this.rootHz - rootHz) > 2;
    this.scale = scale;
    this.rootHz = Math.min(440, Math.max(130, rootHz));
    this.noteCadenceMs = Math.min(9000, Math.max(1400, noteCadenceMs));
    this.density = density;
    this.bowlMode = bowlMode;

    const now = this.ctx.currentTime;
    this.reverbWet.gain.setTargetAtTime(Math.min(0.72, Math.max(0.18, reverbWet)), now, 0.45);

    if (Math.abs(reverbSize - this.currentReverbSize) > 0.65) {
      this.currentReverbSize = reverbSize;
      this.reverbNode.buffer = createReverbImpulse(this.ctx, reverbSize);
    }

    // Sub-bass root sits cleanly inside 52–92 Hz
    let root = carrierHz * 0.5;
    while (root > 92) root *= 0.5;
    while (root < 52) root *= 2;
    this.subOsc1.frequency.setTargetAtTime(root, now, 0.7);
    this.subOsc2.frequency.setTargetAtTime(root * 2, now, 0.7);

    if (changedHarmony) {
      this.chordIndex = 0;
      this.applyCurrentChord(1.6);
    }
  }

  private applyCurrentChord(rampSec = 2.2): void {
    const chords = SCALE_INTERVALS[this.scale].chords;
    const chord = chords[this.chordIndex % chords.length];
    const now = this.ctx.currentTime;
    const tc = Math.max(0.25, rampSec / 3);
    for (let i = 0; i < this.padOscs.length; i++) {
      const f = semiToHz(this.rootHz * 0.5, chord[i % chord.length]);
      this.padOscs[i].frequency.setTargetAtTime(f, now, tc);
    }
  }

  private triggerFeltVoice(freq: number, delaySec: number, velocity: number, decay: number, panPos: number): void {
    const now = this.ctx.currentTime + delaySec;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.26 * velocity, now + 0.014);
    env.gain.exponentialRampToValueAtTime(0.0001, now + decay);

    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(Math.min(4800, freq * (3.2 + velocity * 1.9)), now);
    lp.frequency.exponentialRampToValueAtTime(Math.max(260, freq * 1.35), now + decay * 0.75);

    const pan = this.ctx.createStereoPanner();
    pan.pan.value = Math.max(-0.85, Math.min(0.85, panPos));

    // Warm multi-partial felt-piano / Rhodes tone
    const o1 = this.ctx.createOscillator();
    o1.type = "sine";
    o1.frequency.value = freq;

    const o2 = this.ctx.createOscillator();
    o2.type = "triangle";
    o2.frequency.value = freq * 2;
    const g2 = this.ctx.createGain();
    g2.gain.value = 0.18 * velocity;

    const o3 = this.ctx.createOscillator();
    o3.type = "sine";
    o3.frequency.value = freq * 3;
    const g3 = this.ctx.createGain();
    g3.gain.value = 0.06 * velocity;

    o1.connect(lp);
    o2.connect(g2).connect(lp);
    o3.connect(g3).connect(lp);
    lp.connect(env).connect(pan).connect(this.keysBus);

    o1.onended = () => {
      try {
        o1.disconnect();
        o2.disconnect();
        o3.disconnect();
        g2.disconnect();
        g3.disconnect();
        lp.disconnect();
        env.disconnect();
        pan.disconnect();
      } catch {
        // Ignore
      }
    };

    o1.start(now);
    o2.start(now);
    o3.start(now);
    o1.stop(now + decay + 0.08);
    o2.stop(now + decay + 0.08);
    o3.stop(now + decay + 0.08);
  }

  private playMusicalPhrase(): void {
    if (!this.active || this.keyLevel < 0.03) return;
    const def = SCALE_INTERVALS[this.scale];
    const roll = Math.random();
    const baseVel = 0.42 + Math.random() * 0.34;

    if (roll < 0.45) {
      // Soft broken 2-3 note chord / arpeggio
      const chord = def.chords[this.chordIndex % def.chords.length];
      const count = this.density === "lush" ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const semi = chord[(i + Math.floor(Math.random() * 2)) % chord.length];
        const octave = i === count - 1 && Math.random() > 0.4 ? 12 : 0;
        const freq = semiToHz(this.rootHz, semi + octave);
        const delay = i * (0.14 + Math.random() * 0.14);
        this.triggerFeltVoice(freq, delay, baseVel * (0.9 - i * 0.12), 2.8 + Math.random() * 1.4, (i - 1) * 0.32);
      }
      this.onNotePulse?.(0.75 * this.keyLevel);
    } else {
      // Expressive single melodic note or soft fifth
      const idx = Math.floor(Math.random() * def.melody.length);
      const freq = semiToHz(this.rootHz, def.melody[idx]);
      this.triggerFeltVoice(freq, 0, baseVel, 2.6 + Math.random() * 1.6, (Math.random() * 2 - 1) * 0.45);
      if (this.density !== "sparse" && Math.random() > 0.45) {
        const topFreq = semiToHz(this.rootHz, def.melody[Math.min(def.melody.length - 1, idx + 2)]);
        this.triggerFeltVoice(topFreq, 0.24 + Math.random() * 0.18, baseVel * 0.72, 2.4 + Math.random() * 1.2, (Math.random() * 2 - 1) * 0.55);
      }
      this.onNotePulse?.(0.6 * this.keyLevel);
    }
  }

  private playChime(): void {
    if (!this.active || !this.bowlMode) return;
    const def = SCALE_INTERVALS[this.scale];
    const semi = def.melody[Math.floor(Math.random() * Math.min(6, def.melody.length))];
    const base = semiToHz(this.rootHz * 2, semi);
    const now = this.ctx.currentTime;
    const dur = 5.2;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.11, now + 0.022);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const pan = this.ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.62;

    const o1 = this.ctx.createOscillator();
    o1.type = "sine";
    o1.frequency.value = base;

    const o2 = this.ctx.createOscillator();
    o2.type = "sine";
    o2.frequency.value = base * 2.756; // crystalline bell partial
    const g2 = this.ctx.createGain();
    g2.gain.value = 0.22;

    const o3 = this.ctx.createOscillator();
    o3.type = "sine";
    o3.frequency.value = base * 4.07;
    const g3 = this.ctx.createGain();
    g3.gain.value = 0.08;

    o1.connect(env);
    o2.connect(g2).connect(env);
    o3.connect(g3).connect(env);
    env.connect(pan).connect(this.chimeBus);

    o1.onended = () => {
      try {
        o1.disconnect();
        o2.disconnect();
        o3.disconnect();
        g2.disconnect();
        g3.disconnect();
        env.disconnect();
        pan.disconnect();
      } catch {
        // Ignore
      }
    };

    o1.start(now);
    o2.start(now);
    o3.start(now);
    o1.stop(now + dur + 0.1);
    o2.stop(now + dur + 0.1);
    o3.stop(now + dur + 0.1);

    this.onNotePulse?.(0.95);
  }

  private scheduleNextNote(): void {
    if (!this.active) return;
    const densityFactor =
      this.density === "sparse" ? 1.45 : this.density === "lush" ? 0.72 : 1.0;
    const baseDelay = this.noteCadenceMs * densityFactor;
    const jitter = Math.random() * baseDelay * 0.45;
    this.noteTimer = window.setTimeout(() => {
      this.playMusicalPhrase();
      this.scheduleNextNote();
    }, baseDelay + jitter);
  }

  private startSchedulers(): void {
    if (this.noteTimer === null) this.scheduleNextNote();
    if (this.chordTimer === null) {
      this.chordTimer = window.setInterval(() => {
        if (!this.active) return;
        this.chordIndex = (this.chordIndex + 1) % SCALE_INTERVALS[this.scale].chords.length;
        this.applyCurrentChord(2.6);
      }, 10500);
    }
    if (this.bowlTimer === null) {
      this.bowlTimer = window.setInterval(() => {
        this.playChime();
      }, 6200);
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
