// Post-deploy smoke test against a REAL deployed Worker (hits the live upstream services).
// Usage:  node scripts/smoke.mjs https://produce-ai-api.<account>.workers.dev [--assistant] [--origin https://you.github.io]
const args = process.argv.slice(2);
const base = (args.find(a => a.startsWith("http")) || "").replace(/\/+$/, "");
if (!base) { console.error("Usage: node scripts/smoke.mjs <worker-url> [--assistant] [--origin <allowed origin>]"); process.exit(2); }
const originIdx = args.indexOf("--origin"), headers = originIdx > -1 ? { Origin: args[originIdx + 1] } : {};
let failed = 0;
async function check(name, fn) {
  try { const out = await fn(); console.log("PASS", name, out ? "— " + out : ""); }
  catch (e) { failed++; console.log("FAIL", name, "—", e.message); }
}
const get = async p => { const r = await fetch(base + p, { headers }); const body = await r.json().catch(() => null); return { r, body }; };
const need = (c, m) => { if (!c) throw new Error(m); };

await check("GET /api/health", async () => { const { r, body } = await get("/api/health"); need(r.ok && body.status === "ok", "not ok"); return `assistant configured: ${body.services.assistant.configured}; USDA key: ${body.services.nutrition.apiKey}; cors: ${body.security.cors}`; });
await check("GET /api/fruit/guava", async () => { const { body } = await get("/api/fruit/guava"); need(body.fruit && body.fruit.scientific === "Psidium guajava", "wrong profile"); });
await check("GET /api/nutrition/strawberry (live USDA)", async () => { const { r, body } = await get("/api/nutrition/strawberry"); need(r.ok, `HTTP ${r.status} ${body && body.error && body.error.code}`); need(body.values.kcal > 0, "no kcal"); return `${body.description} (FDC ${body.fdcId}), ${body.values.kcal} kcal/100 g, key: ${body.usingDemoKey ? "DEMO_KEY" : "configured"}`; });
await check("GET /api/recalls (CFIA RSS + openFDA)", async () => { const { r, body } = await get("/api/recalls?scope=all&limit=5"); need(r.ok, `HTTP ${r.status} ${body && body.error && body.error.code}`); return body.sources.map(s => `${s.id}:${s.status}${s.count != null ? "(" + s.count + ")" : ""}`).join(" "); });
await check("GET /api/updates (PubMed)", async () => { const { r, body } = await get("/api/updates?limit=3"); need(r.ok, `HTTP ${r.status}`); need(body.items.every(i => i.title && i.url), "items missing title/url"); return `${body.items.length} items`; });
await check("POST /api/food-assessment (rules only)", async () => { const r = await fetch(base + "/api/food-assessment", { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ fruit: "apple", predictions: [{ className: "Edible Apple", probability: 0.95 }, { className: "Inedible Apple", probability: 0.03 }], answers: {} }) }); const b = await r.json(); need(r.ok && b.assessment.state === "fresh", "unexpected assessment"); });
if (args.includes("--assistant")) await check("POST /api/assistant (calls Gemini)", async () => { const r = await fetch(base + "/api/assistant", { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ fruit: "pomegranate", messages: [{ role: "user", content: "How do I open a pomegranate? One sentence." }] }) }); const b = await r.json(); need(r.ok, `HTTP ${r.status} ${b.error && b.error.code}: ${b.error && b.error.message}`); need(b.reply && b.reply.length > 10, "empty reply"); return `model ${b.model}: ${b.reply.slice(0, 80)}…`; });
console.log(failed ? `\n${failed} check(s) FAILED` : "\nAll checks passed"); process.exit(failed ? 1 : 0);
