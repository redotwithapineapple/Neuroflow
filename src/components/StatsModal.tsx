import { useEffect, useRef } from "react";
import { Download, X } from "lucide-react";
import type { SessionStats } from "../audio/types";
import { todayKey } from "../lib/storage";

interface StatsModalProps {
  open: boolean;
  stats: SessionStats;
  worldName: string;
  pillarLabel: string;
  accentColor: string;
  accentSecondary: string;
  onClose: () => void;
}

function getLast7Days(): { key: string; label: string }[] {
  const days: { key: string; label: string }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push({
      key: todayKey(d),
      label: d.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2)
    });
  }
  return days;
}

export function StatsModal({
  open,
  stats,
  worldName,
  pillarLabel,
  accentColor,
  accentSecondary,
  onClose
}: StatsModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 800;
    const H = 400;
    canvas.width = W;
    canvas.height = H;

    ctx.fillStyle = "#070913";
    ctx.fillRect(0, 0, W, H);

    const g1 = ctx.createRadialGradient(640, 80, 10, 640, 80, 360);
    g1.addColorStop(0, accentColor + "66");
    g1.addColorStop(1, "rgba(7,9,19,0)");
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    const g2 = ctx.createRadialGradient(140, 360, 10, 140, 360, 320);
    g2.addColorStop(0, accentSecondary + "55");
    g2.addColorStop(1, "rgba(7,9,19,0)");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    ctx.fillStyle = "rgba(255,255,255,0.68)";
    ctx.font = "600 18px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("NEUROFLOW", 56, 78);

    ctx.fillStyle = "#ffffff";
    ctx.font = "600 44px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(`${stats.totalMinutes} min`, 56, 178);

    ctx.fillStyle = "rgba(226,232,240,0.75)";
    ctx.font = "400 20px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(`${pillarLabel} · ${worldName}`, 56, 218);

    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.font = "600 22px ui-monospace, monospace";
    ctx.fillText(`${stats.sessions} sessions`, 56, 316);
    ctx.fillText(`${stats.streak}-day streak`, 270, 316);

    ctx.fillStyle = "rgba(255,255,255,0.42)";
    ctx.font = "400 15px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("Quietly saved on your device", 56, 350);
  }, [open, stats, worldName, pillarLabel, accentColor, accentSecondary]);

  if (!open) return null;

  const days = getLast7Days();
  const maxMin = Math.max(15, ...days.map((d) => stats.dailyMinutes[d.key] ?? 0));

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `neuroflow-summary-${todayKey()}.png`;
    a.click();
  };

  return (
    <div className="backdrop" onClick={onClose}>
      <div
        className="modal-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Session History and Flow Card"
      >
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Session History</h2>
            <p className="panel-subtitle">Private to this device · never uploaded</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close stats">
            <X size={17} />
          </button>
        </div>

        <div className="panel-body">
          <div className="metric-grid">
            <div className="metric-card">
              <div className="metric-label">Total Time</div>
              <div className="metric-value tabular-nums">{stats.totalMinutes}m</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Sessions</div>
              <div className="metric-value tabular-nums">{stats.sessions}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Streak</div>
              <div className="metric-value tabular-nums">{stats.streak}d</div>
            </div>
          </div>

          <div>
            <div className="mixer-desc" style={{ marginBottom: 6 }}>Last 7 days</div>
            <div className="chart-7d">
              {days.map((d) => {
                const mins = stats.dailyMinutes[d.key] ?? 0;
                const pct = mins > 0 ? Math.max(10, Math.round((mins / maxMin) * 100)) : 4;
                return (
                  <div className="chart-col" key={d.key} title={`${d.key}: ${mins} min`}>
                    <div className="chart-bar" style={{ height: `${pct}%`, opacity: mins > 0 ? 1 : 0.2 }} />
                    <span className="chart-day">{d.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mixer-desc" style={{ marginBottom: 6 }}>Share Flow Card</div>
            <canvas ref={canvasRef} className="flow-card-preview" />
          </div>
        </div>

        <div className="panel-footer">
          <button type="button" className="btn" onClick={onClose}>Close</button>
          <button type="button" className="btn btn-primary" onClick={handleDownload}>
            <Download size={14} />
            <span>Download PNG</span>
          </button>
        </div>
      </div>
    </div>
  );
}
