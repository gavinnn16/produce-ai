/*  PRODUCE AI 3.0 — Food Safety page: how the visual assessment works, handling essentials (static), live recalls. */
(function () {
  "use strict";
  const PA = (window.PA = window.PA || {}), u = PA.u, esc = u.esc;
  PA.pages = PA.pages || {};
  const S = window.PRODUCE_FRUITS.sources;
  const RES = [
    ["Recalls and Safety Alerts (Government of Canada)", "https://recalls-rappels.canada.ca/en", "Official Canadian recall database, including CFIA food recall warnings."],
    ["Canadian Food Inspection Agency", "https://inspection.canada.ca/en", "Food safety regulator for fresh produce in Canada."],
    [S.hcHub.label, S.hcHub.url, "Consumer guidance for fruit and vegetable safety."],
    [S.hcProduce.label, S.hcProduce.url, "Washing, storing and handling produce."],
    ["U.S. FDA — Recalls, Market Withdrawals & Safety Alerts", "https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts", "FDA regulates most fresh fruit in the United States."],
    [S.fsisMold.label, S.fsisMold.url, "USDA guidance on mould; FSIS itself covers meat, poultry and eggs rather than fresh fruit recalls."],
    ["FoodSafety.gov", "https://www.foodsafety.gov/", "U.S. government food-safety portal."]
  ];
  const TYPES = { microbiological: "Microbiological", allergen: "Allergen", "foreign-material": "Foreign material", chemical: "Chemical", other: "Other / not specified" };
  let abort = null;

  PA.pages["food-safety"] = {
    title: "Food Safety",
    destroy() { if (abort) abort.abort(); },
    render(el) {
      const F = window.PRODUCE_FRUITS.fruits;
      el.innerHTML = `<div class="page-head"><h1>Food Safety</h1><p>Handling essentials from public-health authorities, and a live look at recent fruit-related recalls. PRODUCE AI never tells you a food is safe — it can only describe what a photo looks like.</p></div>
      <div class="callout warn mb"><b>Important:</b> ${esc(PA.assessment.DISCLAIMER)}</div>
      <h2 class="mb-s">How the visual assessment works</h2>
      <div class="grid g3 mb">${Object.entries(PA.assessment.STATE_TEXT).map(([k, t]) => `<div class="verdict ${k}"><h3 style="font-size:17px">${esc(t.title)}</h3><p class="small">${esc(t.summary)}</p><p class="small muted mt-s">${{ fresh: "Shown when the model sees an edible fruit with confidence and nothing you report contradicts it. You still get handling advice.", spoilage: "Shown when the model classifies the fruit as inedible, or when you report mould, slime, a sour smell or pests. Recommendation: don’t eat it.", undetermined: "Shown when the fruit isn’t clear, the edible/inedible scores are split, or you’re unsure about a sign. We say so instead of guessing." }[k]}</p></div>`).join("")}</div>
      <h2 class="mb-s">Handling essentials <span class="badge plain" style="vertical-align:2px">Static guidance</span></h2>
      <div class="grid g2 mb"><div class="panel"><h3>Wash</h3><p class="small">Rinse fruit under cool running water just before eating or cutting. Don’t use soap or detergent. Scrub firm skins with a clean brush, then dry with a clean cloth. Wash oranges and similar fruit before peeling so the knife doesn’t carry surface dirt inside.</p></div>
        <div class="panel"><h3>Keep it cold</h3><p class="small">Keep the refrigerator at 4 °C (40 °F) or colder. Berries, grapes and cut fruit belong in the fridge. Bananas should ripen at room temperature and go in the fridge only once ripe.</p></div>
        <div class="panel"><h3>The 2-hour rule</h3><p class="small">Cut or peeled fruit shouldn’t sit at room temperature for more than 2 hours — 1 hour if it’s hot (above about 32 °C / 90 °F). If it has, discard it, however it looks.</p></div>
        <div class="panel"><h3>Mould means throw it out</h3><p class="small">Don’t eat mouldy fruit, and don’t sniff it — spores can irritate the airways. Soft, moist fruit such as strawberries, grapes, guava and cut fruit can be contaminated well beyond the visible spot. Check nearby fruit and clean the container or shelf.</p></div>
        <div class="panel"><h3>Keep things separate</h3><p class="small">Keep fruit away from raw meat, poultry, seafood and their juices. Use clean boards and knives, and wash hands before handling fruit.</p></div>
        <div class="panel"><h3>When in doubt, throw it out</h3><p class="small">Discard fruit that is mouldy, slimy, leaking, fermented-smelling, infested, or has been stored unsafely. Never taste it to find out.</p></div></div>
      <p class="faint xs mb">Sources: <a href="${S.hcProduce.url}" target="_blank" rel="noopener noreferrer">Health Canada — Produce safety</a>, <a href="${S.fsisMold.url}" target="_blank" rel="noopener noreferrer">USDA FSIS — Molds on Food</a>. Static summary — read the originals for full guidance.</p>

      <h2 class="mb-s">Recalls and notices <span class="badge plain" style="vertical-align:2px">Live</span></h2>
      <form class="panel" id="rc-form"><div class="grid g4" style="align-items:end"><label class="field">Fruit<select id="rc-fruit"><option value="">All seven fruits</option>${F.map(f => `<option value="${f.key}">${esc(f.name)}</option>`).join("")}</select></label>
        <label class="field">Country<select id="rc-country"><option value="all">Canada and US</option><option value="ca">Canada (CFIA)</option><option value="us">United States (FDA)</option></select></label>
        <label class="field">Recall type<select id="rc-type"><option value="">Any</option>${Object.entries(TYPES).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
        <label class="field">Severity (FDA class)<select id="rc-class"><option value="">Any</option><option>Class I</option><option>Class II</option><option>Class III</option></select></label>
        <label class="field">From date<input type="date" id="rc-from"></label><label class="field">To date<input type="date" id="rc-to"></label>
        <label class="field" style="grid-column:span 2">Keyword<input type="search" id="rc-q" placeholder="e.g. Listeria, frozen, organic" maxlength="60"></label></div>
        <div class="row mt"><button class="btn" type="submit">${u.icon("search")}Check recalls</button><label class="check"><input type="checkbox" id="rc-all"> Include all food recalls, not only fruit-related</label></div></form>
      <div id="rc-out" class="mt" aria-live="polite"></div>
      <h2 class="mt-l mb-s">Official sources</h2><div class="grid g2">${RES.map(r => `<a class="panel" style="text-decoration:none;color:var(--text)" href="${u.safeUrl(r[1])}" target="_blank" rel="noopener noreferrer"><b>${esc(r[0])} <span style="color:var(--emerald)">↗</span></b><p class="small muted mt-s">${esc(r[2])}</p></a>`).join("")}</div>`;

      const out = u.$("#rc-out", el), form = u.$("#rc-form", el), v = id => u.$("#" + id, el);
      async function check() {
        if (!PA.api.configured()) { out.innerHTML = PA.fresh.notConnected() + `<p class="small muted mt-s">You can still search the official databases directly using the links below.</p>`; return; }
        const from = v("rc-from").value, to = v("rc-to").value; if (from && to && from > to) { out.innerHTML = `<div class="banner warn">${u.icon("alert")}<div>The “from” date is after the “to” date.</div></div>`; return; }
        const p = new URLSearchParams({ limit: "50", country: v("rc-country").value }); [["fruit", "rc-fruit"], ["type", "rc-type"], ["from", "rc-from"], ["to", "rc-to"], ["q", "rc-q"]].forEach(([k, id]) => v(id).value.trim() && p.set(k, v(id).value.trim())); if (v("rc-all").checked) p.set("scope", "all");
        if (abort) abort.abort(); abort = new AbortController();
        out.innerHTML = `<div class="grid">${PA.fresh.skeleton(3)}</div>`;
        const r = await PA.api.get("/api/recalls?" + p, { signal: abort.signal }); if (r.aborted) return;
        if (!r.ok) { const srcs = (r.error.sources || []); out.innerHTML = PA.fresh.unverified(r.error.message, "rc-retry") + (srcs.length ? `<div class="table-wrap mt-s"><table><thead><tr><th>Source</th><th>Status</th><th>Detail</th></tr></thead><tbody>${srcs.map(s => `<tr><td>${esc(s.name)}</td><td><span class="badge bad">Unavailable</span></td><td class="muted small">${esc(s.message || "")}</td></tr>`).join("")}</tbody></table></div>` : "") + officialLinks(null); const b = u.$("#rc-retry", out); if (b) b.addEventListener("click", check); return; }
        PA.api.checked("recalls", new Date().toISOString());
        const d = r.data, cls = v("rc-class").value; let items = d.items; if (cls) items = items.filter(i => i.classification === cls);
        out.innerHTML = `<div class="grid" style="gap:8px">${d.sources.map(s => s.status === "ok" ? `<div class="banner ok" style="padding:8px 12px">${u.icon("check")}<div class="small"><b>${esc(s.name)}</b> — ${s.count} notice(s) checked. ${PA.fresh.badge(s)}<br><span class="muted xs">${esc(s.coverage || "")}${s.dataLastUpdated ? " Dataset last updated " + esc(u.date(s.dataLastUpdated)) + "." : ""}</span></div></div>` : `<div class="banner warn" style="padding:8px 12px">${u.icon("alert")}<div class="small"><b>${esc(s.name)}</b> — could not be verified (${esc(s.message)}).</div></div>`).join("")}</div>
          <div class="row between mt mb-s"><h3>${items.length} matching notice${items.length === 1 ? "" : "s"}${cls ? ` (${esc(cls)})` : ""}</h3></div>
          ${items.length ? `<div class="grid">${items.map(card).join("")}</div>` : `<div class="empty"><b>No matching notices in the data retrieved</b>${esc(d.notice)}</div>`}
          ${timeline(items)}${officialLinks(d.searchLinks)}`;
      }
      const card = i => `<article class="panel"><div class="row between"><span class="row"><span class="badge info plain">${esc(i.source)}</span>${i.classification ? `<span class="badge ${i.classification === "Class I" ? "bad" : "warn"} plain">${esc(i.classification)}</span>` : `<span class="badge plain" title="This source does not publish a severity class in its feed">Severity not stated</span>`}<span class="badge plain">${esc(TYPES[i.type] || i.type)}</span>${i.status ? `<span class="badge plain">${esc(i.status)}</span>` : ""}</span><time class="muted small">${esc(u.date(i.date))}</time></div>
        <h3 class="mt-s"><a href="${u.safeUrl(i.url)}" target="_blank" rel="noopener noreferrer">${esc(i.title)}</a></h3>${i.reason ? `<p class="small mt-s"><b>Reason:</b> ${esc(i.reason)}</p>` : ""}${i.summary ? `<p class="small muted">${esc(i.summary)}</p>` : ""}<p class="faint xs mt-s">${esc(i.sourceName)} · ${i.fruits.length ? "mentions " + esc(i.fruits.join(", ")) : "fruit not named"} — <a href="${u.safeUrl(i.url)}" target="_blank" rel="noopener noreferrer">view original notice ↗</a></p></article>`;
      function timeline(items) {
        const dated = items.filter(i => i.date); if (dated.length < 2) return "";
        const months = [], now = new Date(); for (let k = 11; k >= 0; k--) { const d = new Date(now.getFullYear(), now.getMonth() - k, 1); months.push({ key: d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"), label: d.toLocaleString(undefined, { month: "short" }), value: 0 }); }
        dated.forEach(i => { const m = months.find(x => x.key === i.date.slice(0, 7)); if (m) m.value++; });
        return `<div class="panel mt"><div class="panel-head"><h3>Notices by month (last 12 months)</h3></div>${PA.charts.columns(months, { label: "Recall notices per month", unit: "notices" })}<p class="faint xs mt-s">Counts only the ${dated.length} notices returned above — not a complete or official statistic.</p></div>`;
      }
      const officialLinks = l => `<div class="panel mt"><h3>Search the full official databases</h3><p class="small muted">The lists above are limited to what each feed returns. For a thorough check, search the official sources directly.</p><div class="row mt-s"><a class="btn ghost sm" href="${u.safeUrl(l ? l.cfia : "https://recalls-rappels.canada.ca/en")}" target="_blank" rel="noopener noreferrer">Government of Canada recalls ↗</a><a class="btn ghost sm" href="${u.safeUrl(l ? l.fda : "https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts")}" target="_blank" rel="noopener noreferrer">FDA recalls ↗</a></div></div>`;
      form.addEventListener("submit", e => { e.preventDefault(); check(); });
      check();
    }
  };
})();
