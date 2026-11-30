# PRODUCE AI 3.0 — Identify • Learn • Grow

A browser-based fruit identification and food-information platform built around **your own Google Teachable Machine model** (14 classes: *Edible / Inedible* × apple, banana, orange, grapes, strawberry, guava, pomegranate).

- **Frontend**: static HTML / CSS / vanilla JavaScript — deploys to **GitHub Pages**. TensorFlow.js + the Teachable Machine image library load on demand.
- **Backend**: a **Cloudflare Worker** (`backend/`) that keeps API keys secret and provides the AI assistant (Gemini), live nutrition (USDA FoodData Central), recalls (CFIA feed + openFDA) and research (PubMed).
- **Important**: “Edible” / “Inedible” is the model's **visual classification**. It is never presented as a food-safety decision, and nothing in the app says food is safe.

> Model URL: `https://teachablemachine.withgoogle.com/models/9e_j2f3fa/` (configured in `js/config.js`, overridable in Settings).

---

## What works immediately, and what needs setup

| Feature | Works with no setup? | Needs |
|---|---|---|
| Scanner (camera, live preview, upload, drag-and-drop, results, three-state assessment) | **Yes** | Internet on first use (loads TensorFlow.js from jsDelivr and your model from Teachable Machine); HTTPS or `localhost` for the camera |
| Scan history, statistics, charts, export/delete | **Yes** | — (stored in your browser) |
| Fruit encyclopedia (7 fruits), seasonal calendar, food-handling guidance | **Yes**, also offline after first visit | — |
| Nutrition comparison | **Yes** with *static* approximate values (clearly labelled) | Backend for **live** USDA values |
| AI assistant | No | Deployed backend + `GEMINI_API_KEY` |
| Live recalls (CFIA + FDA), research (PubMed) | No | Deployed backend (no keys required) |
| Live USDA nutrition | No | Deployed backend; a free `USDA_API_KEY` is strongly recommended (the shared `DEMO_KEY` is heavily rate-limited) |
| AI description of a photo (optional, per-use consent) | No | Deployed backend + `GEMINI_API_KEY` |

Without the backend the app says so plainly (“Backend not connected”) and never shows invented data.

---

## Deploy the frontend to GitHub Pages

1. Create a GitHub repository and push this folder's contents (`index.html` at the repository root).
2. **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main`, folder `/ (root)`**.
3. After a minute your site is live at `https://<user>.github.io/<repo>/`. All paths in the app are relative, so project sub-paths work (tested under `/produce-ai/`).
4. Deploy the backend (below), then either set `API_BASE_URL` in `js/config.js` and commit, **or** have users paste the Worker URL under **Settings → AI backend**.

The camera requires a secure context: GitHub Pages (HTTPS) and `http://localhost` are fine.

## Deploy the backend (Cloudflare Workers)

Full steps, secrets and troubleshooting are in [`backend/README.md`](backend/README.md). In short:

```bash
cd backend
npm install
npx wrangler login
# 1) edit wrangler.toml → ALLOWED_ORIGINS = "https://<user>.github.io"
npx wrangler secret put GEMINI_API_KEY      # https://aistudio.google.com/
npx wrangler secret put USDA_API_KEY        # free: https://api.data.gov/signup/
npx wrangler deploy
npm run smoke -- https://produce-ai-api.<account>.workers.dev --assistant --origin https://<user>.github.io
```

### Environment variables / secrets

| Name | Type | Required | Purpose |
|---|---|---|---|
| `GEMINI_API_KEY` | **secret** | for the assistant and AI photo description | Gemini API key. Never put it in the frontend or in git. |
| `USDA_API_KEY` | **secret** | recommended | FoodData Central key (falls back to the very limited `DEMO_KEY`). |
| `NCBI_API_KEY` | secret | optional | Higher PubMed rate limit. |
| `ALLOWED_ORIGINS` | var | **yes (production)** | Comma-separated browser origins allowed by CORS. |
| `GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL`, `GEMINI_THINKING_LEVEL` | var | no | Model codes change often — check <https://ai.google.dev/gemini-api/docs/models>. Defaults: `gemini-3.8-flash`, then `gemini-flash-latest`. |
| `RATE_LIMIT_PER_MIN`, `AI_RATE_LIMIT_PER_MIN` | var | no | In-memory fallback limits per IP. A Cloudflare Rate Limiting binding is configured in `wrangler.toml`. |
| `NCBI_EMAIL`, `MAX_IMAGE_BYTES`, `MAX_MESSAGE_CHARS`, `GEMINI_MAX_OUTPUT_TOKENS` | var | no | See `backend/README.md`. |

Local development uses `backend/.dev.vars` (copy `.dev.vars.example`; it is git-ignored).

---

## Run locally

```bash
python3 -m http.server 8080        # any static server works
# open http://localhost:8080
```

## Tests

```bash
node --test "tests/unit/*.test.js"     # 56 unit tests: label parsing, thresholds, assessment rules, content integrity, Worker (stubbed upstreams)
cd tests && npm install && npx playwright install chromium && cd ..    # one-time: Playwright + sharp (fixture images)
node tests/e2e/run.mjs                 # end-to-end suite in headless Chromium (~3 min)
```

See [`docs/TESTING.md`](docs/TESTING.md) for exactly what was verified, what was stubbed, and what **was not** tested.

---

## Project layout

```
index.html  manifest.webmanifest  service-worker.js
assets/   logo/ (logo-mark.svg)  icons/ (PNG icons generated from the logo)  fruits/ (7 original illustrations)
css/      main · components · scanner · assistant · responsive
js/       config · utils · predictions · assessment · charts · model · history (+ Scan History page) · live-data (+ Live Updates page)
          nutrition · results · scanner · assistant · encyclopedia · food-safety · dashboard · settings (+ About/Privacy) · app
data/     fruits.js (encyclopedia)  nutrition-fallback.js (static fallback values)
backend/  worker.js  lib/{util,usda,recalls,pubmed,gemini}.js  wrangler.toml  package.json  scripts/smoke.mjs  README.md
docs/     API.md  TESTING.md
tests/    unit/  e2e/  fixtures/
```

`js/predictions.js`, `js/assessment.js` and `data/fruits.js` are shared by the browser, the tests and the Worker, so the app and the backend always apply the same rules.

## How a scan is interpreted

1. Class labels are **read from the model** (order never assumed) and checked against the 14 expected labels (Settings shows the result).
2. Each label is split into *fruit* and *edible/inedible*. The fruit is identified from the **sum** of its two classes (needs ≥ 60%); edible vs inedible is reported only if one side holds ≥ 70% of that fruit's score — otherwise the result is **uncertain** instead of forced. Below 35% the image is **unknown**. Thresholds live in `js/config.js`.
3. A three-state assessment (**visually fresh / visible spoilage signs / unable to determine**) combines the model result with optional quick-check answers. A user-reported sign (mould, slime, off smell, pests) overrides an “edible” model result. Handling concerns (cut fruit left out > 2 h, contamination) are reported separately because appearance can't show them.

## Known limitations (please read)

- **The model has no “not a fruit” class**, so other objects can be misread as one of the seven fruits, sometimes confidently. Adding a “Background / Other” class and retraining is the single best accuracy improvement.
- A visual classifier cannot see bacteria, toxins, chemical residues or internal decay. The app says this on every result.
- Recall lists show only what each feed returns. The CFIA RSS feed covers recent notices only; openFDA results lag the start of a recall. FSIS is not used because it covers meat, poultry and eggs rather than fresh fruit. “No results” never proves “no recall”.
- Static nutrition fallback values are approximate and were not re-verified against FoodData Central in the build environment; live values from the backend are authoritative.
- Fruit images are **original vector illustrations** (no photography was available when building). To use photos, add files under `assets/fruits/` and change each fruit's `image` path in `data/fruits.js`.
- The supplied zip contained a logo *icon* only (SVG + two PNGs that did not match the SVG). The SVG is used as the logo mark and the PNG icons were regenerated from it. Drop a different logo into `assets/logo/` if you have one.
- Seasonal and growing information is broad, static educational content, not local advice or live grocery inventory.

## Compatibility with earlier versions

Saved scans (IndexedDB `produceai` / `scans`), settings (`pa`), favourites (`pa_favs`) and the model URL override (`murl`) from earlier versions keep working. Old links (`#browse`, `#item/apple`, `#analytics`, `#compare`) redirect. Older scans of classes that are no longer supported (e.g. watermelon) are shown as “older scan”.
