/*  PRODUCE AI 3.0 — backend client, freshness labelling, and the Live Updates page.
 *  Rules: never present cached data as live; always show when it was last checked; never invent data when a source fails. */
(function () {
  "use strict";
  const PA = (window.PA = window.PA || {}), u = PA.u, esc = u.esc, cfg = PA.config;
  PA.pages = PA.pages || {};
  const inflight = new Map();
  const API = (PA.api = { status: "unknown", health: null });
  const setStatus = (s, h) => { API.status = s; if (h !== undefined) API.health = h; document.dispatchEvent(new CustomEvent("pa:api", { detail: s })); };

  API.configured = () => !!cfg.apiBase();
  API.checked = (kind, iso) => { const m = u.store.get("pa_checked", {}); if (iso) { m[kind] = iso; u.store.set("pa_checked", m); } return m[kind] || null; };

  /** Low-level request. Resolves to {ok, data, status, error:{code,message}} — never throws. GETs retry once on network/5xx. */
  API.request = async function (path, { method = "GET", body, timeoutMs, signal } = {}) {
    if (!API.configured()) return { ok: false, status: 0, error: { code: "NOT_CONFIGURED", message: "The PRODUCE AI backend is not connected." } };
    const tries = method === "GET" ? 1 + cfg.API.retries : 1;
    let last;
    for (let i = 0; i < tries; i++) {
      const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), timeoutMs || cfg.API.timeoutMs);
      if (signal) signal.addEventListener("abort", () => ctrl.abort(), { once: true });
      try {
        const r = await fetch(cfg.apiBase() + path, { method, signal: ctrl.signal, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined, cache: "no-store" });
        let data = null; try { data = await r.json(); } catch (e) { /* non-JSON */ }
        if (r.ok) { if (API.status !== "ok") setStatus("ok"); return { ok: true, status: r.status, data, receivedAt: new Date().toISOString() }; }
        last = { ok: false, status: r.status, data, error: (data && data.error) || { code: "HTTP_" + r.status, message: "The backend returned HTTP " + r.status + "." } };
        if (r.status < 500 || i === tries - 1) return last;
      } catch (e) {
        if (signal && signal.aborted) return { ok: false, status: 0, aborted: true, error: { code: "ABORTED", message: "Cancelled." } };
        last = { ok: false, status: 0, error: ctrl.signal.aborted ? { code: "TIMEOUT", message: "The backend took too long to respond." } : { code: "NETWORK", message: "Could not reach the PRODUCE AI backend. Check your connection and the backend URL in Settings." } };
        if (!ctrl.signal.aborted || i === tries - 1) { if (i === tries - 1) { setStatus("down"); return last; } }
      } finally { clearTimeout(t); }
      await u.sleep(700);
    }
    return last;
  };
  API.get = (path, opts) => { if (inflight.has(path)) return inflight.get(path); const p = API.request(path, opts).finally(() => inflight.delete(path)); inflight.set(path, p); return p; };
  API.post = (path, body, opts) => API.request(path, Object.assign({ method: "POST", body }, opts));
  API.checkHealth = async function () {
    if (!API.configured()) { setStatus("unconfigured", null); return null; }
    setStatus("checking"); const r = await API.get("/api/health", { timeoutMs: 8000 });
    if (r.ok) { setStatus("ok", r.data); return r.data; }
    setStatus("down", null); return null;
  };

  /** Freshness badge. kind: live|cached|static|fail */
  PA.fresh = {
    badge(meta, opts) {
      opts = opts || {};
      if (opts.static) return `<span class="freshness"><span class="badge plain">Static reference</span><span class="muted xs">${esc(opts.note || "Not live data")}</span></span>`;
      if (!meta || !meta.fetchedAt) return `<span class="freshness"><span class="badge bad">Could not verify</span></span>`;
      const t = `${u.dateTime(meta.fetchedAt)} (${u.ago(meta.fetchedAt)})`;
      return meta.cache === "live"
        ? `<span class="freshness"><span class="badge ok">Live</span><span class="muted xs">Retrieved from source ${t}</span></span>`
        : `<span class="freshness"><span class="badge info">Cached</span><span class="muted xs">Server copy retrieved ${t}</span></span>`;
    },
    unverified(msg, retryId) { return `<div class="banner warn" role="alert">${u.icon("alert")}<div><b>Could not be verified</b>${esc(msg || "This information could not be retrieved from its source.")} Nothing is shown here from memory or an old copy, so please check the official sources directly.${retryId ? ` <button class="btn ghost sm" id="${retryId}" type="button">Try again</button>` : ""}</div></div>`; },
    notConnected() { return `<div class="banner info">${u.icon("info")}<div><b>Backend not connected</b>Live recalls, research and nutrition need the PRODUCE AI backend (a Cloudflare Worker). Static information in the Encyclopedia still works. Add your Worker URL under <a href="#settings">Settings</a> — setup steps are in <code>backend/README.md</code>.</div></div>`; },
    skeleton(n) { return Array.from({ length: n || 3 }, () => `<div class="panel"><div class="skel" style="width:30%"></div><div class="skel mt-s" style="width:80%;height:18px"></div><div class="skel mt-s" style="width:95%"></div></div>`).join(""); }
  };

  /* ---------------- Live Updates page ---------------- */
  let abort = null, fruit = "";
  const srcRow = s => `<tr><td>${esc(s.name)}</td><td>${s.status === "ok" ? `<span class="badge ok">Reachable</span>` : `<span class="badge bad">Unavailable</span>`}</td><td class="muted small">${s.fetchedAt ? esc(u.dateTime(s.fetchedAt)) : esc(s.message || "—")}</td><td class="muted small">${esc(s.coverage || "")}</td></tr>`;

  PA.pages["live-updates"] = {
    title: "Live Updates",
    destroy() { if (abort) abort.abort(); },
    async render(el) {
      el.innerHTML = `<div class="page-head"><h1>Live Updates</h1><p>Recent recall notices and fruit research pulled from official and scientific sources. Every item links to its original source and shows when it was last checked.</p></div><div id="lu"></div>`;
      const root = u.$("#lu", el);
      if (!API.configured()) { root.innerHTML = PA.fresh.notConnected(); return; }
      const load = async () => {
        if (abort) abort.abort(); abort = new AbortController(); const sig = { signal: abort.signal };
        root.innerHTML = `<h2 class="mb-s">Recent fruit-related recalls</h2><div class="grid">${PA.fresh.skeleton(2)}</div><h2 class="mt-l mb-s">Fruit research</h2><div class="grid">${PA.fresh.skeleton(3)}</div>`;
        const [rec, res] = await Promise.all([API.get("/api/recalls?limit=5", sig), API.get("/api/updates?limit=10" + (fruit ? "&fruit=" + fruit : ""), sig)]);
        if ((rec.aborted || res.aborted)) return;
        const sources = [].concat(rec.ok ? rec.data.sources : (rec.data && rec.data.error && rec.data.error.sources) || [], res.ok ? res.data.sources : []);
        if (rec.ok) API.checked("recalls", new Date().toISOString()); if (res.ok) API.checked("research", new Date().toISOString());
        const recHtml = rec.ok
          ? (rec.data.items.length ? `<div class="grid">${rec.data.items.map(i => `<article class="panel"><div class="row between"><span class="row"><span class="badge info plain">${esc(i.source)}</span>${i.classification ? `<span class="badge warn plain">${esc(i.classification)}</span>` : ""}</span><span class="muted small">${esc(u.date(i.date))}</span></div><h3 class="mt-s"><a href="${u.safeUrl(i.url)}" target="_blank" rel="noopener noreferrer">${esc(i.title)}</a></h3>${i.reason ? `<p class="small muted">Reason: ${esc(i.reason)}</p>` : ""}</article>`).join("")}</div>` : `<div class="empty"><b>No matching fruit recalls in the checked sources</b>This does not prove there are none. See the <a href="#food-safety">Food Safety page</a> and the official sources.</div>`) + `<p class="mt-s">${PA.fresh.badge(rec.data.sources.find(s => s.status === "ok"))} <a class="small" href="#food-safety">Open Food Safety →</a></p>`
          : PA.fresh.unverified(rec.error.message, "rt1");
        const resHtml = res.ok
          ? (res.data.items.length ? `<div class="grid">${res.data.items.map(i => `<article class="panel"><div class="row between"><span class="badge info plain">${esc(i.source.split(" (")[0])}</span><span class="muted small">${esc(u.date(i.date))}</span></div><h3 class="mt-s"><a href="${u.safeUrl(i.url)}" target="_blank" rel="noopener noreferrer">${esc(i.title)}</a></h3><p class="small muted">${esc(i.publisher || "Publisher not stated")}</p>${i.summary ? `<p class="small">${esc(i.summary)} <span class="faint xs">(${esc(i.summaryKind)})</span></p>` : `<p class="small faint">No abstract in the PubMed record.</p>`}</article>`).join("")}</div>` : `<div class="empty"><b>No recent papers matched</b>Try another fruit or check PubMed directly.</div>`) + `<p class="mt-s">${PA.fresh.badge(res.data.meta)}</p><p class="faint xs">${esc(res.data.notice)} Window: ${esc(res.data.query.window)}.</p>`
          : PA.fresh.unverified(res.error.message, "rt2");
        root.innerHTML = `<h2 class="mb-s">Recent fruit-related recalls</h2>${recHtml}<h2 class="mt-l mb-s">Fruit research</h2>
          <div class="chips mb" role="group" aria-label="Filter research by fruit"><button class="chip" aria-pressed="${!fruit}" data-f="">All fruits</button>${window.PRODUCE_FRUITS.fruits.map(f => `<button class="chip" aria-pressed="${fruit === f.key}" data-f="${f.key}">${esc(f.name)}</button>`).join("")}</div>${resHtml}
          <h2 class="mt-l mb-s">Data sources</h2><div class="table-wrap"><table><thead><tr><th>Source</th><th>Status</th><th>Last checked</th><th>Coverage</th></tr></thead><tbody>${sources.length ? sources.map(srcRow).join("") : `<tr><td colspan="4" class="muted">No source responded.</td></tr>`}</tbody></table></div>
          <p class="faint xs mt-s">Agricultural news feeds from government departments are not integrated because no stable, verified public feed endpoint was available when this version was built.</p>`;
        u.$$("[data-f]", root).forEach(b => b.addEventListener("click", () => { fruit = b.dataset.f; load(); }));
        ["rt1", "rt2"].forEach(id => { const b = u.$("#" + id, root); if (b) b.addEventListener("click", load); });
      };
      load();
    }
  };
})();
