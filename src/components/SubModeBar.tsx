import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Activity, BarChart3, Bug, Maximize2, Palette, Sparkles, Wind } from "lucide-react";
import { BUG_REPORT_LABEL } from "../lib/publik";
import type { SubMode } from "../audio/types";

interface SubModeBarProps {
  subModes: SubMode[];
  activeSubModeId: string;
  activeOverlay: string | null;
  sanctuaryActive: boolean;
  onSelect: (subMode: SubMode) => void;
  onOpenCustomize: () => void;
  onOpenAiStudio: () => void;
  onOpenSignalLab: () => void;
  onOpenBreathing: () => void;
  onOpenStats: () => void;
  onToggleSanctuary: () => void;
  onOpenBugReport: () => void;
}

export function SubModeBar({
  subModes,
  activeSubModeId,
  activeOverlay,
  sanctuaryActive,
  onSelect,
  onOpenCustomize,
  onOpenAiStudio,
  onOpenSignalLab,
  onOpenBreathing,
  onOpenStats,
  onToggleSanctuary,
  onOpenBugReport
}: SubModeBarProps) {
  const stripRef = useRef<HTMLDivElement | null>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [underline, setUnderline] = useState<{ left: number; width: number }>({ left: 0, width: 0 });

  const measure = () => {
    const activeBtn = btnRefs.current[activeSubModeId];
    const strip = stripRef.current;
    if (!activeBtn || !strip) return;
    setUnderline({ left: activeBtn.offsetLeft, width: activeBtn.offsetWidth });
  };

  useLayoutEffect(() => {
    measure();
  }, [activeSubModeId, subModes]);

  useEffect(() => {
    window.addEventListener("resize", measure);
    const id = window.setTimeout(measure, 120);
    return () => {
      window.removeEventListener("resize", measure);
      window.clearTimeout(id);
    };
  }, [activeSubModeId, subModes]);

  return (
    <div className="submode-bar-row">
      {/* Center-left: borderless sub-mode items with sliding 2px glowing horizontal underline */}
      <div className="submode-strip-outer">
        <div ref={stripRef} className="submode-strip" role="listbox" aria-label="Activity focus modes">
          {subModes.map((sub) => {
            const isActive = sub.id === activeSubModeId;
            return (
              <button
                key={sub.id}
                ref={(el) => {
                  btnRefs.current[sub.id] = el;
                }}
                type="button"
                role="option"
                aria-selected={isActive}
                className={`submode-item${isActive ? " active" : ""}`}
                onClick={() => onSelect(sub)}
                title={sub.tagline}
                data-hint={`${sub.name} — ${sub.tagline}`}
              >
                <span>{sub.name}</span>
                <span className="submode-micro-tag">{sub.bandLabel}</span>
              </button>
            );
          })}
          <span
            className="submode-underline"
            style={{
              transform: `translateX(${underline.left}px)`,
              width: `${underline.width}px`
            }}
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Right Zone: monochrome stroke icons + labels */}
      <div className="submode-utility-strip">
        <button
          type="button"
          className={`util-link-btn${activeOverlay === "customize" ? " active" : ""}`}
          onClick={onOpenCustomize}
          aria-label="Customize"
          title="Customize (C)"
        >
          <Palette size={13} strokeWidth={1.75} aria-hidden="true" />
          <span className="util-label">Customize</span>
        </button>

        <button
          type="button"
          className={`util-link-btn${activeOverlay === "ai" ? " active" : ""}`}
          onClick={onOpenAiStudio}
          aria-label="AI Studio"
          title="AI Studio (A)"
        >
          <Sparkles size={13} strokeWidth={1.75} aria-hidden="true" />
          <span className="util-label">AI Studio</span>
        </button>

        <button
          type="button"
          className={`util-link-btn util-desktop-only${activeOverlay === "signal" ? " active" : ""}`}
          onClick={onOpenSignalLab}
          aria-label="Signal Lab"
          title="Signal Lab (L)"
        >
          <Activity size={13} strokeWidth={1.75} aria-hidden="true" />
          <span className="util-label">Signal Lab</span>
        </button>

        <button
          type="button"
          className={`util-link-btn util-icon-only util-desktop-only${activeOverlay === "breathing" ? " active" : ""}`}
          onClick={onOpenBreathing}
          aria-label="Guided Breathing"
          title="Breathing (B)"
        >
          <Wind size={13} strokeWidth={1.75} aria-hidden="true" />
        </button>

        <button
          type="button"
          className={`util-link-btn util-icon-only${activeOverlay === "stats" ? " active" : ""}`}
          onClick={onOpenStats}
          aria-label="Stats & Flow Club"
          title="Stats & Flow Club"
        >
          <BarChart3 size={13} strokeWidth={1.75} aria-hidden="true" />
        </button>

        <button
          type="button"
          className={`util-link-btn util-icon-only util-desktop-only${sanctuaryActive ? " active" : ""}`}
          onClick={onToggleSanctuary}
          aria-label="Sanctuary fullscreen mode"
          title="Sanctuary Mode (F)"
        >
          <Maximize2 size={12.5} strokeWidth={1.75} aria-hidden="true" />
        </button>

        {/* Protected Report a Bug trigger — visible & tappable across 1440x900, 1280x800, 390x844 */}
        <button
          type="button"
          className={`util-link-btn util-bug-btn${activeOverlay === "bug" ? " active" : ""}`}
          onClick={onOpenBugReport}
          aria-label={BUG_REPORT_LABEL}
          title={BUG_REPORT_LABEL}
        >
          <Bug size={13} strokeWidth={1.75} aria-hidden="true" />
          <span className="util-bug-label">{BUG_REPORT_LABEL}</span>
        </button>
      </div>
    </div>
  );
}
