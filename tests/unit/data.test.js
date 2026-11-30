const test = require("node:test"), assert = require("node:assert/strict");
const F = require("../../data/fruits.js"), N = require("../../data/nutrition-fallback.js"), P = require("../../js/predictions.js");
const KEYS = ["apple", "banana", "orange", "grape", "strawberry", "guava", "pomegranate"];
const BANNED = ["kiwi", "watermelon", "lemon", "lettuce", "tomato", "cucumber", "carrot", "onion", "green pepper"];
const strings = (o, out = []) => { if (typeof o === "string") out.push(o); else if (Array.isArray(o)) o.forEach(x => strings(x, out)); else if (o && typeof o === "object") Object.values(o).forEach(x => strings(x, out)); return out; };

test("exactly seven fruits, matching the model's fruit set", () => {
  assert.deepEqual(F.fruits.map(f => f.key).sort(), KEYS.slice().sort()); assert.deepEqual(Object.keys(P.FRUITS).sort(), KEYS.slice().sort());
  KEYS.forEach(k => assert.equal(F.find(k).name, P.FRUITS[k].name));
  assert.equal(F.find("grapes").key, "grape"); assert.equal(F.find("Edible Apple").key, "apple"); assert.equal(F.find("kiwi"), null);
});
test("every fruit has every required section, filled with real content", () => {
  const need = ["overview.description", "overview.origin", "overview.varieties", "overview.characteristics", "overview.similar", "nutritionNotes.highlights", "growing.climate", "growing.temperature", "growing.soil", "growing.sunlight", "growing.water", "growing.planting", "growing.propagation", "growing.stages", "growing.flowering", "growing.pollination", "growing.harvest", "growing.pests", "growing.diseases", "growing.troubleshooting", "growing.suitability", "storage.room", "storage.refrigerator", "storage.freezing", "storage.preparation", "storage.cutFruit", "storage.mistakes", "storage.typical", "quality.ripening", "quality.normal", "quality.defects", "quality.spoilage", "quality.handling", "facts", "season", "suggestions", "sources", "scientific", "family"];
  for (const f of F.fruits) for (const path of need) { const v = path.split(".").reduce((o, k) => o && o[k], f); assert.ok(v && (typeof v !== "string" || v.length > 25 || path === "family" || path === "scientific") && (!Array.isArray(v) || v.length >= 2), `${f.key}.${path}`); }
});
test("every fruit has all five climate suitability entries with valid ratings", () => {
  for (const f of F.fruits) for (const c of F.climates) { const s = f.growing.suitability[c.key]; assert.ok(s && ["well", "possible", "container", "no"].includes(s.rating) && s.note.length > 20, f.key + "/" + c.key); }
});
test("content is fruit-specific: no duplicated sentences across fruits, no filler", () => {
  const seen = new Map();
  for (const f of F.fruits) for (const s of strings({ o: f.overview, g: f.growing, st: f.storage, q: f.quality, facts: f.facts })) {
    assert.ok(!/variety and climate dependent|suited to the plant|lorem|todo|tbd/i.test(s), f.key + ": " + s.slice(0, 50));
    if (s.length > 60) { assert.ok(!seen.has(s) || seen.get(s) === f.key, `duplicate text in ${f.key} and ${seen.get(s)}: ${s.slice(0, 60)}`); seen.set(s, f.key); } }
  const sci = F.fruits.map(f => f.scientific); assert.equal(new Set(sci).size, 7); const gen = F.fruits.map(f => f.growing.climate); assert.equal(new Set(gen).size, 7);
});
test("no content mentions the excluded foods", () => {
  for (const f of F.fruits) { const all = strings(f).join(" ").toLowerCase(); for (const b of BANNED) assert.ok(!new RegExp("\\b" + b).test(all), `${f.key} mentions ${b}`); }
});
test("seasons are valid months; shelf-life numbers are plausible; images exist", () => {
  const fs = require("node:fs");
  for (const f of F.fruits) { for (const m of f.season.harvest.concat(f.season.peak)) assert.ok(Number.isInteger(m) && m >= 1 && m <= 12, f.key); f.season.peak.forEach(m => assert.ok(f.season.harvest.includes(m), f.key + " peak outside harvest")); assert.ok(f.storage.typical.roomDaysMax > 0 && f.storage.typical.fridgeDaysMax >= f.storage.typical.roomDaysMax * 0.5); assert.ok(fs.existsSync(f.image), f.image); }
  assert.deepEqual(F.fruits.find(f => f.key === "banana").season.peak, []);   // tropical, year-round
});
test("all source links are https and from the verified list", () => {
  const ok = ["https://fdc.nal.usda.gov/", "https://www.canada.ca/en/health-canada/services/general-food-safety-tips/produce-safety.html", "https://www.canada.ca/en/health-canada/services/food-safety-fruits-vegetables.html", "https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/molds-food-are-they-dangerous"];
  for (const f of F.fruits) f.sources.forEach(s => assert.ok(ok.includes(s.url), s.url));
});
test("suggested questions are fruit-specific and mention the fruit", () => {
  for (const f of F.fruits) { assert.ok(f.suggestions.length >= 4); assert.ok(f.suggestions.some(q => q.toLowerCase().includes(f.name.toLowerCase().replace(/s$/, "").slice(0, 5)))); }
  assert.ok(F.find("pomegranate").suggestions.includes("How do I open a pomegranate?")); assert.ok(F.find("apple").suggestions.includes("How should I store apples?"));
});
test("static nutrition fallback covers exactly the seven fruits with physically plausible per-100 g values", () => {
  assert.deepEqual(Object.keys(N.values).sort(), KEYS.slice().sort());
  for (const [k, v] of Object.entries(N.values)) {
    assert.ok(v.carbs + v.protein + v.fat + 0 <= 100 && v.water + v.carbs + v.protein + v.fat <= 101, k + " mass balance"); assert.ok(v.sugars <= v.carbs && v.fibre <= v.carbs, k + " sugars/fibre ≤ carbs");
    const est = 4 * v.carbs + 4 * v.protein + 9 * v.fat; assert.ok(Math.abs(est - v.kcal) / v.kcal < 0.25, `${k} kcal ${v.kcal} vs Atwater ${est.toFixed(0)}`); Object.values(v).forEach(x => assert.ok(x === null || (Number.isFinite(x) && x >= 0)));
  }
  assert.equal(N.values.orange.vitaminK, null, "unknown values are null, never 0"); assert.ok(N.values.guava.vitaminC > N.values.orange.vitaminC * 3); assert.equal(N.meta.type, "static");
  for (const k of KEYS) assert.ok(N.USDA_QUERY[k]); N.NUTRIENTS.forEach(n => assert.ok(n.fdc.length && n.unit));
});
