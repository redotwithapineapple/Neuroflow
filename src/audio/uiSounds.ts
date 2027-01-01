export class UiSoundEngine {
  private lastTickTime = 0;
  enabled = true;

  tick(ctx: AudioContext | null, normalizedValue = 0.5): void {
    if (!this.enabled || !ctx || ctx.state !== "running") return;
    const nowMs = performance.now();
    if (nowMs - this.lastTickTime < 42) return;
    this.lastTickTime = nowMs;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    const pitch = 520 + Math.max(0, Math.min(1, normalizedValue)) * 340;
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.65, now + 0.024);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.024, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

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
    osc.stop(now + 0.032);
  }

  modeClick(ctx: AudioContext | null): void {
    if (!this.enabled || !ctx || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.042);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.036, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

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
    osc.stop(now + 0.055);
  }

  chime(ctx: AudioContext | null, kind: "start" | "end" = "start"): void {
    if (!this.enabled || !ctx || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const notes = kind === "start" ? [392.0, 523.25] : [523.25, 392.0];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.11;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.052, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);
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
      osc.stop(t + 1.2);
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
      osc.frequency.exponentialRampToValueAtTime(329.63, now + 0.38);
    } else if (kind === "exhale") {
      osc.frequency.setValueAtTime(329.63, now);
      osc.frequency.exponentialRampToValueAtTime(220.0, now + 0.42);
    } else {
      osc.frequency.setValueAtTime(293.66, now);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.036, now + 0.04);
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
    osc.stop(now + 0.7);
  }
}
