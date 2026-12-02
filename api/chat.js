export const config = { maxDuration: 60 };

const DEFAULT_PROMPT = "You are a helpful, friendly AI assistant. Reply in the language the user writes in.";

const hits = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_HITS = 20;
function tooMany(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > MAX_HITS;
}

const IMG_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

function cleanBlock(b) {
  if (!b || typeof b !== "object") return null;
  if (b.type === "text" && typeof b.text === "string") {
    return { type: "text", text: b.text.slice(0, 40000) };
  }
  if ((b.type === "image" || b.type === "document") && b.source && b.source.type === "base64" && typeof b.source.data === "string") {
    const mt = b.source.media_type;
    const ok = b.type === "image" ? IMG_TYPES.includes(mt) : mt === "application/pdf";
    if (!ok) return null;
    return { type: b.type, source: { type: "base64", media_type: mt, data: b.source.data } };
  }
  return null;
}

function cleanContent(c) {
  if (typeof c === "string") return c.slice(0, 40000);
  if (Array.isArray(c)) {
    const out = c.map(cleanBlock).filter(Boolean).slice(0, 8);
    return out.length ? out : "";
  }
  return "";
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const ip = (req.headers["x-forwarded-for"] || "unknown").split(",")[0].trim();
  if (tooMany(ip)) {
    return res.status(429).json({ error: "Bạn gửi hơi nhiều, hãy thử lại sau ít phút." });
  }

  const body = req.body || {};
  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return res.status(400).json({ error: "Missing messages" });
  }

  let messages = body.messages
    .slice(-14)
    .map((m) => ({ role: m && m.role === "assistant" ? "assistant" : "user", content: cleanContent(m && m.content) }))
    .filter((m) => m.content !== "");
  while (messages.length && messages[0].role !== "user") messages.shift();
  if (!messages.length || messages[messages.length - 1].role !== "user") {
    return res.status(400).json({ error: "Invalid conversation" });
  }

  const payload = {
    model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-5",
    max_tokens: 1500,
    system: (typeof body.system === "string" && body.system.trim() ? body.system.slice(0, 6000) : DEFAULT_PROMPT),
    messages,
    stream: true
  };
  if (body.web !== false && process.env.WEB_SEARCH !== "off") {
    payload.tools = [{ type: "web_search_20250305", name: "web_search", max_uses: 3 }];
  }

  let upstream;
  try {
    upstream = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify(payload)
    });
  } catch (e) {
    return res.status(500).json({ error: "Server error" });
  }

  if (!upstream.ok) {
    let detail = "";
    try { detail = (await upstream.json()).error.message; } catch (e) {}
    return res.status(502).json({ error: "Upstream error", status: upstream.status, detail });
  }

  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    "Connection": "keep-alive",
    "X-Accel-Buffering": "no"
  });
  try {
    for await (const chunk of upstream.body) res.write(chunk);
  } catch (e) {}
  res.end();
}
