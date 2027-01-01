import { Flame, Moon, Target, User, Wind } from "lucide-react";
import { PILLAR_ORDER, PILLARS } from "../data/modes";
import type { PublikClientStatus } from "../lib/publik";
import type { PillarId } from "../audio/types";

interface HeaderProps {
  activePillar: PillarId;
  activeOverlay: string | null;
  publikStatus: PublikClientStatus | null;
  onSelectPillar: (pillar: PillarId) => void;
  onOpenPublik: () => void;
}

const PILLAR_ICONS: Record<PillarId, typeof Target> = {
  focus: Target,
  relax: Wind,
  sleep: Moon,
  meditate: Flame
};

export function Header({
  activePillar,
  activeOverlay,
  publikStatus,
  onSelectPillar,
  onOpenPublik
}: HeaderProps) {
  const activeIdx = Math.max(0, PILLAR_ORDER.indexOf(activePillar));
  const isSignedIn = Boolean(publikStatus?.claimed);

  return (
    <header className="app-header">
      {/* Left Zone: Custom 24x24 waveform SVG mark + NeuroFlow wordmark */}
      <div className="brand-group">
        <svg
          width={24}
          height={24}
          viewBox="0 0 24 24"
          fill="none"
          className="brand-wave-mark"
          aria-hidden="true"
        >
          <path
            d="M2.5 12h2.2l1.8-4.6L9.4 17l3.1-10.2L15.6 15l1.9-3h4"
            stroke="var(--orb-mid)"
            strokeWidth={2.05}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M4.5 18.2c3.2 1.8 11.8 1.8 15 0"
            stroke="var(--orb-core)"
            strokeWidth={1.1}
            strokeLinecap="round"
            opacity={0.55}
          />
        </svg>
        <span className="brand-name">NeuroFlow</span>
      </div>

      {/* Center Zone: Smoked frosted-glass 4-pillar capsule with spring sliding active pill */}
      <nav className="pillar-switcher-wrap" aria-label="Soundscape modes">
        <div className="pillar-switcher" role="tablist">
          <div
            className="pillar-slider-bg"
            style={{ transform: `translateX(${activeIdx * 100}%)` }}
            aria-hidden="true"
          />
          {PILLAR_ORDER.map((id, index) => {
            const p = PILLARS[id];
            const Icon = PILLAR_ICONS[id];
            const isActive = activePillar === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`pillar-btn${isActive ? " active" : ""}`}
                onClick={() => onSelectPillar(id)}
                title={`${p.label} (${index + 1})`}
                data-hint={`${p.label}: ${p.tagline}`}
              >
                <Icon size={14} strokeWidth={1.75} className="pillar-icon" aria-hidden="true" />
                <span>{p.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Right Zone: Smoked-glass Sign in with publik / Publik Member pill */}
      <div className="header-right-zone">
        <button
          type="button"
          className={`publik-glass-pill${activeOverlay === "publik" ? " active" : ""}${isSignedIn ? " signed-in" : ""}`}
          onClick={onOpenPublik}
          aria-label={isSignedIn ? `Signed in as ${publikStatus?.handle ?? "member"}` : "Sign in with publik"}
          title={isSignedIn ? "Flow Club & Account" : "Sign in with publik"}
          data-hint="Member unlocks are 100% free with a Publik account"
        >
          {isSignedIn ? (
            <>
              <span className="publik-live-dot" aria-hidden="true" />
              <span className="publik-handle">@{publikStatus?.handle || "member"}</span>
              <span className="publik-member-chip">Publik Member</span>
            </>
          ) : (
            <>
              <User size={13} strokeWidth={1.85} aria-hidden="true" />
              <span className="publik-label-desktop">Sign in with publik</span>
              <span className="publik-label-mobile">Sign in</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
