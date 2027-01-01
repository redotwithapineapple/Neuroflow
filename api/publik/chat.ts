import { applyCors, getServerConfig, PUBLIK_API_BASE, readSessionFromReq } from "./_lib.js";

interface ReqLike {
  method?: string;
  body?: Record<string, unknown>;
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
  if (req.method !== "POST") return res.status(405).json({ message: "Method not allowed" });

  const cfg = getServerConfig();
  if (!cfg.configured) {
    return res.status(503).json({
      configured: false,
      message: "Sign-in & AI Studio are almost ready — configure Publik keys on Vercel to activate."
    });
  }

  const rec = readSessionFromReq(req, cfg.secret);
  if (!rec || !rec.claimed) {
    return res.status(401).json({ error: { message: "Please sign in with Publik first." } });
  }

  const body = req.body ?? {};
  const model = body.model === "publik-balanced" ? "publik-balanced" : "publik-fast";
  const messages = Array.isArray(body.messages) ? body.messages.slice(0, 8) : [];
  if (messages.length === 0) {
    return res.status(400).json({ error: { message: "Missing messages payload." } });
  }

  try {
    const upstream = await fetch(`${PUBLIK_API_BASE}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${rec.key}`
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: typeof body.temperature === "number" ? Math.min(1, Math.max(0, body.temperature)) : 0.6
      })
    });
    const ct = upstream.headers.get("content-type") || "";
    if (!ct.includes("application/json")) {
      return res.status(503).json({ error: { message: "Publik is temporarily busy. Please try again." } });
    }
    const data = (await upstream.json()) as Record<string, unknown>;
    if (!upstream.ok) {
      return res.status(upstream.status).json(data);
    }
    const choices = Array.isArray(data.choices) ? data.choices : [];
    const first = (choices[0] ?? {}) as { message?: { content?: string } };
    return res.status(200).json({ content: first.message?.content ?? "" });
  } catch {
    return res.status(503).json({ error: { message: "Could not reach Publik right now." } });
  }
}
