# File inventory

## Files from your original project (PRODUCE_AI_Pro.zip) and what happened to them

| Original | Status | Now |
|---|---|---|
| `index.html` (single 52 KB file with inline CSS + JS) | **Rewritten**, split into modules | `index.html`, `css/*`, `js/*` — existing features preserved: camera + upload scan, save to history (same IndexedDB), history search/filter/sort/export, analytics (now on Scan History + Dashboard), encyclopedia with tabs, favourites, print/JSON download, settings (theme, camera, predictions shown, sound, model URL), install prompt, reset data |
| `produce-database.js` (7 fruits kept, but guava/pomegranate profiles were generic filler) | **Replaced** | `data/fruits.js` — seven individually written, fruit-specific profiles |
| `service-worker.js` | **Rewritten** (cache `produce-ai-v3.0.0`, retires `produce-ai-v2`, never touches cross-origin/live data) | `service-worker.js` |
| `manifest.webmanifest` | **Modified** (relative paths, maskable icon, new name) | `manifest.webmanifest` |
| `produce-ai-icon.svg` | **Kept unchanged** as the logo mark | `assets/logo/logo-mark.svg` |
| `produce-ai-192.png`, `produce-ai-512.png` (did not match the SVG) | **Regenerated from the SVG** | `assets/icons/*` |

Storage keys kept for continuity: IndexedDB `produceai` / `scans`, `localStorage` keys `pa`, `pa_favs`, `murl`.

## All files in this package (size in bytes)

| Path | Bytes |
|---|---|
| `.gitignore` | 97 |
| `README.md` | 8,759 |
| `assets/fruits/apple.svg` | 622 |
| `assets/fruits/banana.svg` | 478 |
| `assets/fruits/grape.svg` | 986 |
| `assets/fruits/guava.svg` | 688 |
| `assets/fruits/orange.svg` | 475 |
| `assets/fruits/pomegranate.svg` | 543 |
| `assets/fruits/strawberry.svg` | 905 |
| `assets/icons/apple-touch-icon.png` | 4,836 |
| `assets/icons/favicon-16.png` | 421 |
| `assets/icons/favicon-32.png` | 803 |
| `assets/icons/icon-192.png` | 5,142 |
| `assets/icons/icon-512.png` | 18,455 |
| `assets/icons/icon-maskable-512.png` | 14,672 |
| `assets/logo/logo-mark.svg` | 530 |
| `backend/.dev.vars.example` | 144 |
| `backend/README.md` | 5,704 |
| `backend/lib/gemini.js` | 15,698 |
| `backend/lib/pubmed.js` | 4,857 |
| `backend/lib/recalls.js` | 8,733 |
| `backend/lib/usda.js` | 2,650 |
| `backend/lib/util.js` | 7,876 |
| `backend/package.json` | 425 |
| `backend/scripts/smoke.mjs` | 3,581 |
| `backend/worker.js` | 9,505 |
| `backend/wrangler.toml` | 1,523 |
| `css/assistant.css` | 2,729 |
| `css/components.css` | 10,906 |
| `css/main.css` | 7,025 |
| `css/responsive.css` | 833 |
| `css/scanner.css` | 4,620 |
| `data/fruits.js` | 65,505 |
| `data/nutrition-fallback.js` | 3,665 |
| `docs/API.md` | 13,362 |
| `docs/TESTING.md` | 9,369 |
| `index.html` | 4,020 |
| `js/app.js` | 5,898 |
| `js/assessment.js` | 9,123 |
| `js/assistant.js` | 12,689 |
| `js/charts.js` | 7,325 |
| `js/config.js` | 1,736 |
| `js/dashboard.js` | 6,545 |
| `js/encyclopedia.js` | 17,266 |
| `js/food-safety.js` | 12,324 |
| `js/history.js` | 13,396 |
| `js/live-data.js` | 10,307 |
| `js/model.js` | 4,481 |
| `js/nutrition.js` | 7,858 |
| `js/predictions.js` | 7,516 |
| `js/results.js` | 13,832 |
| `js/scanner.js` | 19,991 |
| `js/settings.js` | 16,901 |
| `js/utils.js` | 10,443 |
| `manifest.webmanifest` | 881 |
| `service-worker.js` | 2,838 |
| `tests/e2e/harness.mjs` | 3,247 |
| `tests/e2e/make-fixtures.mjs` | 1,414 |
| `tests/e2e/results.json` | 15,467 |
| `tests/e2e/run.mjs` | 69,518 |
| `tests/e2e/shots.mjs` | 1,671 |
| `tests/e2e/smoke.mjs` | 1,055 |
| `tests/fixtures/apple.jpg` | 10,706 |
| `tests/fixtures/apple.png` | 16,157 |
| `tests/fixtures/banana.webp` | 3,764 |
| `tests/fixtures/empty.jpg` | 0 |
| `tests/fixtures/fake.jpg` | 53 |
| `tests/fixtures/guava.gif` | 4,662 |
| `tests/fixtures/photo.heic` | 16 |
| `tests/fixtures/strawberry.jpeg` | 12,454 |
| `tests/fixtures/tiny.png` | 127 |
| `tests/fixtures/upstream.cjs` | 3,407 |
| `tests/package.json` | 323 |
| `tests/unit/assessment.test.js` | 3,969 |
| `tests/unit/data.test.js` | 6,061 |
| `tests/unit/predictions.test.js` | 5,060 |
| `tests/unit/worker.test.js` | 25,742 |
