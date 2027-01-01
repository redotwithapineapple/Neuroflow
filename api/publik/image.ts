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
      message: "Backdrop art is almost ready — configure Publik keys on Vercel to activate."
    });
  }

  const rec = readSessionFromReq(req, cfg.secret);
  if (!rec || !rec.claimed) {
    return res.status(401).json({ error: { message: "Please sign in with Publik first." } });
  }

  const rawPrompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim().slice(0, 320) : "";
  if (!rawPrompt) {
    return res.status(400).json({ error: { message: "Please describe the mood or scene first." } });
  }

  const safePrompt = `Abstract minimalist dark ambient atmospheric background artwork inspired by: ${rawPrompt}. Deep obsidian mood, soft luminous gradients, serene painterly light, ultra-clean wallpaper composition, strictly no text, no letters, no watermark, no logos, no human faces.`;
  const model = process.env.PUBLIK_IMAGE_MODEL || "openai/gpt-image-1";

  try {
    const upstream = await fetch(`${PUBLIK_API_BASE}/images/generations`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${rec.key}`
      },
      body: JSON.stringify({
        model,
        prompt: safePrompt,
        size: "1024x1024",
        n: 1
      })
    });
    const ct = upstream.headers.get("content-type") || "";
    if (!ct.includes("application/json")) {
      return res.status(503).json({ error: { message: "Backdrop generator is busy. Try again soon." } });
    }
    const data = (await upstream.json()) as Record<string, unknown>;
    if (!upstream.ok) {
      return res.status(upstream.status).json(data);
    }
    const items = Array.isArray(data.data) ? data.data : [];
    const first = (items[0] ?? {}) as { b64_json?: string; url?: string };
    const dataUrl = first.b64_json
      ? `data:image/png;base64,${first.b64_json}`
      : first.url || "";
    if (!dataUrl) {
      return res.status(502).json({ error: { message: "No image was returned." } });
    }
    return res.status(200).json({ dataUrl });
  } catch {
    return res.status(503).json({ error: { message: "Could not reach Publik image service." } });
  }
}
