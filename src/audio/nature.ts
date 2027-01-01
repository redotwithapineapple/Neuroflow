function createCrackleBuffer(ctx: AudioContext, seconds = 12): AudioBuffer {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * seconds);
  const buffer = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let dust = 0;
    for (let i = 0; i < len; i++) {
      // Very light warm dust (no heavy rumble)
      dust = 0.88 * dust + (Math.random() * 2 - 1) * 0.008;
      let s = dust;
      // Delicate crisp pops
      if (Math.random() < 0.00042) {
        const amp = 0.2 + Math.random() * 0.42;
        s += amp * (Math.random() > 0.35 ? 1 : -1);
      } else if (Math.random() < 0.0011) {
        s += (Math.random() * 2 - 1) * 0.065;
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

    // 1. Rain: delicate canopy wash (HPF 650 Hz clears all mud!)
    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = 0.0001;
    const rainHP = ctx.createBiquadFilter();
    rainHP.type = "highpass";
    rainHP.frequency.value = 650;
    const rainLP = ctx.createBiquadFilter();
    rainLP.type = "lowpass";
    rainLP.frequency.value = 6800;
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = this.pinkBuffer;
    rainSrc.loop = true;
    rainSrc.connect(rainHP).connect(rainLP).connect(this.rainGain).connect(destination);
    rainSrc.start();
    this.sources.push(rainSrc);

    // 2. Ocean Waves: slow surf body + gentle foam shimmer at crests
    this.oceanGain = ctx.createGain();
    this.oceanGain.gain.value = 0.0001;

    const oceanHP = ctx.createBiquadFilter();
    oceanHP.type = "highpass";
    oceanHP.frequency.value = 120;
    const oceanFilter = ctx.createBiquadFilter();
    oceanFilter.type = "lowpass";
    oceanFilter.frequency.value = 620;
    oceanFilter.Q.value = 0.72;
    const oceanSwell = ctx.createGain();
    oceanSwell.gain.value = 0.62;

    const oceanFoamHP = ctx.createBiquadFilter();
    oceanFoamHP.type = "highpass";
    oceanFoamHP.frequency.value = 2400;
    const oceanFoamLP = ctx.createBiquadFilter();
    oceanFoamLP.type = "lowpass";
    oceanFoamLP.frequency.value = 7200;
    const oceanFoamGain = ctx.createGain();
    oceanFoamGain.gain.value = 0.22;

    const oceanLfo = ctx.createOscillator();
    oceanLfo.type = "sine";
    oceanLfo.frequency.value = 0.082;
    const oLfoGain = ctx.createGain();
    oLfoGain.gain.value = 0.34;
    const oFilterLfo = ctx.createGain();
    oFilterLfo.gain.value = 540;
    const oFoamLfo = ctx.createGain();
    oFoamLfo.gain.value = 0.2;
    oceanLfo.connect(oLfoGain).connect(oceanSwell.gain);
    oceanLfo.connect(oFilterLfo).connect(oceanFilter.frequency);
    oceanLfo.connect(oFoamLfo).connect(oceanFoamGain.gain);
    oceanLfo.start();
    this.lfos.push(oceanLfo);

    const oceanSrc = ctx.createBufferSource();
    oceanSrc.buffer = this.pinkBuffer;
    oceanSrc.loop = true;
    oceanSrc.connect(oceanHP).connect(oceanFilter).connect(oceanSwell).connect(this.oceanGain);
    oceanSrc.connect(oceanFoamHP).connect(oceanFoamLP).connect(oceanFoamGain).connect(this.oceanGain);
    this.oceanGain.connect(destination);
    oceanSrc.start();
    this.sources.push(oceanSrc);

    // 3. Wind & Trees: light airy bandpass breeze (HPF 240 Hz)
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.0001;
    const windHP = ctx.createBiquadFilter();
    windHP.type = "highpass";
    windHP.frequency.value = 240;
    const windBP = ctx.createBiquadFilter();
    windBP.type = "bandpass";
    windBP.frequency.value = 680;
    windBP.Q.value = 1.45;

    const windLfo = ctx.createOscillator();
    windLfo.type = "sine";
    windLfo.frequency.value = 0.1;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 280;
    windLfo.connect(windLfoGain).connect(windBP.frequency);
    windLfo.start();
    this.lfos.push(windLfo);

    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.pinkBuffer;
    windSrc.loop = true;
    windSrc.connect(windHP).connect(windBP).connect(this.windGain).connect(destination);
    windSrc.start();
    this.sources.push(windSrc);

    // 4. Hearth & Vinyl: crisp delicate crackle + subtle warm ember bed
    this.hearthGain = ctx.createGain();
    this.hearthGain.gain.value = 0.0001;
    const crackleSrc = ctx.createBufferSource();
    crackleSrc.buffer = createCrackleBuffer(ctx, 12);
    crackleSrc.loop = true;

    const crackleHP = ctx.createBiquadFilter();
    crackleHP.type = "highpass";
    crackleHP.frequency.value = 340;
    const crackleLP = ctx.createBiquadFilter();
    crackleLP.type = "lowpass";
    crackleLP.frequency.value = 6200;

    crackleSrc.connect(crackleHP).connect(crackleLP).connect(this.hearthGain).connect(destination);
    crackleSrc.start();
    this.sources.push(crackleSrc);
  }

  setActive(active: boolean): void {
    this.active = active;
    if (active) this.startTimers();
    else this.stopTimers();
  }

  setLevels(
    rain: number,
    ocean: number,
    wind: number,
    hearth: number,
    thunderChance: number,
    rampSec = 0.85
  ): void {
    const now = this.ctx.currentTime;
    const tc = Math.max(0.04, rampSec / 3);
    this.rainLevel = Math.max(0, rain);
    this.thunderChance = Math.max(0, Math.min(1, thunderChance));

    this.rainGain.gain.setTargetAtTime(this.rainLevel * 0.19, now, tc);
    this.oceanGain.gain.setTargetAtTime(Math.max(0, ocean) * 0.26, now, tc);
    this.windGain.gain.setTargetAtTime(Math.max(0, wind) * 0.16, now, tc);
    this.hearthGain.gain.setTargetAtTime(Math.max(0, hearth) * 0.28, now, tc);
  }

  private spawnDroplet(): void {
    if (!this.active || this.rainLevel < 0.06) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.whiteBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1400 + Math.random() * 3400;
    bp.Q.value = 3.6 + Math.random() * 2.2;

    const pan = this.ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.82;

    const g = this.ctx.createGain();
    const peak = 0.02 + Math.random() * 0.042 * this.rainLevel;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045 + Math.random() * 0.03);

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
    src.start(now, offset, 0.08);
  }

  private spawnDistantThunder(): void {
    if (!this.active || this.thunderChance <= 0.02 || this.rainLevel < 0.08) return;
    if (Math.random() > this.thunderChance * 0.5) return;

    const now = this.ctx.currentTime;
    const dur = 5.4 + Math.random() * 3.2;
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer;

    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(110, now);
    lp.frequency.linearRampToValueAtTime(70, now + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14 * this.rainLevel, now + 0.9);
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
        if (Math.random() < 0.78) this.spawnDroplet();
      }, 210);
    }
    if (this.thunderTimer === null) {
      this.thunderTimer = window.setInterval(() => {
        this.spawnDistantThunder();
      }, 19000);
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
