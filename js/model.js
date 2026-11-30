/*  PRODUCE AI 3.0 — Teachable Machine model loading and prediction.
 *  TensorFlow.js + the Teachable Machine image library are loaded on demand (first scan), not at page load.
 *  Class labels are read from the model itself; nothing assumes class order. */
(function () {
  "use strict";
  const PA = (window.PA = window.PA || {}), cfg = PA.config;
  const state = { status: "idle", stage: "", progress: 0, labels: [], validation: null, error: null, url: "", loadedAt: null };
  const listeners = [];
  let model = null, loading = null, busy = false;
  const emit = () => { listeners.forEach(f => { try { f(state); } catch (e) { /* ignore */ } }); document.dispatchEvent(new CustomEvent("pa:model", { detail: state })); };
  const set = p => { Object.assign(state, p); emit(); };

  function loadScript(src) {
    return new Promise((res, rej) => {
      if (document.querySelector(`script[data-lib="${src}"]`)) return res();
      const s = document.createElement("script"); s.src = src; s.async = true; s.dataset.lib = src; s.crossOrigin = "anonymous";
      const t = setTimeout(() => rej(new Error("timeout")), 25000);
      s.onload = () => { clearTimeout(t); res(); }; s.onerror = () => { clearTimeout(t); s.remove(); rej(new Error("blocked or offline")); };
      document.head.appendChild(s);
    });
  }
  const withTimeout = (p, ms, msg) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(msg)), ms))]);

  async function doLoad() {
    const url = cfg.modelUrl();
    if (!url || /PASTE_MY/.test(url)) throw Object.assign(new Error("No model URL is configured. Add your Teachable Machine model URL in Settings."), { kind: "nourl" });
    set({ status: "loading", stage: "Loading TensorFlow.js", progress: 0.08, error: null, url });
    if (!window.tf) { try { await loadScript(cfg.LIBS[0]); } catch (e) { throw Object.assign(new Error("Could not load TensorFlow.js. Check your connection or any content blocker, then retry."), { kind: "lib" }); } }
    set({ stage: "Loading image classification library", progress: 0.3 });
    if (!window.tmImage) { try { await loadScript(cfg.LIBS[1]); } catch (e) { throw Object.assign(new Error("Could not load the Teachable Machine library. Check your connection or any content blocker, then retry."), { kind: "lib" }); } }
    set({ stage: "Downloading your model", progress: 0.5 });
    try { model = await withTimeout(window.tmImage.load(url + "model.json", url + "metadata.json"), 45000, "The model download timed out."); }
    catch (e) { model = null; throw Object.assign(new Error("Could not load the model from " + url + " — check the Model URL in Settings and that the model is shared publicly. (" + (e && e.message || e) + ")"), { kind: "model" }); }
    set({ stage: "Reading class labels", progress: 0.8 });
    const labels = model.getClassLabels ? model.getClassLabels() : [];
    const validation = PA.predictions.validateLabels(labels);
    set({ labels, validation, stage: "Warming up", progress: 0.92 });
    try { const c = document.createElement("canvas"); c.width = c.height = 224; await model.predict(c); } catch (e) { /* warm-up is best effort */ }
    set({ status: "ready", stage: "Ready", progress: 1, loadedAt: Date.now() });
    return model;
  }

  PA.model = {
    state,
    on(fn) { listeners.push(fn); return () => listeners.splice(listeners.indexOf(fn), 1); },
    /** Idempotent: starts loading once, shares the same promise, and can be retried after an error. */
    ensure() {
      if (state.status === "ready" && model && state.url === cfg.modelUrl()) return Promise.resolve(model);
      if (loading) return loading;
      loading = doLoad().catch(e => { set({ status: e.kind === "nourl" ? "nourl" : "error", stage: "", progress: 0, error: e.message }); throw e; }).finally(() => { loading = null; });
      return loading;
    },
    reset() { model = null; loading = null; set({ status: "idle", stage: "", progress: 0, labels: [], validation: null, error: null, loadedAt: null }); },
    isBusy: () => busy,
    /** source: <img>, <video> or <canvas>. Returns [{className, probability}] or null if a prediction is already running. */
    async predict(source) {
      if (!model) throw new Error("The model is not loaded yet.");
      if (busy) return null;
      busy = true;
      try { const out = await model.predict(source); return out.map(p => ({ className: p.className, probability: p.probability })); }
      finally { busy = false; }
    }
  };
})();
