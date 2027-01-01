import { useState } from "react";
import { SkipForward, X } from "lucide-react";
import type { AiJourney } from "../audio/types";

export type TimerModeKind = "infinite" | "countdown" | "pomodoro";

export interface TimerConfig {
  mode: TimerModeKind;
  countdownMins: number;
  pomoFocusMins: number;
  pomoBreakMins: number;
}

interface TimerModalProps {
  open: boolean;
  config: TimerConfig;
  pomoPhase: "focus" | "break";
  remainingLabel: string;
  activeJourney: AiJourney | null;
  onClose: () => void;
  onApply: (config: TimerConfig) => void;
  onResetTimer: () => void;
  onJumpJourneyPhase: (index: number) => void;
  onClearJourney: () => void;
}

const COUNTDOWN_CHOICES = [10, 15, 25, 45, 60, 90, 120];
const POMO_CHOICES = [
  { focus: 25, rest: 5 },
  { focus: 50, rest: 10 },
  { focus: 90, rest: 20 }
];

export function TimerModal({
  open,
  config,
  pomoPhase,
  remainingLabel,
  activeJourney,
  onClose,
  onApply,
  onResetTimer,
  onJumpJourneyPhase,
  onClearJourney
}: TimerModalProps) {
  const [customMins, setCustomMins] = useState(String(config.countdownMins));

  if (!open) return null;

  return (
    <div className="backdrop" onClick={onClose}>
      <div
        className="modal-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Session Timer"
      >
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Session Timer</h2>
            <p className="panel-subtitle tabular-nums">
              {activeJourney
                ? `${activeJourney.title} · Phase ${activeJourney.activePhaseIndex + 1}/${activeJourney.phases.length}`
                : config.mode === "pomodoro"
                  ? `${pomoPhase === "focus" ? "Focus" : "Break"} phase · ${remainingLabel}`
                  : remainingLabel}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close timer">
            <X size={17} />
          </button>
        </div>

        <div className="panel-body">
          {activeJourney && (
            <div className="mixer-row">
              <div className="mixer-row-top">
                <div>
                  <div className="mixer-label">Active Journey: {activeJourney.title}</div>
                  <div className="mixer-desc">{activeJourney.summary}</div>
                </div>
                <button type="button" className="btn btn-danger" style={{ padding: "5px 9px", fontSize: 11.5 }} onClick={onClearJourney}>
                  End
                </button>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {activeJourney.phases.map((ph, idx) => {
                  const isCurrent = idx === activeJourney.activePhaseIndex;
                  const pct = isCurrent ? Math.min(100, (activeJourney.phaseElapsedSec / (ph.durationMin * 60)) * 100) : idx < activeJourney.activePhaseIndex ? 100 : 0;
                  return (
                    <button
                      key={ph.id}
                      type="button"
                      className={`world-card${isCurrent ? " active" : ""}`}
                      onClick={() => onJumpJourneyPhase(idx)}
                      style={{ flexDirection: "column", alignItems: "stretch", gap: 5 }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span className="world-card-name" style={{ fontSize: 12.5 }}>{idx + 1}. {ph.label}</span>
                        <span className="hz-badge tabular-nums">{ph.durationMin}m · {ph.beatHz.toFixed(1)} Hz</span>
                      </div>
                      <div className="vu-track"><div className="vu-fill" style={{ width: `${pct}%` }} /></div>
                    </button>
                  );
                })}
              </div>
              {activeJourney.activePhaseIndex < activeJourney.phases.length - 1 && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => onJumpJourneyPhase(activeJourney.activePhaseIndex + 1)}
                >
                  <SkipForward size={13} />
                  <span>Skip to Next Phase</span>
                </button>
              )}
            </div>
          )}

          <div className="neural-seg" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)" }}>
            {(
              [
                { id: "infinite", label: "Open-Ended" },
                { id: "countdown", label: "Countdown" },
                { id: "pomodoro", label: "Focus Cycles" }
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`neural-btn${config.mode === opt.id ? " active" : ""}`}
                style={{ padding: "8px 10px", fontSize: 12.5 }}
                onClick={() => onApply({ ...config, mode: opt.id })}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {config.mode === "infinite" && (
            <div className="mixer-row">
              <div className="mixer-label">No limit</div>
              <div className="mixer-desc">Play continuously while NeuroFlow gently tracks your session time.</div>
            </div>
          )}

          {config.mode === "countdown" && (
            <div className="mixer-row" style={{ gap: 10 }}>
              <div className="mixer-label">Choose duration</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
                {COUNTDOWN_CHOICES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`filter-tab tabular-nums${config.countdownMins === m ? " active" : ""}`}
                    onClick={() => {
                      setCustomMins(String(m));
                      onApply({ ...config, mode: "countdown", countdownMins: m });
                    }}
                  >
                    {m} min
                  </button>
                ))}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  type="number"
                  min={1}
                  max={240}
                  className="text-input tabular-nums"
                  value={customMins}
                  aria-label="Custom minutes"
                  onChange={(e) => setCustomMins(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    const parsed = Math.max(1, Math.min(240, Math.round(Number(customMins) || 25)));
                    onApply({ ...config, mode: "countdown", countdownMins: parsed });
                  }}
                >
                  Set
                </button>
              </div>
            </div>
          )}

          {config.mode === "pomodoro" && (
            <div className="mixer-row" style={{ gap: 10 }}>
              <div className="mixer-label">Focus / Break rhythm</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {POMO_CHOICES.map((c) => {
                  const active = config.pomoFocusMins === c.focus && config.pomoBreakMins === c.rest;
                  return (
                    <button
                      key={`${c.focus}-${c.rest}`}
                      type="button"
                      className={`filter-tab tabular-nums${active ? " active" : ""}`}
                      onClick={() => onApply({ ...config, mode: "pomodoro", pomoFocusMins: c.focus, pomoBreakMins: c.rest })}
                    >
                      {c.focus} / {c.rest} min
                    </button>
                  );
                })}
              </div>
              <div className="mixer-desc">Plays your chosen chime voice when flipping smoothly between focus and rest.</div>
            </div>
          )}
        </div>

        <div className="panel-footer">
          <button type="button" className="btn" onClick={onResetTimer}>Reset Clock</button>
          <button type="button" className="btn btn-primary" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
}
