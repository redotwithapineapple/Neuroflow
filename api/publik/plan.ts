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
    return res.status(200).json({ configured: false, insideUrl: null, url: null });
  }

  const rec = readSessionFromReq(req, cfg.secret);
  if (!rec) {
    return res.status(200).json({ configured: true, insideUrl: null, url: null });
  }

  const wRes = await readWalletFromPublik(rec.key);
  if (!wRes.ok || !wRes.wallet) {
    return res.status(503).json({ configured: true, insideUrl: null, url: null });
  }

  const w = wRes.wallet;
  const insideUrl = publikPageUrl(w.plan_embed_url, "/embed/plan/") ?? publikPageUrl(w.embed_url, "/embed/claim/");
  const url = typeof w.top_up_url === "string" ? w.top_up_url : null;
  return res.status(200).json({ configured: true, insideUrl, url });
}
