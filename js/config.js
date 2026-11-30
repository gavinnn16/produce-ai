/*  PRODUCE AI 3.0 — central configuration. Edit THIS file (or use Settings in the app) to change the model or backend.
 *  No secrets belong here: this file is public on GitHub Pages. API keys live only in the Worker's secrets. */
(function () {
  "use strict";
  const PA = (window.PA = window.PA || {});
  const read = k => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } };
  PA.config = {
    APP_NAME: "PRODUCE AI", VERSION: "3.0.0", TAGLINE: "IDENTIFY • LEARN • GROW",
    /* Your Teachable Machine image-classification model (must end with a slash). */
    MODEL_URL: "https://teachablemachine.withgoogle.com/models/9e_j2f3fa/",
    /* Base URL of the deployed Cloudflare Worker, e.g. "https://produce-ai-api.your-account.workers.dev". Empty = backend not connected. */
    API_BASE_URL: "",
    /* Libraries are loaded on demand (first time the scanner opens). Pinned to the versions the Teachable Machine export uses. */
    LIBS: ["https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@1.3.1/dist/tf.min.js", "https://cdn.jsdelivr.net/npm/@teachablemachine/image@0.8.5/dist/teachablemachine-image.min.js"],
    THRESHOLDS: { fruitMin: 0.6, statusMin: 0.7, top1Min: 0.5, unknownMax: 0.35 },
    LIVE: { intervalMs: 300, smoothFrames: 5 },
    UPLOAD: { maxBytes: 15 * 1024 * 1024, types: ["image/jpeg", "image/png", "image/webp"], exts: ["jpg", "jpeg", "png", "webp"], minPx: 64 },
    API: { timeoutMs: 15000, retries: 1 },
    ASSISTANT: { maxMessageChars: 1200, maxTurnsSent: 12 },
    modelUrl() { let u = (read("murl") || this.MODEL_URL).trim(); if (u && !u.endsWith("/")) u += "/"; return u; },
    apiBase() { return (read("pa_api") || this.API_BASE_URL).trim().replace(/\/+$/, ""); }
  };
})();
