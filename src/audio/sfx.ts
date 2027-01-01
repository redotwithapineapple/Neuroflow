// 12 procedural Web Audio ambient SFX accents (zero external MP3s, zero ScriptProcessorNode)
import { SCALE_INTERVALS } from "./music";
import type { ScaleId, SfxState } from "./types";

function semiToHz(rootHz: number, semis: number): number {
  return rootHz * Math.pow(2, semis / 12);
}

export class SfxEngine {
  private ctx: AudioContext;
  private destination: AudioNode;
  private pinkBuffer: AudioBuffer;
  private whiteBuffer: AudioBuffer;

  private sfx: SfxState | null = null;
  private active = false;
  private scale: ScaleId = "minor9";
  private rootHz = 220;

  // Continuous gentle ambient accent beds (crickets, cafeMurmur)
  private cricketsGain: GainNode;
  private cricketsOsc: OscillatorNode;
  private cricketsLfo: OscillatorNode;
  private cricketsTone: BiquadFilterNode;

  private cafeGain: GainNode;
  private cafeBP: BiquadFilterNode;
  private cafeSwirl: OscillatorNode;
  private cafeSrc: AudioBufferSourceNode;

  private eventTimer: number | null = null;
  private clockTimer: number | null = null;
  private tickCount = 0;
  private lastClockMs = 0;
  private lastSfxTime: Record<string, number> = {};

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

    // Night crickets continuous subtle pulse bed
    this.cricketsGain = ctx.createGain();
    this.cricketsGain.gain.value = 0.0001;
    this.cricketsTone = ctx.createBiquadFilter();
    this.cricketsTone.type = "bandpass";
    this.cricketsTone.frequency.value = 4150;
    this.cricketsTone.Q.value = 6.5;

    this.cricketsOsc = ctx.createOscillator();
    this.cricketsOsc.type = "sine";
    this.cricketsOsc.frequency.value = 4150;

    const crickGate = ctx.createGain();
    crickGate.gain.value = 0.0;
    this.cricketsLfo = ctx.createOscillator();
    this.cricketsLfo.type = "sine";
    this.cricketsLfo.frequency.value = 14;
    const crickDepth = ctx.createGain();
    crickDepth.gain.value = 0.5;
    this.cricketsLfo.connect(crickDepth).connect(crickGate.gain);

    const crickPan = ctx.createStereoPanner();
    crickPan.pan.value = 0.35;

    this.cricketsOsc.connect(crickGate).connect(this.cricketsTone).connect(this.cricketsGain).connect(crickPan).connect(destination);
    this.cricketsOsc.start();
    this.cricketsLfo.start();

    // Cafe murmur continuous filtered room chatter bed
    this.cafeGain = ctx.createGain();
    this.cafeGain.gain.value = 0.0001;
    this.cafeBP = ctx.createBiquadFilter();
    this.cafeBP.type = "bandpass";
    this.cafeBP.frequency.value = 620;
    this.cafeBP.Q.value = 1.6;

    this.cafeSwirl = ctx.createOscillator();
    this.cafeSwirl.type = "sine";
    this.cafeSwirl.frequency.value = 0.22;
    const swirlDepth = ctx.createGain();
    swirlDepth.gain.value = 210;
    this.cafeSwirl.connect(swirlDepth).connect(this.cafeBP.frequency);
    this.cafeSwirl.start();

    this.cafeSrc = ctx.createBufferSource();
    this.cafeSrc.buffer = this.pinkBuffer;
    this.cafeSrc.loop = true;
    this.cafeSrc.connect(this.cafeBP).connect(this.cafeGain).connect(destination);
    this.cafeSrc.start();
  }

  setActive(active: boolean): void {
    this.active = active;
    if (active) {
      this.startSchedulers();
    } else {
      this.stopSchedulers();
      const now = this.ctx.currentTime;
      this.cricketsGain.gain.setTargetAtTime(0.0001, now, 0.25);
      this.cafeGain.gain.setTargetAtTime(0.0001, now, 0.25);
    }
  }

  update(sfx: SfxState, scale: ScaleId, rootHz: number, rampSec = 0.4): void {
    this.sfx = sfx;
    this.scale = scale;
    this.rootHz = rootHz;
    const now = this.ctx.currentTime;
    const tc = Math.max(0.04, rampSec / 3);

    // Update continuous crickets bed
    const cr = sfx.crickets;
    const crTarget = this.active && cr.enabled ? cr.volume * 0.042 : 0.0001;
    this.cricketsGain.gain.setTargetAtTime(crTarget, now, tc);
    const crFreq = 3200 + cr.tone * 1900;
    this.cricketsOsc.frequency.setTargetAtTime(crFreq, now, tc);
    this.cricketsTone.frequency.setTargetAtTime(crFreq, now, tc);
    this.cricketsLfo.frequency.setTargetAtTime(8 + cr.frequency * 16, now, tc);

    // Update continuous cafe murmur bed
    const cf = sfx.cafeMurmur;
    const cfTarget = this.active && cf.enabled ? cf.volume * 0.14 : 0.0001;
    this.cafeGain.gain.setTargetAtTime(cfTarget, now, tc);
    this.cafeBP.frequency.setTargetAtTime(380 + cf.tone * 580, now, tc);
    this.cafeSwirl.frequency.setTargetAtTime(0.12 + cf.frequency * 0.55, now, tc);
  }

  private canFire(key: string, minCooldownMs: number): boolean {
    const now = performance.now();
    const last = this.lastSfxTime[key] ?? 0;
    if (now - last < minCooldownMs) return false;
    this.lastSfxTime[key] = now;
    return true;
  }

  private tickEvents(): void {
    if (!this.active || !this.sfx) return;
    const s = this.sfx;

    // 1. Distant thunder
    if (s.thunder.enabled && Math.random() < 0.04 + s.thunder.frequency * 0.16 && this.canFire("thunder", 12000)) {
      this.spawnThunder(s.thunder.volume, s.thunder.tone);
    }
    // 2. Woodland birds
    if (s.birds.enabled && Math.random() < 0.12 + s.birds.frequency * 0.3 && this.canFire("birds", 2400)) {
      this.spawnBird(s.birds.volume, s.birds.tone);
    }
    // 4. Wind chimes (in active scale!)
    if (s.windChimes.enabled && Math.random() < 0.14 + s.windChimes.frequency * 0.34 && this.canFire("windChimes", 1600)) {
      this.spawnWindChime(s.windChimes.volume, s.windChimes.tone);
    }
    // 6. Soft page turns
    if (s.pageTurns.enabled && Math.random() < 0.09 + s.pageTurns.frequency * 0.22 && this.canFire("pageTurns", 3800)) {
      this.spawnPageTurn(s.pageTurns.volume, s.pageTurns.tone);
    }
    // 7. Gentle keyboard taps
    if (s.keyboardTaps.enabled && Math.random() < 0.22 + s.keyboardTaps.frequency * 0.58 && this.canFire("keyboardTaps", 260)) {
      this.spawnKeyboardBurst(s.keyboardTaps.volume, s.keyboardTaps.tone);
    }
    // 8. Distant train
    if (s.distantTrain.enabled && Math.random() < 0.03 + s.distantTrain.frequency * 0.1 && this.canFire("distantTrain", 18000)) {
      this.spawnDistantTrain(s.distantTrain.volume, s.distantTrain.tone);
    }
    // 10. Singing bowl
    if (s.singingBowl.enabled && Math.random() < 0.05 + s.singingBowl.frequency * 0.14 && this.canFire("singingBowl", 9000)) {
      this.spawnSingingBowl(s.singingBowl.volume, s.singingBowl.tone);
    }
    // 11. Evening pond frogs
    if (s.eveningFrogs.enabled && Math.random() < 0.1 + s.eveningFrogs.frequency * 0.24 && this.canFire("eveningFrogs", 3000)) {
      this.spawnFrog(s.eveningFrogs.volume, s.eveningFrogs.tone);
    }
    // 12. Rain-on-glass plinks
    if (s.glassPlinks.enabled && Math.random() < 0.22 + s.glassPlinks.frequency * 0.55 && this.canFire("glassPlinks", 350)) {
      this.spawnGlassPlink(s.glassPlinks.volume, s.glassPlinks.tone);
    }
  }

  private tickClock(): void {
    if (!this.active || !this.sfx?.wallClock.enabled) return;
    const { volume, frequency, tone } = this.sfx.wallClock;
    // Period ranges from ~1.5s (slow) to ~0.5s (fast)
    const intervalMs = 1500 - frequency * 1000;
    const nowMs = performance.now();
    if (nowMs - this.lastClockMs < intervalMs) return;
    this.lastClockMs = nowMs;

    const now = this.ctx.currentTime;
    const isTick = this.tickCount % 2 === 0;
    this.tickCount += 1;

    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    const baseHz = (isTick ? 920 : 760) + tone * 640;
    osc.frequency.setValueAtTime(baseHz, now);
    osc.frequency.exponentialRampToValueAtTime(baseHz * 0.45, now + 0.025);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(volume * 0.085, now + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);

    const pan = this.ctx.createStereoPanner();
    pan.pan.value = -0.25;

    osc.connect(g).connect(pan).connect(this.destination);
    osc.onended = () => {
      try { osc.disconnect(); g.disconnect(); pan.disconnect(); } catch { /* ignore */ }
    };
    osc.start(now);
    osc.stop(now + 0.05);
  }

  private spawnThunder(volume: number, tone: number): void {
    const now = this.ctx.currentTime;
    const dur = 5.5 + Math.random() * 3.5;
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(85 + tone * 110, now);
    lp.frequency.linearRampToValueAtTime(48 + tone * 35, now + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(volume * 0.24, now + 0.85);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    const pan = this.ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.65;
    src.connect(lp).connect(g).connect(pan).connect(this.destination);
    src.onended = () => { try { src.disconnect(); lp.disconnect(); g.disconnect(); pan.disconnect(); } catch { /* ignore */ } };
    src.start(now, Math.random() * 5, dur + 0.1);
  }

  private spawnBird(volume: number, tone: number): void {
    const now = this.ctx.currentTime;
    const notes = 2 + Math.floor(Math.random() * 2);
    const panVal = (Math.random() * 2 - 1) * 0.78;
    for (let i = 0; i < notes; i++) {
      const start = now + i * (0.11 + Math.random() * 0.08);
      const base = 1650 + tone * 1500 + Math.random() * 650;
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(base, start);
      osc.frequency.exponentialRampToValueAtTime(base * (1.28 + Math.random() * 0.25), start + 0.06);
      osc.frequency.exponentialRampToValueAtTime(base * 0.92, start + 0.14);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(volume * 0.048, start + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
      const pan = this.ctx.createStereoPanner();
      pan.pan.value = panVal;
      osc.connect(g).connect(pan).connect(this.destination);
      osc.onended = () => { try { osc.disconnect(); g.disconnect(); pan.disconnect(); } catch { /* ignore */ } };
      osc.start(start);
      osc.stop(start + 0.19);
    }
  }

  private spawnWindChime(volume: number, tone: number): void {
    const def = SCALE_INTERVALS[this.scale];
    const count = 1 + Math.floor(Math.random() * 2);
    for (let i = 0; i < count; i++) {
      const semi = def.melody[Math.floor(Math.random() * def.melody.length)];
      const freq = semiToHz(this.rootHz * (tone > 0.55 ? 4 : 2), semi);
      const start = this.ctx.currentTime + i * (0.18 + Math.random() * 0.22);
      const dur = 2.6 + Math.random() * 1.4;

      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      const over = this.ctx.createOscillator();
      over.type = "sine";
      over.frequency.value = freq * 2.756;
      const og = this.ctx.createGain();
      og.gain.value = 0.22 * (0.4 + tone * 0.8);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(volume * 0.068, start + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      const pan = this.ctx.createStereoPanner();
      pan.pan.value = (Math.random() * 2 - 1) * 0.72;

      osc.connect(g);
      over.connect(og).connect(g);
      g.connect(pan).connect(this.destination);
      osc.onended = () => { try { osc.disconnect(); over.disconnect(); og.disconnect(); g.disconnect(); pan.disconnect(); } catch { /* ignore */ } };
      osc.start(start);
      over.start(start);
      osc.stop(start + dur + 0.08);
      over.stop(start + dur + 0.08);
    }
  }

  private spawnPageTurn(volume: number, tone: number): void {
    const now = this.ctx.currentTime;
    const dur = 0.34 + Math.random() * 0.16;
    const src = this.ctx.createBufferSource();
    src.buffer = this.whiteBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1400 + tone * 1400, now);
    bp.frequency.exponentialRampToValueAtTime(2600 + tone * 1800, now + dur);
    bp.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(volume * 0.095, now + dur * 0.32);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    const pan = this.ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.35;
    src.connect(bp).connect(g).connect(pan).connect(this.destination);
    src.onended = () => { try { src.disconnect(); bp.disconnect(); g.disconnect(); pan.disconnect(); } catch { /* ignore */ } };
    src.start(now, Math.random() * Math.max(0.5, this.whiteBuffer.duration - 0.5), dur + 0.04);
  }

  private spawnKeyboardBurst(volume: number, tone: number): void {
    const taps = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < taps; i++) {
      const start = this.ctx.currentTime + i * (0.085 + Math.random() * 0.095);
      const src = this.ctx.createBufferSource();
      src.buffer = this.whiteBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 650 + tone * 1500 + Math.random() * 350;
      bp.Q.value = 2.4;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(volume * 0.09, start + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.042);
      const pan = this.ctx.createStereoPanner();
      pan.pan.value = (Math.random() * 2 - 1) * 0.25;
      src.connect(bp).connect(g).connect(pan).connect(this.destination);
      src.onended = () => { try { src.disconnect(); bp.disconnect(); g.disconnect(); pan.disconnect(); } catch { /* ignore */ } };
      src.start(start, Math.random() * Math.max(0.5, this.whiteBuffer.duration - 0.1), 0.055);
    }
  }

  private spawnDistantTrain(volume: number, tone: number): void {
    const now = this.ctx.currentTime;
    const dur = 8.0 + Math.random() * 3.0;
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 220 + tone * 260;

    // Rhythmic rail clatter amplitude LFO
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(volume * 0.12, now + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const clack = this.ctx.createGain();
    clack.gain.value = 0.72;
    const lfo = this.ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 2.6 + Math.random() * 0.9;
    const lfoDepth = this.ctx.createGain();
    lfoDepth.gain.value = 0.26;
    lfo.connect(lfoDepth).connect(clack.gain);

    const pan = this.ctx.createStereoPanner();
    const dir = Math.random() > 0.5 ? 1 : -1;
    pan.pan.setValueAtTime(-0.85 * dir, now);
    pan.pan.linearRampToValueAtTime(0.85 * dir, now + dur);

    src.connect(lp).connect(clack).connect(g).connect(pan).connect(this.destination);
    src.onended = () => {
      try { lfo.stop(); lfo.disconnect(); src.disconnect(); lp.disconnect(); clack.disconnect(); g.disconnect(); pan.disconnect(); } catch { /* ignore */ }
    };
    lfo.start(now);
    src.start(now, Math.random() * 4, dur + 0.1);
    lfo.stop(now + dur + 0.1);
  }

  private spawnSingingBowl(volume: number, tone: number): void {
    const def = SCALE_INTERVALS[this.scale];
    const semi = def.melody[0];
    const freq = semiToHz(this.rootHz * (tone > 0.6 ? 2 : 1), semi);
    const now = this.ctx.currentTime;
    const dur = 6.5;

    const o1 = this.ctx.createOscillator();
    o1.type = "sine";
    o1.frequency.value = freq;
    const o2 = this.ctx.createOscillator();
    o2.type = "sine";
    o2.frequency.value = freq * 2.71;
    const g2 = this.ctx.createGain();
    g2.gain.value = 0.18 + tone * 0.16;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(volume * 0.095, now + 0.28);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    o1.connect(g);
    o2.connect(g2).connect(g);
    g.connect(this.destination);
    o1.onended = () => { try { o1.disconnect(); o2.disconnect(); g2.disconnect(); g.disconnect(); } catch { /* ignore */ } };
    o1.start(now);
    o2.start(now);
    o1.stop(now + dur + 0.1);
    o2.stop(now + dur + 0.1);
  }

  private spawnFrog(volume: number, tone: number): void {
    const now = this.ctx.currentTime;
    const panVal = (Math.random() * 2 - 1) * 0.7;
    const base = 165 + tone * 140 + Math.random() * 55;
    for (let i = 0; i < 2; i++) {
      const start = now + i * 0.19;
      const osc = this.ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(base, start);
      osc.frequency.exponentialRampToValueAtTime(base * 1.32, start + 0.055);
      osc.frequency.exponentialRampToValueAtTime(base * 0.9, start + 0.11);
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = base * 2.2;
      bp.Q.value = 2.6;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(volume * 0.055, start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.12);
      const pan = this.ctx.createStereoPanner();
      pan.pan.value = panVal;
      osc.connect(bp).connect(g).connect(pan).connect(this.destination);
      osc.onended = () => { try { osc.disconnect(); bp.disconnect(); g.disconnect(); pan.disconnect(); } catch { /* ignore */ } };
      osc.start(start);
      osc.stop(start + 0.14);
    }
  }

  private spawnGlassPlink(volume: number, tone: number): void {
    const now = this.ctx.currentTime;
    const base = 980 + tone * 1250 + Math.random() * 680;
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.42, now + 0.045);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(volume * 0.045, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

    const pan = this.ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.85;
    osc.connect(g).connect(pan).connect(this.destination);
    osc.onended = () => { try { osc.disconnect(); g.disconnect(); pan.disconnect(); } catch { /* ignore */ } };
    osc.start(now);
    osc.stop(now + 0.1);
  }

  private startSchedulers(): void {
    if (this.eventTimer === null) {
      this.eventTimer = window.setInterval(() => this.tickEvents(), 850);
    }
    if (this.clockTimer === null) {
      this.clockTimer = window.setInterval(() => this.tickClock(), 120);
    }
  }

  private stopSchedulers(): void {
    if (this.eventTimer !== null) {
      window.clearInterval(this.eventTimer);
      this.eventTimer = null;
    }
    if (this.clockTimer !== null) {
      window.clearInterval(this.clockTimer);
      this.clockTimer = null;
    }
  }

  dispose(): void {
    this.stopSchedulers();
    for (const n of [this.cricketsOsc, this.cricketsLfo, this.cafeSwirl, this.cafeSrc]) {
      try { n.stop(); n.disconnect(); } catch { /* ignore */ }
    }
  }
}
