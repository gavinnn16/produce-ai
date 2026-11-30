// Recalls: CFIA via Government of Canada Recalls & Safety Alerts RSS feed, and FDA via openFDA food enforcement API.
// Both endpoints were checked against public documentation. Neither is a complete, real-time record by itself.
import { upstream, cached, metaFor, HttpError, stripTags, truncate, safeUrl, isoDate } from "./util.js";

export const CA_FEED = "https://recalls-rappels.canada.ca/en/feed/cfia-alerts-recalls";
export const CA_SEARCH = "https://recalls-rappels.canada.ca/en/search/site?search_api_fulltext=";
export const FDA_ENDPOINT = "https://api.fda.gov/food/enforcement.json";
const FRUIT_TERMS = {
  apple: ["apple", "apples"], banana: ["banana", "bananas"], orange: ["orange", "oranges"], grape: ["grape", "grapes"],
  strawberry: ["strawberry", "strawberries"], guava: ["guava", "guavas"], pomegranate: ["pomegranate", "pomegranates"]
};
const ALL_TERMS = Object.values(FRUIT_TERMS).flat();
const FRUIT_RE = new RegExp("\\b(" + ALL_TERMS.join("|") + ")\\b", "i");

export function fruitsIn(text) {
  const t = String(text || "").toLowerCase(), out = [];
  for (const [k, terms] of Object.entries(FRUIT_TERMS)) if (terms.some(w => new RegExp("\\b" + w + "\\b").test(t))) out.push(k);
  return out;
}
export function classifyType(text) {
  const t = String(text || "");
  if (/listeria|salmonella|e\.?\s?coli|norovirus|hepatitis|cyclospora|clostridium|botulinum|bacteri|pathogen|microb/i.test(t)) return "microbiological";
  if (/undeclared|allerg/i.test(t)) return "allergen";
  if (/metal|glass|plastic|foreign|extraneous|pieces? of|rubber|wood/i.test(t)) return "foreign-material";
  if (/pesticide|chemical|toxin|mycotoxin|patulin|aflatoxin|residue|lead\b|cadmium/i.test(t)) return "chemical";
  return "other";
}

/* ---------- Canada: tolerant RSS 2.0 / Atom parser ---------- */
export function parseFeed(xml) {
  const items = [];
  const blocks = String(xml).match(/<item[\s>][\s\S]*?<\/item>|<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  const tag = (b, n) => { const m = b.match(new RegExp("<" + n + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + n + ">", "i")); return m ? stripTags(m[1]) : ""; };
  for (const b of blocks) {
    const title = tag(b, "title");
    let link = tag(b, "link"); if (!link) { const m = b.match(/<link[^>]*href=["']([^"']+)["']/i); link = m ? m[1] : ""; }
    const date = tag(b, "pubDate") || tag(b, "updated") || tag(b, "published") || tag(b, "dc:date");
    const summary = tag(b, "description") || tag(b, "summary") || tag(b, "content");
    if (title && link) items.push({ title, link, date, summary });
  }
  return items;
}
export function mapCanada(entries) {
  return entries.map(e => {
    const url = safeUrl(e.link, ["canada.ca"]); if (!url) return null;
    const reasonM = e.title.match(/due to (.+?)$/i), reason = reasonM ? reasonM[1] : null;
    const text = e.title + " " + e.summary;
    return { id: url, source: "CFIA", sourceName: "Canadian Food Inspection Agency (Government of Canada Recalls & Safety Alerts)", country: "CA",
      title: e.title, date: isoDate(e.date), reason, type: classifyType(text), classification: null, status: null,
      summary: truncate(e.summary, 280) || null, url, fruits: fruitsIn(text) };
  }).filter(Boolean);
}
async function canada() {
  const c = await cached("recalls:ca", 30 * 60 * 1000, async () => {
    const xml = await upstream(CA_FEED, { as: "text", headers: { Accept: "application/rss+xml, application/xml, text/xml" } });
    const entries = parseFeed(xml);
    if (!entries.length) throw new HttpError(502, "UPSTREAM_BAD_FORMAT", "The Canadian recalls feed had no readable entries.");
    return mapCanada(entries);
  });
  return { items: c.value, c };
}

/* ---------- United States: openFDA food enforcement reports ---------- */
const ymd = s => (/^\d{8}$/.test(s || "") ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}` : null);
export function mapFda(results) {
  return (results || []).map(r => {
    const text = [r.product_description, r.reason_for_recall].join(" ");
    return { id: r.recall_number, source: "FDA", sourceName: "U.S. Food and Drug Administration (openFDA enforcement reports)", country: "US",
      title: truncate(`${r.recalling_firm || "Firm not stated"} — ${r.product_description || "Product not stated"}`, 200), date: ymd(r.report_date),
      reason: r.reason_for_recall ? truncate(r.reason_for_recall, 300) : null, type: classifyType(text), classification: r.classification || null, status: r.status || null,
      summary: truncate(`Distribution: ${r.distribution_pattern || "not stated"}. ${r.voluntary_mandated || ""}`.trim(), 200),
      url: `${FDA_ENDPOINT}?search=recall_number.exact:%22${encodeURIComponent(r.recall_number || "")}%22`, fruits: fruitsIn(text) };
  });
}
export function fdaSearch(fruit, from, to) {
  const terms = fruit ? FRUIT_TERMS[fruit] : ALL_TERMS;
  const parts = [`(${terms.map(t => `product_description:%22${t}%22`).join("+OR+")})`];
  if (from || to) parts.push(`report_date:[${(from || "2004-01-01").replace(/-/g, "")}+TO+${(to || "2099-12-31").replace(/-/g, "")}]`);
  return parts.join("+AND+");
}
async function fda(fruit, from, to, limit) {
  const search = fdaSearch(fruit, from, to), url = `${FDA_ENDPOINT}?search=${search}&sort=report_date:desc&limit=${limit}`;
  const c = await cached("recalls:fda:" + search + ":" + limit, 60 * 60 * 1000, async () => {
    try { const data = await upstream(url); return { items: mapFda(data.results), lastUpdated: data.meta && data.meta.last_updated || null }; }
    catch (e) { if (e instanceof HttpError && e.extra && e.extra.upstreamStatus === 404) return { items: [], lastUpdated: null }; throw e; }   // openFDA answers 404 for "no matches"
  });
  return { items: c.value.items, c, lastUpdated: c.value.lastUpdated };
}

/**
 * q: {fruit, country: ca|us|all, type, from, to, q, scope: fruit|all, limit}
 * Returns merged items plus a per-source status list so the UI can say exactly what was and wasn't checked.
 */
export async function getRecalls(q) {
  const want = { ca: q.country !== "us", us: q.country !== "ca" };
  const sources = [], items = [];
  const jobs = [];
  if (want.ca) jobs.push(canada().then(r => ({ id: "cfia", name: "CFIA via Government of Canada Recalls & Safety Alerts (RSS feed)", url: "https://recalls-rappels.canada.ca/en", r,
    coverage: "Most recent notices published in the feed — not the full archive." })).catch(e => ({ id: "cfia", name: "CFIA via Government of Canada Recalls & Safety Alerts (RSS feed)", url: "https://recalls-rappels.canada.ca/en", err: e })));
  if (want.us) jobs.push(fda(q.fruit, q.from, q.to, q.limit).then(r => ({ id: "fda", name: "FDA enforcement reports (openFDA)", url: "https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts", r,
    coverage: "Classified recalls from FDA's weekly Enforcement Report; there is a delay between a recall starting and its classification." })).catch(e => ({ id: "fda", name: "FDA enforcement reports (openFDA)", url: "https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts", err: e })));
  for (const j of await Promise.all(jobs)) {
    if (j.err) { sources.push({ id: j.id, name: j.name, url: j.url, status: "error", code: j.err.code || "ERROR", message: j.err.message, count: 0 }); continue; }
    items.push(...j.r.items);
    sources.push({ id: j.id, name: j.name, url: j.url, status: "ok", count: j.r.items.length, coverage: j.coverage, fetchedAt: j.r.c.fetchedAt, cache: j.r.c.cache, ageSeconds: j.r.c.ageSeconds, dataLastUpdated: j.r.lastUpdated || null });
  }
  if (jobs.length && sources.every(s => s.status === "error")) throw new HttpError(502, "UPSTREAM_UNAVAILABLE", "No recall source could be reached, so current recall information could not be verified.", { sources });

  const needle = (q.q || "").toLowerCase();
  const out = items.filter(i => {
    if (q.fruit ? !i.fruits.includes(q.fruit) : (q.scope !== "all" && !i.fruits.length)) return false;
    if (q.type && i.type !== q.type) return false;
    if (q.from && (!i.date || i.date < q.from)) return false;
    if (q.to && (!i.date || i.date > q.to)) return false;
    if (needle && !(i.title + " " + (i.reason || "") + " " + (i.summary || "")).toLowerCase().includes(needle)) return false;
    return true;
  }).sort((a, b) => (b.date || "").localeCompare(a.date || "")).slice(0, q.limit);
  return { items: out, sources, partial: sources.some(s => s.status === "error"),
    searchLinks: { cfia: q.fruit || q.q ? CA_SEARCH + encodeURIComponent(q.q || q.fruit) : "https://recalls-rappels.canada.ca/en", fda: "https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts" },
    notice: "No results here does not prove there are no recalls. Check the official sources linked on this page." };
}
