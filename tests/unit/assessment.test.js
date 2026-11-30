const test = require("node:test"), assert = require("node:assert/strict");
const P = require("../../js/predictions.js"), A = require("../../js/assessment.js"), F = require("../../data/fruits.js");
const mk = over => P.EXPECTED_LABELS.map(l => ({ className: l, probability: over[l] || 0 }));
const edible = P.interpret(mk({ "Edible Strawberry": 0.95, "Inedible Strawberry": 0.03, "Edible Apple": 0.02 }));
const inedible = P.interpret(mk({ "Inedible Strawberry": 0.93, "Edible Strawberry": 0.05, "Edible Apple": 0.02 }));
const split = P.interpret(mk({ "Edible Strawberry": 0.5, "Inedible Strawberry": 0.45, "Edible Apple": 0.05 }));
const unknown = P.interpret(mk({ "Edible Apple": 0.1, "Edible Banana": 0.1, "Edible Orange": 0.1 }));
const sb = F.find("strawberry");

test("edible + confident + no reports -> visually fresh, never worded as 'safe'", () => {
  const r = A.assess(edible, {}, sb); assert.equal(r.state, "fresh"); assert.equal(r.severity, "ok");
  // the disclaimer legitimately contains the negated phrase "does not confirm that food is safe", so check the affirmative fields only
  const text = [r.title, r.summary, ...r.observations, ...r.recommendations].join(" ").toLowerCase();
  const UNSAFE_CLAIM = /\b(is|are|looks|seems) (completely |totally |perfectly )?safe\b|guaranteed? safe\b|100% safe/;
  assert.ok(!UNSAFE_CLAIM.test(text), text);
  assert.ok(UNSAFE_CLAIM.test("this fruit is safe to eat"), "guard regex must actually detect an unsafe claim");
  assert.match(r.disclaimer, /does not confirm that food is safe/);
});
test("inedible -> visible spoilage signs, with 'do not eat/taste' advice", () => {
  const r = A.assess(inedible, {}, sb); assert.equal(r.state, "spoilage"); assert.equal(r.severity, "danger");
  assert.match(r.recommendations.join(" "), /Do not eat it/); assert.ok(r.signs.some(s => s.source === "model")); assert.ok(r.typicalSigns.length > 0);
});
test("split edible/inedible scores or unknown image -> unable to determine", () => {
  assert.equal(A.assess(split, {}, sb).state, "undetermined"); assert.equal(A.assess(unknown, {}, sb).state, "undetermined");
  assert.equal(A.assess(null, {}, sb).state, "undetermined");
});
test("a user-reported hard sign overrides an 'edible' model result", () => {
  for (const q of ["mould", "texture", "smell", "pests"]) { const r = A.assess(edible, { [q]: "yes" }, sb); assert.equal(r.state, "spoilage", q); assert.equal(r.signs[0].source, "user"); }
});
test("'not sure' about a hard sign downgrades fresh to unable to determine", () => {
  assert.equal(A.assess(edible, { mould: "unsure" }, sb).state, "undetermined");
  assert.equal(A.assess(edible, { mould: "no", texture: "no", smell: "no", pests: "no" }, sb).state, "fresh");
});
test("handling concerns are reported separately from appearance", () => {
  const r = A.assess(edible, { cut: "yes", outHours: "yes" }, sb);
  assert.equal(r.state, "fresh"); assert.equal(r.handling.discard, true); assert.equal(r.severity, "caution"); assert.match(r.recommendations[0], /discard/i);
  assert.equal(A.assess(edible, { contaminated: "yes" }, sb).handling.discard, true);
});
test("storage cautions use the fruit's own typical shelf life", () => {
  assert.ok(A.assess(edible, { refrigerated: "yes", stored: "over7" }, sb).handling.cautions.length > 0);      // strawberry: ~7 d
  assert.equal(A.assess(edible, { refrigerated: "yes", stored: "over7" }, F.find("apple")).handling.cautions.length, 0); // apple: ~28 d
  assert.ok(A.assess(edible, { refrigerated: "no", cut: "no" }, sb).handling.cautions.length > 0);              // strawberries need the fridge
});
test("no question asks anyone to taste food", () => {
  for (const q of A.QUESTIONS) assert.ok(!/\btaste\b/i.test(q.text.replace(/do not taste|don't taste/gi, "")), q.id);
});
test("answered/followUps bookkeeping", () => {
  const r = A.assess(edible, { mould: "no" }, sb); assert.equal(r.answered, 1); assert.equal(r.followUps.length, A.QUESTIONS.length - 1);
});
