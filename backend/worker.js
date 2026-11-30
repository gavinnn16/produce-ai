/*  PRODUCE AI backend — Cloudflare Worker.
 *  GET  /api/health          GET /api/fruit[/:name]     GET /api/nutrition[/:name]
 *  GET  /api/recalls         GET /api/updates
 *  POST /api/assistant       POST /api/food-assessment
 *  Secrets (GEMINI_API_KEY, USDA_API_KEY, NCBI_API_KEY) live only in Worker secrets, never in the frontend or the repo. */
import { HttpError, json, corsPolicy, preflightHeaders, readJson, rateLimit, fruitKeyParam, cleanText, isoDate, SUPPORTED_FRUITS } from "./lib/util.js";
import { getNutrition } from "./lib/usda.js";
import { getRecalls } from "./lib/recalls.js";
import { getResearch } from "./lib/pubmed.js";
import { validateAssistantBody, assistantReply, parseImage, photoObservations } from "./lib/gemini.js";
import FRUITS from "../data/fruits.js";
import NUTR from "../data/nutrition-fallback.js";
import PRED from "../js/predictions.js";
import ASSESS from "../js/assessment.js";

export const VERSION = "3.0.0";
const DAY = /^\d{4}-\d{2}-\d{2}$/;

function nutritionLine(fruitKey, live) {
  if (!fruitKey) return "";
  const v = live ? live.values : NUTR.values[fruitKey], o = NUTR.NUTRIENTS.filter(n => v[n.key] != null).map(n => `${n.label} ${v[n.key]} ${n.unit}`).join(", ");
  return `NUTRITION per 100 g edible portion (${live ? `USDA FoodData Central ${live.dataType}, FDC ID ${live.fdcId}` : "approximate static reference values — live lookup unavailable"}): ${o}.`;
}
async function groundedNutrition(fruitKey, env) {
  if (!fruitKey) return "";
  try { return nutritionLine(fruitKey, await getNutrition(fruitKey, env)); } catch { return nutritionLine(fruitKey, null); }
}

async function route(request, env, url) {
  const path = url.pathname.replace(/\/+$/, "") || "/", m = request.method;
  const seg = path.split("/").filter(Boolean);                       // ["api", "fruit", "apple"]
  if (seg[0] !== "api") throw new HttpError(404, "NOT_FOUND", "Unknown endpoint. See backend/README.md for the API.");
  const ep = seg[1], arg = seg[2];

  if (ep === "health" && m === "GET" && !arg) {
    return { body: { status: "ok", version: VERSION, time: new Date().toISOString(),
      services: { assistant: { configured: !!env.GEMINI_API_KEY, model: env.GEMINI_API_KEY ? (env.GEMINI_MODEL || "gemini-3.8-flash") : null },
        nutrition: { provider: "USDA FoodData Central", apiKey: env.USDA_API_KEY ? "configured" : "DEMO_KEY (very low rate limits)" },
        recalls: { canada: "CFIA RSS feed", us: "openFDA food enforcement" }, research: { provider: "PubMed E-utilities" } },
      security: { cors: String(env.ALLOWED_ORIGINS || "").trim() && env.ALLOWED_ORIGINS.trim() !== "*" ? "restricted" : "open", rateLimit: env.RATE_LIMITER ? "cloudflare-binding" : "in-memory (per isolate)" } } };
  }

  if (ep === "fruit" && m === "GET") {
    if (!arg) return { body: { fruits: FRUITS.fruits.map(f => ({ key: f.key, name: f.name, scientific: f.scientific, tagline: f.tagline })), meta: { type: "static" } } };
    const f = FRUITS.find(decodeURIComponent(arg));
    if (!f) throw new HttpError(404, "UNKNOWN_FRUIT", `Unsupported fruit. Supported: ${SUPPORTED_FRUITS.join(", ")}.`);
    return { body: { fruit: f, meta: { type: "static", note: "Static educational information bundled with the app; not live data." } } };
  }

  if (ep === "nutrition" && m === "GET") {
    if (arg) {
      const k = fruitKeyParam(decodeURIComponent(arg)); if (!k) throw new HttpError(404, "UNKNOWN_FRUIT", `Unsupported fruit. Supported: ${SUPPORTED_FRUITS.join(", ")}.`);
      return { body: await getNutrition(k, env) };
    }
    const settled = await Promise.allSettled(SUPPORTED_FRUITS.map(k => getNutrition(k, env)));
    const foods = {}, errors = {};
    settled.forEach((r, i) => { if (r.status === "fulfilled") foods[SUPPORTED_FRUITS[i]] = r.value; else errors[SUPPORTED_FRUITS[i]] = { code: r.reason.code || "ERROR", message: r.reason.message }; });
    if (!Object.keys(foods).length) throw new HttpError(502, "UPSTREAM_UNAVAILABLE", "FoodData Central could not be reached, so live nutrition values could not be retrieved.", { errors });
    return { body: { basis: "per 100 g edible portion", source: "USDA FoodData Central", sourceUrl: "https://fdc.nal.usda.gov/", foods, errors, partial: Object.keys(errors).length > 0 } };
  }

  if (ep === "recalls" && m === "GET") {
    const p = url.searchParams, fruit = p.get("fruit") ? fruitKeyParam(p.get("fruit")) : null;
    if (p.get("fruit") && !fruit) throw new HttpError(400, "INVALID_PARAMETER", "Unknown fruit.");
    const country = p.get("country") || "all", type = p.get("type") || "", from = p.get("from") || "", to = p.get("to") || "";
    if (!["all", "ca", "us"].includes(country)) throw new HttpError(400, "INVALID_PARAMETER", "country must be all, ca or us.");
    if (type && !["microbiological", "allergen", "foreign-material", "chemical", "other"].includes(type)) throw new HttpError(400, "INVALID_PARAMETER", "Unknown recall type.");
    if ((from && !DAY.test(from)) || (to && !DAY.test(to)) || (from && !isoDate(from)) || (to && !isoDate(to))) throw new HttpError(400, "INVALID_PARAMETER", "from/to must be YYYY-MM-DD.");
    const limit = Math.min(100, Math.max(1, parseInt(p.get("limit") || "30", 10) || 30));
    return { body: await getRecalls({ fruit, country, type, from, to, q: cleanText(p.get("q"), 60), scope: p.get("scope") === "all" ? "all" : "fruit", limit }) };
  }

  if (ep === "updates" && m === "GET") {
    const p = url.searchParams, fruit = p.get("fruit") ? fruitKeyParam(p.get("fruit")) : null;
    if (p.get("fruit") && !fruit) throw new HttpError(400, "INVALID_PARAMETER", "Unknown fruit.");
    return { body: await getResearch({ fruit, limit: Math.min(20, Math.max(1, parseInt(p.get("limit") || "10", 10) || 10)) }, env) };
  }

  if (ep === "assistant" && m === "POST") {
    const v = validateAssistantBody(await readJson(request, 64 * 1024), { maxMessageChars: Number(env.MAX_MESSAGE_CHARS) || 2000 });
    const r = await assistantReply(env, v, await groundedNutrition(v.fruitKey, env));
    return { body: { reply: r.text, model: r.model, truncated: r.truncated, fruit: v.fruitKey, contextUsed: !!v.context,
      notice: "AI answers can be wrong. They are not a food-safety guarantee." }, rateBucket: "ai" };
  }

  if (ep === "food-assessment" && m === "POST") {
    const b = await readJson(request, 2 * 1024 * 1024);
    const fruitKey = fruitKeyParam(b.fruit);
    const preds = (Array.isArray(b.predictions) ? b.predictions : []).slice(0, 40).map(p => ({ className: cleanText(p && p.className, 60), probability: Number(p && p.probability) }));
    const result = PRED.interpret(preds);
    const answers = {}; if (b.answers && typeof b.answers === "object") ASSESS.QUESTIONS.forEach(q => { if (q.options.some(o => o[0] === b.answers[q.id])) answers[q.id] = b.answers[q.id]; });
    const fruit = FRUITS.find(fruitKey || (result.fruit && result.fruit.fruitKey));
    const assessment = ASSESS.assess(result, answers, fruit);
    let ai = null, aiStatus = "not-requested";
    if (b.image != null) {
      if (b.imageConsent !== true) throw new HttpError(400, "CONSENT_REQUIRED", "The photo is sent to an external AI service only when imageConsent is true.");
      const img = parseImage(b.image, Number(env.MAX_IMAGE_BYTES) || 1_000_000);
      ai = await photoObservations(env, img, fruit && fruit.key); aiStatus = "returned";
    }
    return { body: { assessment, interpretation: { outcome: result.outcome, status: result.status, confidence: result.confidence, fruit: result.fruit && result.fruit.fruitKey },
      ai, aiStatus, notice: ASSESS.DISCLAIMER }, rateBucket: ai ? "ai" : undefined };
  }

  throw new HttpError(m === "GET" || m === "POST" ? 404 : 405, m === "GET" || m === "POST" ? "NOT_FOUND" : "METHOD_NOT_ALLOWED", "Unknown endpoint or method.");
}

const AI_ENDPOINTS = ["/api/assistant", "/api/food-assessment"];
export default {
  async fetch(request, env = {}, ctx) {
    const url = new URL(request.url), cors = corsPolicy(request, env);
    const respond = (data, status, extra) => json(data, status, Object.assign({}, cors.headers, extra));
    try {
      if (request.method === "OPTIONS") return cors.ok ? new Response(null, { status: 204, headers: Object.assign({}, preflightHeaders, cors.headers) }) : new Response(null, { status: 403 });
      if (!cors.ok) throw new HttpError(403, "ORIGIN_NOT_ALLOWED", "This origin is not allowed to use the API.");
      const bucket = AI_ENDPOINTS.includes(url.pathname.replace(/\/+$/, "")) ? "ai" : "api";
      const rl = await rateLimit(request, env, bucket);
      if (!rl.ok) throw new HttpError(429, "RATE_LIMITED", "Too many requests. Please slow down and try again in a moment.", { retryAfter: rl.retryAfter });
      const out = await route(request, env, url);
      return respond(out.body, 200);
    } catch (e) {
      if (e instanceof HttpError) {
        const headers = e.status === 429 && e.extra && e.extra.retryAfter ? { "Retry-After": String(e.extra.retryAfter) } : {};
        if (e.status >= 500) console.error(`[${e.code}] ${e.message}`);
        return respond({ error: { code: e.code, message: e.message, ...(e.extra && e.extra.sources ? { sources: e.extra.sources } : {}), ...(e.extra && e.extra.errors ? { errors: e.extra.errors } : {}) } }, e.status, headers);
      }
      console.error("Unhandled error", e && e.message);
      return respond({ error: { code: "INTERNAL_ERROR", message: "Something went wrong on the server." } }, 500);
    }
  }
};
