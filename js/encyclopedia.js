/*  PRODUCE AI 3.0 — seven-fruit encyclopedia (static educational information; nutrition tab can show live USDA data). */
(function () {
  "use strict";
  const PA = (window.PA = window.PA || {}), u = PA.u, esc = u.esc;
  PA.pages = PA.pages || {};
  const favs = () => u.store.get("pa_favs", []), setFavs = a => u.store.set("pa_favs", a);
  const li = a => `<ul class="list">${(a || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul>`;
  const RATING = { well: ["ok", "Well suited"], possible: ["warn", "Possible with care"], container: ["warn", "Container / indoors"], no: ["bad", "Not practical"] };
  const shift = (months, shiftable) => (PA.settings.get("hemisphere") === "south" && shiftable ? months.map(m => ((m + 5) % 12) + 1) : months);
  const monthNow = () => new Date().getMonth() + 1;
  PA.seasonRows = () => window.PRODUCE_FRUITS.fruits.map(f => ({ name: f.name, key: f.key, harvest: shift(f.season.harvest, f.season.shift), peak: shift(f.season.peak, f.season.shift), note: f.season.note, always: f.season.harvest.length === 12 && !f.season.peak.length }));

  /* ---------------- index ---------------- */
  function index(el) {
    const F = window.PRODUCE_FRUITS.fruits; let q = "", onlyFav = false;
    el.innerHTML = `<div class="page-head"><h1>Fruit Encyclopedia</h1><p>Seven fruits, each with its own overview, nutrition, growing guide, storage advice and food-quality notes. This is <b>static educational information</b>, not live data.</p></div>
      <div class="row mb"><label class="grow field" style="min-width:220px"><span class="sr-only">Search fruits</span><input type="search" id="en-q" placeholder="Search by name, variety or scientific name" aria-label="Search fruits"></label><button class="chip" id="en-fav" aria-pressed="false">${u.icon("heart", 'style="width:15px;height:15px"')} Favourites</button><a class="btn ghost sm" href="#nutrition">Compare nutrition</a></div>
      <div id="en-grid" class="grid g3"></div>
      <div class="panel mt-l"><div class="panel-head"><h2>Seasonal harvest calendar</h2><div class="seg" role="radiogroup" aria-label="Hemisphere"><button role="radio" aria-checked="${PA.settings.get("hemisphere") !== "south"}" data-h="north">Northern</button><button role="radio" aria-checked="${PA.settings.get("hemisphere") === "south"}" data-h="south">Southern</button></div></div><div id="en-cal"></div><div id="en-now" class="mt"></div>
        <p class="faint xs mt-s">Typical harvest windows for temperate/subtropical production regions in the chosen hemisphere. Tropical fruits fruit year-round. This is general seasonal knowledge — <b>not live grocery inventory</b>; imports mean most fruit is on shelves all year.</p></div>`;
    const grid = u.$("#en-grid", el);
    const draw = () => {
      const fv = favs(), s = q.toLowerCase();
      const rows = F.filter(f => (!onlyFav || fv.includes(f.key)) && (!s || [f.name, f.scientific, f.family, ...f.aliases, ...f.overview.varieties.map(v => v.name)].join(" ").toLowerCase().includes(s)));
      grid.innerHTML = rows.length ? rows.map(f => `<a class="fruit-tile" href="#encyclopedia/${f.key}"><div class="row between" style="align-items:flex-start">${u.fruitImg(f)}${fv.includes(f.key) ? `<span class="badge ok plain" title="Favourite">★ Favourite</span>` : ""}</div><div><h3>${esc(f.name)}</h3><div class="sci small">${esc(f.scientific.split(" (")[0])}</div></div><p>${esc(f.tagline)}</p></a>`).join("") : `<div class="empty" style="grid-column:1/-1"><b>No fruit matches “${esc(q)}”</b>This app covers exactly seven fruits: ${F.map(f => f.name).join(", ")}.</div>`;
    };
    const cal = () => {
      const rows = PA.seasonRows(), m = monthNow();
      u.$("#en-cal", el).innerHTML = PA.charts.calendar(rows, m);
      const now = rows.filter(r => r.always || r.harvest.includes(m)), peak = rows.filter(r => r.peak.includes(m));
      u.$("#en-now", el).innerHTML = `<p class="small"><b>This month (${new Date().toLocaleString(undefined, { month: "long" })}):</b> ${peak.length ? `peak harvest — ${peak.map(r => esc(r.name)).join(", ")}. ` : "no fruit is at peak harvest in the chosen hemisphere. "}${now.length ? `In a typical harvest window or produced year-round — ${now.map(r => esc(r.name)).join(", ")}.` : ""}</p>`;
    };
    u.$("#en-q", el).addEventListener("input", u.debounce(e => { q = e.target.value.trim(); draw(); }, 120));
    u.$("#en-fav", el).addEventListener("click", e => { onlyFav = !onlyFav; e.currentTarget.setAttribute("aria-pressed", onlyFav); draw(); });
    u.$$("[data-h]", el).forEach(b => b.addEventListener("click", () => { PA.settings.set("hemisphere", b.dataset.h); u.$$("[data-h]", el).forEach(x => x.setAttribute("aria-checked", x === b)); cal(); }));
    draw(); cal();
  }

  /* ---------------- detail ---------------- */
  const TABS = [["overview", "Overview"], ["nutrition", "Nutrition"], ["growing", "Growing"], ["storage", "Storage"], ["quality", "Food quality"], ["facts", "Facts & season"]];
  function detail(el, key) {
    const f = u.fruit(key); if (!f) { el.innerHTML = `<div class="empty"><b>Unknown fruit</b>This app covers: ${window.PRODUCE_FRUITS.fruits.map(x => `<a href="#encyclopedia/${x.key}">${esc(x.name)}</a>`).join(", ")}.<br><a href="#encyclopedia">Back to the encyclopedia</a></div>`; return; }
    let tab = "overview";
    const isFav = () => favs().includes(f.key);
    el.innerHTML = `<p class="small mb-s"><a href="#encyclopedia">← All fruits</a></p>
      <div class="fruit-hero mb"><img src="${esc(f.image)}" alt="${esc(f.name)} illustration" width="104" height="104"><div class="grow"><h1>${esc(f.name)}</h1><div class="sci">${esc(f.scientific)}</div><p class="muted small mt-s">${esc(f.family)} · ${esc(f.fruitType)} · ${esc(f.tagline)}</p></div></div>
      <div class="row mb no-print"><a class="btn sm" href="#assistant" id="en-ask">${u.icon("assistant")}Ask the assistant</a><a class="btn ghost sm" href="#scanner">${u.icon("scanner")}Scan a ${esc(f.name.toLowerCase())}</a><button class="btn ghost sm" id="en-favbtn" type="button" aria-pressed="${isFav()}">${u.icon("heart")}<span>${isFav() ? "Favourited" : "Favourite"}</span></button><button class="btn ghost sm" id="en-print" type="button">${u.icon("print")}Print</button><button class="btn ghost sm" id="en-json" type="button">${u.icon("download")}Download JSON</button></div>
      <div class="tabs no-print" role="tablist" aria-label="${esc(f.name)} sections">${TABS.map(([k, l]) => `<button role="tab" id="t-${k}" aria-selected="${k === tab}" aria-controls="tp" data-t="${k}" tabindex="${k === tab ? 0 : -1}">${l}</button>`).join("")}</div>
      <div id="tp" role="tabpanel" tabindex="0"></div>`;
    const panel = u.$("#tp", el);
    const sources = () => `<div class="panel mt"><h2>Sources</h2><ul class="src-list">${f.sources.map(s => `<li><a href="${u.safeUrl(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a></li>`).join("")}</ul><p class="faint xs mt-s">Growing and storage figures are broad, widely published ranges compiled for this app and shown as static educational information; cultivar, climate and local conditions vary. Check your local extension service or agriculture department for region-specific advice.</p></div>`;

    const views = {
      overview: () => `<div class="grid g2"><div class="panel"><h2>About</h2><p>${esc(f.overview.description)}</p><dl class="kv mt-s"><dt>Origin</dt><dd>${esc(f.overview.origin)}</dd><dt>Scientific name</dt><dd class="sci">${esc(f.scientific)}</dd><dt>Family</dt><dd>${esc(f.family)}</dd></dl></div>
        <div class="panel"><h2>Common varieties</h2><ul class="list plain" style="gap:8px">${f.overview.varieties.map(v => `<li><b>${esc(v.name)}</b><br><span class="muted small">${esc(v.note)}</span></li>`).join("")}</ul></div>
        <div class="panel"><h2>Interesting characteristics</h2>${li(f.overview.characteristics)}</div>
        <div class="panel"><h2>Telling it apart from look-alikes</h2><ul class="list plain" style="gap:8px">${f.overview.similar.map(s => `<li><b>${esc(s.name)}</b><br><span class="muted small">${esc(s.how)}</span></li>`).join("")}</ul></div></div>${sources()}`,
      nutrition: async () => {
        panel.innerHTML = `<div class="panel"><div class="skel" style="width:40%"></div><div class="skel mt-s"></div><div class="skel mt-s" style="width:70%"></div></div>`;
        const set = await PA.nutrition.load(); if (tab !== "nutrition") return;
        const N = PA.nutrition.NUTRIENTS, v = set.foods[f.key].values, all = window.PRODUCE_FRUITS.fruits;
        const rank = n => { const vals = all.map(x => set.foods[x.key].values[n.key]).filter(x => x != null).sort((a, b) => b - a); return v[n.key] == null ? "—" : `${vals.indexOf(v[n.key]) + 1} of ${vals.length}`; };
        panel.innerHTML = `${PA.nutrition.banner(set)}<div class="grid g2 mt"><div class="panel"><div class="panel-head"><h2>Nutrition facts</h2><span class="muted xs">per 100 g edible portion</span></div><div class="table-wrap"><table><thead><tr><th>Nutrient</th><th class="num">Amount</th><th class="num">Rank among the 7</th></tr></thead><tbody>${N.map(n => `<tr><td>${esc(n.label)}</td><td class="num">${u.num(v[n.key])} ${esc(n.unit)}</td><td class="num muted">${rank(n)}</td></tr>`).join("")}</tbody></table></div><p class="faint xs mt-s">“—” means the source did not report the value (not zero). Rank 1 = highest.</p></div>
          <div class="grid" style="align-content:start"><div class="panel"><h2>Highlights</h2>${li(f.nutritionNotes.highlights)}</div><div class="panel"><h2>Notable compounds</h2>${li(f.nutritionNotes.compounds)}</div><div class="panel"><h2>Macronutrients</h2>${PA.charts.macros([Object.assign({ label: f.name }, v)])}</div></div></div>
          ${PA.nutrition.isLive(set, f.key) ? `<p class="small muted mt">USDA entry: ${esc(set.foods[f.key].description)} (FDC ID <a href="${u.safeUrl(set.foods[f.key].detailUrl)}" target="_blank" rel="noopener noreferrer">${esc(set.foods[f.key].fdcId)}</a>, record date ${esc(u.date(set.foods[f.key].publishedDate))}).</p>` : ""}${sources()}`;
      },
      growing: () => {
        const g = f.growing, zone = PA.settings.get("climate"), cl = window.PRODUCE_FRUITS.climates;
        const suit = cl.map(c => { const s = g.suitability[c.key], r = RATING[s.rating]; return `<tr class="${c.key === zone ? "on" : ""}"><td><b>${esc(c.label)}</b><br><span class="faint xs">${esc(c.hint)}</span></td><td><span class="badge ${r[0]}">${r[1]}</span></td><td class="small">${esc(s.note)}</td></tr>`; }).join("");
        const mine = zone ? g.suitability[zone] : null;
        return `<div class="panel"><div class="panel-head"><h2>Can I grow it where I live?</h2><label class="field" style="min-width:230px"><span class="sr-only">My climate</span><select id="en-zone"><option value="">Choose my climate…</option>${cl.map(c => `<option value="${c.key}" ${c.key === zone ? "selected" : ""}>${esc(c.label)}</option>`).join("")}</select></label></div>
          ${mine ? `<div class="banner ${RATING[mine.rating][0] === "ok" ? "ok" : RATING[mine.rating][0]}">${u.icon(mine.rating === "well" ? "check" : "info")}<div><b>${esc(cl.find(c => c.key === zone).label)}: ${RATING[mine.rating][1].toLowerCase()}</b>${esc(mine.note)}</div></div>` : `<p class="small muted">Choose your climate to highlight the row that applies to you (saved in Settings).</p>`}
          <div class="table-wrap mt-s"><table><thead><tr><th>Climate</th><th>Outdoor growing</th><th>Notes</th></tr></thead><tbody>${suit}</tbody></table></div><p class="faint xs mt-s">Climate bands are approximate USDA-hardiness equivalents; Canadian hardiness zones use a different scale. Microclimate, shelter and cultivar choice matter a lot.</p></div>
          <div class="grid g2 mt"><div class="panel"><h2>Growing requirements</h2><dl class="kv small"><dt>Climate</dt><dd>${esc(g.climate)}</dd><dt>Temperature</dt><dd>${esc(g.temperature)}</dd><dt>Soil</dt><dd>${esc(g.soil)}</dd><dt>Sunlight</dt><dd>${esc(g.sunlight)}</dd><dt>Water</dt><dd>${esc(g.water)}</dd></dl></div>
          <div class="panel"><h2>Planting &amp; propagation</h2><dl class="kv small"><dt>Planting</dt><dd>${esc(g.planting)}</dd><dt>Propagation</dt><dd>${esc(g.propagation)}</dd><dt>Flowering</dt><dd>${esc(g.flowering)}</dd><dt>Pollination</dt><dd>${esc(g.pollination)}</dd><dt>Harvest</dt><dd>${esc(g.harvest)}</dd></dl></div></div>
          <div class="panel mt"><h2>Growing timeline</h2><div class="timeline mt-s">${g.stages.map(s => `<div><b>${esc(s.stage)} <span class="muted small" style="font-weight:400">— ${esc(s.timing)}</span></b><span class="small muted">${esc(s.notes)}</span></div>`).join("")}</div></div>
          <div class="grid g2 mt"><div class="panel"><h2>Common pests</h2>${li(g.pests)}</div><div class="panel"><h2>Common diseases</h2>${li(g.diseases)}</div></div>
          <div class="panel mt"><h2>Troubleshooting</h2><div class="table-wrap"><table><thead><tr><th>Problem</th><th>Likely cause</th><th>What to do</th></tr></thead><tbody>${g.troubleshooting.map(t => `<tr><td>${esc(t.problem)}</td><td>${esc(t.cause)}</td><td>${esc(t.fix)}</td></tr>`).join("")}</tbody></table></div></div>${sources()}`;
      },
      storage: () => { const s = f.storage; return `<div class="grid g2"><div class="panel"><h2>How to store it</h2><dl class="kv small"><dt>Room temperature</dt><dd>${esc(s.room)}</dd><dt>Refrigerator</dt><dd>${esc(s.refrigerator)}</dd><dt>Freezing</dt><dd>${esc(s.freezing)}</dd><dt>Ethylene</dt><dd>${esc(s.ethylene)}</dd></dl></div>
        <div class="panel"><h2>Preparation &amp; cut fruit</h2><dl class="kv small"><dt>Preparation</dt><dd>${esc(s.preparation)}</dd><dt>Cut fruit</dt><dd>${esc(s.cutFruit)}</dd><dt>Typical life (whole, sound fruit)</dt><dd>About ${s.typical.roomDaysMax} days at room temperature, up to about ${s.typical.fridgeDaysMax} days refrigerated. Approximate — varies with ripeness and condition.</dd></dl></div></div>
        <div class="panel mt"><h2>Common storage mistakes</h2>${li(s.mistakes)}</div>
        <div class="callout mt"><b>General rules:</b> keep the refrigerator at 4 °C (40 °F) or colder; refrigerate cut fruit within 2 hours (1 hour in hot weather); wash under cool running water just before use. See <a href="#food-safety">Food Safety</a>.</div>${sources()}`; },
      quality: () => { const q = f.quality; return `<div class="grid g2"><div class="panel"><h2>Normal ripening changes</h2>${li(q.ripening)}</div><div class="panel"><h2>Normal — not spoilage</h2>${li(q.normal)}</div><div class="panel"><h2>Common visual defects</h2>${li(q.defects)}</div>
        <div class="panel" style="border-color:color-mix(in srgb,var(--red) 40%,var(--line))"><h2>Typical spoilage signs</h2>${li(q.spoilage)}</div></div>
        <div class="panel mt"><h2>Handling recommendations</h2>${li(q.handling)}</div><div class="callout warn mt"><b>Important:</b> ${esc(PA.assessment.DISCLAIMER)} Don’t taste fruit to check whether it has gone bad.</div>${sources()}`; },
      facts: () => { const s = f.season, rows = PA.seasonRows().filter(r => r.key === f.key); return `<div class="grid g2"><div class="panel"><h2>Interesting facts</h2>${li(f.facts)}</div><div class="panel"><h2>Seasonality</h2>${PA.charts.calendar(rows, monthNow())}<p class="small mt-s">${esc(s.note)}</p><p class="faint xs mt-s">Static seasonal knowledge for the ${PA.settings.get("hemisphere") === "south" ? "Southern" : "Northern"} Hemisphere (change in the Encyclopedia list). Not live grocery availability.</p></div></div><div class="panel mt"><h2>Major growing regions</h2><div class="chips">${s.regions.map(r => `<span class="badge plain">${esc(r)}</span>`).join("")}</div></div>${sources()}`; }
    };
    const show = async () => {
      u.$$("[data-t]", el).forEach(b => { const on = b.dataset.t === tab; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; });
      const html = views[tab](); if (typeof html === "string") panel.innerHTML = html; else await html;
      const z = u.$("#en-zone", panel); if (z) z.addEventListener("change", e => { PA.settings.set("climate", e.target.value); show(); });
    };
    const tabs = u.$$("[data-t]", el);
    tabs.forEach((b, i) => { b.addEventListener("click", () => { tab = b.dataset.t; show(); }); b.addEventListener("keydown", e => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return; const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); tab = n.dataset.t; show(); e.preventDefault(); }); });
    u.$("#en-ask", el).addEventListener("click", () => { PA.state.assistantFruit = f.key; });
    u.$("#en-favbtn", el).addEventListener("click", e => { const fv = favs(), i = fv.indexOf(f.key); i >= 0 ? fv.splice(i, 1) : fv.push(f.key); setFavs(fv); e.currentTarget.setAttribute("aria-pressed", isFav()); u.$("span", e.currentTarget).textContent = isFav() ? "Favourited" : "Favourite"; });
    u.$("#en-print", el).addEventListener("click", () => window.print());
    u.$("#en-json", el).addEventListener("click", () => u.download(`produce-ai-${f.key}.json`, JSON.stringify(f, null, 2), "application/json"));
    show();
  }

  PA.pages.encyclopedia = { title: "Fruit Encyclopedia", render(el, param) { param ? detail(el, param) : index(el); } };
})();
