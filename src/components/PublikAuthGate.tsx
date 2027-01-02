import { useState } from "react";
import { ExternalLink, RefreshCw, Sparkles } from "lucide-react";
import {
  runInAppPublikEmbed,
  type PublikClientStatus
} from "../lib/publik";

interface PublikAuthGateProps {
  status: PublikClientStatus | null;
  loading: boolean;
  onRefresh: (provision?: boolean) => Promise<PublikClientStatus>;
}

/**
 * Mandatory first-screen Sign in with publik gate.
 * Renders before the player/studio mounts with no dismiss, close, Escape, or "Maybe later" bypass.
 */
export function PublikAuthGate({ status, loading, onRefresh }: PublikAuthGateProps) {
  const [busy, setBusy] = useState(false);
  const [inlineNotice, setInlineNotice] = useState<string | null>(null);
  const [claimFallbackUrl, setClaimFallbackUrl] = useState<string | null>(null);

  const isCheckingInitial = loading && !status && !busy;
  const isUnreachable = status?.state === "unreachable";
  const isUnconfigured = status?.state === "unconfigured";

  const handleSignIn = async () => {
    setBusy(true);
    setInlineNotice(null);
    setClaimFallbackUrl(null);
    try {
      const next = await onRefresh(true);
      if (!next.configured || next.state === "unconfigured") {
        setInlineNotice(
          next.message ||
            "Live Publik sign-in isn't enabled on this server yet. Please try again later."
        );
        return;
      }
      if (next.state === "unreachable") {
        setInlineNotice("publik is not reachable. Check your connection.");
        return;
      }
      if (next.claimed) {
        return;
      }
      if (next.embedUrl) {
        const result = await runInAppPublikEmbed(next.embedUrl);
        if (result === "done") {
          const after = await onRefresh(false);
          if (!after.claimed && after.claimUrl) {
            setClaimFallbackUrl(after.claimUrl);
            setInlineNotice(
              "Finish signing in, then press Check sign-in to enter NeuroFlow."
            );
          }
          return;
        }
      }
      // If embed.js couldn't load (e.g. offline/restricted WebView), offer an explicit link
      // and keep the user on this gate until verification completes.
      if (next.claimUrl) {
        setClaimFallbackUrl(next.claimUrl);
        setInlineNotice(
          "The in-app sign-in window could not load. Complete sign-in below, then return here and press Check sign-in."
        );
      } else {
        setInlineNotice("publik is not reachable. Check your connection.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRetry = async () => {
    setBusy(true);
    setInlineNotice(null);
    try {
      await onRefresh(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="auth-gate-screen"
      role="main"
      aria-label="Sign in with publik"
    >
      <div className="auth-gate-backdrop" aria-hidden="true" />
      <div className="auth-gate-card">
        <div className="auth-gate-brand">
          <span className="auth-gate-logo-dot" aria-hidden="true" />
          <span className="auth-gate-wordmark">NeuroFlow</span>
        </div>

        <h1 className="auth-gate-title">Sign in with publik</h1>
        <p className="auth-gate-subtitle">
          All 48 worlds, sound studio, and features are completely free after you sign in.
        </p>

        {isCheckingInitial ? (
          <div className="auth-gate-status" aria-live="polite">
            <RefreshCw size={15} className="spin-icon" aria-hidden="true" />
            <span>Checking your session…</span>
          </div>
        ) : (
          <>
            {(isUnreachable || inlineNotice === "publik is not reachable. Check your connection.") && (
              <div className="auth-gate-notice auth-gate-notice-warn" role="alert">
                <p>publik is not reachable. Check your connection.</p>
                <button
                  type="button"
                  className="btn auth-gate-secondary-btn"
                  disabled={busy || loading}
                  onClick={() => void handleRetry()}
                >
                  <RefreshCw size={14} aria-hidden="true" />
                  <span>Retry</span>
                </button>
              </div>
            )}

            {isUnconfigured && !isUnreachable && (
              <div className="auth-gate-notice" role="status">
                <p>
                  {inlineNotice ??
                    status?.message ??
                    "Live Publik sign-in isn't enabled on this server yet."}
                </p>
              </div>
            )}

            {!isUnreachable &&
              !isUnconfigured &&
              inlineNotice &&
              inlineNotice !== "publik is not reachable. Check your connection." && (
                <div className="auth-gate-notice" role="status">
                  <p>{inlineNotice}</p>
                </div>
              )}

            <button
              type="button"
              className="btn btn-primary auth-gate-primary-btn"
              disabled={busy || loading}
              onClick={() => void handleSignIn()}
            >
              <Sparkles size={16} aria-hidden="true" />
              <span>{busy ? "Opening sign-in…" : "Sign in with publik"}</span>
            </button>

            {claimFallbackUrl && (
              <div className="auth-gate-fallback-actions">
                <a
                  className="btn auth-gate-secondary-btn"
                  href={claimFallbackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink size={14} aria-hidden="true" />
                  <span>Open sign-in page</span>
                </a>
                <button
                  type="button"
                  className="btn auth-gate-secondary-btn"
                  disabled={busy || loading}
                  onClick={() => void handleRetry()}
                >
                  <RefreshCw size={14} aria-hidden="true" />
                  <span>Check sign-in</span>
                </button>
              </div>
            )}
          </>
        )}

        <p className="auth-gate-footnote">
          Free account · No card required
        </p>
      </div>
    </div>
  );
}
