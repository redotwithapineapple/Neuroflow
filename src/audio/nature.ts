function createCrackleBuffer(ctx: AudioContext, seconds = 12): AudioBuffer {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * seconds);
  const buffer = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let warm = 0;
    for (let i = 0; i < len; i++) {
      // Gentle low room/vinyl floor
      warm = 0.96 * warm + (Math.random() * 2 - 1) * 0.015;
      let s = warm;
      // Sparse soft pops
      if (Math.random() < 0.00048) {
        const amp = 0.16 + Math.random() * 0.36;
        s += amp * (Math.random() > 0.3 ? 1 : -1);
      } else if (Math.random() < 0.0012) {
        s += (Math.random() * 2 - 1) * 0.08;
      }
      data[i] = Math.max(-0.85, Math.min(0.85, s));
    }
  }
  return buffer;
}

export class NatureEngine {
  private ctx: AudioContext;
  private destination: AudioNode;
  private pinkBuffer: AudioBuffer;
  private whiteBuffer: AudioBuffer;

  private rainGain: GainNode;
  private oceanGain: GainNode;
  private windGain: GainNode;
  private hearthGain: GainNode;

  private sources: AudioBufferSourceNode[] = [];
  private lfos: OscillatorNode[] = [];
  private dropletTimer: number | null = null;
  private thunderTimer: number | null = null;
  private active = false;
  private rainLevel = 0;
  private thunderChance = 0;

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

    // 1. Rain (steady filtered bed + randomized droplets)
    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = 0.0001;
    const rainLP = ctx.createBiquadFilter();
    rainLP.type = "lowpass";
    rainLP.frequency.value = 3400;
    const rainHP = ctx.createBiquadFilter();
    rainHP.type = "highpass";
    rainHP.frequency.value = 360;
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = this.pinkBuffer;
    rainSrc.loop = true;
    rainSrc.connect(rainHP).connect(rainLP).connect(this.rainGain).connect(destination);
    rainSrc.start();
    this.sources.push(rainSrc);

    // 2. Ocean Waves (slow LFO-swept surf)
    this.oceanGain = ctx.createGain();
    this.oceanGain.gain.value = 0.0001;
    const oceanFilter = ctx.createBiquadFilter();
    oceanFilter.type = "lowpass";
    oceanFilter.frequency.value = 520;
    oceanFilter.Q.value = 0.9;
    const oceanSwell = ctx.createGain();
    oceanSwell.gain.value = 0.62;

    const oceanLfo1 = ctx.createOscillator();
    oceanLfo1.type = "sine";
    oceanLfo1.frequency.value = 0.085;
    const oLfo1Gain = ctx.createGain();
    oLfo1Gain.gain.value = 0.34;
    const oFilterLfo = ctx.createGain();
    oFilterLfo.gain.value = 420;
    oceanLfo1.connect(oLfo1Gain).connect(oceanSwell.gain);
    oceanLfo1.connect(oFilterLfo).connect(oceanFilter.frequency);
    oceanLfo1.start();
    this.lfos.push(oceanLfo1);

    const oceanSrc = ctx.createBufferSource();
    oceanSrc.buffer = this.pinkBuffer;
    oceanSrc.loop = true;
    oceanSrc.connect(oceanFilter).connect(oceanSwell).connect(this.oceanGain).connect(destination);
    oceanSrc.start();
    this.sources.push(oceanSrc);

    // 3. Wind & Forest (drifting bandpass breeze + airy rustle)
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.0001;
    const windBP = ctx.createBiquadFilter();
    windBP.type = "bandpass";
    windBP.frequency.value = 540;
    windBP.Q.value = 1.65;

    const windLfo = ctx.createOscillator();
    windLfo.type = "sine";
    windLfo.frequency.value = 0.11;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 260;
    windLfo.connect(windLfoGain).connect(windBP.frequency);
    windLfo.start();
    this.lfos.push(windLfo);

    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.pinkBuffer;
    windSrc.loop = true;
    windSrc.connect(windBP).connect(this.windGain).connect(destination);
    windSrc.start();
    this.sources.push(windSrc);

    // 4. Hearth & Warm Vinyl (low ember rumble + sparse crackle)
    this.hearthGain = ctx.createGain();
    this.hearthGain.gain.value = 0.0001;
    const crackleBuf = createCrackleBuffer(ctx, 12);
    const crackleSrc = ctx.createBufferSource();
    crackleSrc.buffer = crackleBuf;
    crackleSrc.loop = true;

    const crackleHP = ctx.createBiquadFilter();
    crackleHP.type = "highpass";
    crackleHP.frequency.value = 180;
    const crackleLP = ctx.createBiquadFilter();
    crackleLP.type = "lowpass";
    crackleLP.frequency.value = 4600;

    crackleSrc.connect(crackleHP).connect(crackleLP).connect(this.hearthGain).connect(destination);
    crackleSrc.start();
    this.sources.push(crackleSrc);
  }

  setActive(active: boolean): void {
    this.active = active;
    if (active) {
      this.startTimers();
    } else {
      this.stopTimers();
    }
  }

  setLevels(
    rain: number,
    ocean: number,
    wind: number,
    hearth: number,
    thunderChance: number,
    rampSec = 0.45
  ): void {
    const now = this.ctx.currentTime;
    const tc = Math.max(0.03, rampSec / 3);
    this.rainLevel = Math.max(0, rain);
    this.thunderChance = Math.max(0, Math.min(1, thunderChance));

    this.rainGain.gain.setTargetAtTime(this.rainLevel * 0.34, now, tc);
    this.oceanGain.gain.setTargetAtTime(Math.max(0, ocean) * 0.42, now, tc);
    this.windGain.gain.setTargetAtTime(Math.max(0, wind) * 0.32, now, tc);
    this.hearthGain.gain.setTargetAtTime(Math.max(0, hearth) * 0.56, now, tc);
  }

  private spawnDroplet(): void {
    if (!this.active || this.rainLevel < 0.08) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.whiteBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1800 + Math.random() * 2400;
    bp.Q.value = 4.2;

    const pan = this.ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.78;

    const g = this.ctx.createGain();
    const peak = 0.018 + Math.random() * 0.038 * this.rainLevel;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    src.connect(bp).connect(g).connect(pan).connect(this.destination);
    src.onended = () => {
      try {
        src.disconnect();
        bp.disconnect();
        g.disconnect();
        pan.disconnect();
      } catch {
        // Ignore
      }
    };
    const offset = Math.random() * Math.max(0.5, this.whiteBuffer.duration - 0.1);
    src.start(now, offset, 0.06);
  }

  private spawnDistantThunder(): void {
    if (!this.active || this.thunderChance <= 0.02 || this.rainLevel < 0.1) return;
    if (Math.random() > this.thunderChance * 0.55) return;

    const now = this.ctx.currentTime;
    const dur = 5.2 + Math.random() * 3.8;
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer;

    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(115, now);
    lp.frequency.linearRampToValueAtTime(75, now + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.18 * this.rainLevel, now + 0.9);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const pan = this.ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.55;

    src.connect(lp).connect(g).connect(pan).connect(this.destination);
    src.onended = () => {
      try {
        src.disconnect();
        lp.disconnect();
        g.disconnect();
        pan.disconnect();
      } catch {
        // Ignore
      }
    };
    src.start(now, Math.random() * 4, dur + 0.05);
  }

  private startTimers(): void {
    if (this.dropletTimer === null) {
      this.dropletTimer = window.setInterval(() => {
        if (Math.random() < 0.72) this.spawnDroplet();
      }, 280);
    }
    if (this.thunderTimer === null) {
      this.thunderTimer = window.setInterval(() => {
        this.spawnDistantThunder();
      }, 17000);
    }
  }

  private stopTimers(): void {
    if (this.dropletTimer !== null) {
      window.clearInterval(this.dropletTimer);
      this.dropletTimer = null;
    }
    if (this.thunderTimer !== null) {
      window.clearInterval(this.thunderTimer);
      this.thunderTimer = null;
    }
  }

  dispose(): void {
    this.stopTimers();
    for (const s of [...this.sources, ...this.lfos]) {
      try {
        s.stop();
        s.disconnect();
      } catch {
        // Ignore
      }
    }
    this.sources = [];
    this.lfos = [];
  }
}
