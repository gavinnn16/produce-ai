const test = require("node:test"), assert = require("node:assert/strict");
const P = require("../../js/predictions.js");
const mk = over => P.EXPECTED_LABELS.map(l => ({ className: l, probability: over[l] || 0 }));

test("all 14 labels parse to fruit + status separately", () => {
  const exp = { Apple: "apple", Banana: "banana", Orange: "orange", Grapes: "grape", Strawberry: "strawberry", Guava: "guava", Pomegranate: "pomegranate" };
  assert.equal(P.EXPECTED_LABELS.length, 14);
  for (const [name, key] of Object.entries(exp)) for (const status of ["edible", "inedible"]) {
    const p = P.parseLabel((status === "edible" ? "Edible " : "Inedible ") + name);
    assert.deepEqual([p.status, p.fruitKey, p.fruitName, p.supported], [status, key, name, true], name + " " + status);
  }
});
test("parser is tolerant of case, separators, spacing, index prefixes and suffix form", () => {
  for (const l of ["edible apple", "EDIBLE  APPLE", "Edible_Apple", "edible-apple", " 0 Edible Apple ", "Apple (Edible)", "Apple - Edible", "Edible Apples"])
    assert.deepEqual([P.parseLabel(l).status, P.parseLabel(l).fruitKey], ["edible", "apple"], l);
  assert.equal(P.parseLabel("Inedible apple").status, "inedible");
  assert.equal(P.parseLabel("Apple Inedible").status, "inedible");
});
test("unsupported or malformed labels are flagged, never guessed", () => {
  for (const l of ["Class 1", "Edible Kiwi", "Edible Watermelon", "Edible Tomato", "Inedible Lemon", "", null, undefined, "Apple"])
    assert.equal(P.parseLabel(l).supported, false, String(l));
  assert.equal(P.parseLabel("Edible Lettuce").fruitKey, null);
});
test("validateLabels ignores order, and reports missing/unexpected/duplicate classes", () => {
  assert.equal(P.validateLabels(P.EXPECTED_LABELS.slice().reverse()).ok, true);
  const bad = P.validateLabels(["Edible Apple", "Edible Apple", "Class 3"]);
  assert.equal(bad.ok, false); assert.equal(bad.duplicates.length, 1); assert.deepEqual(bad.unexpected, ["Class 3"]); assert.equal(bad.missing.length, 13);
  assert.equal(P.validateLabels(null).ok, false);
});
test("each of the 14 classes as a confident top prediction -> correct fruit and status", () => {
  for (const label of P.EXPECTED_LABELS) {
    const want = P.parseLabel(label), r = P.interpret(mk({ "Edible Banana": 0.03, "Inedible Orange": 0.03, [label]: 0.94 }));
    assert.equal(r.outcome, "identified", label); assert.equal(r.fruit.fruitKey, want.fruitKey, label); assert.equal(r.status, want.status, label);
    assert.ok(Math.abs(r.confidence - 0.94) < 1e-9, label + " confidence " + r.confidence);
  }
});
test("class order from the model does not matter", () => {
  const a = mk({ "Inedible Strawberry": 0.9, "Edible Apple": 0.1 }), b = a.slice().reverse();
  assert.equal(P.interpret(a).fruit.fruitKey, "strawberry"); assert.equal(P.interpret(b).fruit.fruitKey, "strawberry"); assert.equal(P.interpret(b).status, "inedible");
});
test("fruit sure but edibility split -> identified, status uncertain (not a forced answer)", () => {
  const r = P.interpret(mk({ "Edible Guava": 0.5, "Inedible Guava": 0.44, "Edible Apple": 0.06 }));
  assert.equal(r.outcome, "identified"); assert.equal(r.fruit.fruitKey, "guava"); assert.equal(r.status, "uncertain"); assert.ok(r.reasons.includes("STATUS_AMBIGUOUS"));
});
test("low confidence -> uncertain, no fruit forced", () => {
  const r = P.interpret(mk({ "Edible Apple": 0.45, "Edible Banana": 0.3, "Edible Orange": 0.15, "Inedible Grapes": 0.1 }));
  assert.equal(r.outcome, "uncertain"); assert.equal(r.status, null);
});
test("nothing matches -> unknown", () => {
  const r = P.interpret(mk({ "Edible Apple": 0.12, "Edible Banana": 0.1, "Edible Orange": 0.1, "Inedible Grapes": 0.1, "Edible Guava": 0.1, "Inedible Guava": 0.1 }));
  assert.equal(r.outcome, "unknown");
});
test("same-fruit scores are summed, so a diffuse top-1 can still identify the fruit", () => {
  const r = P.interpret(mk({ "Edible Orange": 0.52, "Inedible Orange": 0.2, "Edible Apple": 0.28 }));
  assert.equal(r.fruit.fruitKey, "orange"); assert.ok(Math.abs(r.fruitProbability - 0.72) < 1e-9);
});
test("invalid input is handled without throwing", () => {
  for (const bad of [null, undefined, [], [{}], [{ className: "x", probability: "NaN" }], [{ className: "Class 1", probability: 0.9 }]]) {
    const r = P.interpret(bad); assert.equal(r.outcome, "invalid"); assert.equal(r.status, null);
  }
  assert.equal(P.interpret([{ className: "Edible Apple", probability: 7 }]).outcome, "invalid"); // out-of-range probability dropped
});
test("thresholds are configurable", () => {
  const preds = mk({ "Edible Apple": 0.55, "Edible Banana": 0.45 });
  assert.equal(P.interpret(preds).outcome, "uncertain");
  assert.equal(P.interpret(preds, { fruitMin: 0.5 }).outcome, "identified");
});
test("smooth() averages frames and skips junk", () => {
  const s = P.smooth([[{ className: "A", probability: 1 }], [{ className: "A", probability: 0 }, { className: "B", probability: NaN }], null]);
  assert.deepEqual(s, [{ className: "A", probability: 0.5 }]);
});
