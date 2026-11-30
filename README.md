# PRODUCE AI backend (Cloudflare Worker)

Provides: `GET /api/health`, `/api/fruit[/:name]`, `/api/nutrition[/:name]`, `/api/recalls`, `/api/updates`, `POST /api/assistant`, `/api/food-assessment`.
Exact request/response shapes: [`../docs/API.md`](../docs/API.md).

## Why a backend?

GitHub Pages is static, so it cannot keep a shared secret. The Worker holds the USDA key and (if you enable optional AI photo descriptions) a Gemini key, validates input, applies CORS and rate limits, and fetches upstream data. The main AI chat instead uses each visitor’s own Gemini key directly from their browser; that key is stored in their local browser profile, not in this Worker or repository.

## Deploy

Prerequisites: Node 18+, a free [Cloudflare account](https://dash.cloudflare.com/sign-up), a [Gemini API key](https://aistudio.google.com/), optionally a [USDA key](https://api.data.gov/signup/).

```bash
cd backend
npm install
npx wrangler login
```

1. **CORS** — in `wrangler.toml` set `ALLOWED_ORIGINS` to your site's *origin* (scheme + host, no path), e.g. `https://your-username.github.io`. Browsers from other origins get `403 ORIGIN_NOT_ALLOWED`.
2. **Secrets** (stored by Cloudflare, never in files):
   ```bash
   npx wrangler secret put GEMINI_API_KEY
   npx wrangler secret put USDA_API_KEY      # recommended
   npx wrangler secret put NCBI_API_KEY      # optional
   ```
3. **Deploy**: `npx wrangler deploy` → prints `https://produce-ai-api.<account>.workers.dev`.
4. **Verify against the real services**: `npm run smoke -- <worker-url> --assistant --origin https://your-username.github.io`
5. **Connect the frontend**: set `API_BASE_URL` in `js/config.js`, or paste the URL in the app under *Settings → Live-data backend* (the page then shows service status).

The project directory must keep `../data/` and `../js/` next to `backend/` — the Worker imports the shared fruit data and assessment rules from there (Wrangler bundles them).

## Local development

```bash
cp .dev.vars.example .dev.vars     # fill in keys; .dev.vars is git-ignored
npx wrangler dev                   # http://localhost:8787
```
Serve the frontend on port 8080 (`python3 -m http.server 8080` in the project root; `http://localhost:8080` is in the default `ALLOWED_ORIGINS`) and set the backend URL to `http://localhost:8787`.

## Configuration reference

Secrets: `GEMINI_API_KEY`, `USDA_API_KEY`, `NCBI_API_KEY`.
Vars (in `wrangler.toml`): `ALLOWED_ORIGINS`, `GEMINI_MODEL` (default `gemini-3.8-flash`), `GEMINI_FALLBACK_MODEL` (`gemini-flash-latest`), `GEMINI_THINKING_LEVEL` (`low`; set `""` to omit), `GEMINI_MAX_OUTPUT_TOKENS` (2048), `MAX_MESSAGE_CHARS` (2000), `MAX_IMAGE_BYTES` (1,000,000), `RATE_LIMIT_PER_MIN` (60), `AI_RATE_LIMIT_PER_MIN` (10), `NCBI_EMAIL`.

**Gemini model names change often.** If the assistant reports `AI_UNAVAILABLE`, check <https://ai.google.dev/gemini-api/docs/models>, update `GEMINI_MODEL`, and redeploy. The Worker retries once with a plain request body if the API rejects optional fields, and falls back to `GEMINI_FALLBACK_MODEL` on a 404.

## Security measures

- Backend keys stay in Worker secrets; keys are sent in request headers (not URLs) and never appear in responses or logs. Direct-chat keys are supplied and stored locally by each visitor; they are not sent to this Worker.
- CORS allow-list; JSON-only POST bodies with size limits (64 KB; 2 MB for assessment with a photo); strict field validation and length caps; control characters stripped.
- Scanner context is sanitised to a fixed schema and presented to the model as **data**; the system prompt tells the model to ignore instructions inside messages and context; the assistant has no tools and cannot run code.
- Photos are accepted only with `imageConsent: true`, only JPEG/PNG/WebP data URLs under the size cap, are sent only to Gemini for a description, and are never stored or returned.
- Only `https://*.canada.ca` links from the CFIA feed are passed through to the browser.
- Rate limiting: the Cloudflare Rate Limiting binding in `wrangler.toml` (needs Wrangler ≥ 4.36; counters are per Cloudflare location), with an in-memory per-isolate fallback. For stronger protection add a **WAF rate-limiting rule** in the Cloudflare dashboard and set a spending/quota cap in Google AI Studio.
- Short-term caching is in-memory per Worker instance and always reports its true age; failures are never papered over with stale data.

## Data sources (and honest caveats)

| Data | Source | Notes |
|---|---|---|
| Nutrition | USDA FoodData Central `GET /fdc/v1/foods/search`, key via `X-Api-Key` header | Generic “SR Legacy” raw-fruit entries, exact-description match only. SR Legacy is USDA's final standard-reference release. `DEMO_KEY` allows only ~30 requests/hour/IP. |
| Canada recalls | Government of Canada Recalls & Safety Alerts, CFIA RSS feed (`recalls-rappels.canada.ca/en/feed/cfia-alerts-recalls`) | Recent notices only. The parser accepts RSS or Atom and fails with a clear error if the feed format changes. A full-archive JSON dataset exists (~34,000 notices in one file) but is too heavy for a free-plan Worker, so it is not used; the UI links to the official search instead. |
| US recalls | openFDA food enforcement API `https://api.fda.gov/food/enforcement.json` | Classified recalls with FDA's lag. 404 = “no matches”. |
| Research | NCBI PubMed E-utilities (`esearch` + `efetch`) | Last 365 days; abstract excerpts only. |
| Assistant | Gemini `v1beta/models/{model}:generateContent` | Output is AI-generated and can be wrong. |

CFIA and openFDA feed formats were checked against public documentation; **the build environment had no network access, so none of these live endpoints were called during development.** Run `npm run smoke` after deploying to confirm them.

## Costs and limits

Cloudflare's free Workers plan (100,000 requests/day) is ample for personal use; request handling is I/O-bound. Gemini and USDA have their own free-tier quotas.
