import type { ChimeVoice, UiSoundPack } from "./types";

export class UiSoundEngine {
  private lastTickTime = 0;
  enabled = true;
  pack: UiSoundPack = "glass";
  volume = 0.7;
  chimeVoice: ChimeVoice = "felt-bell";

  tick(ctx: AudioContext | null, normalizedValue = 0.5): void {
    if (!this.enabled || this.pack === "muted" || !ctx || ctx.state !== "running") return;
    const nowMs = performance.now();
    if (nowMs - this.lastTickTime < 44) return;
    this.lastTickTime = nowMs;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const norm = Math.max(0, Math.min(1, normalizedValue));

    if (this.pack === "wood") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(280 + norm * 160, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.032);
    } else if (this.pack === "analog") {
      osc.type = "square";
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 1200;
      osc.frequency.setValueAtTime(420 + norm * 240, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.016 * this.volume, now + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
      osc.connect(lp).connect(g).connect(ctx.destination);
      osc.onended = () => {
        try {
          osc.disconnect();
          lp.disconnect();
          g.disconnect();
        } catch {
          // Ignore
        }
      };
      osc.start(now);
      osc.stop(now + 0.024);
      return;
    } else {
      osc.type = "sine";
      const pitch = 560 + norm * 320;
      osc.frequency.setValueAtTime(pitch, now);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.68, now + 0.024);
    }

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.022 * this.volume, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);

    osc.connect(g).connect(ctx.destination);
    osc.onended = () => {
      try {
        osc.disconnect();
        g.disconnect();
      } catch {
        // Ignore
      }
    };
    osc.start(now);
    osc.stop(now + 0.036);
  }

  modeClick(ctx: AudioContext | null): void {
    if (!this.enabled || this.pack === "muted" || !ctx || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = this.pack === "wood" ? "sine" : "triangle";
    const startHz = this.pack === "wood" ? 360 : this.pack === "analog" ? 480 : 680;
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(startHz * 0.56, now + 0.044);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.032 * this.volume, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    osc.connect(g).connect(ctx.destination);
    osc.onended = () => {
      try {
        osc.disconnect();
        g.disconnect();
      } catch {
        // Ignore
      }
    };
    osc.start(now);
    osc.stop(now + 0.058);
  }

  chime(ctx: AudioContext | null, kind: "start" | "end" = "start"): void {
    if (!this.enabled || this.pack === "muted" || !ctx || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const voice = this.chimeVoice;
    const notes =
      voice === "marimba"
        ? kind === "start"
          ? [329.63, 440.0, 523.25]
          : [440.0, 329.63]
        : voice === "glass-ping"
          ? kind === "start"
            ? [523.25, 783.99]
            : [659.25, 523.25]
          : voice === "bowl"
            ? kind === "start"
              ? [261.63, 392.0]
              : [392.0, 261.63]
            : kind === "start"
              ? [392.0, 523.25]
              : [523.25, 392.0];

    const dur = voice === "bowl" ? 2.4 : voice === "marimba" ? 0.65 : 1.15;

    notes.forEach((freq, idx) => {
      const t = now + idx * (voice === "marimba" ? 0.09 : 0.12);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = voice === "marimba" ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.045 * this.volume, t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g).connect(ctx.destination);
      osc.onended = () => {
        try {
          osc.disconnect();
          g.disconnect();
        } catch {
          // Ignore
        }
      };
      osc.start(t);
      osc.stop(t + dur + 0.06);
    });
  }

  breathCue(ctx: AudioContext | null, kind: "inhale" | "hold" | "exhale" | "rest"): void {
    if (!ctx || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    if (kind === "inhale") {
      osc.frequency.setValueAtTime(261.63, now);
      osc.frequency.exponentialRampToValueAtTime(329.63, now + 0.36);
    } else if (kind === "exhale") {
      osc.frequency.setValueAtTime(329.63, now);
      osc.frequency.exponentialRampToValueAtTime(220.0, now + 0.42);
    } else {
      osc.frequency.setValueAtTime(293.66, now);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.032 * this.volume, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
    osc.connect(g).connect(ctx.destination);
    osc.onended = () => {
      try {
        osc.disconnect();
        g.disconnect();
      } catch {
        // Ignore
      }
    };
    osc.start(now);
    osc.stop(now + 0.72);
  }
}
