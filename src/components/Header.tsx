import {
  Activity,
  BarChart3,
  Bug,
  Maximize2,
  Palette,
  Sparkles,
  UserCheck,
  Wind
} from "lucide-react";
import { PILLAR_ORDER, PILLARS } from "../data/modes";
import { BUG_REPORT_LABEL, type PublikClientStatus } from "../lib/publik";
import type { PillarId } from "../audio/types";

interface HeaderProps {
  activePillar: PillarId;
  activeOverlay: string | null;
  sanctuaryActive: boolean;
  publikStatus: PublikClientStatus | null;
  onSelectPillar: (pillar: PillarId) => void;
  onOpenPublik: () => void;
  onOpenAiStudio: () => void;
  onOpenCustomize: () => void;
  onOpenBreathing: () => void;
  onOpenSignalLab: () => void;
  onOpenStats: () => void;
  onToggleSanctuary: () => void;
  onOpenBugReport: () => void;
}

export function Header({
  activePillar,
  activeOverlay,
  sanctuaryActive,
  publikStatus,
  onSelectPillar,
  onOpenPublik,
  onOpenAiStudio,
  onOpenCustomize,
  onOpenBreathing,
  onOpenSignalLab,
  onOpenStats,
  onToggleSanctuary,
  onOpenBugReport
}: HeaderProps) {
  const activeIdx = Math.max(0, PILLAR_ORDER.indexOf(activePillar));
  const isSignedIn = Boolean(publikStatus?.claimed);
  const balancePct =
    publikStatus?.remainingPercent !== null && publikStatus?.remainingPercent !== undefined
      ? Math.round(publikStatus.remainingPercent)
      : publikStatus?.prepaidRemainingPercent !== null && publikStatus?.prepaidRemainingPercent !== undefined
        ? Math.round(publikStatus.prepaidRemainingPercent)
        : null;

  return (
    <header className="app-header">
      <div className="brand-group">
        <img src="./icon.svg" alt="" className="brand-mark" aria-hidden="true" />
        <span className="brand-name">NeuroFlow</span>
      </div>

      <nav className="pillar-switcher-wrap" aria-label="Soundscape modes">
        <div className="pillar-switcher" role="tablist">
          <div
            className="pillar-slider-bg"
            style={{ transform: `translateX(${activeIdx * 100}%)` }}
            aria-hidden="true"
          />
          {PILLAR_ORDER.map((id, index) => {
            const p = PILLARS[id];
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
                {p.label}
              </button>
            );
          })}
        </div>
      </nav>

      <div className="utility-bar">
        <button
          type="button"
          className={`header-pill-btn publik-cta${activeOverlay === "publik" ? " active" : ""}`}
          onClick={onOpenPublik}
          aria-label={isSignedIn ? `Signed in as ${publikStatus?.handle ?? "member"}` : "Sign in with publik"}
          title={isSignedIn ? "Flow Club & Account" : "Sign in with publik"}
          data-hint="Unlock Flow Club themes, orb styles & AI Studio"
        >
          <UserCheck size={14} />
          <span className="hide-label-mobile">
            {isSignedIn ? `@${publikStatus?.handle || "member"}` : "Sign in with publik"}
          </span>
          {isSignedIn && balancePct !== null && (
            <span className="tabular-nums" style={{ opacity: 0.78, fontSize: 11 }}>
              {balancePct}%
            </span>
          )}
        </button>

        <button
          type="button"
          className={`header-pill-btn ai-cta${activeOverlay === "ai" ? " active" : ""}`}
          onClick={onOpenAiStudio}
          aria-label="AI Studio"
          title="AI Studio (A)"
          data-hint="Mood-to-Mix, Live Remixer, Session Journeys & Backdrop Art"
        >
          <Sparkles size={14} />
          <span className="hide-label-tablet hide-label-mobile">AI Studio</span>
        </button>

        <button
          type="button"
          className={`icon-btn${activeOverlay === "customize" ? " active" : ""}`}
          onClick={onOpenCustomize}
          aria-label="Customize Studio"
          title="Customize (C)"
          data-hint="Themes, orbs, atmospheres & surface feel"
        >
          <Palette size={15} />
        </button>

        <button
          type="button"
          className={`icon-btn icon-btn-hide-mobile${activeOverlay === "breathing" ? " active" : ""}`}
          onClick={onOpenBreathing}
          aria-label="Guided breathing"
          title="Breathing (B)"
          data-hint="Guided breathing pacer synced to the orb"
        >
          <Wind size={15} />
        </button>

        <button
          type="button"
          className={`icon-btn icon-btn-hide-mobile${activeOverlay === "signal" ? " active" : ""}`}
          onClick={onOpenSignalLab}
          aria-label="Signal Lab"
          title="Signal Lab (L)"
          data-hint="Live waveform, spectrum, pulse & stereo view"
        >
          <Activity size={15} />
        </button>

        <button
          type="button"
          className={`icon-btn${activeOverlay === "stats" ? " active" : ""}`}
          onClick={onOpenStats}
          aria-label="Stats and Flow Club"
          title="Stats & Flow Club"
          data-hint="Session history, milestones & member perks"
        >
          <BarChart3 size={15} />
        </button>

        <button
          type="button"
          className={`icon-btn icon-btn-hide-mobile${sanctuaryActive ? " active" : ""}`}
          onClick={onToggleSanctuary}
          aria-label="Sanctuary fullscreen mode"
          title="Sanctuary Mode (F)"
          data-hint="Minimal fullscreen focus room"
        >
          <Maximize2 size={14} />
        </button>

        {/* Protected Report a Bug button — kept visible across all viewports */}
        <button
          type="button"
          className={`icon-btn icon-btn-bug${activeOverlay === "bug" ? " active" : ""}`}
          onClick={onOpenBugReport}
          aria-label={BUG_REPORT_LABEL}
          title={BUG_REPORT_LABEL}
          data-hint={BUG_REPORT_LABEL}
        >
          <Bug size={14} />
          <span className="bug-label">{BUG_REPORT_LABEL}</span>
        </button>
      </div>
    </header>
  );
}
