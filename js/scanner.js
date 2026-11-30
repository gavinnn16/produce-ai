/*  PRODUCE AI 3.0 — scanner: live camera, upload/drag-drop, validation, prediction, results.
 *  Camera frames and uploaded photos stay in this browser tab. They are saved only if you choose "Save to history" (thumbnail only). */
(function () {
  "use strict";
  const PA = (window.PA = window.PA || {}), u = PA.u, esc = u.esc, cfg = PA.config;
  PA.pages = PA.pages || {};
  let cleanup = null;

  const CAM_ERRORS = {
    NotAllowedError: "Camera permission was denied. Allow camera access in your browser’s site settings and try again — or upload a photo instead.",
    PermissionDeniedError: "Camera permission was denied. Allow camera access in your browser’s site settings and try again — or upload a photo instead.",
    NotFoundError: "No camera was found on this device. You can upload a photo instead.",
    DevicesNotFoundError: "No camera was found on this device. You can upload a photo instead.",
    NotReadableError: "The camera is being used by another app or can’t be started. Close other apps using it and try again.",
    TrackStartError: "The camera is being used by another app or can’t be started. Close other apps using it and try again.",
    SecurityError: "Camera access needs a secure (HTTPS) page. Upload a photo instead, or open the HTTPS version of this site.",
    AbortError: "The camera stopped unexpectedly. Please try again."
  };

  /** Validate an uploaded file. Returns {img, url} or throws Error with a user-friendly message. */
  async function validateFile(f) {
    const up = cfg.UPLOAD;
    if (!f) throw new Error("No file was selected.");
    const ext = (f.name.split(".").pop() || "").toLowerCase();
    if (/heic|heif/.test(ext) || /heic|heif/.test(f.type)) throw new Error("HEIC photos aren’t supported by browsers yet. Use a JPG, PNG or WEBP image (on iPhone: Settings → Camera → Formats → Most Compatible).");
    if (!(up.types.includes(f.type) || (!f.type && up.exts.includes(ext)))) throw new Error(`“${f.name}” isn’t a supported image type. Use JPG, PNG or WEBP.`);
    if (f.size === 0) throw new Error("That file is empty.");
    if (f.size > up.maxBytes) throw new Error(`That image is ${(f.size / 1048576).toFixed(1)} MB. The limit is ${(up.maxBytes / 1048576).toFixed(0)} MB.`);
    const b = new Uint8Array(await f.slice(0, 12).arrayBuffer()), hex = Array.from(b).map(x => x.toString(16).padStart(2, "0")).join("");
    const ok = hex.startsWith("ffd8ff") || hex.startsWith("89504e47") || (hex.startsWith("52494646") && hex.slice(16, 24) === "57454250");
    if (!ok) throw new Error("That file doesn’t look like a real JPG, PNG or WEBP image.");
    const url = URL.createObjectURL(f), img = new Image(); img.src = url;
    try { await img.decode(); } catch (e) { URL.revokeObjectURL(url); throw new Error("That image couldn’t be read — it may be corrupted. Try another one."); }
    if (Math.min(img.naturalWidth, img.naturalHeight) < up.minPx) { URL.revokeObjectURL(url); throw new Error(`That image is too small (${img.naturalWidth}×${img.naturalHeight}). Use at least ${up.minPx}px.`); }
    return { img, url };
  }
  function beep() { try { if (!PA.settings.get("sound")) return; const c = new (window.AudioContext || window.webkitAudioContext)(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; g.gain.value = 0.05; o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 0.09); } catch (e) { /* ignore */ } }

  PA.pages.scanner = {
    title: "Scanner",
    destroy() { if (cleanup) cleanup(); cleanup = null; },
    render(el, param) {
      const P = PA.predictions, th = cfg.THRESHOLDS;
      el.innerHTML = `<div class="page-head"><h1>Scanner</h1><p>Identify an apple, banana, orange, grape, strawberry, guava or pomegranate. The model gives a <b>visual</b> edible / inedible classification — it cannot confirm that food is safe.</p></div>
      <div class="scan-grid"><div class="scan-sticky">
        <div class="stage" id="stage" aria-label="Scan area"></div>
        <div id="live" class="live-strip hide" aria-live="off"></div>
        <div class="ctl" id="ctl"></div>
        <p class="msg" id="msg" role="status" aria-live="polite"></p>
        <input type="file" id="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" hidden>
        <div id="mstat" class="mt-s"></div>
      </div><div id="out"></div></div>`;
      const $ = s => u.$(s, el), stage = $("#stage"), ctl = $("#ctl"), msg = $("#msg"), live = $("#live"), out = $("#out"), file = $("#file");
      let dead = false, camGen = 0, mode = "idle", stream = null, video = null, raf = 0, paused = false, frames = [], last = 0, interval = cfg.LIVE.intervalMs, liveBusy = false;
      let devices = [], devIdx = -1, facing = PA.settings.get("cam") || "environment", previewUrl = null, scanEl = null, from = "upload", fileKey = 0;

      const say = (t, err) => { msg.textContent = t || ""; msg.classList.toggle("err", !!err); };
      const stageIdle = () => `<div class="idle">${u.icon("scanner")}<b>Scan a fruit</b><span>Start the camera, or upload / drop a photo here.<br><span class="small">JPG, PNG or WEBP · up to ${(cfg.UPLOAD.maxBytes / 1048576) | 0} MB</span></span></div>`;
      const overlay = '<div class="reticle" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="scanline" aria-hidden="true"></div>';
      const btn = (id, label, icon, cls) => `<button class="btn ${cls || "ghost"}" id="${id}" type="button">${icon ? u.icon(icon) : ""}${label}</button>`;

      function controls() {
        const c = { idle: [btn("b-cam", "Start camera", "camera", ""), btn("b-up", "Upload image", "upload")],
          camera: [btn("b-cap", "Capture &amp; scan", "scanner", ""), btn("b-pause", paused ? "Resume" : "Pause", paused ? "play" : "pause"), devices.length > 1 ? btn("b-sw", "Switch camera", "switch") : "", btn("b-stop", "Stop", "x")],
          preview: [btn("b-scan", "Scan image", "scanner", ""), btn("b-retake", "Retake", "camera"), btn("b-clear", "Clear", "trash")],
          result: [btn("b-retake", "Retake", "camera"), btn("b-up", "Upload another", "upload"), btn("b-clear", "Clear image", "trash")] }[mode];
        ctl.innerHTML = c.join("");
        const on = (id, fn) => { const b = u.$("#" + id, ctl); if (b) b.addEventListener("click", fn); };
        on("b-cam", startCamera); on("b-up", () => file.click()); on("b-cap", capture); on("b-pause", () => { paused = !paused; renderLive(); controls(); });
        on("b-sw", switchCamera); on("b-stop", () => { stopCamera(); setMode("idle"); }); on("b-scan", () => runScan(scanEl)); on("b-retake", retake); on("b-clear", clearAll);
      }
      function setMode(m) { mode = m; live.classList.toggle("hide", m !== "camera"); controls(); }

      /* ---------- model status ---------- */
      function modelStatus() {
        const s = PA.model.state, box = $("#mstat"); if (!box) return;
        let h = "";
        if (s.status === "loading") h = `<div class="row small muted"><span class="spinner"></span>${esc(s.stage)}… ${Math.round(s.progress * 100)}%</div><div class="bar" style="grid-template-columns:1fr"><div class="track"><i style="width:${s.progress * 100}%;background:var(--emerald)"></i></div></div>`;
        else if (s.status === "error" || s.status === "nourl") h = `<div class="banner bad" role="alert">${u.icon("alert")}<div><b>Model could not be loaded</b>${esc(s.error)} <div class="mt-s"><button class="btn ghost sm" id="m-retry" type="button">Retry</button> <a class="btn ghost sm" href="#settings">Settings</a></div></div></div>`;
        else if (s.status === "ready") {
          h = `<div class="small muted row">${u.icon("check", 'style="width:16px;height:16px;color:var(--emerald)"')}Model ready · ${s.labels.length} classes read from the model</div>`;
          if (s.validation && !s.validation.ok) h += `<div class="banner warn mt-s">${u.icon("alert")}<div><b>Unexpected class labels</b>This app expects the 14 labels “Edible/Inedible” × 7 fruits. ${s.validation.missing.length ? "Missing: " + esc(s.validation.missing.join(", ")) + ". " : ""}${s.validation.unexpected.length ? "Unexpected: " + esc(s.validation.unexpected.join(", ")) + ". " : ""}Results for unexpected classes are not interpreted.</div></div>`;
        } else h = `<div class="small faint">The model loads when you start the camera or scan an image.</div>`;
        box.innerHTML = h; const r = u.$("#m-retry", box); if (r) r.addEventListener("click", () => { PA.model.reset(); PA.model.ensure().catch(() => {}); });
      }
      const offModel = PA.model.on(modelStatus); modelStatus();

      /* ---------- camera ---------- */
      function stopCamera() {
        camGen++; cancelAnimationFrame(raf); raf = 0;   // bumping camGen also cancels any camera start that is still waiting on permission
        if (stream) stream.getTracks().forEach(t => t.stop()); stream = null;
        if (video) { video.srcObject = null; video.remove(); video = null; }
        frames = []; stage.classList.remove("scanning");
      }
      async function getStream(constraints) {
        try { return await navigator.mediaDevices.getUserMedia(constraints); }
        catch (e) { if (e && e.name === "OverconstrainedError") return navigator.mediaDevices.getUserMedia({ video: true, audio: false }); throw e; }
      }
      async function startCamera(deviceId) {
        stopCamera(); const gen = camGen; releasePreview(); out.innerHTML = guide(); say("");
        const stale = () => gen !== camGen || dead;
        if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { say(!window.isSecureContext ? CAM_ERRORS.SecurityError : "This browser can’t access a camera. Upload a photo instead.", true); return; }
        say("Requesting camera…");
        PA.model.ensure().catch(() => {});                                   // load the model while the user grants permission
        try {
          const video_c = deviceId ? { deviceId: { exact: deviceId } } : { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 720 } };
          const got = await getStream({ video: video_c, audio: false });
          if (stale()) { got.getTracks().forEach(t => t.stop()); return; }      // user left the page / pressed Stop while permission was pending
          stream = got; video = document.createElement("video"); video.setAttribute("playsinline", ""); video.muted = true; video.autoplay = true; video.srcObject = stream;
          stage.innerHTML = ""; stage.appendChild(video); stage.insertAdjacentHTML("beforeend", overlay);
          await video.play(); if (stale()) return;
          const set = stream.getVideoTracks()[0].getSettings ? stream.getVideoTracks()[0].getSettings() : {};
          video.style.transform = set.facingMode === "user" ? "scaleX(-1)" : "";
          try { devices = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === "videoinput"); devIdx = devices.findIndex(d => d.deviceId === set.deviceId); } catch (e) { devices = []; }
          if (stale()) { stopCamera(); return; }
          paused = false; from = "camera"; frames = []; setMode("camera"); say("Hold the fruit steady in the frame, then tap Capture & scan."); renderLive();
          raf = requestAnimationFrame(loop);
        } catch (e) { if (stale()) return; stopCamera(); say(CAM_ERRORS[e && e.name] || "The camera couldn’t be started: " + (e && e.message || e), true); setMode("idle"); stage.innerHTML = stageIdle(); }
      }
      async function switchCamera() { if (devices.length < 2) return; devIdx = (devIdx + 1) % devices.length; await startCamera(devices[devIdx].deviceId); }

      /* live loop: throttled, skips while paused/hidden/not ready, adapts to slow devices */
      function loop(ts) {
        if (mode !== "camera" || dead) return; raf = requestAnimationFrame(loop);
        if (paused || document.hidden || liveBusy || !video || !video.videoWidth || PA.model.state.status !== "ready" || ts - last < interval) return;
        last = ts; liveBusy = true; const t0 = performance.now();
        PA.model.predict(video).then(o => {
          if (!o || mode !== "camera") return;
          frames.push(o); while (frames.length > cfg.LIVE.smoothFrames) frames.shift();
          interval = Math.max(cfg.LIVE.intervalMs, (performance.now() - t0) * 1.6); renderLive(P.interpret(P.smooth(frames), th));
        }).catch(() => { renderLive(null, "Prediction error — try Retry or reload."); }).finally(() => { liveBusy = false; });
      }
      function renderLive(it, err) {
        const s = PA.model.state;
        let body;
        if (paused) body = `<span class="muted">Scanning paused</span>`;
        else if (err) body = `<span style="color:var(--red)">${esc(err)}</span>`;
        else if (s.status === "loading") body = `<span class="muted">Loading model… ${Math.round(s.progress * 100)}%</span>`;
        else if (s.status !== "ready") body = `<span class="muted">${s.status === "error" || s.status === "nourl" ? "Model unavailable — see below" : "Waiting for the model…"}</span>`;
        else if (!it) body = `<span class="muted">Looking…</span>`;
        else if (it.outcome === "identified") body = `<b>${esc(it.fruit.fruitName)}</b><span class="badge ${it.status === "edible" ? "ok" : it.status === "inedible" ? "bad" : "warn"}">${esc(it.status)}</span><span class="muted">${u.pct(it.confidence)}</span>`;
        else if (it.outcome === "uncertain") body = `<span class="muted">Not sure yet — move closer or hold steady${it.fruit ? ` (maybe ${esc(it.fruit.fruitName.toLowerCase())}, ${u.pct(it.fruitProbability)})` : ""}</span>`;
        else body = `<span class="muted">No supported fruit in view</span>`;
        live.className = "live-strip" + (paused ? " paused" : ""); live.innerHTML = `<i class="pulse" aria-hidden="true"></i>${body}<span class="faint xs" style="margin-left:auto">live preview</span>`;
      }
      function capture() {
        if (!video || !video.videoWidth) return say("The camera isn’t ready yet.", true);
        const w = video.videoWidth, h = video.videoHeight, k = Math.min(1, 1280 / Math.max(w, h)), c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
        const flipped = video.style.transform; const ctx = c.getContext("2d"); if (flipped) { ctx.translate(c.width, 0); ctx.scale(-1, 1); } ctx.drawImage(video, 0, 0, c.width, c.height);
        stopCamera(); showImage(c, true); from = "camera"; runScan(scanEl);
      }

      /* ---------- images ---------- */
      function releasePreview() { if (previewUrl) { URL.revokeObjectURL(previewUrl); previewUrl = null; } scanEl = null; }
      function showImage(src, isCanvas) {
        releasePreview(); const img = new Image(); img.className = "preview"; img.alt = "Image to scan";
        if (isCanvas) { scanEl = src; img.src = src.toDataURL("image/jpeg", 0.85); }
        else { previewUrl = src.url; img.src = src.url; scanEl = src.img; }
        stage.innerHTML = ""; stage.appendChild(img); stage.insertAdjacentHTML("beforeend", overlay); setMode("preview");
      }
      async function takeFile(f) {
        say("Checking image…"); stopCamera();
        try { const r = await validateFile(f); from = "upload"; out.innerHTML = guide(); showImage(r, false); say("Image ready. Tap Scan image."); }
        catch (e) { say(e.message, true); if (mode === "preview" || mode === "result") return; setMode("idle"); stage.innerHTML = stageIdle(); }
      }
      file.addEventListener("change", () => { const f = file.files[0]; file.value = ""; if (f) takeFile(f); });
      ["dragenter", "dragover"].forEach(ev => stage.addEventListener(ev, e => { e.preventDefault(); stage.classList.add("drop"); }));
      ["dragleave", "drop"].forEach(ev => stage.addEventListener(ev, e => { e.preventDefault(); stage.classList.remove("drop"); }));
      stage.addEventListener("drop", e => { const fs = e.dataTransfer && e.dataTransfer.files; if (!fs || !fs.length) return say("Drop an image file (JPG, PNG or WEBP).", true); if (fs.length > 1) u.toast("Only the first image is used"); takeFile(fs[0]); });
      stage.addEventListener("click", e => { if (mode === "idle" && e.target.closest(".idle")) file.click(); });

      function retake() { out.innerHTML = guide(); if (from === "camera") { releasePreview(); startCamera(); } else { file.click(); } }
      function clearAll() { stopCamera(); releasePreview(); out.innerHTML = guide(); stage.innerHTML = stageIdle(); say(""); setMode("idle"); }

      /* ---------- scan ---------- */
      async function runScan(source) {
        if (!source) return say("Choose or capture an image first.", true);
        stage.classList.add("scanning"); say("Analysing…"); ctl.querySelectorAll("button").forEach(b => (b.disabled = true));
        let raw;
        try {
          await PA.model.ensure();
          for (let i = 0; i < 40 && PA.model.isBusy(); i++) await u.sleep(50);
          raw = await PA.model.predict(source);
          if (!raw) throw new Error("The model is busy. Please try again.");
        } catch (e) { stage.classList.remove("scanning"); setMode(mode === "result" ? "preview" : mode); say(PA.model.state.status === "error" || PA.model.state.status === "nourl" ? "The model isn’t available — see the message below." : "Scan failed: " + (e.message || e), true); return; }
        stage.classList.remove("scanning");
        const interp = P.interpret(raw, th); beep(); say(interp.outcome === "identified" ? "Scan complete." : interp.message || "Scan complete.");
        setMode("result");
        out.innerHTML = ""; const holder = document.createElement("div"); out.appendChild(holder);
        const save = async (a, answers) => {
          const thumb = PA.settings.get("thumbs") ? await PA.history.thumb(source, 160) : "";
          const top = interp.rawTop;
          await PA.history.add({ name: top ? top.raw : "Unknown", conf: interp.confidence || (top ? top.probability : 0), scores: interp.ranked.slice(0, 14).map(r => ({ n: r.raw, p: r.probability })), img: thumb,
            fruitKey: interp.fruit && interp.outcome === "identified" ? interp.fruit.fruitKey : null, fruitName: interp.outcome === "identified" ? interp.fruit.fruitName : "Not identified", status: interp.status, outcome: interp.outcome, state: a.state, fruitProb: interp.fruitProbability });
          u.toast("Saved to history");
        };
        const ctrl = PA.results.mount(holder, { interp, source, onSave: save, onAgain: retake });
        if (PA.settings.get("autoSave")) { const b = u.$("#rs-save", holder); if (b) b.click(); }
        holder.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
        return ctrl;
      }

      const guide = () => `<div class="panel"><h2>For the best result</h2><ul class="list mt-s small"><li>Use bright, even light and a plain background.</li><li>Show one fruit at a time, filling most of the frame.</li><li>Scan more than one side if you’re unsure.</li><li>The model only knows these seven fruits — other objects may be misread, so check the result makes sense.</li></ul>
        <div class="chips mt">${window.PRODUCE_FRUITS.fruits.map(f => `<a class="chip" href="#encyclopedia/${f.key}"><img src="${esc(f.image)}" alt="" width="20" height="20" style="width:20px;height:20px">${esc(f.name)}</a>`).join("")}</div></div>
        <div class="callout warn mt"><b>Important:</b> ${esc(PA.assessment.DISCLAIMER)}</div>`;

      const onVis = () => { if (document.hidden && mode === "camera") { frames = []; } };
      document.addEventListener("visibilitychange", onVis);
      stage.innerHTML = stageIdle(); out.innerHTML = guide(); setMode("idle");
      cleanup = () => { dead = true; stopCamera(); releasePreview(); offModel(); document.removeEventListener("visibilitychange", onVis); };
      if (param === "camera") startCamera();
    }
  };
})();
