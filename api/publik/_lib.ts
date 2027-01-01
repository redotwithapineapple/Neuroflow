import crypto from "crypto";

export const APP_SLUG = "neuroflow";
export const APP_VERSION = "2.0.0";
export const PUBLIK_ORIGIN = "https://publikhq.com";
export const PUBLIK_API_BASE = `${PUBLIK_ORIGIN}/api/v1`;
const COOKIE_NAME = "nf_publik_session";

export interface SessionRecord {
  userId: string;
  installId: string;
  key: string;
  generation: number;
  claimed: boolean;
  handle: string | null;
  lastTelemetryAt: number;
}

export function getServerConfig() {
  const appToken = (process.env.PUBLIK_APP_TOKEN || "").trim();
  const secret = (process.env.PUBLIK_INSTALL_SECRET || "").trim();
  return {
    configured: Boolean(appToken.startsWith("pat_") && secret.length >= 32),
    appToken,
    secret
  };
}

export function installIdFor(userId: string, secret: string, generation = 0): string {
  const h = crypto.createHmac("sha256", secret).update(`${APP_SLUG}\n${userId}\n${generation}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${"89ab"[parseInt(h[16]!, 16) & 3]}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

function deriveKey(secret: string): Buffer {
  return crypto.createHash("sha256").update(`nf-publik-cookie:${secret}`).digest();
}

export function encryptSession(rec: SessionRecord, secret: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", deriveKey(secret), iv);
  const enc = Buffer.concat([cipher.update(JSON.stringify(rec), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, enc]).toString("base64url");
}

export function decryptSession(token: string, secret: string): SessionRecord | null {
  try {
    const raw = Buffer.from(token, "base64url");
    if (raw.length < 29) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const enc = raw.subarray(28);
    const decipher = crypto.createDecipheriv("aes-256-gcm", deriveKey(secret), iv);
    decipher.setAuthTag(tag);
    const dec = Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8");
    const parsed = JSON.parse(dec) as SessionRecord;
    if (parsed && typeof parsed.key === "string" && typeof parsed.installId === "string") {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      out[k] = decodeURIComponent(v);
    }
  }
  return out;
}

export function readSessionFromReq(req: { headers: Record<string, string | string[] | undefined> }, secret: string): SessionRecord | null {
  const headerVal = req.headers["x-nf-session"];
  if (typeof headerVal === "string" && headerVal.trim()) {
    return decryptSession(headerVal.trim(), secret);
  }
  const cookieHeader = Array.isArray(req.headers.cookie) ? req.headers.cookie.join("; ") : req.headers.cookie;
  const cookies = parseCookies(cookieHeader);
  if (cookies[COOKIE_NAME]) {
    return decryptSession(cookies[COOKIE_NAME], secret);
  }
  return null;
}

export function setSessionCookie(res: { setHeader: (k: string, v: string | string[]) => void }, rec: SessionRecord, secret: string): void {
  const token = encryptSession(rec, secret);
  const secure = process.env.VERCEL_ENV === "production" || process.env.NODE_ENV === "production";
  const sameSite = secure ? "SameSite=None; Secure" : "SameSite=Lax";
  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; ${sameSite}; Max-Age=2592000`
  );
}

export function applyCors(
  req: { headers: Record<string, string | string[] | undefined> },
  res: { setHeader: (k: string, v: string | string[]) => void }
): void {
  const origin = typeof req.headers.origin === "string" ? req.headers.origin : "";
  const allowedEnv = (process.env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  const isAllowed =
    Boolean(origin) &&
    (allowedEnv.includes(origin) ||
      origin === "null" ||
      origin.startsWith("file://") ||
      origin === "capacitor://localhost" ||
      origin === "https://localhost" ||
      origin === "http://localhost" ||
      origin.startsWith("http://localhost:") ||
      origin === "http://127.0.0.1" ||
      origin.startsWith("http://127.0.0.1:") ||
      origin === "https://neuroflow-lilac.vercel.app");

  if (isAllowed) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Access-Control-Allow-Headers", "content-type, authorization, x-nf-session");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Vary", "Origin");
  }
}

export function publikPageUrl(url: unknown, prefix: string): string | null {
  try {
    const u = new URL(String(url));
    return u.origin === PUBLIK_ORIGIN && u.pathname.startsWith(prefix) ? u.href : null;
  } catch {
    return null;
  }
}

export async function provisionInstallOnPublik(appToken: string, installId: string) {
  const res = await fetch(`${PUBLIK_API_BASE}/installs`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    signal: AbortSignal.timeout(20_000),
    body: JSON.stringify({
      app_token: appToken.trim(),
      app_slug: APP_SLUG,
      app_version: APP_VERSION,
      os: "web",
      install_id: installId,
      disclosure_version: 1,
      dialects: ["chat_completions"]
    })
  });
  const body = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  return { ok: res.ok, status: res.status, body };
}

export async function readWalletFromPublik(apiKey: string) {
  const res = await fetch(`${PUBLIK_API_BASE}/wallet`, {
    headers: { authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(15_000)
  });
  const body = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  return {
    ok: res.ok && typeof body?.claim_state === "string",
    status: res.status,
    wallet: body
  };
}

export async function sendTelemetryEvent(rec: SessionRecord, event: "app_opened" | "active_session"): Promise<void> {
  try {
    await fetch(`${PUBLIK_API_BASE}/telemetry`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${rec.key}`
      },
      body: JSON.stringify({
        v: 1,
        app: APP_SLUG,
        install_id: rec.installId,
        event,
        app_version: APP_VERSION,
        os: "web"
      })
    });
  } catch {
    // Non-blocking telemetry
  }
}
