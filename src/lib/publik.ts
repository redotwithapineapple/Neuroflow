import type { ByokConfig, ByokProviderPreset } from "../audio/types";

export const APP_SLUG = "neuroflow";
export const APP_VERSION = "2.0.1";
export const USES_AI = true;

const ORIGIN = "https://publikhq.com";
export const DEFAULT_BASE_URL = `${ORIGIN}/api/v1`;
const SESSION_FLAG_KEY = "nf_publik_has_session";
const NATIVE_SESSION_TOKEN_KEY = "nf_publik_session_token";

// Configurable API base URL for Electron / Capacitor builds pointing at the deployed Vercel backend
export function getApiBaseUrl(): string {
  const envBase = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_API_BASE_URL;
  if (typeof envBase === "string" && envBase.trim()) {
    return envBase.trim().replace(/\/+$/, "");
  }
  return "";
}

export async function provisionInstall(appToken: string, installId: string) {
  return fetch(`${ORIGIN}/api/v1/installs`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      app_token: appToken,
      app_slug: APP_SLUG,
      app_version: APP_VERSION,
      os: "web",
      install_id: installId
    })
  });
}

export async function sendTelemetry(key: string, installId: string) {
  return fetch(`${ORIGIN}/api/v1/telemetry`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${key}`
    },
    body: JSON.stringify({
      v: 1,
      app: APP_SLUG,
      install_id: installId,
      event: "app_opened",
      app_version: APP_VERSION,
      os: "web"
    })
  });
}

// ==================== PROTECTED BUG REPORT CONTRACT (DO NOT BREAK) ====================
export const BUG_REPORT_ENDPOINT = "https://publikhq.com/api/report";
export const BUG_REPORT_LABEL = "Report a Bug";

export function getBugReportUrl(details = ""): string {
  const url = new URL(BUG_REPORT_ENDPOINT);
  url.searchParams.set("app", APP_SLUG);
  if (details.trim()) {
    url.searchParams.set("details", details.trim());
  }
  return url.toString();
}

export function reportBug(details = ""): void {
  const target = getBugReportUrl(details);
  window.open(target, "_blank", "noopener,noreferrer");
}

// ==================== FREE BYOK PROVIDER PRESETS ====================
export interface ByokPresetDef {
  id: ByokProviderPreset;
  label: string;
  baseURL: string;
  defaultModel: string;
  hint: string;
}

export const BYOK_PRESETS: ByokPresetDef[] = [
  {
    id: "gemini",
    label: "Google AI Studio",
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai",
    defaultModel: "gemini-2.5-flash",
    hint: "Free tier key at aistudio.google.com/apikey"
  },
  {
    id: "groq",
    label: "Groq",
    baseURL: "https://api.groq.com/openai/v1",
    defaultModel: "llama-3.3-70b-versatile",
    hint: "Fast free tier key at console.groq.com"
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    baseURL: "https://openrouter.ai/api/v1",
    defaultModel: "meta-llama/llama-3.3-70b-instruct:free",
    hint: "Supports :free models at openrouter.ai/keys"
  },
  {
    id: "custom",
    label: "Custom",
    baseURL: "https://api.openai.com/v1",
    defaultModel: "gpt-4o-mini",
    hint: "Any OpenAI-compatible chat endpoint"
  }
];

export function normalizeChatEndpoint(baseURL: string): string {
  const cleaned = baseURL.trim().replace(/\/+$/, "");
  if (cleaned.endsWith("/chat/completions")) return cleaned;
  return `${cleaned}/chat/completions`;
}

// ==================== CLIENT SESSION & AI HELPERS ====================
export type PublikStateKind =
  | "signed_out"
  | "unconfigured"
  | "unreachable"
  | "sign_in"
  | "claimed";

export interface PublikClientStatus {
  configured: boolean;
  state: PublikStateKind;
  claimed: boolean;
  handle: string | null;
  hasPlan: boolean;
  remainingPercent: number | null;
  prepaidRemainingPercent: number | null;
  resetsAt: string | null;
  embedUrl: string | null;
  claimUrl: string | null;
  planEmbedUrl: string | null;
  topUpUrl: string | null;
  message?: string;
}

export interface Publik402Payload {
  status: 402;
  message: string;
  why: string | null;
  features: string[] | null;
  planEmbedUrl: string | null;
  embedUrl: string | null;
  topUpUrl: string | null;
}

export interface PublikCallResult<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
  paywall?: Publik402Payload;
  unconfigured?: boolean;
}

export function hasStoredPublikSessionFlag(): boolean {
  try {
    return typeof window !== "undefined" && window.localStorage.getItem(SESSION_FLAG_KEY) === "1";
  } catch {
    return false;
  }
}

export function setStoredPublikSessionFlag(active: boolean): void {
  try {
    if (typeof window === "undefined") return;
    if (active) window.localStorage.setItem(SESSION_FLAG_KEY, "1");
    else window.localStorage.removeItem(SESSION_FLAG_KEY);
  } catch {
    // Ignore
  }
}

declare global {
  interface Window {
    Publik?: {
      signIn: (opts: { embedUrl: string }) => Promise<unknown>;
    };
  }
}

let embedScriptPromise: Promise<boolean> | null = null;

export function loadPublikEmbedScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Publik) return Promise.resolve(true);
  if (embedScriptPromise) return embedScriptPromise;

  embedScriptPromise = new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = `${ORIGIN}/embed.js`;
    script.async = true;
    script.onload = () => resolve(Boolean(window.Publik));
    script.onerror = () => {
      embedScriptPromise = null;
      resolve(false);
    };
    document.head.appendChild(script);
  });
  return embedScriptPromise;
}

/**
 * In-app embed flow ONLY. Never navigates the page to /wallet!
 */
export async function runInAppPublikEmbed(embedUrl: string): Promise<"done" | "embed_failed"> {
  if (!embedUrl.startsWith(`${ORIGIN}/embed/`)) return "embed_failed";
  const loaded = await loadPublikEmbedScript();
  if (loaded && window.Publik) {
    await window.Publik.signIn({ embedUrl }).catch(() => null);
    return "done";
  }
  return "embed_failed";
}

export function isCrossOriginApi(): boolean {
  return Boolean(getApiBaseUrl());
}

function getStoredNativeSessionToken(): string | null {
  if (!isCrossOriginApi()) return null;
  try {
    return typeof window !== "undefined" ? window.localStorage.getItem(NATIVE_SESSION_TOKEN_KEY) : null;
  } catch {
    return null;
  }
}

function setStoredNativeSessionToken(token: string | null): void {
  if (!isCrossOriginApi()) return;
  try {
    if (typeof window === "undefined") return;
    if (token) window.localStorage.setItem(NATIVE_SESSION_TOKEN_KEY, token);
    else window.localStorage.removeItem(NATIVE_SESSION_TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

function buildPublikHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { ...(extra ?? {}) };
  const nativeToken = getStoredNativeSessionToken();
  if (nativeToken) {
    headers["x-nf-session"] = nativeToken;
  }
  return headers;
}

export function defaultUnreachableStatus(): PublikClientStatus {
  return {
    configured: true,
    state: "unreachable",
    claimed: false,
    handle: null,
    hasPlan: false,
    remainingPercent: null,
    prepaidRemainingPercent: null,
    resetsAt: null,
    embedUrl: null,
    claimUrl: null,
    planEmbedUrl: null,
    topUpUrl: null,
    message: "publik is not reachable. Check your connection."
  };
}

export function defaultUnconfiguredStatus(): PublikClientStatus {
  return {
    configured: false,
    state: "unconfigured",
    claimed: false,
    handle: null,
    hasPlan: false,
    remainingPercent: null,
    prepaidRemainingPercent: null,
    resetsAt: null,
    embedUrl: null,
    claimUrl: null,
    planEmbedUrl: null,
    topUpUrl: null,
    message:
      "Live Publik sign-in isn't enabled on this server yet. Add PUBLIK_APP_TOKEN and PUBLIK_INSTALL_SECRET on Vercel to turn it on — or use a free BYO key in AI Studio right now."
  };
}

export async function fetchPublikStatus(provision = false): Promise<PublikClientStatus> {
  try {
    const base = getApiBaseUrl();
    const res = await fetch(`${base}/api/publik/status${provision ? "?provision=1" : ""}`, {
      method: provision ? "POST" : "GET",
      credentials: "include",
      headers: buildPublikHeaders({ accept: "application/json" })
    });
    const ct = res.headers.get("content-type") || "";
    if (!ct.includes("application/json")) {
      return defaultUnconfiguredStatus();
    }
    const body = (await res.json()) as PublikClientStatus & { sessionToken?: string };
    if (typeof body.sessionToken === "string" && body.sessionToken) {
      setStoredNativeSessionToken(body.sessionToken);
    } else if (body.state === "signed_out") {
      setStoredNativeSessionToken(null);
      setStoredPublikSessionFlag(false);
    }
    if (body.claimed) setStoredPublikSessionFlag(true);
    return body;
  } catch {
    return defaultUnreachableStatus();
  }
}

export async function fetchPublikPlan(): Promise<{
  insideUrl: string | null;
  url: string | null;
  configured: boolean;
}> {
  try {
    const base = getApiBaseUrl();
    const res = await fetch(`${base}/api/publik/plan`, {
      credentials: "include",
      headers: buildPublikHeaders({ accept: "application/json" })
    });
    const ct = res.headers.get("content-type") || "";
    if (!ct.includes("application/json")) return { insideUrl: null, url: null, configured: false };
    return (await res.json()) as { insideUrl: string | null; url: string | null; configured: boolean };
  } catch {
    return { insideUrl: null, url: null, configured: false };
  }
}

export async function testByokConnection(byok: ByokConfig): Promise<{ ok: boolean; message: string }> {
  if (!byok.apiKey.trim()) return { ok: false, message: "Enter an API key first." };
  if (!byok.baseURL.trim().startsWith("https://")) {
    return { ok: false, message: "Base URL must start with https://" };
  }
  try {
    const endpoint = normalizeChatEndpoint(byok.baseURL);
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${byok.apiKey.trim()}`
      },
      body: JSON.stringify({
        model: byok.model.trim() || "gemini-2.5-flash",
        messages: [{ role: "user", content: "Reply with the word OK only." }],
        max_tokens: 12,
        temperature: 0
      })
    });
    const json = (await res.json().catch(() => null)) as {
      choices?: Array<{ message?: { content?: string } }>;
      error?: { message?: string };
    } | null;
    if (!res.ok) {
      return {
        ok: false,
        message: json?.error?.message ?? `Provider returned HTTP ${res.status}`
      };
    }
    const text = json?.choices?.[0]?.message?.content?.trim() ?? "";
    return {
      ok: true,
      message: `Connected (${byok.model || "model"}): ${text || "OK"}`
    };
  } catch {
    return { ok: false, message: "Could not reach provider (check URL, key, or CORS)." };
  }
}

export async function callPublikChat(payload: {
  model: "publik-fast" | "publik-balanced";
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>;
  temperature?: number;
  byok?: Pick<ByokConfig, "baseURL" | "apiKey" | "model"> | null;
}): Promise<PublikCallResult<string>> {
  // Browser-direct BYO key path — key never touches any NeuroFlow server
  if (payload.byok?.apiKey) {
    try {
      const target = normalizeChatEndpoint(payload.byok.baseURL);
      const res = await fetch(target, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${payload.byok.apiKey.trim()}`
        },
        body: JSON.stringify({
          model: payload.byok.model.trim() || "gemini-2.5-flash",
          messages: payload.messages,
          temperature: payload.temperature ?? 0.65
        })
      });
      const json = (await res.json().catch(() => null)) as {
        choices?: Array<{ message?: { content?: string } }>;
        error?: { message?: string };
      } | null;
      if (!res.ok) {
        return {
          ok: false,
          status: res.status,
          error: json?.error?.message ?? `Provider returned ${res.status}`
        };
      }
      return { ok: true, status: 200, data: json?.choices?.[0]?.message?.content ?? "" };
    } catch {
      return { ok: false, status: 0, error: "Could not reach your custom AI provider." };
    }
  }

  try {
    const base = getApiBaseUrl();
    const res = await fetch(`${base}/api/publik/chat`, {
      method: "POST",
      credentials: "include",
      headers: buildPublikHeaders({ "content-type": "application/json" }),
      body: JSON.stringify({
        model: payload.model,
        messages: payload.messages,
        temperature: payload.temperature ?? 0.65
      })
    });
    const ct = res.headers.get("content-type") || "";
    if (!ct.includes("application/json")) {
      return {
        ok: false,
        status: res.status,
        unconfigured: true,
        error: "Publik server keys aren't set yet — switch to Use Your Own Key for free."
      };
    }
    const body = (await res.json()) as Record<string, unknown>;
    if (res.status === 503 && body.configured === false) {
      return { ok: false, status: 503, unconfigured: true, error: String(body.message ?? "Publik keys are not configured yet.") };
    }
    if (res.status === 402) {
      const err = (body.error ?? {}) as Record<string, unknown>;
      return {
        ok: false,
        status: 402,
        paywall: {
          status: 402,
          message: String(err.message ?? "Your Publik plan balance is empty."),
          why: typeof err.why === "string" ? err.why : null,
          features: Array.isArray(err.features) ? err.features.map(String) : null,
          planEmbedUrl: typeof err.plan_embed_url === "string" ? err.plan_embed_url : null,
          embedUrl: typeof err.embed_url === "string" ? err.embed_url : null,
          topUpUrl: typeof err.top_up_url === "string" ? err.top_up_url : null
        }
      };
    }
    if (!res.ok) {
      const err = (body.error ?? {}) as Record<string, unknown>;
      return { ok: false, status: res.status, error: String(err.message ?? body.message ?? `Request failed (${res.status})`) };
    }
    return { ok: true, status: 200, data: String(body.content ?? "") };
  } catch {
    return { ok: false, status: 0, error: "Could not reach AI Studio. Check your connection." };
  }
}

export async function callPublikImage(prompt: string): Promise<PublikCallResult<string>> {
  try {
    const base = getApiBaseUrl();
    const res = await fetch(`${base}/api/publik/image`, {
      method: "POST",
      credentials: "include",
      headers: buildPublikHeaders({ "content-type": "application/json" }),
      body: JSON.stringify({ prompt })
    });
    const ct = res.headers.get("content-type") || "";
    if (!ct.includes("application/json")) {
      return { ok: false, status: res.status, unconfigured: true, error: "AI image generation needs Publik server keys — or use Free Procedural Backdrop below." };
    }
    const body = (await res.json()) as Record<string, unknown>;
    if (res.status === 503 && body.configured === false) {
      return { ok: false, status: 503, unconfigured: true, error: String(body.message ?? "Publik keys are not configured yet.") };
    }
    if (res.status === 402) {
      const err = (body.error ?? {}) as Record<string, unknown>;
      return {
        ok: false,
        status: 402,
        paywall: {
          status: 402,
          message: String(err.message ?? "Your Publik plan balance is empty."),
          why: typeof err.why === "string" ? err.why : null,
          features: Array.isArray(err.features) ? err.features.map(String) : null,
          planEmbedUrl: typeof err.plan_embed_url === "string" ? err.plan_embed_url : null,
          embedUrl: typeof err.embed_url === "string" ? err.embed_url : null,
          topUpUrl: typeof err.top_up_url === "string" ? err.top_up_url : null
        }
      };
    }
    if (!res.ok) {
      const err = (body.error ?? {}) as Record<string, unknown>;
      return { ok: false, status: res.status, error: String(err.message ?? body.message ?? `Image generation failed (${res.status})`) };
    }
    return { ok: true, status: 200, data: String(body.dataUrl ?? "") };
  } catch {
    return { ok: false, status: 0, error: "Could not reach Backdrop Studio. Check your connection." };
  }
}
