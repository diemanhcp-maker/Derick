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

function toGeminiParts(content) {
  if (typeof content === "string") {
    const text = content.slice(0, 40000);
    return text ? [{ text }] : [];
  }
  if (Array.isArray(content)) {
    const parts = [];
    for (const b of content.slice(0, 8)) {
      if (!b || typeof b !== "object") continue;
      if (b.type === "text" && typeof b.text === "string" && b.text.trim()) {
        parts.push({ text: b.text.slice(0, 40000) });
      } else if (
        (b.type === "image" || b.type === "document") &&
        b.source &&
        b.source.type === "base64" &&
        typeof b.source.data === "string"
      ) {
        const mt = b.source.media_type;
        const ok = b.type === "image" ? IMG_TYPES.includes(mt) : mt === "application/pdf";
        if (ok) {
          parts.push({ inline_data: { mime_type: mt, data: b.source.data } });
        }
      }
    }
    return parts;
  }
  return [];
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

  const contents = body.messages
    .slice(-14)
    .map((m) => ({
      role: m && m.role === "assistant" ? "model" : "user",
      parts: toGeminiParts(m && m.content)
    }))
    .filter((m) => m.parts.length > 0);

  while (contents.length && contents[0].role !== "user") contents.shift();
  if (!contents.length || contents[contents.length - 1].role !== "user") {
    return res.status(400).json({ error: "Invalid conversation" });
  }

  const systemText =
    typeof body.system === "string" && body.system.trim()
      ? body.system.slice(0, 6000)
      : DEFAULT_PROMPT;

  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Missing GEMINI_API_KEY" });
  }

  const payload = {
    system_instruction: { parts: [{ text: systemText }] },
    contents,
    generationConfig: { maxOutputTokens: 2048 }
  };

  if (body.web !== false && process.env.WEB_SEARCH !== "off") {
    payload.tools = [{ google_search: {} }];
  }

  let upstream;
  try {
    upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }
    );
  } catch (e) {
    return res.status(500).json({ error: "Server error" });
  }

  if (!upstream.ok) {
    let detail = "";
    try {
      const errJson = await upstream.json();
      detail = errJson?.error?.message || "";
    } catch (e) {}
    return res.status(502).json({ error: "Upstream error", status: upstream.status, detail });
  }

  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    "Connection": "keep-alive",
    "X-Accel-Buffering": "no"
  });

  const reader = upstream.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;
        const raw = line.slice(6).trim();
        if (!raw || raw === "[DONE]") continue;
        try {
          const parsed = JSON.parse(raw);
          const parts = parsed?.candidates?.[0]?.content?.parts || [];
          for (const part of parts) {
            if (typeof part.text === "string" && part.text.length > 0) {
              const evt = {
                type: "content_block_delta",
                delta: { type: "text_delta", text: part.text }
              };
              res.write(`data: ${JSON.stringify(evt)}\n\n`);
            }
          }
        } catch (e) {}
      }
    }
    res.write(`data: ${JSON.stringify({ type: "message_stop" })}\n\n`);
  } catch (e) {}
  res.end();
}
