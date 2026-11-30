/*  PRODUCE AI 3.0 — shared utilities */
(function () {
  "use strict";
  const PA = (window.PA = window.PA || {});
  const u = (PA.u = {});

  u.$ = (s, r) => (r || document).querySelector(s);
  u.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  u.esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  u.safeUrl = x => { try { const p = new URL(x, location.href); return /^https?:$/.test(p.protocol) ? p.href : "#"; } catch (e) { return "#"; } };
  u.debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  u.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  u.sleep = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- icons (stroke, currentColor) ---------- */
  const P = {
    dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
    scanner: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="3.2"/>',
    assistant: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 11h7M8.5 14h4"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5z"/><path d="M4 19a2 2 0 0 1 2-2h13"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    shield: '<path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6l8-3z"/><path d="M8.5 12l2.5 2.5L15.5 10"/>',
    pulse: '<path d="M3 12h4l2.5-6 4 12 2.5-6H21"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>', download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
    camera: '<path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    switch: '<path d="M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5"/>',
    pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M7 5l12 7-12 7z"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    send: '<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>', alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
    heart: '<path d="M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.4-7 10-7 10z"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', leaf: '<path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15"/><path d="M5 19c3-5 6-8 10-10"/>'
  };
  u.icon = (n, extra) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" ${extra || ""}>${P[n] || ""}</svg>`;

  /* ---------- formatting ---------- */
  u.pct = (p, d) => (Number(p) * 100).toFixed(d == null ? 0 : d) + "%";
  u.num = (v, d) => (v == null || !Number.isFinite(Number(v)) ? "—" : Number(v).toLocaleString(undefined, { maximumFractionDigits: d == null ? 1 : d }));
  u.date = iso => { if (!iso) return "date not stated"; const d = new Date(iso.length === 7 ? iso + "-01" : iso); if (Number.isNaN(d.getTime())) return String(iso); return iso.length === 4 ? iso : iso.length === 7 ? d.toLocaleDateString(undefined, { year: "numeric", month: "short" }) : d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }); };
  u.dateTime = t => new Date(t).toLocaleString(undefined, { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  u.ago = t => { const s = Math.max(0, (Date.now() - new Date(t).getTime()) / 1000); if (s < 60) return "just now"; if (s < 3600) return Math.round(s / 60) + " min ago"; if (s < 86400) return Math.round(s / 3600) + " h ago"; return Math.round(s / 86400) + " d ago"; };

  /* ---------- storage + settings ---------- */
  const mem = {};
  u.store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? (k in mem ? mem[k] : d) : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { mem[k] = v; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } delete mem[k]; },
    raw(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } },
    setRaw(k, v) { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  };
  const DEFAULTS = { theme: "dark", sound: false, cam: "environment", top: 5, climate: "", hemisphere: "north", thumbs: true, autoSave: false, saveChat: true, includeCtx: true };
  PA.settings = {
    all() { const s = u.store.get("pa", {}); return Object.assign({}, DEFAULTS, s && typeof s === "object" ? s : {}); },
    get(k) { return this.all()[k]; },
    set(k, v) { const s = this.all(); s[k] = v; u.store.set("pa", s); document.dispatchEvent(new CustomEvent("pa:settings", { detail: { key: k, value: v } })); },
    DEFAULTS
  };
  u.applyTheme = () => {
    const t = PA.settings.get("theme"), r = document.documentElement;
    const eff = t === "system" ? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark") : t;
    r.setAttribute("data-theme", eff);
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = eff === "light" ? "#f3f6f4" : "#080c0a";
  };

  /* ---------- toast + modal ---------- */
  let tt;
  u.toast = msg => { const el = u.$("#toast"); if (!el) return; el.textContent = msg; el.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => el.classList.remove("show"), 2600); };
  /** Promise-based modal. actions: [{label, value, cls}]. Resolves with the clicked value (or null on Esc/scrim). */
  u.modal = ({ title, body, actions }) => new Promise(res => {
    const prev = document.activeElement, root = u.$("#modal-root");
    const el = document.createElement("div"); el.className = "modal-scrim";
    el.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt"><h2 id="mt">${u.esc(title)}</h2><div>${body || ""}</div><div class="actions">${(actions || [{ label: "Close", value: null, cls: "ghost" }]).map((a, i) => `<button class="btn ${a.cls || ""}" data-i="${i}">${u.esc(a.label)}</button>`).join("")}</div></div>`;
    const done = v => { el.remove(); document.removeEventListener("keydown", key); prev && prev.focus && prev.focus(); res(v); };
    const key = e => { if (e.key === "Escape") done(null); };
    el.addEventListener("click", e => { if (e.target === el) done(null); const b = e.target.closest("[data-i]"); if (b) done((actions || [{ value: null }])[+b.dataset.i].value); });
    document.addEventListener("keydown", key); root.appendChild(el);
    (el.querySelector(".btn:last-child") || el).focus();
  });
  u.confirm = (title, body, okLabel, danger) => u.modal({ title, body: `<p class="muted">${body}</p>`, actions: [{ label: "Cancel", value: false, cls: "ghost" }, { label: okLabel || "Confirm", value: true, cls: danger ? "danger" : "" }] });

  /* ---------- tiny, safe markdown (escape first, then format) ---------- */
  u.md = text => {
    const inline = s => u.esc(s)
      .replace(/`([^`\n]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,;:!?]|$)/g, "$1<em>$2</em>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (m, t, h) => `<a href="${u.safeUrl(h.replace(/&amp;/g, "&"))}" target="_blank" rel="noopener noreferrer">${t}</a>`);
    const out = []; let list = null;
    const flush = () => { if (list) { out.push(`<${list.t}>${list.items.map(i => `<li>${inline(i)}</li>`).join("")}</${list.t}>`); list = null; } };
    String(text || "").replace(/\r/g, "").split(/\n{2,}/).forEach(block => {
      const lines = block.split("\n").filter(l => l.trim());
      let para = [];
      const endPara = () => { if (para.length) { out.push(`<p>${para.map(inline).join("<br>")}</p>`); para = []; } };
      lines.forEach(l => {
        let m;
        if ((m = l.match(/^\s*[-*•]\s+(.*)$/))) { endPara(); if (!list || list.t !== "ul") { flush(); list = { t: "ul", items: [] }; } list.items.push(m[1]); }
        else if ((m = l.match(/^\s*\d+[.)]\s+(.*)$/))) { endPara(); if (!list || list.t !== "ol") { flush(); list = { t: "ol", items: [] }; } list.items.push(m[1]); }
        else if ((m = l.match(/^\s*#{1,4}\s+(.*)$/))) { endPara(); flush(); out.push(`<p><strong>${inline(m[1])}</strong></p>`); }
        else { flush(); para.push(l.trim()); }
      });
      endPara(); flush();
    });
    return out.join("");
  };

  u.download = (name, text, type) => { const a = document.createElement("a"); const url = URL.createObjectURL(new Blob([text], { type: type || "text/plain" })); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); };
  u.fruit = key => (window.PRODUCE_FRUITS && window.PRODUCE_FRUITS.find(key)) || null;
  u.fruitImg = (f, cls) => `<img src="${u.esc(f.image)}" alt="" ${cls ? `class="${cls}"` : ""} loading="lazy" decoding="async" width="64" height="64">`;
})();
