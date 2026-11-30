// Shared e2e harness: static server (optionally under a sub-path, to mimic GitHub Pages project sites), Chromium, and clearly-labelled stubs.
//  STUB 1: TensorFlow.js / Teachable Machine libraries (CDN not reachable here) -> scripted predictions over the 14 labels, in shuffled order.
//  STUB 2: upstream data services (USDA, CFIA feed, openFDA, PubMed, Gemini) -> synthetic fixtures. The REAL Worker code runs against them.
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
// Normal resolution first (npm install in tests/); the fallback path only exists in the original build sandbox.
export const { chromium } = (() => { try { return require("playwright"); } catch (e) { return require("/opt/npm-tools/node_modules/playwright"); } })();
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json", ".json": "application/json" };

export function serve(prefix = "") {
  return new Promise(res => {
    const s = http.createServer((req, rsp) => {
      let p = decodeURIComponent(req.url.split("?")[0]); if (prefix) { if (!p.startsWith(prefix)) { rsp.writeHead(404); return rsp.end("outside prefix"); } p = p.slice(prefix.length) || "/"; }
      if (p.endsWith("/")) p += "index.html"; const f = path.join(root, p);
      if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { rsp.writeHead(404); return rsp.end("not found"); }
      rsp.writeHead(200, { "Content-Type": MIME[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-store" }); fs.createReadStream(f).pipe(rsp);
    }).listen(0, "127.0.0.1", () => res({ url: `http://127.0.0.1:${s.address().port}${prefix}/`, origin: `http://127.0.0.1:${s.address().port}`, close: () => s.close() }));
  });
}

export const LABELS_SHUFFLED = ["Inedible Guava", "Edible Strawberry", "Edible Apple", "Inedible Orange", "Edible Pomegranate", "Inedible Apple", "Edible Banana", "Inedible Grapes", "Edible Guava", "Inedible Banana", "Edible Orange", "Inedible Pomegranate", "Edible Grapes", "Inedible Strawberry"];
const TM_STUB = labels => `window.__tmCalls=0;window.__tmScript=window.__tmScript||{"Edible Apple":0.96,"Inedible Apple":0.02,"Edible Banana":0.02};
window.tmImage={load:async function(m,meta){window.__tmLoaded=[m,meta];return{getClassLabels:function(){return ${JSON.stringify(labels)}},predict:async function(el){window.__tmCalls++;if(window.__tmFail)throw new Error("boom");var s=window.__tmScript;return ${JSON.stringify(labels)}.map(function(l){return{className:l,probability:s[l]||0}})}}}};`;

export async function setupStubs(context, { labels = LABELS_SHUFFLED, tm = true } = {}) {
  if (tm) {
    await context.route("**/tf.min.js", r => r.fulfill({ contentType: "application/javascript", body: "window.tf={};" }));
    await context.route("**/teachablemachine-image.min.js", r => r.fulfill({ contentType: "application/javascript", body: TM_STUB(labels) }));
  }
}
