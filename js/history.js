/*  PRODUCE AI 3.0 — local scan history (IndexedDB "produceai" / "scans", compatible with earlier versions).
 *  Stores metadata and, optionally, a small thumbnail. Nothing is uploaded anywhere. */
(function () {
  "use strict";
  const PA = (window.PA = window.PA || {});
  let dbp = null, fallback = [], degraded = false;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error("IndexedDB unavailable"));
      const r = indexedDB.open("produceai", 1);
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains("scans")) r.result.createObjectStore("scans", { keyPath: "id" }); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error("blocked"));
    }).catch(e => { degraded = true; throw e; });
    return dbp;
  }
  const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction("scans", mode), q = fn(t.objectStore("scans")); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); };

  /** Older records only have {name, conf, scores, img}; derive the new fields so everything renders. */
  function normalize(r) {
    const P = PA.predictions, p = P.parseLabel(r.name || "");
    return Object.assign({}, r, {
      fruitKey: r.fruitKey || p.fruitKey, fruitName: r.fruitName || p.fruitName || r.name || "Unknown",
      status: r.status || (p.supported ? p.status : null), outcome: r.outcome || (p.supported ? "identified" : "unknown"),
      legacyUnsupported: !p.supported && !r.fruitKey
    });
  }

  PA.history = {
    get degraded() { return degraded; },
    async all() { try { const rows = await tx("readonly", s => s.getAll()); return rows.map(normalize).sort((a, b) => b.ts - a.ts); } catch (e) { return fallback.map(normalize).sort((a, b) => b.ts - a.ts); } },
    async add(rec) { const row = Object.assign({ id: PA.u.uid(), ts: Date.now() }, rec); try { await tx("readwrite", s => s.put(row)); } catch (e) { fallback.push(row); } return row; },
    async remove(id) { try { await tx("readwrite", s => s.delete(id)); } catch (e) { fallback = fallback.filter(r => r.id !== id); } },
    async clear() { fallback = []; try { await tx("readwrite", s => s.clear()); } catch (e) { /* ignore */ } },
    /** Statistics computed only from real records. */
    stats(rows) {
      const ident = rows.filter(r => !r.legacyUnsupported && r.outcome === "identified");
      const byFruit = {}, byStatus = { edible: 0, inedible: 0, uncertain: 0, unrecognised: 0 }, buckets = [0, 0, 0, 0, 0];
      rows.forEach(r => {
        if (r.fruitKey && r.outcome === "identified") byFruit[r.fruitKey] = (byFruit[r.fruitKey] || 0) + 1;
        if (r.outcome !== "identified" || r.legacyUnsupported) byStatus.unrecognised++; else byStatus[r.status === "edible" || r.status === "inedible" ? r.status : "uncertain"]++;
        const c = Number(r.conf); if (Number.isFinite(c)) buckets[Math.min(4, Math.floor(c * 5))]++;
      });
      const confs = rows.map(r => Number(r.conf)).filter(Number.isFinite);
      const days = []; for (let i = 13; i >= 0; i--) { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i); days.push({ t: d.getTime(), label: d.getDate() + "", value: 0 }); }
      rows.forEach(r => { const d = new Date(r.ts); d.setHours(0, 0, 0, 0); const day = days.find(x => x.t === d.getTime()); if (day) day.value++; });
      return { total: rows.length, identified: ident.length, byFruit, byStatus, buckets, avgConf: confs.length ? confs.reduce((a, b) => a + b, 0) / confs.length : null, days };
    },
    toCsv(rows) { const q = v => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; return ["time,fruit,classification,confidence,top_label,outcome,assessment"].concat(rows.map(r => [new Date(r.ts).toISOString(), r.fruitName, r.status || "", (Number(r.conf) * 100).toFixed(1) + "%", r.name, r.outcome || "", r.state || ""].map(q).join(","))).join("\n"); },
    async thumb(source, size) {   // downscale to a tiny JPEG data URL
      const w = source.videoWidth || source.naturalWidth || source.width, h = source.videoHeight || source.naturalHeight || source.height; if (!w || !h) return "";
      const s = Math.min(w, h), c = document.createElement("canvas"); c.width = c.height = size || 160;
      c.getContext("2d").drawImage(source, (w - s) / 2, (h - s) / 2, s, s, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", 0.62);
    }
  };

  /* ---------------- Scan History page ---------------- */
  const u = PA.u, esc = u.esc;
  PA.pages = PA.pages || {};
  const BADGE = { edible: "ok", inedible: "bad", uncertain: "warn" };
  const STATE = { fresh: "Visually fresh", spoilage: "Visible spoilage signs", undetermined: "Unable to determine" };
  let f = { q: "", fruit: "", cls: "", sort: "new" };

  PA.pages.history = {
    title: "Scan History",
    async render(el, id) {
      const rows = await PA.history.all();
      if (id) return detail(el, rows.find(r => String(r.id) === decodeURIComponent(id)));
      const s = PA.history.stats(rows), F = window.PRODUCE_FRUITS.fruits;
      el.innerHTML = `<div class="page-head"><h1>Scan History</h1><p>Scans you chose to save, stored only in this browser. ${PA.history.degraded ? "<b>Storage is unavailable in this browser session (private mode?), so history lasts until you close the tab.</b>" : ""}</p></div>
        <div class="grid g4 mb">${[["Scans saved", s.total], ["Fruits identified", s.identified], ["Different fruits", Object.keys(s.byFruit).length], ["Average confidence", s.avgConf == null ? "—" : u.pct(s.avgConf)]].map(([l, v]) => `<div class="stat"><span>${l}</span><b>${v}</b></div>`).join("")}</div>
        <div class="grid g2 mb"><div class="panel"><h2 class="mb-s">Classification distribution</h2>${PA.charts.donut([{ label: "Edible", value: s.byStatus.edible, color: "var(--emerald)" }, { label: "Inedible", value: s.byStatus.inedible, color: "var(--red)" }, { label: "Uncertain", value: s.byStatus.uncertain, color: "var(--amber)" }, { label: "Not identified", value: s.byStatus.unrecognised, color: "var(--muted)" }], { label: "Classification distribution" })}</div>
          <div class="panel"><h2 class="mb-s">Fruits identified</h2>${Object.keys(s.byFruit).length ? PA.charts.hbars(Object.entries(s.byFruit).sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ label: u.fruit(k).name, value: n })), { unit: "", digits: 0, label: "Scans per fruit" }) : PA.charts.empty("Nothing to show yet", "Scan some fruit to see this chart.")}</div>
          <div class="panel"><h2 class="mb-s">Confidence of saved scans</h2>${PA.charts.columns(["0–20%", "20–40%", "40–60%", "60–80%", "80–100%"].map((l, i) => ({ label: l, value: s.buckets[i] })), { label: "Number of scans by confidence range", unit: "scans" })}</div>
          <div class="panel"><h2 class="mb-s">Activity, last 14 days</h2>${PA.charts.columns(s.days, { label: "Scans per day, last 14 days", unit: "scans" })}</div></div>
        <div class="panel"><div class="row between mb-s"><h2>All scans</h2><div class="row"><button class="btn ghost sm" id="h-csv" type="button">${u.icon("download")}CSV</button><button class="btn ghost sm" id="h-json" type="button">${u.icon("download")}JSON</button><button class="btn danger sm" id="h-clear" type="button">${u.icon("trash")}Clear all</button></div></div>
          <div class="grid g4 mb"><label class="field" style="grid-column:span 2"><span class="sr-only">Search</span><input type="search" id="h-q" placeholder="Search scans" value="${esc(f.q)}"></label><label class="field"><span class="sr-only">Fruit</span><select id="h-fruit"><option value="">All fruits</option>${F.map(x => `<option value="${x.key}" ${f.fruit === x.key ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label>
          <label class="field"><span class="sr-only">Sort</span><select id="h-sort">${[["new", "Newest first"], ["old", "Oldest first"], ["hi", "Highest confidence"], ["lo", "Lowest confidence"]].map(([k, l]) => `<option value="${k}" ${f.sort === k ? "selected" : ""}>${l}</option>`).join("")}</select></label></div>
          <div class="chips mb" role="group" aria-label="Classification filter">${[["", "All"], ["edible", "Edible"], ["inedible", "Inedible"], ["uncertain", "Uncertain / other"]].map(([k, l]) => `<button class="chip" data-c="${k}" aria-pressed="${f.cls === k}">${l}</button>`).join("")}</div><div id="h-list"></div></div>`;
      const list = u.$("#h-list", el);
      const draw = () => {
        let r = rows.filter(x => (!f.fruit || x.fruitKey === f.fruit) && (!f.cls || (f.cls === "uncertain" ? !["edible", "inedible"].includes(x.status) : x.status === f.cls)) && (!f.q || (x.fruitName + " " + x.name + " " + (x.status || "")).toLowerCase().includes(f.q.toLowerCase())));
        r.sort((a, b) => ({ new: b.ts - a.ts, old: a.ts - b.ts, hi: b.conf - a.conf, lo: a.conf - b.conf })[f.sort]);
        list.innerHTML = !rows.length ? `<div class="empty"><b>No saved scans yet</b>After a scan, tap “Save to history”. <br><a class="btn sm mt-s" href="#scanner">Open scanner</a></div>` : !r.length ? `<div class="empty"><b>No scans match these filters</b></div>`
          : `<div class="thumbs">${r.map(x => `<div class="thumb" style="cursor:default"><a href="#history/${encodeURIComponent(x.id)}" style="text-decoration:none;color:inherit;display:grid;gap:6px">${x.img ? `<img src="${esc(x.img)}" alt="Saved scan of ${esc(x.fruitName)}" loading="lazy">` : `<div class="skel" style="aspect-ratio:1;animation:none"></div>`}<b class="small">${esc(x.fruitName)}</b></a><span class="row" style="gap:6px">${x.status ? `<span class="badge ${BADGE[x.status] || ""}">${esc(x.status)}</span>` : `<span class="badge plain">${esc(x.outcome || "")}</span>`}<small>${u.pct(x.conf)}</small></span><small>${esc(u.dateTime(x.ts))}</small><button class="btn danger sm" data-del="${esc(x.id)}" type="button" aria-label="Delete scan of ${esc(x.fruitName)}">${u.icon("trash")}Delete</button></div>`).join("")}</div>`;
        u.$$("[data-del]", list).forEach(b => b.addEventListener("click", async () => { if (await u.confirm("Delete this scan?", "It will be removed from this device.", "Delete", true)) { await PA.history.remove(b.dataset.del); PA.pages.history.render(el); u.toast("Scan deleted"); } }));
      };
      u.$("#h-q", el).addEventListener("input", u.debounce(e => { f.q = e.target.value.trim(); draw(); }, 120));
      u.$("#h-fruit", el).addEventListener("change", e => { f.fruit = e.target.value; draw(); }); u.$("#h-sort", el).addEventListener("change", e => { f.sort = e.target.value; draw(); });
      u.$$("[data-c]", el).forEach(b => b.addEventListener("click", () => { f.cls = b.dataset.c; u.$$("[data-c]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); draw(); }));
      u.$("#h-csv", el).addEventListener("click", () => rows.length ? u.download("produce-ai-history.csv", PA.history.toCsv(rows), "text/csv") : u.toast("Nothing to export"));
      u.$("#h-json", el).addEventListener("click", () => rows.length ? u.download("produce-ai-history.json", JSON.stringify(rows.map(r => Object.assign({}, r, { img: undefined })), null, 2), "application/json") : u.toast("Nothing to export"));
      u.$("#h-clear", el).addEventListener("click", async () => { if (!rows.length) return u.toast("History is already empty"); if (await u.confirm("Clear all scan history?", `This permanently deletes ${rows.length} saved scan${rows.length === 1 ? "" : "s"} from this device.`, "Clear all", true)) { await PA.history.clear(); PA.pages.history.render(el); u.toast("History cleared"); } });
      draw();
    }
  };
  function detail(el, r) {
    if (!r) { el.innerHTML = `<div class="empty"><b>That scan wasn’t found</b>It may have been deleted. <br><a href="#history">Back to history</a></div>`; return; }
    const P = PA.predictions, preds = (r.scores && r.scores.length ? r.scores.map(x => ({ className: x.n, probability: x.p })) : [{ className: r.name, probability: Number(r.conf) || 0 }]);
    const interp = P.interpret(preds, PA.config.THRESHOLDS);
    el.innerHTML = `<p class="small mb-s"><a href="#history">← Scan history</a></p><div class="page-head"><h1>${esc(r.fruitName)}</h1><p>Saved ${esc(u.dateTime(r.ts))}${r.state ? ` · assessment when saved: <b>${esc(STATE[r.state] || r.state)}</b>` : ""}</p></div>
      ${r.legacyUnsupported ? `<div class="banner warn mb">${u.icon("alert")}<div><b>Older scan</b>This scan was saved by an earlier version and uses a class (“${esc(r.name)}”) that isn’t one of the seven supported fruits.</div></div>` : ""}
      <div class="grid g1-2" style="align-items:start"><div class="panel">${r.img ? `<img src="${esc(r.img)}" alt="Saved thumbnail" style="width:100%;border-radius:8px">` : `<p class="muted small">No thumbnail was saved for this scan.</p>`}<button class="btn danger sm mt" id="d-del" type="button">${u.icon("trash")}Delete this scan</button></div><div id="d-res"></div></div>`;
    PA.results.mount(u.$("#d-res", el), { interp, readOnly: true });
    u.$("#d-del", el).addEventListener("click", async () => { if (await u.confirm("Delete this scan?", "It will be removed from this device.", "Delete", true)) { await PA.history.remove(r.id); location.hash = "#history"; u.toast("Scan deleted"); } });
  }
})();
