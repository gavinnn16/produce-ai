/*  PRODUCE AI 3.0 — dashboard. Everything shown comes from real local data or live sources; empty states are explicit. */
(function () {
  "use strict";
  const PA = (window.PA = window.PA || {}), u = PA.u, esc = u.esc;
  PA.pages = PA.pages || {};
  let factIdx = Math.floor(Date.now() / 86400000);

  PA.pages.dashboard = {
    title: "Dashboard",
    render(el) {
      const F = window.PRODUCE_FRUITS.fruits;
      el.innerHTML = `<div class="page-head"><h1>Welcome to PRODUCE AI</h1><p>Identify seven fruits, learn about them, and handle them well. <span class="faint">Identify • Learn • Grow</span></p></div>
      <div class="row mb"><a class="btn" href="#scanner/camera">${u.icon("camera")}Quick scan</a><a class="btn ghost" href="#scanner">${u.icon("upload")}Upload a photo</a><a class="btn ghost" href="#assistant">${u.icon("assistant")}Ask the assistant</a></div>
      <div class="grid g4 mb" id="db-stats"></div>
      <h2 class="mb-s">Supported fruits</h2><div class="grid g4 mb" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">${F.map(f => `<a class="fruit-tile" href="#encyclopedia/${f.key}">${u.fruitImg(f)}<h3>${esc(f.name)}</h3></a>`).join("")}</div>
      <div class="grid g2-1 mb" style="align-items:start"><div class="panel"><div class="panel-head"><h2>Recent scans</h2><a class="small" href="#history">View all</a></div><div id="db-recent"></div></div>
        <div class="panel"><div class="panel-head"><h2>Quick fruit fact</h2></div><div id="db-fact"></div></div></div>
      <div class="grid g2 mb"><div class="panel"><div class="panel-head"><h2>Current food safety updates</h2><a class="small" href="#food-safety">Food Safety</a></div><div id="db-safety">${PA.fresh.skeleton(1)}</div></div>
        <div class="panel"><div class="panel-head"><h2>Recently updated information</h2></div><div id="db-updated"></div></div></div>
      <div class="panel"><div class="panel-head"><h2>In season</h2><a class="small" href="#encyclopedia">Seasonal calendar</a></div><div id="db-season"></div></div>`;

      PA.history.all().then(rows => {
        const s = PA.history.stats(rows);
        u.$("#db-stats", el).innerHTML = [["Scans saved", s.total, rows.length ? "stored on this device" : "none yet"], ["Fruits identified", s.identified, s.total ? Object.keys(s.byFruit).length + " different" : "—"], ["Average confidence", s.avgConf == null ? "—" : u.pct(s.avgConf), "across saved scans"], ["Model", PA.model.state.status === "ready" ? "Ready" : PA.model.state.status === "loading" ? "Loading" : PA.model.state.status === "error" ? "Error" : "Not loaded", "loads when you scan"]].map(([l, v, n]) => `<div class="stat"><span>${l}</span><b>${esc(v)}</b><small>${esc(n)}</small></div>`).join("");
        u.$("#db-recent", el).innerHTML = rows.length ? `<div class="thumbs">${rows.slice(0, 6).map(r => `<a class="thumb" href="#history" style="text-decoration:none">${r.img ? `<img src="${esc(r.img)}" alt="" loading="lazy">` : `<div class="skel" style="aspect-ratio:1;animation:none"></div>`}<b class="small">${esc(r.fruitName)}</b><small>${esc(r.status || r.outcome || "")} · ${u.ago(r.ts)}</small></a>`).join("")}</div>` : `<div class="empty"><b>No scans yet</b>Scan a fruit and save it to build your history. <br><a class="btn sm mt-s" href="#scanner">Open scanner</a></div>`;
      });
      const fact = () => { const all = F.flatMap(f => f.facts.map(t => ({ f, t }))), x = all[factIdx % all.length]; u.$("#db-fact", el).innerHTML = `<div class="row" style="align-items:flex-start;flex-wrap:nowrap">${u.fruitImg(x.f)}<div><b class="serif" style="font-size:17px">${esc(x.f.name)}</b><p class="small mt-s">${esc(x.t)}</p></div></div><button class="btn ghost sm mt" id="db-next" type="button">Another fact</button>`; u.$("#db-next", el).addEventListener("click", () => { factIdx += 1; fact(); }); };
      fact();
      const rows = PA.seasonRows(), m = new Date().getMonth() + 1, peak = rows.filter(r => r.peak.includes(m)), win = rows.filter(r => !r.peak.includes(m) && (r.always || r.harvest.includes(m)));
      u.$("#db-season", el).innerHTML = `<div class="chips">${peak.map(r => `<a class="chip on" href="#encyclopedia/${r.key}">${esc(r.name)} · peak</a>`).join("")}${win.map(r => `<a class="chip" href="#encyclopedia/${r.key}">${esc(r.name)}${r.always ? " · year-round" : " · harvest window"}</a>`).join("")}${!peak.length && !win.length ? `<span class="muted small">No supported fruit is in a typical harvest window this month in the chosen hemisphere.</span>` : ""}</div><p class="faint xs mt-s">Static seasonal knowledge, not live grocery availability.</p>`;

      const upd = () => { const k = n => PA.api.checked(n); const row = (name, kind, when, live) => `<tr><td>${name}</td><td>${live ? `<span class="badge ${when ? "ok" : "plain"}">${when ? "Live" : "Not checked yet"}</span>` : `<span class="badge plain">Static</span>`}</td><td class="muted small">${when ? esc(u.dateTime(when)) + " (" + esc(u.ago(when)) + ")" : kind}</td></tr>`;
        u.$("#db-updated", el).innerHTML = `<div class="table-wrap"><table><thead><tr><th>Information</th><th>Type</th><th>Last checked</th></tr></thead><tbody>${row("Recalls", "—", k("recalls"), true)}${row("Nutrition (USDA)", "—", k("nutrition"), true)}${row("Research (PubMed)", "—", k("research"), true)}<tr><td>Fruit encyclopedia</td><td><span class="badge plain">Static</span></td><td class="muted small">Bundled with app v${esc(PA.config.VERSION)}</td></tr></tbody></table></div>${PA.api.configured() ? "" : `<p class="faint xs mt-s">Backend not connected — live items can’t be checked.</p>`}`; };
      upd();
      const safety = u.$("#db-safety", el);
      if (!PA.api.configured()) safety.innerHTML = PA.fresh.notConnected();
      else PA.api.get("/api/recalls?limit=3").then(r => {
        if (!u.$("#db-safety", el)) return;
        if (!r.ok) { safety.innerHTML = PA.fresh.unverified(r.error.message); return; }
        PA.api.checked("recalls", new Date().toISOString()); upd();
        safety.innerHTML = (r.data.items.length ? `<div class="timeline">${r.data.items.map(i => `<div><b><a href="${u.safeUrl(i.url)}" target="_blank" rel="noopener noreferrer">${esc(i.title)}</a></b><span class="muted xs">${esc(i.source)} · ${esc(u.date(i.date))}</span></div>`).join("")}</div>` : `<p class="muted small">No matching fruit recalls in the data retrieved. That doesn’t prove there are none.</p>`) + `<div class="mt-s">${PA.fresh.badge(r.data.sources.find(s => s.status === "ok"))}</div>`;
      });
    }
  };
})();
