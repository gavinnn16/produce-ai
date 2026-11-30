/*  PRODUCE AI 3.0 — small, responsive, accessible charts. Every chart has a text alternative; empty data gets an empty state. */
(function () {
  "use strict";
  const PA = (window.PA = window.PA || {}), u = PA.u, esc = u.esc;
  const C = (PA.charts = {});
  const empty = (title, msg) => `<div class="empty"><b>${esc(title)}</b>${esc(msg)}</div>`;
  C.empty = empty;
  const COLORS = ["var(--emerald)", "var(--blue)", "var(--amber)", "var(--red)", "#a98bd9", "var(--muted)"];

  /** Horizontal bars. items:[{label,value,sub?}], unit string. Highlights the largest. */
  C.hbars = (items, { unit = "", digits = 1, label = "Bar chart", missing = "—" } = {}) => {
    const have = items.filter(i => i.value != null);
    if (!have.length) return empty("No data to chart", "The source did not report this value.");
    const max = Math.max(...have.map(i => i.value)) || 1, top = Math.max(...have.map(i => i.value));
    return `<div class="bars" role="list" aria-label="${esc(label)}">` + items.map(i => i.value == null
      ? `<div class="bar" role="listitem"><span>${esc(i.label)}</span><div class="track"></div><b class="muted">${missing}</b></div>`
      : `<div class="bar ${i.value === top ? "top" : ""}" role="listitem" aria-label="${esc(i.label)}: ${u.num(i.value, digits)} ${esc(unit)}"><span title="${esc(i.label)}">${esc(i.label)}</span><div class="track"><i style="width:${Math.max(1.5, i.value / max * 100)}%"></i></div><b>${u.num(i.value, digits)}<span class="xs muted"> ${esc(unit)}</span></b></div>`).join("") + "</div>";
  };

  /** Stacked macro bars: carbs / protein / fat in g per 100 g; the rest (water, minerals, other) shown faint. */
  C.macros = rows => {
    const ok = rows.filter(r => [r.carbs, r.protein, r.fat].some(v => v != null));
    if (!ok.length) return empty("No data to chart", "Macronutrient values are not available.");
    const seg = (v, c, n) => (v ? `<i title="${n}: ${u.num(v)} g" style="flex:${v};background:${c}"></i>` : "");
    return `<div class="bars" style="gap:12px" role="list" aria-label="Macronutrients in grams per 100 grams">` + ok.map(r => {
      const rest = Math.max(0, 100 - (r.carbs || 0) - (r.protein || 0) - (r.fat || 0));
      return `<div role="listitem" aria-label="${esc(r.label)}: carbohydrate ${u.num(r.carbs)} g, protein ${u.num(r.protein)} g, fat ${u.num(r.fat)} g per 100 g"><div class="row between small"><span>${esc(r.label)}</span><span class="muted xs">C ${u.num(r.carbs)} · P ${u.num(r.protein)} · F ${u.num(r.fat)} g</span></div>
      <div style="display:flex;height:12px;border-radius:4px;overflow:hidden;background:var(--line);margin-top:4px;gap:1px">${seg(r.carbs, "var(--emerald)", "Carbohydrate")}${seg(r.protein, "var(--blue)", "Protein")}${seg(r.fat, "var(--amber)", "Fat")}<i style="flex:${rest};background:var(--line)" title="Water, minerals and other"></i></div></div>`;
    }).join("") + `</div><div class="legend"><span><i style="background:var(--emerald)"></i>Carbohydrate</span><span><i style="background:var(--blue)"></i>Protein</span><span><i style="background:var(--amber)"></i>Fat</span><span><i style="background:var(--line)"></i>Water &amp; other</span></div>`;
  };

  /** Donut. slices:[{label,value,color?}] — returns empty state when total is 0. */
  C.donut = (slices, { center = "", label = "Distribution" } = {}) => {
    const total = slices.reduce((a, s) => a + s.value, 0);
    if (!total) return empty("Nothing to show yet", "Scan some fruit to see this chart.");
    const R = 42, L = 2 * Math.PI * R; let off = 0;
    const arcs = slices.filter(s => s.value > 0).map((s, i) => { const len = s.value / total * L; const el = `<circle cx="60" cy="60" r="${R}" fill="none" style="stroke:${s.color || COLORS[i % COLORS.length]}" stroke-width="16" stroke-dasharray="${len} ${L - len}" stroke-dashoffset="${-off}" transform="rotate(-90 60 60)"><title>${esc(s.label)}: ${s.value}</title></circle>`; off += len; return el; }).join("");
    const summary = slices.map(s => `${s.label} ${s.value}`).join(", ");
    return `<div class="row" style="gap:18px;align-items:center"><svg class="chart" style="width:130px;flex:none" viewBox="0 0 120 120" role="img" aria-label="${esc(label)}: ${esc(summary)}">${arcs}<text x="60" y="58" text-anchor="middle" class="ink" style="font:600 20px var(--serif);fill:var(--text)">${esc(center || total)}</text><text x="60" y="73" text-anchor="middle">total</text></svg>
      <ul class="legend" style="flex-direction:column;gap:6px;margin:0;padding:0;list-style:none">${slices.map((s, i) => `<li><i style="background:${s.color || COLORS[i % COLORS.length]}"></i>${esc(s.label)} <b style="color:var(--text)">${s.value}</b></li>`).join("")}</ul></div>`;
  };

  /** Vertical columns. items:[{label,value}] */
  C.columns = (items, { label = "Column chart", unit = "", height = 130 } = {}) => {
    const total = items.reduce((a, i) => a + i.value, 0);
    if (!items.length || !total) return empty("Nothing to show yet", "There is not enough data for this chart.");
    const W = 320, H = height, pad = 18, bw = (W - 8) / items.length, max = Math.max(...items.map(i => i.value));
    const every = Math.ceil(items.length / 8);
    const bars = items.map((i, k) => { const h = i.value / max * (H - pad - 14); const x = 4 + k * bw; return `<rect x="${x + bw * .12}" y="${H - pad - h}" width="${bw * .76}" height="${Math.max(h, i.value ? 1.5 : 0)}" rx="2" style="fill:${i.value === max ? "var(--emerald)" : "var(--forest-2)"}"><title>${esc(i.label)}: ${i.value} ${esc(unit)}</title></rect>${k % every === 0 ? `<text x="${x + bw / 2}" y="${H - 4}" text-anchor="middle">${esc(i.label)}</text>` : ""}${i.value ? `<text x="${x + bw / 2}" y="${H - pad - h - 3}" text-anchor="middle" class="ink" style="fill:var(--text)">${i.value}</text>` : ""}`; }).join("");
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}: ${esc(items.map(i => i.label + " " + i.value).join(", "))}"><line class="axis" x1="0" x2="${W}" y1="${H - pad}" y2="${H - pad}"/>${bars}</svg>`;
  };

  /** Seasonal calendar. rows:[{name, harvest:[1..12], peak:[...], note}] ; highlights the current month. */
  C.calendar = (rows, month) => {
    const M = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"], names = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    return `<div class="cal" role="table" aria-label="Typical harvest months by fruit">` + `<span role="columnheader"></span>` + M.map((m, i) => `<span class="m ${i + 1 === month ? "now" : ""}" role="columnheader" title="${names[i]}">${m}</span>`).join("") +
      rows.map(r => `<span class="name" role="rowheader">${esc(r.name)}</span>` + M.map((m, i) => { const mo = i + 1, p = r.peak.includes(mo), a = r.harvest.includes(mo); return `<span class="cell ${p ? "peak" : a ? "avail" : ""} ${mo === month ? "now" : ""}" role="cell" aria-label="${esc(r.name)} ${names[i]}: ${p ? "peak harvest" : a ? "harvest window" : "outside typical harvest"}"></span>`; }).join("")).join("") +
      `</div><div class="legend"><span><i style="background:var(--emerald)"></i>Peak</span><span><i style="background:var(--forest-2)"></i>Harvest window</span><span><i style="background:var(--line)"></i>Outside typical harvest</span></div>`;
  };
})();
