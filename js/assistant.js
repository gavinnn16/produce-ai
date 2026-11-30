/*  PRODUCE AI 3.0 — AI assistant (chat). Talks only to the PRODUCE AI backend; no API keys exist in the browser.
 *  Receives scan context automatically, but is told the edible/inedible label is a visual classification, not a safety check. */
(function () {
  "use strict";
  const PA = (window.PA = window.PA || {}), u = PA.u, esc = u.esc, cfg = PA.config;
  PA.pages = PA.pages || {};
  const GENERAL = ["How can I tell normal ripening from spoilage?", "How should I wash fruit before eating it?", "How do I store cut fruit safely?", "Which of these seven fruits grows best in a cold climate?"];
  const ERR = {
    AI_NOT_CONFIGURED: "The assistant isn’t set up on the server yet (the Gemini API key hasn’t been added). See backend/README.md.",
    RATE_LIMITED: "You’re sending messages quickly. Please wait a few seconds and try again.",
    AI_QUOTA: "The AI service is busy or its usage quota has been reached. Please try again shortly.",
    AI_BLOCKED: "The AI service declined to answer that. Try rephrasing your question.",
    AI_AUTH: "The server’s AI credentials were rejected. The site owner needs to check the Gemini API key.",
    TIMEOUT: "The assistant took too long to answer. Please try again.", NETWORK: "Couldn’t reach the PRODUCE AI backend. Check your connection and try again.",
    ORIGIN_NOT_ALLOWED: "The backend doesn’t allow requests from this website yet (ALLOWED_ORIGINS).", PAYLOAD_TOO_LARGE: "That message is too long."
  };
  let ctl = null, offApiFn = null;

  PA.pages.assistant = {
    title: "AI Assistant",
    destroy() { if (ctl) ctl.abort(); ctl = null; if (offApiFn) offApiFn(); offApiFn = null; },
    render(el) {
      const F = window.PRODUCE_FRUITS, max = cfg.ASSISTANT.maxMessageChars, saveChat = () => PA.settings.get("saveChat");
      let msgs = saveChat() ? (u.store.get("pa_chat", []) || []).filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string") : [];
      let fruit = PA.state.assistantFruit || "", sending = false, includeCtx = !!PA.settings.get("includeCtx");
      const fromScan = !!PA.state.fromScan; PA.state.fromScan = false; PA.state.assistantFruit = null;
      const scan = () => (PA.state.scan && Date.now() - PA.state.scan.at < 4 * 3600 * 1000 ? PA.state.scan : null);
      if (fromScan && scan()) includeCtx = true;

      el.innerHTML = `<div class="page-head"><h1>AI Assistant</h1><p>Ask about identifying, growing, storing and handling the seven supported fruits. Answers come from Google’s Gemini model through the PRODUCE AI backend, grounded in the app’s fruit notes. It can make mistakes and <b>never confirms that food is safe</b>.</p></div><div id="as-banner"></div>
      <div class="assist"><aside class="assist-side">
        <div class="panel"><h2>Topic</h2><p class="small muted mb-s">Pick a fruit to focus the answers.</p><div class="chips" id="as-fruits" role="group" aria-label="Fruit topic"></div></div>
        <div class="ctx-card" id="as-ctx"></div>
        <div class="panel"><label class="field">Growing climate<select id="as-climate"><option value="">Not set</option>${F.climates.map(c => `<option value="${c.key}" ${PA.settings.get("climate") === c.key ? "selected" : ""}>${esc(c.label)}</option>`).join("")}</select></label><p class="faint xs mt-s">Used to tailor growing advice.</p></div>
      </aside>
      <section class="chat" aria-label="Conversation"><div class="chat-head"><b>PRODUCE AI Assistant</b><span class="badge plain" id="as-state"></span><span class="muted xs" id="as-ctxline"></span><button class="btn ghost sm" id="as-clear" type="button" style="margin-left:auto">${u.icon("trash")}Clear conversation</button></div>
        <div class="chat-log" id="as-log" role="log" aria-live="polite" aria-label="Messages"></div><div class="suggest" id="as-sug"></div>
        <form class="composer" id="as-form" autocomplete="off"><label class="sr-only" for="as-in">Your question</label><textarea id="as-in" rows="1" maxlength="${max}" placeholder="Ask about a fruit…" enterkeyhint="send"></textarea><button class="btn" id="as-send" type="submit" aria-label="Send message">${u.icon("send")}<span class="hide-s">Send</span></button><div class="composer-foot"><span id="as-hint">Enter to send · Shift+Enter for a new line</span><span id="as-count">0/${max}</span></div></form></section></div>`;
      const $ = s => u.$(s, el), log = $("#as-log"), input = $("#as-in"), form = $("#as-form");

      const connected = () => PA.api.configured();
      function banner() {
        const b = $("#as-banner"); if (!connected()) { b.innerHTML = PA.fresh.notConnected(); $("#as-state").textContent = "Not connected"; return; }
        const h = PA.api.health, ok = h && h.services.assistant.configured;
        $("#as-state").className = "badge " + (PA.api.status === "ok" ? (ok ? "ok" : "warn") : PA.api.status === "down" ? "bad" : "plain");
        $("#as-state").textContent = PA.api.status === "ok" ? (ok ? "Online" : "Key missing") : PA.api.status === "down" ? "Unreachable" : "Checking…";
        b.innerHTML = PA.api.status === "down" ? `<div class="banner bad mb">${u.icon("alert")}<div><b>Backend unreachable</b>Couldn’t reach ${esc(cfg.apiBase())}. Check the URL in <a href="#settings">Settings</a>.</div></div>` : (PA.api.status === "ok" && !ok ? `<div class="banner warn mb">${u.icon("alert")}<div><b>Assistant not configured</b>The backend is running but has no Gemini API key yet. See <code>backend/README.md</code>.</div></div>` : "");
      }
      const offApi = (() => { const f = () => { if (u.$("#as-state", el)) banner(); }; document.addEventListener("pa:api", f); return () => document.removeEventListener("pa:api", f); })();
      PA.api.checkHealth().then(banner); banner();

      function fruitChips() {
        $("#as-fruits").innerHTML = `<button class="chip" aria-pressed="${!fruit}" data-k="">General</button>` + F.fruits.map(f => `<button class="chip" aria-pressed="${fruit === f.key}" data-k="${f.key}"><img src="${esc(f.image)}" alt="" width="18" height="18" style="width:18px;height:18px">${esc(f.name)}</button>`).join("");
        u.$$("[data-k]", $("#as-fruits")).forEach(b => b.addEventListener("click", () => { fruit = b.dataset.k; fruitChips(); suggestions(); }));
      }
      function ctxCard() {
        const s = scan(), c = $("#as-ctx"), line = $("#as-ctxline");
        line.textContent = s && includeCtx ? "Using your latest scan" + (s.fruitKey ? ": " + u.fruit(s.fruitKey).name + (s.classification.status ? " · " + s.classification.status : "") : "") : "";
        if (!s) { c.innerHTML = `<b>Scan context</b><span class="muted">No recent scan. Scan a fruit and tap “Ask PRODUCE AI” to bring the result in automatically.</span>`; return; }
        const cl = s.classification, f = s.fruitKey ? u.fruit(s.fruitKey) : null;
        c.innerHTML = `<b>Scan context</b><span>${f ? esc(f.name) : "Fruit not identified"}${cl.status ? ` · ${esc(cl.status)} <span class="muted">(visual classification)</span>` : ""}${cl.confidence != null ? ` · ${u.pct(cl.confidence)}` : ""}</span><span class="muted">Assessment: ${esc(s.assessment.state || "—")}</span>
          <label class="check mt-s"><input type="checkbox" id="as-ctx-on" ${includeCtx ? "checked" : ""}>Include this scan with my questions</label><span class="faint xs">Only text (labels, scores, your answers) is sent — never the photo.</span>`;
        u.$("#as-ctx-on", c).addEventListener("change", e => { includeCtx = e.target.checked; PA.settings.set("includeCtx", includeCtx); ctxCard(); suggestions(); });
      }
      function suggestions() {
        const f = fruit ? u.fruit(fruit) : null, list = (f ? f.suggestions : GENERAL).slice(0, 4);
        const s = scan();
        const extra = includeCtx && s && s.fruitKey && (!fruit || fruit === s.fruitKey) ? [`What does my scan result for ${u.fruit(s.fruitKey).name.toLowerCase()} mean?`] : [];
        $("#as-sug").innerHTML = extra.concat(list).map(q => `<button class="chip" type="button" data-q="${esc(q)}">${esc(q)}</button>`).join("");
        u.$$("[data-q]", $("#as-sug")).forEach(b => b.addEventListener("click", () => send(b.dataset.q)));
      }

      const time = t => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      function bubble(m, i) {
        if (m.err) return `<div class="bubble err" role="alert"><b>Couldn’t get an answer</b><br>${esc(m.content)}<br><button class="btn ghost sm mt-s" data-retry="${i}" type="button">Try again</button></div>`;
        return m.role === "user" ? `<div class="bubble user">${esc(m.content).replace(/\n/g, "<br>")}<span class="meta">${time(m.ts)}</span></div>`
          : `<div class="bubble bot">${u.md(m.content)}<span class="meta">${time(m.ts)}${m.model ? " · AI-generated, can be wrong" : ""}${m.truncated ? " · answer was cut short — ask me to continue" : ""}</span></div>`;
      }
      function renderLog(typing) {
        log.innerHTML = `<div class="bubble bot">Hi! I can help with identifying, growing, storing and handling apples, bananas, oranges, grapes, strawberries, guavas and pomegranates. I can’t see your photos and I can’t confirm that any food is safe — when there’s mould, slime, a sour smell or doubt, the safest answer is to throw it out.</div>` + msgs.map(bubble).join("") + (typing ? `<div class="typing" aria-label="The assistant is typing"><i></i><i></i><i></i></div>` : "");
        u.$$("[data-retry]", log).forEach(b => b.addEventListener("click", () => { const i = +b.dataset.retry; msgs.splice(i, 1); const last = msgs[msgs.length - 1]; if (last && last.role === "user") { const t = last.content; msgs.pop(); send(t); } }));
        log.scrollTop = log.scrollHeight;
      }
      const persist = () => { if (saveChat()) u.store.set("pa_chat", msgs.filter(m => !m.err).slice(-60)); else u.store.del("pa_chat"); };

      async function send(text) {
        text = String(text || "").trim();
        if (!text) { $("#as-hint").textContent = "Type a question first."; input.focus(); return; }
        if (sending) return;
        if (!connected()) { u.toast("Connect the backend in Settings first"); return; }
        sending = true; $("#as-send").disabled = true; input.value = ""; resize(); counter();
        msgs.push({ role: "user", content: text, ts: Date.now() }); persist(); renderLog(true);
        ctl = new AbortController();
        const hist = msgs.filter(m => !m.err).slice(-cfg.ASSISTANT.maxTurnsSent).map(m => ({ role: m.role, content: m.content }));
        const body = { messages: hist, fruit: fruit || undefined, climate: PA.settings.get("climate") || undefined };
        if (includeCtx && scan()) { const s = scan(); body.context = { fruitKey: s.fruitKey, classification: s.classification, assessment: s.assessment, answers: s.answers }; }
        const r = await PA.api.post("/api/assistant", body, { timeoutMs: 70000, signal: ctl.signal });
        sending = false; if (!u.$("#as-send", el)) return; $("#as-send").disabled = false;
        if (r.aborted) return;
        if (r.ok) msgs.push({ role: "assistant", content: r.data.reply, ts: Date.now(), model: r.data.model, truncated: r.data.truncated });
        else msgs.push({ role: "assistant", err: true, content: ERR[r.error.code] || r.error.message || "Something went wrong.", ts: Date.now() });
        persist(); renderLog(); $("#as-hint").textContent = "Enter to send · Shift+Enter for a new line"; input.focus();
      }

      const resize = () => { input.style.height = "auto"; input.style.height = Math.min(140, input.scrollHeight) + "px"; };
      const counter = () => { $("#as-count").textContent = input.value.length + "/" + max; };
      input.addEventListener("input", () => { resize(); counter(); });
      input.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(input.value); } });
      form.addEventListener("submit", e => { e.preventDefault(); send(input.value); });
      $("#as-clear").addEventListener("click", async () => { if (!msgs.length) return u.toast("Nothing to clear"); if (await u.confirm("Clear this conversation?", "Messages saved on this device will be deleted. This can’t be undone.", "Clear", true)) { msgs = []; u.store.del("pa_chat"); renderLog(); u.toast("Conversation cleared"); } });
      $("#as-climate").addEventListener("change", e => PA.settings.set("climate", e.target.value));

      fruitChips(); ctxCard(); suggestions(); renderLog();
      if (!connected()) { input.disabled = true; $("#as-send").disabled = true; input.placeholder = "Connect the backend in Settings to chat"; }
      offApiFn = offApi;
    }
  };
})();
