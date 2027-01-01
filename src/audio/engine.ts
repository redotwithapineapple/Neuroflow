import { AudioAnalyzer } from "./analyzer";
import { EntrainmentEngine } from "./entrainment";
import { MusicEngine } from "./music";
import { NatureEngine } from "./nature";
import { NoiseEngine } from "./noise";
import { createSpatialChannel, type SpatialChannel } from "./spatial";
import { UiSoundEngine } from "./uiSounds";
import type { AnalyzerSnapshot, EngineParams, LayerKey, MixLevels } from "./types";

function makeSoftClipCurve(drive = 1.35): Float32Array<ArrayBuffer> {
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

  private noise: NoiseEngine | null = null;
  private entrainment: EntrainmentEngine | null = null;
  private music: MusicEngine | null = null;
  private nature: NatureEngine | null = null;
  private musicSpatial: SpatialChannel | null = null;
  private natureSpatial: SpatialChannel | null = null;
  private analyzer: AudioAnalyzer | null = null;

  readonly ui = new UiSoundEngine();

  private initialized = false;
  private playing = false;
  private lastParams: EngineParams | null = null;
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

    // Master chain: masterBus -> warmShelf -> masterHPF -> masterLPF -> softClipper -> compressor -> masterGain -> analyser -> destination
    const masterBus = ctx.createGain();
    masterBus.gain.value = 1.0;

    this.warmShelf = ctx.createBiquadFilter();
    this.warmShelf.type = "lowshelf";
    this.warmShelf.frequency.value = 190;
    this.warmShelf.gain.value = 1.5;

    this.masterHPF = ctx.createBiquadFilter();
    this.masterHPF.type = "highpass";
    this.masterHPF.frequency.value = 28;
    this.masterHPF.Q.value = 0.707;

    this.masterLPF = ctx.createBiquadFilter();
    this.masterLPF.type = "lowpass";
    this.masterLPF.frequency.value = 8200;
    this.masterLPF.Q.value = 0.65;

    const softClipper = ctx.createWaveShaper();
    softClipper.curve = makeSoftClipCurve(1.3);
    softClipper.oversample = "2x";

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -12;
    compressor.knee.value = 18;
    compressor.ratio.value = 4.0;
    compressor.attack.value = 0.015;
    compressor.release.value = 0.18;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.0001;

    this.analyzer = new AudioAnalyzer(ctx);

    masterBus
      .connect(this.warmShelf)
      .connect(this.masterHPF)
      .connect(this.masterLPF)
      .connect(softClipper)
      .connect(compressor)
      .connect(this.masterGain)
      .connect(this.analyzer.node)
      .connect(ctx.destination);

    // Entrainment AM bus sits in front of masterBus so speakers feel rhythmic entrainment
    this.entrainment = new EntrainmentEngine(ctx, masterBus);

    // Smooth orbital spatial channels
    this.musicSpatial = createSpatialChannel(ctx, this.entrainment.amInput, 0.055, 0.56, 0);
    this.natureSpatial = createSpatialChannel(ctx, masterBus, 0.085, 0.64, 1.8);

    // Procedural noise, music, and nature subsystems
    this.noise = new NoiseEngine(ctx, this.entrainment.amInput);
    this.music = new MusicEngine(ctx, this.musicSpatial.input);
    this.nature = new NatureEngine(
      ctx,
      this.natureSpatial.input,
      this.noise.pinkBuffer,
      this.noise.whiteBuffer
    );

    this.initialized = true;
    if (this.lastParams) {
      this.applyParams(this.lastParams, 0.08);
    }
  }

  async play(params: EngineParams): Promise<void> {
    this.lastParams = params;
    this.ui.enabled = params.uiSounds;
    this.initGraph();
    const ctx = this.ensureContext();
    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        // Ignore if autoplay blocked
      }
    }
    this.playing = true;
    this.applyParams(params, 0.15);
    this.music?.setActive(true);
    this.nature?.setActive(true);

    // Smooth 1.4s fade-in with zero pops/clicks
    if (this.masterGain) {
      const target = params.muted ? 0.0001 : Math.max(0.0001, params.masterVolume);
      const now = ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.linearRampToValueAtTime(target, now + 1.4);
    }
    this.ui.chime(ctx, "start");
  }

  pause(): void {
    this.playing = false;
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    // Smooth 1.0s fade-out
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 1.0);
    window.setTimeout(() => {
      if (!this.playing) {
        this.music?.setActive(false);
        this.nature?.setActive(false);
      }
    }, 1050);
  }

  applyParams(params: EngineParams, rampSec = 0.45): void {
    this.lastParams = params;
    this.ui.enabled = params.uiSounds;
    if (!this.initialized || !this.ctx) return;

    const now = this.ctx.currentTime;
    const tc = Math.max(0.03, rampSec / 3);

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

    this.noise?.setLevels(eff.brown, eff.pinkWhite, rampSec);
    this.noise?.setSpectralFilters(params.lpfHz, params.hpfHz, params.warmthBias, rampSec);

    this.entrainment?.update(
      params.beatHz,
      params.carrierHz,
      params.neuralLevel,
      eff.entrainment,
      params.binauralBlend,
      params.isochronicBlend,
      rampSec
    );

    this.music?.setLevels(eff.keys, eff.pad, eff.subBass, rampSec);
    this.music?.setMusicalParams(
      params.scale,
      params.musicDensity,
      params.bowlMode,
      params.reverbSize,
      params.reverbWet,
      params.carrierHz
    );

    this.nature?.setLevels(
      eff.rain,
      eff.ocean,
      eff.wind,
      eff.hearth,
      params.thunderChance,
      rampSec
    );

    this.musicSpatial?.setEnabled(params.spatialDrift, 0.8);
    this.natureSpatial?.setEnabled(params.spatialDrift, 0.8);

    const warmthDb = 1.4 + params.warmthBias * 3.0;
    this.warmShelf?.gain.setTargetAtTime(warmthDb, now, tc);
    this.masterLPF?.frequency.setTargetAtTime(
      Math.min(18000, Math.max(260, params.lpfHz)),
      now,
      tc
    );
    this.masterHPF?.frequency.setTargetAtTime(
      Math.min(180, Math.max(20, params.hpfHz)),
      now,
      tc
    );

    if (this.playing && this.masterGain) {
      const target = params.muted ? 0.0001 : Math.max(0.0001, params.masterVolume);
      this.masterGain.gain.setTargetAtTime(target, now, 0.06);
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

  getAnalyzerSnapshot(): AnalyzerSnapshot | null {
    if (!this.analyzer || !this.entrainment) return null;
    const metrics = this.entrainment.getMetrics();
    return this.analyzer.sample(metrics.targetHz, metrics.amDepthPct, this.playing);
  }

  getEntrainmentPhase(): number {
    return this.entrainment?.getMetrics().phase ?? 0;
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
      // Gracefully skip unsupported MediaSession actions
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
      // Ignore permission or visibility errors
    }
  }

  dispose(): void {
    this.noise?.dispose();
    this.entrainment?.dispose();
    this.music?.dispose();
    this.nature?.dispose();
    this.musicSpatial?.dispose();
    this.natureSpatial?.dispose();
    this.ctx?.close().catch(() => undefined);
    this.initialized = false;
  }
}

export const audioEngine = new NeuroAudioEngine();
