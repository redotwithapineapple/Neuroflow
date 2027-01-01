import {
  ROOT_NOTE_HZ,
  type LayerTuningState,
  type MusicDensity,
  type PadTimbre,
  type RoomSpaceId,
  type ScaleId,
  type SubBassTexture
} from "./types";

// Intervals in semitones relative to world rootHz — tasteful 7th, 9th, sus2, add9 & Japanese voicings
export const SCALE_INTERVALS: Record<ScaleId, { melody: number[]; chords: number[][] }> = {
  pentatonic: {
    melody: [0, 2, 4, 7, 9, 12, 14, 16, 19],
    chords: [
      [0, 7, 12, 14],
      [2, 9, 14, 16],
      [-3, 4, 9, 12],
      [-5, 2, 7, 11]
    ]
  },
  lydian: {
    melody: [0, 2, 4, 6, 7, 9, 11, 12, 14, 18],
    chords: [
      [0, 7, 11, 14],
      [2, 9, 14, 18],
      [-3, 4, 11, 14],
      [-5, 2, 6, 11]
    ]
  },
  dorian: {
    melody: [0, 2, 3, 5, 7, 9, 10, 12, 14, 15],
    chords: [
      [0, 7, 10, 14],
      [5, 9, 12, 14],
      [-2, 5, 10, 14],
      [0, 3, 7, 10]
    ]
  },
  minor9: {
    melody: [0, 2, 3, 7, 10, 12, 14, 15, 19],
    chords: [
      [0, 7, 10, 14],
      [-4, 3, 7, 10],
      [-2, 5, 10, 14],
      [3, 7, 10, 14]
    ]
  },
  major7: {
    melody: [0, 2, 4, 7, 9, 11, 12, 14, 16],
    chords: [
      [0, 4, 7, 11],
      [5, 9, 12, 16],
      [-3, 0, 4, 7],
      [2, 5, 9, 12]
    ]
  },
  hirajoshi: {
    melody: [0, 2, 3, 7, 8, 12, 14, 15, 19],
    chords: [
      [0, 7, 12, 14],
      [3, 7, 12, 15],
      [-4, 3, 7, 12],
      [0, 2, 7, 12]
    ]
  }
};

function semiToHz(rootHz: number, semis: number): number {
  return rootHz * Math.pow(2, semis / 12);
}

export const ROOM_SPACE_DEFAULTS: Record<RoomSpaceId, { label: string; decaySec: number; mix: number }> = {
  dry: { label: "Dry", decaySec: 0.6, mix: 0.08 },
  "intimate-study": { label: "Intimate Study", decaySec: 1.4, mix: 0.28 },
  "wooden-cabin": { label: "Wooden Cabin", decaySec: 2.1, mix: 0.36 },
  "warm-hall": { label: "Warm Hall", decaySec: 3.0, mix: 0.42 },
  "glass-conservatory": { label: "Glass Conservatory", decaySec: 4.1, mix: 0.52 },
  "deep-cathedral": { label: "Deep Cathedral", decaySec: 5.4, mix: 0.62 }
};

const ROOM_SPACE_CONFIG: Record<RoomSpaceId, { dampBase: number; dampDrop: number; hpf: number; gain: number }> = {
  dry: { dampBase: 0.25, dampDrop: 0.2, hpf: 240, gain: 0.08 },
  "intimate-study": { dampBase: 0.45, dampDrop: 0.25, hpf: 190, gain: 0.55 },
  "wooden-cabin": { dampBase: 0.38, dampDrop: 0.3, hpf: 165, gain: 0.68 },
  "warm-hall": { dampBase: 0.56, dampDrop: 0.34, hpf: 160, gain: 0.9 },
  "glass-conservatory": { dampBase: 0.78, dampDrop: 0.22, hpf: 210, gain: 0.92 },
  "deep-cathedral": { dampBase: 0.62, dampDrop: 0.28, hpf: 140, gain: 1.0 }
};

function createReverbImpulse(
  ctx: AudioContext,
  durationSec: number,
  space: RoomSpaceId = "warm-hall",
  decayExp = 2.4
): AudioBuffer {
  const sr = ctx.sampleRate;
  const prof = ROOM_SPACE_CONFIG[space];
  const clamped = Math.min(6.0, Math.max(0.5, durationSec));
  const length = Math.floor(sr * clamped);
  const impulse = ctx.createBuffer(2, length, sr);

  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.pow(1 - t, decayExp);
      const white = Math.random() * 2 - 1;
      const damp = Math.max(0.08, prof.dampBase - t * prof.dampDrop);
      lp += damp * (white - lp);
      data[i] = lp * env * prof.gain;
    }
  }
  return impulse;
}

function makeSubSatCurve(drive: number): Float32Array<ArrayBuffer> {
  const samples = 256;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  const d = Math.max(1, 1 + drive * 3.5);
  const norm = Math.tanh(d);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    curve[i] = Math.tanh(d * x) / norm;
  }
  return curve;
}

const PAD_TIMBRE_OSC: Record<PadTimbre, OscillatorType[]> = {
  "warm-analog": ["triangle", "sine", "triangle", "sine"],
  "choir-glass": ["sine", "sine", "triangle", "sine"],
  "tape-strings": ["sawtooth", "triangle", "sawtooth", "triangle"],
  "soft-organ": ["sine", "triangle", "sine", "triangle"],
  "breath-drone": ["sine", "sine", "sine", "sine"]
};

const SUB_TEXTURE_TYPE: Record<SubBassTexture, { o1: OscillatorType; o2: OscillatorType; o2Ratio: number; o2Gain: number; lpf: number }> = {
  "pure-sine": { o1: "sine", o2: "sine", o2Ratio: 2, o2Gain: 0.14, lpf: 120 },
  "deep-organ": { o1: "triangle", o2: "sine", o2Ratio: 1.5, o2Gain: 0.24, lpf: 175 },
  "analog-hum": { o1: "sawtooth", o2: "triangle", o2Ratio: 2, o2Gain: 0.22, lpf: 145 },
  "cosmic-sub": { o1: "sine", o2: "triangle", o2Ratio: 3, o2Gain: 0.1, lpf: 195 }
};

export class MusicEngine {
  private ctx: AudioContext;
  private dryBus: GainNode;
  private reverbNode: ConvolverNode;
  private revHPF: BiquadFilterNode;
  private reverbWet: GainNode;

  private keysBus: GainNode;
  private keysDry: GainNode;
  private keysRevSend: GainNode;
  private chimeBus: GainNode;

  private padBus: GainNode;
  private padDry: GainNode;
  private padRevSend: GainNode;
  private padHPF: BiquadFilterNode;
  private padFilter: BiquadFilterNode;
  private padOscs: OscillatorNode[] = [];
  private padLfo: OscillatorNode;
  private padLfoGain: GainNode;
  private padWowLfo: OscillatorNode;
  private padWowGain: GainNode;

  // Grounded sub-bass drone (Layer 10)
  private subBus: GainNode;
  private subOsc1: OscillatorNode;
  private subOsc2: OscillatorNode;
  private sub2Gain: GainNode;
  private subFilter: BiquadFilterNode;
  private subShaper: WaveShaperNode;
  private subLfo: OscillatorNode;
  private subLfoDepth: GainNode;

  private active = false;
  private scale: ScaleId = "minor9";
  private rootHz = 220;
  private noteCadenceMs = 3000;
  private density: MusicDensity = "balanced";
  private bowlMode = false;
  private currentReverbSize = 3.0;
  private currentRoomSpace: RoomSpaceId = "warm-hall";
  private currentPadTimbre: PadTimbre = "warm-analog";
  private currentSubTexture: SubBassTexture = "pure-sine";
  private lastSubSat = 0.15;
  private chordIndex = 0;
  private keyLevel = 0.55;
  private padLevel = 0.4;
  private keysTuning: LayerTuningState["keys"] | null = null;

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
    this.reverbNode.buffer = createReverbImpulse(ctx, this.currentReverbSize, this.currentRoomSpace);

    this.revHPF = ctx.createBiquadFilter();
    this.revHPF.type = "highpass";
    this.revHPF.frequency.value = 160;

    this.reverbWet = ctx.createGain();
    this.reverbWet.gain.value = 0.4;
    this.reverbNode.connect(this.revHPF).connect(this.reverbWet).connect(destination);

    // Lead instrument bus with independent dry & reverb send
    this.keysBus = ctx.createGain();
    this.keysBus.gain.value = 0.55;
    const keysHPF = ctx.createBiquadFilter();
    keysHPF.type = "highpass";
    keysHPF.frequency.value = 120;
    this.keysDry = ctx.createGain();
    this.keysDry.gain.value = 0.92;
    this.keysRevSend = ctx.createGain();
    this.keysRevSend.gain.value = 0.55;
    this.keysBus.connect(keysHPF);
    keysHPF.connect(this.keysDry).connect(this.dryBus);
    keysHPF.connect(this.keysRevSend).connect(this.reverbNode);

    // Resonant chimes & harmonic bell stem
    this.chimeBus = ctx.createGain();
    this.chimeBus.gain.value = 0.72;
    this.chimeBus.connect(this.dryBus);
    this.chimeBus.connect(this.reverbNode);

    // Evolving warm harmonic pads with lo-fi wow drift & sweep speed
    this.padBus = ctx.createGain();
    this.padBus.gain.value = 0.0001;
    this.padDry = ctx.createGain();
    this.padDry.gain.value = 0.85;
    this.padRevSend = ctx.createGain();
    this.padRevSend.gain.value = 0.65;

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
    this.padLfo.frequency.value = 0.055;
    this.padLfoGain = ctx.createGain();
    this.padLfoGain.gain.value = 420;
    this.padLfo.connect(this.padLfoGain).connect(this.padFilter.frequency);
    this.padLfo.start();

    this.padWowLfo = ctx.createOscillator();
    this.padWowLfo.type = "sine";
    this.padWowLfo.frequency.value = 0.35;
    this.padWowGain = ctx.createGain();
    this.padWowGain.gain.value = 1.8;
    this.padWowLfo.connect(this.padWowGain);
    this.padWowLfo.start();

    this.padHPF.connect(this.padFilter).connect(this.padBus);
    this.padBus.connect(this.padDry).connect(this.dryBus);
    this.padBus.connect(this.padRevSend).connect(this.reverbNode);

    const initialChord = SCALE_INTERVALS[this.scale].chords[0];
    for (let i = 0; i < 4; i++) {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? "triangle" : "sine";
      osc.frequency.value = semiToHz(this.rootHz * 0.5, initialChord[i]);
      osc.detune.value = (i - 1.5) * 4.2;
      this.padWowGain.connect(osc.detune);

      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.11 : 0.075;

      const pan = ctx.createStereoPanner();
      pan.pan.value = (i - 1.5) * 0.36;

      osc.connect(g).connect(pan).connect(this.padHPF);
      osc.start();
      this.padOscs.push(osc);
    }

    // Grounded Sub-Bass Drone (Layer 10)
    this.subBus = ctx.createGain();
    this.subBus.gain.value = 0.0001;

    this.subFilter = ctx.createBiquadFilter();
    this.subFilter.type = "lowpass";
    this.subFilter.frequency.value = 120;

    this.subShaper = ctx.createWaveShaper();
    this.subShaper.curve = makeSubSatCurve(this.lastSubSat);

    this.subOsc1 = ctx.createOscillator();
    this.subOsc1.type = "sine";
    this.subOsc1.frequency.value = 58;

    this.subOsc2 = ctx.createOscillator();
    this.subOsc2.type = "sine";
    this.subOsc2.frequency.value = 116;
    this.sub2Gain = ctx.createGain();
    this.sub2Gain.gain.value = 0.14;

    this.subLfo = ctx.createOscillator();
    this.subLfo.type = "sine";
    this.subLfo.frequency.value = 0.06;
    this.subLfoDepth = ctx.createGain();
    this.subLfoDepth.gain.value = 0.08;
    const subBreath = ctx.createGain();
    subBreath.gain.value = 0.9;
    this.subLfo.connect(this.subLfoDepth).connect(subBreath.gain);

    this.subOsc1.connect(subBreath);
    this.subOsc2.connect(this.sub2Gain).connect(subBreath);
    subBreath.connect(this.subShaper).connect(this.subFilter).connect(this.subBus).connect(destination);
    this.subOsc1.start();
    this.subOsc2.start();
    this.subLfo.start();
  }

  setActive(active: boolean): void {
    this.active = active;
    if (active) {
      this.startSchedulers();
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
    carrierHz: number,
    keysTuning?: LayerTuningState["keys"],
    padTuning?: LayerTuningState["pad"],
    subTuning?: LayerTuningState["subBass"],
    roomSpace: RoomSpaceId = "warm-hall",
    lofiWow = 0.06
  ): void {
    const effectiveScale: ScaleId =
      keysTuning && keysTuning.scaleOverride !== "auto" ? keysTuning.scaleOverride : scale;
    const effectiveRoot: number =
      keysTuning && keysTuning.rootNoteOverride !== "auto"
        ? ROOT_NOTE_HZ[keysTuning.rootNoteOverride]
        : rootHz;

    this.keysTuning = keysTuning ?? null;

    const changedHarmony = this.scale !== effectiveScale || Math.abs(this.rootHz - effectiveRoot) > 2;
    this.scale = effectiveScale;
    this.rootHz = Math.min(440, Math.max(130, effectiveRoot));
    this.noteCadenceMs = Math.min(9000, Math.max(1400, noteCadenceMs));
    this.density = density;
    this.bowlMode = bowlMode;

    const now = this.ctx.currentTime;
    const safeWet = roomSpace === "dry" ? Math.min(0.12, reverbWet * 0.25) : Math.min(0.85, Math.max(0.05, reverbWet));
    this.reverbWet.gain.setTargetAtTime(safeWet, now, 0.45);
    this.revHPF.frequency.setTargetAtTime(ROOM_SPACE_CONFIG[roomSpace].hpf, now, 0.25);

    if (Math.abs(reverbSize - this.currentReverbSize) > 0.08 || roomSpace !== this.currentRoomSpace) {
      this.currentReverbSize = reverbSize;
      this.currentRoomSpace = roomSpace;
      this.reverbNode.buffer = createReverbImpulse(this.ctx, reverbSize, roomSpace);
    }

    // Keys reverb send
    const kSend = keysTuning ? keysTuning.reverbSend : 0.55;
    this.keysRevSend.gain.setTargetAtTime(Math.max(0, Math.min(1, kSend)), now, 0.25);

    // Pad timbre, sweep speed, shimmer, detune width, reverb send, lo-fi wow
    if (padTuning) {
      if (padTuning.timbre !== this.currentPadTimbre) {
        this.currentPadTimbre = padTuning.timbre;
        const types = PAD_TIMBRE_OSC[padTuning.timbre];
        for (let i = 0; i < this.padOscs.length; i++) {
          this.padOscs[i].type = types[i % types.length];
        }
      }
      this.padLfo.frequency.setTargetAtTime(0.02 + padTuning.sweepSpeed * 0.05, now, 0.35);
      this.padFilter.frequency.setTargetAtTime(520 + padTuning.shimmer * 1250, now, 0.4);
      this.padLfoGain.gain.setTargetAtTime(180 + padTuning.shimmer * 560, now, 0.35);
      this.padRevSend.gain.setTargetAtTime(padTuning.reverbSend, now, 0.25);
      const detuneSpan = 1.2 + padTuning.detuneWidth * 11;
      for (let i = 0; i < this.padOscs.length; i++) {
        this.padOscs[i].detune.setTargetAtTime((i - 1.5) * detuneSpan, now, 0.4);
      }
    }
    this.padWowGain.gain.setTargetAtTime(Math.max(0, Math.min(26, lofiWow * 22)), now, 0.25);

    // Sub-bass tuning
    if (subTuning) {
      if (subTuning.texture !== this.currentSubTexture) {
        this.currentSubTexture = subTuning.texture;
        const tp = SUB_TEXTURE_TYPE[subTuning.texture];
        this.subOsc1.type = tp.o1;
        this.subOsc2.type = tp.o2;
        this.sub2Gain.gain.setTargetAtTime(tp.o2Gain, now, 0.3);
        this.subFilter.frequency.setTargetAtTime(tp.lpf, now, 0.3);
      }
      const tp = SUB_TEXTURE_TYPE[subTuning.texture];
      const safePitch = Math.min(82, Math.max(36, subTuning.pitchHz));
      this.subOsc1.frequency.setTargetAtTime(safePitch, now, 0.5);
      this.subOsc2.frequency.setTargetAtTime(safePitch * tp.o2Ratio, now, 0.5);
      if (Math.abs(subTuning.saturation - this.lastSubSat) > 0.08) {
        this.lastSubSat = subTuning.saturation;
        this.subShaper.curve = makeSubSatCurve(subTuning.saturation);
      }
      this.subLfo.frequency.setTargetAtTime(0.03 + subTuning.movement * 0.14, now, 0.3);
      this.subLfoDepth.gain.setTargetAtTime(subTuning.movement * 0.22, now, 0.3);
    } else {
      let root = carrierHz * 0.5;
      while (root > 92) root *= 0.5;
      while (root < 52) root *= 2;
      this.subOsc1.frequency.setTargetAtTime(root, now, 0.7);
      this.subOsc2.frequency.setTargetAtTime(root * 2, now, 0.7);
    }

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

  private triggerLeadVoice(freq: number, delaySec: number, velocity: number, baseDecay: number, panPos: number): void {
    const voice = this.keysTuning?.voice ?? "felt-piano";
    const decayMult = this.keysTuning?.decay ?? 1.0;
    const humanize = this.keysTuning?.humanize ?? 0.55;
    const jitter = (Math.random() - 0.5) * 0.08 * humanize;
    const now = this.ctx.currentTime + Math.max(0, delaySec + jitter);
    const decay = Math.max(0.45, Math.min(6.0, baseDecay * decayMult));

    // Voice-specific harmonic & envelope profiles
    let attack = 0.014;
    let t1: OscillatorType = "sine";
    let t2: OscillatorType = "triangle";
    let r2 = 2;
    let g2Amp = 0.18;
    let r3 = 3;
    let g3Amp = 0.06;
    let lpStart = freq * 3.8;
    let lpEnd = freq * 1.35;
    let gainScale = 0.25;

    if (voice === "warm-rhodes") {
      attack = 0.018; t1 = "sine"; t2 = "sine"; r2 = 2; g2Amp = 0.28; r3 = 4; g3Amp = 0.09; lpStart = freq * 2.9; lpEnd = freq * 1.15; gainScale = 0.24;
    } else if (voice === "kalimba") {
      attack = 0.004; t1 = "sine"; t2 = "sine"; r2 = 2.95; g2Amp = 0.16; r3 = 5.4; g3Amp = 0.05; lpStart = freq * 5.2; lpEnd = freq * 1.6; gainScale = 0.26;
    } else if (voice === "music-box") {
      attack = 0.003; t1 = "sine"; t2 = "sine"; r2 = 2.0; g2Amp = 0.14; r3 = 6.0; g3Amp = 0.1; lpStart = 7200; lpEnd = freq * 2.1; gainScale = 0.16;
    } else if (voice === "plucked-harp") {
      attack = 0.006; t1 = "triangle"; t2 = "sawtooth"; r2 = 2.0; g2Amp = 0.14; r3 = 3.0; g3Amp = 0.08; lpStart = freq * 4.8; lpEnd = freq * 1.1; gainScale = 0.22;
    } else if (voice === "soft-flute") {
      attack = 0.18; t1 = "sine"; t2 = "triangle"; r2 = 1.003; g2Amp = 0.16; r3 = 2.0; g3Amp = 0.05; lpStart = freq * 2.2; lpEnd = freq * 1.7; gainScale = 0.22;
    } else if (voice === "glass-marimba") {
      attack = 0.005; t1 = "sine"; t2 = "sine"; r2 = 3.98; g2Amp = 0.2; r3 = 2.0; g3Amp = 0.12; lpStart = 6400; lpEnd = freq * 1.8; gainScale = 0.2;
    }

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gainScale * velocity, now + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, now + decay);

    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(Math.min(7200, Math.max(300, lpStart)), now);
    lp.frequency.exponentialRampToValueAtTime(Math.max(220, lpEnd), now + decay * 0.78);

    const pan = this.ctx.createStereoPanner();
    pan.pan.value = Math.max(-0.85, Math.min(0.85, panPos));

    const pitchDrift = 1 + (Math.random() - 0.5) * 0.004 * humanize;
    const o1 = this.ctx.createOscillator();
    o1.type = t1;
    o1.frequency.value = freq * pitchDrift;

    const o2 = this.ctx.createOscillator();
    o2.type = t2;
    o2.frequency.value = freq * r2 * pitchDrift;
    const g2 = this.ctx.createGain();
    g2.gain.value = g2Amp * velocity;

    const o3 = this.ctx.createOscillator();
    o3.type = "sine";
    o3.frequency.value = freq * r3 * pitchDrift;
    const g3 = this.ctx.createGain();
    g3.gain.value = g3Amp * velocity;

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
    const humanize = this.keysTuning?.humanize ?? 0.55;
    const baseVel = 0.42 + Math.random() * (0.18 + 0.24 * humanize);
    const voiceShift = this.keysTuning?.voice === "music-box" ? 2 : this.keysTuning?.voice === "kalimba" ? 2 : 1;

    if (roll < 0.45) {
      const chord = def.chords[this.chordIndex % def.chords.length];
      const count = this.density === "lush" ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const semi = chord[(i + Math.floor(Math.random() * 2)) % chord.length];
        const octave = i === count - 1 && Math.random() > 0.4 ? 12 : 0;
        const freq = semiToHz(this.rootHz * voiceShift, semi + octave);
        const delay = i * (0.14 + Math.random() * 0.14);
        this.triggerLeadVoice(freq, delay, baseVel * (0.9 - i * 0.12), 2.8 + Math.random() * 1.4, (i - 1) * 0.32);
      }
      this.onNotePulse?.(0.75 * this.keyLevel);
    } else {
      const idx = Math.floor(Math.random() * def.melody.length);
      const freq = semiToHz(this.rootHz * voiceShift, def.melody[idx]);
      this.triggerLeadVoice(freq, 0, baseVel, 2.6 + Math.random() * 1.6, (Math.random() * 2 - 1) * 0.45);
      if (this.density !== "sparse" && Math.random() > 0.45) {
        const topFreq = semiToHz(this.rootHz * voiceShift, def.melody[Math.min(def.melody.length - 1, idx + 2)]);
        this.triggerLeadVoice(topFreq, 0.24 + Math.random() * 0.18, baseVel * 0.72, 2.4 + Math.random() * 1.2, (Math.random() * 2 - 1) * 0.55);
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
    o2.frequency.value = base * 2.756;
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
    for (const o of [...this.padOscs, this.padLfo, this.padWowLfo, this.subOsc1, this.subOsc2, this.subLfo]) {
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
