import { applyCors, getServerConfig, publikPageUrl, readSessionFromReq, readWalletFromPublik } from "./_lib.js";

interface ReqLike {
  method?: string;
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

  const cfg = getServerConfig();
  if (!cfg.configured) {
    return res.status(200).json({ configured: false, claimed: false, handle: null });
  }

  const rec = readSessionFromReq(req, cfg.secret);
  if (!rec) {
    return res.status(401).json({ configured: true, claimed: false, handle: null });
  }

  const wRes = await readWalletFromPublik(rec.key);
  if (!wRes.ok || !wRes.wallet) {
    return res.status(503).json({ configured: true, claimed: rec.claimed, handle: rec.handle });
  }

  const w = wRes.wallet;
  const account = (w.account && typeof w.account === "object" ? w.account : {}) as Record<string, unknown>;
  const plan = (w.plan && typeof w.plan === "object" ? w.plan : {}) as Record<string, unknown>;

  return res.status(200).json({
    configured: true,
    claimed: w.claim_state === "claimed",
    handle: typeof account.handle === "string" ? account.handle : null,
    hasPlan:
      (typeof plan.kind === "string" && plan.kind !== "none") ||
      (typeof w.prepaid_remaining_percent === "number" && w.prepaid_remaining_percent > 0),
    remainingPercent: typeof w.remaining_percent === "number" ? w.remaining_percent : null,
    prepaidRemainingPercent:
      typeof w.prepaid_remaining_percent === "number" ? w.prepaid_remaining_percent : null,
    resetsAt: typeof w.resets_at === "string" ? w.resets_at : null,
    planEmbedUrl: publikPageUrl(w.plan_embed_url, "/embed/plan/")
  });
}
