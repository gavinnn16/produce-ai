// Shared helpers: errors, JSON responses, CORS, validation, caching, rate limiting, safe upstream fetch.

export class HttpError extends Error {
  constructor(status, code, message, extra) { super(message); this.status = status; this.code = code; this.extra = extra || null; }
}

export const SUPPORTED_FRUITS = ["apple", "banana", "orange", "grape", "strawberry", "guava", "pomegranate"];

/* ---------- responses ---------- */
export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: Object.assign({
    "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }, headers) });
}

/* ---------- CORS ---------- */
export function corsPolicy(request, env) {
  const origin = request.headers.get("Origin");
  const allowed = String(env.ALLOWED_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean);
  const open = allowed.length === 0 || allowed.includes("*");
  if (!origin) return { ok: true, headers: {}, open };
  if (open) return { ok: true, open, headers: { "Access-Control-Allow-Origin": origin, "Vary": "Origin" } };
  if (allowed.includes(origin)) return { ok: true, open, headers: { "Access-Control-Allow-Origin": origin, "Vary": "Origin" } };
  return { ok: false, headers: { "Vary": "Origin" }, open };
}
export const preflightHeaders = { "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400" };

/* ---------- request validation ---------- */
export async function readJson(request, maxBytes) {
  const type = request.headers.get("Content-Type") || "";
  if (!/application\/json/i.test(type)) throw new HttpError(415, "UNSUPPORTED_MEDIA_TYPE", "Send JSON with Content-Type: application/json.");
  const declared = Number(request.headers.get("Content-Length"));
  if (Number.isFinite(declared) && declared > maxBytes) throw new HttpError(413, "PAYLOAD_TOO_LARGE", "Request body is too large.");
  const text = await request.text();
  if (text.length > maxBytes) throw new HttpError(413, "PAYLOAD_TOO_LARGE", "Request body is too large.");
  try { const v = JSON.parse(text); if (v === null || typeof v !== "object" || Array.isArray(v)) throw 0; return v; }
  catch { throw new HttpError(400, "INVALID_JSON", "Request body must be a JSON object."); }
}
// eslint-disable-next-line no-control-regex
export const cleanText = (s, max) => String(s == null ? "" : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, max);
export const isFruitKey = k => SUPPORTED_FRUITS.includes(k);
export function fruitKeyParam(v) {
  const s = String(v || "").toLowerCase().trim().replace(/^(edible|inedible)\s+/, "");
  const alias = { grapes: "grape", apples: "apple", bananas: "banana", oranges: "orange", strawberries: "strawberry", guavas: "guava", pomegranates: "pomegranate" };
  const k = alias[s] || s; return isFruitKey(k) ? k : null;
}

/* ---------- in-memory cache with honest timestamps (per Worker isolate) ---------- */
const store = new Map(), inflight = new Map();
/** Returns {value, fetchedAt, cache:"live"|"memory", ageSeconds, ttlSeconds}. Failures are NOT replaced by stale data. */
export async function cached(key, ttlMs, producer) {
  const now = Date.now(), hit = store.get(key);
  if (hit && hit.expires > now) return { value: hit.value, fetchedAt: new Date(hit.at).toISOString(), cache: "memory", ageSeconds: Math.round((now - hit.at) / 1000), ttlSeconds: Math.round(ttlMs / 1000) };
  if (!inflight.has(key)) inflight.set(key, (async () => { try { const value = await producer(); const at = Date.now(); store.set(key, { value, at, expires: at + ttlMs }); if (store.size > 300) store.delete(store.keys().next().value); return { value, at }; } finally { inflight.delete(key); } })());
  const r = await inflight.get(key);
  return { value: r.value, fetchedAt: new Date(r.at).toISOString(), cache: "live", ageSeconds: 0, ttlSeconds: Math.round(ttlMs / 1000) };
}
export const _clearCache = () => { store.clear(); inflight.clear(); };

/* ---------- rate limiting: Cloudflare binding if configured, otherwise best-effort per-isolate window ---------- */
const windows = new Map();
export async function rateLimit(request, env, bucket) {
  const ip = request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For") || "unknown";
  const heavy = bucket === "ai";
  if (env.RATE_LIMITER && typeof env.RATE_LIMITER.limit === "function") {
    const { success } = await env.RATE_LIMITER.limit({ key: ip + ":" + (heavy ? "ai" : "api"), delta: heavy ? 5 : 1 }).catch(() => ({ success: true }));
    return { ok: success, mode: "binding" };
  }
  const limit = Number(heavy ? env.AI_RATE_LIMIT_PER_MIN : env.RATE_LIMIT_PER_MIN) || (heavy ? 10 : 60);
  const key = bucket + ":" + ip, now = Date.now(), cut = now - 60000;
  const arr = (windows.get(key) || []).filter(t => t > cut);
  if (arr.length >= limit) { windows.set(key, arr); return { ok: false, mode: "memory", retryAfter: Math.ceil((arr[0] + 60000 - now) / 1000) }; }
  arr.push(now); windows.set(key, arr);
  if (windows.size > 5000) windows.delete(windows.keys().next().value);
  return { ok: true, mode: "memory" };
}
export const _clearRateLimits = () => windows.clear();

/* ---------- upstream fetch with timeout ---------- */
export async function upstream(url, { headers = {}, method = "GET", body, timeoutMs = 9000, as = "json", maxBytes = 3_000_000 } = {}) {
  const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), timeoutMs);
  let res;
  try { res = await globalThis.fetch(url, { method, headers, body, signal: ctrl.signal, redirect: "follow" }); }
  catch (e) { throw new HttpError(504, e && e.name === "AbortError" ? "UPSTREAM_TIMEOUT" : "UPSTREAM_UNREACHABLE", e && e.name === "AbortError" ? "The data source took too long to respond." : "The data source could not be reached."); }
  finally { clearTimeout(t); }
  if (!res.ok) throw new HttpError(res.status === 429 ? 429 : 502, res.status === 429 ? "UPSTREAM_RATE_LIMITED" : "UPSTREAM_ERROR", `The data source returned HTTP ${res.status}.`, { upstreamStatus: res.status });
  const text = await res.text();
  if (text.length > maxBytes) throw new HttpError(502, "UPSTREAM_TOO_LARGE", "The data source response was larger than expected.");
  if (as === "text") return text;
  try { return JSON.parse(text); } catch { throw new HttpError(502, "UPSTREAM_BAD_FORMAT", "The data source returned data in an unexpected format."); }
}

/* ---------- text helpers ---------- */
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
export const decodeEntities = s => String(s).replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => {
  if (e[0] === "#") { const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m; }
  return ENT[e.toLowerCase()] != null ? ENT[e.toLowerCase()] : m;
});
export const stripTags = s => decodeEntities(String(s).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
export const truncate = (s, n) => { s = String(s || ""); return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…"; };
export const safeUrl = (u, hostSuffixes) => { try { const x = new URL(u); if (x.protocol !== "https:") return null; if (hostSuffixes && !hostSuffixes.some(h => x.hostname === h || x.hostname.endsWith("." + h))) return null; return x.href; } catch { return null; } };
export const isoDate = d => { const t = new Date(d); return Number.isNaN(t.getTime()) ? null : t.toISOString().slice(0, 10); };
export function metaFor(c, extra) { return Object.assign({ fetchedAt: c.fetchedAt, cache: c.cache, ageSeconds: c.ageSeconds, ttlSeconds: c.ttlSeconds }, extra || {}); }
