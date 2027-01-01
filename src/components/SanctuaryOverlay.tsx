import { Check, Minimize2, Pause, Play, SkipForward } from "lucide-react";
import { useState } from "react";
import type { AiJourney, FocusPlanState } from "../audio/types";

interface SanctuaryOverlayProps {
  visible: boolean;
  isPlaying: boolean;
  timerText: string;
  worldName: string;
  activeJourney: AiJourney | null;
  focusPlan: FocusPlanState | null;
  onTogglePlay: () => void;
  onSkipPhase: () => void;
  onTogglePlanStep: (stepId: string) => void;
  onExit: () => void;
}

export function SanctuaryOverlay({
  visible,
  isPlaying,
  timerText,
  worldName,
  activeJourney,
  focusPlan,
  onTogglePlay,
  onSkipPhase,
  onTogglePlanStep,
  onExit
}: SanctuaryOverlayProps) {
  const [controlsShown, setControlsShown] = useState(true);

  if (!visible) return null;

  const phaseLabel = activeJourney
    ? ` · ${activeJourney.phases[activeJourney.activePhaseIndex]?.label ?? ""}`
    : "";

  return (
    <div className="sanctuary-overlay" onClick={() => setControlsShown((v) => !v)}>
      <div className="sanctuary-top tabular-nums">
        {worldName}{phaseLabel} · {timerText}
      </div>

      {focusPlan && (
        <div className="sanctuary-plan" onClick={(e) => e.stopPropagation()}>
          <div style={{ fontSize: 12.5, color: "rgba(255,255,255,0.72)", fontStyle: "italic" }}>
            {focusPlan.groundingLine}
          </div>
          {focusPlan.steps.map((step) => (
            <button
              key={step.id}
              type="button"
              className="btn btn-ghost"
              style={{
                justifyContent: "flex-start",
                padding: "5px 6px",
                textDecoration: step.done ? "line-through" : "none",
                opacity: step.done ? 0.55 : 0.92
              }}
              onClick={() => onTogglePlanStep(step.id)}
            >
              <Check size={14} style={{ opacity: step.done ? 1 : 0.35 }} />
              <span style={{ textAlign: "left", fontSize: 12.5 }}>{step.text}</span>
            </button>
          ))}
        </div>
      )}

      <div
        className={`sanctuary-actions${controlsShown ? " visible" : ""}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="btn" onClick={onTogglePlay}>
          {isPlaying ? <Pause size={15} /> : <Play size={15} />}
          <span>{isPlaying ? "Pause" : "Play"}</span>
        </button>
        {activeJourney && activeJourney.activePhaseIndex < activeJourney.phases.length - 1 && (
          <button type="button" className="btn" onClick={onSkipPhase}>
            <SkipForward size={14} />
            <span>Next Phase</span>
          </button>
        )}
        <button type="button" className="btn btn-primary" onClick={onExit}>
          <Minimize2 size={15} />
          <span>Exit Sanctuary</span>
        </button>
      </div>
    </div>
  );
}
