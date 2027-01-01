import { Minimize2, Pause, Play } from "lucide-react";
import { useState } from "react";

interface SanctuaryOverlayProps {
  visible: boolean;
  isPlaying: boolean;
  timerText: string;
  worldName: string;
  onTogglePlay: () => void;
  onExit: () => void;
}

export function SanctuaryOverlay({
  visible,
  isPlaying,
  timerText,
  worldName,
  onTogglePlay,
  onExit
}: SanctuaryOverlayProps) {
  const [controlsShown, setControlsShown] = useState(true);

  if (!visible) return null;

  return (
    <div
      className="sanctuary-overlay"
      onClick={() => setControlsShown((v) => !v)}
      style={{ pointerEvents: "auto" }}
    >
      <div className="sanctuary-top tabular-nums">
        {worldName} · {timerText}
      </div>

      <div
        className={`sanctuary-actions${controlsShown ? " visible" : ""}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="btn" onClick={onTogglePlay}>
          {isPlaying ? <Pause size={15} /> : <Play size={15} />}
          <span>{isPlaying ? "Pause" : "Play"}</span>
        </button>
        <button type="button" className="btn btn-primary" onClick={onExit}>
          <Minimize2 size={15} />
          <span>Exit Sanctuary</span>
        </button>
      </div>
    </div>
  );
}
