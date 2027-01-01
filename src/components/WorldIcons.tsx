import type { ReactNode } from "react";

interface WorldIconProps {
  worldId: string;
  size?: number;
  className?: string;
}

// 48 bespoke crisp monochrome SVG landmark icons — exact 1:1 coverage of src/data/worlds.ts
const ICON_PATHS: Record<string, ReactNode> = {
  // 1. Deep Study & Architecture
  "velvet-study": (
    <>
      <path d="M5 15h6M8 15v-4M8 11c0-3 2-5 5-5" />
      <path d="M11 6h4l1 3h-6z" />
    </>
  ),
  "midnight-library": (
    <>
      <path d="M3 13V5c0-.6.4-1 1-1h3c1.1 0 2 .9 2 2v8c-.6-.7-1.3-1-2-1H3z" />
      <path d="M15 13V5c0-.6-.4-1-1-1h-3c-1.1 0-2 .9-2 2v8c.6-.7 1.3-1 2-1h4z" />
    </>
  ),
  "glass-observatory": (
    <>
      <path d="M3 14h12M4 14a5 5 0 0 1 10 0" />
      <path d="M9 9l4-4M12 4l2 2" />
    </>
  ),
  "brutalist-quiet": (
    <>
      <path d="M3 15h12M4 15V4h4v11M11 15V7h3v8M4 6h10" />
    </>
  ),
  "archival-reading": (
    <>
      <path d="M5 15h8M9 15V9" />
      <path d="M5 9c0-2.5 1.8-4 4-4s4 1.5 4 4H5z" />
    </>
  ),
  "late-lab": (
    <>
      <path d="M7 3h4M8 3v4l-3.5 6.2A1.2 1.2 0 0 0 5.5 15h7a1.2 1.2 0 0 0 1-1.8L10 7V3" />
      <path d="M6.5 11.5h5" />
    </>
  ),

  // 2. Rain & Storm
  "kyoto-rain": (
    <>
      <path d="M4 6h10l-1-2H5L4 6zM6 6v6h6V6M5 12h8M9 12v3" />
      <path d="M14.5 9.5l-.6 2M3.5 9.5l-.6 2" />
    </>
  ),
  "tin-roof-downpour": (
    <>
      <path d="M2.5 8.5L15.5 4M5 11.5l-1 3M9 10l-1 4M13 8.5l-1 4" />
    </>
  ),
  "train-window-rain": (
    <>
      <rect x="3" y="4" width="12" height="10" rx="2.5" />
      <path d="M6 7l-1 2.5M10 6.5l-1.2 3M13 8l-.7 2" />
    </>
  ),
  "coastal-storm": (
    <>
      <path d="M10 3L6.5 8.5h3L8 12.5" />
      <path d="M2.5 14c1.2-.9 2.4-.9 3.6 0s2.4.9 3.6 0 2.4-.9 3.6 0" />
    </>
  ),
  "greenhouse-drizzle": (
    <>
      <path d="M3 15V8l6-4 6 4v7H3z" />
      <path d="M9 4v11M3 10h12" />
    </>
  ),
  "alleyway-neon-rain": (
    <>
      <path d="M4 15V5M14 15V5M7 8h4M7 11.5h4" />
      <path d="M2.5 7l-.5 2M16 6l-.5 2" />
    </>
  ),

  // 3. Water & Shores
  "driftwood-shore": (
    <>
      <path d="M2.5 8c1.5-1.4 3-1.4 4.5 0s3 1.4 4.5 0 2.5-1.2 4 0" />
      <path d="M2.5 12c1.5-1.4 3-1.4 4.5 0s3 1.4 4.5 0 2.5-1.2 4 0" />
    </>
  ),
  "low-tide": (
    <>
      <path d="M11.5 4.5a4 4 0 1 0 2 6.8 3.2 3.2 0 1 1-2-6.8z" />
      <path d="M2.5 14h13" />
    </>
  ),
  "solstice-pond": (
    <>
      <circle cx="9" cy="9" r="1.6" />
      <ellipse cx="9" cy="10" rx="5.5" ry="2.8" />
      <ellipse cx="9" cy="11" rx="7.2" ry="3.8" />
    </>
  ),
  "mountain-brook": (
    <>
      <path d="M3 6l4-3 3 3 5-2" />
      <path d="M8.5 7.5c-1.5 1.8 2.2 2.4.5 4.2s-1 2.2-.2 3.3" />
    </>
  ),
  "underwater-drift": (
    <>
      <circle cx="6.5" cy="7" r="1.3" />
      <circle cx="11.5" cy="5.5" r="1.8" />
      <path d="M3 13c2-2 4 2 6 0s4 2 6 0" />
    </>
  ),
  "harbor-fog": (
    <>
      <path d="M9 3v5M7 5h4M4 13l5-5 5 5" />
      <path d="M3 15.2h12" />
    </>
  ),

  // 4. Forest & Open Air
  "pine-canopy": (
    <>
      <path d="M9 3l-4.5 6h2.6l-3 5h9.8l-3-5h2.6L9 3zM9 14v2" />
    </>
  ),
  "nordic-mist": (
    <>
      <path d="M2.5 12L6.5 6l3.5 5 2.5-3 3 4" />
      <path d="M3 14.5h12" />
    </>
  ),
  "alpine-dusk": (
    <>
      <path d="M2.5 14l4.5-8 2.8 4.2L12.5 6 15.5 14H2.5z" />
    </>
  ),
  "desert-night": (
    <>
      <path d="M12.5 4.5a2.6 2.6 0 1 0 1.4 4.2 2.1 2.1 0 1 1-1.4-4.2z" />
      <path d="M2.5 14c2.5-3 5-3 7.5-.5 2-1.8 4-1.8 5.5.5" />
    </>
  ),
  "bamboo-grove": (
    <>
      <path d="M6.5 15V3M11.5 15V4M5.2 7h2.6M5.2 11h2.6M10.2 8.5h2.6M10.2 12.2h2.6" />
    </>
  ),
  "meadow-wind": (
    <>
      <path d="M4 14c0-3 1.2-5 3-6.5M8.5 14c0-4 1-6.5 2.5-8.5M13 14c0-2.5.8-4 2-5" />
      <circle cx="5.5" cy="5" r="0.8" fill="currentColor" stroke="none" />
    </>
  ),

  // 5. Warm Interiors & Cozy
  "cedar-hearth": (
    <>
      <path d="M9 3.5c2 2.4 4 4.4 4 6.8a4 4 0 0 1-8 0c0-1.6.9-3.1 2-4.2.2 1.2 1 2 1.7 2 .3-1.6.3-3.1.3-4.6z" />
      <path d="M4 15h10" />
    </>
  ),
  "amber-lounge": (
    <>
      <path d="M4.5 15V8a5 5 0 0 1 8.5-3.5" />
      <path d="M11 6.5h4l-1-2h-2l-1 2zM3 15h4" />
    </>
  ),
  "cabin-attic": (
    <>
      <path d="M2.5 12L9 4l6.5 8M9 6.5v3" />
      <circle cx="9" cy="11.2" r="1.4" />
    </>
  ),
  "tea-house": (
    <>
      <path d="M4.5 9h7.5v3a3 3 0 0 1-3 3h-1.5a3 3 0 0 1-3-3V9zM12 10h1.5a1.5 1.5 0 0 1 0 3H12" />
      <path d="M7 6.2c-.5-.8.5-1.5 0-2.4M10 6.2c-.5-.8.5-1.5 0-2.4" />
    </>
  ),
  "candlelit-vault": (
    <>
      <rect x="7" y="9" width="4" height="6" rx="0.6" />
      <path d="M9 3.5c1.1 1.3 1.4 2.3 1.4 3a1.4 1.4 0 0 1-2.8 0c0-.7.3-1.7 1.4-3z" />
    </>
  ),
  "wool-blanket": (
    <>
      <path d="M3 6.5c2-1.5 4-1.5 6 0s4 1.5 6 0M3 10c2-1.5 4-1.5 6 0s4 1.5 6 0M3 13.5c2-1.5 4-1.5 6 0s4 1.5 6 0" />
    </>
  ),

  // 6. Analog, Vinyl & Cafe
  "warm-vinyl": (
    <>
      <circle cx="9" cy="9" r="5.8" />
      <circle cx="9" cy="9" r="1.6" />
      <path d="M12.5 5.2L15 3.5" />
    </>
  ),
  "rainy-jazz-cafe": (
    <>
      <path d="M7 13V5l6-1.5V11" />
      <circle cx="5.4" cy="13" r="1.6" />
      <circle cx="11.4" cy="11.4" r="1.6" />
    </>
  ),
  "cassette-tape": (
    <>
      <rect x="2.5" y="5" width="13" height="8" rx="1.2" />
      <circle cx="6.2" cy="9" r="1.4" />
      <circle cx="11.8" cy="9" r="1.4" />
      <path d="M7.6 9h2.8" />
    </>
  ),
  "late-bakery": (
    <>
      <path d="M3.5 11.5c0-3 2.5-5.5 5.5-5.5s5.5 2.5 5.5 5.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z" />
      <path d="M7 7.2l1.2 2.2M11 7.2l-1.2 2.2" />
    </>
  ),
  "lofi-attic": (
    <>
      <path d="M3 14V7l6-3.5L15 7v7H3z" />
      <path d="M7.5 11.5V8l3-.8v3.5" />
    </>
  ),
  "midnight-diner": (
    <>
      <rect x="3" y="5.5" width="12" height="5.5" rx="1.5" />
      <path d="M5.5 8.2h7M6 13.5h6" />
    </>
  ),

  // 7. Sanctuary & Acoustic
  "lantern-courtyard": (
    <>
      <path d="M9 3v2M6 6.5C6 5.4 7.3 5 9 5s3 .4 3 1.5v4c0 1.1-1.3 1.8-3 1.8s-3-.7-3-1.8v-4zM9 12.3V15" />
    </>
  ),
  "temple-bells": (
    <>
      <path d="M9 3.5v1.5M5.5 12.5c0-4 1-7.5 3.5-7.5s3.5 3.5 3.5 7.5H5.5zM8 14a1 1 0 0 0 2 0" />
    </>
  ),
  "zen-garden": (
    <>
      <ellipse cx="9" cy="11.5" rx="6" ry="2.8" />
      <path d="M6.5 11a1.5 1.2 0 1 1 3 0M11 10.2a1 0.8 0 1 1 2 0" />
      <path d="M3.5 6.5c2-.8 4-.8 6 0s3.5.8 5 0" />
    </>
  ),
  "tibetan-dawn": (
    <>
      <path d="M2.5 13.5l4-5 2.5 2.5 3-4.5 3.5 7H2.5z" />
      <path d="M3 4.5l2.5 1 2.5-.8" />
    </>
  ),
  "stone-cloister": (
    <>
      <path d="M3 15V8a6 6 0 0 1 12 0v7M6.5 15V9.5a2.5 2.5 0 0 1 5 0V15" />
    </>
  ),
  "wind-chime-porch": (
    <>
      <path d="M4 4h10M6 4v7M9 4v9M12 4v6M9 13v2" />
    </>
  ),

  // 8. Cosmic, Drone & Pure Noise
  "silent-orbit": (
    <>
      <path d="M2.5 13a10 10 0 0 1 13 0" />
      <circle cx="12.5" cy="5.5" r="1.2" />
      <ellipse cx="9" cy="9" rx="6.2" ry="2.2" transform="rotate(-18 9 9)" />
    </>
  ),
  "deep-submergence": (
    <>
      <path d="M2.5 6c2.5-1.5 4.5 1.5 7 0s4-1.5 6 0M2.5 10c2.5-1.5 4.5 1.5 7 0s4-1.5 6 0" />
      <circle cx="9" cy="13.5" r="1" />
    </>
  ),
  "pink-velvet": (
    <>
      <path d="M2.5 12c2.2-5 4.5 3 7-3s4.5 2 6-3" />
      <path d="M2.5 14.5c2.2-3 4.5 2 7-2s4.5 1.5 6-2" />
    </>
  ),
  "pure-brown-blanket": (
    <>
      <path d="M3 10.5c1.5-2 3-2 4.5 0s3 2 4.5 0 2-1.5 3 0" />
      <path d="M3 7c1.5-1.4 3-1.4 4.5 0s3 1.4 4.5 0 2-1 3 0" />
      <path d="M3 14c1.5-1.4 3-1.4 4.5 0s3 1.4 4.5 0 2-1 3 0" />
    </>
  ),
  "zero-g-hum": (
    <>
      <circle cx="9" cy="9" r="2.2" />
      <ellipse cx="9" cy="9" rx="6.5" ry="2.8" />
      <ellipse cx="9" cy="9" rx="2.8" ry="6.5" />
    </>
  ),
  "emerald-void": (
    <>
      <path d="M3 11c2-4 4-4 6 0s4 4 6 0" />
      <path d="M3 7c2.5-3 4.5-3 6 0s4 3 6 0" />
      <circle cx="9" cy="14" r="0.8" fill="currentColor" stroke="none" />
    </>
  )
};

export const WORLD_ICON_KEYS = Object.keys(ICON_PATHS);

export function WorldIcon({ worldId, size = 14, className }: WorldIconProps) {
  const paths = ICON_PATHS[worldId] ?? ICON_PATHS["velvet-study"];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths}
    </svg>
  );
}
