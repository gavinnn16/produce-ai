/*  PRODUCE AI — label parsing and prediction interpretation (pure logic; works in browser and Node).
 *  The model's class labels are read at runtime; nothing here assumes class order.
 *  "Edible"/"Inedible" is the model's VISUAL classification, never a verified food-safety decision. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else (root.PA = root.PA || {}).predictions = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const FRUITS = {
    apple: { name: "Apple", aliases: ["apple", "apples"] },
    banana: { name: "Banana", aliases: ["banana", "bananas"] },
    orange: { name: "Orange", aliases: ["orange", "oranges"] },
    grape: { name: "Grapes", aliases: ["grape", "grapes"] },
    strawberry: { name: "Strawberry", aliases: ["strawberry", "strawberries"] },
    guava: { name: "Guava", aliases: ["guava", "guavas"] },
    pomegranate: { name: "Pomegranate", aliases: ["pomegranate", "pomegranates"] }
  };
  const ALIASES = {};
  Object.entries(FRUITS).forEach(([k, f]) => f.aliases.forEach(a => (ALIASES[a] = k)));
  const EXPECTED_LABELS = [].concat(
    ["Apple", "Banana", "Orange", "Grapes", "Strawberry", "Guava", "Pomegranate"].map(n => "Edible " + n),
    ["Apple", "Banana", "Orange", "Grapes", "Strawberry", "Guava", "Pomegranate"].map(n => "Inedible " + n));
  const DEFAULTS = { fruitMin: 0.6, statusMin: 0.7, top1Min: 0.5, unknownMax: 0.35 };

  const norm = s => String(s == null ? "" : s).normalize("NFKC").toLowerCase()
    .replace(/[_\-]+/g, " ").replace(/[^\p{L}\p{N}\s()]/gu, " ").replace(/\s+/g, " ").trim();

  /** "Edible Apple" -> {status:"edible", fruitKey:"apple", fruitName:"Apple", supported:true}. Tolerates case, _/-, "Apple (Edible)". */
  function parseLabel(label) {
    const raw = String(label == null ? "" : label);
    let s = norm(raw).replace(/^\d+\s+/, "");
    let status = null, rest = null, m;
    if ((m = s.match(/^(inedible|not edible|edible)\s+(.+)$/))) { status = m[1] === "edible" ? "edible" : "inedible"; rest = m[2]; }
    else if ((m = s.match(/^(.+?)\s*\(?\s*(inedible|not edible|edible)\s*\)?$/))) { status = m[2] === "edible" ? "edible" : "inedible"; rest = m[1]; }
    const fruitKey = rest ? ALIASES[rest.replace(/[()]/g, "").trim()] || null : null;
    return { raw, status, fruitKey, fruitName: fruitKey ? FRUITS[fruitKey].name : null, supported: !!(status && fruitKey) };
  }

  /** Compare the labels the model reports with the 14 expected classes. Order is irrelevant. */
  function validateLabels(labels) {
    const list = Array.isArray(labels) ? labels : [];
    const seen = {}, unexpected = [], duplicates = [];
    list.forEach(l => {
      const p = parseLabel(l);
      if (!p.supported) { unexpected.push(String(l)); return; }
      const id = p.status + ":" + p.fruitKey;
      if (seen[id]) duplicates.push(String(l)); else seen[id] = true;
    });
    const missing = EXPECTED_LABELS.filter(l => { const p = parseLabel(l); return !seen[p.status + ":" + p.fruitKey]; });
    return { ok: !missing.length && !unexpected.length && !duplicates.length && list.length === EXPECTED_LABELS.length,
      count: list.length, missing, unexpected, duplicates };
  }

  const pct = (p, d) => (p * 100).toFixed(d == null ? 0 : d) + "%";

  /** Average probabilities per class over several frames (reduces live-view flicker). */
  function smooth(frames) {
    const acc = {}, n = {};
    (frames || []).forEach(fr => (fr || []).forEach(p => {
      const name = p.className, v = Number(p.probability);
      if (!Number.isFinite(v)) return;
      acc[name] = (acc[name] || 0) + v; n[name] = (n[name] || 0) + 1;
    }));
    return Object.keys(acc).map(c => ({ className: c, probability: acc[c] / n[c] }));
  }

  /**
   * Turn raw predictions [{className, probability}] into a decision.
   * Fruit identity uses the SUM of a fruit's edible + inedible probabilities, so "apple, but unsure whether edible"
   * is reported as exactly that rather than as a failed identification.
   * outcome: identified | uncertain | unknown | invalid.   status: edible | inedible | uncertain | null.
   */
  function interpret(predictions, options) {
    const th = Object.assign({}, DEFAULTS, options || {});
    const ranked = (Array.isArray(predictions) ? predictions : [])
      .map(p => Object.assign(parseLabel(p && (p.className != null ? p.className : p.label)), { probability: Number(p && (p.probability != null ? p.probability : p.p)) }))
      .filter(r => Number.isFinite(r.probability) && r.probability >= 0 && r.probability <= 1.0000001)
      .sort((a, b) => b.probability - a.probability);
    const base = { ranked, rawTop: ranked[0] || null, reasons: [], thresholds: th };
    if (!ranked.length) return Object.assign(base, { outcome: "invalid", status: null, fruit: null, primary: null, confidence: 0, fruitProbability: 0, statusShare: 0, reasons: ["NO_PREDICTIONS"], message: "The model returned no usable predictions." });
    const supported = ranked.filter(r => r.supported);
    if (!supported.length) return Object.assign(base, { outcome: "invalid", status: null, fruit: null, primary: null, confidence: 0, fruitProbability: 0, statusShare: 0, reasons: ["UNPARSEABLE_LABELS"], message: "The model's class names are not in the expected \"Edible Apple\" / \"Inedible Apple\" format. Check the model URL in Settings." });

    const byFruit = {};
    supported.forEach(r => {
      const f = byFruit[r.fruitKey] || (byFruit[r.fruitKey] = { fruitKey: r.fruitKey, fruitName: r.fruitName, probability: 0, edible: 0, inedible: 0, edibleLabel: null, inedibleLabel: null });
      f.probability += r.probability;
      if (r.status === "edible") { f.edible += r.probability; f.edibleLabel = r.raw; } else { f.inedible += r.probability; f.inedibleLabel = r.raw; }
    });
    const fruitScores = Object.values(byFruit).sort((a, b) => b.probability - a.probability);
    const best = fruitScores[0];
    const primary = supported.filter(r => r.fruitKey === best.fruitKey)[0];   // highest class inside the winning fruit
    const statusShare = best.probability > 0 ? Math.max(best.edible, best.inedible) / best.probability : 0;
    const out = Object.assign(base, { fruitScores, fruit: best, primary, confidence: primary.probability, fruitProbability: best.probability, statusShare });

    if (best.probability < th.unknownMax) {
      return Object.assign(out, { outcome: "unknown", status: null, reasons: ["NO_MATCH"], message: "This image does not clearly match any of the seven supported fruits." });
    }
    if (best.probability < th.fruitMin) {
      return Object.assign(out, { outcome: "uncertain", status: null, reasons: ["LOW_FRUIT_CONFIDENCE"], message: "The model is not confident enough to identify the fruit." });
    }
    if (rawSplit(ranked, best)) out.reasons.push("RAW_TOP_DIFFERS");
    if (statusShare >= th.statusMin && primary.probability >= th.top1Min) {
      return Object.assign(out, { outcome: "identified", status: primary.status });
    }
    out.reasons.push("STATUS_AMBIGUOUS");
    return Object.assign(out, { outcome: "identified", status: "uncertain", message: "The fruit is identified, but the model cannot separate edible from inedible with enough confidence." });
  }
  function rawSplit(ranked, best) { return ranked[0] && ranked[0].supported && ranked[0].fruitKey !== best.fruitKey; }

  return { FRUITS, EXPECTED_LABELS, DEFAULTS, parseLabel, validateLabels, interpret, smooth, pct };
});
