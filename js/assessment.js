/*  PRODUCE AI — visual food-quality assessment (pure logic; browser, Node tests and the Worker share it).
 *  Three states, per the spec: fresh | spoilage | undetermined.
 *  IMPORTANT: this never says food is "safe". "fresh" means only that no obvious visible spoilage signs were identified.
 *  Handling concerns (time/temperature, contamination) are reported separately because appearance cannot show them. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else (root.PA = root.PA || {}).assessment = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const DISCLAIMER = "This describes a visual classification only. It does not confirm that food is safe to eat. Appearance cannot show bacteria, viruses, toxins, chemical residues or internal decay. When in doubt, throw it out.";
  const YNU = [["yes", "Yes"], ["no", "No"], ["unsure", "Not sure"]];
  /* Follow-up questions. None asks anyone to taste or sniff-test questionable food. */
  const QUESTIONS = [
    { id: "mould", group: "look", text: "Is there visible mould (fuzzy white, green, blue or grey growth)?", options: YNU, hard: true, sign: "You reported visible mould." },
    { id: "texture", group: "look", text: "Is any part slimy, leaking juice or unusually mushy?", options: YNU, hard: true, sign: "You reported a slimy, leaking or mushy area." },
    { id: "smell", group: "look", text: "Have you noticed an unusual smell — sour, fermented or musty? (Don't sniff mouldy food to check.)", options: YNU, hard: true, sign: "You reported an unusual sour, fermented or musty smell." },
    { id: "pests", group: "look", text: "Do you see insects, larvae or webbing on or in the fruit?", options: YNU, hard: true, sign: "You reported insects, larvae or webbing." },
    { id: "cut", group: "handling", text: "Has the fruit been cut, peeled or opened?", options: [["yes", "Yes"], ["no", "No"]] },
    { id: "outHours", group: "handling", text: "Has it been out at room temperature for more than 2 hours (1 hour in hot weather above about 32 °C)?", options: YNU },
    { id: "refrigerated", group: "handling", text: "Was it refrigerated when it needed to be?", options: YNU },
    { id: "stored", group: "handling", text: "About how long has it been stored since purchase or picking?", options: [["under3", "Under 3 days"], ["3to7", "3–7 days"], ["over7", "Over a week"], ["unsure", "Not sure"]] },
    { id: "contaminated", group: "handling", text: "Has it touched anything that could contaminate it (raw meat juices, dirty surfaces, floodwater)?", options: YNU }
  ];
  const STORED_LOWER = { under3: 0, "3to7": 3, over7: 7 };

  const STATE_TEXT = {
    fresh: { title: "Visually fresh", summary: "No obvious visible spoilage signs were identified." },
    spoilage: { title: "Visible spoilage signs", summary: "The image or your observations indicate visible signs of spoilage." },
    undetermined: { title: "Unable to determine", summary: "The image or available information is not enough to decide." }
  };

  /**
   * @param result   output of predictions.interpret()
   * @param answers  {questionId: option} from the follow-up questions (may be empty)
   * @param fruit    optional {name, storage:{typical:{roomDaysMax,fridgeDaysMax}, needsFridge}, quality:{normal,spoilage,handling}}
   */
  function assess(result, answers, fruit) {
    const a = answers || {};
    const name = (fruit && fruit.name) || (result && result.fruit && result.fruit.fruitName) || "fruit";
    const lower = name.toLowerCase();
    const signs = [], uncertain = [], observations = [];
    const hardYes = QUESTIONS.filter(q => q.hard && a[q.id] === "yes");
    const hardUnsure = QUESTIONS.filter(q => q.hard && a[q.id] === "unsure");
    hardYes.forEach(q => signs.push({ code: q.id, source: "user", text: q.sign }));

    const identified = result && result.outcome === "identified";
    const modelInedible = identified && result.status === "inedible";
    const modelEdible = identified && result.status === "edible";
    const conf = result && result.confidence != null ? Math.round(result.confidence * 100) : null;
    if (modelInedible) signs.push({ code: "model", source: "model", text: `The model classified this image as inedible ${lower}${conf != null ? " (" + conf + "% confidence)" : ""}. It cannot name the specific visual signs behind that classification.` });

    let state;
    if (hardYes.length || modelInedible) state = "spoilage";
    else {
      if (!result || result.outcome === "invalid") uncertain.push("The model did not return a usable result.");
      else if (result.outcome === "unknown") uncertain.push("The image does not clearly match any of the seven supported fruits.");
      else if (result.outcome === "uncertain") uncertain.push("The model is not confident enough to identify the fruit.");
      else if (result.status === "uncertain") uncertain.push(`The model is unsure whether this ${lower} is edible or inedible — its scores are split.`);
      if (hardUnsure.length) uncertain.push("You weren't sure about: " + hardUnsure.map(q => q.text.split(" (")[0].replace(/\?$/, "").toLowerCase()).join("; ") + ". Check closely in good light.");
      state = uncertain.length ? "undetermined" : "fresh";
    }

    if (state === "fresh") {
      observations.push(`The model classified the image as edible ${lower}${conf != null ? " with " + conf + "% confidence" : ""}.`);
      if (fruit && fruit.quality && fruit.quality.normal) observations.push(`Often normal on ${lower} (not spoilage): ${fruit.quality.normal.slice(0, 2).join("; ").toLowerCase()}.`);
    }

    /* handling: separate from appearance */
    const handling = { discard: false, reasons: [], cautions: [] };
    if (a.cut === "yes" && a.outHours === "yes") { handling.discard = true; handling.reasons.push("Cut fruit left at room temperature for more than 2 hours (1 hour in hot weather). Food-safety guidance is to discard it, however it looks."); }
    if (a.contaminated === "yes") { handling.discard = true; handling.reasons.push("Fruit that touched raw meat, poultry or seafood juices, or floodwater, should be discarded rather than washed."); }
    const st = (fruit && fruit.storage) || {};
    if (a.refrigerated === "no" && (a.cut === "yes" || st.needsFridge)) handling.cautions.push(`${a.cut === "yes" ? "Cut fruit" : name} needs to be kept cold; storage without refrigeration shortens safe, good-quality life.`);
    if (a.outHours === "yes" && a.cut !== "yes" && st.needsFridge) handling.cautions.push(`${name} that has been out for hours has lost quality and may spoil quickly. Inspect it closely and refrigerate what is sound.`);
    if (a.stored && STORED_LOWER[a.stored] != null && st.typical) {
      const limit = a.refrigerated === "yes" ? st.typical.fridgeDaysMax : st.typical.roomDaysMax;
      if (limit != null && STORED_LOWER[a.stored] >= limit) handling.cautions.push(`That is at or beyond the typical storage time for whole ${lower} (about ${limit} days${a.refrigerated === "yes" ? " refrigerated" : " at room temperature"}). Inspect carefully.`);
    }

    const recommendations = [];
    if (state === "spoilage") {
      recommendations.push("Do not eat it, and do not taste it to check.");
      recommendations.push("Don't sniff mouldy food — mould spores can irritate the airways. Moulds can spread beyond what you see and some produce toxins.");
      recommendations.push("Discard it in a sealed bag, then wash your hands, the surface and any container it touched. Check nearby produce for mould.");
    } else if (state === "undetermined") {
      recommendations.push("Take another photo in bright, even light, with the whole fruit in frame on a plain background, and scan more than one side.");
      recommendations.push("Look for mould, leaking, slimy or very soft areas, and discard the fruit if you find any.");
      recommendations.push("When in doubt, throw it out.");
    } else {
      recommendations.push("Wash under cool running water just before eating or cutting (no soap), and use a clean cutting board.");
      recommendations.push("Refrigerate cut fruit within 2 hours and keep the refrigerator at 4 °C (40 °F) or colder.");
      recommendations.push("A fresh appearance does not guarantee safety. Still discard anything that smells off or shows mould.");
    }
    if (handling.discard) recommendations.unshift("Handling concern: see below — discard regardless of how it looks.");

    const answered = QUESTIONS.filter(q => a[q.id] != null).length;
    const followUps = QUESTIONS.filter(q => a[q.id] == null).map(q => q.id);
    const severity = state === "spoilage" ? "danger" : (state === "undetermined" || handling.discard || handling.cautions.length) ? "caution" : "ok";
    return Object.assign({ state, severity, signs, uncertain, observations, handling, recommendations, followUps, answered, disclaimer: DISCLAIMER,
      typicalSigns: (fruit && fruit.quality && fruit.quality.spoilage) || [] }, STATE_TEXT[state]);
  }

  return { DISCLAIMER, QUESTIONS, STATE_TEXT, assess };
});
