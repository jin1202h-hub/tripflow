const http = require("node:http");

const PORT = Number(process.env.PORT || 10000);
const ALLOWED_ORIGINS = new Set(
  (process.env.ALLOWED_ORIGINS || process.env.ALLOWED_ORIGIN || "https://jin1202h-hub.github.io")
    .split(",").map(x => x.trim()).filter(Boolean)
);
const API_URL = process.env.AI_API_URL;
const API_KEY = process.env.AI_API_KEY;
const MODEL = process.env.AI_MODEL;
const MAX_BODY = 24000;
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 20;
const hits = new Map();

function send(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}
function allowOrigin(req, res) {
  const origin = req.headers.origin || "";
  res.setHeader("Vary", "Origin");
  if (ALLOWED_ORIGINS.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  }
  return ALLOWED_ORIGINS.has(origin);
}
function rateLimited(req) {
  const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown").split(",")[0].trim();
  const now = Date.now();
  const old = hits.get(ip) || [];
  const recent = old.filter(t => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > MAX_REQUESTS;
}
function parseAssistantContent(content) {
  const raw = String(content || "").trim();
  try {
    const parsed = JSON.parse(raw.replace(/^\u0060\u0060\u0060json\s*/i, "").replace(/\u0060\u0060\u0060$/, ""));
    return {
      reply: String(parsed.reply || parsed.message || raw),
      itinerary: Array.isArray(parsed.itinerary) ? parsed.itinerary.slice(0, 30).map(item => ({
        date: String(item.date || ""),
        time: String(item.time || ""),
        place: String(item.place || item.title || "일정"),
        note: String(item.note || item.description || ""),
        type: String(item.type || "여행")
      })) : []
    };
  } catch {
    return { reply: raw || "AI 응답을 받지 못했습니다.", itinerary: [] };
  }
}

const server = http.createServer(async (req, res) => {
  const originAllowed = allowOrigin(req, res);
  if (req.method === "OPTIONS") {
    if (!originAllowed) return send(res, 403, { error: "Origin not allowed" });
    res.writeHead(204); return res.end();
  }
  if (req.url === "/health" && req.method === "GET") {
    return send(res, 200, {
      ok: true,
      providerConfigured: Boolean(API_URL && API_KEY && MODEL),
      modelConfigured: Boolean(MODEL)
    });
  }
  if (req.url !== "/api/chat" || req.method !== "POST") return send(res, 404, { error: "Not found" });
  if (!originAllowed) return send(res, 403, { error: "Origin not allowed" });
  if (rateLimited(req)) return send(res, 429, { error: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요." });
  if (!API_URL || !API_KEY || !MODEL) return send(res, 503, { error: "AI 제공자 설정이 완료되지 않았습니다. 서버 환경변수를 확인하세요." });

  let raw = "";
  try {
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > MAX_BODY) return send(res, 413, { error: "Request too large" });
    }
    const body = JSON.parse(raw || "{}");
    const message = String(body.message || "").trim().slice(0, 6000);
    const history = Array.isArray(body.history) ? body.history.slice(-12).map(x => ({
      role: x.role === "assistant" ? "assistant" : "user",
      content: String(x.content || "").slice(0, 3000)
    })) : [];
    if (!message) return send(res, 400, { error: "Message required" });

    const system = [
      "You are TRIPFLOW AI TRAVEL ASSISTANT. Respond in Korean unless asked otherwise.",
      "Never invent live flight/hotel prices, availability, promotions, visa rules, opening hours, or official facts.",
      "Mark estimates clearly and direct users to official sources for confirmation. Never claim a booking was made.",
      "Return ONLY valid JSON with this schema: { \"reply\": \"Korean answer\", \"itinerary\": [] }.",
      "When the user asks for a trip plan and enough information exists, itinerary may contain objects with date (YYYY-MM-DD or blank), time, place, note, and type.",
      "Do not include itinerary items unless they are a useful draft. Do not put markdown fences around the JSON."
    ].join(" ");
    const upstream = await fetch(API_URL, {
      method: "POST",
      headers: { "Authorization": "Bearer " + API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: "system", content: system }, ...history, { role: "user", content: message }],
        temperature: 0.4,
        response_format: { type: "json_object" }
      }),
      signal: AbortSignal.timeout(45000)
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return send(res, 502, { error: data.error?.message || "AI provider error " + upstream.status });
    return send(res, 200, parseAssistantContent(data.choices?.[0]?.message?.content));
  } catch (err) {
    if (err instanceof SyntaxError) return send(res, 400, { error: "Invalid JSON" });
    return send(res, 502, { error: err.message || "AI request failed" });
  }
});

server.listen(PORT, "0.0.0.0", () => console.log("TRIPFLOW AI proxy listening on " + PORT));
