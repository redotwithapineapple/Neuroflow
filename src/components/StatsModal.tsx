import { useEffect, useRef, useState } from "react";
import { Award, Check, Download, Sparkles, X } from "lucide-react";
import type { SessionStats } from "../audio/types";
import {
  ATMOSPHERE_SCENES,
  CHIME_VOICES,
  getRankTitle,
  MILESTONES,
  ORB_STYLES,
  THEME_PRESETS,
  UI_SOUND_PACKS
} from "../data/themes";
import { todayKey } from "../lib/storage";

interface StatsModalProps {
  open: boolean;
  stats: SessionStats;
  visitedCount: number;
  worldName: string;
  pillarLabel: string;
  accentColor: string;
  accentSecondary: string;
  bgBase: string;
  isMember: boolean;
  memberHandle: string | null;
  backdropUrl: string | null;
  onOpenPublik: () => void;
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
  visitedCount,
  worldName,
  pillarLabel,
  accentColor,
  accentSecondary,
  bgBase,
  isMember,
  memberHandle,
  backdropUrl,
  onOpenPublik,
  onClose
}: StatsModalProps) {
  const [tab, setTab] = useState<"overview" | "club">("overview");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rank = getRankTitle(stats.totalMinutes);

  useEffect(() => {
    if (!open || tab !== "overview") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const drawCard = (bgImg: HTMLImageElement | null) => {
      const W = 800;
      const H = 400;
      canvas.width = W;
      canvas.height = H;
      ctx.fillStyle = bgBase;
      ctx.fillRect(0, 0, W, H);
      if (bgImg) {
        ctx.globalAlpha = 0.42;
        ctx.drawImage(bgImg, 0, 0, W, H);
        ctx.globalAlpha = 1;
      }
      const g1 = ctx.createRadialGradient(640, 80, 10, 640, 80, 360);
      g1.addColorStop(0, accentColor + "99");
      g1.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, W, H);
      const g2 = ctx.createRadialGradient(140, 360, 10, 140, 360, 320);
      g2.addColorStop(0, accentSecondary + "88");
      g2.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.lineWidth = 2;
      ctx.strokeRect(24, 24, W - 48, H - 48);
      ctx.fillStyle = "rgba(255,255,255,0.78)";
      ctx.font = "600 18px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText("NEUROFLOW", 56, 78);
      if (isMember) {
        ctx.fillStyle = "#fef08a";
        ctx.font = "600 14px -apple-system, BlinkMacSystemFont, sans-serif";
        ctx.fillText(`FLOW CLUB · @${memberHandle || "member"}`, 520, 78);
      }
      ctx.fillStyle = "#ffffff";
      ctx.font = "600 50px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(`${stats.totalMinutes} min`, 56, 178);
      ctx.fillStyle = "rgba(226,232,240,0.82)";
      ctx.font = "400 20px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(`${pillarLabel} · ${worldName}`, 56, 218);
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.font = "600 22px ui-monospace, monospace";
      ctx.fillText(`${rank}`, 56, 314);
      ctx.fillText(`${stats.sessions} sessions`, 250, 314);
      ctx.fillText(`${stats.streak}-day streak`, 470, 314);
      ctx.fillStyle = "rgba(255,255,255,0.46)";
      ctx.font = "400 14px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText("Private on your device · NeuroFlow", 56, 352);
    };

    if (backdropUrl) {
      const img = new Image();
      img.onload = () => drawCard(img);
      img.onerror = () => drawCard(null);
      img.src = backdropUrl;
    } else {
      drawCard(null);
    }
  }, [open, tab, stats, worldName, pillarLabel, accentColor, accentSecondary, bgBase, isMember, memberHandle, backdropUrl, rank]);

  if (!open) return null;

  const days = getLast7Days();
  const maxMin = Math.max(15, ...days.map((d) => stats.dailyMinutes[d.key] ?? 0));
  const freeThemesCount = THEME_PRESETS.filter((t) => !t.memberOnly).length;
  const freeOrbsCount = ORB_STYLES.filter((o) => !o.memberOnly).length;
  const memberThemes = THEME_PRESETS.filter((t) => t.memberOnly);
  const memberOrbs = ORB_STYLES.filter((o) => o.memberOnly);
  const memberAtmos = ATMOSPHERE_SCENES.filter((a) => a.memberOnly);
  const memberPacks = UI_SOUND_PACKS.filter((p) => p.memberOnly);
  const memberChimes = CHIME_VOICES.filter((c) => c.memberOnly);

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
        aria-label="Session History and Flow Club"
      >
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Stats &amp; Flow Club</h2>
            <p className="panel-subtitle">Rank: {rank} · Private to this device</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close stats">
            <X size={17} />
          </button>
        </div>

        <div className="panel-body">
          <div className="neural-seg" style={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}>
            <button type="button" className={`neural-btn${tab === "overview" ? " active" : ""}`} style={{ padding: "8px 10px" }} onClick={() => setTab("overview")}>
              Overview &amp; Card
            </button>
            <button type="button" className={`neural-btn${tab === "club" ? " active" : ""}`} style={{ padding: "8px 10px" }} onClick={() => setTab("club")}>
              Flow Club Perks
            </button>
          </div>

          {tab === "overview" && (
            <>
              <div className="metric-grid">
                <div className="metric-card"><div className="metric-label">Total Time</div><div className="metric-value tabular-nums">{stats.totalMinutes}m</div></div>
                <div className="metric-card"><div className="metric-label">Sessions</div><div className="metric-value tabular-nums">{stats.sessions}</div></div>
                <div className="metric-card"><div className="metric-label">Streak</div><div className="metric-value tabular-nums">{stats.streak}d</div></div>
                <div className="metric-card"><div className="metric-label">Worlds</div><div className="metric-value tabular-nums">{visitedCount}/48</div></div>
              </div>

              <div className="chart-7d">
                {days.map((d) => {
                  const mins = stats.dailyMinutes[d.key] ?? 0;
                  const pct = mins > 0 ? Math.max(10, Math.round((mins / maxMin) * 100)) : 4;
                  return (
                    <div className="chart-col" key={d.key} title={`${d.key}: ${mins} min`}>
                      <div className="chart-bar" style={{ height: `${pct}%`, opacity: mins > 0 ? 1 : 0.22 }} />
                      <span className="chart-day">{d.label}</span>
                    </div>
                  );
                })}
              </div>

              <div>
                <div className="mixer-desc" style={{ marginBottom: 6 }}>Milestones</div>
                <div className="theme-grid">
                  {MILESTONES.map((m) => {
                    const unlocked = m.check(stats, visitedCount);
                    return (
                      <div key={m.id} className="mixer-row" style={{ flexDirection: "row", alignItems: "center", gap: 10, opacity: unlocked ? 1 : 0.52 }}>
                        <Award size={16} color={unlocked ? "#fbbf24" : "currentColor"} />
                        <div>
                          <div className="mixer-label" style={{ fontSize: 12 }}>{m.title}</div>
                          <div className="mixer-desc" style={{ fontSize: 10.5 }}>{m.desc}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mixer-desc" style={{ marginBottom: 6 }}>Shareable Flow Card</div>
                <canvas ref={canvasRef} className="flow-card-preview" />
              </div>
            </>
          )}

          {tab === "club" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="mixer-row" style={{ borderColor: "rgba(52, 211, 153, 0.35)", background: "rgba(16, 185, 129, 0.08)" }}>
                <div className="mixer-label">{isMember ? `Welcome, @${memberHandle || "member"}` : "Member unlocks are 100% free ($0)"}</div>
                <div className="mixer-desc">
                  Member unlocks are 100% free — just sign in with a Publik account. No credit card, subscription, or payment required.
                </div>
              </div>

              <div className="mixer-grid">
                <div className="mixer-row">
                  <div className="mixer-label">Guest</div>
                  <div className="mixer-desc"><Check size={12} /> All 48 Sensory Worlds</div>
                  <div className="mixer-desc"><Check size={12} /> 4-Tab Sound Studio &amp; 12 SFX</div>
                  <div className="mixer-desc"><Check size={12} /> {freeThemesCount} Core Themes &amp; {freeOrbsCount} Orb Styles</div>
                  <div className="mixer-desc"><Check size={12} /> 3 Saved Custom Mixes</div>
                </div>
                <div className="mixer-row" style={{ borderColor: "var(--accent-border)" }}>
                  <div className="mixer-label" style={{ display: "flex", alignItems: "center", gap: 5 }}>
                    <Sparkles size={13} color="var(--accent-2)" />
                    <span>Publik Member (Free)</span>
                  </div>
                  <div className="mixer-desc"><Check size={12} /> {memberThemes.length} Extra Vivid Themes</div>
                  <div className="mixer-desc"><Check size={12} /> {memberOrbs.length} Orbs &amp; {memberAtmos.length} Atmospheres</div>
                  <div className="mixer-desc"><Check size={12} /> {memberPacks.length} Sound Packs &amp; {memberChimes.length} Chimes</div>
                  <div className="mixer-desc"><Check size={12} /> Unlimited Mixes &amp; Share Codes</div>
                </div>
              </div>

              <div>
                <div className="mixer-desc" style={{ marginBottom: 6 }}>
                  {memberThemes.length} Free Member Themes ($0 with Publik Sign-In)
                </div>
                <div className="theme-grid" style={{ gridTemplateColumns: "repeat(2, 1fr)" }}>
                  {memberThemes.map((t) => (
                    <div key={t.id} style={{ borderRadius: 10, overflow: "hidden", border: "1px solid rgba(255,255,255,0.12)" }}>
                      <div style={{ height: 34, background: `linear-gradient(135deg, ${t.gradient[0]}, ${t.gradient[1]}, ${t.gradient[2]})` }} />
                      <div style={{ padding: "5px 8px", fontSize: 11 }}>{t.name}</div>
                    </div>
                  ))}
                </div>
              </div>

              {!isMember && (
                <button type="button" className="btn btn-primary" onClick={() => { onClose(); onOpenPublik(); }}>
                  Sign in with publik (Free)
                </button>
              )}
            </div>
          )}
        </div>

        <div className="panel-footer">
          <button type="button" className="btn" onClick={onClose}>Close</button>
          {tab === "overview" && (
            <button type="button" className="btn btn-primary" onClick={handleDownload}>
              <Download size={14} />
              <span>Download PNG</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
