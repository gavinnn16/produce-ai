/*  PRODUCE AI 3.0 — scan result view (used by the scanner and by history).
 *  Shows the fruit and the model's edible/inedible VISUAL classification separately, then a three-state assessment. */
(function () {
  "use strict";
  const PA = (window.PA = window.PA || {}), u = PA.u, esc = u.esc, A = () => PA.assessment, P = () => PA.predictions;
  PA.state = PA.state || {};

  const STATUS_CLS = { edible: "ok", inedible: "bad", uncertain: "warn" };
  const list = a => `<ul class="list">${a.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`;

  /** Context sent to the assistant: classification + assessment + answers. Never contains the image. */
  function contextFor(interp, a, answers) {
    const pr = interp.primary;
    return { fruitKey: interp.fruit && interp.outcome !== "unknown" ? interp.fruit.fruitKey : null,
      classification: { label: pr ? pr.raw : (interp.rawTop && interp.rawTop.raw) || null, status: interp.status, outcome: interp.outcome, confidence: interp.confidence, fruitProbability: interp.fruitProbability,
        top: interp.ranked.slice(0, 5).map(r => ({ label: r.raw, probability: r.probability })) },
      assessment: { state: a.state, signs: a.signs.map(s => s.text), handlingDiscard: a.handling.discard, cautions: a.handling.cautions.concat(a.handling.reasons) }, answers: Object.assign({}, answers) };
  }

  function toJpeg(source, max) {
    const w = source.videoWidth || source.naturalWidth || source.width, h = source.videoHeight || source.naturalHeight || source.height; if (!w || !h) return null;
    const k = Math.min(1, (max || 768) / Math.max(w, h)), c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext("2d").drawImage(source, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", 0.82);
  }

  function specimen(i) {
    const idd = i.outcome === "identified", name = idd ? i.fruit.fruitName : i.outcome === "unknown" ? "Unknown" : i.outcome === "invalid" ? "No result" : "Not sure";
    const st = idd ? i.status : null, stText = st ? st.toUpperCase() : "—";
    const conf = i.outcome === "invalid" ? "—" : u.pct(idd ? i.confidence : (i.rawTop ? i.rawTop.probability : 0));
    return `<div class="specimen" role="group" aria-label="Scan result"><div><small>Fruit identified</small><b>${esc(name)}</b></div><div><small>Model classification</small><b class="${STATUS_CLS[st] || ""}">${esc(stText)}</b></div><div><small>Confidence</small><b>${conf}</b></div></div>
      <p class="small muted mt-s">${i.message ? esc(i.message) : idd ? `The model classified this image as <b>${esc(st)} ${esc(i.fruit.fruitName.toLowerCase())}</b>. This is a <b>visual classification</b>, not a verified food-safety decision.` : ""}</p>`;
  }

  function verdict(a, fruitName) {
    const handling = a.handling.discard ? `<div class="banner bad mt-s" role="alert">${u.icon("alert")}<div><b>Handling concern — discard</b>${list(a.handling.reasons)}</div></div>` : "";
    const cautions = a.handling.cautions.length ? `<div class="banner warn mt-s">${u.icon("alert")}<div><b>Handling cautions</b>${list(a.handling.cautions)}</div></div>` : "";
    const detail = a.state === "spoilage" ? `<h4 class="mt-s">What was identified</h4>${list(a.signs.map(s => s.text))}${a.typicalSigns.length ? `<details class="mt-s"><summary class="small">Typical spoilage signs for ${esc(fruitName.toLowerCase())} (general guidance — not detected in this image)</summary>${list(a.typicalSigns)}</details>` : ""}`
      : a.state === "fresh" ? `<h4 class="mt-s">Possible observations</h4>${list(a.observations)}`
      : `<h4 class="mt-s">Why this is uncertain</h4>${list(a.uncertain.length ? a.uncertain : ["There is not enough information to decide."])}`;
    return `<div class="verdict ${a.state}" role="region" aria-label="Visual assessment"><span class="state-tag">Visual assessment</span><h3>${esc(a.title)}</h3><p>${esc(a.summary)}</p>${detail}<h4 class="mt-s">What to do</h4>${list(a.recommendations)}</div>${handling}${cautions}
      <div class="callout warn mt-s"><b>Important:</b> ${esc(a.disclaimer)}</div>`;
  }

  function predictions(i) {
    const n = Math.max(3, Math.min(14, Number(PA.settings.get("top")) || 5));
    const bars = i.ranked.slice(0, n).map((r, k) => `<div class="bar ${k === 0 ? "top" : ""}"><span title="${esc(r.raw)}">${esc(r.raw)}</span><div class="track"><i style="width:${Math.max(1, r.probability * 100)}%"></i></div><b>${u.pct(r.probability)}</b></div>`).join("");
    let split = "";
    if (i.fruit && i.outcome !== "unknown") {
      const f = i.fruit, other = Math.max(0, 1 - f.probability);
      split = `<div class="mt"><h4 class="mb-s">Score split for ${esc(f.fruitName)}</h4><div class="splitbar" role="img" aria-label="Edible ${u.pct(f.edible)}, inedible ${u.pct(f.inedible)}, other fruits ${u.pct(other)}"><i class="e" style="width:${f.edible * 100}%"></i><i class="n" style="width:${f.inedible * 100}%"></i></div>
        <div class="legend"><span><i style="background:var(--emerald)"></i>Edible ${u.pct(f.edible)}</span><span><i style="background:var(--red)"></i>Inedible ${u.pct(f.inedible)}</span><span><i style="background:var(--line)"></i>Other fruits ${u.pct(other)}</span></div>
        <p class="faint xs mt-s">How the decision is made: the fruit is identified from the combined score of its edible and inedible classes (needs ≥ ${u.pct(i.thresholds.fruitMin)}). Edible vs inedible is reported only if one side holds ≥ ${u.pct(i.thresholds.statusMin)} of that fruit's score; otherwise the result is shown as uncertain rather than forced.</p></div>`;
    }
    return `<div class="bars">${bars}</div>${split}`;
  }

  function fruitInfo(i) {
    const f = i.fruit && i.outcome === "identified" ? u.fruit(i.fruit.fruitKey) : null; if (!f) return "";
    return `<div class="panel"><div class="fruit-hero" style="gap:14px"><img src="${esc(f.image)}" alt="" width="72" height="72" style="width:72px;height:72px"><div class="grow"><h2 class="serif" style="font-weight:600">${esc(f.name)}</h2><div class="sci small">${esc(f.scientific)}</div></div></div>
      <p class="mt-s small">${esc(f.overview.description)}</p><dl class="kv mt-s small"><dt>Storage</dt><dd>${esc(f.storage.refrigerator)}</dd><dt>Did you know</dt><dd>${esc(f.facts[0])}</dd></dl>
      <div class="row mt"><a class="btn ghost sm" href="#encyclopedia/${f.key}">Open ${esc(f.name)} profile</a><a class="btn ghost sm" href="#nutrition">Compare nutrition</a></div></div>`;
  }

  /**
   * mount(el, {interp, source (img/canvas for optional photo description), thumb, readOnly, onSave, onAgain, onAnswers})
   * Returns {answers, assessment}.
   */
  PA.results = {
    contextFor, toJpeg,
    mount(el, o) {
      const interp = o.interp, answers = Object.assign({}, o.answers || {});
      const fruit = () => (interp.fruit ? u.fruit(interp.fruit.fruitKey) : null);
      let a = A().assess(interp, answers, fruit()), ai = null;
      const fname = () => (fruit() ? fruit().name : "fruit");
      const canAI = !o.readOnly && o.source && PA.api.configured() && PA.api.health && PA.api.health.services && PA.api.health.services.assistant.configured;

      el.innerHTML = `<div class="stack" style="display:grid;gap:14px">
        <div>${specimen(interp)}</div>
        <div id="rs-verdict">${verdict(a, fname())}</div>
        ${o.readOnly ? "" : `<div class="panel"><div class="panel-head"><h2>Quick checks</h2><span class="muted xs">Optional — answers update the assessment above</span></div>
          <p class="small muted mb">Appearance alone cannot show whether food is safe. These questions let you add what the camera can’t see. We never ask you to taste anything.</p>
          <div class="qgrid">${["look", "handling"].map(g => `<fieldset style="border:0;padding:0;display:grid;gap:14px"><legend class="small" style="font-weight:600;margin-bottom:8px">${g === "look" ? "What you can see or have noticed" : "How it has been handled"}</legend>${A().QUESTIONS.filter(q => q.group === g).map(q => `<div class="q" data-q="${q.id}"><p id="q-${q.id}">${esc(q.text)}</p><div class="seg" role="radiogroup" aria-labelledby="q-${q.id}">${q.options.map(([v, l]) => `<button type="button" role="radio" aria-checked="${answers[q.id] === v}" data-v="${v}">${esc(l)}</button>`).join("")}</div></div>`).join("")}</fieldset>`).join("")}</div></div>`}
        ${canAI ? `<div class="panel" id="rs-ai"><div class="panel-head"><h2>AI description of this photo</h2><span class="badge plain">Optional</span></div><p class="small muted">Asks Google’s Gemini model (through your PRODUCE AI backend) to describe what is visible. Your photo leaves this device only if you confirm, and only for this request.</p><button class="btn ghost sm mt-s" id="rs-ai-btn" type="button">${u.icon("image")}Describe this photo with AI</button><div id="rs-ai-out" class="mt-s"></div></div>` : ""}
        <div class="panel"><div class="panel-head"><h2>Other possible predictions</h2><span class="muted xs">${interp.ranked.length} classes scored</span></div>${predictions(interp)}</div>
        ${fruitInfo(interp)}
        <div class="row ${o.readOnly ? "" : "stack-m"}">
          ${interp.fruit && interp.outcome !== "unknown" ? `<button class="btn" id="rs-ask" type="button">${u.icon("assistant")}Ask PRODUCE AI about this ${esc(fname().toLowerCase())}</button>` : `<button class="btn" id="rs-ask" type="button">${u.icon("assistant")}Ask PRODUCE AI</button>`}
          ${o.readOnly ? "" : `<button class="btn ghost" id="rs-save" type="button">${u.icon("clock")}Save to history</button><button class="btn ghost" id="rs-again" type="button">${u.icon("camera")}Scan again</button>`}
        </div></div>`;

      const sync = () => { a = A().assess(interp, answers, fruit()); u.$("#rs-verdict", el).innerHTML = verdict(a, fname()); PA.state.scan = Object.assign(contextFor(interp, a, answers), { at: Date.now() }); if (o.onAnswers) o.onAnswers(answers, a); };
      PA.state.scan = Object.assign(contextFor(interp, a, answers), { at: Date.now() });
      u.$$(".q", el).forEach(q => q.addEventListener("click", e => {
        const b = e.target.closest("button[data-v]"); if (!b) return; const id = q.dataset.q, on = b.getAttribute("aria-checked") === "true";
        u.$$("button", q).forEach(x => x.setAttribute("aria-checked", "false"));
        if (on) delete answers[id]; else { answers[id] = b.dataset.v; b.setAttribute("aria-checked", "true"); }
        sync();
      }));
      u.$("#rs-ask", el).addEventListener("click", () => { PA.state.assistantFruit = interp.fruit && interp.outcome !== "unknown" ? interp.fruit.fruitKey : null; PA.state.fromScan = true; location.hash = "#assistant"; });
      if (!o.readOnly) {
        u.$("#rs-save", el).addEventListener("click", async e => { e.target.disabled = true; if (o.onSave) await o.onSave(a, answers); });
        u.$("#rs-again", el).addEventListener("click", () => o.onAgain && o.onAgain());
      }
      const aiBtn = u.$("#rs-ai-btn", el);
      if (aiBtn) aiBtn.addEventListener("click", async () => {
        const ok = await u.modal({ title: "Send this photo to an AI service?", body: `<p>A reduced-size copy of this photo will be sent to your PRODUCE AI backend, which forwards it to <b>Google’s Gemini API</b> to describe what is visible.</p><p class="small muted">PRODUCE AI does not store it. Google’s terms and privacy policy apply to what is sent. Don’t send photos that show people or personal information. The result is a description, never a safety check.</p>`, actions: [{ label: "Cancel", value: false, cls: "ghost" }, { label: "Send photo", value: true }] });
        if (!ok) return;
        const img = toJpeg(o.source, 768), out = u.$("#rs-ai-out", el); if (!img) { out.innerHTML = `<div class="banner warn">${u.icon("alert")}<div>The photo could not be prepared.</div></div>`; return; }
        aiBtn.disabled = true; out.innerHTML = `<span class="spinner"></span> Asking the AI…`;
        const r = await PA.api.post("/api/food-assessment", { fruit: interp.fruit ? interp.fruit.fruitKey : undefined, predictions: interp.ranked.map(x => ({ className: x.raw, probability: x.probability })), answers, image: img, imageConsent: true }, { timeoutMs: 40000 });
        aiBtn.disabled = false;
        if (!r.ok) { out.innerHTML = `<div class="banner warn">${u.icon("alert")}<div><b>Couldn’t get a description</b>${esc(r.error.message)}</div></div>`; return; }
        const d = r.data.ai; if (!d) { out.innerHTML = `<p class="muted small">No description was returned.</p>`; return; }
        if (!d.structured) { out.innerHTML = `<div class="callout">${esc(d.text)}</div><p class="faint xs mt-s">AI-generated · ${esc(d.model)}</p>`; return; }
        const map = s => (/mou?ld|fuzz/i.test(s) ? "mould" : /leak|slim|mush|ooz/i.test(s) ? "texture" : null);
        out.innerHTML = `<div class="callout"><b>Image quality:</b> ${esc(d.imageQuality)}${d.observations.length ? `<h4 class="mt-s">Visible</h4>${list(d.observations)}` : ""}${d.possibleSpoilageSigns.length ? `<h4 class="mt-s">Possible spoilage signs the AI noticed</h4><ul class="list">${d.possibleSpoilageSigns.map(s => `<li>${esc(s)} ${map(s) ? `<button class="btn ghost sm" data-mark="${map(s)}" type="button">I see this too</button>` : ""}</li>`).join("")}</ul>` : ""}${d.limitations.length ? `<h4 class="mt-s">Limits</h4>${list(d.limitations)}` : ""}</div><p class="faint xs mt-s">AI-generated by ${esc(d.model)}; it can be wrong. It does not change the assessment unless you confirm a sign yourself.</p>`;
        u.$$("[data-mark]", out).forEach(b => b.addEventListener("click", () => { const q = u.$(`.q[data-q="${b.dataset.mark}"] button[data-v="yes"]`, el); if (q) q.click(); b.disabled = true; }));
      });
      return { answers, get assessment() { return a; } };
    }
  };
})();
