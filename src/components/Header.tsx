import {
  Activity,
  BarChart3,
  Bug,
  Clock,
  Compass,
  Maximize2,
  SlidersHorizontal,
  Wind
} from "lucide-react";
import { PILLAR_ORDER, PILLARS } from "../data/modes";
import { BUG_REPORT_LABEL } from "../lib/publik";
import type { PillarId } from "../audio/types";

interface HeaderProps {
  activePillar: PillarId;
  activeOverlay: string | null;
  sanctuaryActive: boolean;
  onSelectPillar: (pillar: PillarId) => void;
  onOpenTimer: () => void;
  onOpenWorlds: () => void;
  onOpenBreathing: () => void;
  onOpenSignalLab: () => void;
  onOpenCalibration: () => void;
  onOpenStats: () => void;
  onToggleSanctuary: () => void;
  onOpenBugReport: () => void;
}

export function Header({
  activePillar,
  activeOverlay,
  sanctuaryActive,
  onSelectPillar,
  onOpenTimer,
  onOpenWorlds,
  onOpenBreathing,
  onOpenSignalLab,
  onOpenCalibration,
  onOpenStats,
  onToggleSanctuary,
  onOpenBugReport
}: HeaderProps) {
  return (
    <header className="app-header">
      <div className="brand-group">
        <img src="./icon.svg" alt="" className="brand-mark" aria-hidden="true" />
        <span className="brand-name">NeuroFlow</span>
      </div>

      <nav className="pillar-switcher-wrap" aria-label="Soundscape modes">
        <div className="pillar-switcher" role="tablist">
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
          className={`icon-btn${activeOverlay === "timer" ? " active" : ""}`}
          onClick={onOpenTimer}
          aria-label="Session timer"
          title="Timer"
          data-hint="Set countdown or focus cycles"
        >
          <Clock size={16} />
        </button>
        <button
          type="button"
          className={`icon-btn icon-btn-hide-mobile${activeOverlay === "worlds" ? " active" : ""}`}
          onClick={onOpenWorlds}
          aria-label="Sensory Worlds"
          title="Sensory Worlds"
          data-hint="Browse 16 environments & saved mixes"
        >
          <Compass size={16} />
        </button>
        <button
          type="button"
          className={`icon-btn${activeOverlay === "breathing" ? " active" : ""}`}
          onClick={onOpenBreathing}
          aria-label="Guided breathing"
          title="Breathing (B)"
          data-hint="Guided breathing pacer synced to the orb"
        >
          <Wind size={16} />
        </button>
        <button
          type="button"
          className={`icon-btn${activeOverlay === "signal" ? " active" : ""}`}
          onClick={onOpenSignalLab}
          aria-label="Signal Lab"
          title="Signal Lab (L)"
          data-hint="Live waveform, spectrum, and pulse view"
        >
          <Activity size={16} />
        </button>
        <button
          type="button"
          className={`icon-btn${activeOverlay === "calibration" ? " active" : ""}`}
          onClick={onOpenCalibration}
          aria-label="Tune focus profile"
          title="Calibrate"
          data-hint="Tune pulse strength, warmth, and density"
        >
          <SlidersHorizontal size={16} />
        </button>
        <button
          type="button"
          className={`icon-btn${activeOverlay === "stats" ? " active" : ""}`}
          onClick={onOpenStats}
          aria-label="Session history and flow card"
          title="Stats"
          data-hint="Session history and shareable summary card"
        >
          <BarChart3 size={16} />
        </button>
        <button
          type="button"
          className={`icon-btn icon-btn-hide-mobile${sanctuaryActive ? " active" : ""}`}
          onClick={onToggleSanctuary}
          aria-label="Sanctuary fullscreen mode"
          title="Sanctuary Mode (F)"
          data-hint="Minimal fullscreen focus view"
        >
          <Maximize2 size={15} />
        </button>
        <button
          type="button"
          className={`icon-btn icon-btn-bug${activeOverlay === "bug" ? " active" : ""}`}
          onClick={onOpenBugReport}
          aria-label={BUG_REPORT_LABEL}
          title={BUG_REPORT_LABEL}
          data-hint={BUG_REPORT_LABEL}
        >
          <Bug size={15} />
          <span className="bug-label">{BUG_REPORT_LABEL}</span>
        </button>
      </div>
    </header>
  );
}
