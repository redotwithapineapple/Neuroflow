import { useState } from "react";
import { Check, ExternalLink, KeyRound, RefreshCw, Sparkles, X } from "lucide-react";
import type { ByokConfig } from "../audio/types";
import {
  fetchPublikPlan,
  openPublikEmbed,
  type Publik402Payload,
  type PublikClientStatus
} from "../lib/publik";

interface PublikModalProps {
  open: boolean;
  status: PublikClientStatus | null;
  loading: boolean;
  paywall: Publik402Payload | null;
  byok: ByokConfig;
  onRefresh: (provision?: boolean) => Promise<void>;
  onSaveByok: (next: ByokConfig) => void;
  onClearPaywall: () => void;
  onClose: () => void;
}

export function PublikModal({
  open,
  status,
  loading,
  paywall,
  byok,
  onRefresh,
  onSaveByok,
  onClearPaywall,
  onClose
}: PublikModalProps) {
  const [showByok, setShowByok] = useState(false);
  const [draftKey, setDraftKey] = useState(byok.apiKey);
  const [draftUrl, setDraftUrl] = useState(byok.baseURL);
  const [draftModel, setDraftModel] = useState(byok.model);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const isSignedIn = Boolean(status?.claimed);
  const isUnconfigured = status?.state === "unconfigured";

  const handleSignIn = async () => {
    setBusy(true);
    try {
      await onRefresh(true);
      const fresh = await fetchPublikPlan();
      await openPublikEmbed(status?.embedUrl ?? fresh.insideUrl, status?.claimUrl ?? fresh.url ?? "https://publikhq.com/wallet");
      await onRefresh(false);
    } finally {
      setBusy(false);
    }
  };

  const handleGetPlan = async () => {
    setBusy(true);
    try {
      const fresh = await fetchPublikPlan();
      const inside = paywall?.planEmbedUrl ?? paywall?.embedUrl ?? fresh.insideUrl;
      const fallback = paywall?.topUpUrl ?? fresh.url ?? "https://publikhq.com/wallet";
      await openPublikEmbed(inside, fallback);
      onClearPaywall();
      await onRefresh(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="backdrop" onClick={onClose}>
      <div
        className="modal-panel"
        style={{ maxWidth: 480 }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Publik Account and Flow Club"
      >
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Sign in with publik</h2>
            <p className="panel-subtitle">Flow Club perks &amp; AI Studio powered by Publik</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close account modal">
            <X size={17} />
          </button>
        </div>

        <div className="panel-body">
          {paywall && (
            <div className="mixer-row" style={{ borderColor: "rgba(251, 191, 36, 0.45)", gap: 8 }}>
              {paywall.why && (
                <>
                  <div className="mixer-label" style={{ fontSize: 12 }}>Why you may need credit</div>
                  <div className="mixer-desc">{paywall.why}</div>
                </>
              )}
              {paywall.features && paywall.features.length > 0 && (
                <div className="mixer-desc">
                  Powers: {paywall.features.join(", ")}
                </div>
              )}
              <div className="mixer-label">{paywall.message}</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <button type="button" className="btn btn-primary" disabled={busy} onClick={handleGetPlan}>
                  <Sparkles size={14} />
                  <span>Get a plan</span>
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setShowByok(true)}>
                  <KeyRound size={13} />
                  <span>Use my own key</span>
                </button>
              </div>
            </div>
          )}

          {isUnconfigured && (
            <div className="mixer-row" style={{ borderColor: "rgba(var(--accent-rgb), 0.45)" }}>
              <div className="mixer-label">Sign-in &amp; AI Studio are almost ready</div>
              <div className="mixer-desc">
                Add your <code>PUBLIK_APP_TOKEN</code> and <code>PUBLIK_INSTALL_SECRET</code> environment variables on Vercel to enable live sign-in and AI composition. All 48 worlds, the 10-layer mixer, breathing pacer, and core themes remain 100% free and offline.
              </div>
            </div>
          )}

          {status?.state === "unreachable" && (
            <div className="mixer-row">
              <div className="mixer-label">publik is not reachable. Check your connection.</div>
              <button type="button" className="btn" onClick={() => onRefresh(false)}>
                <RefreshCw size={13} />
                <span>Retry</span>
              </button>
            </div>
          )}

          {isSignedIn ? (
            <div className="mixer-row" style={{ gap: 10 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div className="mixer-label">@{status?.handle || "member"}</div>
                  <div className="mixer-desc">Flow Club unlocked on this device</div>
                </div>
                <span className="hz-badge">Active</span>
              </div>
              <div className="metric-grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
                <div className="metric-card">
                  <div className="metric-label">Plan remaining</div>
                  <div className="metric-value tabular-nums">
                    {status?.remainingPercent !== null && status?.remainingPercent !== undefined
                      ? `${status.remainingPercent.toFixed(1)}%`
                      : "—"}
                  </div>
                </div>
                <div className="metric-card">
                  <div className="metric-label">Prepaid remaining</div>
                  <div className="metric-value tabular-nums">
                    {status?.prepaidRemainingPercent !== null && status?.prepaidRemainingPercent !== undefined
                      ? `${status.prepaidRemainingPercent}%`
                      : "—"}
                  </div>
                </div>
              </div>
              <button type="button" className="btn" disabled={busy} onClick={handleGetPlan}>
                <ExternalLink size={13} />
                <span>Manage Plan</span>
              </button>
            </div>
          ) : (
            <div className="mixer-row" style={{ gap: 8 }}>
              <div className="mixer-label">What signing in unlocks</div>
              <div className="mixer-desc"><Check size={12} /> Mood-to-Mix, Live Remixer, Session Journeys &amp; Brain Dump</div>
              <div className="mixer-desc"><Check size={12} /> Custom AI Ambient Backdrop Artwork</div>
              <div className="mixer-desc"><Check size={12} /> Aurora Prism, Solar Gold &amp; Sakura Dusk Themes</div>
              <div className="mixer-desc"><Check size={12} /> Constellation, Pulse Horizon &amp; Lotus Orb Skins</div>
              <div className="mixer-desc"><Check size={12} /> Unlimited Saved Mixes &amp; Share Codes</div>
            </div>
          )}

          {showByok && (
            <div className="mixer-row" style={{ gap: 8 }}>
              <div className="mixer-label">Optional: Use your own key</div>
              <div className="mixer-desc">Stored locally in your browser only.</div>
              <input className="text-input" placeholder="https://api.openai.com/v1" value={draftUrl} onChange={(e) => setDraftUrl(e.target.value)} />
              <input className="text-input" placeholder="Model (e.g. gpt-4o-mini)" value={draftModel} onChange={(e) => setDraftModel(e.target.value)} />
              <input className="text-input" type="password" placeholder="API key" value={draftKey} onChange={(e) => setDraftKey(e.target.value)} />
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    onSaveByok({ enabled: Boolean(draftKey.trim()), baseURL: draftUrl.trim(), apiKey: draftKey.trim(), model: draftModel.trim() });
                    setShowByok(false);
                  }}
                >
                  Save Key
                </button>
                {byok.enabled && (
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => {
                      setDraftKey("");
                      onSaveByok({ ...byok, enabled: false, apiKey: "" });
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="panel-footer">
          <button type="button" className="btn" onClick={onClose}>Close</button>
          {!isSignedIn && !isUnconfigured && (
            <button type="button" className="btn btn-primary" disabled={busy || loading} onClick={handleSignIn}>
              <Sparkles size={14} />
              <span>{busy ? "Opening…" : "Sign in with publik"}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
