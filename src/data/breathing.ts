import type { BreathingPreset } from "../audio/types";

export const BREATHING_PRESETS: BreathingPreset[] = [
  {
    id: "box",
    name: "Box (4-4-4-4)",
    subtitle: "Steady focus and calm control",
    steps: [
      { kind: "inhale", label: "Inhale", durationSec: 4 },
      { kind: "hold", label: "Hold", durationSec: 4 },
      { kind: "exhale", label: "Exhale", durationSec: 4 },
      { kind: "rest", label: "Hold", durationSec: 4 }
    ]
  },
  {
    id: "phys-sigh",
    name: "Physiological Sigh",
    subtitle: "Fast nervous-system reset",
    steps: [
      { kind: "inhale", label: "Inhale", durationSec: 2.5 },
      { kind: "inhale", label: "Top Up", durationSec: 1.5 },
      { kind: "exhale", label: "Long Exhale", durationSec: 6 }
    ]
  },
  {
    id: "478",
    name: "4-7-8 Sleep",
    subtitle: "Unwind gently before rest",
    steps: [
      { kind: "inhale", label: "Inhale", durationSec: 4 },
      { kind: "hold", label: "Hold", durationSec: 7 },
      { kind: "exhale", label: "Exhale", durationSec: 8 }
    ]
  },
  {
    id: "coherent",
    name: "Coherent (5.5-5.5)",
    subtitle: "Even, balanced rhythm",
    steps: [
      { kind: "inhale", label: "Inhale", durationSec: 5.5 },
      { kind: "exhale", label: "Exhale", durationSec: 5.5 }
    ]
  },
  {
    id: "energizer",
    name: "Focus Energizer (4-2-4)",
    subtitle: "Gentle clarity lift between tasks",
    steps: [
      { kind: "inhale", label: "Inhale", durationSec: 4 },
      { kind: "hold", label: "Hold", durationSec: 2 },
      { kind: "exhale", label: "Exhale", durationSec: 4 }
    ]
  }
];

export function buildCustomBreathingPreset(
  inhale: number,
  hold: number,
  exhale: number,
  rest: number
): BreathingPreset {
  const steps: BreathingPreset["steps"] = [
    { kind: "inhale", label: "Inhale", durationSec: Math.max(1, inhale) }
  ];
  if (hold > 0) steps.push({ kind: "hold", label: "Hold", durationSec: hold });
  steps.push({ kind: "exhale", label: "Exhale", durationSec: Math.max(1, exhale) });
  if (rest > 0) steps.push({ kind: "rest", label: "Hold", durationSec: rest });
  return {
    id: "custom",
    name: "Custom",
    subtitle: `${inhale}-${hold}-${exhale}-${rest} rhythm`,
    steps
  };
}
