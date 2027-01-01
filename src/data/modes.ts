import type { PillarConfig, PillarId } from "../audio/types";

export const PILLAR_ORDER: PillarId[] = ["focus", "relax", "sleep", "meditate"];

export const PILLARS: Record<PillarId, PillarConfig> = {
  focus: {
    id: "focus",
    label: "Focus",
    bandSummary: "Beta · SMR · Low Gamma",
    tagline: "Steady clarity for deep, uninterrupted work.",
    colors: {
      accent: "#6366f1",
      accentSecondary: "#38bdf8",
      soft: "rgba(99, 102, 241, 0.22)",
      glow: "rgba(56, 189, 248, 0.42)",
      rgb: [99, 102, 241],
      orbPalette: [
        [99, 102, 241],
        [56, 189, 248],
        [67, 56, 202]
      ]
    },
    defaultSubModeId: "deep-work",
    subModes: [
      {
        id: "deep-work",
        name: "Deep Work",
        bandLabel: "Beta",
        tagline: "Sustained concentration without distraction",
        beatHz: 16.0,
        carrierHz: 196,
        defaultWorldId: "velvet-study"
      },
      {
        id: "reading-study",
        name: "Reading & Study",
        bandLabel: "SMR",
        tagline: "Calm absorption for reading and retention",
        beatHz: 14.0,
        carrierHz: 192,
        defaultWorldId: "midnight-library"
      },
      {
        id: "creative-flow",
        name: "Creative Flow",
        bandLabel: "SMR",
        tagline: "Open, relaxed momentum for ideas",
        beatHz: 12.5,
        carrierHz: 184,
        defaultWorldId: "amber-lounge"
      },
      {
        id: "high-focus",
        name: "High Focus (ADHD)",
        bandLabel: "Gamma",
        tagline: "Crisp rhythmic pulse to lock in fast",
        beatHz: 38.0,
        carrierHz: 224,
        defaultNeuralLevel: "high",
        defaultWorldId: "glass-observatory"
      },
      {
        id: "light-work",
        name: "Light Work",
        bandLabel: "Beta",
        tagline: "Easy lift for email, notes, and planning",
        beatHz: 14.5,
        carrierHz: 200,
        defaultWorldId: "alpine-dusk"
      }
    ]
  },
  relax: {
    id: "relax",
    label: "Relax",
    bandSummary: "Alpha 8–12 Hz",
    tagline: "Soften tension and let your mind settle.",
    colors: {
      accent: "#14b8a6",
      accentSecondary: "#34d399",
      soft: "rgba(20, 184, 166, 0.22)",
      glow: "rgba(52, 211, 153, 0.38)",
      rgb: [20, 184, 166],
      orbPalette: [
        [20, 184, 166],
        [52, 211, 153],
        [15, 118, 110]
      ]
    },
    defaultSubModeId: "unwind",
    subModes: [
      {
        id: "unwind",
        name: "Unwind",
        bandLabel: "Alpha",
        tagline: "Release the pace of the day",
        beatHz: 10.0,
        carrierHz: 174,
        defaultWorldId: "nordic-mist"
      },
      {
        id: "post-workout",
        name: "Post-Workout Reset",
        bandLabel: "Alpha",
        tagline: "Slow your breath and cool down",
        beatHz: 9.5,
        carrierHz: 168,
        defaultWorldId: "driftwood-shore"
      },
      {
        id: "recharge",
        name: "Recharge",
        bandLabel: "Alpha",
        tagline: "Quiet restoration between sessions",
        beatHz: 11.0,
        carrierHz: 180,
        defaultWorldId: "pine-canopy"
      },
      {
        id: "quiet-evening",
        name: "Quiet Evening",
        bandLabel: "Alpha",
        tagline: "Warm textures as the night winds down",
        beatHz: 8.5,
        carrierHz: 164,
        defaultWorldId: "cedar-hearth"
      }
    ]
  },
  sleep: {
    id: "sleep",
    label: "Sleep",
    bandSummary: "Delta 0.5–4 Hz",
    tagline: "Gentle darkness to drift off and stay rested.",
    colors: {
      accent: "#8b5cf6",
      accentSecondary: "#60a5fa",
      soft: "rgba(139, 92, 246, 0.22)",
      glow: "rgba(96, 165, 250, 0.36)",
      rgb: [139, 92, 246],
      orbPalette: [
        [124, 58, 237],
        [96, 165, 250],
        [49, 46, 129]
      ]
    },
    defaultSubModeId: "fall-asleep",
    subModes: [
      {
        id: "fall-asleep",
        name: "Fall Asleep",
        bandLabel: "Delta",
        tagline: "Slow descent into quiet stillness",
        beatHz: 3.5,
        carrierHz: 132,
        defaultWorldId: "low-tide"
      },
      {
        id: "deep-rest",
        name: "Deep Rest",
        bandLabel: "Delta",
        tagline: "Heavy low warmth for overnight calm",
        beatHz: 1.8,
        carrierHz: 108,
        defaultWorldId: "deep-submergence"
      },
      {
        id: "power-nap",
        name: "Power Nap",
        bandLabel: "Delta",
        tagline: "Short restorative drift for midday reset",
        beatHz: 4.0,
        carrierHz: 138,
        defaultWorldId: "silent-orbit"
      },
      {
        id: "rainy-drift",
        name: "Rainy Drift",
        bandLabel: "Delta",
        tagline: "Soft steady rainfall with distant hush",
        beatHz: 2.4,
        carrierHz: 120,
        defaultWorldId: "kyoto-rain"
      }
    ]
  },
  meditate: {
    id: "meditate",
    label: "Meditate",
    bandSummary: "Theta 4–8 Hz",
    tagline: "Spacious stillness for presence and breath.",
    colors: {
      accent: "#f59e0b",
      accentSecondary: "#fb7185",
      soft: "rgba(245, 158, 11, 0.2)",
      glow: "rgba(251, 113, 133, 0.34)",
      rgb: [245, 158, 11],
      orbPalette: [
        [245, 158, 11],
        [251, 113, 133],
        [109, 40, 217]
      ]
    },
    defaultSubModeId: "breathwork",
    subModes: [
      {
        id: "breathwork",
        name: "Breathwork",
        bandLabel: "Theta",
        tagline: "Measured calm paired with slow breath",
        beatHz: 5.5,
        carrierHz: 144,
        defaultWorldId: "solstice-pond",
        bowlMode: true
      },
      {
        id: "open-awareness",
        name: "Open Awareness",
        bandLabel: "Theta",
        tagline: "Light, spacious backdrop for stillness",
        beatHz: 6.5,
        carrierHz: 136.1,
        defaultWorldId: "lantern-courtyard",
        bowlMode: true
      },
      {
        id: "mindful-pause",
        name: "Mindful Pause",
        bandLabel: "Theta",
        tagline: "A brief reset to reconnect and center",
        beatHz: 7.2,
        carrierHz: 148,
        defaultWorldId: "warm-vinyl"
      },
      {
        id: "sound-bath",
        name: "Sound Bath",
        bandLabel: "Theta",
        tagline: "Warm resonant tones and soft chimes",
        beatHz: 4.8,
        carrierHz: 136.1,
        defaultWorldId: "solstice-pond",
        bowlMode: true
      }
    ]
  }
};

export function getBandName(hz: number): string {
  if (hz >= 30) return "Gamma";
  if (hz >= 13) return "Beta";
  if (hz >= 8) return "Alpha";
  if (hz >= 4) return "Theta";
  return "Delta";
}

export function getSubMode(pillarId: PillarId, subModeId: string) {
  const pillar = PILLARS[pillarId];
  return pillar.subModes.find((s) => s.id === subModeId) ?? pillar.subModes[0];
}
