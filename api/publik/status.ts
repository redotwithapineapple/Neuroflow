import crypto from "crypto";
import {
  applyCors,
  encryptSession,
  getServerConfig,
  installIdFor,
  provisionInstallOnPublik,
  publikPageUrl,
  readSessionFromReq,
  readWalletFromPublik,
  sendTelemetryEvent,
  setSessionCookie,
  type SessionRecord
} from "./_lib.js";

interface ReqLike {
  method?: string;
  url?: string;
  headers: Record<string, string | string[] | undefined>;
}

interface ResLike {
  status: (code: number) => ResLike;
  json: (body: unknown) => void;
  setHeader: (k: string, v: string | string[]) => void;
  end: () => void;
}

export default async function handler(req: ReqLike, res: ResLike) {
  applyCors(req, res);
  if (req.method === "OPTIONS") return res.status(204).end();

  const origin = typeof req.headers.origin === "string" ? req.headers.origin : "";
  const isCrossOriginNative = Boolean(origin && origin !== "https://neuroflow-lilac.vercel.app");

  const cfg = getServerConfig();
  if (!cfg.configured) {
    return res.status(200).json({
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
      message: "Sign-in & AI Studio are almost ready — add PUBLIK_APP_TOKEN and PUBLIK_INSTALL_SECRET on Vercel."
    });
  }

  let rec: SessionRecord | null = readSessionFromReq(req, cfg.secret);
  const shouldProvision = req.method === "POST" || (req.url || "").includes("provision=1");

  if (!rec && shouldProvision) {
    const userId = crypto.randomUUID();
    const installId = installIdFor(userId, cfg.secret, 0);
    const inst = await provisionInstallOnPublik(cfg.appToken, installId);
    const key = typeof inst.body?.key === "string" ? inst.body.key : "";
    if (!inst.ok || !key) {
      const upstreamErrObj =
        inst.body?.error && typeof inst.body.error === "object"
          ? (inst.body.error as Record<string, unknown>)
          : null;
      const upstreamType = typeof upstreamErrObj?.type === "string" ? upstreamErrObj.type : null;
      const upstreamMessage = typeof upstreamErrObj?.message === "string" ? upstreamErrObj.message : null;
      return res.status(503).json({
        configured: true,
        state: "unreachable",
        claimed: false,
        upstreamStatus: inst.status,
        upstreamError: upstreamType,
        message: upstreamMessage || "Publik is not reachable right now. Please try again."
      });
    }
    rec = {
      userId,
      installId,
      key,
      generation: 0,
      claimed: false,
      handle: null,
      lastTelemetryAt: 0
    };
    setSessionCookie(res, rec, cfg.secret);
  }

  if (!rec) {
    return res.status(200).json({
      configured: true,
      state: "signed_out",
      claimed: false,
      handle: null,
      hasPlan: false,
      remainingPercent: null,
      prepaidRemainingPercent: null,
      resetsAt: null,
      embedUrl: null,
      claimUrl: null,
      planEmbedUrl: null,
      topUpUrl: null
    });
  }

  const wRes = await readWalletFromPublik(rec.key);
  if (!wRes.ok || !wRes.wallet) {
    return res.status(200).json({
      configured: true,
      state: "unreachable",
      claimed: rec.claimed,
      handle: rec.handle,
      hasPlan: false,
      remainingPercent: null,
      prepaidRemainingPercent: null,
      resetsAt: null,
      embedUrl: null,
      claimUrl: null,
      planEmbedUrl: null,
      topUpUrl: null,
      ...(isCrossOriginNative ? { sessionToken: encryptSession(rec, cfg.secret) } : {}),
      message: "Publik is not reachable. Check your connection."
    });
  }

  const w = wRes.wallet;
  const claimed = w.claim_state === "claimed";
  const account = (w.account && typeof w.account === "object" ? w.account : {}) as Record<string, unknown>;
  const handle = typeof account.handle === "string" ? account.handle : rec.handle;
  const plan = (w.plan && typeof w.plan === "object" ? w.plan : {}) as Record<string, unknown>;
  const hasPlan = (typeof plan.kind === "string" && plan.kind !== "none") ||
    (typeof w.prepaid_remaining_percent === "number" && w.prepaid_remaining_percent > 0);

  const now = Date.now();
  if (claimed && now - rec.lastTelemetryAt > 30 * 60 * 1000) {
    const evt = rec.lastTelemetryAt === 0 ? "app_opened" : "active_session";
    rec.lastTelemetryAt = now;
    void sendTelemetryEvent(rec, evt);
  }
  rec.claimed = claimed;
  rec.handle = handle;
  setSessionCookie(res, rec, cfg.secret);

  const embedUrl = publikPageUrl(w.embed_url, "/embed/claim/") ??
    (typeof w.claim_url === "string" ? publikPageUrl(w.claim_url.replace("/claim/", "/embed/claim/"), "/embed/claim/") : null);
  const planEmbedUrl = publikPageUrl(w.plan_embed_url, "/embed/plan/");

  return res.status(200).json({
    configured: true,
    state: claimed ? "claimed" : "sign_in",
    claimed,
    handle,
    hasPlan,
    remainingPercent: typeof w.remaining_percent === "number" ? w.remaining_percent : null,
    prepaidRemainingPercent: typeof w.prepaid_remaining_percent === "number" ? w.prepaid_remaining_percent : null,
    resetsAt: typeof w.resets_at === "string" ? w.resets_at : null,
    embedUrl,
    claimUrl: typeof w.claim_url === "string" ? w.claim_url : null,
    planEmbedUrl,
    topUpUrl: typeof w.top_up_url === "string" ? w.top_up_url : null,
    ...(isCrossOriginNative ? { sessionToken: encryptSession(rec, cfg.secret) } : {})
  });
}
