/*  PRODUCE AI 3.0 — router, navigation, status indicators, service worker, install prompt. Hash routing keeps GitHub Pages happy. */
(function () {
  "use strict";
  const PA = (window.PA = window.PA || {}), u = PA.u;
  const NAV = [["dashboard", "Dashboard", "dashboard"], ["scanner", "Scanner", "scanner"], ["assistant", "AI Assistant", "assistant"], ["encyclopedia", "Fruit Encyclopedia", "book"], ["nutrition", "Nutrition", "chart"],
    ["food-safety", "Food Safety", "shield"], ["live-updates", "Live Updates", "pulse"], ["history", "Scan History", "clock"], ["settings", "Settings", "gear"], ["about", "About", "info"]];
  const PRIMARY = ["dashboard", "scanner", "assistant", "encyclopedia"];
  const LEGACY = { browse: "encyclopedia", compare: "nutrition", analytics: "history", home: "dashboard", scan: "scanner", safety: "food-safety", updates: "live-updates" };   // links from earlier versions
  let current = null, lastKey = "";

  function parse() {
    const h = location.hash.replace(/^#\/?/, "") || "dashboard", parts = h.split("/"), r = parts[0], param = parts.slice(1).join("/");
    return { route: r === "item" ? "encyclopedia" : LEGACY[r] || r, param };
  }
  const link = (id, label, icon, route, cls) => `<a class="${cls}${route === id ? " on" : ""}" href="#${id}" ${route === id ? 'aria-current="page"' : ""}>${u.icon(icon)}<span>${label}</span></a>`;
  function drawNav(route) {
    u.$("#nav-desktop").innerHTML = NAV.map(([id, l, i]) => link(id, l, i, route, "navlink")).join("");
    const more = NAV.filter(n => !PRIMARY.includes(n[0]));
    u.$("#nav-mobile").innerHTML = NAV.filter(n => PRIMARY.includes(n[0])).map(([id, l, i]) => link(id, l.replace("Fruit ", "").replace("AI ", "AI "), i, route, "")).join("") +
      `<button type="button" id="more-btn" class="${more.some(n => n[0] === route) ? "on" : ""}" aria-haspopup="dialog" aria-controls="sheet">${u.icon("more")}<span>More</span></button>`;
    u.$("#sheet-links").innerHTML = more.map(([id, l, i]) => link(id, l, i, route, "navlink")).join("");
    u.$("#more-btn").addEventListener("click", () => toggleSheet(true));
  }
  function toggleSheet(open) { const s = u.$("#sheet"); s.classList.toggle("open", open); s.setAttribute("aria-hidden", !open); if (open) { const a = u.$("#sheet-links a"); a && a.focus(); } }
  u.$("#sheet").addEventListener("click", e => { if (e.target.closest("[data-close]") || e.target.closest("#sheet-links a")) toggleSheet(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") toggleSheet(false); });

  async function render() {
    const { route, param } = parse(), page = PA.pages[route], view = u.$("#view"), key = route + "/" + param;
    if (current && current.destroy) { try { current.destroy(); } catch (e) { console.error(e); } }
    drawNav(route); toggleSheet(false);
    if (!page) { current = null; document.title = "Not found · PRODUCE AI"; u.$("#page-title").textContent = "Not found"; view.innerHTML = `<div class="empty"><b>That page doesn’t exist</b><a href="#dashboard">Go to the dashboard</a></div>`; return; }
    current = page; document.title = page.title + " · PRODUCE AI"; u.$("#page-title").textContent = page.title;
    view.innerHTML = "";
    try { await page.render(view, param); }
    catch (e) { console.error(e); view.innerHTML = `<div class="banner bad" role="alert">${u.icon("alert")}<div><b>Something went wrong showing this page</b>${u.esc(e && e.message || e)}<br><a href="#dashboard">Back to the dashboard</a></div></div>`; }
    if (key !== lastKey) { window.scrollTo(0, 0); lastKey = key; }
    const m = u.$("#main"); if (m) m.focus({ preventScroll: true });
  }

  /* status pills (sidebar footer) */
  function pills() {
    const m = PA.model.state, a = PA.api.status, dot = c => `<span class="badge ${c}" style="font-size:11px;min-height:20px">`;
    const mt = { idle: ["plain", "Model: loads on first scan"], loading: ["info", `Model: loading ${Math.round(m.progress * 100)}%`], ready: ["ok", "Model: ready"], error: ["bad", "Model: error"], nourl: ["warn", "Model: no URL"] }[m.status];
    const at = { unconfigured: ["plain", "Backend: not connected"], unknown: ["plain", "Backend: not checked"], checking: ["info", "Backend: checking…"], ok: ["ok", "Backend: connected"], down: ["bad", "Backend: unreachable"] }[a] || ["plain", "Backend"];
    const sm = u.$("#st-model"), sa = u.$("#st-api"); if (sm) sm.innerHTML = dot(mt[0]) + mt[1] + "</span>"; if (sa) sa.innerHTML = dot(at[0]) + at[1] + "</span>";
  }
  document.addEventListener("pa:model", pills); document.addEventListener("pa:api", pills);

  /* theme */
  u.applyTheme(); document.addEventListener("pa:settings", e => { if (e.detail.key === "theme") u.applyTheme(); });
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => { if (PA.settings.get("theme") === "system") u.applyTheme(); });

  /* PWA */
  let deferred = null;
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e; u.$("#install").classList.remove("hide"); });
  u.$("#install").addEventListener("click", async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; u.$("#install").classList.add("hide"); });
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) window.addEventListener("load", () => navigator.serviceWorker.register("service-worker.js").catch(() => {}));
  window.addEventListener("offline", () => u.toast("You’re offline — live data is unavailable"));
  window.addEventListener("online", () => u.toast("Back online"));

  window.addEventListener("hashchange", render);
  PA.go = r => { location.hash = "#" + r; };
  pills();
  render().then(() => { const b = u.$("#boot"); b.classList.add("done"); setTimeout(() => b.remove(), 450); if (PA.config.apiBase()) PA.api.checkHealth(); else PA.api.checkHealth(); });
})();
