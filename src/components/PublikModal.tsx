import { useState } from "react";
import { Check, ExternalLink, KeyRound, RefreshCw, Sparkles, X } from "lucide-react";
import type { ByokConfig } from "../audio/types";
import { ATMOSPHERE_SCENES, CHIME_VOICES, ORB_STYLES, THEME_PRESETS, UI_SOUND_PACKS } from "../data/themes";
import {
  fetchPublikPlan,
  runInAppPublikEmbed,
  type Publik402Payload,
  type PublikClientStatus
} from "../lib/publik";

interface PublikModalProps {
  open: boolean;
  status: PublikClientStatus | null;
  loading: boolean;
  paywall: Publik402Payload | null;
  byok: ByokConfig;
  onRefresh: (provision?: boolean) => Promise<PublikClientStatus>;
  onOpenAiByok: () => void;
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
  onOpenAiByok,
  onClearPaywall,
  onClose
}: PublikModalProps) {
  const [busy, setBusy] = useState(false);
  const [inlineNotice, setInlineNotice] = useState<string | null>(null);
  const [claimFallbackUrl, setClaimFallbackUrl] = useState<string | null>(null);

  if (!open) return null;

  const isSignedIn = Boolean(status?.claimed);
  const isUnconfigured = status?.state === "unconfigured";
  const memberThemes = THEME_PRESETS.filter((t) => t.memberOnly);
  const memberOrbs = ORB_STYLES.filter((o) => o.memberOnly);
  const memberAtmos = ATMOSPHERE_SCENES.filter((a) => a.memberOnly);
  const memberPacks = UI_SOUND_PACKS.filter((p) => p.memberOnly);
  const memberChimes = CHIME_VOICES.filter((c) => c.memberOnly);

  const handleSignIn = async () => {
    setBusy(true);
    setInlineNotice(null);
    setClaimFallbackUrl(null);
    try {
      const next = await onRefresh(true);
      if (!next.configured || next.state === "unconfigured") {
        setInlineNotice(
          "Live Publik sign-in isn't enabled on this server yet. Add PUBLIK_APP_TOKEN and PUBLIK_INSTALL_SECRET on Vercel — or use a free API key inside AI Studio."
        );
        return;
      }
      if (next.state === "unreachable") {
        setInlineNotice("Publik is not reachable right now. Check your connection and try again.");
        return;
      }
      if (next.claimed) {
        onClose();
        return;
      }
      if (next.embedUrl) {
        const result = await runInAppPublikEmbed(next.embedUrl);
        if (result === "done") {
          await onRefresh(false);
          return;
        }
      }
      // Never auto-redirect to /wallet! If embed.js couldn't load and a real claim_url exists, offer an explicit return link.
      if (next.claimUrl) {
        const sep = next.claimUrl.includes("?") ? "&" : "?";
        setClaimFallbackUrl(`${next.claimUrl}${sep}return_to=${encodeURIComponent(window.location.href)}`);
        setInlineNotice("The in-app sign-in frame could not load. Use the link below to return safely to NeuroFlow.");
      } else {
        setInlineNotice("Sign-in isn't ready on this server yet. Configure Publik env vars on Vercel, or use your own free API key in AI Studio.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleManagePlan = async () => {
    setBusy(true);
    try {
      const fresh = await fetchPublikPlan();
      const inside = paywall?.planEmbedUrl ?? paywall?.embedUrl ?? fresh.insideUrl;
      if (inside) {
        await runInAppPublikEmbed(inside);
        onClearPaywall();
        await onRefresh(false);
        return;
      }
      // Only signed-in Manage Plan / 402 fallback opens /wallet in a new tab
      const fallback = paywall?.topUpUrl ?? fresh.url ?? "https://publikhq.com/wallet";
      window.open(fallback, "_blank", "noopener,noreferrer");
      onClearPaywall();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="backdrop" onClick={onClose}>
      <div
        className="modal-panel"
        style={{ maxWidth: 492 }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Publik Account and Flow Club"
      >
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Sign in with publik</h2>
            <p className="panel-subtitle">Free Member unlocks ($0) &amp; optional zero-key AI Studio</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close account modal">
            <X size={17} />
          </button>
        </div>

        <div className="panel-body">
          <div className="mixer-row" style={{ borderColor: "rgba(52, 211, 153, 0.35)", background: "rgba(16, 185, 129, 0.08)" }}>
            <div className="mixer-desc" style={{ color: "#d1fae5" }}>
              Member unlocks are 100% free — just sign in with a Publik account. No credit card, subscription, or payment required.
            </div>
          </div>

          {paywall && (
            <div className="mixer-row" style={{ borderColor: "rgba(251, 191, 36, 0.45)", gap: 8 }}>
              {paywall.why && (
                <>
                  <div className="mixer-label" style={{ fontSize: 12 }}>Why you may need credit</div>
                  <div className="mixer-desc">{paywall.why}</div>
                </>
              )}
              {paywall.features && paywall.features.length > 0 && (
                <div className="mixer-desc">Powers: {paywall.features.join(", ")}</div>
              )}
              <div className="mixer-label">{paywall.message}</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <button type="button" className="btn btn-primary" disabled={busy} onClick={handleManagePlan}>
                  <Sparkles size={14} />
                  <span>Get a plan</span>
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => { onClose(); onOpenAiByok(); }}>
                  <KeyRound size={13} />
                  <span>Use my own key</span>
                </button>
              </div>
            </div>
          )}

          {(isUnconfigured || inlineNotice) && (
            <div className="mixer-row" style={{ borderColor: "var(--accent-border)", gap: 8 }}>
              <div className="mixer-label">Live sign-in status</div>
              <div className="mixer-desc">
                {inlineNotice ??
                  "Add PUBLIK_APP_TOKEN and PUBLIK_INSTALL_SECRET on Vercel to activate live Publik sign-in. All 48 worlds, the 4-tab Sound Studio, and core themes remain 100% free offline."}
              </div>
              {claimFallbackUrl && (
                <a className="btn" href={claimFallbackUrl} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none" }}>
                  <ExternalLink size={13} />
                  <span>Complete sign-in with return link</span>
                </a>
              )}
              <div>
                <button type="button" className="btn" onClick={() => { onClose(); onOpenAiByok(); }}>
                  <KeyRound size={13} />
                  <span>Use a Free API Key in AI Studio</span>
                </button>
              </div>
            </div>
          )}

          {status?.state === "unreachable" && (
            <div className="mixer-row">
              <div className="mixer-label">publik is not reachable. Check your connection.</div>
              <button type="button" className="btn" onClick={() => void onRefresh(false)}>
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
                  <div className="mixer-desc">All Member perks unlocked ($0) on this device</div>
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
              <button type="button" className="btn" disabled={busy} onClick={handleManagePlan}>
                <ExternalLink size={13} />
                <span>Manage Publik balance / Get a plan</span>
              </button>
            </div>
          ) : (
            <div className="mixer-row" style={{ gap: 7 }}>
              <div className="mixer-label">Free unlocks included with sign-in ($0)</div>
              <div className="mixer-desc"><Check size={12} /> {memberThemes.length} Vivid Themes: {memberThemes.slice(0, 4).map((t) => t.name).join(", ")} &amp; {Math.max(0, memberThemes.length - 4)} more</div>
              <div className="mixer-desc"><Check size={12} /> {memberOrbs.length} Orb Skins: {memberOrbs.map((o) => o.name).join(", ")}</div>
              <div className="mixer-desc"><Check size={12} /> {memberAtmos.length} Atmospheres: {memberAtmos.map((a) => a.name).join(", ")}</div>
              <div className="mixer-desc"><Check size={12} /> {memberPacks.length} Sound Packs &amp; {memberChimes.length} Chimes: {memberPacks.map((p) => p.name).join(", ")} + {memberChimes.slice(0, 2).map((c) => c.name).join(", ")} &amp; more</div>
              <div className="mixer-desc"><Check size={12} /> Unlimited Saved Mixes &amp; Share Codes</div>
              <div className="mixer-desc"><Check size={12} /> Mood-to-Mix, Live Remixer, Session Journeys &amp; Brain Dump</div>
              <div className="mixer-desc"><Check size={12} /> Custom AI Ambient Backdrop Artwork</div>
              {byok.enabled && (
                <div className="mixer-desc" style={{ color: "var(--accent-2)", marginTop: 4 }}>
                  You also have a custom API key active in AI Studio.
                </div>
              )}
            </div>
          )}
        </div>

        <div className="panel-footer">
          <button type="button" className="btn" onClick={onClose}>Close</button>
          {!isSignedIn && (
            <button type="button" className="btn btn-primary" disabled={busy || loading} onClick={() => void handleSignIn()}>
              <Sparkles size={14} />
              <span>{busy ? "Checking…" : "Sign in with publik"}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
