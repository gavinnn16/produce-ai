# PRODUCE AI 3.0 — Testing report

Final run: **56 unit tests + 90 end-to-end tests — 146 passed, 0 failed** (e2e generated 2026-11-29; machine-readable results in `tests/e2e/results.json`).

```bash
node --test "tests/unit/*.test.js"      # unit tests (seconds)
node tests/e2e/run.mjs                  # end-to-end, headless Chromium via Playwright (~3 minutes)
ONLY="Camera" node tests/e2e/run.mjs    # run a subset by name
```

## What is real and what is stubbed

The build environment had **no outbound network access**, so some things could not be exercised for real. This is the honest boundary:

| Component | In the tests |
|---|---|
| Front-end code (all pages, scanner, history, charts, router, service worker) | **Real**, running in headless Chromium |
| Backend Worker code (routing, validation, CORS, rate limiting, parsers, prompt building) | **Real** — the e2e suite bridges browser requests into the actual Worker module |
| Camera | **Real getUserMedia** against Chromium's built-in fake camera devices (2 devices). Permission *denial* is simulated by injecting the browser error |
| TensorFlow.js + Teachable Machine library and **your model** | **STUBBED**: a script returns scripted probabilities for the 14 labels (in shuffled order). **Real model inference and accuracy were not tested** |
| USDA, CFIA feed, openFDA, PubMed responses | **STUBBED** with synthetic fixtures built from public API documentation (openFDA field names were confirmed from real records) |
| Gemini | **STUBBED** replies. The tests verify the request (key in header, system prompt content, history, sanitised context, no image) — **not** the quality of real answers or the LLM's obedience to the safety prompt |

## Results by group

| Group | Passed | Failed |
|---|---|---|
| A. Navigation | 4 | 0 |
| B. Responsive | 5 | 0 |
| B. Images & a11y | 2 | 0 |
| C. GitHub Pages | 2 | 0 |
| D. Model | 1 | 0 |
| D. Model — all 14 classes | 14 | 0 |
| D. Model — edge cases | 4 | 0 |
| D. Model — failures | 3 | 0 |
| E. Upload | 6 | 0 |
| E. Upload — invalid files | 6 | 0 |
| F. Camera | 3 | 0 |
| F. Camera — errors | 4 | 0 |
| F. Camera — races | 1 | 0 |
| G. Assessment | 2 | 0 |
| G. History | 2 | 0 |
| H. Assistant | 7 | 0 |
| H. Assistant — errors | 5 | 0 |
| I. Food safety | 5 | 0 |
| I. Nutrition | 2 | 0 |
| I. Live updates | 1 | 0 |
| I. Dashboard | 1 | 0 |
| J. Encyclopedia | 4 | 0 |
| K. Settings | 4 | 0 |
| K. Privacy | 2 | 0 |

## What the tests verify

- **Navigation / layout**: all 10 nav links, mobile bottom bar + More sheet, legacy links redirect, deep links, logo placement; **no horizontal overflow at 360 / 390 / 768 / 1280 px on every page** (including all encyclopedia tabs and the scan result); no broken images; every image has alt text; ARIA tab keyboard navigation; light/dark theme persistence.
- **GitHub Pages**: the site served under a sub-path (`/produce-ai/`) loads every asset with zero 404s; manifest and service-worker paths are relative; service worker precaches the shell and the **encyclopedia works offline**.
- **Model integration (stubbed model)**: labels read from the model in shuffled order and validated; **all 14 classes** produce the right fruit, edible/inedible classification, confidence and verdict; low-confidence → uncertain (never forced); unknown image; split edible/inedible → "uncertain"; predictions sorted; wrong model (generic labels) → warning and no fake result; library blocked / model URL unreachable / prediction exception → clear messages and Retry.
- **Upload**: JPG, PNG, WEBP, JPEG accepted; rejected with helpful messages: non-image bytes with an image extension, empty file, GIF, HEIC, > 15 MB, too small; drag-and-drop (multi-file, empty drop); Retake/Clear.
- **Camera**: stream starts; predictions are **throttled (≤ 4/s)**; Pause stops predictions, Resume restarts; capture → result and the stream stops; **nothing is stored until the user taps Save**; camera switching with two devices; Stop releases tracks; leaving the page releases tracks; permission denied / no camera / camera busy messages; Quick-scan deep link.
- **Assessment**: three states; a user-reported sign overrides an "edible" model result; "not sure" → unable to determine; handling concerns (cut + > 2 h, contamination) reported separately; no screen asks anyone to taste food; the disclaimer is visible on every result.
- **History**: save, thumbnails (and turning them off), filters, search, CSV export, view, delete, clear; stats and charts use only real records; honest empty states; records from the previous app version still display.
- **Assistant (real Worker, stubbed Gemini)**: not-connected state; send/receive with markdown; request carries fruit, climate and scan context; scan context never includes the image; Enter / Shift+Enter; follow-up history roles; suggestions change per fruit (e.g. "How do I open a pomegranate?"); empty/whitespace messages send nothing; typing indicator; long markdown answers; **HTML/JS in a reply is escaped (no XSS)**; errors (provider 500, quota 429, missing key, rate limit, network failure) with Try again; persistence, Clear, "save on device" off; prompt-injection text cannot change roles; secrets never reach the browser.
- **Live data**: food-safety recalls — merge, filters (fruit, country, type, severity, keyword, dates, all-food toggle), source links open with `rel="noopener"`, per-source last-checked, **server cache proven** (feed fetched once for repeated searches), "could not be verified" when sources fail (no stale or invented items), partial results flagged; nutrition — static fallback labelled static, live labelled Live/Cached with FDC ID and record date, partial and failure states; research list; dashboard "last checked" only after a real check.
- **Encyclopedia**: all 7 fruits × 6 tabs render **distinct, fruit-specific content** (no duplicated text, no filler); required sections exist; search, favourites, region adaptation, hemisphere switch; JSON download; **none of the excluded foods (kiwi, watermelon, lemon, lettuce, tomato, cucumber, carrot, onion, green pepper) appear anywhere**.
- **Settings / privacy**: model URL validation and use, personal Gemini key save/show/remove, model selection, optional backend test, clear data actions and privacy statement contents; normal assistant chat sends text directly from the browser to Google Gemini using the visitor's own key (no PRODUCE AI chat backend), while scan photos stay local unless the user explicitly chooses the optional AI photo description.
- **Unit tests** (56): label parsing (14 labels + tolerant variants + junk), thresholds, edge cases, assessment rules, content integrity, nutrition plausibility, and the Worker (25 tests: CORS, rate limiting, validation, parsers, error mapping, secrets never in responses).

## Bugs found by testing (and fixed)

1. **Layout bug** — the assessment state class `fresh` collided with the freshness-badge class, breaking the verdict card layout. Found in a screenshot review; class renamed.
2. **Camera leak (real bug)** — if the user left the scanner while the browser was still waiting for camera permission, the stream arrived after cleanup and was never stopped (and a prediction loop could keep running). Found because a camera test failed intermittently; fixed with a start-generation guard. A regression test reproduces the window (delayed `getUserMedia`) and was **mutation-checked**: with the fix disabled it fails ("camera stream leaked after navigating away").
3. A cleanup edit once removed the `status` field from label parsing; caught immediately by the smoke test and covered by unit tests.
4. Several of my own tests had bugs (races, over-strict regex, one vacuous assertion); they were corrected and strengthened rather than loosened.
5. Content scrub: incidental mentions of excluded foods (e.g. "lemon juice") were rewritten so the strict check can run without exemptions; a thin climate note was expanded.

## NOT tested — please verify yourself

- **Your real model**: classification accuracy, behaviour on real fruit photos, and out-of-distribution images (it has no "not a fruit" class).
- **Real TensorFlow.js / Teachable Machine library loading** from the CDN, and real inference speed on low-end phones.
- **Live upstream services**: USDA FoodData Central, the CFIA RSS feed (its exact XML structure is parsed tolerantly but unverified), openFDA, PubMed. Run `cd backend && npm run smoke -- <worker-url> --assistant` after deploying.
- **Real Gemini**: that `gemini-3.8-flash` and the `thinkingLevel` setting are accepted by your key, answer quality, and whether the model reliably follows the safety rules in its system prompt.
- **Cloudflare deployment**: `wrangler deploy`, bundling of the shared `../data` and `../js` imports (verified under Node ESM, not under Wrangler's bundler), the `[[ratelimits]]` binding.
- **Real devices and browsers**: iOS Safari, Android Chrome, real cameras, the real permission prompt, PWA install. Mobile layouts were tested with Chromium viewport emulation only.
- **Actual GitHub Pages hosting** (a sub-path was simulated locally).
- **Accessibility beyond automated basics** (no screen-reader testing); the light theme was functionally tested but not visually reviewed screen by screen.
- Static nutrition fallback numbers against live FoodData Central (checked for physical plausibility only).
