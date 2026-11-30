/*  PRODUCE AI 3.0 — nutrition data layer (live USDA via backend, static fallback) and the Nutrition page. */
(function () {
  "use strict";
  const PA = (window.PA = window.PA || {}), u = PA.u, esc = u.esc, NUT = window.PRODUCE_NUTRITION;
  PA.pages = PA.pages || {};
  let cache = null, pending = null;

  const staticSet = reason => ({ mode: "static", reason, foods: Object.fromEntries(Object.keys(NUT.values).map(k => [k, { values: NUT.values[k] }])), meta: NUT.meta });

  PA.nutrition = {
    NUTRIENTS: NUT.NUTRIENTS,
    /** Resolves to {mode:'live'|'partial'|'static', foods:{key:{values,description,fdcId,publishedDate,meta}}, reason?, fetchedAt?} — never rejects. */
    load(force) {
      if (cache && !force && cache.mode !== "static") return Promise.resolve(cache);
      if (pending) return pending;
      pending = (async () => {
        if (!PA.api.configured()) return staticSet("The backend is not connected.");
        const r = await PA.api.get("/api/nutrition");
        if (!r.ok) return staticSet(r.error.message);
        const d = r.data, keys = Object.keys(d.foods), live = Object.assign({}, d.foods);
        const times = keys.map(k => d.foods[k].meta && d.foods[k].meta.fetchedAt).filter(Boolean).sort();
        PA.api.checked("nutrition", new Date().toISOString());
        return { mode: d.partial ? "partial" : "live", foods: Object.assign(staticSet().foods, live), liveKeys: keys, errors: d.errors, fetchedAt: times[0] || null, cacheKinds: keys.map(k => d.foods[k].meta && d.foods[k].meta.cache) };
      })().then(r => { cache = r; return r; }).finally(() => { pending = null; });
      return pending;
    },
    isLive(set, key) { return set.mode !== "static" && (set.liveKeys || []).includes(key); },
    banner(set) {
      if (set.mode === "static") return `<div class="banner warn">${u.icon("alert")}<div><b>Showing static reference values</b>Live USDA data could not be retrieved${set.reason ? " — " + esc(set.reason.replace(/\.$/, "")) : ""}. The numbers below are approximate values bundled with the app, not live data.</div></div>`;
      const cached = (set.cacheKinds || []).includes("memory");
      return `<div class="banner ok">${u.icon("check")}<div><b>Live data from USDA FoodData Central</b>${set.fetchedAt ? `Oldest value retrieved ${esc(u.dateTime(set.fetchedAt))} (${esc(u.ago(set.fetchedAt))})${cached ? " — some values come from the server's short-term cache" : ""}.` : ""} ${set.mode === "partial" ? `<span class="badge warn plain">Partial: ${Object.keys(set.errors || {}).length} fruit(s) fell back to static values</span>` : ""}</div></div>`;
    }
  };

  /* ---------------- page ---------------- */
  let sel = new Set(["apple", "banana", "orange", "grape", "strawberry", "guava", "pomegranate"]), metric = "kcal";
  PA.pages.nutrition = {
    title: "Nutrition",
    render(el) {
      el.innerHTML = `<div class="page-head"><h1>Nutrition</h1><p>Compare the seven supported fruits. All values are <b>per 100 g of edible portion</b> of the raw fruit, so they can be compared directly. Missing values show “—”, never zero.</p></div><div id="nu-body"><div class="grid">${PA.fresh.skeleton(2)}</div></div>`;
      PA.nutrition.load().then(set => { if (u.$("#nu-body", el)) draw(el, set); });
    }
  };
  function draw(el, set) {
    const F = window.PRODUCE_FRUITS.fruits, N = PA.nutrition.NUTRIENTS, body = u.$("#nu-body", el);
    const chosen = () => F.filter(f => sel.has(f.key));
    body.innerHTML = `${PA.nutrition.banner(set)}
      <div class="panel mt"><div class="panel-head"><h2>Choose fruits and a nutrient</h2></div>
        <div class="chips" role="group" aria-label="Fruits to compare">${F.map(f => `<button class="chip" data-k="${f.key}" aria-pressed="${sel.has(f.key)}">${esc(f.name)}</button>`).join("")}</div>
        <label class="field mt-s" style="max-width:300px">Nutrient<select id="nu-metric">${N.map(n => `<option value="${n.key}" ${n.key === metric ? "selected" : ""}>${esc(n.label)} (${esc(n.unit)})</option>`).join("")}</select></label></div>
      <div class="grid g2 mt"><div class="panel"><div class="panel-head"><h2 id="nu-title"></h2></div><div id="nu-bars"></div></div>
        <div class="panel"><div class="panel-head"><h2>Macronutrients</h2><span class="muted xs">g per 100 g</span></div><div id="nu-macro"></div></div></div>
      <div class="panel mt"><div class="panel-head"><h2>Full comparison</h2><span class="muted xs">per 100 g edible portion</span></div><div class="table-wrap"><table id="nu-table"></table></div></div>
      <div class="panel mt"><h2>Where these numbers come from</h2><div id="nu-src"></div></div>`;
    const redraw = () => {
      const fs = chosen(), m = N.find(n => n.key === metric);
      u.$("#nu-title", body).textContent = `${m.label} (${m.unit} per 100 g)`;
      const items = fs.map(f => ({ label: f.name, value: set.foods[f.key].values[metric] })).sort((a, b) => (b.value == null) - (a.value == null) || b.value - a.value);
      u.$("#nu-bars", body).innerHTML = fs.length ? PA.charts.hbars(items, { unit: m.unit, digits: m.unit === "mg" || m.unit === "µg" || m.key === "kcal" ? 1 : 1, label: m.label + " per 100 grams" }) : PA.charts.empty("No fruit selected", "Choose at least one fruit above.");
      u.$("#nu-macro", body).innerHTML = fs.length ? PA.charts.macros(fs.map(f => Object.assign({ label: f.name }, set.foods[f.key].values))) : PA.charts.empty("No fruit selected", "Choose at least one fruit above.");
      u.$("#nu-table", body).innerHTML = fs.length ? `<thead><tr><th>Nutrient</th>${fs.map(f => `<th class="num">${esc(f.name)}</th>`).join("")}</tr></thead><tbody>${N.map(n => `<tr><td>${esc(n.label)} <span class="faint xs">${esc(n.unit)}</span></td>${fs.map(f => `<td class="num">${u.num(set.foods[f.key].values[n.key], n.unit === "g" || n.key === "kcal" ? 1 : 1)}</td>`).join("")}</tr>`).join("")}</tbody>` : `<tbody><tr><td class="muted">Choose at least one fruit.</td></tr></tbody>`;
    };
    u.$$(".chip[data-k]", body).forEach(b => b.addEventListener("click", () => { const k = b.dataset.k; sel.has(k) ? sel.delete(k) : sel.add(k); b.setAttribute("aria-pressed", sel.has(k)); redraw(); }));
    u.$("#nu-metric", body).addEventListener("change", e => { metric = e.target.value; redraw(); });
    redraw();
    u.$("#nu-src", body).innerHTML = set.mode === "static"
      ? `<p class="small muted">${esc(NUT.meta.note)} Approximate values modelled on USDA FoodData Central SR Legacy entries. <a href="https://fdc.nal.usda.gov/" target="_blank" rel="noopener noreferrer">Verify at FoodData Central</a>.</p>`
      : `<p class="small muted">Retrieved through the PRODUCE AI backend from <a href="https://fdc.nal.usda.gov/" target="_blank" rel="noopener noreferrer">USDA FoodData Central</a>, using the generic raw-fruit entry for each fruit (USDA “SR Legacy”). SR Legacy is USDA’s final Standard Reference release and is no longer updated, so the record date below is the entry’s original publication, not a recent measurement. Individual fruit varies with cultivar, ripeness and growing conditions.</p>
        <div class="table-wrap mt-s"><table><thead><tr><th>Fruit</th><th>USDA food entry</th><th>FDC ID</th><th>Record date</th><th>Origin</th></tr></thead><tbody>${F.map(f => { const d = set.foods[f.key], live = PA.nutrition.isLive(set, f.key); return `<tr><td>${esc(f.name)}</td><td>${live ? esc(d.description) : "—"}</td><td>${live ? `<a href="${u.safeUrl(d.detailUrl)}" target="_blank" rel="noopener noreferrer">${esc(d.fdcId)}</a>` : "—"}</td><td>${live ? esc(u.date(d.publishedDate)) : "—"}</td><td>${live ? (d.meta.cache === "live" ? `<span class="badge ok">Live</span>` : `<span class="badge info">Cached ${esc(u.ago(d.meta.fetchedAt))}</span>`) : `<span class="badge plain">Static</span>`}</td></tr>`; }).join("")}</tbody></table></div>`;
  }
})();
