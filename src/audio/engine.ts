import { AudioAnalyzer } from "./analyzer";
import { EntrainmentEngine } from "./entrainment";
import { MusicEngine } from "./music";
import { NatureEngine } from "./nature";
import { NoiseEngine } from "./noise";
import { SfxEngine } from "./sfx";
import { createSpatialChannel, type SpatialChannel } from "./spatial";
import { UiSoundEngine } from "./uiSounds";
import type {
  AnalyzerSnapshot,
  EngineParams,
  LayerKey,
  LimiterPreset,
  MixLevels
} from "./types";

function makeSoftClipCurve(drive = 1.15): Float32Array<ArrayBuffer> {
  const samples = 1024;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  const norm = Math.tanh(drive);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    curve[i] = Math.tanh(drive * x) / norm;
  }
  return curve;
}

function effectiveLayerLevel(key: LayerKey, params: EngineParams): number {
  const base = Math.max(0, Math.min(1, params.mix[key] ?? 0));
  if (params.muteSolo.soloed !== null) {
    return params.muteSolo.soloed === key ? base : 0;
  }
  if (params.muteSolo.muted[key]) return 0;
  return base;
}

const LIMITER_PROFILES: Record<
  LimiterPreset,
  { compThresh: number; compRatio: number; compRelease: number; limThresh: number; limRatio: number }
> = {
  gentle: { compThresh: -11, compRatio: 1.8, compRelease: 0.35, limThresh: -1.0, limRatio: 12 },
  balanced: { compThresh: -14, compRatio: 2.6, compRelease: 0.25, limThresh: -1.5, limRatio: 16 },
  "night-flat": { compThresh: -22, compRatio: 4.5, compRelease: 0.42, limThresh: -3.5, limRatio: 20 }
};

interface MediaSessionHandlers {
  onPlay: () => void;
  onPause: () => void;
  onPrevWorld: () => void;
  onNextWorld: () => void;
}

interface WakeLockSentinelLike {
  release: () => Promise<void>;
}

export class NeuroAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private masterLPF: BiquadFilterNode | null = null;
  private masterHPF: BiquadFilterNode | null = null;
  private warmShelf: BiquadFilterNode | null = null;
  private mudDip: BiquadFilterNode | null = null;
  private airShelf: BiquadFilterNode | null = null;
  private softClipper: WaveShaperNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;

  // Mid/side stereo width matrix nodes
  private sideGainL: GainNode | null = null;
  private sideGainR: GainNode | null = null;

  private noise: NoiseEngine | null = null;
  private entrainment: EntrainmentEngine | null = null;
  private music: MusicEngine | null = null;
  private nature: NatureEngine | null = null;
  private sfx: SfxEngine | null = null;
  private musicSpatial: SpatialChannel | null = null;
  private natureSpatial: SpatialChannel | null = null;
  private analyzer: AudioAnalyzer | null = null;

  readonly ui = new UiSoundEngine();

  private initialized = false;
  private playing = false;
  private lastParams: EngineParams | null = null;
  private lastEffectiveMix: MixLevels | undefined = undefined;
  private lastTapeSat = 0.18;
  private evolveTimer: number | null = null;
  private evolvePhase = 0;
  private wakeLock: WakeLockSentinelLike | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private initGraph(): void {
    if (this.initialized) return;
    const ctx = this.ensureContext();

    // Master mastering chain:
    // masterBus -> warmShelf (190 Hz) -> mudDip (340 Hz) -> airShelf (8.2 kHz)
    // -> masterHPF -> masterLPF -> mid/side stereoWidth -> softClipper -> compressor -> limiter -> masterGain -> analyser -> destination
    const masterBus = ctx.createGain();
    masterBus.gain.value = 1.0;

    this.warmShelf = ctx.createBiquadFilter();
    this.warmShelf.type = "lowshelf";
    this.warmShelf.frequency.value = 190;
    this.warmShelf.gain.value = 1.0;

    this.mudDip = ctx.createBiquadFilter();
    this.mudDip.type = "peaking";
    this.mudDip.frequency.value = 340;
    this.mudDip.Q.value = 1.1;
    this.mudDip.gain.value = -2.2;

    this.airShelf = ctx.createBiquadFilter();
    this.airShelf.type = "highshelf";
    this.airShelf.frequency.value = 8200;
    this.airShelf.gain.value = 1.0;

    this.masterHPF = ctx.createBiquadFilter();
    this.masterHPF.type = "highpass";
    this.masterHPF.frequency.value = 28;
    this.masterHPF.Q.value = 0.707;

    this.masterLPF = ctx.createBiquadFilter();
    this.masterLPF.type = "lowpass";
    this.masterLPF.frequency.value = 11000;
    this.masterLPF.Q.value = 0.55;

    // Mid/Side Stereo Width processor
    const splitter = ctx.createChannelSplitter(2);
    const merger = ctx.createChannelMerger(2);
    const midSumL = ctx.createGain();
    midSumL.gain.value = 0.5;
    const midSumR = ctx.createGain();
    midSumR.gain.value = 0.5;
    const invR = ctx.createGain();
    invR.gain.value = -0.5;
    const sidePosL = ctx.createGain();
    sidePosL.gain.value = 0.5;

    this.sideGainL = ctx.createGain();
    this.sideGainL.gain.value = 1.0;
    this.sideGainR = ctx.createGain();
    this.sideGainR.gain.value = -1.0;

    const midNode = ctx.createGain();
    midNode.gain.value = 1.0;
    const sideNode = ctx.createGain();
    sideNode.gain.value = 1.0;

    this.masterLPF.connect(splitter);
    splitter.connect(midSumL, 0).connect(midNode);
    splitter.connect(midSumR, 1).connect(midNode);
    splitter.connect(sidePosL, 0).connect(sideNode);
    splitter.connect(invR, 1).connect(sideNode);

    midNode.connect(merger, 0, 0);
    midNode.connect(merger, 0, 1);
    sideNode.connect(this.sideGainL).connect(merger, 0, 0);
    sideNode.connect(this.sideGainR).connect(merger, 0, 1);

    this.softClipper = ctx.createWaveShaper();
    this.softClipper.curve = makeSoftClipCurve(1.0 + this.lastTapeSat * 1.4);
    this.softClipper.oversample = "2x";

    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -14;
    this.compressor.knee.value = 20;
    this.compressor.ratio.value = 2.6;
    this.compressor.attack.value = 0.02;
    this.compressor.release.value = 0.25;

    this.limiter = ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -1.5;
    this.limiter.knee.value = 2;
    this.limiter.ratio.value = 16;
    this.limiter.attack.value = 0.002;
    this.limiter.release.value = 0.08;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.0001;

    this.analyzer = new AudioAnalyzer(ctx);

    masterBus
      .connect(this.warmShelf)
      .connect(this.mudDip)
      .connect(this.airShelf)
      .connect(this.masterHPF)
      .connect(this.masterLPF);

    merger
      .connect(this.softClipper)
      .connect(this.compressor)
      .connect(this.limiter)
      .connect(this.masterGain)
      .connect(this.analyzer.node)
      .connect(ctx.destination);

    // Entrainment AM bus modulates music pads & noise stems cleanly
    this.entrainment = new EntrainmentEngine(ctx, masterBus);

    // Smooth orbital spatial channels
    this.musicSpatial = createSpatialChannel(ctx, this.entrainment.amInput, 0.052, 0.52, 0);
    this.natureSpatial = createSpatialChannel(ctx, masterBus, 0.08, 0.62, 1.8);

    this.noise = new NoiseEngine(ctx, this.entrainment.amInput);
    this.music = new MusicEngine(ctx, this.musicSpatial.input, (intensity) => {
      this.analyzer?.recordNotePulse(intensity);
    });
    this.nature = new NatureEngine(
      ctx,
      this.natureSpatial.input,
      this.noise.pinkBuffer,
      this.noise.whiteBuffer
    );
    this.sfx = new SfxEngine(
      ctx,
      this.natureSpatial.input,
      this.noise.pinkBuffer,
      this.noise.whiteBuffer
    );

    this.initialized = true;
    if (this.lastParams) {
      this.applyParams(this.lastParams, 0.12);
    }
  }

  private startAutoEvolve(): void {
    if (this.evolveTimer !== null) return;
    this.evolveTimer = window.setInterval(() => {
      if (!this.playing || !this.lastParams?.masterRack.autoEvolve) return;
      this.evolvePhase += 0.18;
      const d1 = Math.sin(this.evolvePhase) * 0.07;
      const d2 = Math.cos(this.evolvePhase * 0.7) * 0.06;
      const p = this.lastParams;
      const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
      this.noise?.setLevels(
        clamp01(effectiveLayerLevel("brown", p) + d1 * 0.5),
        clamp01(effectiveLayerLevel("pinkWhite", p) - d2 * 0.5),
        1.8
      );
      this.nature?.setLevels(
        clamp01(effectiveLayerLevel("rain", p) + d2),
        clamp01(effectiveLayerLevel("ocean", p) - d1),
        clamp01(effectiveLayerLevel("wind", p) + d1),
        effectiveLayerLevel("hearth", p),
        p.thunderChance,
        1.8,
        p.layerTuning
      );
    }, 2400);
  }

  private stopAutoEvolve(): void {
    if (this.evolveTimer !== null) {
      window.clearInterval(this.evolveTimer);
      this.evolveTimer = null;
    }
  }

  async play(params: EngineParams): Promise<void> {
    this.lastParams = params;
    this.syncUiConfig(params);
    this.initGraph();
    const ctx = this.ensureContext();
    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        // Autoplay policy guard
      }
    }
    this.playing = true;
    this.applyParams(params, 0.25);
    this.music?.setActive(true);
    this.nature?.setActive(true);
    this.sfx?.setActive(true);
    this.startAutoEvolve();

    if (this.masterGain) {
      const target = params.muted ? 0.0001 : Math.max(0.0001, params.masterVolume);
      const fadeIn = Math.max(0.4, Math.min(2.2, params.fadeSpeedSec || 1.2));
      const now = ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.linearRampToValueAtTime(target, now + fadeIn);
    }
    this.ui.chime(ctx, "start");
  }

  pause(fadeOutSec = 0.9): void {
    this.playing = false;
    this.stopAutoEvolve();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const dur = Math.max(0.35, Math.min(2.0, fadeOutSec));
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.linearRampToValueAtTime(0.0001, now + dur);
    window.setTimeout(() => {
      if (!this.playing) {
        this.music?.setActive(false);
        this.nature?.setActive(false);
        this.sfx?.setActive(false);
      }
    }, Math.ceil(dur * 1000) + 60);
  }

  private syncUiConfig(params: EngineParams): void {
    this.ui.enabled = params.uiSounds;
    this.ui.pack = params.uiSoundPack;
    this.ui.volume = params.uiTickVolume;
    this.ui.chimeVoice = params.chimeVoice;
  }

  applyParams(params: EngineParams, rampSec = 0.85): void {
    this.lastParams = params;
    this.syncUiConfig(params);

    const eff: MixLevels = {
      entrainment: effectiveLayerLevel("entrainment", params),
      brown: effectiveLayerLevel("brown", params),
      pinkWhite: effectiveLayerLevel("pinkWhite", params),
      keys: effectiveLayerLevel("keys", params),
      pad: effectiveLayerLevel("pad", params),
      rain: effectiveLayerLevel("rain", params),
      ocean: effectiveLayerLevel("ocean", params),
      wind: effectiveLayerLevel("wind", params),
      hearth: effectiveLayerLevel("hearth", params),
      subBass: effectiveLayerLevel("subBass", params)
    };
    this.lastEffectiveMix = eff;

    if (!this.initialized || !this.ctx) return;

    const now = this.ctx.currentTime;
    const tc = Math.max(0.03, rampSec / 3);
    const rack = params.masterRack;
    const tuning = params.layerTuning;

    this.noise?.setLevels(eff.brown, eff.pinkWhite, rampSec);
    this.noise?.setSpectralFilters(
      params.lpfHz,
      params.hpfHz,
      params.warmthBias,
      rampSec,
      tuning.brown,
      tuning.pinkWhite
    );

    this.entrainment?.update(
      params.beatHz,
      params.carrierHz,
      params.neuralLevel,
      eff.entrainment,
      params.binauralBlend,
      params.isochronicBlend,
      params.amDepthScale,
      rampSec,
      tuning.entrainment
    );

    const effectiveReverbMix = Math.max(0, Math.min(0.85, rack.reverbMix));
    const effectiveReverbSize = Math.max(0.6, Math.min(6.0, rack.reverbDecay));

    this.music?.setLevels(eff.keys, eff.pad, eff.subBass, rampSec);
    this.music?.setMusicalParams(
      params.scale,
      params.rootHz,
      params.noteCadenceMs,
      params.musicDensity,
      params.bowlMode,
      effectiveReverbSize,
      effectiveReverbMix,
      params.carrierHz,
      tuning.keys,
      tuning.pad,
      tuning.subBass,
      rack.roomSpace,
      rack.lofiWow
    );

    this.nature?.setLevels(
      eff.rain,
      eff.ocean,
      eff.wind,
      eff.hearth,
      params.thunderChance,
      rampSec,
      tuning
    );

    this.sfx?.update(params.sfx, params.scale, params.rootHz, Math.min(0.5, rampSec));

    this.musicSpatial?.setEnabled(params.spatialDrift, Math.max(0.5, rampSec));
    this.natureSpatial?.setEnabled(params.spatialDrift, Math.max(0.5, rampSec));

    // Master EQ rack
    const warmthDb = Math.max(-6, Math.min(6, rack.bassWarmthDb + params.warmthBias * 0.6));
    this.warmShelf?.gain.setTargetAtTime(warmthDb, now, tc);
    this.mudDip?.gain.setTargetAtTime(Math.max(-6, Math.min(0, rack.mudDipDb)), now, tc);
    this.airShelf?.gain.setTargetAtTime(Math.max(-6, Math.min(6, rack.airDb)), now, tc);
    this.masterHPF?.frequency.setTargetAtTime(Math.max(20, Math.min(140, rack.lowCutHz)), now, tc);
    this.masterLPF?.frequency.setTargetAtTime(Math.min(16000, Math.max(900, params.lpfHz)), now, tc);

    // Mid/side stereo width
    const width = Math.max(0, Math.min(1.5, rack.stereoWidth));
    this.sideGainL?.gain.setTargetAtTime(width, now, tc);
    this.sideGainR?.gain.setTargetAtTime(-width, now, tc);

    // Soft tape saturation curve update (only when changed noticeably)
    if (this.softClipper && Math.abs(rack.tapeSaturation - this.lastTapeSat) > 0.04) {
      this.lastTapeSat = rack.tapeSaturation;
      this.softClipper.curve = makeSoftClipCurve(1.0 + rack.tapeSaturation * 1.45);
    }

    // Compressor / limiter preset
    const lim = LIMITER_PROFILES[rack.limiterPreset];
    this.compressor?.threshold.setTargetAtTime(lim.compThresh, now, tc);
    this.compressor?.ratio.setTargetAtTime(lim.compRatio, now, tc);
    this.compressor?.release.setTargetAtTime(lim.compRelease, now, tc);
    this.limiter?.threshold.setTargetAtTime(lim.limThresh, now, tc);
    this.limiter?.ratio.setTargetAtTime(lim.limRatio, now, tc);

    if (this.playing && this.masterGain) {
      const target = params.muted ? 0.0001 : Math.max(0.0001, params.masterVolume);
      this.masterGain.gain.setTargetAtTime(target, now, 0.07);
    }
  }

  playUiTick(normalizedValue: number): void {
    this.ui.tick(this.ctx, normalizedValue);
  }

  playModeClick(): void {
    this.ui.modeClick(this.ctx);
  }

  playChime(kind: "start" | "end"): void {
    this.ui.chime(this.ctx, kind);
  }

  playBreathCue(kind: "inhale" | "hold" | "exhale" | "rest"): void {
    this.ui.breathCue(this.ctx, kind);
  }

  triggerVisualPulse(intensity = 0.75): void {
    this.analyzer?.recordNotePulse(intensity);
  }

  getAnalyzerSnapshot(): AnalyzerSnapshot | null {
    if (!this.analyzer || !this.entrainment) return null;
    const metrics = this.entrainment.getMetrics();
    return this.analyzer.sample(
      metrics.targetHz,
      metrics.amDepthPct,
      metrics.configuredDepthPct,
      metrics.amEnvelope,
      this.playing,
      this.lastEffectiveMix
    );
  }

  updateMediaSession(
    worldName: string,
    pillarLabel: string,
    subModeLabel: string,
    isPlaying: boolean,
    handlers: MediaSessionHandlers
  ): void {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    try {
      const ms = navigator.mediaSession;
      if (typeof MediaMetadata !== "undefined") {
        ms.metadata = new MediaMetadata({
          title: worldName,
          artist: `NeuroFlow · ${pillarLabel}`,
          album: subModeLabel,
          artwork: [
            { src: "./icon-192.png", sizes: "192x192", type: "image/png" },
            { src: "./icon-512.png", sizes: "512x512", type: "image/png" }
          ]
        });
      }
      ms.playbackState = isPlaying ? "playing" : "paused";
      ms.setActionHandler("play", handlers.onPlay);
      ms.setActionHandler("pause", handlers.onPause);
      ms.setActionHandler("previoustrack", handlers.onPrevWorld);
      ms.setActionHandler("nexttrack", handlers.onNextWorld);
    } catch {
      // Gracefully ignore unsupported MediaSession APIs
    }
  }

  async setWakeLock(active: boolean): Promise<void> {
    if (typeof navigator === "undefined") return;
    const nav = navigator as unknown as {
      wakeLock?: { request: (type: "screen") => Promise<WakeLockSentinelLike> };
    };
    if (!nav.wakeLock) return;
    try {
      if (active && !this.wakeLock) {
        this.wakeLock = await nav.wakeLock.request("screen");
      } else if (!active && this.wakeLock) {
        await this.wakeLock.release();
        this.wakeLock = null;
      }
    } catch {
      // Ignore permission errors
    }
  }

  dispose(): void {
    this.stopAutoEvolve();
    this.noise?.dispose();
    this.entrainment?.dispose();
    this.music?.dispose();
    this.nature?.dispose();
    this.sfx?.dispose();
    this.musicSpatial?.dispose();
    this.natureSpatial?.dispose();
    this.ctx?.close().catch(() => undefined);
    this.initialized = false;
  }
}

export const audioEngine = new NeuroAudioEngine();
