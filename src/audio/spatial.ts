export interface SpatialChannel {
  input: GainNode;
  setEnabled: (enabled: boolean, rampSec?: number) => void;
  dispose: () => void;
}

export function createSpatialChannel(
  ctx: AudioContext,
  destination: AudioNode,
  rateHz: number,
  maxWidth = 0.62,
  phaseOffset = 0
): SpatialChannel {
  const input = ctx.createGain();
  input.gain.value = 1.0;

  const panner = ctx.createStereoPanner();
  panner.pan.value = 0;

  const lfo = ctx.createOscillator();
  lfo.type = "sine";
  lfo.frequency.value = rateHz;

  // Offset initial phase via gentle start delay when non-zero
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0;

  lfo.connect(lfoGain).connect(panner.pan);
  input.connect(panner).connect(destination);

  const startAt = phaseOffset > 0 ? ctx.currentTime + phaseOffset : ctx.currentTime;
  lfo.start(startAt);

  return {
    input,
    setEnabled(enabled: boolean, rampSec = 0.8) {
      const now = ctx.currentTime;
      const tc = Math.max(0.05, rampSec / 3);
      lfoGain.gain.setTargetAtTime(enabled ? maxWidth : 0, now, tc);
      if (!enabled) {
        panner.pan.setTargetAtTime(0, now, tc);
      }
    },
    dispose() {
      try {
        lfo.stop();
        lfo.disconnect();
      } catch {
        // Ignore
      }
    }
  };
}
